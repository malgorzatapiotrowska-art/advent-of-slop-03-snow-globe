import './style.css';
import { Anthem } from './anthem';
import { itemSets, type ItemKind } from './items';
import { GROUND, paintScene, type City, type Season } from './scene';

const cityNames: Record<City, string> = {
  warszawa: 'Warszawa',
  krakow: 'Kraków',
  zakopane: 'Zakopane',
  sopot: 'Sopot',
};
const seasonNames: Record<Season, string> = { winter: 'zima', spring: 'wiosna', summer: 'lato', autumn: 'jesień' };
const seasonBackdrop: Record<Season, [string, string]> = {
  winter: ['#0a1430', '#24345f'],
  spring: ['#2b5d73', '#9fd3c7'],
  summer: ['#0f4c81', '#5fb0e5'],
  autumn: ['#4a1f16', '#b5562b'],
};

const app = document.querySelector<HTMLElement>('#app');
if (app === null) throw new Error('Missing #app in index.html');

app.innerHTML = `
  <header class="title">
    <h1>Polska <span>w śnieżnej kuli</span></h1>
    <p>Grab the globe and shake it. Something very Polish will fall from the sky.</p>
  </header>
  <canvas id="globe" aria-label="A snow globe with a Polish city inside"></canvas>
  <p class="hint" id="hint">🎺 Tap anywhere to start Mazurek Dąbrowskiego</p>
  <nav class="controls" aria-label="Globe controls">
    <div class="group" role="group" aria-label="City">
      ${(Object.keys(cityNames) as City[])
        .map((c, i) => `<button data-city="${c}" title="Key ${i + 1}">${cityNames[c]}</button>`)
        .join('')}
    </div>
    <div class="group" role="group" aria-label="Season">
      <button data-season="winter">❄️ Zima</button>
      <button data-season="spring">🌸 Wiosna</button>
      <button data-season="summer">☀️ Lato</button>
      <button data-season="autumn">🍂 Jesień</button>
    </div>
    <div class="group">
      <button id="shake" class="big" title="Key S">Potrząśnij!</button>
      <button id="music" title="Key M">🔇 Hymn</button>
    </div>
  </nav>
`;

const canvas = document.querySelector<HTMLCanvasElement>('#globe');
const ctx = canvas?.getContext('2d');
if (!canvas || !ctx) throw new Error('No canvas');
const hint = document.querySelector<HTMLElement>('#hint');
const musicButton = document.querySelector<HTMLButtonElement>('#music');
const shakeButton = document.querySelector<HTMLButtonElement>('#shake');

const anthem = new Anthem();
let musicWanted = true;

// ---------- state
let city: City = 'warszawa';
let season: Season = 'winter';
let W = 0;
let H = 0;
let dpr = 1;
let R = 100;
let cx = 0;
let cy = 0;

const scenes = new Map<string, HTMLCanvasElement>();
const scene = (c: City, s: Season): HTMLCanvasElement => {
  const px = Math.round(R * 2 * dpr);
  const key = `${c}-${s}-${px}`;
  let cv = scenes.get(key);
  if (!cv) {
    cv = paintScene(c, s, px);
    scenes.set(key, cv);
  }
  return cv;
};
let fadeFrom: HTMLCanvasElement | null = null;
let fadeT = 1;

const resize = (): void => {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;
  const controls = document.querySelector<HTMLElement>('.controls')?.offsetHeight ?? 140;
  const title = document.querySelector<HTMLElement>('.title')?.offsetHeight ?? 70;
  const free = H - controls - title - 40;
  R = Math.max(60, Math.min(W * 0.4, free / 2.35));
  cx = W / 2;
  cy = title + 20 + Math.max(0, (free - R * 2.35) / 2) + R * 1.05;
  scenes.clear();
};

// ---------- particles: the snow (or petals, or leaves) floating in the water
type PKind = 'snow' | 'petal' | 'spark' | 'leaf';
const kindFor: Record<Season, PKind> = { winter: 'snow', spring: 'petal', summer: 'spark', autumn: 'leaf' };
const leafColours = ['#e0571f', '#f0a12a', '#c43a1d', '#e8c23a'];
const petalColours = ['#ffd1e3', '#ffb3cf', '#fff3f8'];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vr: number;
  phase: number;
  floor: number;
  kind: PKind;
  colour: string;
}

