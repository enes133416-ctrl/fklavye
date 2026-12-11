import { describe, it, expect } from 'vitest';
import { generateText, introText } from '../src/engine/textgen';
import { mulberry32 } from '../src/engine/rng';
import { charSet, extrasOpen, shiftOpen, UNITS, UNLOCK_ORDER } from '../src/engine/progression';
import { LESSONS } from '../src/games/lessons';
import { TypingCore } from '../src/engine/typingCore';
import { CAPS_KEY, CTRL_KEY, DIGITS, ENTER_KEY, NEWLINE, SHIFT_KEY, SHORTCUTS, displayChar, isShortcutChar, shortcutChars, shortcutFrom } from '../src/layout/special';
import { KEY_BY_CHAR } from '../src/layout/fLayout';
import { trLower } from '../src/layout/turkish';

/** Metindeki her karakter verilen tuş kümesiyle yazılabiliyor mu? */
function typeable(text: string, keys: string[], mode: 'virtual' | 'real' = 'virtual'): string[] {
  const open = charSet(keys);
  const shift = shiftOpen(keys);
  const ex = extrasOpen(keys);
  const sc = new Set(ex.ctrl ? shortcutChars(mode) : []);
  const bad: string[] = [];
  for (const c of text) {
    if (c === ' ') continue;
    if (c === NEWLINE) {
      if (!ex.enter) bad.push('↵');
      continue;
    }
    if (isShortcutChar(c)) {
      if (!sc.has(c)) bad.push(displayChar(c));
      continue;
    }
    if (open.has(c)) continue;
    const lower = trLower(c);
    // Büyük harf: Shift ya da Caps Lock
    if (lower !== c && open.has(lower) && (shift || ex.caps)) continue;
    // Shift'li sembol: açık kümede ve Shift açık
    const e = KEY_BY_CHAR.get(c);
    if (e?.shift && open.has(c) && shift) continue;
    bad.push(c);
  }
  return bad;
}

describe('özel tuşlar', () => {
  it('harflerden sonra rakam, Enter, Caps Lock, semboller ve Ctrl açılır', () => {
    const iQ = UNLOCK_ORDER.indexOf('x');
    for (const k of [...DIGITS, ENTER_KEY, CAPS_KEY, '?', '(', '+', CTRL_KEY]) expect(UNLOCK_ORDER.indexOf(k)).toBeGreaterThan(iQ);
    expect(UNLOCK_ORDER.indexOf(SHIFT_KEY)).toBeGreaterThan(0);
    expect(new Set(UNLOCK_ORDER).size).toBe(UNLOCK_ORDER.length);
    expect(UNITS.at(-1)!.keys).toEqual([CTRL_KEY]);
  });

  it('charSet sahte tuşları içermez', () => {
    const s = charSet(['a', SHIFT_KEY, ENTER_KEY, CAPS_KEY, CTRL_KEY, '1']);
    expect([...s].sort()).toEqual(['1', 'a']);
  });

  it('Ctrl kısayolları: Sanal F fiziksel konumdan, Gerçek F karakterden', () => {
    const c = SHORTCUTS.find((s) => s.letter === 'c')!;
    // F'de c, Q klavyedeki V tuşunun yerinde
    expect(shortcutFrom('KeyV', 'v', 'virtual')).toBe(c.ch);
    expect(shortcutFrom('KeyV', 'c', 'real')).toBe(c.ch);
    expect(shortcutFrom('KeyW', 'w', 'virtual')).toBeNull(); // F'de g: Ctrl+W'ye denk geldiği için yok
    expect(displayChar(c.ch)).toBe('Ctrl+C');
    // Ctrl+Z Sanal F'de (Q'da Ctrl+N'ye denk) sunulmaz
    const z = SHORTCUTS.find((s) => s.letter === 'z')!;
    expect(shortcutChars('virtual')).not.toContain(z.ch);
    expect(shortcutChars('real')).toContain(z.ch);
  });

  it('Enter kelime sınırıdır', () => {
    const core = new TypingCore('ak\nem');
    for (const ch of 'ak\nem') core.input(ch, '', 1);
    expect(core.done).toBe(true);
    expect(core.result(10).words).toBe(2);
  });

  it('tüm tuşlar açıkken metin yalnız açık tuşlarla yazılır ve harf dışı tuşlar görünür', () => {
    const rng = mulberry32(5);
    let all = '';
    for (let i = 0; i < 20; i++) {
      const keys = UNLOCK_ORDER;
      const t = generateText({ open: charSet(keys), shift: true, enter: true, caps: true, shortcuts: shortcutChars('virtual'), level: 0.5, count: 16, rng });
      expect(typeable(t, keys)).toEqual([]);
      all += t;
    }
    expect(/[0-9]/.test(all)).toBe(true);
    expect(all.includes(NEWLINE)).toBe(true);
    expect([...all].some(isShortcutChar)).toBe(true);
  });

  it('yeni rakam/özel tuş tanışmasında o tuş bolca geçer, kelimelerin içine girmez', () => {
    const rng = mulberry32(9);
    const letters = UNLOCK_ORDER.slice(0, UNLOCK_ORDER.indexOf('1'));
    const keys = [...letters, '1', '2', '3'];
    const t = introText('3', charSet(keys), rng, { shift: true });
    expect((t.match(/3/g) ?? []).length).toBeGreaterThanOrEqual(5);
    expect(/\p{L}3|3\p{L}/u.test(t)).toBe(false);
    expect(typeable(t, keys)).toEqual([]);
    const tc = introText(CTRL_KEY, charSet(letters), rng, { shortcuts: shortcutChars('virtual') });
    expect([...tc].filter(isShortcutChar).length).toBeGreaterThanOrEqual(3);
  });
});

describe('bölümler', () => {
  it('her bölümün metni yalnız o bölümün tuşlarıyla yazılabilir', () => {
    const rng = mulberry32(3);
    for (const l of LESSONS) {
      for (let i = 0; i < 6; i++) {
        const ex = extrasOpen(l.keys);
        const t = generateText({
          open: charSet(l.keys),
          shift: shiftOpen(l.keys),
          enter: ex.enter,
          caps: ex.caps,
          shortcuts: ex.ctrl ? shortcutChars('virtual') : undefined,
          focus: l.focus,
          extraBoost: l.boost,
          level: 0.4,
          count: 14,
          rng,
        });
        expect(t.length, l.id).toBeGreaterThan(10);
        expect(typeable(t, l.keys), `${l.id}: ${t}`).toEqual([]);
      }
    }
  });

  it('satır bölümleri gerçekten tek satırın harflerini kullanır', () => {
    const rng = mulberry32(11);
    const top = LESSONS.find((l) => l.id === 'ust')!;
    const t = generateText({ open: charSet(top.keys), level: 0.3, count: 20, rng });
    for (const c of t.replace(/[ .,]/g, '')) expect(KEY_BY_CHAR.get(c)?.key.row, c).toBe(1);
  });

  it('rakam bölümünde sayılar sık geçer', () => {
    const rng = mulberry32(2);
    const l = LESSONS.find((x) => x.id === 'rakam')!;
    const t = generateText({ open: charSet(l.keys), focus: l.focus, extraBoost: l.boost, level: 0.3, count: 20, rng });
    expect((t.match(/[0-9]+/g) ?? []).length).toBeGreaterThanOrEqual(8);
  });
});
