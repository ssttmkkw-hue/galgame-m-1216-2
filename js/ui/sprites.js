// 玛格丽特立绘（过渡版，纯 SVG）。
// 统一设计：黑猫左眼的月牙白毛 ＝ 魔女左眼下的月牙纹 ＝ 帽带上的月牙徽。
// 「左眼」指她自己的左眼，即画面右侧。金色竖瞳两种形态通用。
// 表情：neutral flat wide away soft closed smug fluster sad sleepy
// 换成正式立绘时不需要改这里，见 js/ui/assets.config.js。

const GOLD = '#f0cf6a';
const MOON = '#f3e8bf';
const FUR = '#0b0d1c';
const RIM = '#8ea8ff';

// ------------------------------------------------------------------ 黑猫
function catEye(cx, cy, face, side, k = 1) {
  // side: -1 画面左眼, 1 画面右眼（她的左眼）。用不同的眼形表达表情，瞳孔裁在眼形之内。
  const wrap = (inner) => `<g transform="translate(${cx} ${cy}) scale(${k})">${inner}</g>`;
  if (face === 'closed') return wrap(`<path d="M-13 0 Q0 10 13 0" fill="none" stroke="${GOLD}" stroke-width="3.2" stroke-linecap="round"/>`);
  if (face === 'sleepy') return wrap(`<path d="M-13 2 Q0 7 13 2" fill="none" stroke="${GOLD}" stroke-width="3.2" stroke-linecap="round"/>`);
  const shapes = {
    neutral: 'M-15 1 Q-2 -15 15 -1 Q2 13 -15 1Z',
    away: 'M-15 1 Q-2 -15 15 -1 Q2 13 -15 1Z',
    flat: 'M-15 -2 H15 Q3 12 -15 1Z',
    smug: side < 0 ? 'M-15 -1 L15 -5 Q3 12 -15 1Z' : 'M-15 -5 L15 -1 Q3 12 -15 1Z',
    soft: 'M-15 -1 Q0 -9 15 -1 Q2 12 -15 1Z',
    sad: side < 0 ? 'M-15 2 L15 -7 Q4 12 -15 2Z' : 'M-15 -7 L15 2 Q-4 12 -15 -7Z',
  };
  const wide = face === 'wide' || face === 'fluster';
  let px = 0; let prx = 3.2; let pry = 9;
  if (face === 'wide') { prx = 8.5; pry = 9.5; }
  if (face === 'fluster') { prx = 5; pry = 7; }
  if (face === 'away') { px = 6; prx = 2.8; }
  if (face === 'soft') { prx = 5.5; pry = 8; }
  if (face === 'smug') { px = -2 * side; }
  const id = `ce${Math.round(cx)}`;
  const shape = wide ? '<ellipse cx="0" cy="0" rx="14" ry="13.5"/>' : `<path d="${shapes[face] || shapes.neutral}"/>`;
  return wrap(`<clipPath id="${id}">${shape}</clipPath><g fill="${GOLD}">${shape}</g>
    <g clip-path="url(#${id})"><ellipse cx="${px}" cy="0" rx="${prx}" ry="${pry}" fill="#12100a"/>
    <circle cx="${px - 3.5}" cy="-3" r="2" fill="#fff" opacity=".9"/></g>`);
}

