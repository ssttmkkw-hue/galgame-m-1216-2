// 本地存储封装：localStorage 不可用（隐私模式、沙箱 iframe）时退回内存，游戏照常可玩。
const PREFIX = 'tokyo-blues:';
export const SLOTS = ['auto', '1', '2', '3', '4', '5', '6'];

export class SaveStore {
  constructor(storage) {
    this.mem = new Map();
    this.backend = null;
    try {
      const s = storage ?? globalThis.localStorage;
      const probe = `${PREFIX}probe`;
      s.setItem(probe, '1');
      s.removeItem(probe);
      this.backend = s;
    } catch {
      this.backend = null;
    }
  }

  get persistent() {
    return !!this.backend;
  }

  read(key, fallback = null) {
    try {
      const raw = this.backend ? this.backend.getItem(PREFIX + key) : this.mem.get(key);
      return raw == null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  write(key, value) {
    const raw = JSON.stringify(value);
    this.mem.set(key, raw);
    if (!this.backend) return false;
    try {
      this.backend.setItem(PREFIX + key, raw);
      return true;
    } catch {
      return false;
    }
  }

  remove(key) {
    this.mem.delete(key);
    try { this.backend?.removeItem(PREFIX + key); } catch { /* 忽略 */ }
  }

  slot(id) { return this.read(`save:${id}`); }
  saveSlot(id, data) { return this.write(`save:${id}`, data); }
  deleteSlot(id) { this.remove(`save:${id}`); }
  slots() { return SLOTS.map((id) => ({ id, data: this.slot(id) })); }
  latest() {
    return this.slots().filter((s) => s.data?.meta).sort((a, b) => b.data.meta.time - a.data.meta.time)[0] || null;
  }

  settings(defaults) { return { ...defaults, ...(this.read('settings', {}) || {}) }; }
  saveSettings(s) { this.write('settings', s); }
  readSet() { return new Set(this.read('read', []) || []); }
  saveReadSet(set) { this.write('read', [...set]); }
}
