# 東京ブルース / Tokyo Blues

都市奇幻视觉小说 · 序章「雨夜，二十三点四十分」＋ 第一章「月亏之前」

雨夜，你为了一只黑猫冲上马路。醒来之后，手腕上多了一枚每天亏一点的月亮，
枕头边多了一位嘴硬、讲理、只有你听得懂的玛格丽特小姐。
这一版把重心放在**人物与陪伴感**上：读完大约 25–45 分钟，可以完整通关。

世界观与任务书见 [`WORLD_BIBLE.md`](WORLD_BIBLE.md)、[`CLAUDE_IMPLEMENTATION_BRIEF.md`](CLAUDE_IMPLEMENTATION_BRIEF.md)；
本版的取舍、情感节拍与伏笔回收计划见 [`docs/CREATIVE_DECISIONS.md`](docs/CREATIVE_DECISIONS.md)。

## 怎么玩

不需要说明书——玛格丽特会在故事里一样一样教给你。备忘：

| 操作 | 触屏 | 键盘 |
| --- | --- | --- |
| 下一句 / 显示整句 | 轻触画面 | 空格、回车 |
| 回到上一句（可改选） | 「回退」 | ←、PageUp |
| 文本历史 | 「历史」 | H |
| 手账（线索 · 回忆 · 关于她 · 规则） | 右上「手账」 | J |
| 自动播放 / 快进已读 | 「自动」「快进」 | A / 按住 Ctrl |
| 她的目标提醒 | 轻触顶部目标条 | — |
| 存档 · 读档 · 设置 | 文本框下方，或右上「菜单」 | Esc 关闭面板 |

- 进度会在每个停顿点自动保存，另有 6 个手动存档位；标题画面可「继续」。
- 设置里可调文字速度、字号、音乐 / 音效音量、静音、动态效果。
- 第一章中段可以自由选择先去**事故路口、夜町便利店、青濑川步道**中的哪一处；
  顺序不同、先前的选择不同，她说的话也会不同。三处都去过后，主线自动收束。
- 声音在第一次点击后才会响（浏览器的限制）。建议戴耳机。

## 运行

纯静态页面，没有构建步骤，没有运行时依赖。因为使用了 ES Module，需要通过 HTTP 打开（直接双击 `index.html` 不行）：

```bash
npm start
```

然后访问 <http://localhost:4173>。任何静态服务器都可以（如 `python3 -m http.server`）。

**部署到 GitHub Pages**：仓库 Settings → Pages → Source 选 *Deploy from a branch*，目录选 `/ (root)`。
所有路径都是相对路径，放在子目录下也能运行。游戏不发任何网络请求，离线可玩。

## 测试

```bash
npm test
```

无头剧情测试（Node 18+，不需要浏览器），覆盖：

- 剧本里的跳转、标签、背景 / 立绘 / 音效 ID、手账条目全部存在；
- **6 种走访顺序 ×（仔细调查 / 尽快离开）× 各种选项倾向，全部回到主线并抵达结尾**；
- 随机游玩 400 局无死路，且每一句台词都至少被演出过一次；
- 顺序与过往选择确实改变后续对话；存档 → 读档后的结局状态与不中断时一致；回退、已读标记、目标提醒；
- 每个背景、每种形态 × 表情的立绘都能生成；每个音效都有实现；存储不可用时的回落；
- 可选对话接口不会泄露玩家尚未看到的线索。

```bash
npm run test:e2e
```

