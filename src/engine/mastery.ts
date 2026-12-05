import { median, type ItemStat } from './stats';

/** Hedef DBK (dakikada kelime, 5 karakter = 1 kelime) → karakter başına hedef ms */
export function targetMsPerChar(targetWpm: number): number {
  return 60000 / (Math.max(5, targetWpm) * 5);
}

export function wpmFromMsPerChar(ms: number): number {
  return ms > 0 ? 60000 / ms / 5 : 0;
}

/** 0..1 hız puanı: hedef süre / medyan tepki süresi */
export function speedScore(it: ItemStat | undefined, targetMs: number): number {
  if (!it || it.rts.length < 3) return 0;
  const m = median(it.rts);
  return Math.max(0, Math.min(1, targetMs / m));
}

/** 0..1 doğruluk puanı: %75 → 0, %98 → 1 */
export function accuracyScore(it: ItemStat | undefined): number {
  if (!it || it.n === 0) return 0;
  return Math.max(0, Math.min(1, (it.acc - 0.75) / 0.23));
}

/** Veri miktarına göre güven (az veriyle "usta" denmesin) */
export function confidence(it: ItemStat | undefined, needed = 20): number {
  if (!it) return 0;
  return Math.min(1, it.n / needed);
}

/** Ustalık puanı (0..1): doğruluk ve hızın birleşimi */
export function mastery(it: ItemStat | undefined, targetMs: number): number {
  if (!it || it.n === 0) return 0;
  const m = 0.6 * accuracyScore(it) + 0.4 * speedScore(it, targetMs);
  return m * confidence(it);
}

/** Zayıflık (0..1): metin üretiminde ağırlık için. Hiç görülmemiş = orta-yüksek */
export function weakness(it: ItemStat | undefined, targetMs: number): number {
  if (!it || it.n < 5) return 0.7;
  return 1 - (0.6 * accuracyScore(it) + 0.4 * speedScore(it, targetMs));
}
