import type { App } from '../app';
import { generateText, introText, type GenOptions } from '../engine/textgen';
import { charSet, shiftOpen } from '../engine/progression';
import { FINGER_NAMES, KEY_BY_CHAR } from '../layout/fLayout';
import { h, keyLabel } from '../ui/dom';
import { bigramWeakness, keyWeakness } from './hints';
import { lineRound } from './lineRound';
import type { Round, RoundEnv, RoundSpec } from './types';

export function genOptions(app: App, spec: RoundSpec, count?: number): GenOptions {
  const p = app.data.progress;
  return {
    open: charSet(p.open),
    shift: shiftOpen(p.open),
    keyWeakness: keyWeakness(app),
    bigramWeakness: bigramWeakness(app),
    focus: spec.focus,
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

/** Yeni tuş tanışması: tuş ve parmak parlar, sonra bol tekrarlı gerçek kelimeler */
export function introRound(env: RoundEnv): Round {
  const key = env.spec.introKey!;
  const open = charSet(env.app.data.progress.open);
  const entry = KEY_BY_CHAR.get(key);
  const finger = entry ? FINGER_NAMES[entry.key.finger] : '';
  const header = h(
    'div',
    { class: 'row', style: 'justify-content:center;gap:26px;padding:18px 0 4px' },
    h('div', { class: 'intro-key' }, keyLabel(key)),
    h(
      'div',
      { style: 'text-align:left' },
      h('div', { style: 'font-size:22px;font-weight:650' }, 'Yeni tuş!'),
      h('div', { class: 'muted' }, `Bu tuşa ${finger} parmağınla bas.`),
      h('div', { class: 'muted', style: 'font-size:14px' }, 'Önce kısa heceler, sonra gerçek kelimeler. Acele etme.'),
    ),
  );
  return lineRound(env, introText(key, open, Math.random), { success: () => true }, header);
}