function catSit(face) {
  const earsBack = face === 'fluster' || face === 'sad';
  const earL = earsBack ? 'rotate(-26 122 78)' : face === 'wide' ? 'translate(0 -3)' : '';
  const earR = earsBack ? 'rotate(26 198 78)' : face === 'wide' ? 'translate(0 -3)' : '';
  const tailCls = face === 'smug' || face === 'soft' ? 'tail tail-happy' : face === 'fluster' || face === 'wide' ? 'tail tail-quick' : 'tail';
  const blush = face === 'fluster'
    ? `<g stroke="#f29bb5" stroke-width="2.4" stroke-linecap="round" opacity=".85"><path d="M116 130 l5 -6 M125 131 l5 -6 M190 131 l5 -6 M199 130 l5 -6"/></g>` : '';
  return `<svg class="spr spr-cat" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 360" aria-hidden="true">
  <defs>
    <linearGradient id="cf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1a2046"/><stop offset=".45" stop-color="${FUR}"/><stop offset="1" stop-color="#06070f"/></linearGradient>
    <radialGradient id="cg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".5"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
  </defs>
  <ellipse cx="160" cy="330" rx="120" ry="16" fill="url(#cg)"/>
  <g class="${tailCls}"><path d="M214 312 C 290 322, 304 262, 282 232" fill="none" stroke="${FUR}" stroke-width="21" stroke-linecap="round"/>
    <path d="M214 312 C 290 322, 304 262, 282 232" fill="none" stroke="${RIM}" stroke-width="1.6" stroke-linecap="round" opacity=".35" transform="translate(5 -3)"/></g>
  <g class="breathe">
    <path d="M116 152 C 80 206, 66 276, 86 322 Q 160 340 234 322 C 254 276, 240 206, 204 152 Z" fill="url(#cf)" stroke="${RIM}" stroke-opacity=".28" stroke-width="1.6"/>
    <path d="M144 258 v62 M176 258 v62" stroke="${RIM}" stroke-opacity=".16" stroke-width="2" stroke-linecap="round"/>
    <path d="M132 318 q14 -12 28 0 q14 -12 28 0" stroke="${RIM}" stroke-opacity=".22" stroke-width="1.6" fill="none"/>
    <g transform="${earL}"><path d="M102 92 L110 24 L152 66 Z" fill="${FUR}" stroke="${RIM}" stroke-opacity=".3" stroke-width="1.6"/><path d="M113 78 L116 44 L138 68 Z" fill="#2a2247" opacity=".9"/></g>
    <g transform="${earR}"><path d="M218 92 L210 24 L168 66 Z" fill="${FUR}" stroke="${RIM}" stroke-opacity=".3" stroke-width="1.6"/><path d="M207 78 L204 44 L182 68 Z" fill="#2a2247" opacity=".9"/></g>
    <ellipse cx="160" cy="112" rx="64" ry="55" fill="url(#cf)" stroke="${RIM}" stroke-opacity=".28" stroke-width="1.6"/>
    <!-- 月牙白毛：绕着她的左眼 -->
    <path d="M182 80 C 226 80, 232 138, 188 142 C 212 132, 212 92, 182 80 Z" fill="#f7f9ff"/>
    ${catEye(134, 110, face, -1)}${catEye(184, 110, face, 1)}
    <path d="M155 127 h10 l-5 6z" fill="#6d5a7a"/>
    <path d="M160 133 q-6 7 -12 2 M160 133 q6 7 12 2" stroke="#3a3350" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <g stroke="#cfd8ff" stroke-width="1.1" stroke-linecap="round" opacity=".45"><path d="M118 128 l-42 -8 M118 134 l-44 4 M202 128 l42 -8 M202 134 l44 4"/></g>
    ${blush}
  </g></svg>`;
}

