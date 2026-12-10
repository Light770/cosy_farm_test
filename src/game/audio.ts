import type { AnimalKind } from './types';

/**
 * Synthétiseur Web Audio procédural et doux pour rendre chaque interaction
 * chaleureuse sans dépendre d'un pack sonore externe.
 */
export class CozyAudio {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  // Déverrouille le contexte audio dès le premier geste utilisateur
  unlock() {
    if (this.muted) return;
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return;
      this.ctx = new AudioCtor();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
  ) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.015, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  step() {
    const jitter = 0.92 + Math.random() * 0.16;
    this.tone(150 * jitter, 90 * jitter, 0.045, 'triangle', 0.028);
  }

  tap() {
    this.tone(420, 520, 0.05, 'sine', 0.03);
  }

  // Petit carillon accueillant lors du premier bonjour quotidien à un villageois
  greet() {
    this.tone(523.25, 659.25, 0.1, 'sine', 0.055);
    this.tone(783.99, 880, 0.13, 'triangle', 0.05, 0.06);
  }

  till() {
    this.tone(180, 78, 0.11, 'triangle', 0.09);
    this.tone(120, 65, 0.08, 'sine', 0.06, 0.02);
  }

  plant() {
    this.tone(330, 440, 0.08, 'sine', 0.06);
    this.tone(494, 587, 0.09, 'triangle', 0.05, 0.045);
  }

  dew() {
    this.tone(587, 880, 0.11, 'sine', 0.055);
    this.tone(784, 1175, 0.13, 'sine', 0.045, 0.055);
  }

  wellBlessing() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, i) => this.tone(n, n * 1.03, 0.24, 'sine', 0.05, i * 0.065));
  }

  harvest() {
    this.tone(523.25, 659.25, 0.09, 'triangle', 0.075);
    this.tone(659.25, 783.99, 0.11, 'sine', 0.065, 0.05);
    this.tone(1046.5, 1046.5, 0.14, 'sine', 0.05, 0.1);
  }

  chop() {
    const pitch = 0.94 + Math.random() * 0.12;
    this.tone(210 * pitch, 82 * pitch, 0.1, 'square', 0.045);
    this.tone(145 * pitch, 70 * pitch, 0.12, 'triangle', 0.08);
  }

  treeFall() {
    this.tone(190, 95, 0.18, 'triangle', 0.09);
    this.tone(440, 587, 0.12, 'sine', 0.05, 0.12);
  }

  mine() {
    const pitch = 0.94 + Math.random() * 0.14;
    this.tone(760 * pitch, 480 * pitch, 0.09, 'triangle', 0.065);
    this.tone(1140 * pitch, 920 * pitch, 0.06, 'sine', 0.035);
  }

  animal(kind: AnimalKind) {
    if (kind === 'chicken') {
      this.tone(740, 980, 0.07, 'triangle', 0.06);
      this.tone(880, 680, 0.08, 'triangle', 0.055, 0.075);
    } else if (kind === 'cow') {
      this.tone(155, 195, 0.22, 'sawtooth', 0.028);
      this.tone(195, 145, 0.28, 'triangle', 0.055, 0.12);
    } else {
      this.tone(360, 420, 0.12, 'triangle', 0.05);
      this.tone(400, 340, 0.16, 'triangle', 0.045, 0.1);
    }
  }

  coin() {
    this.tone(880, 880, 0.08, 'sine', 0.06);
    this.tone(1318.5, 1318.5, 0.18, 'sine', 0.065, 0.065);
  }

  build() {
    const chord = [392, 493.88, 587.33, 783.99];
    chord.forEach((n, i) => this.tone(n, n, 0.28, 'triangle', 0.06, i * 0.07));
  }

  sleep() {
    const lullaby = [523.25, 493.88, 392, 329.63];
    lullaby.forEach((n, i) => this.tone(n, n * 0.99, 0.34, 'sine', 0.045, i * 0.11));
  }

  dawn() {
    const morning = [392, 523.25, 659.25, 783.99];
    morning.forEach((n, i) => this.tone(n, n * 1.01, 0.3, 'sine', 0.045, i * 0.09));
  }
}
