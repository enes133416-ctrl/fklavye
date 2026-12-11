import { LayoutDetector, type OsLayout } from './layout/detect';
import { rawFromEvent, type InputMode, type RawKey } from './layout/input';
import { FatigueMonitor } from './engine/fatigue';
import { createStore, type Store } from './stats/storage';
import type { SaveData } from './stats/profile';
import { Sound } from './ui/sound';
import { Particles } from './ui/particles';
import { h, clear } from './ui/dom';

export interface Screen {
  el: HTMLElement;
  /** true dönerse tuş ele alındı (varsayılan davranış engellenir) */
  onKey?(raw: RawKey, e: KeyboardEvent): boolean | void;
  destroy?(): void;
  /** Menü ekranlarında ok tuşlarıyla gezinme ve Esc ile geri */
  menu?: boolean;
  back?: () => void;
}

export type ScreenFactory = (app: App, params?: Record<string, unknown>) => Screen;

export class App {
  readonly store: Store;
  readonly detector = new LayoutDetector();
  /** Caps Lock açık mı (son klavye olayından) */
  capsOn = false;
  private capsListeners = new Set<() => void>();
  /** "Gerçek F" seçili ama Windows Q/US algılandığında bir kez uyar */
  private warnedRealFallback = false;
  readonly sound = new Sound();
  readonly particles = new Particles();
  readonly fatigue = new FatigueMonitor();
  private current: Screen | null = null;
  private main: HTMLElement;
  private toasts: HTMLElement;
  private lastOs: OsLayout = 'unknown';
  private modeListeners = new Set<() => void>();

  constructor(
    readonly root: HTMLElement,
    private screens: Record<string, ScreenFactory>,
  ) {
    this.store = createStore();
    this.main = h('main', { class: 'screen-host' });
    this.toasts = h('div', { class: 'toasts', 'aria-live': 'polite' });
    root.append(this.main, this.toasts, this.particles.canvas);
    this.applySettings();
    window.addEventListener('keydown', (e) => this.onKeyDown(e), { capture: true });
    window.addEventListener(
      'keyup',
      (e) => {
        if (typeof e.getModifierState !== 'function') return;
        const on = e.getModifierState('CapsLock');
        if (on !== this.capsOn || e.code === 'CapsLock') {
          this.capsOn = on;
          this.capsListeners.forEach((f) => f());
        }
      },
      { capture: true },
    );
  }

  get data(): SaveData {
    return this.store.data;
  }

  get osLayout(): OsLayout {
    return this.detector.layout;
  }

  /** Etkin giriş modu: Otomatik'te Windows F algılanırsa Gerçek F */
  get inputMode(): InputMode {
    const m = this.data.settings.inputMode;
    if (m === 'auto') return this.osLayout === 'F' ? 'real' : 'virtual';
    // Gerçek F yalnız Windows'ta F doğrulanınca kullanılır. Q/US açıkken (veya henüz
    // algılanmadan) Sanal F aynı fiziksel tuşları zaten doğru harfe çevirir.
    if (m === 'real' && this.osLayout !== 'F') return 'virtual';
    return m;
  }

  /** Gerçek F seçili olduğu halde Windows düzeni F değil */
  get realFallback(): boolean {
    const os = this.osLayout;
    return this.data.settings.inputMode === 'real' && (os === 'Q' || os === 'US');
  }

  onCapsChange(fn: () => void): () => void {
    this.capsListeners.add(fn);
    return () => this.capsListeners.delete(fn);
  }

  inputModeLabel(): string {
    const os = this.osLayout;
    const osTxt = os === 'F' ? 'Windows: F' : os === 'Q' ? 'Windows: Q' : os === 'US' ? 'Windows: US' : 'Windows düzeni: algılanıyor…';
    if (this.realFallback) return `Sanal F (Gerçek F seçili ama ${osTxt})`;
    return `${this.inputMode === 'real' ? 'Gerçek F' : 'Sanal F'} · ${osTxt}`;
  }

  onModeChange(fn: () => void): () => void {
    this.modeListeners.add(fn);
    return () => this.modeListeners.delete(fn);
  }

  applySettings(): void {
    const s = this.data.settings;
    document.documentElement.dataset.theme = s.theme;
    document.documentElement.dataset.palette = s.palette;
    document.documentElement.style.setProperty('--font-scale', String(s.fontScale));
    document.documentElement.dataset.accent = this.data.progress.accent;
    this.sound.enabled = s.sound;
    this.sound.keySounds = s.keySounds;
    this.sound.volume = s.volume;
  }

