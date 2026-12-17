// 年兽追逐表现控制器：随危险条贴近、被爆竹炸退、归零扑击

import { CFG } from './config.js';

const DANGER_TARGET_X = {
  3: 48,
  2: 112,
  1: 168,
  0: 215,
};

export class Beast {
  constructor() {
    this.reset();
  }

  reset() {
    this.danger = CFG.DANGER_MAX;
    this.state = 'follow'; // 'follow' | 'retreat' | 'lunge'
    this.x = DANGER_TARGET_X[3];
    this.y = CFG.GROUND_Y;
    this.targetX = this.x;
    this.timer = 0;
    this.runPhase = 0;
    this.tumbleAngle = 0;
    this._onLungeDone = null;
  }

  sync(danger) {
    this.danger = Math.max(0, Math.min(CFG.DANGER_MAX, danger));
    if (this.state === 'follow') {
      this.targetX = DANGER_TARGET_X[this.danger] ?? 48;
    }
  }

  retreat() {
    this.state = 'retreat';
    this.timer = 2.2;
    this.tumbleAngle = 0;
  }

  lunge(onDone) {
    this.state = 'lunge';
    this.timer = CFG.LUNGE_TIME;
    this._onLungeDone = onDone || null;
  }

  update(dt, speed) {
    this.runPhase += dt * Math.max(12, (speed / 360) * 16);

    if (this.state === 'retreat') {
      this.timer -= dt;
      if (this.timer > 1.7) {
        // 前 0.5s 被炸飞后退并翻滚
        this.x -= 280 * dt;
        this.tumbleAngle -= dt * 11;
      } else {
        // 后 1.7s 退到最远并慢慢追回
        this.tumbleAngle *= 0.85;
        const farX = -30;
        this.x += (farX - this.x) * Math.min(1, dt * 3);
      }
      if (this.timer <= 0) {
        this.state = 'follow';
        this.tumbleAngle = 0;
        this.targetX = DANGER_TARGET_X[this.danger] ?? 48;
      }
      return;
    }

    if (this.state === 'lunge') {
      this.timer -= dt;
      const progress = 1 - Math.max(0, this.timer / CFG.LUNGE_TIME);
      // 扑向舞狮
      const goalX = CFG.PLAYER_X - 24;
      this.x += (goalX - this.x) * Math.min(1, dt * 9);
      this.y = CFG.GROUND_Y - Math.sin(progress * Math.PI) * 58;
      if (this.timer <= 0) {
        this.y = CFG.GROUND_Y;
        const cb = this._onLungeDone;
        this._onLungeDone = null;
        if (cb) cb();
      }
      return;
    }

    // 正常追逐：平滑靠近目标 x，附带呼吸感前后晃动
    this.y = CFG.GROUND_Y;
    this.tumbleAngle = 0;
    const bob = Math.sin(this.runPhase * 0.25) * 8;
    const desired = this.targetX + bob;
    this.x += (desired - this.x) * Math.min(1, dt * 4.5);
  }
}
