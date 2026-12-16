// 剧本与引擎测试：node --test tests/story.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import story from '../js/story/index.js';
import { Engine, compileScene } from '../js/core/engine.js';
import * as REG from '../js/core/registry.js';
import { HeadlessView, play, mulberry, randomPolicy, routePolicy } from './headless.mjs';

const compiled = Object.fromEntries(Object.entries(story.scenes).map(([id, steps]) => [id, compileScene(steps)]));
const PLACES = ['crossing', 'store', 'river'];
const PERMS = [
  ['crossing', 'store', 'river'], ['crossing', 'river', 'store'], ['store', 'crossing', 'river'],
  ['store', 'river', 'crossing'], ['river', 'crossing', 'store'], ['river', 'store', 'crossing'],
];

test('静态检查：跳转、标签、资源与手账引用都存在', () => {
  for (const [id, code] of Object.entries(compiled)) {
    assert.ok(code.steps.length > 0, `${id} 为空`);
    for (const st of code.steps) {
      const at = `场景 ${id}`;
      if (st.t === 'jump') assert.ok(story.scenes[st.scene], `${at} 跳往不存在的场景 ${st.scene}`);
      if (st.t === 'goto') assert.ok(st.name in code.labels, `${at} 缺少标签 ${st.name}`);
      if (st.t === 'bg') assert.ok(REG.BGS.includes(st.id), `${at} 未注册背景 ${st.id}`);
      if (st.t === 'bgm') assert.ok(REG.BGMS.includes(st.id), `${at} 未注册 BGM ${st.id}`);
      if (st.t === 'amb') assert.ok(REG.AMBS.includes(st.id), `${at} 未注册环境音 ${st.id}`);
      if (st.t === 'sfx') assert.ok(REG.SFXS.includes(st.id), `${at} 未注册音效 ${st.id}`);
      if (st.t === 'fx') assert.ok(REG.FXS.includes(st.id), `${at} 未注册特效 ${st.id}`);
      if (st.t === 'ui') assert.ok(REG.UI_KEYS.includes(st.key), `${at} 未注册界面键 ${st.key}`);
      if (st.t === 'show' && st.form) {
        assert.ok(REG.FORMS.includes(st.form), `${at} 未知形态 ${st.form}`);
        assert.ok(REG.FACES.includes(st.face), `${at} 未知表情 ${st.face}`);
        if (st.pose) assert.ok(REG.POSES.includes(st.pose), `${at} 未知姿势 ${st.pose}`);
      }
      if (st.t === 'say' && st.who === 'm') assert.ok(REG.FACES.includes(st.face), `${at} 台词表情未注册：${st.face}`);
      if (st.t === 'unlock') assert.ok(story.journal[st.kind]?.[st.id], `${at} 手账条目不存在 ${st.kind}/${st.id}`);
      if (st.t === 'choice') {
        assert.ok(st.options.length >= 1, `${at} 选择没有选项`);
        if (st.loop) assert.ok(st.options.some((o) => o.exit), `${at} 循环选择没有出口`);
      }
    }
    const last = code.steps[code.steps.length - 1];
    assert.ok(['jump', 'end'].includes(last.t), `场景 ${id} 没有以 jump/end 收尾`);
  }
  for (const l of story.journal.links) for (const k of l.need) assert.ok(story.journal.clues[k], `推断引用了不存在的线索 ${k}`);
});

test('六种走访顺序 ×（仔细调查 / 尽快离开）× 每种选项倾向：全部回到主线并抵达结尾', () => {
  for (const order of PERMS) {
    for (const explore of [true, false]) {
      for (const pick of [0, 1, 2]) {
        const { engine, view } = play(story, routePolicy(order, { explore, pick }));
        const s = engine.state;
        const tag = `${order.join('>')} explore=${explore} pick=${pick}`;
        assert.equal(s.ended, true, tag);
        assert.deepEqual(s.visits, order, tag);
        assert.equal(s.day, 355, tag);
        // 主线必得：三处核心线索 + 梦 + 最后一页
        for (const c of ['board', 'receipt', 'melody', 'dream', 'page']) assert.ok(s.seen.clues.includes(c), `${tag} 缺线索 ${c}`);
        for (const m of ['contract', 'suitcase', 'blanket', 'name', 'night355']) assert.ok(s.seen.memories.includes(m), `${tag} 缺回忆 ${m}`);
        // 「三个只属于她的细节」无论怎么玩都必须留下
        for (const n of ['gravity', 'drama', 'tail', 'catlang', 'lap', 'hat']) assert.ok(s.seen.notes.includes(n), `${tag} 缺观察 ${n}`);
        assert.ok(view.summary.verdict.text.length > 0, tag);
        if (explore) assert.equal(s.seen.clues.length, 7, `${tag} 仔细调查应集齐全部线索`);
        else assert.equal(s.seen.clues.length, 5, `${tag} 尽快离开只应拿到必得线索`);
      }
    }
  }
});

