// The Polish things that fall when the globe is shaken. Each one is painted once, on a small canvas.
import type { City } from './scene';

export interface ItemKind {
  name: string;
  sprite: HTMLCanvasElement;
  aspect: number; // width / height
}

const SIZE = 128;

const canvas = (w = SIZE, h = SIZE): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const c = cv.getContext('2d');
  if (!c) throw new Error('No 2D canvas');
  return [cv, c];
};

const emoji = (char: string): HTMLCanvasElement => {
  const [cv, c] = canvas();
  c.font = `${SIZE * 0.78}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(char, SIZE / 2, SIZE * 0.56);
  return cv;
};

const pierog = (): HTMLCanvasElement => {
  const [cv, c] = canvas();
  const cx = 64;
  const cy = 80;
  const r = 52;
  c.beginPath();
  c.moveTo(cx - r, cy);
  c.arc(cx, cy, r, Math.PI, 0);
  c.quadraticCurveTo(cx, cy + 14, cx - r, cy);
  const g = c.createLinearGradient(0, cy - r, 0, cy);
  g.addColorStop(0, '#fbe7b5');
  g.addColorStop(1, '#e8c57f');
  c.fillStyle = g;
  c.fill();
  c.strokeStyle = '#c99a4c';
  c.lineWidth = 3;
  c.stroke();
  // crimped edge
  c.fillStyle = '#f5d99a';
  for (let a = Math.PI; a <= Math.PI * 2 + 0.01; a += 0.26) {
    c.beginPath();
    c.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 7, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }
  // a few golden fried spots and a bit of fried onion
  c.fillStyle = 'rgba(190,120,40,0.45)';
  for (const [x, y, s] of [
    [50, 60, 6],
    [78, 52, 5],
    [66, 70, 4],
  ] as const) {
    c.beginPath();
    c.arc(x, y, s, 0, Math.PI * 2);
    c.fill();
  }
  c.strokeStyle = '#a5651f';
  c.lineWidth = 3;
  c.beginPath();
  c.arc(60, 46, 6, 0.3, 2.8);
  c.stroke();
  return cv;
};

const flag = (): HTMLCanvasElement => {
  const [cv, c] = canvas();
  c.fillStyle = '#7a5530';
  c.fillRect(14, 10, 6, 110);
  const wave = (y0: number, y1: number, colour: string): void => {
    c.beginPath();
    c.moveTo(20, y0);
    for (let x = 20; x <= 118; x += 4) c.lineTo(x, y0 + Math.sin((x - 20) / 14) * 5);
    for (let x = 118; x >= 20; x -= 4) c.lineTo(x, y1 + Math.sin((x - 20) / 14) * 5);
    c.closePath();
    c.fillStyle = colour;
    c.fill();
  };
  wave(16, 46, '#ffffff');
  wave(46, 76, '#dc143c');
  c.strokeStyle = 'rgba(0,0,0,0.15)';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(20, 16);
  for (let x = 20; x <= 118; x += 4) c.lineTo(x, 16 + Math.sin((x - 20) / 14) * 5);
  c.lineTo(118, 76 + Math.sin(98 / 14) * 5);
  c.stroke();
  return cv;
};

const paczek = (): HTMLCanvasElement => {
  const [cv, c] = canvas();
  const g = c.createRadialGradient(54, 54, 8, 64, 66, 52);
  g.addColorStop(0, '#e8a659');
  g.addColorStop(0.75, '#b8692a');
  g.addColorStop(1, '#8a4a1c');
  c.fillStyle = g;
  c.beginPath();
  c.ellipse(64, 66, 52, 46, 0, 0, Math.PI * 2);
  c.fill();
  // pale ring around the middle
  c.strokeStyle = 'rgba(250,220,160,0.7)';
  c.lineWidth = 6;
  c.beginPath();
  c.ellipse(64, 74, 50, 10, 0, 0.2, Math.PI - 0.2);
  c.stroke();
  // glaze
  c.fillStyle = 'rgba(255,255,255,0.85)';
  c.beginPath();
  c.moveTo(22, 52);
  c.bezierCurveTo(40, 28, 90, 26, 106, 52);
  c.bezierCurveTo(100, 62, 94, 50, 88, 60);
  c.bezierCurveTo(80, 70, 74, 54, 64, 62);
  c.bezierCurveTo(54, 70, 48, 54, 38, 62);
  c.bezierCurveTo(30, 66, 28, 56, 22, 52);
  c.fill();
  // candied orange peel
  c.fillStyle = '#f07c1e';
  for (const [x, y] of [
    [50, 44],
    [70, 38],
    [84, 48],
  ] as const) {
    c.fillRect(x, y, 7, 4);
  }
  return cv;
};

const kielbasa = (): HTMLCanvasElement => {
  const [cv, c] = canvas();
  c.lineCap = 'round';
  c.strokeStyle = '#7c2b1b';
  c.lineWidth = 30;
  c.beginPath();
  c.arc(64, 120, 78, Math.PI * 1.2, Math.PI * 1.8);
  c.stroke();
  c.strokeStyle = 'rgba(255,180,150,0.35)';
  c.lineWidth = 6;
  c.beginPath();
  c.arc(64, 120, 84, Math.PI * 1.25, Math.PI * 1.75);
  c.stroke();
  // fat specks
  c.fillStyle = 'rgba(255,220,200,0.6)';
  for (let a = 1.25; a < 1.76; a += 0.07) {
    const rr = 74 + ((a * 100) % 7);
    c.beginPath();
    c.arc(64 + Math.cos(a * Math.PI) * rr, 120 + Math.sin(a * Math.PI) * rr, 2, 0, Math.PI * 2);
    c.fill();
  }
  // tied ends
  c.strokeStyle = '#d9c39a';
  c.lineWidth = 3;
  for (const a of [1.2, 1.8]) {
    const x = 64 + Math.cos(a * Math.PI) * 78;
    const y = 120 + Math.sin(a * Math.PI) * 78;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + (a < 1.5 ? -10 : 10), y - 8);
    c.stroke();
  }
  return cv;
};

const ogorek = (): HTMLCanvasElement => {
  const [cv, c] = canvas();
  c.save();
  c.translate(64, 64);
  c.rotate(-0.5);
  const g = c.createLinearGradient(0, -20, 0, 20);
  g.addColorStop(0, '#9cbc4a');
  g.addColorStop(1, '#4f7a25');
  c.fillStyle = g;
  c.beginPath();
  c.ellipse(0, 0, 54, 20, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = 'rgba(40,70,20,0.5)';
  for (let i = -44; i <= 44; i += 11) {
    c.beginPath();
    c.arc(i, ((i * 7) % 13) - 6, 2.5, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
  // dill
  c.strokeStyle = '#3e8a2c';
  c.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    c.beginPath();
    c.moveTo(92, 26);
    c.lineTo(92 + Math.cos(i) * 16, 26 + Math.sin(i) * 16 - 6);
    c.stroke();
  }
  return cv;
};

const obwarzanek = (): HTMLCanvasElement => {
  const [cv, c] = canvas();
  c.lineWidth = 26;
  c.strokeStyle = '#b8742f';
  c.beginPath();
  c.arc(64, 64, 40, 0, Math.PI * 2);
  c.stroke();
  // the twist
  c.strokeStyle = 'rgba(120,60,20,0.55)';
  c.lineWidth = 3;
  for (let a = 0; a < Math.PI * 2; a += 0.35) {
    c.beginPath();
    c.moveTo(64 + Math.cos(a) * 28, 64 + Math.sin(a) * 28);
    c.lineTo(64 + Math.cos(a + 0.25) * 52, 64 + Math.sin(a + 0.25) * 52);
    c.stroke();
  }
  // sesame and poppy seeds
  for (let i = 0; i < 60; i++) {
    const a = i * 2.4;
    const rr = 30 + ((i * 37) % 20);
    c.fillStyle = i % 3 === 0 ? '#2a2a33' : '#fff3cf';
    c.beginPath();
    c.ellipse(64 + Math.cos(a) * rr, 64 + Math.sin(a) * rr, 2.2, 1.2, a, 0, Math.PI * 2);
    c.fill();
  }
  return cv;
};

const oscypek = (): HTMLCanvasElement => {
  const [cv, c] = canvas();
  c.save();
  c.translate(64, 64);
  c.rotate(-0.35);
  const g = c.createLinearGradient(-50, 0, 50, 0);
  g.addColorStop(0, '#c98a3a');
  g.addColorStop(0.5, '#f0c271');
  g.addColorStop(1, '#c98a3a');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(-56, 0);
  c.quadraticCurveTo(-30, -26, 0, -24);
  c.quadraticCurveTo(30, -26, 56, 0);
  c.quadraticCurveTo(30, 26, 0, 24);
  c.quadraticCurveTo(-30, 26, -56, 0);
  c.fill();
  c.clip();
  c.strokeStyle = 'rgba(120,70,20,0.55)';
  c.lineWidth = 2;
  for (let x = -60; x < 60; x += 9) {
    c.beginPath();
    c.moveTo(x, -26);
    c.lineTo(x + 18, 26);
    c.moveTo(x + 18, -26);
    c.lineTo(x, 26);
    c.stroke();
  }
  c.restore();
  return cv;
};

const goralHat = (): HTMLCanvasElement => {
  const [cv, c] = canvas();
  c.fillStyle = '#1b1b1f';
  c.beginPath();
  c.ellipse(64, 84, 58, 14, 0, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.moveTo(34, 84);
  c.lineTo(38, 50);
  c.quadraticCurveTo(64, 38, 90, 50);
  c.lineTo(94, 84);
  c.fill();
  // band with little white shells
  c.fillStyle = '#c8102e';
  c.fillRect(36, 68, 56, 8);
  c.fillStyle = '#fff8e6';
  for (let x = 40; x <= 88; x += 8) {
    c.beginPath();
    c.ellipse(x, 72, 3, 2.2, 0, 0, Math.PI * 2);
    c.fill();
  }
  // a feather
  c.strokeStyle = '#4a7a3a';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(86, 66);
  c.quadraticCurveTo(108, 40, 104, 18);
  c.stroke();
  return cv;
};

const bursztyn = (): HTMLCanvasElement => {
  const [cv, c] = canvas();
  const g = c.createRadialGradient(54, 50, 4, 64, 64, 56);
  g.addColorStop(0, '#ffe08a');
  g.addColorStop(0.5, '#f39a1e');
  g.addColorStop(1, '#a8510c');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(30, 40);
  c.quadraticCurveTo(60, 10, 96, 30);
  c.quadraticCurveTo(118, 64, 94, 98);
  c.quadraticCurveTo(60, 120, 30, 96);
  c.quadraticCurveTo(10, 66, 30, 40);
  c.fill();
  c.fillStyle = 'rgba(255,255,255,0.6)';
  c.beginPath();
  c.ellipse(52, 44, 12, 6, -0.6, 0, Math.PI * 2);
  c.fill();
  // a tiny prehistoric fly
  c.fillStyle = 'rgba(60,30,10,0.7)';
  c.beginPath();
  c.ellipse(72, 74, 4, 6, 0.5, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = 'rgba(60,30,10,0.5)';
  c.lineWidth = 1.5;
  c.beginPath();
  c.ellipse(66, 70, 6, 3, -0.4, 0, Math.PI * 2);
  c.ellipse(78, 70, 6, 3, 0.4, 0, Math.PI * 2);
  c.stroke();
  return cv;
};

const gofr = (): HTMLCanvasElement => {
  const [cv, c] = canvas();
  c.fillStyle = '#e2a44f';
  c.beginPath();
  c.roundRect(20, 40, 88, 64, 10);
  c.fill();
  c.strokeStyle = '#b0742a';
  c.lineWidth = 3;
  for (let x = 32; x < 108; x += 14) {
    c.beginPath();
    c.moveTo(x, 40);
    c.lineTo(x, 104);
    c.stroke();
  }
  for (let y = 52; y < 104; y += 14) {
    c.beginPath();
    c.moveTo(20, y);
    c.lineTo(108, y);
    c.stroke();
  }
  // whipped cream and strawberries
  c.fillStyle = '#ffffff';
  for (const [x, y, r] of [
    [44, 40, 16],
    [64, 34, 18],
    [84, 40, 16],
    [64, 24, 11],
  ] as const) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = '#e3263b';
  for (const [x, y] of [
    [50, 26],
    [78, 28],
  ] as const) {
    c.beginPath();
    c.moveTo(x - 8, y - 4);
    c.quadraticCurveTo(x, y + 16, x + 8, y - 4);
    c.quadraticCurveTo(x, y - 10, x - 8, y - 4);
    c.fill();
  }
  c.fillStyle = '#5a2a14';
  c.beginPath();
  c.moveTo(30, 60);
  c.quadraticCurveTo(64, 70, 100, 58);
  c.lineTo(100, 64);
  c.quadraticCurveTo(64, 78, 30, 66);
  c.fill();
  return cv;
};

const zapiekanka = (): HTMLCanvasElement => {
  const [cv, c] = canvas();
  c.save();
  c.translate(64, 64);
  c.rotate(-0.4);
  c.fillStyle = '#d99a4e';
  c.beginPath();
  c.roundRect(-58, -16, 116, 34, 14);
  c.fill();
  c.fillStyle = '#ffd84d';
  c.beginPath();
  c.roundRect(-54, -18, 108, 20, 8);
  c.fill();
  c.fillStyle = '#8a6a4a';
  for (let x = -44; x < 50; x += 16) {
    c.beginPath();
    c.ellipse(x, -9, 5, 3.5, 0, 0, Math.PI * 2);
    c.fill();
  }
  c.strokeStyle = '#d0162b';
  c.lineWidth = 4;
  c.lineJoin = 'round';
  c.beginPath();
  for (let x = -50; x <= 50; x += 10) c.lineTo(x, x % 20 === 0 ? -16 : -4);
  c.stroke();
  c.restore();
  return cv;
};

const palac = (): HTMLCanvasElement => {
  const [cv, c] = canvas();
  c.fillStyle = '#d8c7a2';
  const tiers: [number, number, number][] = [
    [70, 120, 26],
    [48, 94, 18],
    [34, 76, 16],
    [24, 60, 14],
    [16, 46, 10],
  ];
  for (const [w, b, h] of tiers) c.fillRect(64 - w / 2, b - h, w, h);
  c.beginPath();
  c.moveTo(56, 36);
  c.lineTo(72, 36);
  c.lineTo(64, 4);
  c.fill();
  c.fillStyle = '#ffd66b';
  for (let x = 34; x < 96; x += 8) c.fillRect(x, 100, 4, 8);
  for (let x = 46; x < 84; x += 7) c.fillRect(x, 80, 3, 7);
  return cv;
};

const make = (name: string, sprite: HTMLCanvasElement): ItemKind => ({ name, sprite, aspect: 1 });

let cache: Record<City | 'common', ItemKind[]> | null = null;

export const itemSets = (): Record<City | 'common', ItemKind[]> => {
  if (cache) return cache;
  const pierogi = make('Pierogi!', pierog());
  const flaga = make('Biało-czerwona!', flag());
  cache = {
    common: [
      pierogi,
      pierogi,
      pierogi,
      flaga,
      flaga,
      make('Pączek!', paczek()),
      make('Kiełbasa!', kielbasa()),
      make('Ogórek kiszony!', ogorek()),
    ],
    warszawa: [
      make('Syrenka!', emoji('🧜‍♀️')),
      make('Pałac Kultury!', palac()),
      make('Zapiekanka!', zapiekanka()),
      make('Tramwaj!', emoji('🚋')),
    ],
    krakow: [
      make('Obwarzanek!', obwarzanek()),
      make('Obwarzanek!', obwarzanek()),
      make('Smok Wawelski!', emoji('🐉')),
      make('Gołąb z Rynku!', emoji('🕊️')),
      make('Hejnał!', emoji('🎺')),
    ],
    zakopane: [
      make('Oscypek!', oscypek()),
      make('Oscypek!', oscypek()),
      make('Kapelusz góralski!', goralHat()),
      make('Owca!', emoji('🐑')),
      make('Narty!', emoji('🎿')),
    ],
    sopot: [
      make('Bursztyn!', bursztyn()),
      make('Bursztyn!', bursztyn()),
      make('Gofr z bitą śmietaną!', gofr()),
      make('Ryba ze smażalni!', emoji('🐟')),
      make('Mewa!', emoji('🐦')),
      make('Kotwica!', emoji('⚓')),
    ],
  };
  return cache;
};