浏览器端到端测试，需要本机已有 [Playwright](https://playwright.dev/) 与 Chromium（未列为依赖，按需 `npm i -D playwright`）。
五组：手机竖屏完整通关、桌面键盘通关、横屏小屏与「减少动态效果」、`localStorage` 不可用、声音离线渲染（每段都有声且不削波）。
`node tests/e2e.mjs mobile` 可只跑一组；`SHOTS=目录` 会保存截图。

## 目录

```
index.html            页面骨架
css/style.css         全部样式（手机优先，含横屏与桌面）
js/main.js            启动、标题画面、键盘
js/core/              与界面无关的部分
  dsl.js              写剧本用的小词汇：N / M / P / choice / when / clue …
  engine.js           剧情引擎：编译、推进、回退、存读档
  registry.js         表情、背景、音乐、音效等 ID 的唯一清单
  save.js             存档（localStorage，不可用时退回内存）
  companion.js        可选的 AI 闲聊接口（默认关闭）
js/story/             剧本与手账数据（要改故事，只改这里）
js/ui/                画面：art.js 背景、sprites.js 立绘、audio.js 声音、view.js 演出、panels.js 面板
  assets.config.js    正式素材的替换入口
tests/                无头测试与浏览器测试
tools/serve.mjs       零依赖的本地静态服务器
docs/                 创作取舍、完整文稿（SCRIPT.md）、素材替换说明
tools/export-script.mjs  把剧本导出成 docs/SCRIPT.md
```

## 改台词（给写作者）

想通读全文、找出读着别扭的地方：直接看 [`docs/SCRIPT.md`](docs/SCRIPT.md)，那是从剧本导出的完整文稿，
包含所有分支，不用把每条路线都玩一遍。

要改某一句：SCRIPT.md 里每一场的标题下写着它在哪个文件（都在 `js/story/`）。打开那个文件，搜索那句话，
**只改引号里的字**就行，不需要懂程序。改完：

```bash
npm test
```

```bash
npm run script
```

第一条确认没有改坏，第二条更新 SCRIPT.md。

## 后续扩展

**续写剧情。** 在 `js/story/` 新建一个文件，用 `dsl.js` 的词汇写场景，再在 `js/story/index.js` 的 `scenes` 里登记：

```js
export const c2_morning = [
  bg('room', { tone: 'morning' }), show('cat', 'sleepy', { pose: 'curl' }),
  N('第三百五十四天的早晨。'),
  M('flat', '人类。你昨晚在本子上看到了什么。'),
  choice([
    opt('（把那一页给她看）', [bond(1), mark('showedPage')]),
    opt('「先吃早饭。」', [M('away', '……金枪鱼。')]),
  ]),
  jump('c2_next'),
];
```

把 `chapter1_finale.js` 结尾的 `end()` 换成 `jump('c2_morning')` 即可接上。
`npm test` 会自动检查新场景的引用、可达性和有没有死路。新的表情、背景或音效 ID 先加进 `registry.js`。

**替换美术与声音。** 玛格丽特使用三张 AI 生成的透明 WebP 立绘，各姿势共用基础表情。背景与备用立绘由 SVG 绘制，声音由 WebAudio 合成。
拿到正式素材后，在 `js/ui/assets.config.js` 里填路径即可，剧本与引擎不用动。规格见 [`docs/ASSETS.md`](docs/ASSETS.md)。
立绘外包用的提示词、文件清单与验收标准见 [`docs/ART_PROMPTS.md`](docs/ART_PROMPTS.md)——最少 3 张图就能换掉全部立绘。

**接入 AI 闲聊（可选）。** `js/core/companion.js` 已经准备好人设卡、只含「玩家已看到的事」的上下文，以及失败时回落到剧本台词的逻辑。
它默认离线。要启用，需要你自己部署一个保管密钥的后端代理，再把代理地址传给 `createCompanion(story, { endpoint })`。
**不要把任何 API Key 写进这个仓库**——前端的一切对玩家都是公开的。AI 只负责闲聊，改不了剧情状态，也拿不到未揭晓的设定。

## 素材与版权

本仓库中的文字、SVG 背景与合成声音均为本项目原创；`assets/sprite/` 里的三张玛格丽特立绘由 AI 生成，按 [`docs/ART_PROMPTS.md`](docs/ART_PROMPTS.md) 的原创设定绘制。
没有使用第三方音乐、字体文件或商标。
字体使用系统自带的宋体 / 明朝体回落。故事里的地名、店名（青濑、夜町便利店）均为虚构。
