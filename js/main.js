// 入口：把引擎、舞台、面板、存档和输入接在一起。
import story from './story/index.js';
import { Engine } from './core/engine.js';
import { SaveStore } from './core/save.js';
import { AudioDirector } from './ui/audio.js';
import { StageView, $ } from './ui/view.js';
import { Panels } from './ui/panels.js';

const DEFAULTS = { speed: 'normal', font: 'normal', bgm: 0.7, sfx: 0.8, mute: false, motion: 'auto', skipUnread: false };

const app = $('#app');
const store = new SaveStore();
const settings = store.settings(DEFAULTS);
const audio = new AudioDirector();
const view = new StageView({ audio, settings, story });
const readSet = store.readSet();
let readDirty = false;
const engine = new Engine(story, view, { readSet, onRead: () => { readDirty = true; } });
view.bind(engine);
const panels = new Panels({ story, store, settings, onSettings: () => view.applySettings() });

const inGame = () => app.dataset.screen === 'game';

// ---------- 存档 ----------
function autosave() {
  if (!inGame()) return;
  const data = engine.serialize();
  if (data) store.saveSlot('auto', data);
  if (readDirty) { store.saveReadSet(readSet); readDirty = false; }
}

function refreshTitle() {
  $('#t-continue').hidden = !store.latest();
}

// ---------- 画面切换 ----------
function showTitle() {
  autosave();
  engine.halt();
  view.clearTimers();
  view.stopTyping();
  view.setAuto(false);
  view.setSkip(false);
  panels.forceClose();
  panels.closeDialog();
  app.dataset.screen = 'title';
  view.hideChoices();
  view.textbox.hidden = true;
  view.cardEl.hidden = true;
  view.pageEl.hidden = true;
  view.hideHint();
  view.setCurtain(false, true);
  view.setSprite({ sprite: null }, true);
  view.setBackground({ bg: 'title', bgOpts: { rain: true } }, true);
  for (const id of ['#moon', '#goal', '#btn-journal']) $(id).hidden = true;
  audio.bgm('blues');
  audio.ambience('rain');
  refreshTitle();
}

function enterGame() {
  audio.unlock();
  panels.forceClose();
  app.dataset.screen = 'game';
}

function startNew() {
  enterGame();
  engine.start();
}

function loadData(data) {
  try {
    enterGame();
    engine.load(data);
    return true;
  } catch (err) {
    showTitle();
    panels.confirm(`这个存档读不出来：${err.message}`, { ok: '知道了', cancel: '关闭' });
    return false;
  }
}

// ---------- 面板入口 ----------
const openJournal = (tab) => { if (engine.state?.ui.journal) panels.journal(engine.state, tab); };
const openHistory = () => panels.history(engine.log);
const openSave = () => panels.saves('save', {
  canSave: inGame() && engine.canSave(),
  onSave: (id) => { const data = engine.serialize(); if (data) store.saveSlot(id, data); },
});
const openLoad = () => panels.saves('load', { onLoad: (id, data) => loadData(data) });
const openSettings = () => panels.settingsPanel({ inGame: inGame(), onTitle: showTitle });

function showEnding(sum) {
  panels.ending(sum, {
    onJournal: () => {
      panels.journal(engine.state, 'clues');
      panels.onClose = () => showEnding(sum);
    },
    onTitle: showTitle,
    onRestart: async () => {
      if (await panels.confirm('从序章重新开始？手账会清空，存档不受影响。', { ok: '重新开始' })) startNew();
    },
  });
}

// ---------- 舞台回调 ----------
let lineCount = 0;
view.hooks.onAutosave = autosave;
view.hooks.onLine = () => { if (++lineCount % 10 === 0) autosave(); };
view.hooks.onInput = (data, submit) => panels.askName(data, submit);
view.hooks.onEnd = (sum) => { autosave(); showEnding(sum); };
view.hooks.onToastClick = (info) => { if (info.kind !== 'ui') openJournal(info.kind === 'rules' ? 'contract' : info.kind); };

// ---------- 输入 ----------
function rollback() {
  view.setAuto(false);
  view.setSkip(false);
  if (engine.waiting === 'end') return;
  if (engine.canRollback()) engine.rollback();
}

$('#stage').addEventListener('click', (e) => {
  if (!inGame() || panels.isOpen) return;
  if (e.target.closest('button, .choices, .hud, .quick, .hint')) return;
  view.hideHint();
  if (view.skip) { view.setSkip(false); return; }
  view.next();
});

$('.quick').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  e.stopPropagation();
  const act = b.dataset.act;
  if (act === 'back') rollback();
  else if (act === 'history') openHistory();
  else if (act === 'auto') view.setAuto(!view.auto);
  else if (act === 'skip') view.setSkip(!view.skip);
  else if (act === 'save') openSave();
  else if (act === 'load') openLoad();
  else if (act === 'settings') openSettings();
});

$('#goal').addEventListener('click', (e) => { e.stopPropagation(); view.showHint(); });
$('#hint').addEventListener('click', (e) => { e.stopPropagation(); view.hideHint(); });
$('#moon').addEventListener('click', (e) => { e.stopPropagation(); openJournal('contract'); });
$('#btn-journal').addEventListener('click', (e) => { e.stopPropagation(); openJournal('clues'); });
$('#btn-menu').addEventListener('click', (e) => { e.stopPropagation(); openSettings(); });

$('#t-start').addEventListener('click', async () => {
  audio.unlock();
  if (store.latest() && !(await panels.confirm('开始新的故事？已有的存档会保留，自动存档将被新进度覆盖。', { ok: '开始' }))) return;
  startNew();
});
$('#t-continue').addEventListener('click', () => { const l = store.latest(); if (l) loadData(l.data); });
$('#t-load').addEventListener('click', () => { audio.unlock(); openLoad(); });
$('#t-settings').addEventListener('click', () => { audio.unlock(); openSettings(); });
$('#t-about').addEventListener('click', () => { audio.unlock(); panels.about(); });
$('#title').addEventListener('pointerdown', () => audio.unlock(), { once: true });

document.addEventListener('keydown', (e) => {
  const typing = e.target.closest?.('input, textarea, select');
  if (e.key === 'Escape') {
    if (!$('#dialog').hidden) return;
    if (panels.current) panels.close();
    else if (inGame()) openSettings();
    return;
  }
  if (typing || panels.isOpen || !inGame()) return;
  if (e.key === 'Control') { if (!view.skip) view.setSkip(true); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const onButton = e.target.closest?.('button');
  if ((e.key === ' ' || e.key === 'Enter') && !onButton) { e.preventDefault(); view.hideHint(); view.next(); }
  else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); rollback(); }
  else if (e.key === 'ArrowRight' && !onButton) view.next();
  else if (e.key === 'h' || e.key === 'H') openHistory();
  else if (e.key === 'j' || e.key === 'J') openJournal('clues');
  else if (e.key === 'a' || e.key === 'A') view.setAuto(!view.auto);
});
document.addEventListener('keyup', (e) => { if (e.key === 'Control' && view.skip) view.setSkip(false); });

$('#stage').addEventListener('wheel', (e) => {
  if (inGame() && !panels.isOpen && e.deltaY < -40 && engine.log.length) openHistory();
}, { passive: true });

document.addEventListener('visibilitychange', () => {
  if (document.hidden) { autosave(); audio.suspend(true); } else audio.suspend(false);
});
globalThis.addEventListener('pagehide', autosave);

// 供自动化测试与调试使用（不影响游玩）
globalThis.__tb = { engine, view, panels, store, audio, story };

showTitle();
