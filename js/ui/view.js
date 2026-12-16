// 舞台：把引擎的指令变成画面与声音（背景、立绘、打字机、选项、演出特效、HUD）。
import { background } from './art.js';
import { sprite, uniquify } from './sprites.js';
import { findBg, findSprite, imageFiles } from './assets.config.js';
import { Rain } from './weather.js';

const $ = (sel, root = document) => root.querySelector(sel);
const el = (tag, cls, html) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html != null) n.innerHTML = html;
  return n;
};
/** 给说出口的话加引号；句中原有的「」降为『』，避免引号套引号 */
export const quote = (text) => `「${String(text).replaceAll('「', '『').replaceAll('」', '』')}」`;
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const SPEED = { slow: 20, normal: 38, fast: 75, instant: Infinity };
const CN = '零一二三四五六七八九';

/** 手腕上的月亮：按剩余天数画月相 */
export function moonIcon(day, size = 22) {
  const f = Math.max(0, Math.min(1, (day ?? 365) / 365));
  const r = 10;
  const rx = (r * Math.abs(2 * f - 1)).toFixed(2);
  const lit = `M0 ${-r} A${r} ${r} 0 0 1 0 ${r} A${rx} ${r} 0 0 ${f > 0.5 ? 1 : 0} 0 ${-r}Z`;
  return `<svg viewBox="-12 -12 24 24" width="${size}" height="${size}" aria-hidden="true"><circle r="${r}" fill="#1a2552" stroke="#f3e8bf" stroke-opacity=".35" stroke-width=".8"/><path d="${lit}" fill="#f3e8bf"/></svg>`;
}

export class StageView {
  constructor({ audio, settings, story }) {
    this.audio = audio;
    this.settings = settings;
    this.story = story;
    this.engine = null;
    this.app = $('#app');
    this.stage = $('#stage');
    this.bgLayers = [...document.querySelectorAll('#bg .bg-layer')];
    this.bgIndex = 0;
    this.bgKey = '';
    this.spriteEl = $('#sprite');
    this.spriteKey = '';
    this.preloaded = imageFiles().map((src) => Object.assign(new Image(), { src }));
    this.textbox = $('#textbox');
    this.nameEl = $('#name');
    this.textEl = $('#text');
    this.nextEl = $('#next');
    this.choicesEl = $('#choices');
    this.cardEl = $('#card');
    this.pageEl = $('#page');
    this.fxEl = $('#fx');
    this.curtain = $('#curtain');
    this.toastsEl = $('#toasts');
    this.hintEl = $('#hint');
    this.rain = new Rain($('#weather'));
    this.typing = null;
    this.auto = false;
    this.skip = false;
    this.timers = new Set();
    this.pendingDone = null;
    this.lineInfo = null;
    this.hooks = {}; // onAutosave, onEnd, onInput, onToastClick
    this.applySettings();
    globalThis.addEventListener('resize', () => this.fitBackground());
  }

  bind(engine) { this.engine = engine; }

