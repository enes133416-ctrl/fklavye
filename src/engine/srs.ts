/**
 * Basit SM-2 benzeri aralıklı tekrar. Aralıklar saat cinsindendir; çünkü
 * öğrenme birimi tuş/bigram ve kullanıcı günde birkaç mikro seans yapıyor.
 */
export interface SrsState {
  reps: number;
  ease: number; // 1.3 .. 2.8
  intervalH: number; // saat
  due: number; // epoch ms
}

export const HOUR = 3600_000;

export function newSrs(now: number): SrsState {
  return { reps: 0, ease: 2.3, intervalH: 0, due: now };
}

/** Bir turdaki doğruluktan 0..5 kalite notu */
export function qualityFromAccuracy(acc: number): number {
  if (acc >= 0.97) return 5;
  if (acc >= 0.92) return 4;
  if (acc >= 0.85) return 3;
  if (acc >= 0.7) return 2;
  return 1;
}

export function reviewSrs(s: SrsState, quality: number, now: number): SrsState {
  const q = Math.max(0, Math.min(5, quality));
  let { reps, ease, intervalH } = s;
  if (q < 3) {
    reps = 0;
    intervalH = 2;
  } else {
    reps += 1;
    if (reps === 1) intervalH = 6;
    else if (reps === 2) intervalH = 24;
    else intervalH = Math.round(intervalH * ease);
  }
  ease = Math.max(1.3, Math.min(2.8, ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))));
  return { reps, ease, intervalH, due: now + intervalH * HOUR };
}

/** Ne kadar gecikmiş (0 = vakti gelmedi, 1 = bir aralık kadar gecikti) */
export function overdueRatio(s: SrsState, now: number): number {
  if (now < s.due) return 0;
  const span = Math.max(1, s.intervalH) * HOUR;
  return (now - s.due) / span + 0.01;
}