test('随机游玩 400 局：无死路，且每一句台词都至少被演出过一次', () => {
  const visited = new Set();
  for (let seed = 1; seed <= 400; seed++) {
    const rand = mulberry(seed);
    const r = play(story, randomPolicy(rand), { visited, name: seed % 3 === 0 ? '悠' : '' });
    assert.equal(r.engine.state.ended, true, `seed ${seed}`);
    assert.equal(r.engine.state.visits.length, 3, `seed ${seed}`);
  }
  const missing = [];
  for (const [id, code] of Object.entries(compiled)) {
    code.steps.forEach((st, pc) => {
      if (['say', 'choice', 'input', 'end'].includes(st.t) && !visited.has(`${id}:${pc}`)) {
        missing.push(`${id}:${pc} ${st.t === 'say' ? String(typeof st.text === 'function' ? '[动态]' : st.text).slice(0, 18) : st.t}`);
      }
    });
  }
  assert.deepEqual(missing, [], `存在永远演不到的内容：\n${missing.join('\n')}`);
});

test('顺序与过往选择确实改变后续对话', () => {
  const texts = (order, pick = 0) => play(story, routePolicy(order, { pick })).view.lines.map((l) => l.text);
  const a = texts(['crossing', 'store', 'river']);
  const b = texts(['store', 'crossing', 'river']);
  // 先拿到小票再看告示牌，会当场对上时间
  assert.ok(!a.some((t) => t.includes('像是约好了一起说谎')));
  assert.ok(b.some((t) => t.includes('像是约好了一起说谎')));
  // 先看告示牌再拿小票，则在收银台对上
  assert.ok(a.some((t) => t.includes('一段我完全没有的记忆')));
  assert.ok(!b.some((t) => t.includes('一段我完全没有的记忆')));
  // 梦醒后的联想取决于第一晚去了哪里
  assert.ok(a.some((t) => t.includes('我想起路口那块牌子')));
  assert.ok(b.some((t) => t.includes('装着一盒草莓牛奶')));
  assert.ok(texts(['river', 'store', 'crossing']).some((t) => t.includes('是河边那一首吗')));
  // 序章的冲动，会在末班电车上被她原样引用
  const why = [0, 1, 2].map((p) => texts(['crossing', 'store', 'river'], p));
  assert.ok(why[0].some((t) => t.includes('是「身体自己动了」')));
  assert.ok(why[1].some((t) => t.includes('「像在等谁」')));
  assert.ok(why[2].some((t) => t.includes('「总得有人过去」')));
  // 闲聊里透露的饮料习惯，会被她记住
  assert.ok(why[0].some((t) => t.includes('黑咖啡')));
  assert.ok(why[1].some((t) => t.includes('热可可')));
  assert.ok(why[2].some((t) => t.includes('玉米浓汤')));
});

test('玩家名字会被写进台词；空输入回落到默认名', () => {
  const custom = play(story, routePolicy(PLACES), { name: '  悠<>{} ' });
  assert.equal(custom.engine.state.name, '悠');
  assert.ok(custom.view.lines.some((l) => l.who === 'm' && l.text === '……悠。'));
  assert.ok(custom.view.lines.some((l) => l.who === 'p' && l.name === '悠'));
  assert.ok(!custom.view.lines.some((l) => l.text.includes('{name}')));
  const def = play(story, routePolicy(PLACES));
  assert.equal(def.engine.state.name, '朔');
  assert.ok(def.view.lines.some((l) => l.text.includes('新月的那个「朔」')));
});

