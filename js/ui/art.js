// 背景美术：全部用代码生成的 SVG（深夜东京蓝调）。
// 画布 1200×1200，以 xMidYMid slice 铺满，竖屏看中间一条、横屏看中间一带，
// 所以构图重点都压在画面中央。想换成正式美术，见 js/ui/assets.config.js。
// 本文件只拼字符串，不碰 DOM，可在 Node 里直接测试。

const W = 1200;
const H = 1200;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const svg = (body, cls = '') =>
  `<svg class="bg-svg ${cls}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${body}</svg>`;

const grad = (id, stops, dir = 'v') => {
  const [x2, y2] = dir === 'v' ? [0, 1] : [1, 0];
  return `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops
    .map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a !== undefined ? ` stop-opacity="${a}"` : ''}/>`)
    .join('')}</linearGradient>`;
};
const radial = (id, stops, cx = 0.5, cy = 0.5, r = 0.5) =>
  `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops
    .map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a !== undefined ? ` stop-opacity="${a}"` : ''}/>`)
    .join('')}</radialGradient>`;

/** 一排楼群剪影 + 亮着的窗 */
function skyline({ seed, base, minH, maxH, minW = 40, maxW = 110, fill, win = '#ffd89a', lit = 0.25, from = -20, to = W + 20, cell = 14, alpha = 0.9 }) {
  const r = rng(seed);
  let x = from;
  let out = '';
  let wins = '';
  while (x < to) {
    const w = minW + r() * (maxW - minW);
    const h = minH + r() * (maxH - minH);
    const y = base - h;
    out += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(w + 1).toFixed(1)}" height="${h.toFixed(1)}"/>`;
    if (r() < 0.3) out += `<rect x="${(x + w * 0.3).toFixed(1)}" y="${(y - 14).toFixed(1)}" width="${(w * 0.25).toFixed(1)}" height="14"/>`;
    if (r() < 0.18) out += `<rect x="${(x + w * 0.6).toFixed(1)}" y="${(y - 34).toFixed(1)}" width="2.4" height="34"/>`;
    if (lit > 0) {
      for (let wy = y + 10; wy < base - 12; wy += cell) {
        for (let wx = x + 7; wx < x + w - 8; wx += cell * 0.8) {
          if (r() < lit) wins += `<rect x="${wx.toFixed(1)}" y="${wy.toFixed(1)}" width="${(cell * 0.38).toFixed(1)}" height="${(cell * 0.5).toFixed(1)}" opacity="${(0.35 + r() * 0.6).toFixed(2)}"/>`;
        }
      }
    }
    x += w;
  }
  return `<g fill="${fill}">${out}</g><g fill="${win}" opacity="${alpha}">${wins}</g>`;
}

const crescent = (cx, cy, r, fill, cut, k = 0.42) =>
  `<g><circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/><circle cx="${cx + r * k}" cy="${cy - r * 0.12}" r="${r * 0.92}" fill="${cut}"/></g>`;

