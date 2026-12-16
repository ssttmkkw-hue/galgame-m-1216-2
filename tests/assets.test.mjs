// 美术 / 音频 / 可选对话接口的单元测试（不需要浏览器）
import test from 'node:test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import story from '../js/story/index.js';
import * as REG from '../js/core/registry.js';
import { Engine } from '../js/core/engine.js';
import { SaveStore, SLOTS } from '../js/core/save.js';
import { background, BACKGROUND_IDS } from '../js/ui/art.js';
import { sprite, uniquify } from '../js/ui/sprites.js';
import { SFX, BGM_IDS, AMB_IDS, MOTIF_A, MOTIF_B } from '../js/ui/audio.js';
import { ASSETS, findBg, findSprite, imageFiles } from '../js/ui/assets.config.js';
import { buildCompanionContext, renderSystemPrompt, createCompanion, RemoteCompanion, ScriptedCompanion, sanitizeReply } from '../js/core/companion.js';
import { HeadlessView, play, routePolicy } from './headless.mjs';

const balanced = (svg) => {
  const open = (svg.match(/<(svg|g|defs|clipPath|linearGradient|radialGradient|filter|text)\b/g) || []).length;
  const close = (svg.match(/<\/(svg|g|defs|clipPath|linearGradient|radialGradient|filter|text)>/g) || []).length;
  return open === close;
};

test('背景：注册表里的每个 ID 都画得出来，且不含外部资源', () => {
  assert.deepEqual([...BACKGROUND_IDS].sort(), [...REG.BGS].sort());
  const variants = [{}, { tone: 'night', rain: true }, { tone: 'dusk', child: true }, { tone: 'morning' }, { tone: 'lamp' }, { tone: 'dark' }];
  for (const id of REG.BGS) {
    for (const v of variants) {
      const svg = background(id, v);
      assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>'), id);
      assert.ok(balanced(svg), `${id} 标签不配对`);
      assert.ok(!/NaN|undefined/.test(svg), `${id} 含无效数值`);
      assert.ok(!/(href|src)=/.test(svg), `${id} 引用了外部资源`);
    }
  }
  assert.ok(background('crossing', { tone: 'dusk', child: true }).includes('#ffd23c'), '傍晚的路口应出现黄色的小帽子');
  assert.ok(!background('crossing', { tone: 'night' }).includes('#ffd23c'));
  assert.throws(() => background('nope'));
});

