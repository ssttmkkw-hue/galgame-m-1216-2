// 剧本 DSL：让剧本文件读起来接近「分镜稿」，而不是一堆对象字面量。
// 所有函数都只返回纯数据（外加少量条件函数），引擎负责解释执行。

/** 旁白（第一人称叙述） */
export const N = (text) => ({ t: 'say', who: 'n', text });
/** 玛格丽特台词。face 同时驱动立绘表情。opts.as 可临时改名牌（如「？？？」） */
export const M = (face, text, opts = {}) => ({ t: 'say', who: 'm', face, text, ...opts });
/** 主角说出口的话 */
export const P = (text) => ({ t: 'say', who: 'p', text });
/** 其他登场人物 */
export const O = (name, text) => ({ t: 'say', who: 'o', name, text });

export const bg = (id, opts = {}) => ({ t: 'bg', id, ...opts });
export const show = (form, face = 'neutral', opts = {}) => ({ t: 'show', form, face, ...opts });
export const hide = () => ({ t: 'show', form: null });
export const bgm = (id) => ({ t: 'bgm', id });
export const amb = (id) => ({ t: 'amb', id });
export const sfx = (id) => ({ t: 'sfx', id });
export const fx = (id, opts = {}) => ({ t: 'fx', id, ...opts });
export const wait = (ms) => ({ t: 'wait', ms });
export const card = (kicker, title, sub = '') => ({ t: 'card', kicker, title, sub });
export const chapter = (id, title) => ({ t: 'chapter', id, title });
export const day = (n) => ({ t: 'day', n });
export const goal = (text) => ({ t: 'goal', text });
export const ui = (key, tip = '') => ({ t: 'ui', key, tip });
export const ask = (key, opts = {}) => ({ t: 'input', key, ...opts });

export const set = (fn) => ({ t: 'set', fn });
export const when = (cond, then, otherwise = []) => ({ t: 'if', cond, then, else: otherwise });
export const label = (name) => ({ t: 'label', name });
export const goto = (name) => ({ t: 'goto', name });
export const jump = (scene) => ({ t: 'jump', scene });
export const end = () => ({ t: 'end' });

/** 选项。extra: { if, once, exit, place, sub } */
export const opt = (text, steps = [], extra = {}) => ({ text, steps, ...extra });
/** 选择。opts: { prompt, style:'map'|'explore', loop } */
export const choice = (options, opts = {}) => ({ t: 'choice', options, ...opts });

export const clue = (id) => ({ t: 'unlock', kind: 'clues', id });
export const memory = (id) => ({ t: 'unlock', kind: 'memories', id });
export const note = (id) => ({ t: 'unlock', kind: 'notes', id });
export const rule = (id) => ({ t: 'unlock', kind: 'rules', id });

// ---- 条件小工具（接收 state，返回布尔） ----
export const has = (kind, id) => (s) => s.seen[kind].includes(id);
export const flag = (k, v) => (s) => (v === undefined ? !!s.flags[k] : s.flags[k] === v);
export const not = (fn) => (s) => !fn(s);
export const all = (...fns) => (s) => fns.every((f) => f(s));
export const nth = (n) => (s) => s.visits.length === n;
export const first = (place) => (s) => s.visits[0] === place;
export const bond = (n) => set((s) => { s.bond += n; });
export const mark = (k, v = true) => set((s) => { s.flags[k] = v; });
