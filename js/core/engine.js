// 剧情引擎（不依赖 DOM）。
// 负责：把嵌套剧本编译成线性指令、按状态执行、在「需要玩家」的地方停下、
// 维护回退栈 / 文本历史 / 存档快照。画面与声音全部交给 view。
//
// view 需要实现（均可为空实现，测试里用的就是无头 view）：
//   visual(kind, vis, step)  背景/立绘/音乐/目标/日期等状态变化
//   say(line, info)          显示一句话，玩家确认后调用 engine.advance()
//   choice(data)             显示选项，玩家选择后调用 engine.choose(index)
//   input(data)              请求输入，完成后调用 engine.submit(value)
//   timed(step, done)        带时长的演出（等待/章节卡/特效），结束时调用 done()
//   sfx(id)                  音效
//   toast(info)              手账解锁、界面提示
//   restore(state)           读档/回退后，按 state 重建全部画面
//   end(summary)             章节结束

export const SAVE_VERSION = 1;
const UNDO_LIMIT = 80;
const LOG_LIMIT = 200;

/** 把嵌套的 if / choice 结构压平成带跳转的线性指令 */
export function compileScene(steps) {
  const out = [];
  const emit = (list) => {
    for (const s of list) {
      if (s.t === 'if') {
        const jf = { t: 'jf', cond: s.cond, to: -1 };
        out.push(jf);
        emit(s.then || []);
        if (s.else && s.else.length) {
          const j = { t: 'jmp', to: -1 };
          out.push(j);
          jf.to = out.length;
          emit(s.else);
          j.to = out.length;
        } else {
          jf.to = out.length;
        }
      } else if (s.t === 'choice') {
        const c = { t: 'choice', prompt: s.prompt || '', style: s.style || 'plain', loop: !!s.loop, options: [], end: -1 };
        const at = out.length;
        out.push(c);
        const exits = [];
        for (const o of s.options) {
          const { steps: body, ...meta } = o;
          c.options.push({ ...meta, entry: out.length });
          emit(body || []);
          const j = { t: 'jmp', to: -1, back: c.loop && !o.exit };
          out.push(j);
          exits.push(j);
        }
        c.end = out.length;
        for (const j of exits) j.to = j.back ? at : c.end;
      } else {
        out.push(s);
      }
    }
  };
  emit(steps);
  const labels = {};
  out.forEach((s, i) => { if (s.t === 'label') labels[s.name] = i; });
  return { steps: out, labels };
}

export function newState(start) {
  return {
    v: SAVE_VERSION,
    scene: start,
    pc: 0,
    name: '朔',
    flags: {},
    bond: 0,
    visits: [],
    seen: { clues: [], memories: [], notes: [], rules: [] },
    picked: {},
    ui: {},
    vis: { bg: 'black', bgOpts: {}, sprite: null, bgm: 'none', amb: 'none', curtain: false },
    goal: '',
    day: null,
    chapter: { id: 'prologue', title: '' },
    ended: false,
  };
}

const NAMES = { m: '玛格丽特', p: null, n: '' };

export class Engine {
  constructor(story, view, opts = {}) {
    this.story = story;
    this.view = view;
    this.code = {};
    for (const [id, steps] of Object.entries(story.scenes)) this.code[id] = compileScene(steps);
    this.readSet = opts.readSet || new Set();
    this.onRead = opts.onRead || (() => {});
    this.state = null;
    this.log = [];
    this.undo = [];
    this.waiting = null; // 'say' | 'choice' | 'input' | 'end' | null
    this.busy = false;
    this.epoch = 0;
  }

  // ---------- 生命周期 ----------
  start() {
    this.epoch++;
    this.state = newState(this.story.start);
    this.log = [];
    this.undo = [];
    this.waiting = null;
    this.busy = false;
    this.view.restore(this.state);
    this.run();
  }

  /** 中止当前演出（回到标题时用）：让仍在路上的定时回调全部失效 */
  halt() {
    this.epoch++;
    this.waiting = null;
    this.busy = false;
  }

  get step() {
    return this.code[this.state.scene].steps[this.state.pc];
  }

  fmt(text) {
    const s = this.state;
    const raw = typeof text === 'function' ? text(s) : text;
    return String(raw).replaceAll('{name}', s.name);
  }

