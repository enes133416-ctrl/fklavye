import type { App } from '../app';
import { keyMastery, topGhostKeys } from './hints';
import type { Controller } from './session';
import { keyLabel } from '../ui/dom';
import { weakness } from '../engine/mastery';
import { targetMs } from './hints';

export interface Summary {
  durationMs: number;
  chars: number;
  acc: number;
  wpm: number;
  ghostRate: number;
  regularity: number;
  rounds: number;
  improvedKey: string | null;
  improvedBy: number;
  suggestions: string[];
  headline: string;
}

export function summarize(app: App, ctrl: Controller): Summary {
  const outs = ctrl.outcomes.filter((o) => o.result.chars > 0);
  const chars = outs.reduce((a, o) => a + o.result.chars, 0);
  const correct = outs.reduce((a, o) => a + o.result.correctFirst, 0);
  const ghosts = outs.reduce((a, o) => a + o.result.ghosts, 0);
  const typedMs = outs.reduce((a, o) => a + o.result.durationMs, 0);
  const wpm = typedMs ? outs.reduce((a, o) => a + o.result.wpm * o.result.durationMs, 0) / typedMs : 0;
  const reg = typedMs ? outs.reduce((a, o) => a + o.result.regularity * o.result.durationMs, 0) / typedMs : 0;
  const acc = chars ? correct / chars : 1;
  const ghostRate = chars ? ghosts / chars : 0;

  let improvedKey: string | null = null;
  let improvedBy = 0;
  for (const [k, before] of Object.entries(ctrl.startMastery)) {
    const d = keyMastery(app, k) - before;
    if (d > improvedBy) {
      improvedBy = d;
      improvedKey = k;
    }
  }
  for (const k of app.data.progress.open) {
    if (!(k in ctrl.startMastery) && keyMastery(app, k) > improvedBy) {
      improvedKey = k;
      improvedBy = keyMastery(app, k);
    }
  }

  const sug: string[] = [];
  const ghostKeys = topGhostKeys(app, 3);
  if (ghostRate > 0.02 && ghostKeys.length) sug.push(`Hayalet Avı ile ${ghostKeys.map(keyLabel).join(', ')} tuşlarındaki Q alışkanlığını söndür.`);
  if (acc < 0.9) sug.push('Biraz yavaşla: önce doğruluk, hız kendiliğinden gelir.');
  else if (reg < 0.55) sug.push('Ritim modunu dene: sabit tempoda yazmak takılmayı azaltır.');
  if (sug.length < 2) {
    const t = targetMs(app);
    const bigs = Object.entries(app.data.stats.bigrams).filter(([, v]) => v.n >= 6).sort((a, b) => weakness(b[1], t) - weakness(a[1], t));
    if (bigs[0]) sug.push(`En zorlandığın ikili: “${bigs[0][0]}”. Motor onu biraz daha sık getirecek.`);
  }
  if (sug.length < 2 && acc >= 0.95) sug.push('Doğruluğun harika! Tempo yavaş yavaş kendiliğinden artacak.');

  const headline =
    improvedKey && improvedBy > 0.01
      ? `Bugün en çok gelişen tuş: ${keyLabel(improvedKey)} (+%${Math.round(improvedBy * 100)})`
      : acc >= 0.95
        ? 'Çok temiz bir seans! 👏'
        : 'Güzel çalıştın, parmakların öğreniyor. 🌱';

  return { durationMs: Date.now() - ctrl.startedAt, chars, acc, wpm, ghostRate, regularity: reg, rounds: outs.length, improvedKey, improvedBy, suggestions: sug.slice(0, 2), headline };
}
