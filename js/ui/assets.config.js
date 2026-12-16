// 资源替换接口。
// 默认全部留空：背景与立绘由 art.js / sprites.js 用 SVG 生成，声音由 audio.js 合成。
// 拿到正式素材后，只需在这里填路径（相对 index.html），不必改动剧本与引擎。
// 详细规格见 docs/ASSETS.md。
export const ASSETS = {
  // 背景：键为「ID」或「ID:色调」，例如 'crossing:night'、'crossing:dusk'、'room:morning'
  bg: {
    // 'store': 'assets/bg/store.webp',
  },
  // 立绘：键按「形态:姿势:表情」→「形态:表情」→「形态」依次回落
  // 例如 'witch:neutral'、'cat:sit:flat'、'cat:curl:sleepy'
  sprite: {
    // 'witch:neutral': 'assets/sprite/witch_neutral.webp',
  },
  // 音乐 / 环境音 / 音效：键为 registry.js 里的 ID
  bgm: {
    // blues: 'assets/audio/bgm_blues.mp3',
  },
  amb: {},
  sfx: {},
};

export function findSprite(form, pose, face) {
  return ASSETS.sprite[`${form}:${pose}:${face}`] || ASSETS.sprite[`${form}:${face}`] || ASSETS.sprite[form] || null;
}

export function findBg(id, tone) {
  return (tone && ASSETS.bg[`${id}:${tone}`]) || ASSETS.bg[id] || null;
}
