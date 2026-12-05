import { describe, it, expect } from 'vitest';
import { generateWords, generateText, pseudoWord, wordPool, introText, storyLines, normalizeCustomText, decorate } from '../src/engine/textgen';
import { mulberry32 } from '../src/engine/rng';
import { updateDifficulty, newDifficulty, paramsFor } from '../src/engine/difficulty';
import { FatigueMonitor } from '../src/engine/fatigue';
import { newSrs, reviewSrs, HOUR, overdueRatio } from '../src/engine/srs';
import { TypingCore, regularity } from '../src/engine/typingCore';
import { emptyStats, recordKeystroke, median, percentile } from '../src/engine/stats';
import { mastery, targetMsPerChar } from '../src/engine/mastery';
import { checkUnlock, INITIAL_KEYS, nextLockedKey, UNLOCK_ORDER, UNITS, SHIFT_KEY } from '../src/engine/progression';
import { isVowel } from '../src/layout/turkish';
import { WORDS_TR } from '../src/data/words-tr';

const AKEM = new Set(['a', 'k', 'e', 'm']);

function pronounceable(w: string): boolean {
  // Üç ünsüz veya üç ünlü yan yana yok, aynı harf 3 kez tekrar etmiyor
  let cons = 0;
  let vow = 0;
  for (let i = 0; i < w.length; i++) {
    if (isVowel(w[i])) { vow++; cons = 0; } else { cons++; vow = 0; }
    if (cons >= 3 || vow >= 3) return false;
    if (i >= 2 && w[i] === w[i - 1] && w[i] === w[i - 2]) return false;
  }
  return true;
}

describe('kelime listesi', () => {
  it('~3000 benzersiz, küçük harfli Türkçe kelime', () => {
    expect(WORDS_TR.length).toBeGreaterThan(2800);
    expect(new Set(WORDS_TR).size).toBe(WORDS_TR.length);
    for (const w of WORDS_TR) expect(w).toMatch(/^[a-zçğıöşü]+$/);
  });
});

describe('metin üretici', () => {
  it('sadece açık tuşları kullanır', () => {
    const rng = mulberry32(1);
    for (let i = 0; i < 20; i++) {
      const words = generateWords({ open: AKEM, level: Math.random(), count: 20, rng });
      for (const w of words) for (const c of w) expect(AKEM.has(c), `${w}`).toBe(true);
    }
  });

  it('başlangıç (a k e m) için gerçek veya telaffuz edilebilir kelimeler, tekdüze dizi yok', () => {
    const rng = mulberry32(7);
    const words = generateWords({ open: AKEM, level: 0.2, count: 200, rng });
    const real = new Set(wordPool(AKEM));
    let realCount = 0;
    for (const w of words) {
      if (real.has(w)) realCount++;
      else expect(pronounceable(w), w).toBe(true);
      expect(w.length).toBeGreaterThanOrEqual(2);
      // En az bir ünlü
      expect([...w].some(isVowel), w).toBe(true);
    }
    expect(realCount).toBeGreaterThan(20);
  });

  it('ardışık tekrar yok', () => {
    const rng = mulberry32(3);
    const open = new Set('akemiluytüın'.split(''));
    const words = generateWords({ open, level: 0.5, count: 300, rng });
    for (let i = 1; i < words.length; i++) expect(words[i]).not.toBe(words[i - 1]);
  });

  it('zayıf tuş ağırlıklandırılır ama metnin çoğunluğu rahat kalır', () => {
    const open = new Set('akemiluytüınrdos'.split(''));
    const rng = mulberry32(11);
    const weak = (k: string) => (k === 'd' ? 1 : 0.05);
    const words = generateWords({ open, level: 0.5, count: 400, rng, keyWeakness: weak });
    const withD = words.filter((w) => w.includes('d')).length / words.length;
    const base = generateWords({ open, level: 0.5, count: 400, rng: mulberry32(11) }).filter((w) => w.includes('d')).length / 400;
    expect(withD).toBeGreaterThan(base);
    expect(withD).toBeLessThan(0.6);
  });

  it('odak tuşu (yeni tuş) bol kullanılır', () => {
    const open = new Set('akemilu'.split(''));
    const words = generateWords({ open, level: 0.2, count: 100, rng: mulberry32(5), focus: ['u'], focusShare: 0.7, weakShare: 0 });
    expect(words.filter((w) => w.includes('u')).length).toBeGreaterThan(50);
  });

  it('zorluk kelime uzunluğunu etkiler', () => {
    const open = new Set(UNLOCK_ORDER.slice(0, 24));
    const avg = (lvl: number) => {
      const ws = generateWords({ open, level: lvl, count: 300, rng: mulberry32(9) });
      return ws.reduce((a, w) => a + w.length, 0) / ws.length;
    };
    expect(avg(1)).toBeGreaterThan(avg(0) + 1);
  });

  it('sözde kelime ünlü uyumuna ve ğ kuralına uyar', () => {
    const rng = mulberry32(2);
    const open = new Set('aeğkm'.split(''));
    for (let i = 0; i < 200; i++) {
      const w = pseudoWord(rng, open, 3, 6, 'ğ');
      expect(w[0]).not.toBe('ğ');
      expect(pronounceable(w), w).toBe(true);
    }
  });

  it('noktalama ve büyük harf açıksa cümle yapısı', () => {
    const open = new Set(['a', 'k', 'e', 'm', '.', ',']);
    const s = decorate(['kek', 'ama', 'mek', 'ek', 'kem', 'mama', 'ekmek', 'eme', 'ama', 'kek'], { open, shift: true, rng: mulberry32(1) });
    expect(s[0]).toBe('K');
    expect(s.endsWith('.')).toBe(true);
    const t = generateText({ open: AKEM, level: 0.3, count: 10, rng: mulberry32(1) });
    expect(t).not.toMatch(/[.,A-Z]/);
  });

  it('tanışma metni yeni tuşu çokça içerir', () => {
    const open = new Set('akemi'.split(''));
    const t = introText('i', open, mulberry32(4));
    const count = [...t].filter((c) => c === 'i').length;
    expect(count).toBeGreaterThan(10);
  });

  it('hikâye cümleleri yalnızca açık tuşlarla', () => {
    const open = new Set(UNLOCK_ORDER.slice(0, 31));
    const lines = storyLines(open, false);
    expect(lines.length).toBeGreaterThan(10);
    for (const l of lines) for (const c of l) if (c !== ' ') expect(open.has(c), l).toBe(true);
  });

  it('özel metin normalleştirme', () => {
    expect(normalizeCustomText('“Merhaba”  dünya…\n€')).toBe('"Merhaba" dünya...');
  });
});

