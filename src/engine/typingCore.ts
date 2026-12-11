/**
 * Doğrusal metin yazma çekirdeği. Tüm "satır" tabanlı modlar bunu kullanır.
 * - "stop": yanlış tuşta ilerleme yok (başlangıç varsayılanı)
 * - "fluent": hata işaretlenir, devam edilir (Backspace ile geri alınabilir)
 */
import { isQGhost } from '../layout/fLayout';
import { isSeparator } from '../layout/special';
import { recordKeystroke, MAX_RT, median, type StatsData } from './stats';

export type ErrorMode = 'stop' | 'fluent';

export interface KeyResult {
  kind: 'correct' | 'error' | 'ignored';
  index: number;
  target: string;
  typed: string;
  ghost: boolean;
  wordDone: boolean;
  done: boolean;
  rt: number | null;
}

export interface RoundResult {
  chars: number;
  correctFirst: number;
  accuracy: number;
  wpm: number;
  durationMs: number;
  ghosts: number;
  errors: number;
  regularity: number;
  medianRt: number;
  words: number;
  errorChars: Record<string, number>;
}

export class TypingCore {
  readonly text: string;
  pos = 0;
  /** İlk denemede hata yapılan konumlar */
  readonly errorAt = new Set<number>();
  /** Akıcı modda yanlış yazılan karakter */
  readonly wrongTyped = new Map<number, string>();
  startTime = 0;
  lastTime = 0;
  keystrokes = 0;
  ghosts = 0;
  words = 0;
  readonly intervals: number[] = [];
  readonly rts: number[] = [];
  /** Aralıklı tekrar için tur içi tuş/bigram doğrulukları */
  readonly roundAcc = new Map<string, { n: number; ok: number }>();
  readonly errorChars: Record<string, number> = {};
  private recorded = new Set<number>();

  /** now: tepki süreleri için monoton zaman (performance.now / event.timeStamp) */
  constructor(text: string, public errorMode: ErrorMode = 'stop', private stats?: StatsData, private wallClock: () => number = Date.now) {
    this.text = text;
  }

  get done(): boolean {
    return this.pos >= this.text.length;
  }

  get current(): string {
    return this.text[this.pos] ?? '';
  }

  input(typed: string, code: string, now: number): KeyResult {
    if (this.done) return this.ignored(typed);
    const idx = this.pos;
    const target = this.text[idx];
    if (!this.startTime) this.startTime = now;
    const rawRt = this.lastTime ? now - this.lastTime : null;
    this.lastTime = now;
    this.keystrokes++;
    const correct = typed === target;
    const ghost = !correct && isQGhost(target, code);
    const firstTry = !this.recorded.has(idx);
    const rt = firstTry && !this.errorAt.has(idx) && rawRt !== null && rawRt <= MAX_RT ? rawRt : null;

    if (firstTry) {
      this.recorded.add(idx);
      if (!correct) {
        this.errorAt.add(idx);
        const k = target.toLocaleLowerCase('tr-TR');
        this.errorChars[k] = (this.errorChars[k] ?? 0) + 1;
      }
      if (ghost) this.ghosts++;
      if (correct && rt !== null) {
        this.rts.push(rt);
        this.intervals.push(rt);
      }
      this.tally(target.toLocaleLowerCase('tr-TR'), correct);
      const p1 = this.text[idx - 1];
      if (p1 && !isSeparator(p1) && !isSeparator(target)) this.tally((p1 + target).toLocaleLowerCase('tr-TR'), correct);
      if (this.stats) {
        recordKeystroke(this.stats, {
          target,
          correct,
          rt,
          prev1: this.text[idx - 1],
          prev2: this.text[idx - 2],
          ghost,
          now: this.wallClock(),
        });
      }
    }

    let advanced = false;
    if (correct) {
      this.pos++;
      advanced = true;
    } else if (this.errorMode === 'fluent') {
      this.wrongTyped.set(idx, typed);
      this.pos++;
      advanced = true;
    }
    let wordDone = false;
    if (advanced) {
      const next = this.text[this.pos];
      wordDone = !isSeparator(target) && (isSeparator(next) || next === undefined);
      if (wordDone) this.words++;
    }
    return {
      kind: correct ? 'correct' : 'error',
      index: idx,
      target,
      typed,
      ghost,
      wordDone,
      done: this.done,
      rt,
    };
  }

  /** Akıcı modda bir karakter geri */
  backspace(): boolean {
    if (this.errorMode !== 'fluent' || this.pos === 0) return false;
    this.pos--;
    this.wrongTyped.delete(this.pos);
    return true;
  }

  private tally(id: string, ok: boolean): void {
    const r = this.roundAcc.get(id) ?? { n: 0, ok: 0 };
    r.n++;
    if (ok) r.ok++;
    this.roundAcc.set(id, r);
  }

  private ignored(typed: string): KeyResult {
    return { kind: 'ignored', index: this.pos, target: '', typed, ghost: false, wordDone: false, done: true, rt: null };
  }

  result(now = this.lastTime): RoundResult {
    const chars = this.recorded.size;
    const correctFirst = chars - this.errorAt.size;
    const durationMs = this.startTime ? Math.max(1, now - this.startTime) : 0;
    return {
      chars,
      correctFirst,
      accuracy: chars ? correctFirst / chars : 1,
      wpm: durationMs > 0 ? (this.pos / 5) / (durationMs / 60000) : 0,
      durationMs,
      ghosts: this.ghosts,
      errors: this.errorAt.size,
      regularity: regularity(this.intervals),
      medianRt: median(this.rts),
      words: this.words,
      errorChars: { ...this.errorChars },
    };
  }
}

/** Ritim düzenliliği: 1 - değişim katsayısı (0..1) */
export function regularity(intervals: number[]): number {
  if (intervals.length < 4) return 1;
  const mean = intervals.reduce((a, b) => a + b, 0) / intervals.length;
  const variance = intervals.reduce((a, b) => a + (b - mean) ** 2, 0) / intervals.length;
  const cv = Math.sqrt(variance) / mean;
  return Math.max(0, Math.min(1, 1 - cv));
}