  // ---------- 主循环 ----------
  run() {
    const s = this.state;
    const v = this.view;
    this.waiting = null;
    for (let guard = 0; guard < 20000; guard++) {
      const code = this.code[s.scene];
      if (!code) throw new Error(`未知场景：${s.scene}`);
      if (s.pc >= code.steps.length) throw new Error(`场景「${s.scene}」走到了末尾却没有 jump / end`);
      const st = code.steps[s.pc];
      switch (st.t) {
        case 'label': s.pc++; break;
        case 'jf': s.pc = st.cond(s) ? s.pc + 1 : st.to; break;
        case 'jmp': s.pc = st.to; break;
        case 'goto':
          if (!(st.name in code.labels)) throw new Error(`场景「${s.scene}」缺少标签：${st.name}`);
          s.pc = code.labels[st.name];
          break;
        case 'jump': s.scene = st.scene; s.pc = 0; break;
        case 'set': st.fn(s); s.pc++; break;
        case 'bg': {
          const { t, id, ...opts } = st;
          s.vis.bg = id;
          s.vis.bgOpts = opts;
          s.vis.curtain = false; // 换景即拉开黑幕
          v.visual('bg', s.vis, st);
          s.pc++;
          break;
        }
        case 'show':
          s.vis.sprite = st.form ? { form: st.form, face: st.face || 'neutral', pose: st.pose || 'sit', dim: !!st.dim, far: !!st.far } : null;
          v.visual('sprite', s.vis, st);
          s.pc++;
          break;
        case 'bgm': s.vis.bgm = st.id; v.visual('bgm', s.vis, st); s.pc++; break;
        case 'amb': s.vis.amb = st.id; v.visual('amb', s.vis, st); s.pc++; break;
        case 'sfx': v.sfx(st.id); s.pc++; break;
        case 'goal': s.goal = st.text; v.visual('goal', s.vis, st); s.pc++; break;
        case 'day': s.day = st.n; v.visual('day', s.vis, st); s.pc++; break;
        case 'chapter': s.chapter = { id: st.id, title: st.title }; v.visual('chapter', s.vis, st); s.pc++; break;
        case 'ui':
          if (!s.ui[st.key]) {
            s.ui[st.key] = true;
            v.visual('ui', s.vis, st);
            if (st.tip) v.toast({ kind: 'ui', key: st.key, title: st.tip });
          }
          s.pc++;
          break;
        case 'unlock':
          if (!s.seen[st.kind].includes(st.id)) {
            s.seen[st.kind].push(st.id);
            v.toast({ kind: st.kind, id: st.id, title: this.story.journal[st.kind][st.id]?.title || st.id });
          }
          s.pc++;
          break;
        case 'wait':
        case 'card':
        case 'fx': {
          if (st.t === 'fx' && st.id === 'fadeout') s.vis.curtain = true;
          if (st.t === 'fx' && st.id === 'fadein') s.vis.curtain = false;
          s.pc++;
          const ep = this.epoch;
          let sync = true;
          let done = false;
          this.busy = true;
          v.timed(st, () => {
            if (done || ep !== this.epoch) return;
            done = true;
            this.busy = false;
            if (!sync) this.run();
          });
          sync = false;
          if (!done) return;
          break;
        }
        case 'choice':
          if (!this.options(st).some((o) => !o.done)) { s.pc = st.end; break; }
          this.present(false);
          return;
        case 'say':
        case 'input':
        case 'end':
          this.present(false);
          return;
        default:
          throw new Error(`未知指令：${st.t}`);
      }
    }
    throw new Error(`场景「${s.scene}」疑似死循环`);
  }

  /** 当前选择的可见选项（带原始下标） */
  options(st = this.step) {
    const s = this.state;
    const list = [];
    st.options.forEach((o, index) => {
      if (o.if && !o.if(s)) return;
      const picked = !!s.picked[`${s.scene}:${s.pc}:${index}`];
      const done = (o.once && picked) || (o.done ? !!o.done(s) : false);
      list.push({ index, text: this.fmt(o.text), sub: o.sub ? this.fmt(o.sub) : '', place: o.place || null, exit: !!o.exit, done });
    });
    return list;
  }

