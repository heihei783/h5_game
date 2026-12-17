// 固定上限粒子对象池、烟花、飘字、屏幕震动、受击红闪

import { CFG } from './config.js';

export class FX {
  constructor(cfg = CFG) {
    this.cfg = cfg;
    this.pool = [];
    for (let i = 0; i < cfg.MAX_PARTICLES; i++) {
      this.pool.push({
        active: false,
        kind: 'circle', // 'circle' | 'diamond' | 'ring' | 'spark' | 'star' | 'smoke'
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 6,
        color: '#F5C542',
        life: 0,
        maxLife: 0.5,
        gravity: 0,
        rot: 0,
        vrot: 0,
      });
    }
    this._cursor = 0;
    this.texts = [];
    this.shakeAmp = 0;
    this.shakeTime = 0;
    this.shakeDur = 0.25;
    this.flashAlpha = 0;
    this._fireworkAcc = 0;
  }

  reset() {
    for (const p of this.pool) p.active = false;
    this.texts.length = 0;
    this.shakeAmp = 0;
    this.shakeTime = 0;
    this.flashAlpha = 0;
    this._fireworkAcc = 0;
  }

  _alloc() {
    for (let i = 0; i < this.pool.length; i++) {
      const idx = (this._cursor + i) % this.pool.length;
      if (!this.pool[idx].active) {
        this._cursor = (idx + 1) % this.pool.length;
        return this.pool[idx];
      }
    }
    // 池满时覆盖最旧槽位，保证绝不突破上限 200
    const p = this.pool[this._cursor];
    this._cursor = (this._cursor + 1) % this.pool.length;
    return p;
  }

  _emit(opts) {
    const p = this._alloc();
    p.active = true;
    p.kind = opts.kind || 'circle';
    p.x = opts.x;
    p.y = opts.y;
    p.vx = opts.vx || 0;
    p.vy = opts.vy || 0;
    p.size = opts.size || 6;
    p.color = opts.color || CFG.COLORS.gold;
    p.life = opts.life || 0.5;
    p.maxLife = p.life;
    p.gravity = opts.gravity ?? 420;
    p.rot = opts.rot || 0;
    p.vrot = opts.vrot || 0;
  }

  shake(amp = 12, dur = 0.25) {
    this.shakeAmp = Math.max(this.shakeAmp, amp);
    this.shakeTime = dur;
    this.shakeDur = dur;
  }

  redFlash() {
    // 舒适护眼：最高不超过 10% 透明度
    this.flashAlpha = 0.09;
  }

  addText(text, x, y, color = '#FFE066') {
    this.texts.push({
      text,
      x,
      y,
      color,
      life: 0.72,
      maxLife: 0.72,
    });
    if (this.texts.length > 24) this.texts.shift();
  }

  spawn(type, x, y) {
    switch (type) {
      case 'fuPick': {
        this._emit({ kind: 'ring', x, y, size: 14, color: '#F5C542', life: 0.28, gravity: 0 });
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI * 2 * i) / 6 + Math.random() * 0.3;
          const sp = 90 + Math.random() * 90;
          this._emit({
            kind: 'diamond',
            x, y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp - 40,
            size: 7,
            color: i % 2 === 0 ? '#F5C542' : '#FF9F1C',
            life: 0.42,
            gravity: 340,
            vrot: (Math.random() - 0.5) * 10,
          });
        }
        break;
      }

      case 'hongbaoPick': {
        this._emit({ kind: 'ring', x, y, size: 18, color: '#FF9F1C', life: 0.32, gravity: 0 });
        for (let i = 0; i < 8; i++) {
          const a = (Math.PI * 2 * i) / 8;
          const sp = 120 + Math.random() * 110;
          this._emit({
            kind: 'diamond',
            x, y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp - 60,
            size: 8,
            color: i % 2 === 0 ? '#F5C542' : '#E63946',
            life: 0.48,
            gravity: 380,
            vrot: 8,
          });
        }
        this.addText('+50', x, y - 16, '#FFE066');
        break;
      }

      case 'baozhu': {
        this._emit({ kind: 'ring', x, y, size: 28, color: '#FF9F1C', life: 0.45, gravity: 0 });
        this._emit({ kind: 'ring', x, y, size: 16, color: '#E63946', life: 0.35, gravity: 0 });
        for (let i = 0; i < 16; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 140 + Math.random() * 240;
          this._emit({
            kind: i % 3 === 0 ? 'smoke' : 'spark',
            x, y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp - 80,
            size: i % 3 === 0 ? 12 : 7,
            color: i % 3 === 0 ? 'rgba(255,246,229,0.7)' : (i % 2 === 0 ? '#E63946' : '#F5C542'),
            life: 0.55 + Math.random() * 0.2,
            gravity: i % 3 === 0 ? -40 : 480,
          });
        }
        this.shake(10, 0.26);
        break;
      }

      case 'smash': {
        for (let i = 0; i < 12; i++) {
          const a = -Math.PI * 0.7 + Math.random() * Math.PI * 1.1;
          const sp = 160 + Math.random() * 240;
          this._emit({
            kind: 'diamond',
            x, y,
            vx: Math.cos(a) * sp + 120,
            vy: Math.sin(a) * sp - 120,
            size: 7 + Math.random() * 5,
            color: i % 2 === 0 ? '#F5C542' : '#E63946',
            life: 0.52,
            gravity: 650,
            vrot: (Math.random() - 0.5) * 14,
          });
        }
        this.addText('+200', x, y - 24, '#FFD166');
        this.shake(6, 0.14);
        break;
      }

