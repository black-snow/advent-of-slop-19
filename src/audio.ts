// Music: generated AAC loops (menu, vote) played as looping <audio>, lazy-loaded.
// End screens: generated win/defeat tracks, lazy-loaded. SFX: WebAudio blips.

const asset = (name: string): string => `${import.meta.env.BASE_URL}audio/${name}`;

class Chiptune {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private tracks = new Map<string, HTMLAudioElement>();
  private mode: 'menu' | 'vote' = 'menu';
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

  private loop(name: string): HTMLAudioElement {
    const existing = this.tracks.get(name);
    if (existing !== undefined) return existing;
    const made = new Audio(asset(`${name}.m4a`));
    made.loop = true;
    made.volume = 0.55;
    this.tracks.set(name, made);
    return made;
  }

  private pauseAll(): void {
    for (const t of this.tracks.values()) t.pause();
  }

  start(): void {
    if (!this.enabled) return;
    void this.loop('main_theme').play().catch(() => undefined);
  }

  setMode(mode: 'menu' | 'vote'): void {
    this.mode = mode;
    if (!this.enabled) return;
    this.pauseAll();
    void this.loop(mode === 'vote' ? 'voting' : 'main_theme').play().catch(() => undefined);
  }

  win(): void {
    this.setMode('menu');
    this.pauseAll();
    void this.loop('won').play().catch(() => undefined);
  }

  lose(): void {
    this.setMode('menu');
    this.pauseAll();
    void this.loop('lost').play().catch(() => undefined);
  }

  stop(): void {
    this.pauseAll();
  }

  toggle(): boolean {
    this.enabled = !this.enabled;
    if (!this.enabled) this.stop();
    else this.setMode(this.mode);
    return this.enabled;
  }
}

export const audio = new Chiptune();