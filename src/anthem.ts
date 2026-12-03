// Mazurek Dąbrowskiego (traditional, 1797, public domain), played with Web Audio.
// The arrangement is written as piano letter notes: one string per octave, one character per time step.
// Lowercase is a natural note, uppercase the sharp above it (A = A#/B♭), '-' holds.
type Block = Record<number, string>;

const blocks: Block[] = [
  { 5: '----c---c---c---d-c-------', 4: 'a--A-----------a----A-a-g-', 3: 'f-----------f-----------c-' },
  { 5: '--c-----------------------', 4: '-g------A-A---a-------a--A', 3: '----------f-----------f---' },
  { 5: 'c---c---c---d-c---------c-', 4: '-----------a----A-a-g--g--', 3: '--------f-----------c-----' },
  { 4: '----e-g---f-------g---g---', 3: '------f-----------c-------' },
  { 4: '--A-A-a-a-------A--AA---A-', 3: '----f---------------------', 2: '----------------A---------' },
  { 5: 'd-d---c----------cf-----e-', 4: '--------------a-----------', 3: '--f-----------f-----------' },
  { 5: 'e-d-d-------c--c----------', 4: '----------------A-----e-g-', 3: '------------c-----------f-', 2: 'A-------------------------' },
  { 4: '--f-------g---g-----A-A-a-', 3: '----------c-----------f---' },
  { 5: '------------------d-d---c-', 4: 'a-------A--AA---A---------', 3: '--------------------f-----', 2: '--------A-----------------' },
  { 5: '---------cf-----e-e-d-d---', 4: '------a-------------------', 3: '------f-------------------', 2: '------------------A-------' },
  { 5: '----c--c------------------', 4: '--------A-----e-g---f-----', 3: '----c-----------f---------' },
];

const semitone: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };

interface Note {
  step: number;
  midi: number;
  length: number;
  bass: boolean;
}

const WIDTH = 26;

const parse = (): { notes: Note[]; steps: number } => {
  const notes: Note[] = [];
  blocks.forEach((block, b) => {
    for (const [octaveText, line] of Object.entries(block)) {
      const octave = Number(octaveText);
      for (let i = 0; i < line.length; i++) {
        const ch = line.charAt(i);
        if (ch === '-') continue;
        const base = semitone[ch.toLowerCase()];
        if (base === undefined) continue;
        const midi = 12 * (octave + 1) + base + (ch === ch.toUpperCase() ? 1 : 0);
        notes.push({ step: b * WIDTH + i, midi, length: 0, bass: octave <= 3 });
      }
    }
  });
  const steps = blocks.length * WIDTH;
  // Each note rings until the next note of its own voice, at most 8 steps.
  for (const n of notes) {
    const next = notes
      .filter((m) => m.bass === n.bass && m.step > n.step)
      .reduce((min, m) => Math.min(min, m.step), steps + 2);
    n.length = Math.min(next - n.step, 8);
  }
  notes.sort((a, b) => a.step - b.step);
  return { notes, steps };
};

const freq = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

export class Anthem {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private timer: number | null = null;
  private readonly score = parse();
  private readonly stepTime = 0.19;
  private nextIndex = 0;
  private loopStart = 0;
  playing = false;

  private setup(): AudioContext {
    if (this.ctx) return this.ctx;
    const ctx = new AudioContext();
    const master = ctx.createGain();
    master.gain.value = 0.16;
    // A small echo, as if played in a hall.
    const delay = ctx.createDelay(1);
    delay.delayTime.value = 0.23;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.28;
    const wet = ctx.createGain();
    wet.gain.value = 0.35;
    master.connect(ctx.destination);
    master.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(wet);
    wet.connect(ctx.destination);
    this.ctx = ctx;
    this.master = master;
    return ctx;
  }

  private voice(note: Note, at: number): void {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) return;
    const dur = note.length * this.stepTime;
    const f = freq(note.midi);
    const out = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = note.bass ? 900 : 2600;
    filter.Q.value = 0.7;
    filter.connect(out);
    out.connect(master);
    const peak = note.bass ? 0.5 : 0.42;
    out.gain.setValueAtTime(0.0001, at);
    out.gain.exponentialRampToValueAtTime(peak, at + 0.025);
    out.gain.exponentialRampToValueAtTime(peak * 0.55, at + 0.18);
    out.gain.setValueAtTime(peak * 0.55, at + Math.max(0.19, dur - 0.06));
    out.gain.exponentialRampToValueAtTime(0.0001, at + dur + 0.12);
    // Brass-ish: a sawtooth and a slightly detuned triangle.
    const shapes: OscillatorType[] = note.bass ? ['triangle', 'sine'] : ['sawtooth', 'triangle'];
    shapes.forEach((type, i) => {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = f;
      osc.detune.value = i === 0 ? -4 : 5;
      const g = ctx.createGain();
      g.gain.value = i === 0 ? (note.bass ? 0.8 : 0.35) : 0.65;
      osc.connect(g);
      g.connect(filter);
      osc.start(at);
      osc.stop(at + dur + 0.2);
    });
  }

  private schedule = (): void => {
    const ctx = this.ctx;
    if (!ctx) return;
    const horizon = ctx.currentTime + 0.3;
    const { notes, steps } = this.score;
    for (;;) {
      if (this.nextIndex >= notes.length) {
        this.nextIndex = 0;
        this.loopStart += (steps + 6) * this.stepTime;
      }
      const note = notes[this.nextIndex];
      if (!note) return;
      const at = this.loopStart + note.step * this.stepTime;
      if (at > horizon) return;
      if (at >= ctx.currentTime - 0.05) this.voice(note, at);
      this.nextIndex++;
    }
  };

  start(): void {
    const ctx = this.setup();
    void ctx.resume();
    if (this.playing) return;
    this.playing = true;
    this.nextIndex = 0;
    this.loopStart = ctx.currentTime + 0.15;
    this.master?.gain.setTargetAtTime(0.16, ctx.currentTime, 0.1);
    this.timer = window.setInterval(this.schedule, 60);
    this.schedule();
  }

  stop(): void {
    if (!this.playing) return;
    this.playing = false;
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
    const ctx = this.ctx;
    if (ctx && this.master) {
      this.master.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
      // Notes already scheduled fade out under the closed gain; reopen it for the next start.
    }
  }

  toggle(): boolean {
    if (this.playing) this.stop();
    else this.start();
    return this.playing;
  }

  /** A little "plop" when something lands. */
  plop(pitch = 1): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520 * pitch, t);
    osc.frequency.exponentialRampToValueAtTime(180 * pitch, t + 0.12);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.05, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.2);
  }
}
