/**
 * Tuş / parmak / bigram / trigram istatistikleri.
 * Doğruluk: üstel hareketli ortalama. Tepki süresi: son N örnekten medyan ve p90.
 */
import { fingerForChar } from '../layout/fLayout';
import { isLetter } from '../layout/turkish';
import { newSrs, reviewSrs, qualityFromAccuracy, type SrsState } from './srs';

export interface ItemStat {
  n: number;
  ok: number;
  acc: number;
  rts: number[];
  last: number;
  ghosts: number;
  srs?: SrsState;
}

export interface StatsData {
  keys: Record<string, ItemStat>;
  fingers: Record<string, ItemStat>;
  bigrams: Record<string, ItemStat>;
  trigrams: Record<string, ItemStat>;
  totals: { keystrokes: number; correct: number; ghosts: number; words: number; activeMs: number };
}

export function emptyStats(): StatsData {
  return {
    keys: {},
    fingers: {},
    bigrams: {},
    trigrams: {},
    totals: { keystrokes: 0, correct: 0, ghosts: 0, words: 0, activeMs: 0 },
  };
}

export function newItem(): ItemStat {
  return { n: 0, ok: 0, acc: 0.85, rts: [], last: 0, ghosts: 0 };
}

const RT_KEEP = { keys: 30, fingers: 40, bigrams: 15, trigrams: 10 } as const;
const ALPHA = { keys: 0.08, fingers: 0.05, bigrams: 0.15, trigrams: 0.2 } as const;
/** Bu süreden uzun bekleme tepki süresi sayılmaz (duraklama) */
export const MAX_RT = 2500;
const MAX_TRIGRAMS = 4000;
const MAX_BIGRAMS = 1500;

export function updateItem(it: ItemStat, correct: boolean, rt: number | null, now: number, alpha: number, keep: number, ghost = false): void {
  it.n += 1;
  if (correct) it.ok += 1;
  // İlk birkaç denemede daha hızlı yakınsa
  const a = Math.max(alpha, 1 / (it.n + 1));
  it.acc = it.acc + a * ((correct ? 1 : 0) - it.acc);
  if (correct && rt !== null && rt > 0 && rt <= MAX_RT) {
    it.rts.push(Math.round(rt));
    if (it.rts.length > keep) it.rts.splice(0, it.rts.length - keep);
  }
  it.last = now;
  if (ghost) it.ghosts += 1;
}

export interface KeystrokeEvent {
  /** Beklenen karakter */
  target: string;
  /** Doğru mu */
  correct: boolean;
  /** Önceki tuştan bu tuşa ms (yoksa null) */
  rt: number | null;
  /** Hedef metindeki önceki iki karakter (bigram/trigram için) */
  prev1?: string;
  prev2?: string;
  ghost: boolean;
  now: number;
}

/** Bigram/trigram anahtarı: harf ve kelime içi olmalı */
function gram(chars: string[]): string | null {
  for (const c of chars) if (!c || !isLetter(c)) return null;
  return chars.join('').toLocaleLowerCase('tr-TR');
}

export function recordKeystroke(s: StatsData, ev: KeystrokeEvent): void {
  const key = ev.target.toLocaleLowerCase('tr-TR');
  const t = s.totals;
  t.keystrokes++;
  if (ev.correct) t.correct++;
  if (ev.ghost) t.ghosts++;
  if (ev.rt !== null && ev.rt <= MAX_RT) t.activeMs += ev.rt;

  if (key !== ' ') {
    const k = (s.keys[key] ??= newItem());
    updateItem(k, ev.correct, ev.rt, ev.now, ALPHA.keys, RT_KEEP.keys, ev.ghost);
  }
  const finger = fingerForChar(ev.target);
  if (finger && finger !== 'TH') {
    const f = (s.fingers[finger] ??= newItem());
    updateItem(f, ev.correct, ev.rt, ev.now, ALPHA.fingers, RT_KEEP.fingers, ev.ghost);
  }
  const bg = ev.prev1 ? gram([ev.prev1, ev.target]) : null;
  if (bg) {
    const b = (s.bigrams[bg] ??= newItem());
    updateItem(b, ev.correct, ev.rt, ev.now, ALPHA.bigrams, RT_KEEP.bigrams);
    const tg = ev.prev2 ? gram([ev.prev2, ev.prev1!, ev.target]) : null;
    if (tg) {
      const tr = (s.trigrams[tg] ??= newItem());
      updateItem(tr, ev.correct, ev.rt, ev.now, ALPHA.trigrams, RT_KEEP.trigrams);
    }
  }
}

/** Haritaların büyümesini sınırla: en eski görülenleri at */
export function pruneStats(s: StatsData): void {
  prune(s.trigrams, MAX_TRIGRAMS);
  prune(s.bigrams, MAX_BIGRAMS);
}

function prune(m: Record<string, ItemStat>, max: number): void {
  const entries = Object.entries(m);
  if (entries.length <= max) return;
  entries.sort((a, b) => a[1].last - b[1].last);
  for (let i = 0; i < entries.length - max; i++) delete m[entries[i][0]];
}

/** Bir tur sonunda tur içindeki doğruluğa göre aralıklı tekrar güncellemesi */
export function reviewRound(s: StatsData, roundAcc: Map<string, { n: number; ok: number }>, now: number): void {
  for (const [id, r] of roundAcc) {
    if (r.n < 3) continue;
    const item = id.length === 1 ? s.keys[id] : s.bigrams[id];
    if (!item) continue;
    item.srs = reviewSrs(item.srs ?? newSrs(now), qualityFromAccuracy(r.ok / r.n), now);
  }
}

export function median(xs: number[]): number {
  if (!xs.length) return NaN;
  const a = [...xs].sort((x, y) => x - y);
  const m = a.length >> 1;
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}

export function percentile(xs: number[], p: number): number {
  if (!xs.length) return NaN;
  const a = [...xs].sort((x, y) => x - y);
  const idx = Math.min(a.length - 1, Math.max(0, Math.ceil(p * a.length) - 1));
  return a[idx];
}
