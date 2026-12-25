import { createHash } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.module';
import { Learner } from './prompts';

/** How many versions of a lesson are kept, so practising again is not always the same text. */
export const LESSON_VERSIONS = 3;

/** Which lesson is meant. "prompt" is the full system prompt: two learners share a lesson only when the AI would be asked exactly the same. */
export type LessonAbout = { mode: 'sentence' | 'word' | 'flashcards'; itemId: string; learner: Learner; prompt: string };

/** The languages the app offers (same list as LANGUAGES in frontend/lib/modes.ts). Only their lessons are saved, so a made-up name cannot fill the table. */
const LANGUAGES = new Set(['Spanish', 'French', 'German', 'Italian', 'Chinese', 'Japanese', 'Korean', 'Hindi', 'Bengali', 'English', 'Russian', 'Arabic']);

type How<T> = {
  /** Checks the stored shape. */
  read: (raw: unknown) => T | null;
  /** Asks the AI. */
  write: () => Promise<T>;
  /** Only a complete lesson is saved for others. */
  complete: (lesson: T) => boolean;
  /** May this other saved version be given when the AI fails? Default: yes, it is better than an error. */
  instead?: (lesson: T) => boolean;
};

const hash = (prompt: string) => createHash('sha256').update(prompt).digest('hex');

/**
 * Lessons the AI wrote once, given to every learner with the same languages and level (table SharedLesson).
 * An edit in the Admin panel or a changed prompt changes the hash, so the lesson is written again by itself.
 */
@Injectable()
export class SharedLessonService {
  private readonly log = new Logger(SharedLessonService.name);
  private readonly writing = new Map<string, Promise<unknown>>(); // learners who open the same new lesson together wait for one AI answer
  constructor(private readonly prisma: PrismaService) {}

  /** The saved version of a lesson, or a new one from the AI. */
  async get<T>(about: LessonAbout, variant: number, { read, write, complete, instead = () => true }: How<T>): Promise<T> {
    const promptHash = hash(about.prompt);
    const saved = await this.versions(about, read);
    const hit = saved.find((v) => v.variant === variant);
    if (hit) return hit.lesson;

    const id = `${promptHash}:${variant}`;
    let job = this.writing.get(id) as Promise<T> | undefined;
    if (!job) {
      job = write()
        .then(async (lesson) => { if (complete(lesson)) await this.save(about, promptHash, variant, lesson); return lesson; })
        .finally(() => this.writing.delete(id));
      this.writing.set(id, job);
    }
    try {
      return await job;
    } catch (e) {
      const other = saved.find((v) => instead(v.lesson));
      if (other) return other.lesson;
      throw e;
    }
  }

  /** Every saved version of a lesson, lowest number first. */
  async versions<T>(about: LessonAbout, read: (raw: unknown) => T | null): Promise<{ variant: number; lesson: T }[]> {
    const rows = await this.prisma.sharedLesson.findMany({ where: { promptHash: hash(about.prompt) }, orderBy: { variant: 'asc' }, select: { variant: true, data: true } });
    return rows.flatMap((r) => { const lesson = read(r.data); return lesson ? [{ variant: r.variant, lesson }] : []; });
  }

  private async save(about: LessonAbout, promptHash: string, variant: number, lesson: unknown) {
    if (!LANGUAGES.has(about.learner.targetLanguage) || !LANGUAGES.has(about.learner.nativeLanguage)) return;
    const data = lesson as Prisma.InputJsonValue;
    try {
      await this.prisma.sharedLesson.upsert({
        where: { promptHash_variant: { promptHash, variant } },
        create: {
          promptHash, variant, data, mode: about.mode, itemId: about.itemId,
          language: about.learner.targetLanguage, nativeLanguage: about.learner.nativeLanguage, level: about.learner.level,
        },
        update: { data },
      });
    } catch (e) {
      this.log.warn(`Could not save the ${about.mode} lesson "${about.itemId}": ${(e as Error).message}`); // this learner still gets it
    }
  }
}