const colourFor = (k: PKind): string =>
  k === 'leaf'
    ? (leafColours[Math.floor(Math.random() * leafColours.length)] ?? '#e0571f')
    : k === 'petal'
      ? (petalColours[Math.floor(Math.random() * petalColours.length)] ?? '#ffd1e3')
      : k === 'spark'
        ? '#fff2a8'
        : '#ffffff';

const newParticle = (anywhere: boolean): Particle => {
  const x = (Math.random() * 2 - 1) * 0.85;
  const top = -Math.sqrt(Math.max(0, 0.9 - x * x));
  const kind = kindFor[season];
  return {
    x,
    y: anywhere ? top + Math.random() * (1.6 + top * -0.2) : top + 0.02,
    vx: 0,
    vy: 0.05,
    size: kind === 'snow' ? 0.006 + Math.random() * 0.012 : 0.012 + Math.random() * 0.012,
    rot: Math.random() * 6,
    vr: (Math.random() - 0.5) * 3,
    phase: Math.random() * 10,
    floor: GROUND + 0.05 + Math.random() * 0.4,
    kind,
    colour: colourFor(kind),
  };
};
const particles: Particle[] = Array.from({ length: 280 }, () => newParticle(true));

const terminal: Record<PKind, number> = { snow: 0.07, petal: 0.09, spark: 0.035, leaf: 0.11 };

// ---------- falling things
interface Item {
  kind: ItemKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  size: number;
  depth: number;
  age: number;
}
const items: Item[] = [];

interface Caption {
  text: string;
  x: number;
  age: number;
}
const captions: Caption[] = [];
let lastCaption = 0;

const spawnItem = (now: number): void => {
  const sets = itemSets();
  const pool = Math.random() < 0.5 ? sets.common : sets[city];
  const kind = pool[Math.floor(Math.random() * pool.length)];
  if (!kind) return;
  const x = (Math.random() * 2 - 1) * 0.6;
  items.push({
    kind,
    x,
    y: -Math.sqrt(0.85 - x * x) + 0.1,
    vx: (Math.random() - 0.5) * 0.3,
    vy: 0.1,
    rot: Math.random() * 6,
    vr: (Math.random() - 0.5) * 4,
    size: 0.15 + Math.random() * 0.06,
    depth: Math.random(),
    age: 0,
  });
  if (items.length > 42) items.shift();
  if (now - lastCaption > 0.45) {
    lastCaption = now;
    captions.push({ text: kind.name, x: x * 0.9, age: 0 });
    if (captions.length > 6) captions.shift();
  }
};

// ---------- the globe's own motion (being shaken)
let offX = 0;
let offY = 0;
let velX = 0;
let velY = 0;
let energy = 0;
let spawnBudget = 0;
let dragging = false;
let grabX = 0;
let grabY = 0;
let targetX = 0;
let targetY = 0;
let moved = 0;
let autoShake = -1; // seconds since an automatic shake began, -1 = none

const startAutoShake = (): void => {
  autoShake = 0;
};

const pointerInGlobe = (x: number, y: number): boolean => {
  const dx = x - (cx + offX);
  const dy = y - (cy + offY);
  return Math.hypot(dx, dy) < R * 1.05 || (Math.abs(dx) < R * 0.9 && dy > 0 && dy < R * 1.3);
};

canvas.addEventListener('pointerdown', (e) => {
  wakeMusic();
  if (!pointerInGlobe(e.clientX, e.clientY)) return;
  dragging = true;
  moved = 0;
  grabX = e.clientX - offX;
  grabY = e.clientY - offY;
  targetX = offX;
  targetY = offY;
  canvas.setPointerCapture(e.pointerId);
  canvas.classList.add('grabbing');
});
canvas.addEventListener('pointermove', (e) => {
  canvas.classList.toggle('grab', pointerInGlobe(e.clientX, e.clientY));
  if (!dragging) return;
  let tx = e.clientX - grabX;
  let ty = e.clientY - grabY;
  const len = Math.hypot(tx, ty);
  const max = R * 0.4;
  if (len > max) {
    tx *= max / len;
    ty *= max / len;
  }
  moved += Math.hypot(tx - targetX, ty - targetY);
  targetX = tx;
  targetY = ty;
});
const release = (): void => {
  if (!dragging) return;
  dragging = false;
  canvas.classList.remove('grabbing');
  if (moved < 6) startAutoShake(); // a simple tap shakes it too
};
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);

