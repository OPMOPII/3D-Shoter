export class SoundBoard {
  constructor() {
    this.enabled = true;
    this.ctx = null;
  }

  setEnabled(value) {
    this.enabled = value;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return;
      this.ctx = new AudioCtor();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  get ready() {
    return this.enabled && this.ctx && this.ctx.state === 'running';
  }

  blip({ type = 'sawtooth', from = 1800, to = 300, dur = 0.12, vol = 0.15, delay = 0 }) {
    if (!this.ready) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(to, 1), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  laser() {
    this.blip({ from: 2400, to: 240, dur: 0.14, vol: 0.18 });
  }

  hit() {
    this.blip({ type: 'square', from: 900, to: 180, dur: 0.09, vol: 0.14 });
  }

  hurt() {
    this.blip({ from: 160, to: 50, dur: 0.3, vol: 0.22 });
  }

  empty() {
    this.blip({ type: 'square', from: 300, to: 200, dur: 0.04, vol: 0.08 });
  }

  reload() {
    this.blip({ type: 'square', from: 500, to: 300, dur: 0.05, vol: 0.1 });
    this.blip({ type: 'square', from: 400, to: 250, dur: 0.05, vol: 0.1, delay: 0.25 });
  }
}
