import {
  BadGatewayException, Injectable, Logger, OnModuleInit, ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export type ORContent = string | Array<{ type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } }>;
export type ORMessage = { role: 'system' | 'user' | 'assistant'; content: ORContent };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Removes <think> blocks (closed, or still open because the output was cut off). */
function stripThinking(text: string): string {
  return text
    .replace(/<think(?:ing)?>[\s\S]*?<\/think(?:ing)?>/gi, '')
    .replace(/<think(?:ing)?>[\s\S]*$/i, '')
    .trim();
}

/** Some models write their plan ("1. **Analyze the Request:** ...") into the answer itself. */
function looksLikeLeakedReasoning(text: string): boolean {
  const head = text.slice(0, 300);
  return (
    /^\s*(?:\d+\.\s*)?\*{0,2}\s*(analy[sz]e|deconstruct|understand|break ?down)\s+(the\s+)?(request|task|prompt|input)/i.test(head) ||
    /\*\*\s*(analy[sz]e|deconstruct)\s+the\s+(request|task|prompt)/i.test(head)
  );
}

/** One AI company the app can ask. They are tried in order: Cloudflare first, then OpenRouter. */
type Provider = {
  name: 'Cloudflare' | 'OpenRouter';
  url: string;
  key: string;
  models: string[];
  /** Settings only this provider knows. */
  extra: Record<string, unknown>;
};

const list = (v?: string) => (v ?? '').split(',').map((m) => m.trim()).filter(Boolean);
const DAILY_PAUSE = 15 * 60_000; // after "used up for today", skip that provider for a while instead of asking on every request

/**
 * The app's only AI client: every mode calls complete(). It asks Cloudflare Workers AI first and moves on to
 * OpenRouter when Cloudflare is not set up, busy, out of its daily free allowance or failing.
 * (It keeps its first name, from when OpenRouter was the only provider.)
 */
@Injectable()
export class OpenRouterService implements OnModuleInit {
  private readonly log = new Logger(OpenRouterService.name);
  private readonly pausedUntil = new Map<Provider['name'], number>();
  private plainCloudflare = false; // true once Cloudflare refused the optional settings
  constructor(private readonly cfg: ConfigService) {}

  onModuleInit() {
    const all = this.providers();
    if (all.length) this.log.log(`AI: ${all.map((p) => `${p.name} (${p.models.join(', ')})`).join(', then ')}`);
    else this.log.warn('AI: no key is set, so every AI route answers 503 (see .env.example)');
    if (!!this.cfg.get('CLOUDFLARE_ACCOUNT_ID') !== !!this.cfg.get('CLOUDFLARE_API_TOKEN')) {
      this.log.warn('Cloudflare needs both CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN; it is skipped until both are set');
    }
  }

  private providers(): Provider[] {
    const out: Provider[] = [];
    const account = this.cfg.get<string>('CLOUDFLARE_ACCOUNT_ID')?.trim();
    const token = this.cfg.get<string>('CLOUDFLARE_API_TOKEN')?.trim();
    const orKey = this.cfg.get<string>('OPENROUTER_API_KEY')?.trim();
    if (account && token) {
      const models = list(this.cfg.get<string>('CLOUDFLARE_MODEL'));
      out.push({
        name: 'Cloudflare',
        url: `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(account)}/ai/v1/chat/completions`,
        key: token,
        models: models.length ? models : ['@cf/google/gemma-4-26b-a4b-it'],
        // No hidden thinking (it would use up the free allowance), and no waiting in a queue when OpenRouter can answer.
        extra: this.plainCloudflare ? {} : { chat_template_kwargs: { enable_thinking: false }, ...(orKey ? { options: { rejectIfBusy: true } } : {}) },
      });
    }
    if (orKey) {
      out.push({
        name: 'OpenRouter',
        url: 'https://openrouter.ai/api/v1/chat/completions',
        key: orKey,
        models: [this.cfg.get<string>('OPENROUTER_MODEL') || 'openrouter/free', ...list(this.cfg.get<string>('OPENROUTER_FALLBACK_MODELS'))],
        // Chat replies do not need hidden thinking: turn it off where the model allows it, and never return it in the response.
        extra: { reasoning: { enabled: false, exclude: true } },
      });
    }
    return out;
  }