test('存档 → JSON → 读档后继续游玩，结局状态与不中断时一致', () => {
  const order = ['river', 'crossing', 'store'];
  const full = play(story, routePolicy(order, { pick: 1 }));
  for (const stopAt of [30, 180, 420, 700]) {
    const part = play(story, routePolicy(order, { pick: 1 }), { until: (e, n) => n === stopAt });
    const blob = JSON.parse(JSON.stringify(part.engine.serialize()));
    assert.ok(blob.meta.chapter && typeof blob.meta.text === 'string');
    const view = new HeadlessView();
    const engine = new Engine(story, view);
    engine.load(blob);
    // 读档后重现的就是存档时那一句
    assert.equal(engine.state.scene, part.engine.state.scene);
    assert.equal(engine.state.pc, part.engine.state.pc);
    // 用同样的策略继续（据点顺序从剩余地点接着走）
    const rest = order.filter((p) => !engine.state.visits.includes(p));
    const done = play(story, routePolicy(rest, { pick: 1 }), { engine, view });
    const a = done.engine.state; const b = full.engine.state;
    assert.deepEqual(a.seen, b.seen, `stopAt ${stopAt}`);
    assert.deepEqual(a.flags, b.flags, `stopAt ${stopAt}`);
    assert.equal(a.bond, b.bond, `stopAt ${stopAt}`);
  }
  assert.throws(() => new Engine(story, new HeadlessView()).load({ v: 999, state: {} }), /不兼容/);
  assert.throws(() => new Engine(story, new HeadlessView()).load({ v: 1, state: { scene: 'nope', pc: 0 } }), /不匹配/);
});

test('回退：回到上一个停顿点，状态与文本历史一并还原；可以改选', () => {
  const view = new HeadlessView();
  const engine = new Engine(story, view);
  engine.start();
  const snaps = [];
  for (let i = 0; i < 12; i++) {
    snaps.push({ state: JSON.stringify(engine.state), log: engine.log.length });
    engine.advance();
  }
  for (let i = 11; i >= 6; i--) {
    assert.ok(engine.rollback());
    assert.equal(JSON.stringify(engine.state), snaps[i].state);
    assert.equal(engine.log.length, snaps[i].log);
  }
  // 走到第一个选择，选 A，再回退两次改选 B
  while (engine.waiting !== 'choice') engine.advance();
  engine.choose(0);
  assert.equal(engine.state.flags.why, 'body');
  engine.rollback();
  assert.equal(engine.waiting, 'choice');
  assert.equal(engine.state.flags.why, undefined);
  engine.choose(1);
  assert.equal(engine.state.flags.why, 'wait');
  // 回退栈有上限，不会无限增长
  play(story, routePolicy(PLACES), { engine, view });
  assert.ok(engine.undo.length <= 80);
  assert.ok(engine.log.length <= 200);
});

test('已读标记：读过的句子再次出现时会被标为已读（供快进使用）', () => {
  const readSet = new Set();
  const first = new Engine(story, new HeadlessView(), { readSet });
  first.start();
  for (let i = 0; i < 5; i++) first.advance();
  const view = new HeadlessView();
  const second = new Engine(story, view, { readSet });
  second.start();
  assert.equal(view.pending.info.read, true);
  for (let i = 0; i < 5; i++) second.advance();
  assert.equal(view.pending.info.read, false);
});

test('目标提醒：每个场景都有她的提醒，且会随已知线索变化', () => {
  const seen = new Map();
  const view = new HeadlessView();
  const engine = new Engine(story, view);
  engine.start();
  play(story, routePolicy(PLACES), {
    engine, view,
    until: (e) => {
      const h = story.hint(e.state);
      assert.ok(h.text && REG.FACES.includes(h.face), `提醒缺失 @ ${e.state.scene}`);
      if (!seen.has(e.state.scene)) seen.set(e.state.scene, new Set());
      seen.get(e.state.scene).add(h.text);
      return false;
    },
  });
  assert.ok(seen.get('c1_crossing').size >= 2);
  assert.ok(seen.get('c1_store').size >= 2);
  assert.ok(seen.get('c1_hub').size >= 3);
});

test('体量：正文约 25–45 分钟的阅读量', () => {
  let chars = 0; let lines = 0; let choices = 0;
  for (const code of Object.values(compiled)) {
    for (const st of code.steps) {
      if (st.t === 'say' && typeof st.text === 'string') { chars += st.text.length; lines++; }
      if (st.t === 'choice') choices++;
    }
  }
  const one = play(story, routePolicy(PLACES)).view.lines;
  const played = one.reduce((n, l) => n + l.text.length, 0);
  console.log(`  剧本总字数 ${chars}，台词 ${lines} 句，选择 ${choices} 处；单次完整通关约 ${played} 字 / ${one.length} 句`);
  assert.ok(played >= 7500 && played <= 16000, `单次通关字数 ${played} 超出预期范围`);
});
