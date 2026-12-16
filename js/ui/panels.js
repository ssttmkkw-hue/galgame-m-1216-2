// 面板：手账 / 文本历史 / 存读档 / 设置 / 关于 / 章节结算，以及页面内的确认框与名字输入框。
// 不使用 alert / confirm / prompt（在沙箱页面里它们会被拦掉）。
import { $, el, esc, moonIcon, quote } from './view.js';
import { sprite, uniquify } from './sprites.js';

const fmtTime = (t) => {
  const d = new Date(t);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getMonth() + 1}月${d.getDate()}日 ${p(d.getHours())}:${p(d.getMinutes())}`;
};

export class Panels {
  constructor({ story, store, settings, onSettings }) {
    this.story = story;
    this.store = store;
    this.settings = settings;
    this.onSettings = onSettings;
    this.overlay = $('#overlay');
    this.panel = $('#panel');
    this.titleEl = $('#panel-title');
    this.tabsEl = $('#panel-tabs');
    this.body = $('#panel-body');
    this.dialog = $('#dialog');
    this.current = null;
    this.onClose = null;
    this.lastFocus = null;
    this.overlay.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) this.close(); });
    globalThis.addEventListener('popstate', () => { if (this.current) this.close(true); });
  }

  get isOpen() { return !!this.current || !this.dialog.hidden; }

  open(name, title, { tabs = null, tab = null, lock = false } = {}) {
    if (!this.current) {
      this.lastFocus = document.activeElement;
      try { history.pushState({ tb: 'panel' }, ''); this.pushed = true; } catch { this.pushed = false; }
    }
    this.current = name;
    this.locked = lock;
    this.overlay.hidden = false;
    this.overlay.dataset.panel = name;
    this.titleEl.textContent = title;
    $('.panel-close', this.panel).hidden = lock;
    this.tabsEl.hidden = !tabs;
    this.tabsEl.innerHTML = '';
    this.body.innerHTML = '';
    this.body.onclick = null;
    this.body.scrollTop = 0;
    if (tabs) {
      for (const [id, label, render] of tabs) {
        const b = el('button', 'tab', esc(label));
        b.dataset.tab = id;
        b.addEventListener('click', () => this.showTab(tabs, id));
        this.tabsEl.appendChild(b);
      }
      this.showTab(tabs, tab || tabs[0][0]);
    }
    requestAnimationFrame(() => $('.panel-close', this.panel)?.focus({ preventScroll: true }));
  }

  showTab(tabs, id) {
    for (const b of this.tabsEl.children) b.classList.toggle('active', b.dataset.tab === id);
    const t = tabs.find((x) => x[0] === id) || tabs[0];
    this.body.innerHTML = '';
    this.body.scrollTop = 0;
    t[2](this.body);
  }

  close(fromPop = false) {
    if (!this.current || (this.locked && !fromPop)) return;
    if (this.locked) { try { history.pushState({ tb: 'panel' }, ''); } catch { /* 忽略 */ } return; }
    this.current = null;
    this.overlay.hidden = true;
    this.body.innerHTML = '';
    if (!fromPop && this.pushed) { this.pushed = false; try { history.back(); } catch { /* 忽略 */ } }
    this.lastFocus?.focus?.({ preventScroll: true });
    const cb = this.onClose;
    this.onClose = null;
    cb?.();
  }

  forceClose() {
    this.locked = false;
    this.close();
  }

  // ---------- 页面内对话框 ----------
  confirm(text, { ok = '确定', cancel = '取消' } = {}) {
    return new Promise((resolve) => {
      const d = this.dialog;
      d.innerHTML = `<div class="dialog-box"><p>${esc(text)}</p><div class="dialog-actions"><button class="btn ghost" data-v="0">${esc(cancel)}</button><button class="btn primary" data-v="1">${esc(ok)}</button></div></div>`;
      d.hidden = false;
      const done = (v) => { d.hidden = true; d.innerHTML = ''; resolve(v); };
      d.onclick = (e) => {
        const b = e.target.closest('button');
        if (b) done(b.dataset.v === '1');
        else if (e.target === d) done(false);
      };
      $('[data-v="1"]', d).focus();
    });
  }

  askName(data, submit) {
    const d = this.dialog;
    d.innerHTML = `<form class="dialog-box name-box" autocomplete="off"><p class="name-prompt">${esc(data.prompt || '名字')}</p>
      <input id="name-input" type="text" maxlength="${data.max}" value="${esc(data.def)}" aria-label="名字" enterkeyhint="done" spellcheck="false">
      <p class="name-note">最多 ${data.max} 个字。留空则使用「${esc(data.def)}」。</p>
      <div class="dialog-actions"><button class="btn primary" type="submit">就是这个名字</button></div></form>`;
    d.hidden = false;
    d.onclick = null;
    const input = $('#name-input', d);
    $('form', d).addEventListener('submit', (e) => {
      e.preventDefault();
      const v = input.value;
      d.hidden = true;
      d.innerHTML = '';
      submit(v);
    });
    if (matchMedia('(hover: hover)').matches) { input.focus(); input.select(); }
  }

  closeDialog() {
    this.dialog.hidden = true;
    this.dialog.innerHTML = '';
  }

  // ---------- 手账 ----------
  journal(state, tab = 'clues') {
    const J = this.story.journal;
    const entry = (e, cls = '') => `<article class="entry ${cls}"><h4>${esc(e.title)}</h4><p>${esc(e.text)}</p>${e.m ? `<p class="entry-m"><span class="paw" aria-hidden="true"></span>${esc(e.m)}</p>` : ''}</article>`;
    const locked = (n, word) => (n > 0 ? `<p class="entry-locked">还有 ${n} ${word}没有写上去。</p>` : '');
    const list = (kind, word, empty) => (body) => {
      const got = state.seen[kind].map((id) => J[kind][id]).filter(Boolean);
      const total = Object.keys(J[kind]).length;
      let html = got.length ? got.map((e) => entry(e)).join('') : `<p class="entry-empty">${empty}</p>`;
      if (kind === 'clues') {
        const links = J.links.filter((l) => l.need.every((k) => state.seen.clues.includes(k)));
        if (links.length) html += `<h3 class="entry-sep">连起来看</h3>${links.map((l) => `<article class="entry link"><p>${esc(l.text)}</p></article>`).join('')}`;
      }
      html += locked(total - got.length, word);
      body.innerHTML = html;
    };
    const contract = (body) => {
      const rules = state.seen.rules.map((id) => J.rules[id]);
      body.innerHTML = `<div class="moon-big">${moonIcon(state.day ?? 365, 120)}<p class="moon-days">${state.day != null ? `余 <b>${state.day}</b> 日` : '——'}</p><p class="moon-note">月亮亏完的那天，两个人一起结束。</p></div>
        ${rules.length ? rules.map((r) => `<article class="entry rule"><h4>${esc(r.title)}</h4><p>${esc(r.text)}</p></article>`).join('') : '<p class="entry-empty">她还没有解释规则。</p>'}`;
    };
    this.open('journal', '手账', {
      tab,
      tabs: [
        ['clues', `线索 ${state.seen.clues.length}`, list('clues', '条线索', '还没有记下任何线索。')],
        ['memories', `回忆 ${state.seen.memories.length}`, list('memories', '段回忆', '还没有值得写下来的事。')],
        ['notes', `关于她 ${state.seen.notes.length}`, list('notes', '条观察', '对她还一无所知。')],
        ['contract', '契约', contract],
      ],
    });
  }

  // ---------- 文本历史 ----------
  history(log) {
    this.open('history', '对话历史');
    this.body.innerHTML = log.length
      ? log.map((l) => {
        if (l.who === 'c') return `<p class="log log-c">▸ ${esc(l.text)}</p>`;
        if (l.who === 'n') return `<p class="log log-n">${esc(l.text)}</p>`;
        return `<p class="log log-${l.who}"><b>${esc(l.name || '')}</b>${esc(quote(l.text))}</p>`;
      }).join('')
      : '<p class="entry-empty">还没有可以回看的内容。</p>';
    requestAnimationFrame(() => { this.body.scrollTop = this.body.scrollHeight; });
  }

  // ---------- 存读档 ----------
  saves(mode, { canSave, onSave, onLoad }) {
    const render = () => {
      this.body.innerHTML = '';
      if (!this.store.persistent) this.body.appendChild(el('p', 'entry-locked', '当前环境无法写入本机存储：存档只在本次打开期间有效。'));
      for (const { id, data } of this.store.slots()) {
        const isAuto = id === 'auto';
        if (mode === 'save' && isAuto) continue;
        const card = el('div', `slot${data ? '' : ' empty'}`);
        const label = isAuto ? '自动存档' : `存档 ${id}`;
        card.innerHTML = data
          ? `<button class="slot-main"><b>${label}</b><span class="slot-meta">${esc(data.meta.chapter)}${data.meta.day != null ? ` · 余 ${data.meta.day} 日` : ''} · ${fmtTime(data.meta.time)}</span><span class="slot-text">${esc(data.meta.text || '……')}</span></button>${isAuto ? '' : '<button class="slot-del" aria-label="删除这个存档">删除</button>'}`
          : `<button class="slot-main"><b>${label}</b><span class="slot-meta">空</span></button>`;
        const main = $('.slot-main', card);
        if (mode === 'load' && !data) main.disabled = true;
        if (mode === 'save' && !canSave) main.disabled = true;
        main.addEventListener('click', async () => {
          if (mode === 'save') {
            if (data && !(await this.confirm(`覆盖「${label}」？`, { ok: '覆盖' }))) return;
            onSave(id);
            render();
          } else if (data) {
            onLoad(id, data);
          }
        });
        $('.slot-del', card)?.addEventListener('click', async () => {
          if (await this.confirm(`删除「${label}」？这个操作无法撤销。`, { ok: '删除' })) { this.store.deleteSlot(id); render(); }
        });
        this.body.appendChild(card);
      }
      if (mode === 'save' && !canSave) this.body.prepend(el('p', 'entry-locked', '故事开始之后才能存档。'));
    };
    this.open(mode, mode === 'save' ? '存档' : '读档');
    render();
  }

  // ---------- 设置 ----------
  settingsPanel({ inGame, onTitle }) {
    const s = this.settings;
    const seg = (key, opts) => `<div class="seg" data-key="${key}">${opts.map(([v, label]) => `<button data-v="${v}" class="${String(s[key]) === String(v) ? 'active' : ''}">${label}</button>`).join('')}</div>`;
    this.open('settings', '设置');
    this.body.innerHTML = `
      <div class="set-row"><label>文字速度</label>${seg('speed', [['slow', '慢'], ['normal', '中'], ['fast', '快'], ['instant', '瞬间']])}</div>
      <div class="set-row"><label>字号</label>${seg('font', [['normal', '标准'], ['large', '大']])}</div>
      <div class="set-row"><label for="set-bgm">音乐与环境音</label><input id="set-bgm" type="range" min="0" max="1" step="0.05" value="${s.bgm}"></div>
      <div class="set-row"><label for="set-sfx">音效</label><input id="set-sfx" type="range" min="0" max="1" step="0.05" value="${s.sfx}"></div>
      <div class="set-row"><label>声音</label>${seg('mute', [[false, '开'], [true, '静音']])}</div>
      <div class="set-row"><label>画面动画</label>${seg('motion', [['auto', '跟随系统'], ['on', '开'], ['off', '关']])}</div>
      <div class="set-row"><label>快进范围</label>${seg('skipUnread', [[false, '仅已读'], [true, '全部']])}</div>
      <p class="set-note">操作：轻触 / 空格 / 回车 继续 · ← 回退 · H 历史 · J 手账 · A 自动 · Ctrl 按住快进 · Esc 关闭</p>
      ${inGame ? '<div class="set-row end"><button class="btn ghost" id="set-title">回到标题画面</button></div>' : ''}`;
    const commit = () => { this.store.saveSettings(s); this.onSettings(); };
    this.body.onclick = (e) => {
      const b = e.target.closest('.seg button');
      if (!b) return;
      const key = b.parentElement.dataset.key;
      let v = b.dataset.v;
      if (v === 'true') v = true; else if (v === 'false') v = false;
      s[key] = v;
      for (const x of b.parentElement.children) x.classList.toggle('active', x === b);
      commit();
    };
    $('#set-bgm', this.body).addEventListener('input', (e) => { s.bgm = Number(e.target.value); commit(); });
    $('#set-sfx', this.body).addEventListener('input', (e) => { s.sfx = Number(e.target.value); commit(); });
    $('#set-title', this.body)?.addEventListener('click', async () => {
      if (await this.confirm('回到标题画面？当前进度已自动保存到上一个选择点。', { ok: '回到标题' })) onTitle();
    });
  }

  // ---------- 关于 ----------
  about() {
    this.open('about', '关于本作');
    this.body.innerHTML = `
      <article class="entry"><h4>《東京ブルース》试玩版</h4><p>序章与第一章，约三十分钟。你会在深夜的东京遇见一只左眼有月牙的黑猫，然后与她共用一条只剩一年的命。</p></article>
      <article class="entry"><h4>设定来源</h4><p>世界观、玛格丽特的形象与契约设定来自原作者的构想；本版的具体情节、台词、地点与界面是在此基础上提出的方案，并未替原作者确定最终谜底。详见仓库中的 docs/CREATIVE_DECISIONS.md。</p></article>
      <article class="entry"><h4>美术与声音</h4><p>背景、立绘为代码绘制的 SVG 过渡版，音乐与音效为浏览器现场合成，不含任何第三方素材。地名与店名均为虚构。</p></article>
      <article class="entry"><h4>存档</h4><p>进度保存在这台设备的浏览器里，每到一个选择点自动保存一次。游戏完全离线运行，不会联网。</p></article>`;
  }

  // ---------- 章节结算 ----------
  ending(sum, { onJournal, onTitle, onRestart }) {
    this.open('ending', '第一章 · 完', { lock: true });
    const c = sum.counts;
    const stat = (label, [a, b]) => `<div class="stat"><b>${a}<small>/${b}</small></b><span>${label}</span></div>`;
    const missed = sum.missed.clues + sum.missed.memories + sum.missed.notes;
    this.body.innerHTML = `
      <div class="end-verdict"><div class="end-face">${uniquify(sprite('cat', sum.verdict.face))}</div><div><b>玛格丽特小姐的评语</b><p>${esc(quote(sum.verdict.text))}</p></div></div>
      <div class="end-moon">${moonIcon(sum.day, 54)}<p>余 <b>${sum.day}</b> 日</p></div>
      <p class="end-route">${esc(sum.name)}走过的顺序：${sum.route.map(esc).join(' → ')}</p>
      <div class="stats">${stat('线索', c.clues)}${stat('回忆', c.memories)}${stat('关于她', c.notes)}</div>
      ${missed ? `<p class="end-missed">手账里还有 ${missed} 处空白——换一个顺序、换一种回答，她会说出不一样的话。</p>` : '<p class="end-missed">手账已经写满了。她大概会说：「合格。」</p>'}
      <h3 class="entry-sep">还没有答案的事</h3>
      <ul class="end-q">${sum.questions.map((q) => `<li>${esc(q)}</li>`).join('')}</ul>
      <p class="end-next">第二章「草莓牛奶与黄色的帽子」——敬请期待。</p>
      <div class="end-actions"><button class="btn primary" id="end-journal">翻开手账</button><button class="btn" id="end-restart">从头再来一次</button><button class="btn ghost" id="end-title">回到标题</button></div>`;
    $('#end-journal', this.body).addEventListener('click', onJournal);
    $('#end-restart', this.body).addEventListener('click', onRestart);
    $('#end-title', this.body).addEventListener('click', onTitle);
  }
}