const glow = (cx, cy, r, color, o = 0.5, id = '') =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}" opacity="${o}" filter="url(#blur${id})"/>`;

const blurDefs = `<filter id="blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="18"/></filter>
<filter id="blurS" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
<filter id="blurL" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="46"/></filter>`;

// ---------------------------------------------------------------- 路口
function crossing({ tone = 'night', child = false, rain = false } = {}) {
  const dusk = tone === 'dusk';
  const C = dusk
    ? { sky: [[0, '#2b2148'], [0.42, '#a5475a'], [0.72, '#f08a4b'], [1, '#ffd08a']], far: '#5a2f4e', mid: '#3a2040', near: '#24152e', road1: '#4a2c3c', road2: '#2a1a2a', stripe: '#ffd9b0', win: '#ffe7b0', curb: '#5d3a47', rail: '#f6c9a0' }
    : { sky: [[0, '#050814'], [0.5, '#0d1838'], [1, '#1e3468']], far: '#101a3c', mid: '#0b1230', near: '#070c20', road1: '#0f1630', road2: '#080c1c', stripe: '#aebde6', win: '#ffd28a', curb: '#1a2446', rail: '#8fa6dc' };
  const far = skyline({ seed: 11, base: 640, minH: 120, maxH: 330, fill: C.far, win: C.win, lit: dusk ? 0.05 : 0.22, cell: 13 });
  const mid = skyline({ seed: 23, base: 700, minH: 90, maxH: 240, minW: 90, maxW: 190, fill: C.mid, win: C.win, lit: dusk ? 0.06 : 0.28, cell: 20 });
  // 斑马线：向远处收窄的横条
  let zebra = '';
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    const y = 1085 - t * 300;
    const h = 30 - t * 16;
    const half = 230 - t * 90;
    zebra += `<polygon points="${600 - half},${y} ${600 + half},${y} ${600 + half - 6},${y - h} ${600 - half + 6},${y - h}" opacity="${(0.82 - t * 0.3).toFixed(2)}"/>`;
  }
  // 护栏
  let rail = '';
  for (let x = 0; x < W; x += 60) if (x < 480 || x > 720) rail += `<rect x="${x}" y="722" width="4" height="40"/>`;
  const railBars = `<rect x="0" y="726" width="484" height="5"/><rect x="0" y="742" width="484" height="4"/><rect x="720" y="726" width="480" height="5"/><rect x="720" y="742" width="480" height="4"/>`;
  const reflect = (x, color, o) => `<rect x="${x - 16}" y="790" width="32" height="330" fill="${color}" opacity="${o}" filter="url(#blur)"/>`;
  const kid = child
    ? `<g transform="translate(608 748)"><ellipse cx="0" cy="26" rx="22" ry="5" fill="#000" opacity=".25"/>
        <path d="M-9 26 q-3 -20 9 -22 q12 2 9 22 z" fill="#3a2238"/>
        <circle cx="0" cy="-2" r="8.5" fill="#4a2c40"/>
        <path d="M-12 -4 q12 -15 24 0 q-12 -4 -24 0z" fill="#ffd23c"/><ellipse cx="0" cy="-4" rx="14" ry="3" fill="#ffd23c"/></g>`
    : '';
  return svg(`
  <defs>${blurDefs}${grad('cs', C.sky)}${grad('cr', [[0, C.road1], [1, C.road2]])}
    ${radial('cl', [[0, '#ffe4a8', 0.9], [1, '#ffe4a8', 0]])}</defs>
  <rect width="${W}" height="${H}" fill="url(#cs)"/>
  ${dusk ? `<circle cx="640" cy="640" r="150" fill="#ffe2a0" opacity=".55" filter="url(#blurL)"/><circle cx="640" cy="632" r="46" fill="#fff1c9" opacity=".9"/>` : crescent(770, 250, 34, '#f1e6bd', '#0a1330') }
  <g class="pan-far">${far}</g>
  <g class="pan-mid">${mid}
    <g fill="${C.near}"><rect x="0" y="560" width="300" height="160"/><rect x="900" y="520" width="300" height="200"/></g>
    <!-- 对面的店面卷帘与招牌（抽象色块，不含真实商家） -->
    <g opacity="${dusk ? 0.5 : 0.95}">
      <rect x="24" y="600" width="250" height="20" fill="#2c4d8f"/><rect x="40" y="634" width="96" height="80" fill="${dusk ? '#70465a' : '#14204a'}"/><rect x="150" y="634" width="110" height="80" fill="${dusk ? '#7a4a58' : '#1a2a5c'}"/>
      <rect x="930" y="566" width="18" height="110" rx="3" fill="#e06a8c" opacity=".85"/><rect x="1010" y="590" width="170" height="124" fill="${dusk ? '#70465a' : '#141f48'}"/>
    </g>
  </g>
  <!-- 远侧人行道 -->
  <rect x="0" y="700" width="${W}" height="70" fill="${C.curb}"/>
  <g fill="${C.rail}" opacity=".55">${rail}${railBars}</g>
  <!-- 护栏上弯掉的一截 + 文件袋 -->
  <path d="M724 726 q30 14 62 4" stroke="${C.rail}" stroke-width="5" fill="none" opacity=".6"/>
  <rect x="742" y="734" width="13" height="17" rx="2" fill="#eef3ff" opacity=".7"/>
  <!-- 电线杆与黄色告示牌 -->
  <rect x="436" y="250" width="11" height="512" fill="${C.near}"/>
  <path d="M250 300 Q440 340 441 290 M441 300 Q700 380 1200 300" stroke="${C.near}" stroke-width="2.5" fill="none" opacity=".8"/>
  <rect x="423" y="610" width="37" height="54" rx="2" fill="#f2c94c"/><g fill="#5a4410"><rect x="428" y="617" width="27" height="4"/><rect x="428" y="626" width="21" height="3"/><rect x="428" y="633" width="25" height="3"/><rect x="428" y="640" width="17" height="3"/><rect x="428" y="650" width="23" height="3"/></g>
  <!-- 路灯 -->
  <rect x="318" y="380" width="7" height="382" fill="${C.near}"/><path d="M321 380 q0 -26 44 -26" stroke="${C.near}" stroke-width="7" fill="none"/>
  ${dusk ? '' : `<ellipse cx="372" cy="360" rx="16" ry="7" fill="#fff0c4"/><polygon points="356,362 388,362 520,1100 190,1100" fill="url(#cl)" opacity=".16"/>${glow(372, 362, 60, '#ffe2a0', 0.55)}`}
  <!-- 行人信号灯 -->
  <rect x="792" y="470" width="8" height="292" fill="${C.near}"/><rect x="778" y="470" width="36" height="76" rx="5" fill="#0a0e1c"/>
  <rect x="784" y="476" width="24" height="30" rx="3" fill="${dusk ? '#5a2020' : '#ff4d5a'}"/><rect x="784" y="511" width="24" height="30" rx="3" fill="${dusk ? '#58d6a0' : '#123a30'}"/>
  ${dusk ? glow(796, 526, 34, '#58d6a0', 0.45) : glow(796, 490, 44, '#ff4d5a', 0.6)}
  <!-- 对面的自动贩卖机 -->
  <g transform="translate(872 628)"><rect width="62" height="118" rx="4" fill="${dusk ? '#c8d4e8' : '#e9f1ff'}"/><rect x="5" y="6" width="52" height="58" rx="2" fill="${dusk ? '#9bb0cf' : '#bfe1ff'}"/>
    <g fill="#e8506a"><rect x="9" y="12" width="7" height="13"/><rect x="29" y="12" width="7" height="13"/><rect x="19" y="34" width="7" height="13"/></g>
    <g fill="#2f67c8"><rect x="19" y="12" width="7" height="13"/><rect x="39" y="12" width="7" height="13"/><rect x="9" y="34" width="7" height="13"/></g>
    <g fill="#f0b23c"><rect x="49" y="12" width="5" height="13"/><rect x="29" y="34" width="7" height="13"/><rect x="39" y="34" width="7" height="13"/></g>
    <rect x="10" y="78" width="42" height="14" rx="2" fill="#0d1428"/></g>
  ${dusk ? '' : glow(903, 660, 70, '#bfe1ff', 0.5)}
  <!-- 车道 -->
  <rect x="0" y="770" width="${W}" height="350" fill="url(#cr)"/>
  <rect x="0" y="770" width="${W}" height="6" fill="${C.rail}" opacity=".18"/>
  <g fill="${C.stripe}">${zebra}</g>
  ${dusk ? `<rect x="0" y="770" width="${W}" height="350" fill="#ff9a50" opacity=".12"/>` : `${reflect(796, '#ff4d5a', rain ? 0.42 : 0.2)}${reflect(903, '#bfe1ff', rain ? 0.4 : 0.18)}${reflect(372, '#ffe2a0', rain ? 0.3 : 0.14)}`}
  ${kid}
  <!-- 近侧路缘 -->
  <rect x="0" y="1112" width="${W}" height="88" fill="${dusk ? '#3a2233' : '#0a0f22'}"/><rect x="0" y="1112" width="${W}" height="5" fill="${C.rail}" opacity=".25"/>
  ${dusk ? `<rect width="${W}" height="${H}" fill="#ff8a3c" opacity=".08"/>` : ''}
  `, `bg-crossing tone-${tone}`);
}

