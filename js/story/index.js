// 剧本总表：场景注册、手账数据、玛格丽特的「当前目标提醒」、章节结算。
import * as prologue from './prologue.js';
import * as home from './chapter1_home.js';
import * as places from './chapter1_places.js';
import * as finale from './chapter1_finale.js';
import { journal } from './journal.js';

const { DRINKS, drinkName, ...homeScenes } = home;

export const scenes = { ...prologue, ...homeScenes, ...places, ...finale };

/** 轻触「当前目标」时，玛格丽特的提醒。按进度与已知信息变化，不推进剧情。 */
export function hint(s) {
  const sc = s.scene;
  const n = s.visits.length;
  if (sc.startsWith('p1') || sc.startsWith('p2')) return { face: 'flat', text: '现在？现在你应该专心活下来。' };
  if (sc.startsWith('p3')) return { face: 'neutral', text: '先听我把话说完。重要的事，我只说一遍。' };
  if (sc === 'c1_intro') return { face: 'flat', text: '提醒服务尚未开通。先把这罐金枪鱼打开。' };
  if (sc === 'c1_hub') {
    if (n === 0) return { face: 'neutral', text: '三条线索，一晚一处。地图上亮着的地方都能去。选不出来就闭眼点一个——我不会笑你。大概。' };
    if (n === 1) return { face: 'neutral', text: '还剩两处。顺序你定；先去哪里，我对你的评价会略有不同。' };
    return { face: 'away', text: '最后一处。查完，就该把三张纸摆在一起看了。' };
  }
  if (sc === 'c1_crossing') {
    return s.seen.clues.includes('board')
      ? { face: 'flat', text: '最要紧的已经看到了。剩下的想看就看——漏看一行，不等于那一行不存在。' }
      : { face: 'neutral', text: '警署的东西通常绑在电线杆上。去看那块黄色的牌子。' };
  }
  if (sc === 'c1_store') {
    return s.seen.clues.includes('receipt')
      ? { face: 'away', text: '小票拿到了。……店员好像还有话想说。当然，饮料柜也不是不能再路过一次。' }
      : { face: 'flat', text: '小票的事要问收银台。别在零食架前面发呆。' };
  }
  if (sc === 'c1_river') return { face: 'away', text: '这里没有要查的东西。坐着就行。' };
  if (sc.startsWith('c1_i')) return { face: 'sleepy', text: '……现在是睡觉的时间，不是提问的时间。' };
  if (sc === 'c1_f1_train') return { face: 'neutral', text: '二十三点四十分，路口。别迟到。' };
  if (sc === 'c1_f2_echo') return { face: 'neutral', text: '看路。不管看到什么，别松开契约。' };
  if (sc === 'c1_f3_note') return { face: 'sleepy', text: '……手账。写下来。按看到的写。' };
  return { face: 'neutral', text: s.goal || '跟着我。' };
}

/** 章节结算：只做归纳，不揭示任何谜底。 */
export function summary(s) {
  const total = (kind) => Object.keys(journal[kind]).length;
  let verdict;
  if (s.bond >= 14) verdict = { face: 'away', text: '综合评定：作为契约者，勉强合格。……作为同居人，比预期好一点。只有一点。' };
  else if (s.bond >= 8) verdict = { face: 'flat', text: '综合评定：合格。迟钝，但会记笔记。继续保持。' };
  else verdict = { face: 'neutral', text: '综合评定：待观察。下次，多说几句话也没关系。……我是说，为了调查。' };
  const order = { crossing: '事故路口', store: '夜町便利店', river: '青濑川步道' };
  return {
    name: s.name,
    day: s.day,
    verdict,
    route: s.visits.map((v) => order[v]),
    counts: {
      clues: [s.seen.clues.length, total('clues')],
      memories: [s.seen.memories.length, total('memories')],
      notes: [s.seen.notes.length, total('notes')],
    },
    missed: {
      clues: Object.keys(journal.clues).filter((k) => !s.seen.clues.includes(k)).length,
      memories: Object.keys(journal.memories).filter((k) => !s.seen.memories.includes(k)).length,
      notes: Object.keys(journal.notes).filter((k) => !s.seen.notes.includes(k)).length,
    },
    questions: ['那场事故，究竟发生在傍晚，还是雨夜？', '路中间那个戴黄帽子的孩子是谁？', '九月十七日的我，为什么已经在写她的名字？'],
  };
}

export const story = { start: 'p1_rain', scenes, journal, hint, summary, title: '東京ブルース' };
export default story;
