import type { App } from '../app';
import type { RawKey } from '../layout/input';
import type { RoundResult } from '../engine/typingCore';
import type { GameId } from '../stats/profile';
import type { KeyboardView } from '../ui/keyboard';
import type { HandsView } from '../ui/hands';
import type { Hud } from '../ui/hud';
import type { Feedback } from './feedback';

export type Phase = 'warmup' | 'main' | 'game' | 'closing' | 'free';

export interface RoundSpec {
  mode: GameId | 'intro';
  phase: Phase;
  title: string;
  subtitle?: string;
  level?: number;
  focus?: string[];
  focusShare?: number;
  weakShare?: number;
  words?: number;
  text?: string;
  introKey?: string;
  /** Tur süre sınırı (ms). null = metin bitene kadar */
  timeLimitMs?: number | null;
  /** Bu tur kolay ve başarılı bitmeli (kapanış) */
  easy?: boolean;
  unitId?: number;
  /** Bölüm (serbest seçilen ders) kimliği */
  lessonId?: string;
}

export type RoundExtra = Record<string, number | string | boolean>;

export interface RoundOutcome {
  spec: RoundSpec;
  result: RoundResult;
  success: boolean;
  extra: RoundExtra;
  roundAcc: Map<string, { n: number; ok: number }>;
  aborted?: boolean;
}

export interface RoundEnv {
  app: App;
  area: HTMLElement;
  kb: KeyboardView;
  hands: HandsView;
  hud: Hud;
  fb: Feedback;
  spec: RoundSpec;
  setSub(text: string): void;
  finish(o: Omit<RoundOutcome, 'spec'>): void;
}

export interface Round {
  onChar(ch: string | null, raw: RawKey, now: number): void;
  onBackspace?(): void;
  /** Her karede (requestAnimationFrame) çağrılır; oyun döngüsü olan modlar için */
  frame?(now: number): void;
  /** Saniyede birkaç kez: süre sayacı vb. */
  tick?(now: number): void;
  /** Kalan süre (ms) — üst çubukta gösterilir */
  remainingMs?(now: number): number | null;
  pause?(now: number): void;
  resume?(now: number): void;
  destroy?(): void;
  /** Esc ile erken bitirme: o ana kadarki sonucu döndür */
  abort?(now: number): void;
  /** Enter ve Ctrl kısayollarını karakter olarak alır (satır tabanlı turlar) */
  acceptsSpecial?: boolean;
}
