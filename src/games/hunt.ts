/** Hayalet Avı: en çok Q hatası yapılan harfler yoğun; her doğru basışta bir 👻 patlar */
import { generateText } from '../engine/textgen';
import { charSet } from '../engine/progression';
import { qGhostCodeFor, LETTERS } from '../layout/fLayout';
import { h } from '../ui/dom';
import { keyMastery } from './hints';
import { lineRound } from './lineRound';
import { genOptions } from './practice';
import type { Round, RoundEnv } from './types';

const GHOSTS = 24;

export function huntRound(env: RoundEnv): Round {
  const { app } = env;
  let focus = env.spec.focus ?? [];
  if (!focus.length) {
    // Henüz hayalet verisi yok: Q'daki yeri farklı olan açık harflerden en zayıfları
    const open = [...charSet(app.data.progress.open)].filter((c) => LETTERS.includes(c) && qGhostCodeFor(c));
    focus = open.sort((a, b) => keyMastery(app, a) - keyMastery(app, b)).slice(0, 3);
  }
  const fset = new Set(focus);
  const spec = { ...env.spec, focus, focusShare: 0.6, weakShare: 0.1 };
  const make = () => generateText(genOptions(app, spec, 10));
  const row = h('div', { class: 'ghosts' });
  const ghosts: HTMLElement[] = [];
  for (let i = 0; i < GHOSTS; i++) {
    const g = h('span', null, '👻');
    ghosts.push(g);
    row.appendChild(g);
  }
  let popped = 0;
  const r = lineRound(
    env,
    make(),
    {
      more: make,
      hud: [
        { id: 'acc', label: 'Doğruluk' },
        { id: 'pop', label: 'Patlayan 👻' },
        { id: 'combo', label: 'Seri', small: true, cls: 'combo' },
      ],
      hudUpdate: () => env.hud.set('pop', `${popped}/${GHOSTS}`),
      onLine: (_c, line) => line.markChars((c) => fset.has(c.toLocaleLowerCase('tr-TR')), 'hunt'),
      onKey(res) {
        if (res.kind === 'correct' && fset.has(res.target.toLocaleLowerCase('tr-TR')) && popped < GHOSTS) {
          const g = ghosts[popped++];
          g.classList.add('popped');
          app.sound.pop();
          app.particles.burstAt(g, '#c9d1e0', 6);
        }
      },
      shouldEnd: () => popped >= GHOSTS,
      extra: () => ({ popped, message: popped >= GHOSTS ? 'Bütün hayaletler patladı! 👻💥' : `${popped} hayalet patlattın.` }),
      success: (res) => res.accuracy >= 0.85,
    },
    row,
  );
  env.setSub(`Hedef harfler: ${focus.map((k) => k.toLocaleUpperCase('tr-TR')).join(' ')} — Q’daki eski yerlerine kayma!`);
  return r;
}