  async complete(messages: ORMessage[], opts: { temperature?: number; maxTokens?: number } = {}): Promise<string> {
    const all = this.providers();
    if (!all.length) throw new ServiceUnavailableException('No AI key is set on the server');

    const reasons = new Set<'daily' | 'key' | 'busy'>();
    for (const p of all) {
      if ((this.pausedUntil.get(p.name) ?? 0) > Date.now()) { reasons.add('daily'); continue; }
      const r = await this.ask(p, messages, opts);
      if ('text' in r) return r.text;
      reasons.add(r.reason);
      if (r.reason === 'daily') this.pausedUntil.set(p.name, Date.now() + DAILY_PAUSE);
    }
    if (reasons.has('busy')) throw new BadGatewayException('The free AI models are busy or rate limited. Try again in a minute.');
    if (reasons.has('daily')) throw new BadGatewayException('The free AI requests for today are used up. They start again at 00:00 UTC.');
    throw new BadGatewayException('The AI service rejected the server\'s key. Check the AI keys on the server.');
  }

  /** Try every model of one provider, twice when it is only busy for a moment. */
  private async ask(p: Provider, messages: ORMessage[], opts: { temperature?: number; maxTokens?: number }): Promise<{ text: string } | { reason: 'daily' | 'key' | 'busy' }> {
    let extra = p.extra;
    let reason: 'key' | 'busy' = 'busy';
    for (const model of p.models) {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const res = await fetch(p.url, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${p.key}`,
              'Content-Type': 'application/json',
              ...(p.name === 'OpenRouter' ? { 'X-Title': 'TalkMate' } : {}),
            },
            body: JSON.stringify({ model, messages, temperature: opts.temperature ?? 0.7, max_tokens: opts.maxTokens ?? 700, ...extra }),
            signal: AbortSignal.timeout(45_000),
          });

          if (res.ok) {
            const data: any = await res.json();
            const choice = data?.choices?.[0];
            const raw = choice?.message?.content;
            const text = typeof raw === 'string' ? stripThinking(raw) : '';
            if (extra !== p.extra) this.plainCloudflare = true; // it works without the optional settings: leave them out from now on
            if (text && !looksLikeLeakedReasoning(text)) return { text };
            this.log.warn(`${p.name} ${model} returned ${text ? 'its reasoning instead of an answer' : 'an empty answer'}; trying the next model`);
            break;
          }

          const detail = await this.errorDetail(res);
          this.log.warn(`${p.name} ${model} -> ${res.status} ${detail}`); // the real reason shows up in the backend terminal
          // The daily allowance is for the whole account, so another model or another try cannot help.
          if (res.status === 429 && /per[- ]?day|daily/i.test(detail)) return { reason: 'daily' };
          if ([401, 402].includes(res.status)) return { reason: 'key' };
          if (res.status === 403) { reason = 'key'; break; } // this model is not allowed for the account: maybe the next one is
          if (res.status === 400 && p.name === 'Cloudflare' && Object.keys(extra).length) {
            extra = {}; // maybe it does not know the optional settings: ask again without them
            continue;
          }
          if (p.name === 'Cloudflare' && res.status === 429) break; // out of capacity: the next model or provider is faster than waiting
          if (res.status === 429 || res.status >= 500) {
            await sleep(700 * (attempt + 1));
            continue; // retry once, then fall through to the next model
          }
          break;
        } catch (e) {
          this.log.warn(`${p.name} ${model} failed: ${(e as Error).message}`);
          if ((e as Error).name === 'TimeoutError') break; // it already took 45 seconds: do not wait for it again
        }
      }
    }
    return { reason };
  }

  /** The provider's error text, for the log and for telling a daily limit from a short busy spell. */
  private async errorDetail(res: Response): Promise<string> {
    try {
      const j: any = await res.json();
      const main = typeof j?.error === 'string' ? j.error : j?.error?.message ?? '';
      const raw = j?.error?.metadata?.raw;
      const cloudflare = Array.isArray(j?.errors) ? j.errors.map((e: any) => `${e?.code ?? ''} ${e?.message ?? ''}`.trim()).join('; ') : '';
      return `${main} ${raw ? (typeof raw === 'string' ? raw : JSON.stringify(raw)) : ''} ${cloudflare}`.replace(/\s+/g, ' ').trim().slice(0, 300);
    } catch {
      return '';
    }
  }
}
