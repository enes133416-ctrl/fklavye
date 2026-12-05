/** Boss Savaşı: ünitenin en zor kombinasyonları; doğru vuruşlar boss'un canını azaltır */
import { charSet, nextLockedKey, UNITS } from '../engine/progression';
import { generateWords, type GenOptions } from '../engine/textgen';
import { h, keyLabel } from '../ui/dom';
import { lineRound } from './lineRound';
import { genOptions } from './practice';
import { unlockKey } from './outcome';
import type { Round, RoundEnv } from './types';

const FACES = ['🐙', '🐉', '👾', '🦂', '🐲', '🤖', '🦖', '👹', '🧌'];
export const ACCENTS = ['ocean', 'sunset', 'violet', 'rose'];
export const ACCENT_NAMES: Record<string, string> = { default: 'Yeşil (varsayılan)', ocean: 'Okyanus', sunset: 'Gün batımı', violet: 'Lavanta', rose: 'Gül' };

export function bossRound(env: RoundEnv): Round {
  const { app } = env;
  const p = app.data.progress;
  const unit = UNITS[env.spec.unitId ?? 0];
  const open = charSet(p.open);
  const unitKeys = unit.keys.filter((k) => open.has(k));
  const opts: GenOptions = { ...genOptions(app, env.spec, 16), focus: unitKeys, focusShare: 0.75, level: Math.max(0.55, p.difficulty.level) };
  // Ünite harflerinden en az ikisini içeren kelimeleri öne çıkar
  const words = generateWords(opts).sort((a, b) => countIn(b, unitKeys) - countIn(a, unitKeys));
  const text = words.slice(0, 14).sort(() => Math.random() - 0.5).join(' ');
  const maxHp = text.replace(/ /g, '').length;
  let hp = maxHp;
  let hearts = 3;
  let errs = 0;
  const face = h('div', { class: 'face' }, FACES[unit.id % FACES.length]);
  const hpBar = h('i', { style: 'width:100%' });
  const hpTxt = h('div', { class: 'muted', style: 'font-size:13px' });
  const heartsEl = h('div', { class: 'lives' });
  const header = h('div', { class: 'boss' }, face, h('div', { class: 'hp' }, h('div', { style: 'font-weight:650' }, `${unit.name} — boss`), h('div', { class: 'bar' }, hpBar), hpTxt), heartsEl);
  const paint = () => {
    hpBar.style.width = `${(hp / maxHp) * 100}%`;
    hpTxt.textContent = `Can: ${hp}/${maxHp} · Ünite harfleri: ${unitKeys.map(keyLabel).join(' ')}`;
    heartsEl.textContent = '❤️'.repeat(hearts) + '🤍'.repeat(3 - hearts);
  };
  paint();
  let won = false;
  return lineRound(
    env,
    text,
    {
      hud: [
        { id: 'acc', label: 'Doğruluk' },
        { id: 'combo', label: 'Seri', cls: 'combo' },
        { id: 'wpm', label: 'DBK', small: true },
      ],
      onKey(res) {
        if (res.kind === 'correct' && res.target !== ' ') {
          hp = Math.max(0, hp - 1);
          face.classList.remove('hit');
          void face.offsetWidth;
          face.classList.add('hit');
        } else if (res.kind === 'error') {
          errs++;
          if (errs % 4 === 0) hearts = Math.max(0, hearts - 1);
        }
        paint();
      },
      shouldEnd: () => hearts <= 0,
      success: (r) => hp <= 0 && hearts > 0 && r.accuracy >= 0.85,
      extra() {
        won = hp <= 0 && hearts > 0;
        let message = won ? `${FACES[unit.id % FACES.length]} yenildi! 🎉` : `Boss’un canı %${Math.round((hp / maxHp) * 100)} kaldı — çok yaklaştın!`;
        if (won) {
          const first = !p.bossWins[unit.id];
          p.bossWins[unit.id] = Date.now();
          if (first) {
            const nk = nextLockedKey(p.open);
            const reward: string[] = [];
            if (nk) {
              unlockKey(app, nk);
              reward.push(`yeni tuş ${keyLabel(nk)}`);
            }
            const wins = Object.keys(p.bossWins).length;
            if (wins <= ACCENTS.length) {
              p.accent = ACCENTS[wins - 1];
              app.applySettings();
              reward.push(`“${ACCENT_NAMES[p.accent]}” renk teması`);
            }
            message += ' Ödül: ' + reward.join(' + ') + '.';
          }
        }
        return { won, message };
      },
    },
    header,
  );
}

function countIn(w: string, keys: string[]): number {
  let n = 0;
  for (const k of keys) if (w.includes(k)) n++;
  return n;
}
