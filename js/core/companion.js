// 可选的「自由对话」接口 —— 本版没有启用，游戏完全离线。
//
// 设计目的：以后若想让玩家在据点和玛格丽特自由聊天，可以在不改剧本的前提下接入一个
// 由你自己部署的后端代理（密钥只放在服务器上，绝不进入这个前端仓库）。
//
// 三条底线已经写进数据结构：
//   1. 主线事实只来自剧本。上下文里只给出「玩家已经看到的事」，模型无从剧透，也无从改写。
//   2. 模型的回答只是闲聊文本，不能修改引擎状态（线索、回忆、选择一律不受影响）。
//   3. 接口不可用、超时或返回异常时，自动回落到剧本里写好的提醒台词。

export const PERSONA = {
  name: '玛格丽特',
  address: '玛格丽特小姐',
  voice: [
    '说话精确、简短，喜欢用「订正」「结论」「合理」这类词，常把事情编号。',
    '嘴硬，但记得对方的习惯；被说中时会转移话题到物理学（尤其是重力）。',
    '能冷静分析人类的恋爱，却不擅长回应自己的情绪。不撒娇，不用口癖卖萌。',
    '黑猫形态时情绪写在尾巴上；魔女形态时改成压帽檐。',
    '不知道自己的来历，对此表面平静，实际不安。',
  ],
  never: [
    '不得断言或暗示事故的真相、她自己的身世，以及任何没有出现在「已经查到的线索」里的事——这些尚未揭晓。',
    '不得凭空添加新的线索、人物、地点或魔法规则。',
    '不得替玩家做出剧情选择，不得声称某件事「已经发生」而剧本中没有。',
    '不得直白表白；亲近感只通过记得的小事来表现。',
  ],
};

/** 只收集玩家已经解锁的内容，作为对话上下文 */
export function buildCompanionContext(state, story) {
  const J = story.journal;
  const pick = (kind) => state.seen[kind].map((id) => J[kind][id]).filter(Boolean);
  const callName = state.seen.memories.includes('name') ? state.name : '人类';
  return {
    persona: PERSONA,
    player: { name: state.name, calledBy: callName },
    progress: { chapter: state.chapter.title || '序章', daysLeft: state.day, visited: [...state.visits] },
    known: {
      rules: pick('rules').map((r) => `${r.title}：${r.text}`),
      clues: pick('clues').map((c) => `${c.title}：${c.text}`),
      memories: pick('memories').map((m) => `${m.title}：${m.text}`),
      habits: pick('notes').map((n) => `${n.title}：${n.text}`),
      inferences: J.links.filter((l) => l.need.every((k) => state.seen.clues.includes(k))).map((l) => l.text),
    },
    preferences: {
      drink: state.flags.drink || null,
      suitcase: state.flags.suitcase || null,
    },
    goal: state.goal || '',
  };
}

/** 把上下文整理成给模型的系统提示（由后端代理使用；前端不直接调用任何模型） */
export function renderSystemPrompt(ctx) {
  const list = (title, items) => (items.length ? `${title}\n${items.map((x) => `- ${x}`).join('\n')}` : '');
  return [
    `你扮演视觉小说《東京ブルース》中的${ctx.persona.name}，与契约者${ctx.player.name}闲聊。你称呼对方为「${ctx.player.calledBy}」。`,
    list('说话方式：', ctx.persona.voice),
    list('绝对不要做的事：', ctx.persona.never),
    `当前进度：${ctx.progress.chapter}，契约余 ${ctx.progress.daysLeft ?? '？'} 日。`,
    list('你们已经知道的规则：', ctx.known.rules),
    list('已经查到的线索（只能引用这些，不能补充）：', ctx.known.clues),
    list('共同的回忆：', ctx.known.memories),
    list('对方观察到的你的习惯：', ctx.known.habits),
    '回答用简体中文，一到三句，不加引号，不使用表情符号。遇到你不知道的事，就说不知道。',
  ].filter(Boolean).join('\n\n');
}

/** 默认实现：完全离线，直接使用剧本里的提醒台词 */
export class ScriptedCompanion {
  constructor(story) { this.story = story; }
  async reply(state) {
    const h = this.story.hint(state);
    return { text: h.text, face: h.face, source: 'script' };
  }
}

/**
 * 远端实现：把上下文和玩家的话 POST 给你自己的代理。
 * 期望代理返回 { text: string }。任何异常都回落到 ScriptedCompanion。
 */
export class RemoteCompanion {
  constructor(story, { endpoint, timeout = 8000, fetchImpl = globalThis.fetch } = {}) {
    this.story = story;
    this.endpoint = endpoint;
    this.timeout = timeout;
    this.fetch = fetchImpl;
    this.fallback = new ScriptedCompanion(story);
  }

  async reply(state, message = '') {
    try {
      const ctx = buildCompanionContext(state, this.story);
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), this.timeout);
      const res = await this.fetch(this.endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ system: renderSystemPrompt(ctx), context: ctx, message: String(message).slice(0, 200) }),
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const text = sanitizeReply(data?.text);
      if (!text) throw new Error('empty');
      return { text, face: 'neutral', source: 'remote' };
    } catch {
      return this.fallback.reply(state);
    }
  }
}

export function sanitizeReply(text) {
  if (typeof text !== 'string') return '';
  return text.replace(/[<>{}]/g, '').replace(/\s+/g, ' ').trim().slice(0, 160);
}

/** config.endpoint 为空时（默认）返回离线实现 */
export function createCompanion(story, config = {}) {
  return config.endpoint ? new RemoteCompanion(story, config) : new ScriptedCompanion(story);
}
