import type { App } from '../app';
import { generateText, introText, type GenOptions } from '../engine/textgen';
import { charSet, extrasOpen, shiftOpen } from '../engine/progression';
import { CAPS_KEY, CTRL_KEY, ENTER_KEY, PSEUDO_NAMES, SHIFT_KEY, SHORTCUTS, shortcutChars } from '../layout/special';
import { lessonById } from './lessons';
import { isLetter } from '../layout/turkish';
import { FINGER_NAMES, KEY_BY_CHAR } from '../layout/fLayout';
import { h, keyLabel } from '../ui/dom';
import { bigramWeakness, keyWeakness } from './hints';
import { lineRound } from './lineRound';
import type { Round, RoundEnv, RoundSpec } from './types';

/** Turun kullandığı tuşlar: bölümde bölümün tuşları, değilse açık tuşlar */
export function roundKeys(app: App, spec: RoundSpec | null): readonly string[] {
  return lessonById(spec?.lessonId)?.keys ?? app.data.progress.open;
}

export function genOptions(app: App, spec: RoundSpec, count?: number): GenOptions {
  const p = app.data.progress;
  const keys = roundKeys(app, spec);
  const ex = extrasOpen(keys);
  const lesson = lessonById(spec.lessonId);
  return {
    open: charSet(keys),
    shift: shiftOpen(keys),
    enter: ex.enter,
    caps: ex.caps,
    shortcuts: ex.ctrl ? shortcutChars(app.inputMode) : undefined,
    extraBoost: lesson?.boost,
    keyWeakness: keyWeakness(app),
    bigramWeakness: bigramWeakness(app),
    focus: spec.focus ?? lesson?.focus,
    focusShare: spec.focusShare,
    weakShare: spec.weakShare,
    level: spec.level ?? p.difficulty.level,
    count: count ?? spec.words ?? 14,
    rng: Math.random,
  };
}

/** Ders turu (ısınma, ana blok, kapanış) */
export function practiceRound(env: RoundEnv): Round {
  const text = env.spec.text ?? generateText(genOptions(env.app, env.spec));
  return lineRound(env, text, {
    more: env.spec.timeLimitMs ? () => generateText(genOptions(env.app, env.spec)) : undefined,
  });
}

const PSEUDO_HOWTO: Record<string, string> = {
  [SHIFT_KEY]: 'Büyük harf için harfin karşısındaki eldeki Shift’e serçe parmakla bas.',
  [ENTER_KEY]: 'Satır sonunda Enter’a sağ serçe parmağınla bas; ↵ işareti Enter demek.',
  [CAPS_KEY]: 'Tamamı büyük kelimede Caps Lock’a sol serçe parmakla bas, kelime bitince tekrar basıp kapat.',
  [CTRL_KEY]: 'Ctrl’yi harfin karşısındaki elin serçe parmağıyla basılı tut, harfe diğer elle bas.',
};

/** Yeni tuş tanışması: tuş ve parmak parlar, sonra bol tekrarlı gerçek kelimeler */
export function introRound(env: RoundEnv): Round {
  const key = env.spec.introKey!;
  const opts = genOptions(env.app, env.spec);
  const entry = KEY_BY_CHAR.get(key);
  const finger = entry ? FINGER_NAMES[entry.key.finger] : '';
  const howto = PSEUDO_HOWTO[key] ?? `Bu tuşa ${finger} parmağınla bas.${entry?.shift && entry.key.base !== key ? ' (Shift ile)' : ''}`;
  const extraInfo =
    key === CTRL_KEY
      ? SHORTCUTS.filter((s) => opts.shortcuts?.includes(s.ch))
          .map((s) => `Ctrl+${s.letter.toLocaleUpperCase('tr-TR')} ${s.meaning}`)
          .join(' · ')
      : isLetter(key)
        ? 'Önce kısa heceler, sonra gerçek kelimeler. Acele etme.'
        : 'Kelimelerin arasında bol bol geçecek. Acele etme, önce doğruluk.';
  const header = h(
    'div',
    { class: 'row', style: 'justify-content:center;gap:26px;padding:18px 0 4px' },
    h('div', { class: 'intro-key' }, keyLabel(key)),
    h(
      'div',
      { style: 'text-align:left;max-width:760px' },
      h('div', { style: 'font-size:22px;font-weight:650' }, PSEUDO_NAMES[key] ? `Yeni: ${PSEUDO_NAMES[key]}` : 'Yeni tuş!'),
      h('div', { class: 'muted' }, howto),
      h('div', { class: 'muted', style: 'font-size:14px' }, extraInfo),
    ),
  );
  const text = introText(key, opts.open, Math.random, { shift: opts.shift, enter: opts.enter, caps: opts.caps, shortcuts: opts.shortcuts });
  return lineRound(env, text, { success: () => true }, header);
}
