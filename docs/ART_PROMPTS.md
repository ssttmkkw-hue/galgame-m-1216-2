# 立绘外包提示词（试玩版）

这份文档是写给**负责出图的人或 AI** 的。按下面的提示词生成立绘，放进仓库即可替换，**不需要改剧本和引擎**。

> **现状**：最小套装的 3 张（`witch.webp`、`cat.webp`、`cat_curl.webp`）已经画好并接入游戏。
> 现在所有表情共用这三张图。要补表情，请**以仓库里现有的这三张为参考图**，按第 3 节的「表情替换表」只改脸，
> 再按第 6 节把新文件登记进配置。

---

## 1. 要交什么

全部放在 `assets/sprite/`（目录不存在就新建），透明底 WebP 或 PNG。

**最小套装（3 张，必做）**

| 文件名 | 内容 |
| --- | --- |
| `witch.webp` | 魔女形态，平静表情 |
| `cat.webp` | 黑猫，端坐，平静表情 |
| `cat_curl.webp` | 黑猫，趴着蜷成一团，困倦表情 |

只交这 3 张时，所有表情都会用对应的这一张。

**推荐套装（再加 9 张）**——按剧本里出现的次数排序，越靠前越值得画：

| 文件名 | 形态 | 表情 | 约出现句数 |
| --- | --- | --- | --- |
| `cat_away.webp` | 黑猫端坐 | 别开视线 | 134 |
| `cat_flat.webp` | 黑猫端坐 | 无语 / 半睁眼 | 117 |
| `cat_fluster.webp` | 黑猫端坐 | 慌乱 | 43 |
| `cat_wide.webp` | 黑猫端坐 | 吃惊 | 27 |
| `cat_sad.webp` | 黑猫端坐 | 低落 | 22 |
| `witch_wide.webp` | 魔女 | 吃惊 | 16 |
| `witch_flat.webp` | 魔女 | 无语 | 13 |
| `witch_away.webp` | 魔女 | 别开视线 | 11 |
| `witch_fluster.webp` | 魔女 | 慌乱 | 9 |

其余表情（`soft` `sad` `smug` `closed` `sleepy`）出现很少，试玩版可以不画。

---

## 2. 角色设定

**不能改的（剧本里写死了，画错会和台词对不上）**

- **月牙标记在她自己的左眼**——也就是**画面的右侧**。黑猫是左眼周围一圈月牙形白毛；魔女是左眼下方一枚小小的月牙纹。
  这是两种形态之间唯一的视觉联系。**成品不要水平翻转**。
- 黑猫：全身纯黑，只有那一处白毛。金色竖瞳。体型偏小、偏瘦，是普通的家猫，不是 Q 版吉祥物。
- 魔女：**白色长直发**（过腰），**深色宽檐尖顶魔女帽，帽带上别着一枚月牙徽**，金色的眼睛。
  身高约 167 cm，身形纤细，外表像二十岁出头。
- 气质：**傲娇、理性、嘴硬**。默认表情是冷静、略带审视，嘴角不笑。她不卖萌，不眨眼比心，不露齿大笑。
- 没有尾巴、猫耳等兽化特征——魔女形态是完整的人类外表。

**可以自由发挥的**

- 魔女的服装细节：现在是深藏青色长袍、金色镶边、胸前月牙吊坠。保持「夜色 + 月亮」的配色即可，款式可以重新设计。
- 发型的细节（刘海、鬓发）、帽子的弯折方式、饰品。
- 画风：干净的日系视觉小说立绘即可，不要求和现有画面一模一样。

**版权底线**

- 必须是原创设计。提示词里**不要写现有作品、现有角色或在世画师的名字**，也不要用它们的图做参考图。
- 不要带水印、签名、文字。

---

## 3. 提示词

多数出图模型吃英文更稳，所以正文给英文；中文说明用于核对。可以直接整段复制。

### 通用风格块（每张图都带上）

```text
Japanese visual novel character sprite, clean anime illustration, crisp line art, soft cel shading,
muted night-time palette of deep navy, indigo and pale moonlight cream with small gold accents,
soft even front lighting with a faint cool rim light, no harsh shadows,
single character, centered, plain flat solid green background, nothing else in frame,
no text, no watermark, no signature, no frame, no extra characters
```

> 中文大意：日系视觉小说立绘，干净线条，柔和赛璐璐上色；夜色藏青 + 月光米白 + 少量金色点缀；
> 正面柔光、轻微冷色轮廓光；单人居中；**纯色绿幕背景**（之后抠图用）；无文字、无水印。

### A. 魔女形态 → `witch.webp`

