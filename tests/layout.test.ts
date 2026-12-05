import { describe, it, expect } from 'vitest';
import { codeToChar, KEY_BY_CODE, KEY_BY_CHAR, fingerForChar, isQGhost, qGhostCodeFor, F_KEYS, LETTERS } from '../src/layout/fLayout';
import { trUpper, trLower } from '../src/layout/turkish';
import { LayoutDetector } from '../src/layout/detect';
import { resolveChar, type RawKey } from '../src/layout/input';

const rows: Array<[string[], string]> = [
  [['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'BracketLeft', 'BracketRight'], 'fgğıodrnhpqw'],
  [['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote', 'Backslash'], 'uieaütkmlyşx'],
  [['IntlBackslash', 'KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash'], '<jövcçzsb.,'],
];

describe('F düzeni eşlemesi (event.code → karakter)', () => {
  it('harf sıraları birebir doğru', () => {
    for (const [codes, chars] of rows) {
      codes.forEach((c, i) => expect(codeToChar(c, false)).toBe([...chars][i]));
    }
  });

  it('Shift ile Türkçe büyük harf: ı→I, i→İ', () => {
    expect(codeToChar('KeyR', true)).toBe('I'); // ı
    expect(codeToChar('KeyS', true)).toBe('İ'); // i
    expect(codeToChar('KeyQ', true)).toBe('F');
    expect(codeToChar('Quote', true)).toBe('Ş');
    expect(codeToChar('KeyE', true)).toBe('Ğ');
  });

  it('CapsLock harfleri büyütür, Shift+CapsLock küçültür, rakamları etkilemez', () => {
    expect(codeToChar('KeyS', false, true)).toBe('İ');
    expect(codeToChar('KeyS', true, true)).toBe('i');
    expect(codeToChar('Digit1', false, true)).toBe('1');
  });

  it('sayı satırı ve noktalama', () => {
    expect(codeToChar('Backquote', false)).toBe('+');
    expect(codeToChar('Backquote', true)).toBe('*');
    expect(codeToChar('Digit2', true)).toBe('"');
    expect(codeToChar('Minus', false)).toBe('/');
    expect(codeToChar('Minus', true)).toBe('?');
    expect(codeToChar('Equal', false)).toBe('-');
    expect(codeToChar('Period', true)).toBe(':');
    expect(codeToChar('Slash', true)).toBe(';');
    expect(codeToChar('Space', false)).toBe(' ');
    expect(codeToChar('Enter', false)).toBe(null);
  });

  it('tüm Türkçe harfler yazılabilir ve parmak atanmış', () => {
    for (const l of LETTERS) {
      expect(KEY_BY_CHAR.has(l), l).toBe(true);
      expect(KEY_BY_CHAR.has(trUpper(l)), trUpper(l)).toBe(true);
      expect(fingerForChar(l)).not.toBeNull();
    }
  });

  it('parmak yerleşimi: sol U İ E A, sağ K M L Y; kabartmalı A ve K', () => {
    expect(['u', 'i', 'e', 'a'].map((c) => fingerForChar(c))).toEqual(['LP', 'LR', 'LM', 'LI']);
    expect(['k', 'm', 'l', 'y'].map((c) => fingerForChar(c))).toEqual(['RI', 'RM', 'RR', 'RP']);
    expect(fingerForChar('ü')).toBe('LI');
    expect(fingerForChar('t')).toBe('RI');
    const homing = F_KEYS.filter((k) => k.homing).map((k) => k.base).sort();
    expect(homing).toEqual(['a', 'k']);
    expect(KEY_BY_CODE.get('KeyF')!.base).toBe('a');
  });
});

describe('Türkçe büyük/küçük harf', () => {
  it('i/İ ve ı/I dönüşümleri', () => {
    expect(trUpper('i')).toBe('İ');
    expect(trUpper('ı')).toBe('I');
    expect(trLower('I')).toBe('ı');
    expect(trLower('İ')).toBe('i');
    expect(trUpper('istanbul ılık')).toBe('İSTANBUL ILIK');
    expect(trLower('IŞIK İĞNE')).toBe('ışık iğne');
  });
});

describe('Q hayaleti', () => {
  it('hedef "a" iken fiziksel KeyA (Q yeri) hayalettir', () => {
    expect(isQGhost('a', 'KeyA')).toBe(true);
    expect(isQGhost('a', 'KeyS')).toBe(false);
  });
  it('büyük harfte de çalışır, aynı yerdeki tuşlarda hayalet yoktur', () => {
    expect(isQGhost('K', 'KeyK')).toBe(true);
    expect(qGhostCodeFor('k')).toBe('KeyK');
    // "ş" Q'da Semicolon, F'de Quote
    expect(qGhostCodeFor('ş')).toBe('Semicolon');
    // "w" Q'da KeyW, F'de BracketRight
    expect(qGhostCodeFor('w')).toBe('KeyW');
  });
  it('i Q düzeninde Quote tuşundadır', () => {
    expect(qGhostCodeFor('i')).toBe('Quote');
  });
});

describe('İşletim sistemi düzeni algılama', () => {
  it('F düzeni algılanır', () => {
    const d = new LayoutDetector();
    d.observe('KeyA', 'u');
    d.observe('KeyJ', 'k');
    d.observe('KeyE', 'ğ');
    d.observe('KeyF', 'a');
    expect(d.layout).toBe('F');
  });
  it('Türkçe Q algılanır', () => {
    const d = new LayoutDetector();
    for (const [c, k] of [['KeyA', 'a'], ['KeyI', 'ı'], ['Quote', 'i'], ['KeyS', 's'], ['Semicolon', 'ş']]) d.observe(c, k);
    expect(d.layout).toBe('Q');
  });
  it('US algılanır ve düzen değişince güncellenir', () => {
    const d = new LayoutDetector();
    for (const [c, k] of [['KeyI', 'i'], ['Semicolon', ';'], ['KeyA', 'a'], ['Quote', "'"]]) d.observe(c, k);
    expect(d.layout).toBe('US');
    for (let i = 0; i < 8; i++) d.observe('KeyA', 'u');
    expect(d.layout).toBe('F');
  });
  it('rakam ve özel tuşlar bilgi vermez', () => {
    const d = new LayoutDetector();
    expect(d.observe('Digit1', '1')).toBe(false);
    expect(d.observe('ShiftLeft', 'Shift')).toBe(false);
    expect(d.layout).toBe('unknown');
  });
});

describe('Girdi çözümleme', () => {
  const raw = (o: Partial<RawKey>): RawKey => ({ code: 'KeyA', key: 'a', shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, capsLock: false, ...o });
  it('Sanal F: event.code kullanır', () => {
    expect(resolveChar(raw({ code: 'KeyA', key: 'a' }), 'virtual')).toBe('u');
    expect(resolveChar(raw({ code: 'KeyS', key: 's', shiftKey: true }), 'virtual')).toBe('İ');
  });
  it('Gerçek F: event.key kullanır', () => {
    expect(resolveChar(raw({ code: 'KeyA', key: 'u' }), 'real')).toBe('u');
    expect(resolveChar(raw({ code: 'Enter', key: 'Enter' }), 'real')).toBe(null);
  });
  it('Ctrl/Alt kombinasyonlarına dokunmaz', () => {
    expect(resolveChar(raw({ ctrlKey: true }), 'virtual')).toBe(null);
    expect(resolveChar(raw({ altKey: true }), 'virtual')).toBe(null);
  });
});
