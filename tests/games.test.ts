import { describe, it, expect } from 'vitest';
import { ghostProgress, buildCurve } from '../src/games/race';
import { nextBpm, MIN_BPM, MAX_BPM } from '../src/games/rhythm';
import { customLines, allLettersOpen } from '../src/games/story';
import { levelFromXp, xpForLevel } from '../src/stats/rewards';
import { UNLOCK_ORDER } from '../src/engine/progression';

describe('Hayalet Yarışı', () => {
  it('eğri doğrusal bir turda ilerlemeyi doğru verir', () => {
    const times = Array.from({ length: 100 }, (_, i) => (i + 1) * 100); // 10 sn
    const curve = buildCurve(times);
    expect(curve.length).toBe(41);
    const best = { curve, cpm: 600, at: 0 };
    expect(ghostProgress(best, 0, 0)).toBe(0);
    expect(ghostProgress(best, 0, 5000)).toBeCloseTo(0.5, 1);
    expect(ghostProgress(best, 0, 20000)).toBe(1);
  });
  it('en iyi tur yoksa ortalama hızla ilerler', () => {
    expect(ghostProgress(null, 80, 60000)).toBeCloseTo(1);
  });
});

describe('Ritim temposu', () => {
  it('iyi turda artar, kötüde azalır, sınırlı', () => {
    expect(nextBpm(60, 0.95)).toBe(66);
    expect(nextBpm(60, 0.7)).toBe(54);
    expect(nextBpm(60, 0.85)).toBe(60);
    expect(nextBpm(MAX_BPM, 1)).toBe(MAX_BPM);
    expect(nextBpm(MIN_BPM, 0)).toBe(MIN_BPM);
  });
});

describe('Hikâye modu', () => {
  it('kullanıcı metni satırlara bölünür ve normalleşir', () => {
    const lines = customLines('Bir varmış bir yokmuş, evvel zaman içinde kalbur saman içinde… develer tellal iken pireler berber iken');
    expect(lines.length).toBeGreaterThan(1);
    for (const l of lines) expect(l.length).toBeLessThanOrEqual(70);
  });
  it('tüm harfler açık mı', () => {
    expect(allLettersOpen(UNLOCK_ORDER)).toBe(true);
    expect(allLettersOpen(['a', 'k'])).toBe(false);
  });
});

describe('XP ve seviye', () => {
  it('seviye eşikleri', () => {
    expect(levelFromXp(0)).toBe(1);
    expect(levelFromXp(99)).toBe(1);
    expect(levelFromXp(100)).toBe(2);
    expect(levelFromXp(xpForLevel(7))).toBe(7);
  });
});