// Shaking the phone shakes the globe.
let motionAsked = false;
const askMotion = async (): Promise<void> => {
  if (motionAsked) return;
  motionAsked = true;
  const DME = window.DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> } | undefined;
  try {
    if (DME?.requestPermission) await DME.requestPermission();
  } catch {
    /* no motion, that is fine */
  }
};
let lastMotion = 0;
window.addEventListener('devicemotion', (e) => {
  const a = e.acceleration;
  if (!a) return;
  const m = Math.hypot(a.x ?? 0, a.y ?? 0, a.z ?? 0);
  const now = performance.now();
  if (m > 14 && now - lastMotion > 600) {
    lastMotion = now;
    startAutoShake();
  }
});

// ---------- controls
const setCity = (c: City): void => {
  if (c === city) return;
  fadeFrom = scene(city, season);
  fadeT = 0;
  city = c;
  // things from the old city sink away
  for (const it of items) it.age = Math.max(it.age, 15);
  updateButtons();
};
const setSeason = (s: Season): void => {
  if (s === season) return;
  fadeFrom = scene(city, season);
  fadeT = 0;
  season = s;
  for (const p of particles) {
    if (Math.random() < 0.6) {
      p.kind = kindFor[s];
      p.colour = colourFor(p.kind);
      p.size = p.kind === 'snow' ? 0.006 + Math.random() * 0.012 : 0.012 + Math.random() * 0.012;
    }
  }
  const [a, b] = seasonBackdrop[s];
  document.body.style.setProperty('--bg-top', a);
  document.body.style.setProperty('--bg-bottom', b);
  updateButtons();
};
const updateButtons = (): void => {
  document.querySelectorAll<HTMLButtonElement>('[data-city]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.city === city));
  });
  document.querySelectorAll<HTMLButtonElement>('[data-season]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.season === season));
  });
};
document.querySelectorAll<HTMLButtonElement>('[data-city]').forEach((b) =>
  b.addEventListener('click', () => {
    wakeMusic();
    setCity(b.dataset.city as City);
  }),
);
document.querySelectorAll<HTMLButtonElement>('[data-season]').forEach((b) =>
  b.addEventListener('click', () => {
    wakeMusic();
    setSeason(b.dataset.season as Season);
  }),
);
shakeButton?.addEventListener('click', () => {
  wakeMusic();
  void askMotion();
  startAutoShake();
});

const showMusic = (): void => {
  if (musicButton) musicButton.textContent = anthem.playing ? '🔊 Hymn' : '🔇 Hymn';
};
musicButton?.addEventListener('click', (e) => {
  e.stopPropagation();
  musicWanted = !anthem.playing;
  if (musicWanted) anthem.start();
  else anthem.stop();
  hint?.classList.add('gone');
  showMusic();
});
// Browsers only allow sound after the first tap, so the anthem starts then.
const wakeMusic = (): void => {
  if (musicWanted && !anthem.playing) {
    anthem.start();
    showMusic();
  }
  hint?.classList.add('gone');
};
window.addEventListener('pointerdown', (e) => {
  if (e.target === musicButton) return;
  wakeMusic();
});
window.addEventListener('keydown', (e) => {
  const cities = Object.keys(cityNames) as City[];
  const n = Number(e.key);
  if (n >= 1 && n <= 4) setCity(cities[n - 1] ?? city);
  else if (e.key === 's' || e.key === 'S' || e.key === ' ') {
    e.preventDefault();
    startAutoShake();
  } else if (e.key === 'm' || e.key === 'M') musicButton?.click();
  if (e.key !== 'm' && e.key !== 'M') wakeMusic();
});

