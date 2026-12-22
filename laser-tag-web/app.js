import { CameraManager } from './camera.js';
import { MotionDetector } from './detector.js';
import { GameState } from './game-state.js';
import { SoundBoard } from './sound.js';
import { Net } from './network.js';
import { UI } from './ui.js';
import { TrainingTarget } from './training-target.js';

const $ = (id) => document.getElementById(id);
const SETTINGS_KEY = 'laser-tag-settings';
const BEST_KEY = 'laser-tag-best';

const ui = new UI();
const camera = new CameraManager($('video'));
const detector = new MotionDetector();
const game = new GameState();
const sound = new SoundBoard();
const net = new Net();
const target = new TrainingTarget();

const settings = loadSettings();
let mode = settings.mode;
let lastFrame = performance.now();
let lastDetect = 0;
let lastRushAt = 0;
let beamAt = 0;
let overlayCtx = null;
let overlaySize = { w: 0, h: 0 };

function loadSettings() {
  const defaults = { name: '', mode: 'free', sensitivity: 'medium', sound: true, vibrate: true };
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') };
  } catch {
    return defaults;
  }
}

function saveSettings() {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

function bestScore() {
  return Number(localStorage.getItem(BEST_KEY) || 0);
}

function vibrate(pattern) {
  if (settings.vibrate && navigator.vibrate) navigator.vibrate(pattern);
}

function resizeOverlay() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  const canvas = $('overlay');
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  overlayCtx = canvas.getContext('2d');
  overlayCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  overlaySize = { w, h };
}

function drawOverlay(now) {
  if (!overlayCtx) return;
  const { w, h } = overlaySize;
  overlayCtx.clearRect(0, 0, w, h);
  if (mode === 'training') target.draw(overlayCtx, w, h);
  const beamAge = now - beamAt;
  if (beamAge < 120) {
    const alpha = 1 - beamAge / 120;
    const grad = overlayCtx.createLinearGradient(w / 2, h, w / 2, h / 2);
    grad.addColorStop(0, `rgba(255, 42, 77, ${0.9 * alpha})`);
    grad.addColorStop(1, `rgba(255, 120, 140, ${0.2 * alpha})`);
    overlayCtx.strokeStyle = grad;
    overlayCtx.lineWidth = 3;
    overlayCtx.beginPath();
    overlayCtx.moveTo(w / 2, h);
    overlayCtx.lineTo(w / 2, h / 2);
    overlayCtx.stroke();
  }
}

function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min((now - lastFrame) / 1000, 0.1);
  lastFrame = now;
  if (!game.active) return;
  game.update(dt);
  if (mode === 'free' && camera.running && now - lastDetect >= 100) {
    lastDetect = now;
    detector.update($('video'), now);
    ui.setLocked(detector.targetInZone());
    if (detector.rushDetected() && now - lastRushAt > 3000) {
      lastRushAt = now;
      game.takeHit(20);
    }
  }
  if (mode === 'training') target.update(dt);
  drawOverlay(now);
}

function shoot() {
  sound.unlock();
  const result = game.shoot();
  if (!result.fired) {
    if (result.reason === 'empty') sound.empty();
    return;
  }
  sound.laser();
  vibrate(20);
  beamAt = performance.now();
  let hit = false;
  if (mode === 'training') {
    hit = target.hitTest(overlaySize.w / 2, overlaySize.h / 2, overlaySize.w, overlaySize.h);
    if (hit) target.reset(0.35 + Math.min(game.score / 1500, 0.5));
  } else {
    hit = detector.targetInZone();
  }
  net.sendShot(hit);
  if (hit) {
    game.registerHit();
    sound.hit();
    vibrate([30, 40, 60]);
    ui.hitMarker();
    ui.notify('إصابة! +100', 'hit');
  }
}

async function startGame() {
  sound.unlock();
  settings.name = $('input-name').value.trim() || 'لاعب';
  saveSettings();
  try {
    await camera.start();
  } catch {
    ui.toast('تعذر تشغيل الكاميرا. اسمح بالكاميرا من إعدادات المتصفح ثم حاول مرة أخرى.');
    return;
  }
  detector.reset();
  detector.setSensitivity(settings.sensitivity);
  sound.setEnabled(settings.sound);
  target.reset();
  net.playerName = settings.name;
  game.start(mode);
  ui.setLocked(false);
  ui.el.hudMode.textContent = mode === 'training' ? 'تدريب' : 'تصدي حر';
  resizeOverlay();
  ui.show('game');
}

function onEnd(detail) {
  camera.stop();
  ui.setLocked(false);
  net.leave();
  const prevBest = bestScore();
  const isBest = detail.score > prevBest;
  if (isBest) localStorage.setItem(BEST_KEY, String(detail.score));
  ui.showEnd(detail, Math.max(prevBest, detail.score), isBest);
  ui.show('end');
}

function setMode(next) {
  mode = next;
  settings.mode = next;
  saveSettings();
  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mode === next);
  });
}

function initHome() {
  $('input-name').value = settings.name;
  $('input-sensitivity').value = settings.sensitivity;
  $('input-sound').checked = settings.sound;
  $('input-vibrate').checked = settings.vibrate;
  setMode(mode);
  ui.setBest(bestScore());

  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => setMode(btn.dataset.mode));
  });
  $('input-name').addEventListener('input', (e) => {
    settings.name = e.target.value;
    saveSettings();
  });
  $('input-sensitivity').addEventListener('change', (e) => {
    settings.sensitivity = e.target.value;
    detector.setSensitivity(settings.sensitivity);
    saveSettings();
  });
  $('input-sound').addEventListener('change', (e) => {
    settings.sound = e.target.checked;
    sound.setEnabled(settings.sound);
    saveSettings();
  });
  $('input-vibrate').addEventListener('change', (e) => {
    settings.vibrate = e.target.checked;
    saveSettings();
  });

  $('btn-play').addEventListener('click', startGame);
  $('btn-again').addEventListener('click', startGame);
  $('btn-home').addEventListener('click', () => {
    ui.setBest(bestScore());
    ui.show('home');
  });
  $('btn-shoot').addEventListener('click', shoot);
  $('btn-reload').addEventListener('click', () => {
    sound.unlock();
    game.startReload();
  });
}

game.addEventListener('change', () => ui.setHUD(game));
game.addEventListener('reload', () => {
  sound.reload();
  ui.notify('إعادة تلقيم...');
});
game.addEventListener('reloaded', () => ui.notify('السلاح جاهز'));
game.addEventListener('empty', () => ui.notify('الذخيرة فارغة', 'bad'));
game.addEventListener('hurt', () => {
  sound.hurt();
  ui.damage();
  vibrate([80, 50, 80]);
  ui.notify('أصبت! -20 HP', 'bad');
});
game.addEventListener('end', (e) => onEnd(e.detail));

document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.active) game.end('pause');
});
window.addEventListener('resize', resizeOverlay);

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

initHome();
resizeOverlay();
requestAnimationFrame(loop);
