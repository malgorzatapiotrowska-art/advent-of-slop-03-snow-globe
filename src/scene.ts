// The four cities, drawn inside the globe. Scene units: the globe's centre is 0,0 and its radius is 1.
export type City = 'warszawa' | 'krakow' | 'zakopane' | 'sopot';
export type Season = 'winter' | 'spring' | 'summer' | 'autumn';

export const GROUND = 0.5;

export interface Palette {
  skyTop: string;
  skyBottom: string;
  ground: string;
  groundDark: string;
  snow: boolean;
  window: string;
  shade: number; // 0 = full daylight colours, 1 = dark winter evening
  foliage: string[] | null; // null = bare branches
  sun: 'moon' | 'sun' | 'low-sun' | 'morning';
}

export const palettes: Record<Season, Palette> = {
  winter: {
    skyTop: '#0b1535',
    skyBottom: '#5a6fae',
    ground: '#f1f6ff',
    groundDark: '#c9d6ee',
    snow: true,
    window: '#ffd66b',
    shade: 0.55,
    foliage: null,
    sun: 'moon',
  },
  spring: {
    skyTop: '#6fc0ee',
    skyBottom: '#e8f7ff',
    ground: '#86c96f',
    groundDark: '#5fa94d',
    snow: false,
    window: '#cfe6ff',
    shade: 0,
    foliage: ['#ffc0d9', '#ff9fc4', '#fff0f6', '#9ad57d'],
    sun: 'morning',
  },
  summer: {
    skyTop: '#2a84de',
    skyBottom: '#bfe6ff',
    ground: '#5daf3c',
    groundDark: '#468f2c',
    snow: false,
    window: '#bcdcff',
    shade: 0,
    foliage: ['#3f9b35', '#58b947', '#2f7f2a'],
    sun: 'sun',
  },
  autumn: {
    skyTop: '#e9744a',
    skyBottom: '#ffd79a',
    ground: '#b98b3e',
    groundDark: '#94672c',
    snow: false,
    window: '#ffd38a',
    shade: 0.18,
    foliage: ['#e0571f', '#f0a12a', '#c43a1d', '#d9b03a'],
    sun: 'low-sun',
  },
};

// Mixes a colour towards the winter-evening blue.
const shade = (hex: string, amount: number): string => {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const tr = 40;
  const tg = 50;
  const tb = 100;
  const m = (a: number, t: number): number => Math.round(a + (t - a) * amount);
  return `rgb(${m(r, tr)},${m(g, tg)},${m(b, tb)})`;
};

type Ctx = CanvasRenderingContext2D;

const rand = (seed: number): (() => number) => {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
};

const rect = (c: Ctx, x: number, y: number, w: number, h: number, fill: string): void => {
  c.fillStyle = fill;
  c.fillRect(x, y, w, h);
};

const poly = (c: Ctx, pts: number[], fill: string): void => {
  c.beginPath();
  c.moveTo(pts[0] ?? 0, pts[1] ?? 0);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i] ?? 0, pts[i + 1] ?? 0);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
};

// A white cap along a roof line, for winter.
const snowLine = (c: Ctx, P: Palette, pts: number[], width = 0.016): void => {
  if (!P.snow) return;
  c.beginPath();
  c.moveTo(pts[0] ?? 0, pts[1] ?? 0);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i] ?? 0, pts[i + 1] ?? 0);
  c.strokeStyle = '#f7fbff';
  c.lineWidth = width;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.stroke();
};

const windows = (
  c: Ctx,
  P: Palette,
  x: number,
  y: number,
  w: number,
  h: number,
  cols: number,
  rows: number,
  seed: number,
  size = 0.6,
): void => {
  const r = rand(seed);
  const cw = w / cols;
  const rh = h / rows;
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const lit = P.snow ? r() > 0.3 : true;
      c.fillStyle = lit ? P.window : shade('#3a4766', 0.3);
      c.fillRect(x + i * cw + cw * (1 - size) * 0.5, y + j * rh + rh * 0.2, cw * size, rh * 0.55);
    }
  }
};

