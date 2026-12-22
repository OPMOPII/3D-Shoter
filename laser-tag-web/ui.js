import { MAG_SIZE } from './game-state.js';

const $ = (id) => document.getElementById(id);

export class UI {
  constructor() {
    this.screens = {
      home: $('screen-home'),
      game: $('screen-game'),
      end: $('screen-end'),
    };
    this.el = {
      hpFill: $('hp-fill'),
      hpText: $('hp-text'),
      score: $('score'),
      timer: $('timer'),
      ammo: $('ammo'),
      ammoMax: $('ammo-max'),
      ammoBox: document.querySelector('.ammo-box'),
      reloadBtn: $('btn-reload'),
      crosshair: $('crosshair'),
      lockLabel: $('lock-label'),
      notifications: $('notifications'),
      hitMarker: $('hit-marker'),
      vignette: $('vignette'),
      toast: $('toast'),
      hudMode: $('hud-mode'),
    };
    this.lastHud = {};
    this.toastTimer = null;
  }

  show(name) {
    Object.entries(this.screens).forEach(([key, el]) => {
      el.classList.toggle('active', key === name);
    });
  }

  setHUD(state) {
    const hp = Math.round(state.hp);
    if (hp !== this.lastHud.hp) {
      this.el.hpFill.style.width = `${hp}%`;
      this.el.hpFill.classList.toggle('low', hp <= 30);
      this.el.hpText.textContent = hp;
      this.lastHud.hp = hp;
    }
    if (state.score !== this.lastHud.score) {
      this.el.score.textContent = state.score;
      this.lastHud.score = state.score;
    }
    const seconds = Math.ceil(state.timeLeft);
    if (seconds !== this.lastHud.seconds) {
      this.el.timer.textContent = seconds;
      this.lastHud.seconds = seconds;
    }
    if (state.ammo !== this.lastHud.ammo || state.reloading !== this.lastHud.reloading) {
      this.el.ammo.textContent = state.reloading ? '—' : state.ammo;
      this.el.ammoMax.textContent = `/${MAG_SIZE}`;
      this.el.ammoBox.classList.toggle('empty', state.ammo === 0 && !state.reloading);
      this.el.reloadBtn.disabled = state.reloading || state.ammo === MAG_SIZE;
      this.lastHud.ammo = state.ammo;
      this.lastHud.reloading = state.reloading;
    }
  }

  setLocked(on) {
    this.el.crosshair.classList.toggle('locked', on);
    this.el.lockLabel.classList.toggle('on', on);
  }

  notify(text, kind = '') {
    const note = document.createElement('div');
    note.textContent = text;
    if (kind) note.classList.add(kind);
    this.el.notifications.appendChild(note);
    while (this.el.notifications.children.length > 3) {
      this.el.notifications.firstChild.remove();
    }
    setTimeout(() => note.remove(), 1400);
  }

  hitMarker() {
    this.el.hitMarker.classList.remove('show');
    void this.el.hitMarker.offsetWidth;
    this.el.hitMarker.classList.add('show');
  }

  damage() {
    this.el.vignette.classList.remove('flash');
    void this.el.vignette.offsetWidth;
    this.el.vignette.classList.add('flash');
  }

  toast(text) {
    this.el.toast.textContent = text;
    this.el.toast.classList.add('on');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.el.toast.classList.remove('on'), 2600);
  }

  setBest(score) {
    $('best-score').textContent = score > 0 ? `أفضل نتيجة: ${score}` : '';
  }

  showEnd(detail, best, isBest) {
    const titles = { time: 'انتهى الوقت!', down: 'تم إسقاطك!', pause: 'انتهت الجولة' };
    $('end-title').textContent = titles[detail.reason] || 'انتهت الجولة';
    $('end-reason').textContent = detail.reason === 'down' ? 'نفدت نقاط الصحة' : '';
    $('end-score').textContent = detail.score;
    $('end-hits').textContent = detail.hits;
    $('end-acc').textContent = `${detail.accuracy}%`;
    $('end-best').textContent = isBest ? 'رقم قياسي جديد!' : `أفضل نتيجة: ${best}`;
  }
}