  // ---------- 设置 ----------
  applySettings() {
    const s = this.settings;
    const reduce = s.motion === 'off' || (s.motion === 'auto' && globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    this.reduce = !!reduce;
    this.app.classList.toggle('no-motion', this.reduce);
    this.app.dataset.font = s.font;
    this.audio.setVolume({ bgm: s.bgm, sfx: s.sfx, mute: s.mute });
    this.rain.setMotion(!this.reduce);
  }

  later(fn, ms) {
    const id = setTimeout(() => { this.timers.delete(id); fn(); }, ms);
    this.timers.add(id);
    return id;
  }

  clearTimers() {
    for (const id of this.timers) clearTimeout(id);
    this.timers.clear();
  }

  // ---------- 背景 ----------
  fitBackground() {
    const wide = this.stage.clientWidth / Math.max(1, this.stage.clientHeight) > 1.15;
    for (const svg of document.querySelectorAll('.bg-svg')) svg.setAttribute('viewBox', wide ? '0 250 1200 790' : '0 0 1200 1200');
  }

  setBackground(vis, instant) {
    const { bg, bgOpts = {} } = vis;
    const key = `${bg}|${bgOpts.tone || ''}|${bgOpts.child ? 1 : 0}`;
    this.stage.classList.toggle('bg-blur', !!bgOpts.blur);
    this.rain.toggle(!!bgOpts.rain);
    this.stage.dataset.bg = bg;
    this.stage.dataset.tone = bgOpts.tone || '';
    if (key === this.bgKey) return;
    this.bgKey = key;
    const next = this.bgLayers[1 - this.bgIndex];
    const prev = this.bgLayers[this.bgIndex];
    const file = findBg(bg, bgOpts.tone);
    next.innerHTML = file ? `<img class="bg-img" src="${esc(file)}" alt="">` : uniquify(background(bg, bgOpts));
    next.classList.toggle('instant', !!instant || this.reduce);
    prev.classList.toggle('instant', !!instant || this.reduce);
    next.classList.add('on');
    prev.classList.remove('on');
    this.bgIndex = 1 - this.bgIndex;
    this.fitBackground();
    const stale = prev;
    this.later(() => { if (!stale.classList.contains('on')) stale.innerHTML = ''; }, instant ? 0 : 1600);
  }

  // ---------- 立绘 ----------
  setSprite(vis, instant) {
    const sp = vis.sprite;
    const box = this.spriteEl;
    this.stage.dataset.sprite = sp ? sp.form : '';
    if (!sp) {
      this.spriteKey = '';
      box.classList.remove('on');
      this.later(() => { if (!this.spriteKey) box.innerHTML = ''; }, instant ? 0 : 500);
      return;
    }
    const key = `${sp.form}|${sp.pose}|${sp.face}`;
    const shape = `${sp.form}|${sp.pose}`;
    const sameShape = this.spriteKey.startsWith(shape);
    if (key !== this.spriteKey) {
      const file = findSprite(sp.form, sp.pose, sp.face);
      box.innerHTML = file ? `<img class="spr-img" src="${esc(file)}" alt="">` : uniquify(sprite(sp.form, sp.face, sp.pose));
      if (sameShape && !instant && !this.reduce) {
        box.classList.remove('blink');
        void box.offsetWidth;
        box.classList.add('blink');
      }
    }
    this.spriteKey = key;
    box.dataset.form = sp.form;
    box.dataset.pose = sp.pose;
    box.classList.toggle('far', !!sp.far);
    box.classList.toggle('dim', !!sp.dim);
    box.classList.toggle('instant', !!instant);
    box.classList.add('on');
  }

  // ---------- HUD ----------
  setHud(state) {
    const moon = $('#moon');
    const goal = $('#goal');
    const showHud = !!state.ui.hud && state.day != null;
    moon.hidden = !showHud;
    if (showHud) {
      $('.moon-icon', moon).innerHTML = moonIcon(state.day);
      $('.moon-text', moon).textContent = `余 ${state.day} 日`;
    }
    goal.hidden = !state.goal;
    $('.goal-chapter', goal).textContent = state.chapter.title || '';
    $('.goal-text', goal).textContent = state.goal;
    $('#btn-journal').hidden = !state.ui.journal;
    this.app.classList.toggle('has-history', !!state.ui.history);
  }

  pulse(sel) {
    const n = $(sel);
    if (!n) return;
    n.classList.remove('pulse');
    void n.offsetWidth;
    n.classList.add('pulse');
  }

  // ---------- 引擎回调：状态变化 ----------
  visual(kind, vis, step) {
    const s = this.engine.state;
    if (kind === 'bg') {
      this.setBackground(vis, false);
      this.setCurtain(false);
    } else if (kind === 'sprite' || kind === 'face') this.setSprite(vis, false);
    else if (kind === 'bgm') this.audio.bgm(vis.bgm);
    else if (kind === 'amb') this.audio.ambience(vis.amb);
    else if (kind === 'goal') { this.setHud(s); this.pulse('#goal'); }
    else if (kind === 'day') { this.setHud(s); this.pulse('#moon'); }
    else if (kind === 'chapter') this.setHud(s);
    else if (kind === 'ui') {
      this.setHud(s);
      const map = { hud: '#moon', journal: '#btn-journal', history: '.quick [data-act="history"]', goal: '#goal' };
      this.pulse(map[step.key]);
    }
  }

  restore(state) {
    this.clearTimers();
    this.stopTyping();
    this.pendingDone = null;
    this.hideChoices();
    this.cardEl.hidden = true;
    this.pageEl.hidden = true;
    this.fxEl.className = 'fx';
    this.stage.classList.remove('shake', 'beat');
    this.hintEl.hidden = true;
    this.toastsEl.innerHTML = '';
    this.setBackground(state.vis, true);
    this.setSprite(state.vis, true);
    this.setCurtain(!!state.vis.curtain, true);
    this.audio.bgm(state.vis.bgm);
    this.audio.ambience(state.vis.amb);
    this.setHud(state);
    this.textbox.hidden = true;
  }

  setCurtain(on, instant) {
    this.curtain.classList.toggle('instant', !!instant || this.reduce);
    this.curtain.classList.toggle('on', on);
  }

  sfx(id) {
    if (this.skip) return;
    this.audio.sfx(id);
  }

  toast(info) {
    const labels = { clues: '线索', memories: '回忆', notes: '关于她', rules: '契约守则', ui: '提示' };
    const n = el('button', `toast toast-${info.kind}`, `<b>${labels[info.kind] || ''}</b><span>${esc(info.title)}</span>`);
    n.addEventListener('click', (e) => { e.stopPropagation(); this.hooks.onToastClick?.(info); n.remove(); });
    this.toastsEl.appendChild(n);
    while (this.toastsEl.children.length > 3) this.toastsEl.firstChild.remove();
    if (info.kind !== 'ui') { this.sfx('unlock'); this.pulse('#btn-journal'); }
    setTimeout(() => { n.classList.add('out'); setTimeout(() => n.remove(), 500); }, info.kind === 'ui' ? 5200 : 3600);
  }

  // ---------- 一句话 ----------
  say(line, info) {
    this.lineInfo = info;
    this.hideChoices();
    this.textbox.hidden = false;
    this.textbox.dataset.who = line.who;
    this.nameEl.textContent = line.name || '';
    this.nameEl.hidden = !line.name;
    const quoted = line.who === 'n' ? line.text : quote(line.text);
    this.type(quoted, info.restoring);
    if (!info.restoring) this.hooks.onLine?.();
    if (this.skip && !info.read && !this.settings.skipUnread) this.setSkip(false);
    if (this.skip) this.later(() => this.next(), 45);
  }

  type(text, instant) {
    this.stopTyping();
    this.textEl.innerHTML = '';
    this.nextEl.classList.remove('on');
    const frag = document.createDocumentFragment();
    const spans = [];
    for (const ch of text) {
      if (ch === '\n') { frag.appendChild(document.createElement('br')); continue; }
      const sp = document.createElement('span');
      sp.textContent = ch;
      sp.className = 'ch';
      frag.appendChild(sp);
      spans.push(sp);
    }
    this.textEl.appendChild(frag);
    const cps = SPEED[this.settings.speed] ?? SPEED.normal;
    if (instant || this.skip || cps === Infinity) {
      spans.forEach((s) => s.classList.add('on'));
      this.finishLine();
      return;
    }
    const base = 1000 / cps;
    const times = [];
    let t = 0;
    for (const sp of spans) {
      times.push(t);
      const ch = sp.textContent;
      t += base;
      if ('。！？!?'.includes(ch)) t += base * 7;
      else if ('，、；：'.includes(ch)) t += base * 3;
      else if (ch === '…' || ch === '—') t += base * 2.4;
    }
    const start = performance.now();
    let shown = 0;
    const tick = (now) => {
      if (!this.typing) return;
      const elapsed = now - start;
      while (shown < spans.length && times[shown] <= elapsed) spans[shown++].classList.add('on');
      if (shown >= spans.length) { this.typing = null; this.finishLine(); return; }
      this.typing.raf = requestAnimationFrame(tick);
    };
    this.typing = { spans, raf: requestAnimationFrame(tick) };
  }

  stopTyping() {
    if (this.typing) cancelAnimationFrame(this.typing.raf);
    this.typing = null;
  }

  completeTyping() {
    if (!this.typing) return;
    const { spans } = this.typing;
    this.stopTyping();
    spans.forEach((s) => s.classList.add('on'));
    this.finishLine();
  }

  finishLine() {
    this.nextEl.classList.add('on');
    if (this.auto && !this.skip) {
      const len = this.textEl.textContent.length;
      this.clearAutoTimer();
      this.autoTimer = this.later(() => { if (this.auto) this.next(); }, 900 + len * (this.settings.speed === 'slow' ? 95 : 70));
    }
  }

  clearAutoTimer() {
    if (this.autoTimer) { clearTimeout(this.autoTimer); this.timers.delete(this.autoTimer); this.autoTimer = null; }
  }

  /** 玩家「继续」：打字中则补全，否则推进 */
  next() {
    if (this.pendingDone) { const d = this.pendingDone; this.pendingDone = null; d(); return; }
    if (!this.engine || this.engine.waiting !== 'say') return;
    if (this.typing) { this.completeTyping(); return; }
    this.clearAutoTimer();
    this.engine.advance();
  }

  setAuto(on) {
    this.auto = on;
    if (on) this.setSkip(false);
    $('.quick [data-act="auto"]').classList.toggle('active', on);
    if (on && this.engine?.waiting === 'say' && !this.typing) this.finishLine();
    if (!on) this.clearAutoTimer();
  }

  setSkip(on) {
    this.skip = on;
    if (on) this.setAuto(false);
    $('.quick [data-act="skip"]').classList.toggle('active', on);
    this.app.classList.toggle('skipping', on);
    if (on && this.engine?.waiting === 'say') {
      if (!this.lineInfo?.read && !this.settings.skipUnread) {
        this.skip = false;
        $('.quick [data-act="skip"]').classList.remove('active');
        this.app.classList.remove('skipping');
        this.flashHint('快进只跳过读过的句子——这一句你还没读过。');
        return;
      }
      this.completeTyping();
      this.later(() => this.next(), 45);
    }
  }

  flashHint(text) {
    const n = el('div', 'toast toast-ui', `<span>${esc(text)}</span>`);
    this.toastsEl.appendChild(n);
    setTimeout(() => { n.classList.add('out'); setTimeout(() => n.remove(), 500); }, 2600);
  }

  // ---------- 选项 ----------
  hideChoices() {
    this.choicesEl.hidden = true;
    this.choicesEl.innerHTML = '';
    this.choicesEl.className = 'choices';
    this.stage.classList.remove('choosing');
  }

  choice(data) {
    this.setSkip(false);
    this.clearAutoTimer();
    this.stopTyping();
    this.hooks.onAutosave?.();
    const box = this.choicesEl;
    box.innerHTML = '';
    box.className = `choices style-${data.style}`;
    const pick = (o) => {
      if (o.done) return;
      this.audio.sfx('tap');
      this.hideChoices();
      this.engine.choose(o.index);
    };
    if (data.style === 'map') {
      this.textbox.hidden = true;
      box.appendChild(this.mapPanel(data, pick));
    } else {
      if (data.style === 'explore') this.textbox.hidden = true;
      const list = el('div', 'choice-list');
      if (data.prompt) list.appendChild(el('p', 'choice-prompt', esc(data.prompt)));
      for (const o of data.options) {
        const b = el('button', `choice${o.done ? ' done' : ''}${o.exit ? ' exit' : ''}`, `<span>${esc(o.text)}</span>${o.done ? '<i>已查看</i>' : ''}`);
        b.disabled = o.done;
        b.addEventListener('click', (e) => { e.stopPropagation(); pick(o); });
        list.appendChild(b);
      }
      box.appendChild(list);
    }
    box.hidden = false;
    this.stage.classList.add('choosing');
    const first = box.querySelector('button:not(:disabled)');
    if (first && matchMedia('(hover: hover)').matches) first.focus({ preventScroll: true });
  }

  mapPanel(data, pick) {
    const wrap = el('div', 'map');
    const n = this.engine.state.visits.length;
    const nights = ['第一夜', '第二夜', '第三夜'][n] || '';
    wrap.appendChild(el('div', 'map-head', `<p class="map-kicker">${nights} · 青濑</p><h3>${esc(data.prompt || '今晚去哪里')}</h3>`));
    const pos = { crossing: [118, 64], store: [212, 124], river: [86, 168], talk: [176, 150] };
    const places = data.options.filter((o) => o.place && o.place !== 'talk');
    const pins = places.map((o) => {
      const [x, y] = pos[o.place];
      return `<g class="pin${o.done ? ' done' : ''}" data-i="${o.index}" transform="translate(${x} ${y})"><circle class="pin-glow" r="16"/><circle class="pin-dot" r="5.5"/><text y="-13" text-anchor="middle">${esc(o.text)}</text></g>`;
    }).join('');
    const svg = el('div', 'map-art', `<svg viewBox="0 0 320 220" role="img" aria-label="青濑街区示意图">
      <rect width="320" height="220" rx="10" fill="#0a1030"/>
      <g stroke="#1b2756" stroke-width="1">${Array.from({ length: 9 }, (_, i) => `<path d="M${i * 40} 0 V220"/>`).join('')}${Array.from({ length: 6 }, (_, i) => `<path d="M0 ${i * 40 + 10} H320"/>`).join('')}</g>
      <path d="M-10 206 C 60 150, 120 200, 200 176 S 300 150, 330 170 V230 H-10Z" fill="#15306c" opacity=".9"/>
      <path d="M-10 206 C 60 150, 120 200, 200 176 S 300 150, 330 170" stroke="#5f8cff" stroke-opacity=".5" fill="none"/>
      <path d="M150 -5 C 170 60, 240 90, 330 96" stroke="#8fa6dc" stroke-width="3" stroke-dasharray="7 4" fill="none" opacity=".7"/>
      <rect x="262" y="88" width="26" height="12" rx="2" fill="#8fa6dc" opacity=".85"/><text x="275" y="82" class="map-label" text-anchor="middle">青濑站</text>
      <path d="M30 64 H220 M118 20 V150" stroke="#2a3a78" stroke-width="5"/>
      <g transform="translate(160 158)"><path d="M-7 3 V-4 L0 -10 L7 -4 V3Z" fill="#ffd89a"/><text y="15" class="map-label" text-anchor="middle">公寓</text></g>
      ${pins}</svg>`);
    wrap.appendChild(svg);
    const list = el('div', 'map-list');
    for (const o of data.options) {
      const talk = o.place === 'talk';
      const b = el('button', `place${o.done ? ' done' : ''}${talk ? ' talk' : ''}`, `<b>${esc(o.text)}</b><span>${esc(o.sub || '')}</span>${o.done ? '<i>已调查</i>' : ''}`);
      b.disabled = o.done;
      b.dataset.place = o.place;
      b.addEventListener('click', (e) => { e.stopPropagation(); pick(o); });
      list.appendChild(b);
    }
    wrap.appendChild(list);
    svg.addEventListener('click', (e) => {
      const pin = e.target.closest('.pin');
      if (!pin) return;
      e.stopPropagation();
      const o = data.options.find((x) => x.index === Number(pin.dataset.i));
      if (o) pick(o);
    });
    return wrap;
  }

  input(data) {
    this.setSkip(false);
    this.hooks.onInput?.(data, (value) => this.engine.submit(value));
  }

  // ---------- 带时长的演出 ----------
  timed(step, done) {
    const fast = this.skip;
    const finish = (ms) => { if (ms <= 0) done(); else this.later(done, fast ? Math.min(ms, 60) : ms); };
    if (step.t === 'wait') return finish(step.ms);
    if (step.t === 'card') return this.showCard(step, done);
    const fx = this.fxEl;
    const play = (cls, ms) => {
      fx.className = 'fx';
      void fx.offsetWidth;
      fx.className = `fx ${cls}`;
      this.later(() => { if (fx.classList.contains(cls)) fx.className = 'fx'; }, ms);
    };
    switch (step.id) {
      case 'flash': play('flash', 900); return finish(this.reduce ? 60 : 380);
      case 'softflash': play('softflash', 1300); return finish(this.reduce ? 60 : 500);
      case 'headlight': play('headlight', 1500); return finish(this.reduce ? 60 : 500);
      case 'transform': play('transform', 1400); return finish(this.reduce ? 60 : 520);
      case 'shake':
        if (!this.reduce) { this.stage.classList.remove('shake'); void this.stage.offsetWidth; this.stage.classList.add('shake'); this.later(() => this.stage.classList.remove('shake'), 600); }
        return finish(240);
      case 'heartbeat':
        this.stage.classList.remove('beat'); void this.stage.offsetWidth; this.stage.classList.add('beat');
        this.later(() => this.stage.classList.remove('beat'), 2600);
        return finish(0);
      case 'fadeout':
        this.textbox.hidden = true;
        if (this.curtain.classList.contains('on')) return finish(0);
        this.setCurtain(true);
        return finish(this.reduce ? 60 : 720);
      case 'fadein':
        if (!this.curtain.classList.contains('on')) return finish(0);
        this.setCurtain(false);
        return finish(this.reduce ? 60 : 620);
      case 'handwriting': return this.showPage(step, done);
      default: return finish(0);
    }
  }

  showCard(step, done) {
    const c = this.cardEl;
    this.textbox.hidden = true;
    c.innerHTML = `<p class="card-kicker">${esc(step.kicker)}</p><h2>${esc(step.title)}</h2>${step.sub ? `<p class="card-sub">${esc(step.sub)}</p>` : ''}<span class="card-moon"></span>`;
    c.hidden = false;
    c.classList.remove('out');
    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      this.pendingDone = null;
      c.classList.add('out');
      this.later(() => { c.hidden = true; done(); }, this.reduce ? 50 : 600);
    };
    this.pendingDone = close;
    this.later(close, this.skip ? 500 : 2900);
  }

