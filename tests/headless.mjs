// 无头 view + 自动游玩驱动，供测试使用。
import { Engine } from '../js/core/engine.js';

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class HeadlessView {
  constructor() { this.events = []; this.toasts = []; this.lines = []; this.pending = null; this.summary = null; }
  visual(kind, vis, step) { this.events.push({ kind, step }); }
  say(line, info) { this.pending = { t: 'say', line, info }; if (!info.restoring) this.lines.push(line); }
  choice(data) { this.pending = { t: 'choice', data }; }
  input(data) { this.pending = { t: 'input', data }; }
  timed(step, done) { this.events.push({ kind: step.t, step }); done(); }
  sfx(id) { this.events.push({ kind: 'sfx', step: { id } }); }
  toast(info) { this.toasts.push(info); }
  restore() {}
  end(summary) { this.pending = { t: 'end' }; this.summary = summary; }
}

/**
 * 自动通关。policy(choiceData, engine) 返回要选的原始下标。
 * 返回 { engine, view, steps, visited:Set<'scene:pc'> }
 */
export function play(story, policy, opts = {}) {
  const view = opts.view || new HeadlessView();
  const engine = opts.engine || new Engine(story, view);
  const visited = opts.visited || new Set();
  if (!opts.engine) engine.start();
  let steps = 0;
  const limit = opts.limit ?? 6000;
  while (engine.waiting !== 'end') {
    if (++steps > limit) throw new Error(`超过 ${limit} 步仍未结束，停在 ${engine.state.scene}:${engine.state.pc}`);
    visited.add(`${engine.state.scene}:${engine.state.pc}`);
    if (opts.until && opts.until(engine, steps)) break;
    if (engine.waiting === 'say') engine.advance();
    else if (engine.waiting === 'choice') {
      const data = view.pending.data;
      const idx = policy(data, engine);
      if (!engine.choose(idx)) throw new Error(`无效选择 ${idx} @ ${engine.state.scene}:${engine.state.pc}`);
    } else if (engine.waiting === 'input') engine.submit(opts.name ?? '');
    else throw new Error(`引擎停在未知状态：${engine.waiting}`);
  }
  if (engine.waiting === 'end') visited.add(`${engine.state.scene}:${engine.state.pc}`);
  return { engine, view, steps, visited };
}

const live = (data) => data.options.filter((o) => !o.done);

/** 随机策略 */
export const randomPolicy = (rand) => (data) => {
  const opts = live(data);
  return opts[Math.floor(rand() * opts.length)].index;
};

/** 指定据点顺序；explore=true 时把能看的都看完再走，false 时尽快离开；pick 决定普通选项选第几个 */
export const routePolicy = (order, { explore = true, pick = 0 } = {}) => {
  const queue = [...order];
  return (data) => {
    const opts = live(data);
    if (data.style === 'map') {
      const want = queue[0];
      const o = opts.find((x) => x.place === want);
      if (!o) throw new Error(`地图上无法前往 ${want}`);
      queue.shift();
      return o.index;
    }
    if (data.style === 'explore') {
      const exit = opts.find((x) => x.exit);
      const rest = opts.filter((x) => !x.exit);
      if (explore && rest.length) return rest[0].index;
      if (exit) return exit.index;
      return rest[0].index;
    }
    return opts[Math.min(pick, opts.length - 1)].index;
  };
};
