export const ROUND_TIME = 60;
export const MAG_SIZE = 8;
export const MAX_HP = 100;
export const RELOAD_TIME = 1.2;
export const HIT_POINTS = 100;

export class GameState extends EventTarget {
  constructor() {
    super();
    this.reset();
  }

  reset() {
    this.hp = MAX_HP;
    this.ammo = MAG_SIZE;
    this.score = 0;
    this.shots = 0;
    this.hits = 0;
    this.timeLeft = ROUND_TIME;
    this.reloading = false;
    this.reloadLeft = 0;
    this.active = false;
    this.mode = 'free';
    this.endReason = null;
  }

  start(mode) {
    this.reset();
    this.mode = mode;
    this.active = true;
    this.emit('start');
    this.emit('change');
  }

  emit(type, detail = {}) {
    this.dispatchEvent(new CustomEvent(type, { detail }));
  }

  update(dt) {
    if (!this.active) return;
    if (this.reloading) {
      this.reloadLeft -= dt;
      if (this.reloadLeft <= 0) {
        this.reloading = false;
        this.ammo = MAG_SIZE;
        this.emit('reloaded');
      }
    }
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.timeLeft <= 0) {
      this.end('time');
      return;
    }
    this.emit('change');
  }

  shoot() {
    if (!this.active) return { fired: false, reason: 'inactive' };
    if (this.reloading) return { fired: false, reason: 'reloading' };
    if (this.ammo <= 0) {
      this.emit('empty');
      return { fired: false, reason: 'empty' };
    }
    this.ammo -= 1;
    this.shots += 1;
    this.emit('shot');
    this.emit('change');
    if (this.ammo === 0) this.startReload();
    return { fired: true };
  }

  startReload() {
    if (!this.active || this.reloading || this.ammo === MAG_SIZE) return false;
    this.reloading = true;
    this.reloadLeft = RELOAD_TIME;
    this.emit('reload');
    this.emit('change');
    return true;
  }

  registerHit() {
    if (!this.active) return;
    this.hits += 1;
    this.score += HIT_POINTS;
    this.emit('hit');
    this.emit('change');
  }

  takeHit(damage = 20) {
    if (!this.active) return;
    this.hp = Math.max(0, this.hp - damage);
    this.emit('hurt', { damage, hp: this.hp });
    this.emit('change');
    if (this.hp <= 0) this.end('down');
  }

  end(reason) {
    if (!this.active) return;
    this.active = false;
    this.endReason = reason;
    this.emit('end', {
      reason,
      score: this.score,
      hits: this.hits,
      shots: this.shots,
      accuracy: this.accuracy,
    });
  }

  get accuracy() {
    return this.shots ? Math.round((this.hits / this.shots) * 100) : 0;
  }
}