      case 'hit': {
        this.redFlash();
        this.shake(12, 0.25);
        for (let i = 0; i < 6; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 90 + Math.random() * 140;
          this._emit({
            kind: 'star',
            x, y: y - 40,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp - 80,
            size: 9,
            color: i % 2 === 0 ? '#F5C542' : '#FFF6E5',
            life: 0.55,
            gravity: 320,
            vrot: 6,
          });
        }
        break;
      }

      case 'land': {
        for (let i = 0; i < 4; i++) {
          this._emit({
            kind: 'smoke',
            x: x + (Math.random() - 0.5) * 28,
            y: y - 4,
            vx: (Math.random() - 0.5) * 110 - 60,
            vy: -25 - Math.random() * 40,
            size: 7 + Math.random() * 4,
            color: 'rgba(255,246,229,0.65)',
            life: 0.22,
            gravity: 80,
          });
        }
        break;
      }

      case 'doubleJump': {
        this._emit({ kind: 'ring', x, y: y - 10, size: 16, color: '#F5C542', life: 0.28, gravity: 0 });
        for (let i = 0; i < 7; i++) {
          const a = Math.PI * 0.15 + (Math.PI * 0.7 * i) / 6;
          this._emit({
            kind: 'spark',
            x: x + (Math.random() - 0.5) * 24,
            y: y - 6,
            vx: Math.cos(a) * 110 - 60,
            vy: Math.sin(a) * 70,
            size: 6,
            color: '#F5C542',
            life: 0.32,
            gravity: 160,
          });
        }
        break;
      }

      case 'firework': {
        const palette = ['#F5C542', '#FF9F1C', '#E63946', '#FFF6E5', '#FF5D8F'];
        const c1 = palette[Math.floor(Math.random() * palette.length)];
        const c2 = palette[Math.floor(Math.random() * palette.length)];
        const count = 14;
        for (let i = 0; i < count; i++) {
          const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.15;
          const sp = 80 + Math.random() * 140;
          this._emit({
            kind: 'spark',
            x, y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            size: 5 + Math.random() * 3,
            color: i % 2 === 0 ? c1 : c2,
            life: 0.7 + Math.random() * 0.35,
            gravity: 180,
          });
        }
        break;
      }

      case 'revive': {
        this._emit({ kind: 'ring', x, y: y - 40, size: 32, color: '#F5C542', life: 0.55, gravity: 0 });
        for (let i = 0; i < 20; i++) {
          const a = (Math.PI * 2 * i) / 20;
          const sp = 140 + Math.random() * 220;
          this._emit({
            kind: 'diamond',
            x, y: y - 40,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp - 40,
            size: 8,
            color: i % 2 === 0 ? '#E63946' : '#F5C542',
            life: 0.65,
            gravity: 340,
            vrot: 8,
          });
        }
        this.shake(10, 0.3);
        break;
      }
    }
  }

  updateCelebration(dt) {
    this._fireworkAcc += dt;
    if (this._fireworkAcc >= 0.55) {
      this._fireworkAcc = 0;
      const fx = 160 + Math.random() * (CFG.DESIGN_W - 320);
      const fy = 100 + Math.random() * 240;
      this.spawn('firework', fx, fy);
    }
  }

  getShakeOffset() {
    if (this.shakeTime <= 0) return { x: 0, y: 0 };
    const ratio = this.shakeTime / Math.max(0.01, this.shakeDur);
    const amp = this.shakeAmp * ratio;
    return {
      x: (Math.random() * 2 - 1) * amp,
      y: (Math.random() * 2 - 1) * amp,
    };
  }

  update(dt) {
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      if (this.shakeTime === 0) this.shakeAmp = 0;
    }
    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 0.75);
    }

    for (const p of this.pool) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      if (p.kind === 'ring') {
        p.size += dt * 210;
      } else {
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;
      }
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      t.y -= 62 * dt;
      if (t.life <= 0) this.texts.splice(i, 1);
    }
  }

  draw(ctx) {
    ctx.save();
    for (const p of this.pool) {
      if (!p.active) continue;
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;

      if (p.kind === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.5, 4 * alpha);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'diamond') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.75, 0);
        ctx.lineTo(0, p.size);
        ctx.lineTo(-p.size * 0.75, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (p.kind === 'star') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
          const a = (i * 4 * Math.PI) / 5 - Math.PI / 2;
          const px = Math.cos(a) * p.size;
          const py = Math.sin(a) * p.size;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (p.kind === 'smoke') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1.2 - alpha * 0.4), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.4 + alpha * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 飘字
    ctx.globalAlpha = 1;
    ctx.font = '900 30px "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    for (const t of this.texts) {
      const alpha = Math.min(1, (t.life / t.maxLife) * 1.4);
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#7A091B';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.restore();
  }

  drawForeground(ctx) {
    if (this.flashAlpha > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(230, 57, 70, ${this.flashAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, CFG.DESIGN_W, CFG.DESIGN_H);
      ctx.restore();
    }
  }
}
