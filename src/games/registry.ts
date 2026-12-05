import type { Round, RoundEnv } from './types';
import { introRound, practiceRound } from './practice';

type Factory = (env: RoundEnv) => Round;

const registry: Record<string, Factory> = {
  practice: practiceRound,
  intro: introRound,
};

export function registerMode(id: string, f: Factory): void {
  registry[id] = f;
}

export function createRound(env: RoundEnv): Round {
  const f = registry[env.spec.mode] ?? practiceRound;
  return f(env);
}
