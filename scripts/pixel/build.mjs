// Draws the pixel pieces of the profile README (hero, buttons, section signs, project cards,
// toolbox, footer) as self-contained SVGs in commit-city's night palette and pixel font, so they
// sit next to the city without a seam. Run: node scripts/pixel/build.mjs  (writes assets/pixel/)
//
// Everything is drawn as rects: an <img> in a README can't load fonts or scripts, but CSS
// animations inside the SVG still run. Each piece has its own dark background, so it reads the
// same on GitHub's light and dark themes.

import { mkdirSync, writeFileSync } from 'node:fs';
import { text, textWidth } from './font.mjs';

const OUT = new URL('../../assets/pixel/', import.meta.url);

// ------------------------------------------------------------------ palette and helpers

const P = {
  sky: ['#070a1c', '#0b1030', '#121846', '#1b1f58', '#262563', '#33296a'],
  gold: '#ffd27a',
  star: '#cfd8ff',
  lilac: '#a9a3e0',
  dim: '#7d76c0',
  panel: '#0b1030',
  edge: '#33296a',
  rule: '#1b1f58',
  black: '#0e0a16',
  pink: '#ff8ad8',
  cyan: '#6ad8ff',
  green: '#9dff7a',
  orange: '#ff8a4a',
  red: '#ff5a6a',
};

/** Cheap repeatable noise in 0..1 (same as commit-city's). */
const hash = (...n) => {
  const v = Math.sin(n.reduce((a, b, i) => a + b * (12.9898 + i * 78.233), 0)) * 43758.5453;
  return v - Math.floor(v);
};
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const rect = (x, y, w, h, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${extra}/>`;

/** A sprite from rows of characters; `pal` maps a character to a colour, anything else is empty. */
function sprite(x, y, rows, pal, { scale = 1, extra = '' } = {}) {
  let out = '';
  rows.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      const col = pal[row[c]];
      if (!col) continue;
      let e = c;
      while (row[e + 1] === row[c]) e++;
      out += rect(x + c * scale, y + r * scale, (e - c + 1) * scale, scale, col);
      c = e;
    }
  });
  return extra ? `<g${extra}>${out}</g>` : out;
}

const MOTION = `
.tw{animation:tw 3s ease-in-out infinite}.t1{animation-delay:-1s}.t2{animation-delay:-2s}.t3{animation-duration:4.5s}
@keyframes tw{0%,100%{opacity:1}50%{opacity:.15}}
.fl{animation:fl 7s steps(1) infinite}.f1{animation-delay:-2.5s}.f2{animation-delay:-5s}
@keyframes fl{0%,100%{opacity:1}40%{opacity:.15}48%{opacity:1}52%{opacity:.15}60%{opacity:1}}
.bk{animation:bk 1.4s steps(1) infinite}@keyframes bk{0%,100%{opacity:1}50%{opacity:0}}
.ta{animation:ta 2s steps(1) infinite}.tb{animation:tb 2s steps(1) infinite}
@keyframes ta{0%,100%{opacity:1}50%{opacity:0}}@keyframes tb{0%,100%{opacity:0}50%{opacity:1}}`;

/** Wraps a drawing in an SVG shown at 2x, with motion switched off for reduced-motion readers. */
function svg(w, h, body, label, css = '') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${h * 2}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" role="img" aria-label="${esc(label)}">
<title>${esc(label)}</title>
<style>${css}
@media (prefers-reduced-motion: reduce){*{animation:none!important}}</style>
${body}
</svg>
`;
}

/** Night sky in bands, the joins dithered like commit-city's. */
function sky(w, y0, y1) {
  const band = Math.ceil((y1 - y0) / P.sky.length);
  let out = `<defs><pattern id="dw" width="2" height="2" patternUnits="userSpaceOnUse"><rect width="1" height="1" fill="#fff"/><rect x="1" y="1" width="1" height="1" fill="#fff"/></pattern><mask id="dm"><rect width="${w}" height="${y1}" fill="url(#dw)"/></mask></defs>`;
  P.sky.forEach((col, i) => (out += rect(0, y0 + i * band, w, band + 1, col)));
  P.sky.slice(1).forEach((col, i) => (out += rect(0, y0 + (i + 1) * band - 2, w, 2, col, ' mask="url(#dm)"')));
  return out;
}

