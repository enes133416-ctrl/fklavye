/** Satır dışı modlar (Yağmur, Ritim) için vuruş sayacı ve istatistik kaydı */
import { isQGhost } from '../layout/fLayout';
import { MAX_RT, median, recordKeystroke, type StatsData } from '../engine/stats';
import { regularity, type RoundResult } from '../engine/typingCore';

export class Tally {
  chars = 0;
  correct = 0;
  ghosts = 0;
  words = 0;
  typed = 0;
  start = 0;
  last = 0;
  intervals: number[] = [];
  rts: number[] = [];
  roundAcc = new Map<string, { n: number; ok: number }>();
  errorChars: Record<string, number> = {};
  private lastOk = 0;

  constructor(private stats: StatsData) {}

  /** Hedefi belli bir vuruş */
  key(target: string, typed: string, code: string, now: number, prev1?: string, prev2?: string): { ok: boolean; ghost: boolean; rt: number | null } {
    if (!this.start) this.start = now;
    const ok = typed === target;
    const ghost = !ok && isQGhost(target, code);
    const rt = this.lastOk && now - this.lastOk <= MAX_RT ? now - this.lastOk : null;
    this.chars++;
    if (ok) {
      this.correct++;
      this.typed++;
      if (rt !== null) {
        this.rts.push(rt);
        this.intervals.push(rt);
      }
      this.lastOk = now;
    } else {
      const k = target.toLocaleLowerCase('tr-TR');
      this.errorChars[k] = (this.errorChars[k] ?? 0) + 1;
    }
    if (ghost) this.ghosts++;
    this.last = now;
    const id = target.toLocaleLowerCase('tr-TR');
    const r = this.roundAcc.get(id) ?? { n: 0, ok: 0 };
    r.n++;
    if (ok) r.ok++;
    this.roundAcc.set(id, r);
    recordKeystroke(this.stats, { target, correct: ok, rt: ok ? rt : null, prev1, prev2, ghost, now: Date.now() });
    return { ok, ghost, rt };
  }

  /** Hedefsiz hata (ör. hiçbir kelimeyle eşleşmeyen harf) */
  stray(now: number): void {
    if (!this.start) this.start = now;
    this.chars++;
    this.last = now;
    this.lastOk = 0;
  }

  /** Kaçırılan nota vb. */
  miss(target: string, now: number): void {
    if (!this.start) this.start = now;
    this.chars++;
    const k = target.toLocaleLowerCase('tr-TR');
    this.errorChars[k] = (this.errorChars[k] ?? 0) + 1;
    this.lastOk = 0;
  }

  /** Ritim/Yağmur'da boşluk vb. sayılmayan ama ritmi sürdüren vuruş */
  resetRhythm(): void {
    this.lastOk = 0;
  }

  result(now = this.last): RoundResult {
    const durationMs = this.start ? Math.max(1, now - this.start) : 0;
    return {
      chars: this.chars,
      correctFirst: this.correct,
      accuracy: this.chars ? this.correct / this.chars : 1,
      wpm: durationMs ? this.typed / 5 / (durationMs / 60000) : 0,
      durationMs,
      ghosts: this.ghosts,
      errors: this.chars - this.correct,
      regularity: regularity(this.intervals),
      medianRt: median(this.rts),
      words: this.words,
      errorChars: { ...this.errorChars },
    };
  }
}
