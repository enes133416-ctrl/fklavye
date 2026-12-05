/**
 * Uyarlanabilir zorluk: "%85 kuralı".
 * Hedef: turların ~%85–92'si başarılı. Doğruluk >%95 → zorlaştır;
 * <%85 veya yavaşlama → sessizce kolaylaştır.
 */
export interface DifficultyState {
  level: number; // 0..1
  recent: Array<{ acc: number; ok: boolean }>;
}

export const SUCCESS_ACC = 0.9;

export function newDifficulty(): DifficultyState {
  return { level: 0.25, recent: [] };
}

/**
 * @param acc tur doğruluğu (0..1)
 * @param slowdown tur medyan tepki süresi / önceki turların medyanı (1 = aynı)
 */
export function updateDifficulty(s: DifficultyState, acc: number, slowdown = 1): DifficultyState {
  const ok = acc >= SUCCESS_ACC;
  const recent = [...s.recent, { acc, ok }].slice(-10);
  let level = s.level;
  if (acc >= 0.95 && slowdown <= 1.1) level += 0.08;
  else if (acc < 0.85 || slowdown > 1.2) level -= 0.12;
  else {
    const rate = successRate(recent);
    if (recent.length >= 4) {
      if (rate > 0.92) level += 0.03;
      else if (rate < 0.85) level -= 0.04;
    }
  }
  return { level: clamp01(level), recent };
}

export function successRate(recent: DifficultyState['recent']): number {
  if (!recent.length) return 1;
  return recent.filter((r) => r.ok).length / recent.length;
}

export interface DifficultyParams {
  minLen: number;
  maxLen: number;
  /** Zayıf tuş/bigram içeren kelimelerin oranı (en fazla %40 → metnin ≥%60'ı rahat) */
  weakShare: number;
  /** Tempo çarpanı (oyunlarda hız) */
  tempo: number;
  words: number;
}

export function paramsFor(level: number): DifficultyParams {
  const l = clamp01(level);
  return {
    minLen: 2 + Math.round(l * 2),
    maxLen: 4 + Math.round(l * 6),
    weakShare: 0.2 + 0.2 * l,
    tempo: 0.75 + 0.6 * l,
    words: 10 + Math.round(l * 8),
  };
}

function clamp01(x: number): number {
  return Math.max(0, Math.min(1, x));
}