function stars(w, h, n, seed) {
  let out = '';
  for (let i = 0; i < n; i++) {
    const x = Math.floor(hash(i, seed) * w);
    const y = Math.floor(hash(i, seed + 1) ** 1.4 * h);
    const tw = i % 3 === 0 ? ` class="tw t${i % 4}"` : '';
    out += rect(x, y, 1, 1, hash(i, seed + 2) < 0.2 ? '#ffe7b0' : P.star, tw);
  }
  return out;
}

/** Splits `str` into lines no wider than `max` pixels. */
function wrap(str, max) {
  const lines = [];
  let line = '';
  for (const word of str.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (textWidth(next) > max && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

// ------------------------------------------------------------------ hero

function hero() {
  const W = 440;
  const H = 120;
  const parts = [];
  const add = (s) => parts.push(s);
  add(sky(W, 0, H));
  add(stars(W, 80, 60, 7));
  add(`<g class="ss">${rect(0, 0, 1, 1, '#ffffff')}${rect(-1, -1, 1, 1, P.star, ' opacity=".7"')}${rect(-2, -2, 1, 1, P.star, ' opacity=".4"')}${rect(-3, -3, 1, 1, P.star, ' opacity=".2"')}</g>`);

  // far rooftops along the bottom
  for (let x = 0; x < W; x += 7) {
    const h = 6 + Math.floor(hash(x, 3) * 14);
    add(rect(x, H - h, 7, h, '#141a44'));
  }

  // ---- the words
  add(text(18, 22, "hi, i'm", P.lilac, { scale: 2 }));
  add(text(16, 38, 'thiraphat', P.panel, { scale: 5 })); // drop shadow
  add(text(14, 36, 'thiraphat', P.gold, { scale: 5 }));
  add(text(16, 70, 'senior frontend engineer', '#ffffff', { scale: 2 }));
  add(text(16, 86, 'bangkok - react - typescript - next.js', P.lilac));
  add(text(16, 96, 'design systems, pixel art, tiny tools', P.dim));

  // ---- my building
  const bx = 268;
  const bw = 160;
  const by = 22;
  add(rect(bx, by, bw, H - by, '#1d1a4a'));
  add(rect(bx, by, bw, 2, '#2c2866'));
  for (let y = by + 4; y < H; y += 4) add(rect(bx, y, bw, 1, '#191641'));
  add(rect(bx + bw - 18, by - 16, 1, 16, '#8a8aa8'));
  add(rect(bx + bw - 20, by - 10, 5, 1, '#8a8aa8'));
  add(rect(bx + bw - 18, by - 17, 1, 1, '#ff4a4a', ' class="bk"'));
  add(rect(bx + 16, by - 4, 12, 4, '#2c2866')); // an air conditioner on the roof
  add(rect(bx + 18, by - 3, 8, 1, '#3a3580'));

  // the neighbours' windows
  const small = [8, 30, 52, 74].flatMap((dy) => [[bx + 8, by + dy], [bx + 136, by + dy]]);
  small.forEach(([x, y], i) => {
    const lit = hash(i, 31) < 0.55;
    add(rect(x - 1, y - 1, 14, 14, '#141235'));
    add(rect(x, y, 12, 12, lit ? '#ffcf6a' : '#262252', lit && i % 3 === 0 ? ` class="fl f${i % 3}"` : ''));
    if (lit) add(rect(x, y + 6, 12, 1, '#e0a84a'));
  });

  // ---- the big lit window: my desk
  const wx = bx + 30;
  const wy = by + 12;
  const ww = 100;
  const wh = 70;
  add(rect(wx - 3, wy - 3, ww + 6, wh + 6, '#141235'));
  ['#5a3d5c', '#4f3655', '#45304e', '#3b2a47'].forEach((c, i) => add(rect(wx, wy + i * (wh / 4), ww, wh / 4 + 1, c)));
  // a poster of a UI kit, a shelf of books
  add(rect(wx + 66, wy + 8, 18, 22, '#22305e'));
  add(text(wx + 68, wy + 11, 'ui', P.gold));
  add(rect(wx + 68, wy + 19, 14, 1, P.cyan));
  add(rect(wx + 68, wy + 22, 10, 1, P.pink));
  add(rect(wx + 68, wy + 25, 12, 1, P.green));
  add(rect(wx + 6, wy + 14, 26, 2, '#2a1e33'));
  [P.red, P.cyan, '#ffd24a', P.green, '#b58cff'].forEach((c, i) => add(rect(wx + 8 + i * 4, wy + 7 + (i % 2), 3, 7 - (i % 2), c)));
  // desk
  const dy = wy + 52;
  add(rect(wx, dy, ww, 3, '#6b4a3a'));
  add(rect(wx, dy + 3, ww, wh - 55, '#2a1e33'));
  // lamp and its soft glow
  add(sprite(wx + 8, dy - 16, [
    '..####..', '.######.', '########', '...##...', '...#....', '...#....', '....#...', '....#...',
    '.....#..', '.....#..', '.....#..', '.....#..', '.....#..', '.....#..', '...####.', '..######',
  ], { '#': '#c9a24a' }));
  let glow = '';
  for (const [rx, ry, o] of [[26, 16, 0.07], [18, 11, 0.08], [10, 6, 0.1]])
    for (let y = -ry; y <= ry; y++) {
      const hw = Math.round(rx * Math.sqrt(1 - (y / ry) ** 2));
      glow += rect(wx + 12 - hw, dy - 4 + y, hw * 2 + 1, 1, '#ffe6a0', ` opacity="${o}"`);
    }
  add(`<g class="glow">${glow}</g>`);
  // the monitor, with code typing itself out
  const mx = wx + 38;
  const my = dy - 26;
  add(rect(mx, my, 30, 20, '#0e0f1e'));
  add(rect(mx + 2, my + 2, 26, 16, '#1f3a72'));
  add(rect(mx + 13, my + 20, 4, 4, '#0e0f1e'));
  add(rect(mx + 9, my + 24, 12, 2, '#0e0f1e'));
  [[0, 6, P.pink], [2, 12, P.cyan], [2, 9, P.star], [4, 14, P.green], [2, 7, P.star], [0, 4, P.pink]].forEach(([indent, len, col], i) =>
    add(rect(mx + 4 + indent, my + 4 + i * 2, len, 1, col, ` class="ty" style="animation-delay:${(i * 0.8).toFixed(1)}s"`)),
  );
  // me, from behind, rim-lit by the screen
  add(sprite(mx + 5, dy - 17, [
    '.....rrrrrr.....', '....rhhhhhhr....', '...rhhhhhhhhr...', '...rhhhhhhhhr...', '...rhhhhhhhhr...',
    '...rhhhhhhhhr...', '....rhhhhhhr....', '......ssss......', '...rttttttttr...', '..rttttttttttr..',
    '.rtttttttttttttr', '.tttttttttttttt.', 'cttttttttttttttc', 'cttttttttttttttc', 'cttttttttttttttc',
    'cccccccccccccccc', 'cccccccccccccccc', '.c............c.', '.c............c.',
  ], { h: '#1a1426', r: '#6a7ad8', s: '#c98d6a', t: '#3a5ac8', c: '#22192e' }));
  // coffee, still steaming
  add(rect(wx + 80, dy - 5, 5, 5, '#e8e8f0'));
  add(rect(wx + 85, dy - 4, 1, 3, '#e8e8f0'));
  add(rect(wx + 81, dy - 9, 1, 2, '#ffffff', ' class="st" opacity=".5"'));
  add(rect(wx + 83, dy - 11, 1, 2, '#ffffff', ' class="st s2" opacity=".5"'));
  // the sill, and the cat on it
  add(rect(wx - 5, wy + wh + 3, ww + 10, 3, '#2c2866'));
  const cx = wx + ww - 20;
  const cy = wy + wh - 7;
  add(sprite(cx, cy, ['.#...#...', '.##.##...', '.#####...', '.#y#y#...', '.#####...', '..####...', '..#####..', '..######.', '..######.', '..######.'], { '#': P.black, y: P.gold }));
  add(`<g class="ta">${rect(cx + 8, cy + 6, 1, 4, P.black)}${rect(cx + 9, cy + 5, 1, 2, P.black)}</g>`);
  add(`<g class="tb">${rect(cx + 8, cy + 8, 3, 1, P.black)}${rect(cx + 10, cy + 7, 1, 1, P.black)}</g>`);
  add(rect(cx + 2, cy + 3, 1, 1, P.black, ' class="blink"'));
  add(rect(cx + 4, cy + 3, 1, 1, P.black, ' class="blink"'));

  const css = MOTION + `
.ss{opacity:0;animation:ss 9s linear infinite}
@keyframes ss{0%{opacity:0;transform:translate(140px,6px)}2%{opacity:1}9%{opacity:1;transform:translate(220px,40px)}10%,100%{opacity:0;transform:translate(220px,40px)}}
.ty{transform-box:fill-box;transform-origin:left;animation:ty 6s steps(8) infinite}
@keyframes ty{0%{transform:scaleX(0)}40%,100%{transform:scaleX(1)}}
.glow{animation:gl 4s ease-in-out infinite}@keyframes gl{0%,100%{opacity:1}50%{opacity:.75}}
.st{animation:st 2.4s ease-in-out infinite}.s2{animation-delay:-1.2s}
@keyframes st{0%{transform:translateY(2px);opacity:0}50%{opacity:.6}100%{transform:translateY(-3px);opacity:0}}
.blink{opacity:0;animation:bl 5s steps(1) infinite}@keyframes bl{0%,94%{opacity:0}95%,100%{opacity:1}}`;
  return svg(W, H, parts.join(''), "Hi, I'm Thiraphat, Senior Frontend Engineer in Bangkok, coding late at a lit window with a cat on the sill", css);
}

// ------------------------------------------------------------------ buttons

const GLYPH = {
  home: ['..#..', '.###.', '#####', '.#.#.', '.###.'],
  pen: ['...##', '..##.', '.##..', '##...', '#....'],
  mail: ['#####', '##.##', '#.#.#', '#...#', '#####'],
  link: ['##.##', '#...#', '..#..', '#...#', '##.##'],
  box: ['#####', '#...#', '#.#.#', '#...#', '#####'],
  wrench: ['.#.#.', '.###.', '..#..', '..#..', '..#..'],
};

function button(label, icon) {
  const W = textWidth(label) + 22;
  const H = 15;
  const body = [
    rect(1, 0, W - 2, H, P.edge),
    rect(0, 1, W, H - 2, P.edge),
    rect(1, 1, W - 2, H - 3, '#121846'),
    rect(2, H - 3, W - 4, 1, P.panel),
    sprite(5, 4, icon, { '#': P.gold }),
    text(15, 5, label, '#ffffff'),
  ].join('');
  return svg(W, H, body, label);
}

// ------------------------------------------------------------------ the way into Thira Hub

/** A street of five lit shops, one per kind of thing on the hub, under one big sign. The whole piece is a link. */
function hub() {
  const W = 440;
  const H = 92;
  const ground = H - 9;
  const parts = [sky(W, 0, H), stars(W, 50, 40, 19)];
  const add = (s) => parts.push(s);

  // ---- the sign and the button
  add(text(16, 14, 'thira hub', P.panel, { scale: 4 }));
  add(text(14, 12, 'thira hub', P.pink, { scale: 4 }));
  add(text(14, 39, 'everything i make, in one place', '#ffffff'));
  add(text(14, 49, 'free to play, use and listen to', P.lilac));
  const label = 'open the hub';
  const bw = textWidth(label) + 30;
  add(rect(14, 60, bw, 17, '#8a5a2a'));
  add(rect(14, 60, bw, 15, P.gold));
  add(rect(14, 60, bw, 1, '#ffeec2'));
  add(text(22, 65, label, P.black));
  add(sprite(14 + bw - 15, 64, ['..#....', '..##...', '#####..', '######.', '#####..', '..##...', '..#....'], { '#': P.black }, { extra: ' class="go"' }));

  // ---- the shops
  add(rect(0, ground, W, H - ground, '#141a44'));
  add(rect(0, ground, W, 1, '#2c2866'));
  const shops = [
    ['games', P.green, ['..#......#..', '...#....#...', '..########..', '.##.####.##.', '############', '#.########.#', '#.#......#.#', '...##..##...']],
    ['tools', P.gold, ['..##..##....', '..##..##....', '..######....', '...####.....', '....##......', '....##......', '....##......', '....##......']],
    ['songs', P.cyan, ['....#######.', '....#######.', '....#.....#.', '....#.....#.', '....#.....#.', '..###...###.', '.####..####.', '..##....##..']],
    ['art', P.pink, ['############', '#..........#', '#.##....#..#', '#.##...###.#', '#.....#####.', '#..#.######.', '#.#########.', '############']],
    ['articles', P.orange, ['.#########..', '.#.......#..', '.#.#####.#..', '.#.......#..', '.#.#####.#..', '.#.......#..', '.#.###...#..', '.#########..']],
  ];
  const sw = 46;
  const x0 = W - 8 - shops.length * (sw + 2);
  shops.forEach(([name, col, icon], i) => {
    const x = x0 + i * (sw + 2);
    const top = [26, 18, 23, 15, 21][i];
    add(rect(x, top, sw, ground - top, '#1d1a4a'));
    add(rect(x, top, sw, 2, '#3a3580'));
    // sign board
    add(rect(x + 2, top + 5, sw - 4, 11, P.black));
    add(rect(x + 2, top + 15, sw - 4, 1, col));
    add(text(x + sw / 2, top + 8, name, col, { align: 'middle' }));
    // awning, in stripes
    const ay = 45;
    for (let k = 0; k < sw; k += 4) {
      const c = (k / 4) % 2 ? '#ffffff' : col;
      add(rect(x + k, ay, Math.min(4, sw - k), 5, c));
      add(rect(x + k + 1, ay + 5, Math.min(2, sw - k - 1), 1, c));
    }
    // the lit window with what's inside, and a door
    add(rect(x + 3, 53, 26, ground - 57, '#ffcf6a'));
    add(rect(x + 3, 53, 26, 1, '#ffe7b0'));
    add(sprite(x + 10, 61, icon, { '#': '#33296a' }));
    add(rect(x + 2, ground - 4, 28, 2, '#3a3580'));
    add(rect(x + 33, 56, 10, ground - 56, '#141235'));
    add(rect(x + 34, 57, 8, 14, '#e0a84a', i % 2 ? ` class="fl f${i % 3}"` : ''));
    add(rect(x + 40, 74, 1, 2, P.gold));
    // light spilling onto the pavement
    add(rect(x + 3, ground + 1, 26, 2, P.gold, ' opacity=".25"'));
  });
  const css = MOTION + `
.go{animation:go 1.2s steps(2) infinite}@keyframes go{0%,100%{transform:translateX(0)}50%{transform:translateX(2px)}}`;
  return svg(W, H, parts.join(''), 'Open Thira Hub: every game, tool, song, picture and article I make, in one place', css);
}

// ------------------------------------------------------------------ section signs

function sign(label, icon) {
  const W = 440;
  const H = 22;
  const parts = [rect(0, 0, W, H, P.panel), rect(0, 0, W, 1, P.edge), rect(0, H - 1, W, 1, P.edge)];
  parts.push(sprite(9, 6, icon, { '#': P.gold }, { scale: 2 }));
  parts.push(text(26, 6, label, P.gold, { scale: 2 }));
  // a string of lights running to the edge
  for (let x = 26 + textWidth(label, 2) + 10, i = 0; x < W - 10; x += 8, i++)
    parts.push(rect(x, 10, 2, 2, i % 5 === 0 ? P.gold : P.edge, i % 5 === 0 ? ` class="tw t${i % 4}"` : ''));
  return svg(W, H, parts.join(''), label, MOTION);
}

// ------------------------------------------------------------------ project cards

const ICONS = {
  ui: {
    rows: ['..oooooooooo..', '..o........o..', '..oooooooooo..', '..............', '.bbbbbb..pppp.', '.b....b..p..p.', '.bbbbbb..pppp.', '..............', 'gggggggggggggg', 'g............g', 'gggggggggggggg'],
    pal: { o: P.orange, b: P.cyan, p: P.pink, g: P.green },
  },
  city: {
    rows: ['......#.......', '.....###......', '.....#y#..##..', '.##..###..##..', '.##..#y#..#y..', '.#y..###..##..', '.##..#y#..#y..', '.#y..###..##..', '.##..#y#..##..', '~~~~~~~~~~~~~~', '.~~.~~~.~~.~~.'],
    pal: { '#': P.lilac, y: P.gold, '~': '#4a5ab0' },
  },
  lofi: {
    rows: ['....cccc......', '..cccccccc....', '.cccccccccccc.', 'cccccccccccccc', '.cccccccccccc.', '..............', '.r...r...r..r.', '...r...r...r..', '.r...r...r....', '...r...r...r..', '..............'],
    pal: { c: P.lilac, r: P.cyan },
  },
  sans: {
    rows: ['...##.........', '..#..#........', '..#..#........', '..#..#...###..', '..####......#.', '..#..#...####.', '..#..#..#...#.', '..#..#...####.', '..............', '..............', '..............'],
    pal: { '#': P.gold },
  },
  web: {
    rows: ['wwwwwwwwwwwwww', 'wrwywgw......w', 'wwwwwwwwwwwwww', 'w............w', 'w.bbbbbbb....w', 'w............w', 'w.pppp..pppp.w', 'w.pppp..pppp.w', 'w............w', 'wwwwwwwwwwwwww', '..............'],
    pal: { w: P.lilac, r: P.red, y: P.gold, g: P.green, b: P.cyan, p: P.pink },
  },
  keys: {
    rows: ['..............', 'wwwwwwwwwwwwww', 'w............w', 'w.k.k.k.k.k..w', 'w............w', 'w..k.k.k.k.k.w', 'w............w', 'w...kkkkkkk..w', 'w............w', 'wwwwwwwwwwwwww', '..............'],
    pal: { w: P.lilac, k: P.gold },
  },
  pulse: {
    rows: ['..............', '......g.......', '.....g.g......', '.....g.g......', '....g...g.....', 'gggg....g..ggg', '.........g.g..', '.........g.g..', '..........g...', '..............', '..............'],
    pal: { g: P.green },
  },
  icons: {
    rows: ['.h.h...s......', 'hhhhh..s......', 'hhhhh.sssss...', '.hhh...sss....', '..h...s...s...', '..............', '..#....oooo...', '.###..o....o..', '#####.o....o..', '.#.#..o....o..', '.###...oooo...'],
    pal: { h: P.pink, s: P.gold, '#': P.lilac, o: P.cyan },
  },
};

function card({ name, tag, blurb, stack, icon }) {
  const W = 214;
  const H = 86;
  const parts = [rect(0, 0, W, H, P.edge), rect(1, 1, W - 2, H - 2, P.panel), rect(2, 2, W - 4, 1, P.rule)];
  parts.push(sprite(8, 8, ICONS[icon].rows, ICONS[icon].pal));
  parts.push(text(28, 9, name, P.gold, { scale: 2 }));
  if (tag) {
    const tw = textWidth(tag);
    parts.push(rect(W - tw - 12, 8, tw + 6, 9, P.edge));
    parts.push(text(W - tw - 9, 10, tag, '#ffffff'));
  }
  const lines = wrap(blurb, W - 16);
  if (lines.length > 5) throw new Error(`${name}: the blurb needs ${lines.length} lines, the card has room for 5`);
  lines.forEach((l, i) => parts.push(text(8, 26 + i * 8, l, P.star)));
  parts.push(rect(8, H - 15, W - 16, 1, P.rule));
  parts.push(text(8, H - 10, stack, P.dim));
  return svg(W, H, parts.join(''), `${name}: ${blurb}`);
}

// ------------------------------------------------------------------ toolbox

function toolbox(rows) {
  const W = 440;
  const X0 = 96;
  const parts = [];
  let y = 10;
  for (const { label, items } of rows) {
    parts.push(text(10, y + 2, label, P.gold));
    let x = X0;
    for (const item of items) {
      const w = textWidth(item) + 8;
      if (x + w > W - 10) {
        x = X0;
        y += 13;
      }
      parts.push(rect(x, y, w, 9, P.edge), rect(x + 1, y + 1, w - 2, 7, '#121846'), text(x + 4, y + 2, item, '#ffffff'));
      x += w + 4;
    }
    y += 13;
    parts.push(rect(10, y - 3, W - 20, 1, P.rule));
    y += 4;
  }
  const H = y + 2;
  const frame = [rect(0, 0, W, H, P.edge), rect(1, 1, W - 2, H - 2, P.panel)].join('');
  return svg(W, H, frame + parts.join(''), rows.map((r) => `${r.label}: ${r.items.join(', ')}`).join('. '));
}

// ------------------------------------------------------------------ footer

function footer() {
  const W = 440;
  const H = 40;
  const parts = [sky(W, 0, H), stars(W, 20, 18, 3)];
  parts.push(rect(0, 30, W, 10, '#141a44'), rect(0, 30, W, 1, '#2c2866'));
  for (let x = 0; x < W; x += 40) parts.push(rect(x + 6, 14, 1, 16, '#3a3580'), rect(x + 4, 13, 5, 2, '#3a3580'), rect(x + 5, 15, 3, 1, P.gold, ' opacity=".9"'));
  parts.push(text(W / 2, 6, 'thanks for stopping by', P.gold, { align: 'middle' }));
  const legs = [
    ['.#.#..#.#.', '.#.#..#.#.'],
    ['..#.##.#..', '..#.##.#..'],
  ];
  const cat = (l) => sprite(0, 22, ['#.......#.', '##......##', '.#######y#', '.#########', ...l], { '#': P.black, y: P.gold });
  parts.push(`<g class="walk"><g class="wa">${cat(legs[0])}</g><g class="wb">${cat(legs[1])}</g></g>`);
  const css = MOTION + `
.walk{animation:walk 18s linear infinite}@keyframes walk{from{transform:translate(-12px,2px)}to{transform:translate(452px,2px)}}
.wa{animation:ta .5s steps(1) infinite}.wb{animation:tb .5s steps(1) infinite}`;
  return svg(W, H, parts.join(''), 'Thanks for stopping by, with a cat walking along the street', css);
}

// ------------------------------------------------------------------ content

async function npmVersion(pkg) {
  const res = await fetch(`https://registry.npmjs.org/${pkg}/latest`);
  if (!res.ok) throw new Error(`npm ${pkg}: ${res.status}`);
  return `v${(await res.json()).version}`;
}

const [ui, sans, icons] = await Promise.all(['thira-ui', 'thira-sans', 'thira-icons'].map(npmVersion));

const PROJECTS = [
  { file: 'thira-ui', name: 'thira-ui', tag: ui, icon: 'ui', blurb: 'accessible react component library on base ui primitives, with modern css (layers, oklch tokens), an axe-checked storybook and tag-based npm releases.', stack: 'react 19 - typescript - css' },
  { file: 'commit-city', name: 'commit-city', tag: 'action', icon: 'city', blurb: 'a github action that turns a year of contributions into an animated pixel city at night, plus a stats district that replaces the usual stats cards. it drew the city above.', stack: 'github actions - svg - css - node' },
  { file: 'lofi-room', name: 'lofi room', tag: 'offline', icon: 'lofi', blurb: 'pixel-art scenes drawn in code on a canvas, joined on an island map, with real weather and moon phases and a generative lofi radio made with web audio.', stack: 'canvas 2d - web audio - js' },
  { file: 'thira-sans', name: 'thira sans', tag: sans, icon: 'sans', blurb: 'thai + latin variable sans-serif, weight 100 to 700, forked from anuphan under the ofl and being redesigned. fonts are built and proofed in ci.', stack: 'glyphs - gftools - ci' },
  { file: 'thira-icons', name: 'thira icons', tag: icons, icon: 'icons', blurb: 'friendly, rounded stroke icons for react and plain html, drawn from scratch, with a thai set. the icons inside thira-ui.', stack: 'svg - react - typescript' },
  { file: 'portfolio', name: 'portfolio', tag: 'astro', icon: 'web', blurb: 'product-launch-style scroll storytelling, all css scroll-driven animations and no animation js.', stack: 'astro - thira-ui - css' },
  { file: 'touch-type', name: 'touch type', tag: 'th + en', icon: 'keys', blurb: 'touch-typing lessons in thai (kedmanee) and english, with weak-key drills, a timed test and a per-key heatmap.', stack: 'react - typescript - thira-ui' },
  { file: 'pulseboard', name: 'pulseboard', tag: 'workers', icon: 'pulse', blurb: 'multi-user uptime monitor with discord and slack alerts and public status pages, on cloudflare workers and d1.', stack: 'workers - d1 - hono - react' },
];

const TOOLBOX = [
  { label: 'frontend', items: ['react', 'next.js', 'typescript', 'javascript', 'tailwind css', 'mui', 'storybook', 'astro', 'vitest', 'graphql'] },
  { label: 'backend & tools', items: ['node.js', 'python', 'django', 'jest', 'puppeteer', 'github actions', 'figma'] },
  { label: 'day job', items: ['leading frontend for membership and e-commerce platforms'] },
  { label: 'exploring', items: ['ai agents', 'game dev in typescript', 'pixel art'] },
];

const files = {
  'hero.svg': hero(),
  'hub.svg': hub(),
  'btn-portfolio.svg': button('portfolio', GLYPH.home),
  'btn-medium.svg': button('medium', GLYPH.pen),
  'btn-linkedin.svg': button('linkedin', GLYPH.link),
  'btn-email.svg': button('say hi', GLYPH.mail),
  'sign-building.svg': sign("what i'm building", GLYPH.home),
  'sign-tools.svg': sign('tiny tools', GLYPH.wrench),
  'sign-writing.svg': sign('writing', GLYPH.pen),
  'sign-toolbox.svg': sign('toolbox', GLYPH.box),
  'toolbox.svg': toolbox(TOOLBOX),
  'footer.svg': footer(),
};
for (const p of PROJECTS) files[`card-${p.file}.svg`] = card(p);

mkdirSync(OUT, { recursive: true });
for (const [name, body] of Object.entries(files)) writeFileSync(new URL(name, OUT), body);
console.log(`wrote ${Object.keys(files).length} files to assets/pixel/ (thira-ui ${ui}, thira-sans ${sans}, thira-icons ${icons})`);