// ---------------------------------------------------------------- 公寓
function room({ tone = 'lamp' } = {}) {
  const morning = tone === 'morning';
  const lamp = tone === 'lamp';
  const C = morning
    ? { wall1: '#aab7d6', wall2: '#8493bd', floor: '#6d6a86', sky: [[0, '#bcd3f2'], [1, '#ffe3c2']], frame: '#e6ebf7', furniture: '#4a5078', dark: '#363b60', bed: '#dfe5f5' }
    : { wall1: '#182246', wall2: '#0e1530', floor: '#0b1024', sky: [[0, '#060a1c'], [1, '#1b2f66']], frame: '#2a3766', furniture: '#10183a', dark: '#0a0f26', bed: '#243058' };
  const city = skyline({ seed: 71, base: 646, minH: 60, maxH: 230, minW: 34, maxW: 80, fill: morning ? '#8ea2cf' : '#0c1433', win: '#ffd28a', lit: morning ? 0 : 0.3, from: 500, to: 920, cell: 11 });
  return svg(`
  <defs>${blurDefs}${grad('rw', [[0, C.wall1], [1, C.wall2]])}${grad('rs', C.sky)}
    ${radial('rl', [[0, '#ffd89a', 0.85], [0.5, '#ffb96a', 0.25], [1, '#ffb96a', 0]])}
    <clipPath id="rwin"><rect x="520" y="290" width="380" height="356"/></clipPath></defs>
  <rect width="${W}" height="${H}" fill="url(#rw)"/>
  <!-- 窗 -->
  <rect x="504" y="274" width="412" height="388" rx="4" fill="${C.frame}"/>
  <rect x="520" y="290" width="380" height="356" fill="url(#rs)"/>
  <g clip-path="url(#rwin)" class="pan-far">
    ${morning ? `<circle cx="820" cy="560" r="120" fill="#fff3d0" opacity=".7" filter="url(#blurL)"/>` : crescent(800, 360, 26, '#f1e6bd', '#0b1434')}
    ${city}
    ${morning ? '' : `<g class="train-far"><rect x="0" y="628" width="130" height="6" fill="#ffe6a8" opacity=".8"/></g>`}
  </g>
  <rect x="706" y="290" width="8" height="356" fill="${C.frame}"/><rect x="520" y="456" width="380" height="6" fill="${C.frame}"/>
  <!-- 窗台 -->
  <rect x="490" y="660" width="440" height="20" rx="3" fill="${morning ? '#f2f4fb' : '#34427a'}"/>
  <!-- 窗帘 -->
  <path d="M470 250 h70 q-18 200 6 420 h-76z" fill="${morning ? '#d7deef' : '#1f2b58'}"/><path d="M880 250 h70 v420 h-76 q24 -220 6 -420z" fill="${morning ? '#d7deef' : '#1f2b58'}"/>
  <rect x="450" y="244" width="520" height="10" rx="5" fill="${C.furniture}"/>
  <!-- 晾衣杆与衬衫 -->
  <rect x="930" y="330" width="270" height="6" fill="${C.furniture}"/>
  <path d="M1010 336 l-46 30 v150 h92 v-150 z" fill="${morning ? '#f4f6fc' : '#2b3868'}" opacity=".9"/><path d="M1010 336 l-12 20 h24z" fill="${C.wall2}"/>
  ${morning ? `<polygon points="520,662 900,662 1090,1200 420,1200" fill="#fff2cf" opacity=".28"/><polygon points="520,290 900,290 860,662 500,662" fill="#fff" opacity=".06"/>` : `<polygon points="520,662 900,662 1020,1200 470,1200" fill="#7fa4ff" opacity="${lamp ? 0.05 : 0.11}"/>`}
  <!-- 地板 -->
  <rect x="0" y="880" width="${W}" height="320" fill="${C.floor}"/><rect x="0" y="880" width="${W}" height="4" fill="#fff" opacity=".06"/>
  <!-- 书桌 -->
  <rect x="120" y="712" width="360" height="18" rx="3" fill="${C.furniture}"/><rect x="140" y="730" width="14" height="170" fill="${C.dark}"/><rect x="446" y="730" width="14" height="170" fill="${C.dark}"/>
  <rect x="330" y="730" width="130" height="80" fill="${C.dark}"/><rect x="380" y="766" width="30" height="5" rx="2" fill="${C.frame}"/>
  <!-- 讲义与笔记本 -->
  <g transform="translate(200 690)"><rect width="110" height="6" fill="#e8ecf8" opacity=".85" transform="rotate(-3)"/><rect y="6" width="112" height="6" fill="#d9dff0" opacity=".85"/><rect y="12" width="108" height="8" fill="#eef1fa" opacity=".9" transform="rotate(1)"/></g>
  <g transform="translate(404 694) rotate(8)"><rect width="62" height="16" rx="2" fill="#6d5aa8"/><rect x="4" y="2" width="54" height="3" fill="#f1e6bd" opacity=".8"/></g>
  <!-- 台灯 -->
  <g><rect x="150" y="704" width="56" height="8" rx="3" fill="${C.dark}"/><path d="M178 704 L168 610 L230 566" stroke="${C.dark}" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M214 546 l58 22 l-26 44 l-58 -30z" fill="${lamp ? '#ffe2a8' : C.dark}"/></g>
  ${lamp ? `<polygon points="196,596 252,620 470,716 110,716" fill="url(#rl)" opacity=".5"/><ellipse cx="280" cy="700" rx="240" ry="120" fill="url(#rl)" opacity=".55"/>${glow(226, 596, 46, '#ffd89a', 0.8)}` : ''}
  <!-- 行李箱（半开） -->
  <g transform="translate(900 800)"><path d="M0 26 h196 v96 q0 10 -10 10 h-176 q-10 0 -10 -10z" fill="${morning ? '#5b6ea8' : '#22305e'}"/>
    <path d="M0 26 l14 -66 h188 l-6 66z" fill="${morning ? '#6c80bb' : '#2a3a70'}"/><path d="M14 22 q40 -22 84 -6 q46 -20 86 6z" fill="${morning ? '#e9c9a6' : '#4a5a94'}"/>
    <rect x="80" y="62" width="36" height="8" rx="4" fill="${C.frame}"/><rect x="0" y="26" width="196" height="4" fill="#fff" opacity=".12"/></g>
  <!-- 床沿 -->
  <path d="M0 1040 q300 -60 620 -6 q300 44 580 -10 v176 h-1200z" fill="${C.bed}"/><path d="M0 1040 q300 -60 620 -6 q300 44 580 -10" stroke="#fff" stroke-opacity=".12" stroke-width="3" fill="none"/>
  ${morning ? '' : `<rect width="${W}" height="${H}" fill="#050818" opacity="${lamp ? 0.08 : 0.34}"/>`}
  `, `bg-room tone-${tone}`);
}