  go(name: string, params?: Record<string, unknown>): void {
    const factory = this.screens[name];
    if (!factory) throw new Error('Bilinmeyen ekran: ' + name);
    this.current?.destroy?.();
    clear(this.main);
    this.current = factory(this, params);
    this.main.appendChild(this.current.el);
    this.main.dataset.screen = name;
    if (this.current.menu) {
      const first = this.current.el.querySelector<HTMLElement>('[data-autofocus]') ?? this.current.el.querySelector<HTMLElement>('[data-nav]');
      first?.focus();
    }
    window.scrollTo(0, 0);
  }

  toast(msg: string, kind: 'info' | 'good' | 'unlock' = 'info', ms = 3200): void {
    const t = h('div', { class: 'toast ' + kind }, msg);
    this.toasts.appendChild(t);
    setTimeout(() => t.classList.add('out'), ms);
    setTimeout(() => t.remove(), ms + 400);
  }

  private onKeyDown(e: KeyboardEvent): void {
    const raw = rawFromEvent(e);
    if (raw.code !== 'CapsLock' && raw.capsLock !== this.capsOn) {
      this.capsOn = raw.capsLock;
      this.capsListeners.forEach((f) => f());
    }
    if (!raw.ctrlKey && !raw.altKey && !raw.metaKey && this.detector.observe(raw.code, raw.key)) {
      const os = this.detector.layout;
      if (os !== this.lastOs) {
        this.lastOs = os;
        this.modeListeners.forEach((f) => f());
        if (this.realFallback && !this.warnedRealFallback) {
          this.warnedRealFallback = true;
          this.toast(`Ayarlarda “Gerçek F” seçili ama Windows’ta ${os === 'US' ? 'US' : 'Türkçe Q'} düzeni açık. Tuşların doğru çalışması için Sanal F’ye geçtim. Kalıcı çözüm: Ayarlar → Giriş modu → Otomatik.`, 'info', 9000);
        }
      }
    }
    const scr = this.current;
    if (!scr) return;
    // Metin alanlarında (ör. özel metin) tarayıcı davranışına dokunma
    const t = e.target as HTMLElement | null;
    const inField = !!t && (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && (t as HTMLInputElement).type !== 'checkbox' && (t as HTMLInputElement).type !== 'range'));
    if (inField && e.key !== 'Escape') return;
    if (scr.onKey && scr.onKey(raw, e)) {
      e.preventDefault();
      return;
    }
    if (scr.menu) this.menuNav(e, scr);
  }

  private menuNav(e: KeyboardEvent, scr: Screen): void {
    if (e.key === 'Escape' && scr.back) {
      e.preventDefault();
      scr.back();
      return;
    }
    const dirs: Record<string, [number, number]> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
    const d = dirs[e.key];
    if (!d) return;
    const items = [...scr.el.querySelectorAll<HTMLElement>('[data-nav]')].filter((x) => x.offsetParent !== null);
    if (!items.length) return;
    e.preventDefault();
    const cur = document.activeElement as HTMLElement;
    if (!items.includes(cur)) {
      items[0].focus();
      return;
    }
    // Uzamsal gezinme: yöndeki en yakın öğe
    const cr = cur.getBoundingClientRect();
    const cx = cr.left + cr.width / 2;
    const cy = cr.top + cr.height / 2;
    let best: HTMLElement | null = null;
    let bestScore = Infinity;
    for (const it of items) {
      if (it === cur) continue;
      const r = it.getBoundingClientRect();
      const dx = r.left + r.width / 2 - cx;
      const dy = r.top + r.height / 2 - cy;
      const along = dx * d[0] + dy * d[1];
      if (along <= 4) continue;
      const across = Math.abs(dx * d[1]) + Math.abs(dy * d[0]);
      const score = along + across * 2.5;
      if (score < bestScore) {
        bestScore = score;
        best = it;
      }
    }
    if (!best) {
      // Satır sonunda sarma: listede sıradaki/önceki
      const i = items.indexOf(cur);
      const step = d[0] + d[1] > 0 ? 1 : -1;
      best = items[(i + step + items.length) % items.length];
    }
    best.focus();
    best.scrollIntoView({ block: 'nearest' });
  }
}
