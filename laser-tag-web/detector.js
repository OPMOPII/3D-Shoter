const WIDTH = 96;
const HEIGHT = 72;
const ZONE = { x0: 0.28, x1: 0.72, y0: 0.22, y1: 0.78 };
const ZONE_THRESHOLD = { high: 6, medium: 10, low: 16 };
const RUSH_THRESHOLD = 30;
const SAMPLE_WINDOW_MS = 400;

export class MotionDetector {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = WIDTH;
    this.canvas.height = HEIGHT;
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
    this.prev = null;
    this.samples = [];
    this.sensitivity = 'medium';
  }

  setSensitivity(level) {
    this.sensitivity = ZONE_THRESHOLD[level] ? level : 'medium';
  }

  reset() {
    this.prev = null;
    this.samples = [];
  }

  update(video, now) {
    if (video.readyState < 2 || !video.videoWidth) return;
    this.ctx.drawImage(video, 0, 0, WIDTH, HEIGHT);
    const data = this.ctx.getImageData(0, 0, WIDTH, HEIGHT).data;
    const gray = new Uint8Array(WIDTH * HEIGHT);
    for (let i = 0, p = 0; i < data.length; i += 4, p += 1) {
      gray[p] = (data[i] * 30 + data[i + 1] * 59 + data[i + 2] * 11) / 100;
    }
    if (this.prev) {
      let zoneSum = 0;
      let zoneCount = 0;
      let fullSum = 0;
      for (let y = 0; y < HEIGHT; y += 1) {
        const ny = y / HEIGHT;
        for (let x = 0; x < WIDTH; x += 1) {
          const p = y * WIDTH + x;
          const diff = Math.abs(gray[p] - this.prev[p]);
          fullSum += diff;
          const nx = x / WIDTH;
          if (nx >= ZONE.x0 && nx <= ZONE.x1 && ny >= ZONE.y0 && ny <= ZONE.y1) {
            zoneSum += diff;
            zoneCount += 1;
          }
        }
      }
      this.samples.push({
        t: now,
        zone: zoneCount ? zoneSum / zoneCount : 0,
        full: fullSum / (WIDTH * HEIGHT),
      });
    }
    this.prev = gray;
    const cutoff = now - SAMPLE_WINDOW_MS;
    this.samples = this.samples.filter((s) => s.t >= cutoff);
  }

  zoneEnergy() {
    if (!this.samples.length) return 0;
    const sum = this.samples.reduce((acc, s) => acc + s.zone, 0);
    return sum / this.samples.length;
  }

  fullEnergy() {
    if (!this.samples.length) return 0;
    const sum = this.samples.reduce((acc, s) => acc + s.full, 0);
    return sum / this.samples.length;
  }

  targetInZone() {
    return this.samples.length >= 2 && this.zoneEnergy() >= ZONE_THRESHOLD[this.sensitivity];
  }

  rushDetected() {
    return this.samples.length >= 2 && this.fullEnergy() >= RUSH_THRESHOLD;
  }
}
