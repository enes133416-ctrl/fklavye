import { describe, it, expect } from 'vitest';
import { createStore } from '../src/stats/storage';
import { parseSave, defaultSave } from '../src/stats/profile';

class MemStorage {
  m = new Map<string, string>();
  getItem(k: string) { return this.m.get(k) ?? null; }
  setItem(k: string, v: string) { this.m.set(k, v); }
  removeItem(k: string) { this.m.delete(k); }
  clear() { this.m.clear(); }
  key() { return null; }
  get length() { return this.m.size; }
}

describe('kalıcılık', () => {
  it('kaydet → yeniden yükle: ilerleme korunur', () => {
    const mem = new MemStorage() as unknown as Storage;
    const s1 = createStore(mem);
    s1.data.progress.open.push('i');
    s1.data.progress.xp = 123;
    s1.data.stats.keys['a'] = { n: 5, ok: 4, acc: 0.8, rts: [300], last: 1, ghosts: 1 };
    s1.saveNow();
    const s2 = createStore(mem);
    expect(s2.data.progress.open).toContain('i');
    expect(s2.data.progress.xp).toBe(123);
    expect(s2.data.stats.keys['a'].ghosts).toBe(1);
  });
  it('dışa/içe aktarma ve eksik alanların tamamlanması', () => {
    const d = defaultSave();
    const partial = JSON.parse(JSON.stringify(d));
    delete partial.settings.palette;
    delete partial.progress.quests;
    const back = parseSave(JSON.stringify(partial));
    expect(back.settings.palette).toBe('normal');
    expect(back.progress.quests.items).toEqual([]);
    expect(() => parseSave('{"version":99}')).toThrow();
  });
  it('bozuk veri varsayılana döner', () => {
    const mem = new MemStorage() as unknown as Storage;
    mem.setItem('fklavye:v1', '{bozuk');
    expect(createStore(mem).data.progress.open).toEqual(['a', 'k', 'e', 'm']);
  });
});