// ---------------------------------------------------------------- 便利店
function store() {
  const far = skyline({ seed: 5, base: 470, minH: 80, maxH: 260, fill: '#0d1638', win: '#ffd28a', lit: 0.2, cell: 13 });
  const r = rng(404);
  const cols = ['#e8506a', '#2f67c8', '#f0b23c', '#58c8a0', '#f29bb5', '#ffffff', '#8a6ad8'];
  let shelves = '';
  for (let row = 0; row < 4; row++) {
    const y = 560 + row * 62;
    shelves += `<rect x="300" y="${y + 40}" width="330" height="5" fill="#b89c6a" opacity=".7"/>`;
    for (let x = 304; x < 624; x += 13) {
      const h = 18 + r() * 20;
      shelves += `<rect x="${x}" y="${(y + 40 - h).toFixed(1)}" width="10" height="${h.toFixed(1)}" fill="${cols[Math.floor(r() * cols.length)]}" opacity=".78"/>`;
    }
  }
  // 冷柜：最下面一排是粉色的小盒子
  let fridge = '';
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 9; i++) {
      const c = row === 3 ? '#f29bb5' : cols[Math.floor(r() * 4)];
      fridge += `<rect x="${786 + i * 15}" y="${566 + row * 60}" width="11" height="36" rx="2" fill="${c}" opacity="${row === 3 ? 0.95 : 0.7}"/>`;
    }
  }
  return svg(`
  <defs>${blurDefs}${grad('ss', [[0, '#050814'], [1, '#18295a']])}${grad('sg', [[0, '#fff7dc'], [1, '#ffe6a6']])}
    ${grad('sp', [[0, '#fff0bf', 0.5], [1, '#fff0bf', 0]])}</defs>
  <rect width="${W}" height="${H}" fill="url(#ss)"/>
  ${crescent(420, 190, 26, '#f1e6bd', '#070c1e')}
  <g class="pan-far">${far}</g>
  <!-- 店上方的旧楼 -->
  <rect x="170" y="250" width="860" height="250" fill="#0b1230"/>
  <g fill="#ffd28a"><rect x="250" y="300" width="50" height="64" opacity=".5"/><rect x="560" y="300" width="50" height="64" opacity=".12"/><rect x="860" y="300" width="50" height="64" opacity=".75"/></g>
  <g fill="#111a40"><rect x="330" y="300" width="50" height="64"/><rect x="480" y="300" width="50" height="64"/><rect x="700" y="300" width="50" height="64"/><rect x="780" y="300" width="50" height="64"/></g>
  <path d="M0 230 Q400 290 700 236 T1200 250" stroke="#070b1c" stroke-width="2.5" fill="none"/>
  <!-- 招牌：自创店名 -->
  <rect x="200" y="446" width="800" height="76" fill="#f7f9ff"/>
  <rect x="200" y="446" width="800" height="12" fill="#2f67c8"/><rect x="200" y="510" width="800" height="12" fill="#f0b23c"/>
  ${crescent(262, 484, 17, '#2f67c8', '#f7f9ff')}
  <text x="296" y="497" font-family="'Hiragino Sans','PingFang SC','Noto Sans SC',sans-serif" font-size="34" font-weight="700" fill="#1d3f86" letter-spacing="6">夜町</text>
  <text x="408" y="495" font-family="Helvetica,Arial,sans-serif" font-size="24" font-weight="700" fill="#1d3f86" letter-spacing="5">YORUMACHI MART</text>
  ${glow(600, 484, 190, '#dfe9ff', 0.22, 'L')}
  <!-- 店面玻璃 -->
  <rect x="200" y="522" width="800" height="330" fill="url(#sg)"/>
  ${shelves}
  <rect x="770" y="548" width="170" height="262" fill="#eaf6ff"/>${fridge}
  <g fill="#b9d8f2" opacity=".8"><rect x="770" y="606" width="170" height="4"/><rect x="770" y="666" width="170" height="4"/><rect x="770" y="726" width="170" height="4"/></g>
  <!-- 自动门与窗框 -->
  <g fill="#27325c"><rect x="200" y="522" width="10" height="330"/><rect x="990" y="522" width="10" height="330"/><rect x="286" y="522" width="6" height="330"/><rect x="960" y="522" width="6" height="330"/></g>
  <g fill="#27325c"><rect x="640" y="540" width="6" height="312"/><rect x="700" y="540" width="6" height="312"/><rect x="758" y="540" width="6" height="312"/><rect x="640" y="540" width="124" height="6"/></g>
  <rect x="646" y="546" width="54" height="306" fill="#fff" opacity=".22"/><rect x="706" y="546" width="52" height="306" fill="#fff" opacity=".14"/>
  <rect x="656" y="640" width="34" height="42" rx="3" fill="#fff" opacity=".85"/><circle cx="673" cy="655" r="7" fill="none" stroke="#e8506a" stroke-width="2.5"/><path d="M668 650 l10 10" stroke="#e8506a" stroke-width="2.5"/>
  <!-- 海报 -->
  <rect x="222" y="560" width="52" height="70" fill="#f29bb5" opacity=".85"/><rect x="222" y="644" width="52" height="70" fill="#58c8a0" opacity=".8"/>
  <!-- 人行道与光 -->
  <rect x="0" y="852" width="${W}" height="348" fill="#0b1126"/>
  <polygon points="200,852 1000,852 1150,1200 50,1200" fill="url(#sp)"/>
  <rect x="0" y="852" width="${W}" height="5" fill="#fff" opacity=".2"/>
  <!-- 垃圾桶与自行车 -->
  <g fill="#1b2548"><rect x="1010" y="772" width="44" height="80" rx="4"/><rect x="1060" y="772" width="44" height="80" rx="4"/></g><g fill="#2f67c8"><rect x="1018" y="786" width="28" height="6"/></g><g fill="#e8506a"><rect x="1068" y="786" width="28" height="6"/></g>
  <g stroke="#0a0f22" stroke-width="5" fill="none"><circle cx="82" cy="826" r="34"/><circle cx="168" cy="826" r="34"/><path d="M82 826 l34 -52 h44 l8 52 M116 774 l-8 -16 h-16 M160 774 l4 -22 h18"/></g>
  ${glow(600, 690, 260, '#ffe9b0', 0.2, 'L')}
  `, 'bg-store');
}