// ---------- simulation
let last = performance.now();
let clock = 0;
const step = (dt: number): void => {
  clock += dt;
  const prevVX = velX;
  const prevVY = velY;
  const px = offX;
  const py = offY;
  if (autoShake >= 0) {
    autoShake += dt;
    const d = Math.max(0, 1 - autoShake / 1.3);
    offX = Math.sin(autoShake * 26) * R * 0.17 * d;
    offY = Math.sin(autoShake * 19 + 1) * R * 0.08 * d;
    if (autoShake > 1.3) autoShake = -1;
  } else if (dragging) {
    const k = Math.min(1, dt * 30);
    offX += (targetX - offX) * k;
    offY += (targetY - offY) * k;
  } else {
    // a wobbly spring back to rest
    const ax = -offX * 120 - velX * 9;
    const ay = -offY * 120 - velY * 9;
    offX += (velX + ax * dt) * dt;
    offY += (velY + ay * dt) * dt;
  }
  velX = (offX - px) / dt;
  velY = (offY - py) / dt;
  const accX = (velX - prevVX) / dt;
  const accY = (velY - prevVY) / dt;
  const acc = Math.hypot(accX, accY);
  // The water lags behind the glass: contents get the opposite push.
  const impX = (-accX / R) * dt * 0.09;
  const impY = (-accY / R) * dt * 0.09;
  energy = Math.min(3, energy + (acc / R) * dt * 0.04);
  energy *= Math.exp(-1.4 * dt);

  if (energy > 0.35) {
    spawnBudget += energy * 5 * dt;
    while (spawnBudget >= 1) {
      spawnBudget -= 1;
      spawnItem(clock);
    }
  }

  for (const p of particles) {
    const j = 0.5 + Math.random();
    p.vx += impX * j + (Math.random() - 0.5) * energy * 0.6 * dt;
    p.vy += impY * j + (Math.random() - 0.5) * energy * 0.6 * dt;
    const drag = 1.3;
    p.vx -= p.vx * drag * dt;
    p.vy += (terminal[p.kind] - p.vy) * drag * dt;
    p.x += (p.vx + Math.sin(clock * 1.2 + p.phase) * 0.025) * dt;
    p.y += p.vy * dt;
    p.rot += p.vr * dt * (1 + energy);
    const d = Math.hypot(p.x, p.y);
    if (d > 0.95) {
      const nx = p.x / d;
      const ny = p.y / d;
      p.x = nx * 0.95;
      p.y = ny * 0.95;
      const vn = p.vx * nx + p.vy * ny;
      if (vn > 0) {
        p.vx -= 1.5 * vn * nx;
        p.vy -= 1.5 * vn * ny;
      }
    }
    if (p.y > p.floor && p.vy > 0 && energy < 0.6) Object.assign(p, newParticle(false));
  }

  for (const it of items) {
    it.age += dt;
    it.vx += impX * 1.3;
    it.vy += impY * 1.3;
    it.vx -= it.vx * 1.2 * dt;
    it.vy += (0.38 - it.vy) * 1.4 * dt;
    it.x += it.vx * dt;
    it.y += it.vy * dt;
    it.rot += it.vr * dt;
    const half = it.size / 2;
    const floor = Math.min(GROUND + 0.03 + it.depth * 0.09, Math.sqrt(Math.max(0, 0.88 - it.x * it.x)) - half);
    if (it.y > floor) {
      if (it.vy > 0.18) anthem.plop(0.8 + it.depth * 0.6);
      it.y = floor;
      it.vy = -Math.abs(it.vy) * 0.25;
      it.vx *= 0.6;
      it.vr *= 0.5;
      if (Math.abs(it.vy) < 0.03) it.vr *= 0.8;
    }
    const d = Math.hypot(it.x, it.y);
    const lim = 0.95 - half;
    if (d > lim) {
      const nx = it.x / d;
      const ny = it.y / d;
      it.x = nx * lim;
      it.y = ny * lim;
      const vn = it.vx * nx + it.vy * ny;
      if (vn > 0) {
        it.vx -= 1.6 * vn * nx;
        it.vy -= 1.6 * vn * ny;
      }
    }
  }
  for (let i = items.length - 1; i >= 0; i--) if ((items[i]?.age ?? 0) > 16) items.splice(i, 1);
  for (const c of captions) c.age += dt;
  while (captions.length && (captions[0]?.age ?? 0) > 2.2) captions.shift();
  if (fadeT < 1) fadeT = Math.min(1, fadeT + dt / 0.7);
};

