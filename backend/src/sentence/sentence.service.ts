import { BadGatewayException, Injectable, Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { Learner } from '../ai/prompts';
import { OpenRouterService } from '../ai/openrouter.service';
import { LESSON_VERSIONS, SharedLessonService } from '../ai/shared-lessons.service';
import { PrismaService } from '../prisma/prisma.module';
import { ProgressService } from '../progress/progress.service';
import { SENTENCE_PHOTO } from '../explore/photo-queries';
import { WordImageService } from '../word/word.images';
import { findSkill, SENTENCE_UNITS, totalSkills } from './sentence.catalog';
import { CompleteDto, EvaluateDto, SessionDto } from './sentence.dto';
import { evaluateSystem, SENTENCES_PER_SESSION, sessionSystem } from './sentence.prompts';
import { praise } from './sentence.praise';
import { anchorScore, clampScore, matchSpeech } from './sentence.scoring';

/** A skill counts as passed when the average score of a finished session is at least this. */
export const PASS_SCORE = 3;
const round1 = (n: number) => Math.round(n * 10) / 10;

const learner = (d: { targetLanguage?: string; nativeLanguage?: string; level?: string }): Learner => ({
  targetLanguage: d.targetLanguage ?? 'Spanish',
  nativeLanguage: d.nativeLanguage ?? 'English',
  level: d.level ?? 'Beginner',
});

function parseJson(text: string): any | null {
  const cleaned = text.replace(/```json|```/g, '');
  const s = cleaned.indexOf('{');
  const e = cleaned.lastIndexOf('}');
  if (s < 0 || e <= s) return null;
  try { return JSON.parse(cleaned.slice(s, e + 1)); } catch { return null; }
}

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

type Item = { sentence: string; translation: string; note: string };
/** A saved sentence set, if it still has the expected shape. */
const asItems = (raw: unknown): Item[] | null =>
  Array.isArray(raw) && raw.length > 0 && raw.every((i) => typeof i?.sentence === 'string') ? (raw as Item[]) : null;

@Injectable()
export class SentenceService {
  private readonly log = new Logger(SentenceService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly or: OpenRouterService,
    private readonly progress: ProgressService,
    private readonly images: WordImageService,
    private readonly shared: SharedLessonService,
  ) {}

  /** Unit list with the learner's progress on each skill. */
  async units(userId: string) {
    const rows = await this.prisma.sentenceProgress.findMany({ where: { userId } });
    const byId = new Map(rows.map((r) => [r.skillId, r]));
    const passed = rows.filter((r) => r.passed && findSkill(r.skillId)).length;
    // a stock photo per lesson for Explore (null without a Pixabay/Pexels key; cached after the first lookup)
    const covers = new Map(
      await Promise.all(SENTENCE_UNITS.flatMap((u) => u.skills).map(async (k): Promise<[string, string | null]> =>
        [k.id, (await this.images.search(`sentence-cover:${k.id}`, SENTENCE_PHOTO[k.id] ?? ''))?.url ?? null])),
    );
    return {
      percent: Math.round((passed / totalSkills()) * 100),
      passed,
      total: totalSkills(),
      units: SENTENCE_UNITS.map((u) => ({
        number: u.number,
        title: u.title,
        skills: u.skills.map((k) => {
          const r = byId.get(k.id);
          return { ...k, cover: covers.get(k.id) ?? null, passed: r?.passed ?? false, bestScore: r?.bestScore ?? 0, attempts: r?.attempts ?? 0 };
        }),
      })),
    };
  }

  /**
   * 5 sentences that fit the chosen skill, written once and shared by everyone with the same languages and level.
   * Each finished session moves the learner on to the next version, so practising again brings other sentences.
   */
  async session(userId: string, dto: SessionDto) {
    const found = findSkill(dto.skillId);
    if (!found) throw new NotFoundException('Unknown skill.');
    const l = learner(dto);
    const prompt = sessionSystem(found.unit, found.skill, l);
    const want = found.skill.sentences?.length || SENTENCES_PER_SESSION; // an admin may have written fewer than 5
    const row = await this.prisma.sentenceProgress.findUnique({ where: { userId_skillId: { userId, skillId: found.skill.id } }, select: { attempts: true } });
    const variant = found.skill.sentences?.length ? 0 : (row?.attempts ?? 0) % LESSON_VERSIONS; // the admin's own sentences have one version
    const items = await this.shared.get(
      { mode: 'sentence', itemId: found.skill.id, learner: l, prompt }, variant,
      { read: asItems, write: () => this.write(prompt, want), complete: (i) => i.length === want },
    );
    return { skillId: found.skill.id, title: found.skill.title, items };
  }

  /** Ask the AI for the sentences. Two attempts. */
  private async write(system: string, want: number): Promise<Item[]> {
    let best: Item[] = [];
    for (let attempt = 0; attempt < 2; attempt++) {
      const text = await this.or.complete(
        [{ role: 'system', content: system }, { role: 'user', content: 'Generate it now.' }],
        { temperature: 0.8, maxTokens: 1200 },
      );
      const raw = parseJson(text)?.items;
      if (!Array.isArray(raw)) continue;
      const seen = new Set<string>();
      const items = raw
        .map((i: any) => ({ sentence: str(i?.sentence, 300), translation: str(i?.translation, 300), note: str(i?.note, 300) }))
        .filter((i) => i.sentence && !seen.has(i.sentence.toLowerCase()) && !!seen.add(i.sentence.toLowerCase()))
        .slice(0, want);
      if (items.length > best.length) best = items;
      if (best.length === want) break;
    }
    // Free models sometimes return fewer than asked; 3 or more is still a usable session.
    if (best.length < Math.min(3, want)) throw new BadGatewayException('The AI returned an unreadable answer. Please try again.');
    return best;
  }

  /** Rate how well the learner said a sentence, from 1 to 5. */
  async evaluate(dto: EvaluateDto) {
    const l = learner(dto);
    const m = matchSpeech(l.targetLanguage, dto.sentence, dto.transcript);
    const anchor = anchorScore(m.similarity, dto.confidence);
    const base = { heard: dto.transcript, similarity: Math.round(m.similarity * 100) / 100, spaced: m.spaced, words: m.words };

    // Every word was heard and the app's own score is already the best one: nothing is left to ask the AI.
    const perfect = anchor === 5 && !m.missed.length ? praise(l.nativeLanguage) : null;
    if (perfect) return { ...base, score: 5, feedback: perfect, tip: '', source: 'match' as const };

    try {
      const text = await this.or.complete(
        [
          { role: 'system', content: evaluateSystem(l) },
          {
            role: 'user',
            content:
              `target: ${dto.sentence}\nheard: ${dto.transcript}\n` +
              `word match: ${Math.round(m.similarity * 100)}%` +
              (typeof dto.confidence === 'number' ? `\nrecogniser confidence: ${Math.round(dto.confidence * 100)}%` : '') +
              (m.missed.length ? `\nwords not heard: ${m.missed.join(', ')}` : ''),
          },
        ],
        { temperature: 0.3, maxTokens: 300 },
      );
      const j = parseJson(text);
      const n = Number(j?.score);
      if (Number.isFinite(n)) {
        return { ...base, score: clampScore(n, anchor), feedback: str(j.feedback, 400), tip: str(j.tip, 400), source: 'ai' as const };
      }
      this.log.warn('Unreadable pronunciation feedback; using the match score.');
    } catch (e) {
      if (e instanceof ServiceUnavailableException) throw e; // missing API key: tell the user
      this.log.warn(`AI feedback failed: ${(e as Error).message}`);
    }

    const FALLBACK = ['', 'Not quite. Listen again and try once more.', 'Getting there. Listen again and slow down a little.',
      'Good effort. A few words were unclear.', 'Very good. Nearly perfect.', 'Excellent! That sounded clear and accurate.'];
    return {
      ...base, score: anchor, feedback: FALLBACK[anchor],
      tip: m.missed.length && anchor < 5 ? `Practise: ${m.missed.slice(0, 4).join(', ')}` : '',
      source: 'fallback' as const,
    };
  }

  /** Save the result of a finished session and award XP the same way the other modes do. */
  async complete(userId: string, dto: CompleteDto) {
    const found = findSkill(dto.skillId);
    if (!found) throw new NotFoundException('Unknown skill.');
    const average = round1(dto.scores.reduce((a, b) => a + b, 0) / dto.scores.length);
    const passed = average >= PASS_SCORE;

    const prev = await this.prisma.sentenceProgress.findUnique({
      where: { userId_skillId: { userId, skillId: dto.skillId } },
    });
    await this.prisma.sentenceProgress.upsert({
      where: { userId_skillId: { userId, skillId: dto.skillId } },
      create: { userId, skillId: dto.skillId, bestScore: average, lastScore: average, attempts: 1, passed },
      update: {
        bestScore: Math.max(prev?.bestScore ?? 0, average),
        lastScore: average,
        attempts: { increment: 1 },
        passed: (prev?.passed ?? false) || passed,
      },
    });

    const progress = await this.progress.practice(userId, `Sentence Mode: ${found.skill.title} (${average}/5)`);
    const { percent } = await this.units(userId);
    return { average, passed, percent, progress };
  }
}
