/** Akış (Zen): süre ve skor yok; her doğru kelimede yumuşak ses ve renk dalgası */
import { generateText } from '../engine/textgen';
import { lineRound } from './lineRound';
import { genOptions } from './practice';
import type { Round, RoundEnv } from './types';

export function zenRound(env: RoundEnv): Round {
  const { app } = env;
  const spec = { ...env.spec, weakShare: 0.15 };
  const make = () => generateText(genOptions(app, spec, 12));
  let waveTimer: ReturnType<typeof setTimeout> | null = null;
  const r = lineRound(env, make(), {
    hud: [],
    more: make,
    success: () => true,
    onKey(res) {
      if (res.wordDone) {
        env.area.classList.add('zen-wave');
        if (waveTimer) clearTimeout(waveTimer);
        waveTimer = setTimeout(() => env.area.classList.remove('zen-wave'), 260);
      }
    },
  });
  env.hud.setItems([]);
  return {
    ...r,
    // Süre göstergesi yok
    remainingMs: () => null,
    destroy() {
      if (waveTimer) clearTimeout(waveTimer);
      r.destroy?.();
    },
  };
}
