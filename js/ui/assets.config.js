// 资源替换接口。
// 使用三张基础立绘，背景由 art.js 生成，声音由 audio.js 合成。
// 拿到正式素材后，只需在这里填路径（相对 index.html），不必改动剧本与引擎。
// 详细规格见 docs/ASSETS.md。
export const ASSETS = {
  // 背景：键为「ID」或「ID:色调」，例如 'crossing:night'、'crossing:dusk'、'room:morning'
  bg: {
    // 'store': 'assets/bg/store.webp',
  },
  // 立绘：键按「形态:姿势:表情」→「形态:表情」→「形态:姿势」→「形态」依次回落
  // 例如 'witch:neutral'、'cat:sit:flat'、'cat:curl:sleepy'、'cat:curl'（趴着时的默认图）
  // 外包立绘的提示词与文件清单见 docs/ART_PROMPTS.md
  sprite: {
    witch: 'assets/sprite/witch.webp',
    cat: 'assets/sprite/cat.webp',
    'cat:curl': 'assets/sprite/cat_curl.webp',
  },
  // 音乐 / 环境音 / 音效：键为 registry.js 里的 ID
  bgm: {
    // blues: 'assets/audio/bgm_blues.mp3',
  },
  amb: {},
  sfx: {},
};

export function findSprite(form, pose, face) {
  const S = ASSETS.sprite;
  return S[`${form}:${pose}:${face}`] || S[`${form}:${face}`] || S[`${form}:${pose}`] || S[form] || null;
}

export function findBg(id, tone) {
  return (tone && ASSETS.bg[`${id}:${tone}`]) || ASSETS.bg[id] || null;
}

/** 所有已配置的图片路径（启动时预加载，避免第一次换表情时闪一下） */
export function imageFiles() {
  return [...new Set([...Object.values(ASSETS.sprite), ...Object.values(ASSETS.bg)])];
}