```text
A young witch, early twenties, slender, 167 cm, standing, facing the viewer, body turned very slightly,
very long straight white hair past her waist, straight bangs,
calm golden eyes with a cool, appraising look, small closed mouth, not smiling,
a small pale crescent-moon mark just below her left eye (on the RIGHT side of the image),
a large wide-brimmed pointed witch hat in dark navy with a violet hat band and a small golden crescent-moon pin on the band,
a long dark navy robe with thin gold trim and a small crescent-moon pendant, arms relaxed at her sides,
composed, intelligent, slightly aloof expression,
three-quarter length portrait from the top of the hat down to the knees, tall vertical canvas,
the whole hat including the tip and the full brim is inside the frame, her face is in the upper third of the image
```

画幅：竖图，**4:7 或 9:16**（如 1024×1792）。

### B. 黑猫端坐 → `cat.webp`

```text
A small slender black domestic cat sitting upright, facing the viewer, front paws neatly together,
tail curled around its feet, ears up,
completely black fur except for one crescent-moon-shaped patch of white fur around its left eye
(on the RIGHT side of the image), golden eyes with vertical slit pupils,
calm, dignified, slightly judging expression, a real cat's proportions, not chibi, not a mascot,
full body, the paws touch the bottom edge of the image, square canvas
```

画幅：**1:1**（如 1024×1024）。猫要占满画面高度的 85% 以上，脚底贴着下边缘。

### C. 黑猫蜷睡 → `cat_curl.webp`

```text
The same small slender black cat lying down curled into a loaf, head resting on its front paws, tail wrapped around its body,
completely black fur except for one crescent-moon-shaped patch of white fur around its left eye
(on the RIGHT side of the image), golden eyes half closed, sleepy and relaxed,
a real cat's proportions, not chibi,
full body, the body rests on the bottom edge of the image, wide horizontal canvas
```

画幅：横图，**3:2**（如 1536×1024）。

### 反向提示词（支持 negative prompt 的模型用）

```text
text, watermark, signature, logo, frame, border, background scenery, floor, cast shadow on ground,
multiple characters, extra limbs, extra fingers, deformed hands, cat ears on human, tail on human,
chibi, super deformed, mascot, 3d render, photo, big open-mouth smile, wink, peace sign, heart symbols,
mirrored, crescent mark on wrong eye, white paws, white chest fur, cropped hat, cropped head
```

### 表情替换表

先出好上面的基础图，再用「图生图 / 参考图 / 局部重绘」只改脸。把下面的句子加在提示词末尾，并写明
`same character, same pose, same outfit, same framing, change only the facial expression`。

| 键 | 含义 | 魔女 | 黑猫 |
| --- | --- | --- | --- |
| `neutral` | 平静（基础图） | — | — |
| `flat` | 无语、懒得反驳 | `half-lidded unimpressed eyes, flat mouth, deadpan` | `half-closed unimpressed eyes, ears slightly sideways, deadpan` |
| `away` | 嘴硬，别开视线 | `eyes looking away to the side, slight pout, pretending not to care` | `head and eyes turned to the side, pointedly ignoring the viewer` |
| `wide` | 吃惊 | `eyes wide open in surprise, lips slightly parted` | `eyes wide open, round dilated pupils, ears straight up` |
| `fluster` | 被说中、慌乱 | `flustered, light blush on the cheeks, eyes averted, one hand pulling the hat brim down` | `flustered, ears flattened back, wide eyes, fur slightly puffed` |
| `sad` | 低落、不安 | `eyes lowered, worried eyebrows, lips pressed together` | `eyes lowered, ears drooping, head slightly down` |
| `soft` | 难得的温柔 | `gentle eyes, very faint smile, relaxed` | `soft half-closed eyes, relaxed ears, content` |
| `sleepy` | 困 | `drowsy half-closed eyes` | `eyes almost closed, drowsy` |
| `closed` | 闭眼 | `eyes gently closed, calm` | `eyes closed, peaceful` |
| `smug` | 得意 | `one eyebrow raised, small confident smirk` | `narrowed eyes, chin up, self-satisfied` |

> `fluster` 的魔女可以画「压帽檐」的动作——这是剧本里她魔女形态时藏情绪的习惯（猫的时候靠尾巴）。

---

## 4. 保持一致的做法

1. **先定基础图**：A、B、C 各出几张，挑一张最好的。之后所有表情都以它为参考图。
2. **只改脸**：表情图用图生图或局部重绘，画布尺寸、人物位置、服装必须和基础图完全一致。
   游戏里换表情是原地切换，位置差几个像素都会「跳」。
3. **抠图**：去掉绿幕，导出透明底。游戏背景是深蓝色的夜景，**白发边缘和黑猫轮廓上的浅色毛边会非常显眼**，
   抠完请放到深色底上检查一遍。