// ---------- drawing
const drawParticle = (c: CanvasRenderingContext2D, p: Particle): void => {
  c.fillStyle = p.colour;
  if (p.kind === 'snow') {
    c.globalAlpha = 0.9;
    c.beginPath();
    c.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = 1;
    return;
  }
  c.save();
  c.translate(p.x, p.y);
  c.rotate(p.rot);
  if (p.kind === 'petal') {
    c.beginPath();
    c.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
    c.fill();
  } else if (p.kind === 'leaf') {
    c.beginPath();
    c.moveTo(-p.size, 0);
    c.quadraticCurveTo(0, -p.size * 0.8, p.size, 0);
    c.quadraticCurveTo(0, p.size * 0.8, -p.size, 0);
    c.fill();
  } else {
    // summer: glittering golden flecks
    c.globalAlpha = 0.5 + 0.5 * Math.sin(clock * 6 + p.phase);
    const s = p.size * 0.6;
    c.beginPath();
    c.moveTo(0, -s);
    c.lineTo(s * 0.3, 0);
    c.lineTo(0, s);
    c.lineTo(-s * 0.3, 0);
    c.closePath();
    c.moveTo(-s, 0);
    c.lineTo(0, s * 0.3);
    c.lineTo(s, 0);
    c.lineTo(0, -s * 0.3);
    c.fill();
  }
  c.restore();
};

const drawBase = (c: CanvasRenderingContext2D): void => {
  const top = R * 0.74;
  // collar under the glass
  const wood = c.createLinearGradient(-R, 0, R, 0);
  wood.addColorStop(0, '#3a1d10');
  wood.addColorStop(0.5, '#7a3f1f');
  wood.addColorStop(1, '#2e160b');
  c.fillStyle = wood;
  c.beginPath();
  c.ellipse(0, top, R * 0.72, R * 0.11, 0, 0, Math.PI * 2);
  c.fill();
  c.fillRect(-R * 0.72, top, R * 1.44, R * 0.12);
  c.beginPath();
  c.ellipse(0, top + R * 0.12, R * 0.72, R * 0.11, 0, 0, Math.PI);
  c.fill();
  // main body: white on top of red, like the flag
  const y0 = top + R * 0.16;
  const y1 = y0 + R * 0.34;
  const tw = R * 0.82;
  const bw = R * 0.98;
  const body = (yA: number, yB: number, wA: number, wB: number, fill: string | CanvasGradient): void => {
    c.fillStyle = fill;
    c.beginPath();
    c.moveTo(-wA, yA);
    c.lineTo(wA, yA);
    c.lineTo(wB, yB);
    c.lineTo(-wB, yB);
    c.closePath();
    c.fill();
  };
  const mid = (y0 + y1) / 2;
  const midW = (tw + bw) / 2;
  const white = c.createLinearGradient(-R, 0, R, 0);
  white.addColorStop(0, '#cfcac0');
  white.addColorStop(0.45, '#fbf8f1');
  white.addColorStop(1, '#bdb7ac');
  body(y0, mid, tw, midW, white);
  const red = c.createLinearGradient(-R, 0, R, 0);
  red.addColorStop(0, '#8e1424');
  red.addColorStop(0.45, '#dc143c');
  red.addColorStop(1, '#7a1020');
  body(mid, y1, midW, bw, red);
  c.fillStyle = '#5b0c17';
  c.beginPath();
  c.ellipse(0, y1, bw, R * 0.06, 0, 0, Math.PI);
  c.fill();
  c.fillStyle = '#d9b45a';
  c.fillRect(-tw, y0 - R * 0.015, tw * 2, R * 0.03);
  // plaque
  const pw = R * 0.62;
  const ph = R * 0.2;
  const plaque = c.createLinearGradient(0, mid - ph / 2, 0, mid + ph / 2);
  plaque.addColorStop(0, '#f6dd8a');
  plaque.addColorStop(0.5, '#c99a33');
  plaque.addColorStop(1, '#f1d27a');
  c.fillStyle = plaque;
  c.beginPath();
  c.roundRect(-pw / 2, mid - ph / 2, pw, ph, R * 0.03);
  c.fill();
  c.strokeStyle = '#7d5a12';
  c.lineWidth = Math.max(1, R * 0.006);
  c.stroke();
  c.fillStyle = '#4a320a';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = `700 ${Math.round(R * 0.085)}px Georgia, "Times New Roman", serif`;
  c.fillText(cityNames[city], 0, mid - R * 0.025);
  c.font = `italic ${Math.round(R * 0.045)}px Georgia, serif`;
  c.fillText(seasonNames[season], 0, mid + R * 0.055);
};