describe('uyarlanabilir zorluk (%85 kuralı)', () => {
  it('yüksek doğrulukta artar, düşükte azalır', () => {
    let s = newDifficulty();
    const start = s.level;
    s = updateDifficulty(s, 0.98);
    expect(s.level).toBeGreaterThan(start);
    const up = s.level;
    s = updateDifficulty(s, 0.8);
    expect(s.level).toBeLessThan(up);
  });
  it('yavaşlamada sessizce düşer', () => {
    const s = updateDifficulty({ level: 0.6, recent: [] }, 0.96, 1.3);
    expect(s.level).toBeLessThan(0.6);
  });
  it('sınırlar 0..1 ve parametreler monoton', () => {
    let s = newDifficulty();
    for (let i = 0; i < 30; i++) s = updateDifficulty(s, 1);
    expect(s.level).toBe(1);
    for (let i = 0; i < 30; i++) s = updateDifficulty(s, 0.5);
    expect(s.level).toBe(0);
    expect(paramsFor(1).maxLen).toBeGreaterThan(paramsFor(0).maxLen);
    expect(paramsFor(1).weakShare).toBeLessThanOrEqual(0.4);
  });
});

describe('yorgunluk algılama', () => {
  it('hata artışı + yavaşlama → mola önerisi', () => {
    const f = new FatigueMonitor();
    let t = 0;
    for (let i = 0; i < 100; i++) { t += 300; f.push(t, i % 25 !== 0, 300); }
    for (let i = 0; i < 80; i++) { t += 380; f.push(t, i % 6 !== 0, 380); }
    expect(f.check(t).tired).toBe(true);
    // Bekleme süresi içinde tekrar önerme
    expect(f.check(t + 1000).tired).toBe(false);
  });
  it('istikrarlı performansta öneri yok', () => {
    const f = new FatigueMonitor();
    let t = 0;
    for (let i = 0; i < 200; i++) { t += 300; f.push(t, i % 20 !== 0, 300); }
    expect(f.check(t).tired).toBe(false);
  });
});

