export class TrainingTarget {
  constructor() {
    this.reset();
  }

  reset(speed = 0.35) {
    this.x = 0.5;
    this.y = 0.35;
    this.vx = speed;
    this.vy = speed * 0.7;
    this.radius = 0.09;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    const r = this.radius;
    if (this.x < r || this.x > 1 - r) {
      this.vx *= -1;
      this.x = Math.min(Math.max(this.x, r), 1 - r);
    }
    if (this.y < r || this.y > 1 - r) {
      this.vy *= -1;
      this.y = Math.min(Math.max(this.y, r), 1 - r);
    }
  }

  hitTest(px, py, width, height) {
    const cx = this.x * width;
    const cy = this.y * height;
    const r = this.radius * Math.min(width, height);
    return Math.hypot(px - cx, py - cy) <= r;
  }

  draw(ctx, width, height) {
    const cx = this.x * width;
    const cy = this.y * height;
    const r = this.radius * Math.min(width, height);
    ctx.save();
    ctx.strokeStyle = '#ff2a4d';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#ff2a4d';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 42, 77, 0.18)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.35, 0, Math.PI * 2);
    ctx.fillStyle = '#ff2a4d';
    ctx.fill();
    ctx.restore();
  }
}
