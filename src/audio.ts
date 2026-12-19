// Menu music: generated main theme (lazy-loaded AAC loop).
// Vote music: procedural WebAudio chiptune loop. SFX: WebAudio blips.
// End screens: generated win/defeat tracks, lazy-loaded.

const asset = (name: string): string => `${import.meta.env.BASE_URL}audio/${name}`;

class Chiptune {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private timer: number | null = null;
  private step = 0;
  private mode: 'menu' | 'vote' = 'menu';
  private menuEl: HTMLAudioElement | null = null;
  private lostEl: HTMLAudioElement | null = null;
  private wonEl: HTMLAudioElement | null = null;
  enabled = true;

  private ensure(): AudioContext | null {
    if (!this.enabled) return null;
    if (this.ctx === null) {
      // Every browser we target ships AudioContext; no webkit prefix fallback needed.
      const Ctor = window.AudioContext;
      if (Ctor === undefined) return null;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.12;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  private note(freq: number, dur: number, type: OscillatorType, when = 0, gain = 1): void {
    const ctx = this.ensure();
    if (ctx === null || this.master === null) return;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  blip(kind: 'click' | 'good' | 'bad' | 'coin' | 'mash'): void {
    if (kind === 'click') this.note(660, 0.06, 'square', 0, 0.6);
    if (kind === 'good') { this.note(523, 0.08, 'square'); this.note(784, 0.1, 'square', 0.08); }
    if (kind === 'bad') { this.note(220, 0.12, 'sawtooth'); this.note(160, 0.16, 'sawtooth', 0.1); }
    if (kind === 'coin') { this.note(988, 0.05, 'square'); this.note(1319, 0.12, 'square', 0.05); }
    if (kind === 'mash') this.note(300 + Math.random() * 500, 0.05, 'square', 0, 0.5);
  }

  private schedule(): void {
    // Driving 16-step pattern for the vote scene.
    const vote = [330, 330, 392, 330, 440, 392, 330, 262, 330, 330, 392, 440, 494, 440, 392, 330];
    const f = vote[this.step % vote.length] ?? 0;
    if (f > 0) this.note(f, 0.12, 'square', 0, 0.5);
    if (this.step % 4 === 0) this.note(98, 0.1, 'triangle', 0, 0.7);
    this.step++;
  }

  private menu(): HTMLAudioElement {
    if (this.menuEl === null) {
      this.menuEl = new Audio(asset('main_theme.m4a'));
      this.menuEl.loop = true;
      this.menuEl.volume = 0.5;
    }
    return this.menuEl;
  }

  private endEl(which: 'won' | 'lost'): HTMLAudioElement {
    const existing = which === 'won' ? this.wonEl : this.lostEl;
    if (existing !== null) return existing;
    const made = new Audio(asset(`${which}.m4a`));
    made.loop = true;
    made.volume = 0.6;
    if (which === 'won') this.wonEl = made;
    else this.lostEl = made;
    return made;
  }

  start(): void {
    if (!this.enabled) return;
    void this.menu().play().catch(() => undefined);
  }

  setMode(mode: 'menu' | 'vote'): void {
    this.mode = mode;
    if (!this.enabled) return;
    if (mode === 'vote') {
      this.menuEl?.pause();
      if (this.timer === null) this.timer = window.setInterval(() => this.schedule(), 150);
    } else {
      if (this.timer !== null) window.clearInterval(this.timer);
      this.timer = null;
      void this.menu().play().catch(() => undefined);
    }
  }

  win(): void {
    this.setMode('menu');
    this.menuEl?.pause();
    void this.endEl('won').play().catch(() => undefined);
  }

  lose(): void {
    this.setMode('menu');
    this.menuEl?.pause();
    void this.endEl('lost').play().catch(() => undefined);
  }

  stop(): void {
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
    this.menuEl?.pause();
  }

  toggle(): boolean {
    this.enabled = !this.enabled;
    if (!this.enabled) this.stop();
    else this.setMode(this.mode);
    return this.enabled;
  }
}

export const audio = new Chiptune();