const tree = (c: Ctx, P: Palette, x: number, y: number, s: number, seed: number): void => {
  const r = rand(seed);
  c.strokeStyle = shade('#5b3a22', P.shade);
  c.lineCap = 'round';
  c.lineWidth = 0.012 * s;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x, y - 0.09 * s);
  c.stroke();
  // branches
  const tips: [number, number][] = [];
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (r() - 0.5) * 1.8;
    const by = y - (0.05 + r() * 0.05) * s;
    const len = (0.05 + r() * 0.05) * s;
    const tx = x + Math.cos(a) * len;
    const ty = by + Math.sin(a) * len;
    c.lineWidth = 0.006 * s;
    c.beginPath();
    c.moveTo(x, by);
    c.lineTo(tx, ty);
    c.stroke();
    tips.push([tx, ty]);
  }
  if (P.foliage) {
    const n = P.foliage.length;
    for (let i = 0; i < 28; i++) {
      const [tx, ty] = tips[i % tips.length] ?? [x, y];
      c.fillStyle = shade(P.foliage[Math.floor(r() * n)] ?? '#4a4', P.shade);
      c.beginPath();
      c.arc(tx + (r() - 0.5) * 0.06 * s, ty + (r() - 0.5) * 0.05 * s, (0.018 + r() * 0.018) * s, 0, Math.PI * 2);
      c.fill();
    }
  } else {
    // snow on bare branches
    c.fillStyle = '#ffffff';
    for (const [tx, ty] of tips) {
      c.beginPath();
      c.arc(tx, ty, 0.006 * s, 0, Math.PI * 2);
      c.fill();
    }
  }
};

const pine = (c: Ctx, P: Palette, x: number, y: number, s: number): void => {
  rect(c, x - 0.006 * s, y - 0.03 * s, 0.012 * s, 0.03 * s, shade('#4a2e1a', P.shade));
  const green = shade('#1f5a37', P.shade * 0.8);
  for (let i = 0; i < 3; i++) {
    const ty = y - 0.03 * s - i * 0.045 * s;
    const w = (0.07 - i * 0.017) * s;
    poly(c, [x - w, ty, x + w, ty, x, ty - 0.07 * s], green);
    snowLine(c, P, [x - w * 0.9, ty - 0.004, x, ty - 0.068 * s, x + w * 0.9, ty - 0.004], 0.01 * s);
  }
};

