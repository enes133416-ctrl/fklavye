/**
 * Yazma çekirdeği. Her konum için yalnız { süre, ilk denemede doğru mu } tutulur;
 * tüm sonuçlar bundan hesaplanır. Böylece yarım kalan tur aynen kaydedilip sürdürülebilir.
 */
import { BACKSPACE, CAPS, CTRL_CHARS, SHIFT, trackedKeys } from './curriculum';

/** Bundan uzun duraksamalar hızdan sayılmaz (telefona bakmak gibi) */
export const IDLE_MS = 5000;

export interface Rec {
  ms: number;
  ok: boolean;
}

export interface Snapshot {
  text: string;
  recs: Rec[];
}

export type Outcome = 'ok' | 'error' | 'fixed' | 'fix-first' | 'caps' | 'ignored';

export interface KeyResult {
  n: number;
  ok: number;
  ms: number[];
}

export interface Result {
  chars: number;
  acc: number;
  wpm: number;
  ms: number;
  keys: Record<string, KeyResult>;
}

export class Core {
  readonly recs: Rec[];
  /** Backspace ile silinmeyi bekleyen yanlış karakter */
  wrong: string | null = null;
  private missed = false;
  private last = 0;
  private acc = 0;

  constructor(
    readonly text: string,
    /** true: yanlış harf Backspace ile silinmeden devam edilmez */
    readonly mustErase: boolean,
    recs: Rec[] = [],
  ) {
    this.recs = recs.slice(0, text.length);
  }

  get pos(): number {
    return this.recs.length;
  }
  get done(): boolean {
    return this.pos >= this.text.length;
  }
  get target(): string {
    return this.text[this.pos] ?? '';
  }
  /** Bu konumda Caps Lock açık olmalı mı? */
  get capsWanted(): boolean {
    let n = 0;
    for (let i = 0; i < this.pos; i++) if (this.text[i] === CAPS) n++;
    return n % 2 === 1;
  }

  snapshot(): Snapshot {
    return { text: this.text, recs: this.recs };
  }

  /** Duraklatma: aradaki süre sayılmaz */
  pause(): void {
    this.last = 0;
  }

  input(ch: string, now: number, capsOn = false): Outcome {
    if (this.done) return 'ignored';
    if (this.last) this.acc += Math.min(IDLE_MS, Math.max(0, now - this.last));
    this.last = now;
    if (this.wrong !== null) {
      if (ch !== BACKSPACE) return 'fix-first';
      this.wrong = null;
      return 'fixed';
    }
    const t = this.target;
    if (ch === t) {
      this.recs.push({ ms: Math.round(this.acc), ok: !this.missed });
      this.acc = 0;
      this.missed = false;
      return 'ok';
    }
    if (ch === CAPS || ch === BACKSPACE) return 'ignored';
    // Caps Lock yanlış durumda kaldıysa bu bir harf hatası değildir
    if (capsOn !== this.capsWanted && ch.toLocaleLowerCase('tr-TR') === t.toLocaleLowerCase('tr-TR')) return 'caps';
    this.missed = true;
    if (this.mustErase) this.wrong = ch;
    return 'error';
  }

  result(): Result {
    return summarize(this.text, this.recs);
  }
}

export function summarize(text: string, recs: readonly Rec[]): Result {
  const keys: Record<string, KeyResult> = {};
  let ok = 0;
  let ms = 0;
  let strokes = 0;
  let caps = false;
  recs.forEach((r, i) => {
    const ch = text[i];
    if (r.ok) ok++;
    // İlk vuruşun süresi yoktur
    if (r.ms > 0) {
      ms += r.ms;
      strokes += CTRL_CHARS.includes(ch) ? 2 : 1;
    }
    if (ch === CAPS) caps = !caps;
    for (const k of trackedKeys(ch)) {
      if (caps && k === SHIFT) continue; // büyük harf Caps Lock'tan geliyor
      const s = (keys[k] ??= { n: 0, ok: 0, ms: [] });
      s.n++;
      if (r.ok) {
        s.ok++;
        if (r.ms > 0) s.ms.push(r.ms);
      }
    }
  });
  return { chars: recs.length, acc: recs.length ? ok / recs.length : 1, wpm: ms ? strokes / 5 / (ms / 60000) : 0, ms, keys };
}