  /** 在阻塞指令处停下并交给 view。restoring=true 表示读档/回退后的重现，不重复记账 */
  present(restoring) {
    const s = this.state;
    const st = this.step;
    this.busy = false;
    if (st.t === 'say') {
      if (!restoring && st.who === 'm' && st.face && s.vis.sprite) {
        s.vis.sprite.face = st.face;
        this.view.visual('face', s.vis, st);
      }
      const line = {
        who: st.who,
        name: st.as || (st.who === 'o' ? st.name : st.who === 'p' ? s.name : NAMES[st.who]),
        text: this.fmt(st.text),
      };
      if (!restoring) {
        this.pushLog(line);
        this.pushUndo();
      }
      this.waiting = 'say';
      this.view.say(line, { read: this.readSet.has(`${s.scene}:${s.pc}`), restoring });
    } else if (st.t === 'choice') {
      if (!restoring) this.pushUndo();
      this.waiting = 'choice';
      this.view.choice({ prompt: this.fmt(st.prompt), style: st.style, options: this.options(st) });
    } else if (st.t === 'input') {
      if (!restoring) this.pushUndo();
      this.waiting = 'input';
      this.view.input({ key: st.key, prompt: st.prompt || '', def: st.def || '', max: st.max || 6 });
    } else if (st.t === 'end') {
      s.ended = true;
      if (!restoring) this.pushUndo();
      this.waiting = 'end';
      this.view.end(this.story.summary(s));
    }
  }

  pushLog(line) {
    this.log.push(line);
    if (this.log.length > LOG_LIMIT) this.log.splice(0, this.log.length - LOG_LIMIT);
  }

  pushUndo() {
    this.undo.push({ state: JSON.stringify(this.state), log: this.log.length });
    if (this.undo.length > UNDO_LIMIT) this.undo.shift();
  }

  // ---------- 玩家操作 ----------
  advance() {
    if (this.waiting !== 'say') return false;
    const s = this.state;
    const key = `${s.scene}:${s.pc}`;
    if (!this.readSet.has(key)) { this.readSet.add(key); this.onRead(key); }
    s.pc++;
    this.run();
    return true;
  }

  choose(index) {
    if (this.waiting !== 'choice') return false;
    const s = this.state;
    const st = this.step;
    const o = this.options(st).find((x) => x.index === index);
    if (!o || o.done) return false;
    s.picked[`${s.scene}:${s.pc}:${index}`] = 1;
    this.pushLog({ who: 'c', name: '', text: o.text });
    s.pc = st.options[index].entry;
    this.run();
    return true;
  }

  submit(value) {
    if (this.waiting !== 'input') return false;
    const s = this.state;
    const st = this.step;
    const clean = String(value ?? '').replace(/[\s{}<>]/g, '').slice(0, st.max || 6) || st.def || '朔';
    if (st.key === 'name') s.name = clean; else s.flags[st.key] = clean;
    s.pc++;
    this.run();
    return true;
  }

  canRollback() {
    return this.undo.length > (this.waiting ? 1 : 0);
  }

  /** 回到上一个停顿点（上一句话或上一次选择） */
  rollback() {
    if (!this.canRollback()) return false;
    if (this.waiting) this.undo.pop();
    const top = this.undo[this.undo.length - 1];
    this.epoch++;
    this.state = JSON.parse(top.state);
    this.log.length = Math.min(this.log.length, top.log);
    this.view.restore(this.state);
    this.present(true);
    return true;
  }

  // ---------- 存档 ----------
  canSave() {
    return this.undo.length > 0;
  }

  serialize() {
    if (!this.undo.length) return null;
    const top = this.undo[this.undo.length - 1];
    const state = JSON.parse(top.state);
    const log = this.log.slice(0, top.log).slice(-150);
    const last = [...log].reverse().find((l) => l.who !== 'c');
    return {
      v: SAVE_VERSION,
      state,
      log,
      meta: {
        time: Date.now(),
        chapter: state.chapter.title || '序章',
        day: state.day,
        text: last ? last.text.slice(0, 42) : '',
        name: state.name,
      },
    };
  }

  load(data) {
    if (!data || data.v !== SAVE_VERSION || !data.state) throw new Error('存档版本不兼容');
    const code = this.code[data.state.scene];
    if (!code || data.state.pc >= code.steps.length) throw new Error('存档与当前剧本不匹配');
    const t = code.steps[data.state.pc].t;
    if (!['say', 'choice', 'input', 'end'].includes(t)) throw new Error('存档位置无效');
    this.epoch++;
    this.state = JSON.parse(JSON.stringify(data.state));
    this.log = (data.log || []).slice();
    this.undo = [{ state: JSON.stringify(this.state), log: this.log.length }];
    this.view.restore(this.state);
    this.present(true);
    return true;
  }
}