// ---------------------------------------------------------------- 河边
function river() {
  const far = skyline({ seed: 31, base: 648, minH: 30, maxH: 150, minW: 30, maxW: 80, fill: '#0c1536', win: '#ffd28a', lit: 0.22, cell: 10 });
  const r = rng(909);
  let ripples = '';
  for (let i = 0; i < 90; i++) {
    const y = 660 + r() * 230;
    const x = r() * W;
    const w = 10 + r() * 46;
    const warm = r() < 0.4;
    ripples += `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${w.toFixed(0)}" height="2" rx="1" fill="${warm ? '#ffd28a' : '#9fb8ff'}" opacity="${(0.1 + r() * 0.3).toFixed(2)}"/>`;
  }
  let moonpath = '';
  for (let i = 0; i < 16; i++) {
    const y = 664 + i * 13;
    const w = 20 + r() * (30 + i * 5);
    moonpath += `<rect x="${(470 - w / 2 + (r() - 0.5) * 16).toFixed(0)}" y="${y}" width="${w.toFixed(0)}" height="3" rx="1.5" fill="#f1e6bd" opacity="${(0.55 - i * 0.025).toFixed(2)}"/>`;
  }
  // 铁桥
  let truss = '';
  for (let x = 560; x < 1240; x += 68) truss += `<path d="M${x} 600 l34 -58 l34 58" />`;
  const lamp = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-3" y="-200" width="6" height="200" fill="#070b1c"/><path d="M0 -200 q0 -22 30 -22" stroke="#070b1c" stroke-width="6" fill="none"/><ellipse cx="36" cy="-218" rx="13" ry="6" fill="#fff0c4"/><circle cx="36" cy="-214" r="46" fill="#ffe2a0" opacity=".5" filter="url(#blur)"/><ellipse cx="30" cy="6" rx="110" ry="20" fill="#ffe2a0" opacity=".12"/></g>`;
  let stars = '';
  for (let i = 0; i < 50; i++) stars += `<circle class="${i % 5 === 0 ? 'twinkle' : ''}" cx="${(r() * W).toFixed(0)}" cy="${(r() * 500).toFixed(0)}" r="${(0.6 + r() * 1.3).toFixed(1)}" fill="#dfe8ff" opacity="${(0.2 + r() * 0.5).toFixed(2)}"/>`;
  return svg(`
  <defs>${blurDefs}${grad('vs', [[0, '#040714'], [0.55, '#0c1a40'], [1, '#213a72']])}${grad('vw', [[0, '#16285a'], [1, '#070c1e']])}</defs>
  <rect width="${W}" height="${H}" fill="url(#vs)"/>
  ${stars}
  ${glow(470, 290, 90, '#f1e6bd', 0.22, 'L')}${crescent(470, 290, 44, '#f4eac6', '#07102a')}
  <g class="pan-far">${far}</g>
  <!-- 河面 -->
  <rect x="0" y="648" width="${W}" height="260" fill="url(#vw)"/>
  ${ripples}${moonpath}
  <!-- 铁桥 -->
  <g class="pan-mid"><g stroke="#070b1c" stroke-width="5" fill="none">${truss}</g>
    <rect x="540" y="540" width="700" height="5" fill="#070b1c"/><rect x="540" y="598" width="700" height="12" fill="#070b1c"/>
    <rect x="640" y="610" width="26" height="90" fill="#080d20"/><rect x="900" y="610" width="26" height="90" fill="#080d20"/>
    <g class="train-far"><rect x="0" y="584" width="150" height="13" rx="3" fill="#0a1026"/><g fill="#ffe6a8"><rect x="8" y="587" width="14" height="6"/><rect x="28" y="587" width="14" height="6"/><rect x="48" y="587" width="14" height="6"/><rect x="68" y="587" width="14" height="6"/><rect x="88" y="587" width="14" height="6"/><rect x="108" y="587" width="14" height="6"/><rect x="128" y="587" width="14" height="6"/></g></g>
  </g>
  <!-- 堤岸与步道 -->
  <path d="M0 880 q400 -30 1200 20 v300 h-1200z" fill="#0a1024"/>
  <path d="M0 960 q500 -50 1200 -10 v250 h-1200z" fill="#0d1430"/>
  <path d="M-20 1010 q520 -70 1240 -40" stroke="#27345f" stroke-width="3" fill="none" opacity=".7"/>
  ${lamp(250, 990, 1.25)}${lamp(790, 930, 0.72)}${lamp(1010, 912, 0.45)}
  <!-- 水泥台阶 -->
  <g fill="#182248"><rect x="380" y="1040" width="460" height="22"/><rect x="350" y="1062" width="520" height="24"/><rect x="320" y="1086" width="580" height="114"/></g>
  <g fill="#fff" opacity=".07"><rect x="380" y="1040" width="460" height="3"/><rect x="350" y="1062" width="520" height="3"/><rect x="320" y="1086" width="580" height="3"/></g>
  <!-- 草 -->
  <g stroke="#0f1a3a" stroke-width="4" stroke-linecap="round" class="sway">
    ${Array.from({ length: 34 }, (_, i) => { const x = 20 + i * 36 + r() * 16; const y = 1000 - Math.sin(i / 6) * 14 + (x > 330 && x < 890 ? 60 : 0); return `<path d="M${x.toFixed(0)} ${y.toFixed(0)} q${(r() * 10 - 5).toFixed(0)} -18 ${(r() * 14 - 7).toFixed(0)} -${(22 + r() * 18).toFixed(0)}"/>`; }).join('')}
  </g>
  `, 'bg-river');
}

