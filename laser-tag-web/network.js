// نقطة التكامل الوحيدة مع الخادم. النسخة الحالية تعمل محليًا بالكامل.
// لربط اللعب الجماعي: نفّذ النقل عبر WebSocket أو Firebase داخل createRoom/joinRoom
// واجعل online = true، ثم أرسل sendShot/sendState عند حدوث الأحداث.
export class Net extends EventTarget {
  constructor() {
    super();
    this.playerId = Math.random().toString(36).slice(2, 10);
    this.playerName = 'player';
    this.roomCode = null;
    this.online = false;
  }

  async createRoom(name) {
    return this.join(null, name);
  }

  async joinRoom(code, name) {
    return this.join(code.trim().toUpperCase(), name);
  }

  async join(code, name) {
    this.playerName = name || 'player';
    this.roomCode = code || this.randomCode();
    this.online = false;
    return { ok: false, reason: 'offline', roomCode: this.roomCode };
  }

  randomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 5; i += 1) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
  }

  sendShot(hit) {
    if (!this.online) return;
  }

  sendState(state) {
    if (!this.online) return;
  }

  leave() {
    this.roomCode = null;
    this.online = false;
  }
}
