# 素材替换说明

当前版本的素材：

- 立绘：`assets/sprite/` 里的三张 AI 生成的透明 WebP（魔女、黑猫端坐、黑猫蜷睡），每种姿势一张，表情暂时共用。
  没有配图的情况下，会回落到 `js/ui/sprites.js` 生成的 SVG（黑猫 10 种表情 × 2 种姿势，魔女 10 种表情）
- 背景：`js/ui/art.js` 生成的 SVG
- 音乐 / 环境音 / 音效：`js/ui/audio.js` 用 WebAudio 合成

增加或更换素材时，**只需要编辑 `js/ui/assets.config.js`**，
填了路径的条目用文件，没填的继续用内置的。

```js
export const ASSETS = {
  bg:     { 'crossing:night': 'assets/bg/crossing_night.webp', store: 'assets/bg/store.webp' },
  sprite: { 'witch:soft': 'assets/sprite/witch_soft.webp', 'cat:curl:sleepy': 'assets/sprite/cat_curl_sleepy.webp' },
  bgm:    { blues: 'assets/audio/bgm_blues.mp3' },
  amb:    { rain: 'assets/audio/amb_rain.mp3' },
  sfx:    { meow: 'assets/audio/meow.mp3' },
};
```

路径相对于 `index.html`。全部 ID 的清单在 `js/core/registry.js`。

## 背景

| ID | 场景 | 色调（可选的 `:tone` 后缀） |
| --- | --- | --- |
| `title` | 标题画面 | — |
| `crossing` | 青濑三丁目路口 | `night`（雨夜）、`dusk`（残响里的傍晚） |
| `void` | 契约时的黑暗 | — |
| `room` | 主角的公寓 | `morning`、`lamp`、`dark` |
| `store` | 夜町便利店 | — |
| `river` | 青濑川步道、铁桥下 | — |
| `train` | 末班电车车厢 | — |
| `black` | 纯黑 | — |

- 查找顺序：`ID:色调` → `ID` → 内置 SVG。
- 画面以 `cover` 方式铺满，手机竖屏会裁掉左右、横屏会裁掉上下。**主体请放在中央 60% 的安全区内**。
- 建议 2048×2048 或 2560×1440 的 WebP；画面下方 35% 会被文本框的渐变压暗，不要放关键信息。
- 雨是独立的 Canvas 图层，背景图里不必画雨。

## 立绘

键的回落顺序：`形态:姿势:表情` → `形态:表情` → `形态:姿势` → `形态` → 内置 SVG。

> 要把立绘交给别人或别的 AI 来画，直接把 [`ART_PROMPTS.md`](ART_PROMPTS.md) 给对方：里面有提示词、文件清单、验收标准和接入步骤。

- 形态：`cat`、`witch`
- 姿势（仅黑猫）：`sit`、`curl`
- 表情：`neutral` `flat` `wide` `away` `soft` `closed` `smug` `fluster` `sad` `sleepy`

规格：透明底 PNG / WebP。黑猫建议 1000×1000，脚底贴近画布下缘；魔女建议 1000×1600 的半身到膝，帽尖留在画布内。
设计上请保留**左眼周围的月牙**（猫是白毛，魔女是月牙纹）——它是两种形态之间唯一的视觉线索，剧本多次提到。

只画一张也可以：例如只填 `witch: '…'`，所有表情都会用这一张。

## 声音

| 类型 | ID |
| --- | --- |
| BGM | `blues`（主题）、`home`（日常）、`dream`（梦与回忆）、`tension`（事故与残响） |
| 环境音 | `rain` `city` `river` `train` `room` |
| 音效 | 见 `registry.js` 的 `SFXS`，如 `meow` `purr` `brake` `crash` `heartbeat` `page` `bell` … |

- BGM 与环境音请做成可无缝循环的片段，切换时引擎会自动交叉淡化。
- `hum_a` / `hum_b` / `hum_full` 是剧情里那首「各记得一半的歌」的前半、后半与完整版。
  旋律定义在 `audio.js` 的 `MOTIF_A` / `MOTIF_B`；如果请人作曲替换主题，这三个音效要用同一段旋律，
  `blues` 里最好也藏着它——第二章之后的回收依赖这一点。
- 文件加载失败时那一段声音会缺席，但不会卡住剧情；路径请先在本地确认能访问。

## 文字与字体

没有内嵌字体文件，使用系统的宋体 / 明朝体回落（`css/style.css` 顶部的 `--serif`）。
要换成指定字体，请确认其授权允许网页嵌入，再用 `@font-face` 引入并改这个变量。