// ---------------------------------------------------------------- 电车
function train() {
  const r = rng(77);
  let lights = '';
  for (let i = 0; i < 46; i++) {
    const x = r() * 2400;
    const y = 400 + r() * 250;
    const warm = r() < 0.6;
    const w = 6 + r() * 26;
    lights += `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${w.toFixed(0)}" height="${(2 + r() * 4).toFixed(1)}" rx="2" fill="${warm ? '#ffd28a' : '#9fc4ff'}" opacity="${(0.3 + r() * 0.6).toFixed(2)}"/>`;
  }
  const win = (x) => `<rect x="${x}" y="380" width="250" height="300" rx="14" fill="#060a1a"/>`;
  let straps = '';
  for (let i = 0; i < 9; i++) {
    const x = 150 + i * 112;
    straps += `<g class="strap" style="animation-delay:${(-i * 0.37).toFixed(2)}s" transform-origin="${x} 300"><rect x="${x - 2}" y="300" width="4" height="64" fill="#cfd6ea" opacity=".7"/><path d="M${x - 16} 364 h32 l-6 30 h-20z" fill="none" stroke="#e8ecf8" stroke-width="5" opacity=".85" stroke-linejoin="round"/></g>`;
  }
  return svg(`
  <defs>${blurDefs}${grad('tw', [[0, '#27335e'], [1, '#141c3e']])}${grad('tseat', [[0, '#2c5d86'], [1, '#17395a']])}${grad('tf', [[0, '#1a2140'], [1, '#090d1e']])}
    <clipPath id="twin"><rect x="140" y="380" width="250" height="300" rx="14"/><rect x="475" y="380" width="250" height="300" rx="14"/><rect x="810" y="380" width="250" height="300" rx="14"/></clipPath></defs>
  <rect width="${W}" height="${H}" fill="url(#tw)"/>
  <!-- 顶灯 -->
  <rect x="0" y="0" width="${W}" height="250" fill="#1b2548"/>
  <rect x="120" y="214" width="420" height="14" rx="7" fill="#f4f8ff"/><rect x="660" y="214" width="420" height="14" rx="7" fill="#f4f8ff"/>
  ${glow(330, 228, 150, '#dbe7ff', 0.3, 'L')}${glow(870, 228, 150, '#dbe7ff', 0.3, 'L')}
  <!-- 车内广告位（抽象色块） -->
  <g opacity=".8"><rect x="140" y="262" width="150" height="34" fill="#e06a8c"/><rect x="300" y="262" width="150" height="34" fill="#f1e6bd"/><rect x="460" y="262" width="150" height="34" fill="#2f67c8"/><rect x="620" y="262" width="150" height="34" fill="#f1e6bd"/><rect x="780" y="262" width="150" height="34" fill="#58c8a0"/><rect x="940" y="262" width="120" height="34" fill="#f0b23c"/></g>
  <!-- 吊环 -->
  <rect x="80" y="296" width="1040" height="6" rx="3" fill="#cfd6ea" opacity=".8"/>
  ${straps}
  <!-- 车窗与窗外流过的灯 -->
  ${win(140)}${win(475)}${win(810)}
  <g clip-path="url(#twin)"><g class="train-lights">${lights}</g>
    <rect x="140" y="380" width="920" height="300" fill="#8fb0ff" opacity=".04"/>
    <polygon points="170,380 230,380 150,680 140,680 140,480" fill="#fff" opacity=".05"/><polygon points="840,380 900,380 820,680 810,680" fill="#fff" opacity=".05"/></g>
  <g fill="none" stroke="#3a4878" stroke-width="6"><rect x="140" y="380" width="250" height="300" rx="14"/><rect x="475" y="380" width="250" height="300" rx="14"/><rect x="810" y="380" width="250" height="300" rx="14"/></g>
  <!-- 座椅 -->
  <rect x="100" y="700" width="1000" height="36" rx="10" fill="#3a74a0"/>
  <rect x="90" y="730" width="1020" height="130" rx="16" fill="url(#tseat)"/>
  <g fill="#0f2a44" opacity=".55"><rect x="342" y="734" width="4" height="122"/><rect x="598" y="734" width="4" height="122"/><rect x="854" y="734" width="4" height="122"/></g>
  <rect x="90" y="850" width="1020" height="26" fill="#111936"/>
  <!-- 扶手杆 -->
  <rect x="84" y="296" width="8" height="580" rx="4" fill="#d6dcee" opacity=".8"/><rect x="1108" y="296" width="8" height="580" rx="4" fill="#d6dcee" opacity=".8"/>
  <!-- 地板 -->
  <rect x="0" y="876" width="${W}" height="324" fill="url(#tf)"/>
  <polygon points="200,876 520,876 440,1200 40,1200" fill="#dbe7ff" opacity=".05"/><polygon points="700,876 1020,876 1180,1200 780,1200" fill="#dbe7ff" opacity=".05"/>
  `, 'bg-train');
}

