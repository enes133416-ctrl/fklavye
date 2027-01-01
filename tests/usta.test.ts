import { describe, expect, it } from 'vitest';
import { isLetter } from '../src/layout/turkish';
import { BACKSPACE, CAPS, CTRL, CTRL_CHARS, ENTER, LESSONS, openKeys, SHIFT, TAB, trackedKeys } from '../usta/src/curriculum';
import { Core, summarize } from '../usta/src/core';
import { advance, grade, mustErase, textFor } from '../usta/src/engine';
import { KEY, load, newSave, parseSave, type Step } from '../usta/src/store';
import { newWords, wordPool } from '../usta/src/textgen';

const play = (text: string, ms: number, wrongAt: (ch: string, i: number) => boolean = () => false) =>
  summarize(text, [...text].map((c, i) => ({ ms: i ? ms : 0, ok: !wrongAt(c, i) })));

describe('müfredat', () => {
  it('her tuşlu ders 3–6 yeni tuş ve 1–2 yazılabilir yeni kelime ekler', () => {
    LESSONS.forEach((l, i) => {
      if (l.keys.length) expect(l.keys.length, l.id).toBeGreaterThanOrEqual(3);
      expect(l.keys.length, l.id).toBeLessThanOrEqual(6);
      expect(newWords(i), l.id).toEqual(l.words);
      expect(l.words.length).toBe(2);
    });
  });
  it('tüm harfler ve istenen özel tuşlar öğretilir', () => {
    const all = openKeys(LESSONS.length - 1);
    for (const k of [...'abcçdefgğhıijklmnoöprsştuüvyzqwx', SHIFT, CAPS, CTRL, BACKSPACE, TAB, ENTER]) expect(all.has(k), k).toBe(true);
    expect(wordPool(6)).toEqual(expect.arrayContaining(['shift', 'caps', 'ctrl', 'backspace', 'tab', 'enter']));
  });
});

describe('metin', () => {
  it('yalnız öğrenilen tuşları kullanır; sınav her yeni tuşu en az 4 kez sorar', () => {
    LESSONS.forEach((l, i) => {
      const open = openKeys(i);
      for (const step of ['intro', 'words', 'exam', 'repair'] as Step[]) {
        if (step === 'intro' && !l.keys.length) continue;
        for (let n = 0; n < 15; n++) {
          const t = textFor({ ...newSave(), lesson: i, step }, step);
          expect(t).not.toMatch(/undefined|  |^ | $/);
          for (const c of t) if (c !== ' ') for (const k of trackedKeys(c)) expect(open.has(k) || (k === SHIFT && open.has(CAPS)), `${l.id} ${step} ${JSON.stringify(c)}`).toBe(true);
          expect([...t].filter((c) => c === CAPS).length % 2).toBe(0);
          if (step === 'exam') {
            expect(t.length).toBeGreaterThan(100);
            expect(t.length).toBeLessThan(260);
            for (const k of l.keys) expect([...t].filter((c) => trackedKeys(c).includes(k)).length, `${l.id} ${k}`).toBeGreaterThanOrEqual(4);
          }
        }
      }
    });
  });
});

describe('çekirdek', () => {
  it('yanlış harf silinmeden ilerlemez ve konum bir kez hatalı sayılır', () => {
    const c = new Core('ak', true);
    expect(c.input('e', 1000)).toBe('error');
    expect(c.input('a', 1100)).toBe('fix-first');
    expect(c.input(BACKSPACE, 1200)).toBe('fixed');
    expect(c.input('a', 1300)).toBe('ok');
    expect(c.input('k', 1400)).toBe('ok');
    expect(c.recs).toEqual([{ ms: 300, ok: false }, { ms: 100, ok: true }]);
  });
  it('Caps Lock yanlış durumdaysa hata sayılmaz', () => {
    const c = new Core('a', true);
    expect(c.input('A', 0, true)).toBe('caps');
    expect(c.input('a', 10, false)).toBe('ok');
    expect(c.result().acc).toBe(1);
  });
  it('yarım tur aynı yerden sürer', () => {
    const c = new Core('kalem', true);
    c.input('k', 1000);
    c.input('a', 1500);
    const s = JSON.parse(JSON.stringify(c.snapshot()));
    const d = new Core(s.text, true, s.recs);
    expect(d.target).toBe('l');
    expect(d.result().wpm).toBe(c.result().wpm);
  });
  it('Caps Lock’la yazılan büyük harf Shift sayılmaz', () => {
    expect(play(`${CAPS}AL${CAPS} A`, 100).keys[SHIFT].n).toBe(1);
  });
});