function catCurl(face) {
  const f = ['soft', 'sad', 'neutral', 'away', 'flat'].includes(face) ? face : 'closed';
  const eye = (cx, cy, side) => catEye(cx, cy, f, side, 0.82);
  return `<svg class="spr spr-cat spr-curl" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 240" aria-hidden="true">
  <defs><linearGradient id="kf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1c2248"/><stop offset=".5" stop-color="${FUR}"/><stop offset="1" stop-color="#06070f"/></linearGradient>
  <radialGradient id="kg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".5"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>
  <ellipse cx="190" cy="212" rx="170" ry="18" fill="url(#kg)"/>
  <g class="breathe-slow">
    <ellipse cx="200" cy="150" rx="152" ry="64" fill="url(#kf)" stroke="${RIM}" stroke-opacity=".28" stroke-width="1.6"/>
    <path d="M330 176 C 300 222, 170 222, 96 196" fill="none" stroke="${FUR}" stroke-width="22" stroke-linecap="round"/>
    <path d="M330 170 C 300 212, 170 212, 100 188" fill="none" stroke="${RIM}" stroke-opacity=".25" stroke-width="1.4" stroke-linecap="round"/>
    <g transform="rotate(-8 104 138)">
      <path d="M58 122 L60 66 L98 98 Z" fill="${FUR}" stroke="${RIM}" stroke-opacity=".3" stroke-width="1.5"/><path d="M150 122 L148 66 L110 98 Z" fill="${FUR}" stroke="${RIM}" stroke-opacity=".3" stroke-width="1.5"/>
      <ellipse cx="104" cy="140" rx="54" ry="46" fill="url(#kf)" stroke="${RIM}" stroke-opacity=".28" stroke-width="1.5"/>
      <path d="M122 114 C 158 114, 162 162, 126 166 C 146 156, 146 124, 122 114 Z" fill="#f7f9ff"/>
      ${eye(84, 140, -1)}${eye(124, 140, 1)}
      <path d="M100 153 h8 l-4 5z" fill="#6d5a7a"/>
    </g>
  </g>
  ${face === 'sleepy' || face === 'closed' ? `<g class="zzz" fill="${MOON}" opacity=".7" font-family="Georgia,serif" font-style="italic"><text x="176" y="74" font-size="20">z</text><text x="196" y="52" font-size="15">z</text></g>` : ''}
  </svg>`;
}

// ------------------------------------------------------------------ 魔女
function witchEye(cx, cy, face, side) {
  const g = (inner) => `<g transform="translate(${cx} ${cy}) scale(1.3)">${inner}</g>`;
  if (face === 'closed' || face === 'sleepy') {
    return g(`<path d="M-15 1 Q0 9 15 1" fill="none" stroke="#2a2444" stroke-width="3" stroke-linecap="round"/><path d="M${12 * side} 3 l${5 * side} 3" stroke="#2a2444" stroke-width="2" stroke-linecap="round"/>`);
  }
  const wide = face === 'wide' || face === 'fluster';
  const h = wide ? 12 : 9.5;
  let ix = 0;
  if (face === 'away') ix = 5;
  if (face === 'smug') ix = -1.5;
  const iris = `<circle cx="${ix}" cy="${wide ? 0 : 0.5}" r="${wide ? 8 : 8.4}" fill="${GOLD}"/><circle cx="${ix}" cy="0.5" r="8.4" fill="none" stroke="#b78a2a" stroke-width="1.4" opacity=".7"/>
    <ellipse cx="${ix}" cy="0.5" rx="${wide ? 2 : 2.6}" ry="${wide ? 4 : 5.6}" fill="#1a140a"/><circle cx="${ix - 3}" cy="-3" r="2.1" fill="#fff"/>`;
  const clip = `M-16 0 Q-2 ${-h - 3} 16 ${-1} Q2 ${h} -16 0Z`;
  const id = `we${cx}`;
  let lidY = -h - 6;
  if (face === 'flat') lidY = -2.5;
  if (face === 'smug') lidY = -3.5;
  if (face === 'soft') lidY = -4.5;
  if (face === 'sad') lidY = -4;
  const lowered = lidY > -h;
  const lidLine = lowered
    ? `<path d="M-16 ${lidY + 1.5} Q0 ${lidY - (face === 'soft' ? 3 : 0.5)} 16 ${lidY + (face === 'sad' ? (side > 0 ? 3 : -1) : 0.5)}" fill="none" stroke="#231d3c" stroke-width="3.2" stroke-linecap="round"/>`
    : `<path d="M-17 0 Q-2 ${-h - 4} 16 ${-2}" fill="none" stroke="#231d3c" stroke-width="3.2" stroke-linecap="round"/>`;
  return g(`<clipPath id="${id}"><path d="${clip}"/></clipPath>
    <path d="${clip}" fill="#fdfbff"/>
    <g clip-path="url(#${id})">${iris}${lowered ? `<rect x="-18" y="-20" width="36" height="${20 + lidY}" fill="#f4e6e4"/>` : ''}
      <rect x="-18" y="-20" width="36" height="${wide ? 10 : 13}" fill="#3a3560" opacity=".16"/></g>
    ${lidLine}<path d="M${15 * side} ${lowered ? lidY + 1 : -2} l${5 * side} -3" stroke="#231d3c" stroke-width="2" stroke-linecap="round"/>
    <path d="M-12 ${h * 0.55} Q0 ${h + 1.5} 12 ${h * 0.5}" fill="none" stroke="#c9a9ae" stroke-width="1.2" opacity=".7"/>`);
}