// ---------------------------------------------------------------- 契约之间
function voidSpace() {
  const r = rng(1234);
  let motes = '';
  for (let i = 0; i < 70; i++) motes += `<circle class="${i % 3 === 0 ? 'twinkle' : 'drift'}" style="animation-delay:${(-r() * 6).toFixed(1)}s" cx="${(r() * W).toFixed(0)}" cy="${(120 + r() * 900).toFixed(0)}" r="${(0.8 + r() * 2.2).toFixed(1)}" fill="#cfe0ff" opacity="${(0.15 + r() * 0.55).toFixed(2)}"/>`;
  let rip = '';
  for (let i = 0; i < 6; i++) rip += `<ellipse class="ripple" style="animation-delay:${-i * 1.1}s" cx="600" cy="900" rx="${90 + i * 90}" ry="${12 + i * 12}" fill="none" stroke="#9fc0ff" stroke-width="1.6" opacity="${0.4 - i * 0.055}"/>`;
  return svg(`
  <defs>${blurDefs}${grad('os', [[0, '#02040e'], [0.6, '#0a1640'], [1, '#1b3a86']])}${grad('ow', [[0, '#1b3a86', 0.9], [1, '#040816']])}</defs>
  <rect width="${W}" height="${H}" fill="url(#os)"/>
  ${glow(600, 380, 230, '#8fb4ff', 0.2, 'L')}
  <g class="moon-breathe">${crescent(600, 380, 190, '#eef2ff', '#081233', 0.34)}</g>
  ${motes}
  <rect x="0" y="820" width="${W}" height="380" fill="url(#ow)"/>
  <g opacity=".35" transform="translate(0 1640) scale(1 -1)">${crescent(600, 660, 150, '#cfe0ff', '#12296a', 0.34)}</g>
  <rect x="0" y="820" width="${W}" height="2" fill="#cfe0ff" opacity=".35"/>
  ${rip}
  `, 'bg-void');
}

