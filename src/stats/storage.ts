import { pruneStats } from '../engine/stats';
import { defaultSave, parseSave, type SaveData } from './profile';

const KEY = 'fklavye:v1';

export interface Store {
  data: SaveData;
  /** Gecikmeli kaydet (tuş basışını yavaşlatmamak için) */
  dirty(): void;
  saveNow(): void;
  exportJson(): string;
  importJson(json: string): void;
  reset(): void;
}

export function createStore(storage: Storage | null = typeof localStorage !== 'undefined' ? localStorage : null): Store {
  let data: SaveData;
  try {
    const raw = storage?.getItem(KEY);
    data = raw ? parseSave(raw) : defaultSave();
  } catch {
    data = defaultSave();
  }
  let timer: ReturnType<typeof setTimeout> | null = null;

  const store: Store = {
    get data() {
      return data;
    },
    set data(v: SaveData) {
      data = v;
    },
    dirty() {
      if (timer) return;
      timer = setTimeout(() => {
        timer = null;
        store.saveNow();
      }, 1500);
    },
    saveNow() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      pruneStats(data.stats);
      if (data.history.rounds.length > 3000) data.history.rounds.splice(0, data.history.rounds.length - 3000);
      if (data.history.sessions.length > 1000) data.history.sessions.splice(0, data.history.sessions.length - 1000);
      try {
        storage?.setItem(KEY, JSON.stringify(data));
      } catch (e) {
        console.warn('Kaydedilemedi', e);
      }
    },
    exportJson() {
      return JSON.stringify(data, null, 1);
    },
    importJson(json: string) {
      data = parseSave(json);
      store.saveNow();
    },
    reset() {
      const keepSettings = data.settings;
      data = defaultSave();
      data.settings = keepSettings;
      store.saveNow();
    },
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('beforeunload', () => store.saveNow());
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') store.saveNow();
    });
  }
  return store;
}