function witch(face) {
  const hatDown = face === 'fluster';
  const mouths = {
    neutral: '<path d="M272 357 q8 2.5 16 0" />',
    flat: '<path d="M271 357 h18" />',
    wide: '<ellipse cx="280" cy="358" rx="4.2" ry="5" fill="#b9727e" stroke="none"/>',
    away: '<path d="M274 357 q7 1.5 13 -1" />',
    soft: '<path d="M270 355 q10 7 20 0" />',
    closed: '<path d="M272 356 q8 4 16 0" />',
    smug: '<path d="M270 357 q10 4 19 -3" />',
    fluster: '<path d="M270 358 q4 -4 7 0 q3 4 7 0 q3 -3 6 0" />',
    sad: '<path d="M272 359 q8 -4 16 0" />',
    sleepy: '<path d="M274 357 q6 2 12 0" />',
  };
  const brow = {
    neutral: ['M236 283 q16 -6 32 -1', 'M292 282 q16 -5 32 1'],
    flat: ['M236 284 h32', 'M292 284 h32'],
    wide: ['M236 276 q16 -8 32 -3', 'M292 273 q16 -5 32 3'],
    away: ['M236 283 q16 -6 32 -1', 'M292 280 q16 -4 32 3'],
    soft: ['M236 282 q16 -7 32 0', 'M292 282 q16 -7 32 0'],
    closed: ['M236 283 q16 -5 32 0', 'M292 283 q16 -5 32 0'],
    smug: ['M236 284 q16 -3 32 -4', 'M292 278 q16 -6 32 1'],
    fluster: ['M238 280 q14 -2 30 4', 'M292 284 q16 -6 30 -4'],
    sad: ['M238 278 q14 0 30 7', 'M292 285 q16 -7 30 -7'],
    sleepy: ['M236 284 q16 -4 32 0', 'M292 284 q16 -4 32 0'],
  }[face] || ['M236 283 q16 -6 32 -1', 'M292 282 q16 -5 32 1'];
  const blush = face === 'fluster' ? 0.6 : face === 'soft' ? 0.22 : face === 'away' ? 0.12 : 0;
  const phases = [0.85, 0.55, 0, -0.55, -0.85];
  const hem = (x, flip) => phases.map((p, i) => {
    const y = 610 + i * 70;
    const xx = x + (flip ? -1 : 1) * i * 5.5;
    return `<circle cx="${xx}" cy="${y}" r="7" fill="${MOON}" opacity=".85"/>${p !== 0 ? `<circle cx="${xx + p * 9}" cy="${y}" r="7.4" fill="#15173c"/>` : ''}`;
  }).join('');
  return `<svg class="spr spr-witch" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 980" aria-hidden="true">
  <defs>
    <linearGradient id="wh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#e9edff"/><stop offset="1" stop-color="#b9c4ee"/></linearGradient>
    <linearGradient id="whb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3e8fb"/><stop offset=".6" stop-color="#c9d2f4"/><stop offset="1" stop-color="#97a5dc"/></linearGradient>
    <linearGradient id="wc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#262a66"/><stop offset=".5" stop-color="#15173c"/><stop offset="1" stop-color="#080919"/></linearGradient>
    <linearGradient id="wd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c1f52"/><stop offset="1" stop-color="#0a0b20"/></linearGradient>
    <linearGradient id="wt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2b2f72"/><stop offset=".5" stop-color="#15173c"/><stop offset="1" stop-color="#07081a"/></linearGradient>
    <linearGradient id="ws" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b1a44" stop-opacity=".5"/><stop offset="1" stop-color="#1b1a44" stop-opacity="0"/></linearGradient>
    <radialGradient id="wg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#bcd0ff" stop-opacity=".5"/><stop offset="1" stop-color="#bcd0ff" stop-opacity="0"/></radialGradient>
    <clipPath id="wface"><path d="M222 284 C 222 226, 338 226, 338 284 C 338 344, 312 388, 280 398 C 248 388, 222 344, 222 284 Z"/></clipPath>
  </defs>
  <ellipse cx="280" cy="420" rx="270" ry="400" fill="url(#wg)" class="aura"/>
  <!-- 后发 -->
  <g class="hair-sway"><path d="M176 236 C 104 380, 96 600, 142 820 C 158 760, 170 720, 174 690 C 178 740, 188 780, 204 806 C 206 700, 214 620, 226 560 L 334 560 C 346 620, 354 700, 356 806 C 372 780, 382 740, 386 690 C 390 720, 402 760, 418 820 C 464 600, 456 380, 384 236 Z" fill="url(#whb)"/>
    <path d="M150 520 C 146 620, 152 720, 164 770 M408 520 C 414 620, 408 720, 396 770 M132 440 C 120 560, 126 680, 140 760 M428 440 C 440 560, 434 680, 420 760 M190 470 C 186 580, 192 700, 202 780 M370 470 C 374 580, 368 700, 358 780" stroke="#8f9dd8" stroke-width="2" fill="none" opacity=".55"/></g>
  <!-- 斗篷与衣裙 -->
  <g class="breathe">
  <path d="M198 424 C 142 446, 110 540, 84 980 L 476 980 C 450 540, 418 446, 362 424 C 330 406, 230 406, 198 424 Z" fill="url(#wc)"/>
  <path d="M246 432 L 226 980 L 334 980 L 314 432 Z" fill="url(#wd)"/>
  <path d="M246 432 L 226 980 M314 432 L 334 980" stroke="#d9b95a" stroke-width="2.2" opacity=".75" fill="none"/>
  ${hem(214, true)}${hem(346, false)}
  <path d="M84 980 C 110 540, 142 446, 198 424" stroke="${RIM}" stroke-opacity=".3" stroke-width="2" fill="none"/>
  <path d="M476 980 C 450 540, 418 446, 362 424" stroke="${RIM}" stroke-opacity=".18" stroke-width="2" fill="none"/>
  <!-- 颈与高领 -->
  <path d="M262 380 h36 v52 q-18 12 -36 0z" fill="#ecd9d9"/>
  <path d="M262 380 h36 v18 q-18 10 -36 0z" fill="#b99aa6" opacity=".45"/>
  <path d="M228 426 L 250 388 L 280 440 Z" fill="#20235a"/><path d="M332 426 L 310 388 L 280 440 Z" fill="#191b48"/>
  <path d="M228 426 L 250 388 L 280 440 L 310 388 L 332 426" stroke="#d9b95a" stroke-width="2" fill="none" opacity=".8"/>
  <!-- 月牙扣与细链 -->
  <path d="M214 444 q66 44 132 0" stroke="#d9b95a" stroke-width="1.6" fill="none" opacity=".8"/>
  <g transform="translate(280 468)"><circle r="13" fill="#e7cd7a"/><circle cx="5.5" cy="-2" r="11.5" fill="#15173c"/></g>
  </g>
  <!-- 脸 -->
  <path d="M222 284 C 222 226, 338 226, 338 284 C 338 344, 312 388, 280 398 C 248 388, 222 344, 222 284 Z" fill="#f8eeea"/>
  <g clip-path="url(#wface)"><rect x="210" y="226" width="140" height="92" fill="url(#ws)"/>
    <ellipse cx="246" cy="338" rx="14" ry="7.5" fill="#f29bb5" opacity="${blush}"/><ellipse cx="314" cy="338" rx="14" ry="7.5" fill="#f29bb5" opacity="${blush}"/></g>
  ${witchEye(253, 309, face, -1)}${witchEye(307, 309, face, 1)}
  <g transform="translate(0 -3)" stroke="#b9a7c2" stroke-width="2.6" stroke-linecap="round" fill="none" opacity=".85"><path d="${brow[0]}"/><path d="${brow[1]}"/></g>
  <!-- 月牙纹：她的左眼下方 -->
  <g transform="translate(324 334) rotate(24)"><circle r="6.6" fill="#d9b95a"/><circle cx="3.2" cy="-1.4" r="5.8" fill="#f8eeea"/></g>
  <path d="M279 332 q-3 7 1 9" stroke="#d9bfc0" stroke-width="1.6" fill="none" stroke-linecap="round"/>
  <g stroke="#a8606e" stroke-width="2.4" stroke-linecap="round" fill="none">${mouths[face] || mouths.neutral}</g>
  <!-- 刘海与鬓发 -->
  <path d="M212 232 C 210 272, 216 304, 224 328 C 234 304, 240 282, 246 262 C 250 280, 256 292, 263 301 C 268 284, 276 268, 284 256 C 290 276, 298 290, 307 299 C 312 282, 318 268, 323 260 C 328 286, 332 306, 337 328 C 346 300, 350 268, 348 232 Z" fill="#fbfcff"/>
  <path d="M246 262 C 250 280, 256 292, 263 301 M284 256 C 290 276, 298 290, 307 299" stroke="#c5cdf0" stroke-width="1.6" fill="none" opacity=".8"/>
  <path d="M214 250 C 190 330, 192 440, 210 540 C 224 480, 232 410, 230 330 C 228 300, 222 270, 214 250 Z" fill="url(#wh)"/>
  <path d="M346 250 C 370 330, 368 440, 350 540 C 336 480, 328 410, 330 330 C 332 300, 338 270, 346 250 Z" fill="url(#wh)"/>
  <!-- 魔女帽 -->
  <g class="hat" transform="${hatDown ? 'translate(0 24) rotate(-3 280 236)' : ''}">
    <ellipse cx="280" cy="244" rx="212" ry="40" transform="rotate(-5 280 244)" fill="#07081a"/>
    <ellipse cx="280" cy="236" rx="212" ry="40" transform="rotate(-5 280 236)" fill="url(#wt)"/>
    <path d="M70 250 A 212 40 -5 0 1 490 218" stroke="${RIM}" stroke-opacity=".45" stroke-width="2" fill="none"/>
    <path d="M176 232 C 192 156, 232 96, 298 42 C 330 16, 374 22, 388 60 C 368 46, 346 54, 340 84 C 352 130, 372 186, 386 220 C 322 250, 240 252, 176 232 Z" fill="url(#wt)"/>
    <path d="M298 42 C 330 16, 374 22, 388 60" stroke="${RIM}" stroke-opacity=".4" stroke-width="2" fill="none"/>
    <path d="M178 218 C 240 244, 322 242, 382 210 L 386 226 C 322 256, 240 258, 176 236 Z" fill="#3b2c74"/>
    <path d="M178 218 C 240 244, 322 242, 382 210 M176 236 C 240 258, 322 256, 386 226" stroke="#d9b95a" stroke-width="1.6" fill="none" opacity=".85"/>
    <g transform="translate(296 236) rotate(-12)"><circle r="12.5" fill="#f0d98c"/><circle cx="5.4" cy="-2" r="11" fill="#3b2c74"/></g>
    <g class="charm" transform-origin="92 258"><path d="M92 258 v34" stroke="#d9b95a" stroke-width="1.2"/><g transform="translate(92 302)"><circle r="8" fill="#f0d98c"/><circle cx="3.6" cy="-1.4" r="7" fill="#0d1026"/></g></g>
  </g>
  </svg>`;
}

let uid = 0;
/** 给 SVG 内部的 id 加唯一后缀，避免新旧图层同时存在时互相串色 */
export function uniquify(markup) {
  const n = ++uid;
  return markup.replace(/id="([\w-]+)"/g, `id="$1-u${n}"`).replace(/url\(#([\w-]+)\)/g, `url(#$1-u${n})`);
}

export function sprite(form, face = 'neutral', pose = 'sit') {
  if (form === 'witch') return witch(face);
  if (form === 'cat') return pose === 'curl' ? catCurl(face) : catSit(face);
  throw new Error(`未知形态：${form}`);
}