describe('aralıklı tekrar', () => {
  it('başarıda aralık uzar, başarısızlıkta sıfırlanır', () => {
    let s = newSrs(0);
    s = reviewSrs(s, 5, 0);
    expect(s.intervalH).toBe(6);
    s = reviewSrs(s, 5, 0);
    expect(s.intervalH).toBe(24);
    s = reviewSrs(s, 4, 0);
    expect(s.intervalH).toBeGreaterThan(24);
    s = reviewSrs(s, 1, 0);
    expect(s.reps).toBe(0);
    expect(s.intervalH).toBe(2);
    expect(overdueRatio(s, 0)).toBe(0);
    expect(overdueRatio(s, 10 * HOUR)).toBeGreaterThan(1);
  });
});

describe('yazma çekirdeği', () => {
  it('hatada dur modu: yanlış tuşta ilerlemez, hayaleti sayar', () => {
    const stats = emptyStats();
    const c = new TypingCore('ak ek', 'stop', stats);
    expect(c.input('a', 'KeyF', 0).kind).toBe('correct');
    // hedef "k", kullanıcı Q alışkanlığıyla fiziksel KeyK'ya bastı (F'de m)
    const r = c.input('m', 'KeyK', 200);
    expect(r.kind).toBe('error');
    expect(r.ghost).toBe(true);
    expect(c.pos).toBe(1);
    const r2 = c.input('k', 'KeyJ', 400);
    expect(r2.wordDone).toBe(true);
    for (const [ch, code] of [[' ', 'Space'], ['e', 'KeyD'], ['k', 'KeyJ']] as const) c.input(ch, code, 600);
    expect(c.done).toBe(true);
    const res = c.result();
    expect(res.chars).toBe(5);
    expect(res.errors).toBe(1);
    expect(res.accuracy).toBeCloseTo(0.8);
    expect(res.ghosts).toBe(1);
    expect(stats.keys['k'].ghosts).toBe(1);
    expect(stats.bigrams['ak']).toBeDefined();
    expect(stats.totals.ghosts).toBe(1);
  });
  it('akıcı mod: hata işaretlenir, devam edilir', () => {
    const c = new TypingCore('kem', 'fluent');
    c.input('k', 'KeyJ', 0);
    c.input('x', 'KeyX', 100);
    expect(c.pos).toBe(2);
    expect(c.wrongTyped.get(1)).toBe('x');
    expect(c.backspace()).toBe(true);
    expect(c.pos).toBe(1);
  });
  it('ritim düzenliliği', () => {
    expect(regularity([300, 300, 300, 300, 300])).toBeCloseTo(1);
    expect(regularity([100, 600, 100, 600, 100])).toBeLessThan(0.5);
  });
});

describe('istatistik ve ustalık', () => {
  it('medyan / p90', () => {
    expect(median([1, 3, 2])).toBe(2);
    expect(percentile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 0.9)).toBe(9);
  });
  it('ustalık doğruluk ve hızla artar', () => {
    const fast = emptyStats();
    const slow = emptyStats();
    for (let i = 0; i < 40; i++) {
      recordKeystroke(fast, { target: 'a', correct: true, rt: 250, prev1: 'k', ghost: false, now: i });
      recordKeystroke(slow, { target: 'a', correct: i % 5 !== 0, rt: 900, prev1: 'k', ghost: false, now: i });
    }
    const t = targetMsPerChar(25);
    expect(mastery(fast.keys.a, t)).toBeGreaterThan(0.9);
    expect(mastery(slow.keys.a, t)).toBeLessThan(0.5);
  });
});

describe('kademeli tuş açılması', () => {
  it('A K E M ile başlar, sırayla açılır', () => {
    expect(INITIAL_KEYS).toEqual(['a', 'k', 'e', 'm']);
    expect(nextLockedKey(INITIAL_KEYS)).toBe('i');
    expect(UNITS[0].keys).toEqual(INITIAL_KEYS);
    expect(UNLOCK_ORDER).toContain(SHIFT_KEY);
    expect(new Set(UNLOCK_ORDER).size).toBe(UNLOCK_ORDER.length);
  });
  it('eşik: %92 doğruluk ve hedef hızın %70\'i', () => {
    const t = targetMsPerChar(25); // 480ms
    const good = emptyStats();
    const bad = emptyStats();
    for (let i = 0; i < 30; i++) {
      for (const k of INITIAL_KEYS) {
        recordKeystroke(good, { target: k, correct: true, rt: 500, ghost: false, now: i });
        recordKeystroke(bad, { target: k, correct: i % 4 !== 0, rt: 500, ghost: false, now: i });
      }
    }
    expect(checkUnlock(good, INITIAL_KEYS, t).ready).toBe(true);
    expect(checkUnlock(bad, INITIAL_KEYS, t).ready).toBe(false);
    expect(checkUnlock(emptyStats(), INITIAL_KEYS, t).ready).toBe(false);
  });
});