4. **导出**：魔女长边 1600–2000 px，猫 1000 px 左右；WebP 品质 85 以上或 PNG。单张尽量不超过 500 KB。

---

## 5. 验收清单

- [ ] 月牙在**画面右侧**那只眼睛；黑猫身上没有别的白毛
- [ ] 魔女：白长发、宽檐帽、帽带上有月牙徽、金色眼睛；帽尖和帽檐完整入画
- [ ] 魔女的脸在画面上三分之一处，画面下缘截在膝盖附近
- [ ] 猫的脚底 / 身体贴着画面下边缘，四周没有大片留白
- [ ] 透明底，放在深色背景上没有白边、绿边
- [ ] 同一形态的各张图尺寸相同、人物位置相同
- [ ] 表情是冷静克制的，没有卖萌、大笑
- [ ] 没有文字、水印；没有模仿现有作品的角色

---

## 6. 放进游戏

把图片放进 `assets/sprite/`，然后打开 `js/ui/assets.config.js`，把 `sprite: { … }` 换成下面这段
（没画的那几行删掉即可）：

```js
  sprite: {
    // 最小套装
    witch: 'assets/sprite/witch.webp',
    cat: 'assets/sprite/cat.webp',
    'cat:curl': 'assets/sprite/cat_curl.webp',
    // 推荐套装
    'cat:sit:away': 'assets/sprite/cat_away.webp',
    'cat:sit:flat': 'assets/sprite/cat_flat.webp',
    'cat:sit:fluster': 'assets/sprite/cat_fluster.webp',
    'cat:sit:wide': 'assets/sprite/cat_wide.webp',
    'cat:sit:sad': 'assets/sprite/cat_sad.webp',
    'witch:wide': 'assets/sprite/witch_wide.webp',
    'witch:flat': 'assets/sprite/witch_flat.webp',
    'witch:away': 'assets/sprite/witch_away.webp',
    'witch:fluster': 'assets/sprite/witch_fluster.webp',
  },
```

查找顺序是「形态:姿势:表情 → 形态:表情 → 形态:姿势 → 形态」，找不到就用下一级，所以缺图不会出错。
注意：**配置里写了的路径必须真的有文件**，否则那个表情会显示成空白。

本地检查：

```bash
npm start
```

打开 <http://localhost:4173>，开始新的故事。黑猫在序章第一幕就出现，魔女在序章第二幕（契约）出现。
手机竖屏下魔女的帽檐两侧会被裁掉一点，这是正常的；脸和两只眼睛要完整留在画面里。

---

## 7. 可选：背景

试玩版的背景可以先不换。想换的话，文件放 `assets/bg/`，在同一个配置文件的 `bg: { … }` 里登记，
规格见 [`ASSETS.md`](ASSETS.md)。统一加上这段风格：

```text
anime visual novel background art, painterly, no people, no text, no readable signage,
muted night palette of deep navy and indigo with warm window lights, cinematic, 16:9
```

| 键 | 场景提示词 |
| --- | --- |
| `crossing:night` | `a quiet Tokyo backstreet pedestrian crossing at midnight, wet asphalt reflecting a red traffic light, a guardrail, a small notice board on a pole, a glowing vending machine, apartment blocks behind` |
| `crossing:dusk` | `the same quiet pedestrian crossing at dusk under a vivid orange-red sunset sky, dry road, long warm shadows, at the far end of the crossing one tiny blurred overexposed silhouette of a small child in a bright yellow hat, crouching` |
| `room:morning` | `a small one-room Tokyo apartment in soft morning light, desk with textbooks, a laptop and a lamp, a half-open suitcase by the door, window with thin curtains` |
| `room:lamp` | `the same small apartment at night lit by one warm desk lamp, city lights outside the window` |
| `room:dark` | `the same small apartment in the middle of the night with the lights off, pale moonlight through the window` |
| `store` | `interior of a small fictional Japanese convenience store at night, bright shelves, drinks fridge, checkout counter, no real brand logos` |
| `river` | `a riverside walking path at night under a steel railway bridge, city lights reflected on slow water, a single street lamp` |
| `train` | `interior of a nearly empty last train car at night, long bench seats, hanging straps, dark windows with city lights streaking past` |

注意：

- `crossing:dusk` 是剧情里「残响」回放的画面，**远处那个戴黄色帽子的小小身影必须有**（台词会提到它），这是「no people」的唯一例外。
- `crossing:night` 里要能看到护栏、告示牌和自动贩卖机——这三样在路口可以调查。雨不用画，游戏会自己下。
- 主体放在画面中央，下方三分之一会被文本框压暗，不要放重要内容。店名、路牌请保持虚构或不可读。
- 没换的背景会继续用内置画面；同一个场景的几种色调最好一起换，免得画风来回跳。