const sky = (c: Ctx, P: Palette, horizon: number): void => {
  const g = c.createLinearGradient(0, -1, 0, horizon);
  g.addColorStop(0, P.skyTop);
  g.addColorStop(1, P.skyBottom);
  c.fillStyle = g;
  c.fillRect(-1, -1, 2, 2);
  const r = rand(7);
  if (P.sun === 'moon') {
    for (let i = 0; i < 70; i++) {
      c.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`;
      c.beginPath();
      c.arc(r() * 2 - 1, -1 + r() * 0.9, 0.002 + r() * 0.004, 0, Math.PI * 2);
      c.fill();
    }
    // a crescent moon
    const moon = document.createElement('canvas');
    moon.width = 200;
    moon.height = 200;
    const m = moon.getContext('2d');
    if (m) {
      m.fillStyle = '#fff6d8';
      m.beginPath();
      m.arc(100, 100, 80, 0, Math.PI * 2);
      m.fill();
      m.globalCompositeOperation = 'destination-out';
      m.beginPath();
      m.arc(140, 70, 72, 0, Math.PI * 2);
      m.fill();
    }
    const glow = c.createRadialGradient(-0.45, -0.55, 0.05, -0.45, -0.55, 0.25);
    glow.addColorStop(0, 'rgba(255,246,216,0.25)');
    glow.addColorStop(1, 'rgba(255,246,216,0)');
    c.fillStyle = glow;
    c.fillRect(-1, -1, 2, 2);
    c.drawImage(moon, -0.55, -0.65, 0.2, 0.2);
  } else {
    const pos =
      P.sun === 'sun' ? [-0.4, -0.62, 0.1] : P.sun === 'morning' ? [-0.55, -0.4, 0.085] : [0.55, -0.15, 0.12];
    const [sx = 0, sy = 0, sr = 0.1] = pos;
    const glow = c.createRadialGradient(sx, sy, sr * 0.5, sx, sy, sr * 3);
    glow.addColorStop(0, 'rgba(255,240,170,0.6)');
    glow.addColorStop(1, 'rgba(255,240,170,0)');
    c.fillStyle = glow;
    c.fillRect(-1, -1, 2, 2);
    c.fillStyle = P.sun === 'low-sun' ? '#ffb347' : '#fff3a0';
    c.beginPath();
    c.arc(sx, sy, sr, 0, Math.PI * 2);
    c.fill();
    // clouds
    c.fillStyle = 'rgba(255,255,255,0.85)';
    for (const [cx, cy, s] of [
      [0.3, -0.6, 1],
      [-0.1, -0.75, 0.7],
      [0.65, -0.4, 0.6],
    ] as const) {
      for (const [dx, dy, rr] of [
        [0, 0, 0.06],
        [0.06, 0.01, 0.05],
        [-0.06, 0.015, 0.045],
        [0.02, -0.03, 0.045],
      ] as const) {
        c.beginPath();
        c.arc(cx + dx * s, cy + dy * s, rr * s, 0, Math.PI * 2);
        c.fill();
      }
    }
  }
};

const groundFill = (c: Ctx, P: Palette, y = GROUND): void => {
  const g = c.createLinearGradient(0, y, 0, 1);
  g.addColorStop(0, P.ground);
  g.addColorStop(1, P.groundDark);
  c.fillStyle = g;
  c.fillRect(-1, y, 2, 1.2);
};

// ---- Warszawa: Old Town tenements, Sigismund's Column, the Palace of Culture and Science.
const warszawa = (c: Ctx, P: Palette): void => {
  sky(c, P, GROUND);
  // Palace of Culture and Science
  const stone = shade('#d2c2a0', P.shade);
  const stone2 = shade('#b8a681', P.shade);
  const px = 0.42;
  const tiers: [number, number, number][] = [
    [0.5, GROUND, 0.2],
    [0.3, 0.3, 0.12],
    [0.22, 0.18, 0.1],
    [0.15, 0.08, 0.12],
    [0.1, -0.04, 0.12],
    [0.07, -0.16, 0.1],
  ];
  for (const [w, bottom, h] of tiers) {
    rect(c, px - w / 2, bottom - h, w, h, stone);
    rect(c, px + w / 2 - w * 0.18, bottom - h, w * 0.18, h, stone2);
    snowLine(c, P, [px - w / 2, bottom - h, px + w / 2, bottom - h]);
  }
  // side towers
  for (const sx of [px - 0.21, px + 0.21]) {
    rect(c, sx - 0.035, 0.18, 0.07, 0.12, stone);
    poly(c, [sx - 0.035, 0.18, sx + 0.035, 0.18, sx, 0.08], stone2);
  }
  windows(c, P, px - 0.24, 0.32, 0.48, 0.16, 12, 3, 3, 0.5);
  windows(c, P, px - 0.14, 0.2, 0.28, 0.08, 7, 2, 4, 0.5);
  windows(c, P, px - 0.1, 0.09, 0.2, 0.08, 5, 2, 5, 0.5);
  windows(c, P, px - 0.07, -0.02, 0.14, 0.08, 4, 2, 6, 0.5);
  // clock
  c.fillStyle = shade('#f4ecd2', P.shade * 0.5);
  c.beginPath();
  c.arc(px, -0.1, 0.022, 0, Math.PI * 2);
  c.fill();
  // spire
  poly(c, [px - 0.03, -0.26, px + 0.03, -0.26, px, -0.5], stone2);
  c.strokeStyle = stone2;
  c.lineWidth = 0.006;
  c.beginPath();
  c.moveTo(px, -0.5);
  c.lineTo(px, -0.6);
  c.stroke();

  // Old Town tenements
  const colours = ['#e6a64a', '#c9473a', '#5f9a6b', '#4c7fb3', '#e08aa0', '#eccb59', '#a8664a'];
  const heights = [0.3, 0.36, 0.28, 0.34, 0.31, 0.37, 0.29];
  let x = -0.86;
  for (let i = 0; i < colours.length; i++) {
    const w = 0.1;
    const h = heights[i] ?? 0.3;
    const top = GROUND - h;
    rect(c, x, top, w, h, shade(colours[i] ?? '#ccc', P.shade));
    const roof = shade('#7a3426', P.shade);
    if (i % 2 === 0) {
      poly(c, [x, top, x + w, top, x + w / 2, top - 0.06], roof);
      snowLine(c, P, [x, top, x + w / 2, top - 0.06, x + w, top]);
    } else {
      // stepped attic gable
      poly(c, [x, top, x + w, top, x + w * 0.8, top - 0.03, x + w * 0.65, top - 0.03, x + w * 0.5, top - 0.07, x + w * 0.35, top - 0.03, x + w * 0.2, top - 0.03], roof);
      snowLine(c, P, [x + w * 0.2, top - 0.03, x + w * 0.35, top - 0.03, x + w * 0.5, top - 0.07, x + w * 0.65, top - 0.03, x + w * 0.8, top - 0.03]);
    }
    windows(c, P, x + 0.01, top + 0.03, w - 0.02, h - 0.1, 3, 4, 10 + i);
    rect(c, x + w * 0.38, GROUND - 0.05, w * 0.24, 0.05, shade('#4a2c1c', P.shade));
    x += w;
  }
  // Sigismund's Column
  const cx = -0.08;
  rect(c, cx - 0.03, GROUND - 0.06, 0.06, 0.06, shade('#9a9a9a', P.shade));
  rect(c, cx - 0.011, -0.12, 0.022, GROUND - 0.06 + 0.12, shade('#c9b7a0', P.shade));
  rect(c, cx - 0.02, -0.14, 0.04, 0.02, shade('#b8a681', P.shade));
  c.fillStyle = shade('#3c3c3c', P.shade);
  c.beginPath();
  c.ellipse(cx, -0.17, 0.012, 0.03, 0, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = c.fillStyle;
  c.lineWidth = 0.005;
  c.beginPath();
  c.moveTo(cx + 0.01, -0.17);
  c.lineTo(cx + 0.022, -0.23);
  c.moveTo(cx + 0.014, -0.215);
  c.lineTo(cx + 0.03, -0.212);
  c.stroke();

  groundFill(c, P);
  tree(c, P, -0.62, GROUND + 0.1, 1.2, 11);
  tree(c, P, 0.1, GROUND + 0.12, 1.1, 12);
  tree(c, P, 0.78, GROUND + 0.09, 1.3, 13);
  streetLamps(c, P, [-0.35, 0.22, 0.62]);
};

const streetLamps = (c: Ctx, P: Palette, xs: number[]): void => {
  for (const x of xs) {
    c.strokeStyle = shade('#2c2c34', P.shade * 0.3);
    c.lineWidth = 0.008;
    c.beginPath();
    c.moveTo(x, GROUND + 0.14);
    c.lineTo(x, GROUND - 0.02);
    c.stroke();
    c.fillStyle = P.snow ? '#ffe8a0' : shade('#2c2c34', 0.2);
    c.beginPath();
    c.arc(x, GROUND - 0.03, 0.014, 0, Math.PI * 2);
    c.fill();
    if (P.snow) {
      const g = c.createRadialGradient(x, GROUND - 0.03, 0, x, GROUND - 0.03, 0.09);
      g.addColorStop(0, 'rgba(255,220,140,0.45)');
      g.addColorStop(1, 'rgba(255,220,140,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(x, GROUND - 0.03, 0.09, 0, Math.PI * 2);
      c.fill();
    }
  }
};

// ---- Kraków: Wawel on its hill, the Cloth Hall, St Mary's Basilica.
const krakow = (c: Ctx, P: Palette): void => {
  sky(c, P, GROUND);
  // Wawel hill
  const hill = shade(P.snow ? '#dfe7f5' : P.groundDark, P.snow ? 0.15 : 0);
  c.fillStyle = hill;
  c.beginPath();
  c.moveTo(-1, GROUND);
  c.quadraticCurveTo(-0.85, 0.12, -0.6, 0.15);
  c.quadraticCurveTo(-0.4, 0.2, -0.3, GROUND);
  c.fill();
  const wall = shade('#e7dcc0', P.shade);
  const roofRed = shade('#a8412e', P.shade);
  rect(c, -0.9, 0.0, 0.5, 0.16, wall);
  poly(c, [-0.92, 0.0, -0.38, 0.0, -0.42, -0.05, -0.88, -0.05], roofRed);
  snowLine(c, P, [-0.88, -0.05, -0.42, -0.05]);
  windows(c, P, -0.88, 0.02, 0.46, 0.1, 10, 2, 21, 0.45);
  // cathedral towers and the golden dome of the Sigismund Chapel
  rect(c, -0.78, -0.2, 0.06, 0.2, wall);
  poly(c, [-0.79, -0.2, -0.71, -0.2, -0.75, -0.3], shade('#3f7d6a', P.shade));
  rect(c, -0.6, -0.14, 0.07, 0.14, wall);
  c.fillStyle = shade('#e9b93a', P.shade * 0.5);
  c.beginPath();
  c.arc(-0.565, -0.14, 0.04, Math.PI, 0);
  c.fill();
  rect(c, -0.567, -0.2, 0.004, 0.025, c.fillStyle as string);
  rect(c, -0.5, -0.1, 0.05, 0.1, wall);
  poly(c, [-0.51, -0.1, -0.44, -0.1, -0.475, -0.2], shade('#3f7d6a', P.shade));

  // Cloth Hall
  const cream = shade('#efe0bc', P.shade);
  const sx = -0.3;
  const sw = 0.62;
  rect(c, sx, GROUND - 0.15, sw, 0.15, cream);
  // arcades
  c.fillStyle = shade('#6f5a3d', P.shade);
  for (let i = 0; i < 9; i++) {
    const ax = sx + 0.02 + i * (sw - 0.04) / 9;
    const aw = (sw - 0.04) / 9 - 0.015;
    c.beginPath();
    c.moveTo(ax, GROUND);
    c.lineTo(ax, GROUND - 0.05);
    c.arc(ax + aw / 2, GROUND - 0.05, aw / 2, Math.PI, 0);
    c.lineTo(ax + aw, GROUND);
    c.fill();
  }
  windows(c, P, sx + 0.02, GROUND - 0.14, sw - 0.04, 0.06, 12, 1, 31, 0.45);
  // the attic with its little masks and pinnacles
  rect(c, sx, GROUND - 0.2, sw, 0.05, shade('#e6d3a6', P.shade));
  for (let i = 0; i <= 14; i++) {
    const tx = sx + (i * sw) / 14;
    poly(c, [tx - 0.012, GROUND - 0.2, tx + 0.012, GROUND - 0.2, tx, GROUND - 0.235], shade('#d4be8c', P.shade));
  }
  snowLine(c, P, [sx, GROUND - 0.2, sx + sw, GROUND - 0.2]);
  rect(c, sx + sw / 2 - 0.05, GROUND - 0.27, 0.1, 0.07, cream);
  poly(c, [sx + sw / 2 - 0.06, GROUND - 0.27, sx + sw / 2 + 0.06, GROUND - 0.27, sx + sw / 2, GROUND - 0.32], roofRed);

  // St Mary's Basilica
  const brick = shade('#a54630', P.shade);
  const brick2 = shade('#86382a', P.shade);
  const mx = 0.6;
  rect(c, mx - 0.12, 0.08, 0.26, GROUND - 0.08, brick);
  poly(c, [mx - 0.12, 0.08, mx + 0.14, 0.08, mx + 0.01, -0.02], brick2);
  snowLine(c, P, [mx - 0.12, 0.08, mx + 0.01, -0.02, mx + 0.14, 0.08]);
  // tall tower (the bugle-call tower), with its crown of little spires
  rect(c, mx - 0.12, -0.32, 0.09, GROUND + 0.32, brick);
  rect(c, mx - 0.05, -0.32, 0.02, GROUND + 0.32, brick2);
  const spire = shade('#3d7a63', P.shade);
  poly(c, [mx - 0.125, -0.32, mx - 0.025, -0.32, mx - 0.075, -0.6], spire);
  for (const dx of [-0.12, -0.03]) poly(c, [mx + dx - 0.012, -0.32, mx + dx + 0.012, -0.32, mx + dx, -0.4], spire);
  c.fillStyle = shade('#e9b93a', P.shade * 0.4);
  c.beginPath();
  c.arc(mx - 0.075, -0.61, 0.012, 0, Math.PI * 2);
  c.fill();
  // lower tower with the Renaissance cupola
  rect(c, mx + 0.05, -0.16, 0.08, GROUND + 0.16, brick);
  c.fillStyle = spire;
  c.beginPath();
  c.ellipse(mx + 0.09, -0.16, 0.045, 0.06, 0, Math.PI, 0);
  c.fill();
  rect(c, mx + 0.084, -0.26, 0.012, 0.05, spire);
  c.beginPath();
  c.ellipse(mx + 0.09, -0.26, 0.014, 0.02, 0, Math.PI, 0);
  c.fill();
  windows(c, P, mx - 0.11, -0.25, 0.07, 0.5, 2, 6, 41, 0.35);
  windows(c, P, mx + 0.06, -0.1, 0.06, 0.4, 2, 5, 42, 0.35);
  // gothic window
  c.fillStyle = P.snow ? '#ffd27a' : '#5a6c9a';
  c.beginPath();
  c.moveTo(mx - 0.01, 0.4);
  c.lineTo(mx - 0.01, 0.2);
  c.lineTo(mx + 0.015, 0.15);
  c.lineTo(mx + 0.04, 0.2);
  c.lineTo(mx + 0.04, 0.4);
  c.fill();

  groundFill(c, P);
  tree(c, P, 0.36, GROUND + 0.1, 1.1, 51);
  tree(c, P, -0.15, GROUND + 0.13, 1.2, 52);
  streetLamps(c, P, [-0.42, 0.05, 0.86]);
  // pigeons on the square
  c.fillStyle = shade('#6e7380', P.shade * 0.4);
  const r = rand(99);
  for (let i = 0; i < 9; i++) {
    const px = -0.5 + r() * 1.2;
    const py = GROUND + 0.18 + r() * 0.12;
    c.beginPath();
    c.ellipse(px, py, 0.016, 0.01, 0, 0, Math.PI * 2);
    c.arc(px + 0.014, py - 0.008, 0.007, 0, Math.PI * 2);
    c.fill();
  }
};

// ---- Zakopane: the Tatras with Giewont and its cross, wooden highlander houses, spruces.
const zakopane = (c: Ctx, P: Palette): void => {
  sky(c, P, 0.2);
  const rock = shade('#7d8796', P.shade * 0.8);
  const rock2 = shade('#5c6573', P.shade * 0.8);
  const snowy = P.snow || P.sun === 'morning';
  // back range
  poly(c, [-1, 0.25, -0.75, -0.15, -0.55, 0.05, -0.3, -0.25, -0.05, 0.05, 0.2, -0.2, 0.5, 0.05, 0.75, -0.18, 1, 0.1, 1, 0.4, -1, 0.4], rock2);
  // Giewont, the sleeping knight
  poly(c, [-0.75, 0.35, -0.45, -0.05, -0.2, -0.1, -0.02, -0.35, 0.08, -0.38, 0.12, -0.3, 0.3, -0.12, 0.55, 0.0, 0.8, 0.35], rock);
  if (snowy) {
    const cap = '#f5f9ff';
    poly(c, [-0.13, -0.2, -0.02, -0.35, 0.08, -0.38, 0.12, -0.3, 0.2, -0.2, 0.12, -0.22, 0.05, -0.27, -0.05, -0.22], cap);
    poly(c, [-0.36, -0.2, -0.3, -0.25, -0.24, -0.19, -0.3, -0.21], cap);
    poly(c, [0.14, -0.15, 0.2, -0.2, 0.27, -0.14, 0.2, -0.16], cap);
    poly(c, [0.68, -0.12, 0.75, -0.18, 0.82, -0.11, 0.75, -0.13], cap);
    poly(c, [-0.82, -0.08, -0.75, -0.15, -0.68, -0.08, -0.75, -0.1], cap);
    if (P.snow) {
      poly(c, [-0.5, 0.0, -0.45, -0.05, -0.32, -0.08, -0.2, -0.1, -0.13, -0.2, -0.05, -0.22, 0.12, -0.22, 0.3, -0.12, 0.45, -0.05, 0.4, 0.02, 0.2, -0.05, 0.0, -0.1, -0.25, -0.02], 'rgba(245,249,255,0.85)');
    }
  }
  // the cross on the summit
  c.strokeStyle = shade('#e8e8e8', P.shade * 0.3);
  c.lineWidth = 0.008;
  c.beginPath();
  c.moveTo(0.05, -0.38);
  c.lineTo(0.05, -0.47);
  c.moveTo(0.025, -0.44);
  c.lineTo(0.075, -0.44);
  c.stroke();

  // forest line
  const r = rand(77);
  for (let i = 0; i < 26; i++) pine(c, P, -0.95 + i * 0.077 + r() * 0.03, 0.36 + r() * 0.05, 0.7 + r() * 0.3);
  groundFill(c, P, 0.4);

  // wooden houses
  const log = shade('#7a4a26', P.shade);
  const log2 = shade('#5c361b', P.shade);
  const roof = shade('#3b2a1e', P.shade);
  const house = (x: number, w: number, h: number, seed: number): void => {
    const base = GROUND + 0.05;
    rect(c, x, base - h, w, h, log);
    c.strokeStyle = log2;
    c.lineWidth = 0.004;
    for (let y = base - h + 0.02; y < base; y += 0.022) {
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + w, y);
      c.stroke();
    }
    // the very steep shingled roof, with the little gable at the top
    poly(c, [x - 0.04, base - h, x + w + 0.04, base - h, x + w / 2, base - h - w * 0.95], roof);
    poly(c, [x + w / 2 - 0.03, base - h - w * 0.62, x + w / 2 + 0.03, base - h - w * 0.62, x + w / 2, base - h - w * 0.8], shade('#d9b88c', P.shade));
    snowLine(c, P, [x - 0.04, base - h, x + w / 2, base - h - w * 0.95, x + w + 0.04, base - h], 0.022);
    windows(c, P, x + 0.02, base - h + 0.02, w - 0.04, h * 0.5, 2, 1, seed, 0.5);
    rect(c, x + w * 0.4, base - 0.06, w * 0.2, 0.06, log2);
  };
  house(-0.72, 0.2, 0.13, 61);
  house(0.42, 0.24, 0.15, 62);
  house(-0.12, 0.16, 0.11, 63);
  pine(c, P, -0.3, GROUND + 0.1, 1.5);
  pine(c, P, 0.25, GROUND + 0.13, 1.3);
  pine(c, P, 0.78, GROUND + 0.1, 1.6);
  // smoke from a chimney in winter
  if (P.snow) {
    c.fillStyle = 'rgba(220,225,240,0.35)';
    for (let i = 0; i < 5; i++) {
      c.beginPath();
      c.arc(0.58 + i * 0.03, GROUND - 0.22 - i * 0.05, 0.02 + i * 0.006, 0, Math.PI * 2);
      c.fill();
    }
  }
};

// ---- Sopot: the Baltic, the pier, the lighthouse, the Crooked House.
const sopot = (c: Ctx, P: Palette): void => {
  const horizon = 0.12;
  sky(c, P, horizon);
  // sea
  const sea = c.createLinearGradient(0, horizon, 0, 0.45);
  sea.addColorStop(0, shade(P.snow ? '#2f4f7a' : '#2f7fb5', P.shade * 0.6));
  sea.addColorStop(1, shade(P.snow ? '#5d7ea6' : '#6ab8dd', P.shade * 0.6));
  c.fillStyle = sea;
  c.fillRect(-1, horizon, 2, 0.4);
  c.strokeStyle = 'rgba(255,255,255,0.45)';
  c.lineWidth = 0.004;
  const r = rand(5);
  for (let i = 0; i < 18; i++) {
    const wx = r() * 2 - 1;
    const wy = horizon + 0.03 + r() * 0.28;
    c.beginPath();
    c.moveTo(wx, wy);
    c.quadraticCurveTo(wx + 0.03, wy - 0.01, wx + 0.06, wy);
    c.stroke();
  }
  // sailing boat
  if (!P.snow) {
    poly(c, [-0.2, 0.2, -0.08, 0.2, -0.1, 0.22, -0.18, 0.22], '#fff');
    poly(c, [-0.14, 0.19, -0.14, 0.06, -0.08, 0.19], '#f5f5f5');
  }
  // beach
  const sand = P.snow ? '#eef3fb' : shade('#ecd49b', P.shade);
  c.fillStyle = sand;
  c.beginPath();
  c.moveTo(-1, 0.42);
  c.quadraticCurveTo(0, 0.36, 1, 0.42);
  c.lineTo(1, 1.2);
  c.lineTo(-1, 1.2);
  c.fill();

  // the pier, going out to sea
  const wood = shade('#c9a877', P.shade);
  const post = shade('#6a4a30', P.shade);
  c.fillStyle = wood;
  c.beginPath();
  c.moveTo(0.05, 0.42);
  c.lineTo(0.24, 0.42);
  c.lineTo(0.52, 0.16);
  c.lineTo(0.47, 0.16);
  c.fill();
  c.strokeStyle = post;
  c.lineWidth = 0.004;
  for (let t = 0; t <= 1; t += 0.1) {
    const x = 0.05 + (0.47 - 0.05) * t;
    const y = 0.42 + (0.16 - 0.42) * t;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x, y + 0.03 * (1 - t) + 0.008);
    c.stroke();
  }
  // pier lamps
  for (let t = 0.1; t < 1; t += 0.2) {
    const x = 0.12 + (0.5 - 0.12) * t;
    const y = 0.42 + (0.16 - 0.42) * t;
    c.fillStyle = P.snow ? '#ffd66b' : '#444';
    c.beginPath();
    c.arc(x, y - 0.03 * (1 - t * 0.6), 0.006, 0, Math.PI * 2);
    c.fill();
  }
  // the pier-head pavilion
  rect(c, 0.46, 0.115, 0.08, 0.045, shade('#f0f0f0', P.shade));
  poly(c, [0.45, 0.115, 0.55, 0.115, 0.5, 0.085], shade('#2f6c8f', P.shade));

  // the lighthouse (a brick tower next to the spa house)
  const lx = -0.5;
  const brick = shade('#b8553a', P.shade);
  poly(c, [lx - 0.045, 0.4, lx + 0.045, 0.4, lx + 0.03, -0.05, lx - 0.03, -0.05], brick);
  rect(c, lx - 0.04, -0.07, 0.08, 0.02, shade('#7e3a28', P.shade));
  rect(c, lx - 0.025, -0.13, 0.05, 0.06, P.snow ? '#ffe9a6' : shade('#d7ecf5', P.shade));
  c.fillStyle = shade('#2d5b4f', P.shade);
  c.beginPath();
  c.arc(lx, -0.13, 0.03, Math.PI, 0);
  c.fill();
  windows(c, P, lx - 0.02, 0.0, 0.04, 0.35, 1, 4, 71, 0.5);
  if (P.snow) {
    c.fillStyle = 'rgba(255,240,170,0.25)';
    poly(c, [lx, -0.1, -1, -0.3, -1, 0.05], 'rgba(255,240,170,0.18)');
  }
  // spa house
  rect(c, lx + 0.05, 0.2, 0.32, 0.2, shade('#f2ead8', P.shade));
  poly(c, [lx + 0.04, 0.2, lx + 0.38, 0.2, lx + 0.3, 0.14, lx + 0.12, 0.14], shade('#3f6e8c', P.shade));
  snowLine(c, P, [lx + 0.12, 0.14, lx + 0.3, 0.14]);
  windows(c, P, lx + 0.07, 0.22, 0.28, 0.14, 7, 2, 72, 0.5);

  // the Crooked House: a building that seems to melt
  const kx = -0.95;
  c.fillStyle = shade('#e9e2d2', P.shade);
  c.beginPath();
  c.moveTo(kx, 0.45);
  c.bezierCurveTo(kx - 0.02, 0.35, kx + 0.04, 0.3, kx + 0.01, 0.2);
  c.bezierCurveTo(kx + 0.1, 0.16, kx + 0.2, 0.24, kx + 0.3, 0.19);
  c.bezierCurveTo(kx + 0.34, 0.28, kx + 0.28, 0.36, kx + 0.33, 0.45);
  c.fill();
  c.fillStyle = shade('#3f7f9e', P.shade);
  c.beginPath();
  c.moveTo(kx - 0.01, 0.21);
  c.bezierCurveTo(kx + 0.03, 0.1, kx + 0.08, 0.16, kx + 0.12, 0.1);
  c.bezierCurveTo(kx + 0.18, 0.06, kx + 0.24, 0.14, kx + 0.32, 0.18);
  c.bezierCurveTo(kx + 0.2, 0.24, kx + 0.1, 0.16, kx - 0.01, 0.21);
  c.fill();
  if (P.snow) {
    c.strokeStyle = '#fff';
    c.lineWidth = 0.014;
    c.beginPath();
    c.moveTo(kx + 0.0, 0.18);
    c.bezierCurveTo(kx + 0.03, 0.1, kx + 0.08, 0.15, kx + 0.12, 0.1);
    c.bezierCurveTo(kx + 0.18, 0.06, kx + 0.24, 0.14, kx + 0.31, 0.17);
    c.stroke();
  }
  c.fillStyle = P.snow ? P.window : shade('#6f8fb8', P.shade);
  for (const [wx, wy, a] of [
    [kx + 0.06, 0.26, 0.3],
    [kx + 0.15, 0.25, -0.2],
    [kx + 0.24, 0.27, 0.25],
    [kx + 0.07, 0.36, -0.2],
    [kx + 0.17, 0.37, 0.15],
    [kx + 0.26, 0.37, -0.3],
  ] as const) {
    c.save();
    c.translate(wx, wy);
    c.rotate(a);
    c.beginPath();
    c.ellipse(0, 0, 0.025, 0.03, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
  // deck chairs or snowmen
  if (P.snow) {
    for (const sx of [0.45, -0.2]) {
      c.fillStyle = '#ffffff';
      for (const [dy, rr] of [
        [0, 0.035],
        [-0.05, 0.026],
        [-0.088, 0.018],
      ] as const) {
        c.beginPath();
        c.arc(sx, GROUND + 0.05 + dy, rr, 0, Math.PI * 2);
        c.fill();
      }
      poly(c, [sx, GROUND - 0.038, sx + 0.025, GROUND - 0.034, sx, GROUND - 0.03], '#ff8a2a');
      rect(c, sx - 0.018, GROUND - 0.07, 0.036, 0.008, '#c8102e');
    }
  } else {
    const stripes = ['#e63946', '#2a9df4', '#f4a261'];
    stripes.forEach((col, i) => {
      const bx = 0.32 + i * 0.13;
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(bx, GROUND + 0.04);
      c.arc(bx, GROUND + 0.04, 0.06, Math.PI, 0);
      c.fill();
      rect(c, bx - 0.002, GROUND + 0.04, 0.004, 0.09, '#555');
    });
  }
};

const drawers: Record<City, (c: Ctx, P: Palette) => void> = { warszawa, krakow, zakopane, sopot };

/** Paints the city at a size of px by px (the globe's diameter), clipped to the circle. */
export const paintScene = (city: City, season: Season, px: number): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  canvas.width = px;
  canvas.height = px;
  const c = canvas.getContext('2d');
  if (!c) return canvas;
  c.translate(px / 2, px / 2);
  c.scale(px / 2, px / 2);
  c.beginPath();
  c.arc(0, 0, 1, 0, Math.PI * 2);
  c.clip();
  drawers[city](c, palettes[season]);
  return canvas;
};