const draw = (): void => {
  const c = ctx;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, W, H);
  const gx = cx + offX;
  const gy = cy + offY;
  const tilt = (offX / R) * 0.25;

  // shadow on the table
  c.fillStyle = 'rgba(0,0,0,0.35)';
  c.beginPath();
  c.ellipse(cx + offX * 0.3, cy + R * 1.27, R * 1.05, R * 0.1, 0, 0, Math.PI * 2);
  c.fill();

  c.save();
  c.translate(gx, gy + R * 0.9);
  c.rotate(tilt);
  c.translate(0, -R * 0.9);

  // inside the glass
  c.save();
  c.beginPath();
  c.arc(0, 0, R, 0, Math.PI * 2);
  c.clip();
  const now = scene(city, season);
  if (fadeFrom && fadeT < 1) {
    c.drawImage(fadeFrom, -R, -R, R * 2, R * 2);
    c.globalAlpha = fadeT;
  }
  c.drawImage(now, -R, -R, R * 2, R * 2);
  c.globalAlpha = 1;
  c.save();
  c.scale(R, R);
  const sorted = [...items].sort((a, b) => a.depth - b.depth);
  for (const it of sorted) {
    const fade = it.age > 13 ? Math.max(0, 1 - (it.age - 13) / 3) : 1;
    c.globalAlpha = fade;
    c.save();
    c.translate(it.x, it.y);
    c.rotate(it.rot);
    const s = it.size * (0.85 + it.depth * 0.3);
    c.drawImage(it.kind.sprite, -s / 2, -s / 2, s, s);
    c.restore();
  }
  c.globalAlpha = 1;
  for (const p of particles) drawParticle(c, p);
  c.restore();
  // water tint and glass shading
  const shadeG = c.createRadialGradient(-R * 0.3, -R * 0.35, R * 0.2, 0, 0, R);
  shadeG.addColorStop(0, 'rgba(255,255,255,0.06)');
  shadeG.addColorStop(0.75, 'rgba(180,210,255,0.06)');
  shadeG.addColorStop(1, 'rgba(20,40,90,0.45)');
  c.fillStyle = shadeG;
  c.fillRect(-R, -R, R * 2, R * 2);
  c.restore();

  // glass rim and highlights
  c.strokeStyle = 'rgba(255,255,255,0.55)';
  c.lineWidth = Math.max(1.5, R * 0.012);
  c.beginPath();
  c.arc(0, 0, R, 0, Math.PI * 2);
  c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.5)';
  c.lineWidth = R * 0.035;
  c.lineCap = 'round';
  c.beginPath();
  c.arc(0, 0, R * 0.88, Math.PI * 1.08, Math.PI * 1.38);
  c.stroke();
  c.lineWidth = R * 0.015;
  c.beginPath();
  c.arc(0, 0, R * 0.88, Math.PI * 1.43, Math.PI * 1.5);
  c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.35)';
  c.beginPath();
  c.ellipse(R * 0.52, R * 0.42, R * 0.05, R * 0.02, -0.8, 0, Math.PI * 2);
  c.fill();

  drawBase(c);
  c.restore();

  // captions: the names of what just fell
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (const cap of captions) {
    const a = cap.age < 0.2 ? cap.age / 0.2 : Math.max(0, 1 - (cap.age - 1.2) / 1);
    c.globalAlpha = a;
    const y = gy - R * 0.62 - cap.age * R * 0.14;
    const x = gx + cap.x * R * 0.8;
    c.font = `700 ${Math.round(Math.max(14, R * 0.075))}px Georgia, serif`;
    c.lineWidth = 4;
    c.strokeStyle = 'rgba(80,0,10,0.8)';
    c.strokeText(cap.text, x, y);
    c.fillStyle = '#fff';
    c.fillText(cap.text, x, y);
  }
  c.globalAlpha = 1;
};

const frame = (t: number): void => {
  const dt = Math.min(0.05, Math.max(0.001, (t - last) / 1000));
  last = t;
  step(dt);
  draw();
  requestAnimationFrame(frame);
};

window.addEventListener('resize', resize);
resize();
document.body.style.setProperty('--bg-top', seasonBackdrop.winter[0]);
document.body.style.setProperty('--bg-bottom', seasonBackdrop.winter[1]);
updateButtons();
// a little welcome shake
window.setTimeout(startAutoShake, 900);
requestAnimationFrame(frame);
