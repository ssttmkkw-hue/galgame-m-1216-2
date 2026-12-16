// 把剧本导出成一份方便通读和批注的文稿：docs/SCRIPT.md
// 用法：npm run script
// 这份文稿只用来「读」。要改台词，请改 js/story/ 下对应的文件（每一场的标题里写了是哪个文件）。
import { writeFileSync } from 'node:fs';
import story from '../js/story/index.js';
import * as prologue from '../js/story/prologue.js';
import * as home from '../js/story/chapter1_home.js';
import * as places from '../js/story/chapter1_places.js';
import * as finale from '../js/story/chapter1_finale.js';

const FILES = { 'prologue.js': prologue, 'chapter1_home.js': home, 'chapter1_places.js': places, 'chapter1_finale.js': finale };
const ORDER = ['p1_rain', 'p2_contract', 'p3_wake', 'c1_intro', 'c1_hub', 'c1_crossing', 'c1_store', 'c1_river',
  'c1_after', 'c1_i1_dream', 'c1_i2_blanket', 'c1_f1_train', 'c1_f2_echo', 'c1_f3_note'];
const FACE = { neutral: '平静', flat: '无语', wide: '吃惊', away: '别开视线', soft: '温柔', closed: '闭眼', smug: '得意', fluster: '慌乱', sad: '低落', sleepy: '困' };
const BG = { black: '黑场', title: '标题', void: '契约的黑暗', crossing: '青濑三丁目路口', room: '公寓', store: '夜町便利店', river: '青濑川步道', train: '电车车厢' };
const TONE = { night: '夜', dusk: '傍晚', morning: '早晨', lamp: '夜 · 台灯', dark: '深夜 · 关灯' };
const KIND = { clues: '线索', memories: '回忆', notes: '关于她', rules: '规则' };

const fileOf = (name) => Object.entries(FILES).find(([, m]) => name in m)?.[0] ?? '?';
let lines = 0; let chars = 0;

// 少数台词会随之前的选择变化（写成函数）。导出时按默认选择展开，并标注出来。
const SAMPLE = { name: '{name}', flags: {}, bond: 0, visits: [], seen: { clues: [], memories: [], notes: [], rules: [] } };

function say(raw) {
  const dynamic = typeof raw.text === 'function';
  const st = dynamic ? { ...raw, text: `${raw.text(SAMPLE)}〔这一句随之前的选择变化〕` } : raw;
  lines += 1; chars += st.text.length;
  if (st.who === 'n') return st.text;
  if (st.who === 'p') return `**我**：「${st.text}」`;
  if (st.who === 'o') return `**${st.name}**：「${st.text}」`;
  return `**${st.as || '玛格丽特'}**（${FACE[st.face] || st.face}）：「${st.text}」`;
}

function render(steps, depth = 0) {
  const pad = '> '.repeat(depth);
  const out = [];
  const push = (text) => out.push(`${pad}${text}`, pad.trimEnd());
  for (const st of steps) {
    if (st.t === 'say') push(say(st));
    else if (st.t === 'card') push(`*【字卡】${st.kicker}　${st.title}${st.sub ? `　${st.sub}` : ''}*`);
    else if (st.t === 'bg' && st.id !== 'black') push(`*【场景】${BG[st.id] || st.id}${st.tone ? `（${TONE[st.tone] || st.tone}）` : ''}*`);
    else if (st.t === 'show' && st.form === 'witch') push('*【她以魔女的样子出现】*');
    else if (st.t === 'day') push(`*【契约余 ${st.n} 日】*`);
    else if (st.t === 'goal') push(`*【目标】${st.text}*`);
    else if (st.t === 'input') push(`*【输入】${st.prompt}（默认：${st.def}）*`);
    else if (st.t === 'fx' && st.id === 'handwriting') push(`*【手写的一页】${st.date}　${st.text}*`);
    else if (st.t === 'unlock') {
      const e = story.journal[st.kind]?.[st.id];
      push(`*【手账 · ${KIND[st.kind]}】${e ? e.title : st.id}*`);
    } else if (st.t === 'if') {
      push('*◇ 视之前的经过而定，以下内容可能出现：*');
      out.push(...render(st.then, depth + 1));
      if (st.else?.length) { push('*◇ 否则：*'); out.push(...render(st.else, depth + 1)); }
    } else if (st.t === 'choice') {
      push(`*▼ 选择${st.prompt ? `：${st.prompt}` : ''}${st.loop ? '（可以逐个选，直到离开）' : ''}*`);
      st.options.forEach((o, i) => {
        push(`**选项 ${i + 1}：${o.text}**${o.sub ? `　${o.sub}` : ''}`);
        if (o.steps?.length) out.push(...render(o.steps, depth + 1));
      });
      push('*▲ 选择结束*');
    } else if (st.t === 'jump') push(`*→ 接 ${st.scene}*`);
    else if (st.t === 'end') push('*—— 本章完 ——*');
  }
  return out;
}

const doc = [
  '# 剧本文稿（通读 / 批注用）',
  '',
  '> 这份文稿由 `npm run script` 从剧本自动导出，**请不要直接改这个文件**。',
  '> 要改台词：打开每一场标题里写的那个文件（都在 `js/story/` 下），搜索要改的那句话，只改引号里的字即可。',
  '> 改完运行 `npm test` 确认没有改坏，再运行 `npm run script` 更新这份文稿。',
  '>',
  '> 记号：`{name}` 是玩家输入的名字。引用块（左边有竖线）里的内容属于某个选项或某个条件分支。',
  '> 括号里的表情是给立绘用的，不会显示在游戏里。',
  '',
];
for (const name of ORDER) {
  if (!story.scenes[name]) throw new Error(`场景不存在：${name}`);
  doc.push(`## ${name}`, '', `文件：\`js/story/${fileOf(name)}\``, '', ...render(story.scenes[name]), '');
}
const missing = Object.keys(story.scenes).filter((n) => !ORDER.includes(n));
if (missing.length) throw new Error(`有场景没有列进导出顺序：${missing.join(', ')}`);

doc.push('## 手账', '', '文件：`js/story/journal.js`', '');
for (const [kind, title] of Object.entries(KIND)) {
  doc.push(`### ${title}`, '');
  for (const e of Object.values(story.journal[kind])) {
    doc.push(`- **${e.title}**：${e.text}${e.m ? `\n  - 玛格丽特的批注：「${e.m}」` : ''}`);
  }
  doc.push('');
}
doc.push('### 连起来看', '');
for (const l of story.journal.links) doc.push(`- ${l.text}`);
doc.push('');

const text = doc.join('\n').replace(/\n(> )*\n(> )*\n/g, '\n\n');
writeFileSync(new URL('../docs/SCRIPT.md', import.meta.url), text);
console.log(`已导出 docs/SCRIPT.md：${ORDER.length} 场，${lines} 句，约 ${chars} 字`);