describe('ders kilidi', () => {
  const at = (lesson: number, step: Step) => ({ ...newSave(), lesson, step });

  it('hız veya doğruluk eksikse sonraki ders açılmaz', () => {
    const slow = at(0, 'exam');
    expect(advance(slow, play(textFor(slow, 'exam'), 3000)).lessonDone).toBe(false);
    expect([slow.lesson, slow.step]).toEqual([0, 'repair']);
    const sloppy = at(0, 'exam');
    expect(advance(sloppy, play(textFor(sloppy, 'exam'), 200, (_, i) => i % 5 === 0)).lessonDone).toBe(false);
    expect(sloppy.lesson).toBe(0);
  });
  it('tek bir yeni tuş oturmasa bile geçilmez, onarım o tuşa odaklanır', () => {
    const s = at(0, 'exam');
    const a = advance(s, play(textFor(s, 'exam'), 200, (c) => c === 'i'));
    expect(a.grade.weak.map((w) => w.key)).toEqual(['i']);
    expect(s.repair).toEqual(['i']);
    expect([...textFor(s, 'repair')].filter((c) => c === 'i').length).toBeGreaterThan(8);
  });
  it('hedef tutunca her ders sırayla geçilir ve sonuncuda kalınır', () => {
    const s = newSave();
    for (let i = 0; i < LESSONS.length; i++) {
      expect(s.lesson).toBe(i);
      s.step = 'exam';
      expect(advance(s, play(textFor(s, 'exam'), 150)).lessonDone, LESSONS[i].id).toBe(true);
    }
    expect(Object.keys(s.passed).length).toBe(LESSONS.length);
    expect(s.lesson).toBe(LESSONS.length - 1);
  });
  it('kısa tanışma turu dersi geçiremez', () => {
    const s = newSave();
    advance(s, play(textFor(s, 'intro'), 100));
    expect([s.lesson, s.step]).toEqual([0, 'words']);
  });
  it('sınavda hiç çıkmayan tuş öğrenilmiş sayılmaz', () => {
    expect(grade(play('kalem kalem', 100), ['i'], 0.9, 10).passed).toBe(false);
  });
  it('Backspace öğrenilene kadar yanlış harf yalnız yeniden denenir', () => {
    expect(mustErase(at(0, 'exam'))).toBe(false);
    expect(mustErase(at(1, 'words'))).toBe(true);
  });
});

describe('kayıt', () => {
  const mem = () => {
    const m = new Map<string, string>();
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
  };
  it('eski siteden ayrı anahtara yazılır ve tam geri okunur', () => {
    expect(KEY).not.toBe('fklavye:v1');
    const s = { ...newSave(), lesson: 4, step: 'repair' as Step, repair: ['ç'], resume: { text: 'kalem', recs: [{ ms: 0, ok: true }] } };
    expect(parseSave(JSON.stringify(s))).toEqual(s);
  });
  it('bozuk kayıt silinmez, yedeklenir', () => {
    const st = mem();
    st.setItem(KEY, '{bozuk');
    expect(load(st).lesson).toBe(0);
    expect(st.getItem(KEY + ':bozuk')).toBe('{bozuk');
  });
  it('kısayollarda Ctrl tuşu izlenir, harf değil', () => {
    expect(trackedKeys(CTRL_CHARS[0])).toEqual([CTRL]);
    expect(isLetter('ğ')).toBe(true);
  });
});