test('立绘：两种形态 × 全部表情 × 姿势都能生成；月牙是统一的设计元素', () => {
  for (const face of REG.FACES) {
    const cat = sprite('cat', face, 'sit');
    const curl = sprite('cat', face, 'curl');
    const witch = sprite('witch', face);
    for (const [name, svg] of [['cat', cat], ['curl', curl], ['witch', witch]]) {
      assert.ok(balanced(svg), `${name}/${face} 标签不配对`);
      assert.ok(!/NaN|undefined/.test(svg), `${name}/${face} 含无效数值`);
    }
    assert.ok(cat.includes('月牙白毛') && witch.includes('月牙纹') && witch.includes('魔女帽'));
  }
  // 表情之间确实不同
  const set = new Set(REG.FACES.map((f) => sprite('witch', f)));
  assert.equal(set.size, REG.FACES.length);
  assert.equal(new Set(REG.FACES.map((f) => sprite('cat', f))).size, REG.FACES.length);
  // id 唯一化：同一张图渲染两次不会互相串色
  const a = uniquify(sprite('witch', 'neutral'));
  const b = uniquify(sprite('witch', 'neutral'));
  const ids = (s) => [...s.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(ids(a).filter((x) => ids(b).includes(x)).length, 0);
  for (const m of a.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids(a).includes(m[1]), `悬空引用 ${m[1]}`);
});

test('音频：剧本用到的每个音效 / BGM / 环境音都有实现', () => {
  for (const id of REG.SFXS) assert.equal(typeof SFX[id], 'function', `缺少音效 ${id}`);
  assert.deepEqual([...BGM_IDS].sort(), [...REG.BGMS].sort());
  assert.deepEqual([...AMB_IDS].sort(), [...REG.AMBS].sort());
  // 那首歌：两半各四小节，后半段落在主音上
  for (const m of [MOTIF_A, MOTIF_B]) assert.equal(Math.max(...m.map(([, at, len]) => at + len)), 16);
  assert.equal(MOTIF_B.at(-1)[0] % 12, 9);
});

test('基础立绘：两种形态与蜷睡姿势使用对应的图片', () => {
  assert.equal(findSprite('witch', 'sit', 'neutral'), 'assets/sprite/witch.webp');
  assert.equal(findSprite('cat', 'sit', 'neutral'), 'assets/sprite/cat.webp');
  assert.equal(findSprite('cat', 'curl', 'sleepy'), 'assets/sprite/cat_curl.webp');
  for (const path of imageFiles()) assert.ok(existsSync(new URL('../' + path, import.meta.url)), path);
});

test('资源替换接口：按「形态:姿势:表情」逐级回落', () => {
  const { bg, sprite } = ASSETS;
  ASSETS.sprite = {};
  ASSETS.bg = {};
  assert.equal(findBg('store'), null);
  ASSETS.bg['crossing:dusk'] = 'a.webp';
  ASSETS.bg.crossing = 'b.webp';
  ASSETS.sprite['cat:curl:sleepy'] = 'c.webp';
  ASSETS.sprite['cat:flat'] = 'd.webp';
  ASSETS.sprite.witch = 'e.webp';
  try {
    assert.equal(findBg('crossing', 'dusk'), 'a.webp');
    assert.equal(findBg('crossing', 'night'), 'b.webp');
    assert.equal(findSprite('cat', 'curl', 'sleepy'), 'c.webp');
    assert.equal(findSprite('cat', 'sit', 'flat'), 'd.webp');
    assert.equal(findSprite('cat', 'sit', 'wide'), null);
    assert.equal(findSprite('witch', 'sit', 'soft'), 'e.webp');
    // 最小外包套装：每种形态一张，再加一张趴着的猫
    ASSETS.sprite.cat = 'f.webp';
    ASSETS.sprite['cat:curl'] = 'g.webp';
    assert.equal(findSprite('cat', 'sit', 'wide'), 'f.webp');
    assert.equal(findSprite('cat', 'curl', 'wide'), 'g.webp', '没有对应表情时保持姿势，不要跳回坐姿');
    assert.equal(findSprite('cat', 'curl', 'sleepy'), 'c.webp');
    assert.deepEqual(imageFiles().sort(), ['a.webp', 'b.webp', 'c.webp', 'd.webp', 'e.webp', 'f.webp', 'g.webp']);
  } finally {
    Object.assign(ASSETS, { bg, sprite });
  }
});

test('存储：localStorage 不可用时退回内存；可用时读写、列出、删除存档', () => {
  const broken = { setItem() { throw new Error('denied'); }, getItem() { throw new Error('denied'); }, removeItem() {} };
  const mem = new SaveStore(broken);
  assert.equal(mem.persistent, false);
  mem.saveSlot('1', { meta: { time: 1 } });
  assert.deepEqual(mem.slot('1'), { meta: { time: 1 } });
  const map = new Map();
  const fake = { setItem: (k, v) => map.set(k, v), getItem: (k) => (map.has(k) ? map.get(k) : null), removeItem: (k) => map.delete(k) };
  const store = new SaveStore(fake);
  assert.equal(store.persistent, true);
  assert.equal(store.latest(), null);
  store.saveSlot('2', { meta: { time: 5 } });
  store.saveSlot('auto', { meta: { time: 9 } });
  assert.equal(store.latest().id, 'auto');
  assert.equal(store.slots().length, SLOTS.length);
  store.deleteSlot('auto');
  assert.equal(store.latest().id, '2');
  map.set('tokyo-blues:save:3', '{坏掉的 JSON');
  assert.equal(store.slot('3'), null);
  assert.deepEqual(store.settings({ speed: 'normal', bgm: 0.7 }), { speed: 'normal', bgm: 0.7 });
  store.saveSettings({ speed: 'fast' });
  assert.equal(new SaveStore(fake).settings({ speed: 'normal', bgm: 0.7 }).speed, 'fast');
  const read = new Set(['a:1']);
  store.saveReadSet(read);
  assert.ok(new SaveStore(fake).readSet().has('a:1'));
});

test('可选对话接口：上下文只包含玩家已看到的内容，绝不泄露未揭晓的线索', async () => {
  // 停在第一章刚开始：还没有任何线索
  const early = play(story, routePolicy(['crossing', 'store', 'river']), { until: (e) => e.state.scene === 'c1_hub' });
  const ctx = buildCompanionContext(early.engine.state, story);
  assert.equal(ctx.known.clues.length, 0);
  assert.equal(ctx.player.calledBy, '人类');
  const prompt = renderSystemPrompt(ctx);
  for (const secret of ['九月十七日', '草莓牛奶 ×1', '17:12', '黄色的小帽子', '蜡笔画']) assert.ok(!prompt.includes(secret), `提示词泄露了：${secret}`);
  assert.ok(prompt.includes('绝对不要做的事'));
  // 通关后：已知线索进入上下文，称呼也变了
  const done = play(story, routePolicy(['crossing', 'store', 'river']));
  const ctx2 = buildCompanionContext(done.engine.state, story);
  assert.equal(ctx2.known.clues.length, 7);
  assert.equal(ctx2.player.calledBy, '朔');
  assert.ok(ctx2.known.inferences.length >= 3);
  assert.equal(ctx2.preferences.drink, 'coffee');

  // 默认离线；远端失败时回落到剧本台词，且不会改动引擎状态
  assert.ok(createCompanion(story) instanceof ScriptedCompanion);
  const state = done.engine.state;
  const before = JSON.stringify(state);
  const failing = new RemoteCompanion(story, { endpoint: 'https://example.invalid/chat', fetchImpl: async () => { throw new Error('offline'); } });
  assert.equal((await failing.reply(state, '你是谁')).source, 'script');
  let sent = null;
  const working = new RemoteCompanion(story, {
    endpoint: 'https://example.invalid/chat',
    fetchImpl: async (url, init) => { sent = JSON.parse(init.body); return { ok: true, json: async () => ({ text: '  <b>重力</b>。  \n这是常识。 ' }) }; },
  });
  const r = await working.reply(state, 'x'.repeat(500));
  assert.deepEqual([r.source, r.text], ['remote', 'b重力/b。 这是常识。']);
  assert.equal(sent.message.length, 200);
  assert.ok(!JSON.stringify(sent).toLowerCase().includes('api_key'));
  assert.equal(JSON.stringify(state), before);
  assert.equal(sanitizeReply(42), '');
});

test('引擎与真实界面共用同一份剧本：无头通关的结算与界面读取的字段一致', () => {
  const view = new HeadlessView();
  const engine = new Engine(story, view);
  engine.start();
  play(story, routePolicy(['store', 'crossing', 'river']), { engine, view });
  const sum = view.summary;
  assert.deepEqual(Object.keys(sum).sort(), ['counts', 'day', 'missed', 'name', 'questions', 'route', 'verdict'].sort());
  assert.equal(sum.route.length, 3);
  assert.ok(REG.FACES.includes(sum.verdict.face));
  assert.equal(sum.questions.length, 3);
});