// ---------------------------------------------------------------- 标题
function title() {
  const far = skyline({ seed: 3, base: 900, minH: 120, maxH: 460, fill: '#0c1536', win: '#ffd28a', lit: 0.2, cell: 13 });
  const mid = skyline({ seed: 9, base: 980, minH: 80, maxH: 300, minW: 80, maxW: 170, fill: '#080e26', win: '#ffd9a0', lit: 0.26, cell: 19 });
  return svg(`
  <defs>${blurDefs}${grad('ts', [[0, '#03050f'], [0.5, '#0b173c'], [1, '#27407e']])}</defs>
  <rect width="${W}" height="${H}" fill="url(#ts)"/>
  ${glow(600, 330, 170, '#9fc0ff', 0.2, 'L')}
  <g class="moon-breathe">${crescent(600, 330, 120, '#f2ead0', '#081230', 0.4)}</g>
  <g class="pan-far">${far}</g><g class="pan-mid">${mid}</g>
  <!-- 屋顶边缘 -->
  <rect x="0" y="1030" width="${W}" height="170" fill="#040715"/><rect x="0" y="1030" width="${W}" height="4" fill="#8fa6dc" opacity=".3"/>
  <rect x="150" y="960" width="8" height="70" fill="#040715"/><rect x="100" y="956" width="110" height="6" fill="#040715"/>
  <!-- 看月亮的黑猫 -->
  <g transform="translate(640 1034)" fill="#040715"><path d="M-30 0 q-10 -52 14 -70 q-4 -16 -2 -28 l12 12 q8 -3 16 0 l12 -12 q3 14 -3 28 q22 22 12 70z"/><path d="M30 -6 q40 4 44 -26 q0 -10 -8 -8 q4 22 -36 22z"/></g>
  <circle cx="651" cy="950" r="1.8" fill="#f1e6bd"/>
  `, 'bg-title');
}

const BUILDERS = { crossing, room, store, river, train, void: voidSpace, title, black: () => svg(`<rect width="${W}" height="${H}" fill="#02030a"/>`, 'bg-black') };

export function background(id, opts = {}) {
  const fn = BUILDERS[id];
  if (!fn) throw new Error(`未知背景：${id}`);
  return fn(opts);
}

export const BACKGROUND_IDS = Object.keys(BUILDERS);
