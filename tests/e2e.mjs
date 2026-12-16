// 浏览器端到端测试：用真实点击把游戏从标题玩到第一章结尾。
//   node tests/e2e.mjs            运行
//   SHOTS=tests/__shots__ node tests/e2e.mjs   同时保存关键画面截图
// 需要 Playwright（npm i -D playwright && npx playwright install chromium）。
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { createServer } from '../tools/serve.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const SHOTS = process.env.SHOTS || '';
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

const server = createServer();
await new Promise((r) => server.listen(0, r));
const URL = `http://localhost:${server.address().port}/index.html`;

let failures = 0;
const ok = (cond, msg) => {
  if (cond) console.log(`  ✓ ${msg}`);
  else { failures++; console.error(`  ✗ ${msg}`); }
};

async function open(browser, { viewport, touch = false, init = null, reduce = false }) {
  const ctx = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch, deviceScaleFactor: SHOTS ? 2 : 1, reducedMotion: reduce ? 'reduce' : 'no-preference', locale: 'zh-CN' });
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  page.on('requestfailed', (r) => errors.push(`requestfailed: ${r.url()}`));
  await page.goto(URL);
  await page.waitForSelector('#t-start');
  return { ctx, page, errors };
}

const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png` }); };
const info = (page) => page.evaluate(() => {
  const { engine, view } = globalThis.__tb;
  const s = engine.state;
  return {
    waiting: engine.waiting, busy: engine.busy, scene: s?.scene, pc: s?.pc, visits: s?.visits?.length ?? 0,
    dialog: !document.querySelector('#dialog').hidden,
    pending: !!view.pendingDone,
    panel: !document.querySelector('#overlay').hidden,
    hand: !document.querySelector('#page').hidden,
    text: document.querySelector('#text').textContent,
  };
});
const tapStage = (page) => page.locator('#stage').click({ position: { x: 60, y: 200 } });

/** 布局检查：不溢出、可点击目标够大 */
async function checkLayout(page, label) {
  // 面板、地图有入场动画：等有限时长的动画播完再量位置，否则会量到动画中途
  await page.evaluate(() => Promise.race([
    Promise.all(document.getAnimations()
      .filter((x) => Number.isFinite(x.effect?.getComputedTiming().endTime))
      .map((x) => x.finished.catch(() => {}))),
    new Promise((r) => setTimeout(r, 1500)),
  ]));
  const r = await page.evaluate(() => {
    const vw = innerWidth; const vh = innerHeight;
    const out = [];
    const vis = (n) => { const b = n.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(n).visibility !== 'hidden'; };
    for (const n of document.querySelectorAll('#textbox, .choice, .place, .quick button, .hud .chip, .map, .panel, .dialog-box, .title-menu .btn')) {
      if (!vis(n) || n.closest('[hidden]')) continue;
      const b = n.getBoundingClientRect();
      if (b.left < -1 || b.right > vw + 1 || b.top < -1 || b.bottom > vh + 1) out.push(`${n.className || n.id} 超出视口 ${Math.round(b.left)},${Math.round(b.top)},${Math.round(b.right)},${Math.round(b.bottom)}`);
      if (n.matches('button') && (b.height < 36 || b.width < 36)) out.push(`${n.className} 触控目标过小 ${Math.round(b.width)}×${Math.round(b.height)}`);
    }
    if (document.documentElement.scrollWidth > vw + 1) out.push('页面出现横向滚动');
    return out;
  });
  ok(r.length === 0, `${label}：布局正常${r.length ? ` → ${r.join('；')}` : ''}`);
}

/**
 * 用真实点击推进，直到 stop(info) 为真或章节结束。
 * choose(page, info) 负责在出现选项时点击其中一个。
 */
async function drive(page, choose, stop = () => false, name = '', advance = tapStage) {
  for (let i = 0; i < 6000; i++) {
    const s = await info(page);
    if (s.waiting === 'end' || stop(s)) return s;
    if (s.dialog) {
      if (await page.locator('#name-input').count()) {
        if (name) await page.fill('#name-input', name);
        await page.click('.name-box button[type=submit]');
      } else await page.click('#dialog .btn.primary');
    } else if (s.waiting === 'choice') await choose(page, s);
    else if (s.waiting === 'say' || s.pending) await advance(page);
    else await page.waitForTimeout(25);
  }
  throw new Error('驱动超过步数上限');
}

/** 选项策略：地图按给定顺序；探索时把能看的都看完（或尽快离开）；普通选项选第 pick 个 */
function chooser(order, { explore = true, pick = 0, onMap = null, onExplore = null } = {}) {
  const queue = [...order];
  return async (page, s) => {
    if (await page.locator('.map').count()) {
      if (onMap) await onMap(page, s);
      await page.click(`.place[data-place="${queue.shift()}"]`);
      return;
    }
    if (await page.locator('.choices.style-explore').count()) {
      if (onExplore) await onExplore(page, s);
      const rest = page.locator('.choice:not(.done):not(.exit)');
      if (explore && (await rest.count())) await rest.first().click();
      else if (await page.locator('.choice.exit').count()) await page.locator('.choice.exit').click();
      else await rest.first().click();
      return;
    }
    const btns = page.locator('.choice:not(.done)');
    await btns.nth(Math.min(pick, (await btns.count()) - 1)).click();
  };
}


// ====================================================== 手机竖屏：完整通关
async function mobileFull(browser) {
  console.log('\n手机竖屏 390×844 · 完整通关（便利店 → 河边 → 路口，全部调查）');
  const { ctx, page, errors } = await open(browser, { viewport: { width: 390, height: 844 }, touch: true });
  await page.waitForTimeout(300);
  await shot(page, 'm01-title');
  await checkLayout(page, '标题');
  ok(await page.locator('#t-continue').isHidden(), '首次打开没有「继续」');

  // 设置：瞬间文字 + 关闭动画（也让测试跑得快）
  await page.click('#t-settings');
  await page.click('.seg[data-key="speed"] button[data-v="instant"]');
  await page.click('.seg[data-key="motion"] button[data-v="off"]');
  await checkLayout(page, '设置面板');
  await shot(page, 'm02-settings');
  await page.click('.panel-close');
  ok(await page.evaluate(() => document.querySelector('#app').classList.contains('no-motion')), '关闭动画后进入无动画模式');

  await page.click('#t-start');
  const once = new Set();
  const first = (key) => { if (once.has(key)) return false; once.add(key); return true; };

  // 序章：推进到第一个选择
  let s = await drive(page, async () => {}, (x) => x.waiting === 'choice');
  ok(s.scene === 'p1_rain', '序章推进到第一个选择');
  await shot(page, 'm03-prologue-choice');
  await checkLayout(page, '序章选项');
  ok(await page.evaluate(() => document.querySelector('#weather').classList.contains('on')), '雨夜场景开启了雨');

  // 回退：选完后退回到选择，可以改选
  await page.click('.choice >> nth=0');
  await page.click('.quick [data-act="back"]');
  ok((await info(page)).waiting === 'choice', '回退：从选择后的台词退回到选择');
  await page.click('.choice >> nth=1');
  ok((await page.evaluate(() => __tb.engine.state.flags.why)) === 'wait', '回退后改选生效');

  const choose = chooser(['store', 'river', 'crossing'], {
    explore: true,
    pick: 1,
    onMap: async (p, st) => {
      if (st.visits === 0 && first('map0')) {
        await shot(p, 'm07-map');
        await checkLayout(p, '据点地图');
        await p.click('#goal');
        ok(await p.locator('#hint').isVisible(), '轻触目标：出现玛格丽特的提醒');
        ok((await p.locator('#hint').textContent()).includes('三条线索'), '提醒内容与当前进度相符');
        await shot(p, 'm08-hint');
        await p.click('#hint');
        await p.click('.place[data-place="talk"]');
        const back = await drive(p, async () => {}, (x) => x.waiting === 'choice');
        ok(back.scene === 'c1_hub' && back.visits === 0, '「和她说说话」后回到地图，夜晚没有流逝');
      }
      if (st.visits === 2 && first('map2')) {
        ok((await p.locator('.place.done').count()) === 2, '已走访的两处在地图上标为「已调查」');
        await shot(p, 'm12-map-last');
      }
    },
    onExplore: async (p, st) => {
      if (st.scene === 'c1_store' && first('store')) { await shot(p, 'm09-store-explore'); await checkLayout(p, '探索选项'); }
      if (st.scene === 'c1_crossing' && first('crossing')) await shot(p, 'm15b-crossing-explore');
      if (st.scene === 'c1_f1_train' && first('deduce')) {
        ok((await p.locator('.choice-prompt').textContent()).includes('推理'), '终章前出现推理环节：把线索两两放在一起');
        ok((await p.locator('.choice').count()) >= 3, '推理环节列出了可以组合的线索');
        await shot(p, 'm15c-deduce');
        await checkLayout(p, '推理选项');
      }
    },
  });

  // 名字输入
  s = await drive(page, choose, (x) => x.dialog);
  ok((await page.locator('#name-input').inputValue()) === '朔', '名字输入框带默认名');
  await shot(page, 'm04-name');
  await checkLayout(page, '名字输入');
  s = await drive(page, choose, (x) => x.scene === 'p3_wake' && x.waiting === 'say', '小满');
  ok((await page.evaluate(() => __tb.engine.state.name)) === '小满', '自定义名字生效');
  await shot(page, 'm05-wake');

  // 手账与月相解锁
  s = await drive(page, choose, (x) => x.scene === 'c1_intro' && x.waiting === 'say');
  ok(await page.locator('#btn-journal').isVisible(), '手账按钮在她推下笔记本后出现');
  ok((await page.locator('#moon').textContent()).includes('358'), '月相 HUD 显示余 358 日');
  await tapStage(page); await tapStage(page);
  await shot(page, 'm06-chapter1');
  await checkLayout(page, '对话画面');

  // 存档到 1 号位
  s = await drive(page, choose, (x) => x.scene === 'c1_store' && x.waiting === 'say' && x.text.includes('夜町便利店'));
  const savedText = s.text;
  await shot(page, 'm09a-store');
  await page.click('.quick [data-act="save"]');
  await page.click('.slot >> nth=0 >> .slot-main');
  ok((await page.locator('.slot >> nth=0').textContent()).includes('第一章'), '存档写入 1 号位并显示章节信息');
  await shot(page, 'm10-save');
  await page.click('.panel-close');

  // 文本历史
  await page.click('.quick [data-act="history"]');
  ok((await page.locator('.log').count()) > 30, '文本历史可以回看之前的对话');
  await page.click('.panel-close');

  s = await drive(page, choose, (x) => x.scene === 'c1_river' && x.waiting === 'choice');
  await shot(page, 'm11-river-choice');
  s = await drive(page, choose, (x) => x.scene === 'c1_river' && x.text.includes('公共资源'));
  await shot(page, 'm11b-river-lap');
  s = await drive(page, choose, (x) => x.scene === 'c1_i2_blanket' && x.waiting === 'choice');
  await shot(page, 'm13-blanket-witch');
  ok(await page.evaluate(() => document.querySelector('#sprite').dataset.form === 'witch'), '毯子一幕以魔女形态演出');

  // 手账内容
  s = await drive(page, choose, (x) => x.scene === 'c1_f1_train' && x.waiting === 'say');
  await page.click('#btn-journal');
  ok((await page.locator('.entry').count()) >= 6, '手账：线索页有内容');
  ok((await page.locator('.entry.link').count()) >= 1, '手账：线索之间出现「连起来看」的推断');
  await shot(page, 'm14-journal');
  await checkLayout(page, '手账面板');
  await page.click('.tab[data-tab="notes"]');
  ok((await page.locator('.entry-m').count()) >= 5, '手账：「关于她」里有她的批注');
  await shot(page, 'm15-journal-notes');
  await page.click('.tab[data-tab="contract"]');
  ok((await page.locator('.moon-days').textContent()).includes('355'), '手账：契约页显示余 355 日');
  await page.click('.panel-close');

  s = await drive(page, choose, (x) => x.scene === 'c1_f1_train' && x.text.includes('车窗'));
  await shot(page, 'm16-train');
  s = await drive(page, choose, (x) => x.scene === 'c1_f2_echo' && x.text.includes('看路'));
  await shot(page, 'm17-echo-witch');
  s = await drive(page, choose, (x) => x.scene === 'c1_f2_echo' && x.text.includes('没有我'));
  await shot(page, 'm18-dusk');
  ok(await page.evaluate(() => document.querySelector('#stage').dataset.tone === 'dusk'), '残响：路口切换为傍晚');

  // 结尾那一页（手写体）
  s = await drive(page, choose, (x) => x.hand);
  await page.waitForTimeout(500);
  ok((await page.locator('.hand-line').textContent()) === '给玛格丽特小姐买草莓牛奶。', '结尾悬念：四月二日的那一页以手写体出现');
  await shot(page, 'm19-page');

  s = await drive(page, choose);
  ok(s.waiting === 'end', '抵达第一章结尾');
  ok(['time', 'rain', 'yellow'].includes(await page.evaluate(() => __tb.engine.state.flags.theory)), '推理环节：从得出的小推论里选定了今晚的结论');
  ok(await page.locator('#overlay[data-panel="ending"]').isVisible(), '章节结算面板出现');
  const stats = await page.locator('.stats').textContent();
  ok(stats.includes('7/7'), `仔细调查后线索集齐（${stats.replace(/\s+/g, ' ').trim()}）`);
  ok((await page.locator('.end-route').textContent()).includes('夜町便利店 → 青濑川步道 → 事故路口'), '结算显示本次走访顺序');
  await shot(page, 'm20-ending');
  await checkLayout(page, '结算面板');
  await page.click('#end-journal');
  ok(await page.locator('#overlay[data-panel="journal"]').isVisible(), '结算页可以翻开手账');
  await page.click('.panel-close');
  ok(await page.locator('#overlay[data-panel="ending"]').isVisible(), '合上手账后回到结算页');
  await page.click('#end-title');
  ok(await page.locator('#t-continue').isVisible(), '回到标题后出现「继续」');

  // 刷新页面：设置与存档都还在
  await page.reload();
  await page.waitForSelector('#t-start');
  ok(await page.evaluate(() => document.querySelector('#app').classList.contains('no-motion')), '刷新后设置仍然保留');
  await page.click('#t-load');
  await page.click('.slot >> nth=1 >> .slot-main');
  s = await info(page);
  ok(s.scene === 'c1_store' && s.text === savedText, '读取 1 号存档：回到存档时的那一句');
  ok((await page.evaluate(() => __tb.engine.state.name)) === '小满', '读档后名字与进度一并恢复');
  ok((await page.locator('#moon').textContent()).includes('358'), '读档后 HUD 恢复');
  ok(errors.length === 0, `全程没有脚本错误${errors.length ? ` → ${errors.slice(0, 3).join(' | ')}` : ''}`);
  await ctx.close();
}

// ====================================================== 桌面：键盘操作 + 另一条路线
async function desktopQuick(browser) {
  console.log('\n桌面 1280×720 · 键盘推进（路口 → 河边 → 便利店，尽快离开）');
  const { ctx, page, errors } = await open(browser, { viewport: { width: 1280, height: 720 } });
  await shot(page, 'd01-title');
  await checkLayout(page, '标题');
  await page.click('#t-settings');
  await page.click('.seg[data-key="speed"] button[data-v="instant"]');
  await page.click('.seg[data-key="motion"] button[data-v="off"]');
  await page.keyboard.press('Escape');
  ok(await page.locator('#overlay').isHidden(), 'Esc 关闭面板');
  await page.click('#t-start');
  const key = async (p) => { await p.keyboard.press(Math.random() < 0.5 ? 'Space' : 'Enter'); };
  let s = await drive(page, async () => {}, (x) => x.waiting === 'say' && x.pc >= 8, '', key);
  const before = s.pc;
  await page.keyboard.press('ArrowLeft');
  ok((await info(page)).pc < before, '← 键回退到上一句');
  await page.keyboard.press('h');
  ok(await page.locator('#overlay[data-panel="history"]').isVisible(), 'H 键打开文本历史');
  await page.keyboard.press('Escape');

  const once = new Set();
  const first = (k) => { if (once.has(k)) return false; once.add(k); return true; };
  const choose = chooser(['crossing', 'river', 'store'], {
    explore: false,
    pick: 2,
    onMap: async (p) => { if (first('map')) { await shot(p, 'd03-map'); await checkLayout(p, '据点地图'); } },
    onExplore: async (p, st) => { if (st.scene === 'c1_crossing' && first('ex')) { await shot(p, 'd04-explore'); await checkLayout(p, '探索选项'); } },
  });
  s = await drive(page, choose, (x) => x.scene === 'p2_contract' && x.text.includes('订正'), '', key);
  await shot(page, 'd02-contract');
  await checkLayout(page, '对话画面');
  s = await drive(page, choose, (x) => x.scene === 'c1_crossing' && x.text.includes('隐蔽观察'), '', key);
  await shot(page, 'd05-crossing');
  s = await drive(page, choose, (x) => x.scene === 'c1_i1_dream' && x.text.includes('黄色的小帽子'), '', key);
  await shot(page, 'd06-dream');
  s = await drive(page, choose, (x) => x.scene === 'c1_f2_echo' && x.text.includes('看路'), '', key);
  await shot(page, 'd07-echo');
  s = await drive(page, choose, (x) => x.hand, '', key);
  await page.waitForTimeout(400);
  await shot(page, 'd08-page');
  s = await drive(page, choose, () => false, '', key);
  ok(s.waiting === 'end', '另一条路线同样抵达结尾');
  const stats = await page.locator('.stats').textContent();
  ok(stats.includes('5/7'), `尽快离开时只拿到必得线索（${stats.replace(/\s+/g, ' ').trim()}）`);
  ok((await page.locator('.end-missed').textContent()).includes('空白'), '结算提示手账里还有空白，鼓励换一种玩法');
  ok((await page.evaluate(() => __tb.engine.state.name)) === '朔', '不改名字时使用默认名');
  await shot(page, 'd09-ending');
  await checkLayout(page, '结算面板');
  ok(errors.length === 0, `全程没有脚本错误${errors.length ? ` → ${errors.slice(0, 3).join(' | ')}` : ''}`);
  await ctx.close();
}

// ====================================================== 演出机制：打字机 / 自动 / 快进 / 横屏小屏
async function mechanics(browser) {
  console.log('\n横屏手机 740×360 · 打字机、自动、快进（系统偏好：减少动态效果）');
  const { ctx, page, errors } = await open(browser, { viewport: { width: 740, height: 360 }, touch: true, reduce: true });
  await checkLayout(page, '标题');
  await shot(page, 'l01-title');
  ok(await page.evaluate(() => document.querySelector('#app').classList.contains('no-motion')), '跟随系统的「减少动态效果」偏好');
  await page.click('#t-start');
  await page.waitForFunction(() => __tb.engine.waiting === 'say' || __tb.view.pendingDone, null, { timeout: 8000 });
  let s = await drive(page, async () => {}, (x) => x.waiting === 'say' && x.pc >= 6);
  // 打字机：新的一句不会瞬间出全；点一下补全，再点一下才翻页
  await tapStage(page);
  await tapStage(page);
  await page.waitForTimeout(60);
  const part = await page.evaluate(() => [document.querySelectorAll('.ch.on').length, document.querySelectorAll('.ch').length]);
  ok(part[0] < part[1], `打字机逐字显示（${part[0]}/${part[1]}）`);
  const pcA = (await info(page)).pc;
  await tapStage(page);
  const full = await page.evaluate(() => [document.querySelectorAll('.ch.on').length, document.querySelectorAll('.ch').length]);
  ok(full[0] === full[1] && (await info(page)).pc === pcA, '打字中轻触：补全当前句而不是跳过');
  await checkLayout(page, '横屏对话');
  await shot(page, 'l02-dialogue');
  // 自动播放
  await page.click('.quick [data-act="auto"]');
  await page.waitForFunction((pc) => __tb.engine.state.pc > pc, pcA, { timeout: 15000 });
  ok(true, '自动模式：读完后自己翻到下一句');
  await page.click('.quick [data-act="auto"]');
  // 推进到选择，再回标题重开：快进只跳过已读内容
  s = await drive(page, async () => {}, (x) => x.waiting === 'choice');
  const choicePc = s.pc;
  await shot(page, 'l03-choice');
  await checkLayout(page, '横屏选项');
  await page.click('#btn-menu');
  await page.click('#set-title');
  await page.click('#dialog .btn.primary');
  await page.click('#t-start');
  await page.click('#dialog .btn.primary');
  await page.waitForFunction(() => __tb.engine.waiting === 'say' || __tb.view.pendingDone, null, { timeout: 8000 });
  s = await drive(page, async () => {}, (x) => x.waiting === 'say');
  await page.click('.quick [data-act="skip"]');
  await page.waitForFunction((pc) => __tb.engine.waiting === 'choice' && __tb.engine.state.pc === pc, choicePc, { timeout: 15000 });
  ok(true, '快进：自动跳过已读句子，并在选择处停下');
  await page.click('.choice >> nth=2');
  await page.click('.quick [data-act="skip"]');
  await page.waitForTimeout(400);
  s = await info(page);
  ok(s.waiting === 'say' && s.text.includes('我跑了出去'), '快进不会越过没读过的句子');
  ok(errors.length === 0, `全程没有脚本错误${errors.length ? ` → ${errors.slice(0, 3).join(' | ')}` : ''}`);
  await ctx.close();
}

// ====================================================== 无法使用本机存储时
async function noStorage(browser) {
  console.log('\n本机存储不可用（隐私模式 / 沙箱页面）');
  const { ctx, page, errors } = await open(browser, {
    viewport: { width: 390, height: 844 },
    touch: true,
    init: () => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('denied'); } }); },
  });
  await page.click('#t-start');
  let s = await drive(page, async () => {}, (x) => x.waiting === 'choice');
  ok(s.waiting === 'choice', '没有本机存储也能正常游玩');
  await page.click('.choice >> nth=0');
  await page.click('.quick [data-act="save"]');
  ok((await page.locator('.panel-body').textContent()).includes('只在本次打开期间有效'), '存档面板如实说明存档不会保留');
  await page.click('.slot >> nth=0 >> .slot-main');
  ok((await page.locator('.slot >> nth=0').textContent()).includes('序章'), '仍可在本次会话内存档');
  ok(errors.length === 0, `没有脚本错误${errors.length ? ` → ${errors.slice(0, 3).join(' | ')}` : ''}`);
  await ctx.close();
}

// ====================================================== 声音：离线渲染每一段合成音，确认有声且不削波
async function audioRender(browser) {
  console.log('\n声音合成 · 离线渲染检查');
  const { ctx, page, errors } = await open(browser, { viewport: { width: 390, height: 844 } });
  const result = await page.evaluate(async () => {
    const { AudioDirector, SFX, BGM_IDS, AMB_IDS } = await import('/js/ui/audio.js');
    const render = async (seconds, setup) => {
      const off = new OfflineAudioContext(2, Math.floor(44100 * seconds), 44100);
      const Real = window.AudioContext;
      window.AudioContext = function Fake() { return off; };
      const a = new AudioDirector();
      a.unlock();
      window.AudioContext = Real;
      setup(a);
      const buf = await off.startRendering();
      a.bgm('none');
      a.ambience('none');
      let peak = 0; let sum = 0;
      for (let ch = 0; ch < 2; ch++) {
        const d = buf.getChannelData(ch);
        for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > peak) peak = v; sum += v * v; }
      }
      return { peak: +peak.toFixed(3), rms: +Math.sqrt(sum / (buf.length * 2)).toFixed(4) };
    };
    const out = {};
    for (const id of BGM_IDS.filter((x) => x !== 'none')) out[`bgm:${id}`] = await render(5, (a) => a.bgm(id));
    for (const id of AMB_IDS.filter((x) => x !== 'none')) out[`amb:${id}`] = await render(3, (a) => a.ambience(id));
    for (const id of Object.keys(SFX)) out[`sfx:${id}`] = await render(id.startsWith('hum') ? 9 : 3, (a) => a.sfx(id));
    out['mix:blues+rain+sfx'] = await render(5, (a) => { a.bgm('blues'); a.ambience('rain'); a.sfx('crash'); a.sfx('shimmer'); });
    return out;
  });
  const silent = Object.entries(result).filter(([, v]) => v.peak < 0.03).map(([k]) => k);
  const hot = Object.entries(result).filter(([, v]) => v.peak > 0.98).map(([k, v]) => `${k}(${v.peak})`);
  ok(silent.length === 0, `全部 ${Object.keys(result).length} 段都渲染出了声音${silent.length ? ` → 无声：${silent.join(', ')}` : ''}`);
  ok(hot.length === 0, `没有削波${hot.length ? ` → ${hot.join(', ')}` : ''}`);
  if (process.env.VERBOSE) console.log(result);
  ok(errors.length === 0, `没有脚本错误${errors.length ? ` → ${errors.slice(0, 3).join(' | ')}` : ''}`);
  await ctx.close();
}

const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const only = process.argv[2];
try {
  const suites = { mobile: mobileFull, desktop: desktopQuick, mechanics, storage: noStorage, audio: audioRender };
  for (const [name, fn] of Object.entries(suites)) if (!only || only === name) await fn(browser);
} catch (err) {
  failures++;
  console.error(`\n✗ 测试中断：${err.stack || err}`);
} finally {
  await browser.close();
  server.close();
}
console.log(failures ? `\n失败 ${failures} 项` : '\n端到端测试全部通过');
process.exit(failures ? 1 : 0);