  /** 结尾那一页：停在画面上，等玩家自己翻过去 */
  showPage(step, done) {
    const p = this.pageEl;
    this.textbox.hidden = true;
    p.innerHTML = `<div class="hand-paper"><p class="hand-date">${esc(step.date)}</p><p class="hand-line">${[...step.text].map((ch, i) => `<span style="animation-delay:${(0.5 + i * 0.13).toFixed(2)}s">${esc(ch)}</span>`).join('')}</p><p class="hand-hint">轻触继续</p></div>`;
    p.hidden = false;
    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      this.pendingDone = null;
      p.hidden = true;
      done();
    };
    // 字写完之前不接受点击，避免手快错过
    this.later(() => { this.pendingDone = close; p.classList.add('ready'); }, this.reduce || this.skip ? 300 : 500 + step.text.length * 130 + 600);
    p.classList.remove('ready');
  }

  end(summary) {
    this.setSkip(false);
    this.setAuto(false);
    this.textbox.hidden = true;
    this.hideChoices();
    this.hooks.onEnd?.(summary);
  }

  // ---------- 她的提醒 ----------
  showHint() {
    if (!this.engine?.state) return;
    const h = this.story.hint(this.engine.state);
    const n = this.hintEl;
    n.innerHTML = `<div class="hint-face">${uniquify(sprite('cat', h.face))}</div><div class="hint-body"><b>玛格丽特</b><p>${esc(quote(h.text))}</p></div>`;
    n.hidden = false;
    n.classList.remove('in');
    void n.offsetWidth;
    n.classList.add('in');
    clearTimeout(this.hintTimer);
    this.hintTimer = setTimeout(() => { n.hidden = true; }, 6500);
  }

  hideHint() {
    clearTimeout(this.hintTimer);
    this.hintEl.hidden = true;
  }
}

export { $, el, CN };
