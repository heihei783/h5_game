// 舞狮玩家物理、跳跃（含可变高度+土狼时间+输入缓冲）、二段跳、滑铲/空中速降

import { CFG } from './config.js';

export class Player {
  constructor(cfg = CFG) {
    this.cfg = cfg;
    this.reset();
  }

  reset() {
    this.x = this.cfg.PLAYER_X;
    this.y = this.cfg.GROUND_Y; // 脚底 Y
    this.vy = 0;
    this.onGround = true;
    this.onPlatform = false;
    this.jumpsLeft = 2;

    this.jumpHeld = false;
    this.jumpHoldTimer = 0;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;

    this.sliding = false;
    this.slideHeld = false;
    this.slideTimer = 0;
    this.slideCooldown = 0;
    this.fastFalling = false;

    this.stumbleTimer = 0;
    this.invincibleTimer = 0;
    this.dashTimer = 0;
    this.pitSlowTimer = 0;
    this.flipTimer = 0; // 二段跳 360° 前空翻计时

    this.runPhase = 0;
    this.squashX = 1;
    this.squashY = 1;
    this.afterimages = [];
    this._afterimageAcc = 0;

    this.state = 'run';
    this.dead = false;
    this.deadTimer = 0;

    // 回调钩子（由 main.js 注入音效/特效）
    this.onJumpFx = () => {};
    this.onDoubleJumpFx = () => {};
    this.onSlideFx = () => {};
    this.onLandFx = () => {};
  }

  startJump() {
    if (this.dead) return;
    this.jumpHeld = true;
    this.jumpBufferTimer = this.cfg.JUMP_BUFFER_TIME;
    this._tryConsumeJump();
  }

  endJump() {
    this.jumpHeld = false;
    // 松手越早跳得越低
    if (this.vy < -this.cfg.JUMP_CUT_V) {
      this.vy = -this.cfg.JUMP_CUT_V;
    }
    this.jumpHoldTimer = 0;
  }

  startSlide() {
    if (this.dead) return;
    this.slideHeld = true;
    if (this.onGround) {
      this._beginSlide();
    } else {
      // 空中下滑 -> 速降，落地瞬间自动衔接滑铲
      this.fastFalling = true;
      if (this.vy < 420) this.vy = 420;
    }
  }

  endSlide() {
    this.slideHeld = false;
    this.fastFalling = false;
    if (this.sliding) {
      this.sliding = false;
      this.slideTimer = 0;
      this.slideCooldown = this.cfg.SLIDE_COOLDOWN;
    }
  }

  _beginSlide() {
    if (this.sliding || this.slideCooldown > 0) return;
    this.sliding = true;
    this.slideTimer = 0;
    this.squashX = 1.2;
    this.squashY = 0.72;
    this.onSlideFx();
  }

  _tryConsumeJump() {
    if (this.jumpBufferTimer <= 0) return false;

    // 地面跳或土狼时间跳（允许从滑铲直接起跳，手感更流畅）
    if (this.onGround || this.coyoteTimer > 0) {
      if (this.sliding) {
        this.sliding = false;
        this.slideTimer = 0;
      }
      this.onGround = false;
      this.onPlatform = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.fastFalling = false;
      this.jumpsLeft = 1;
      this.vy = -this.cfg.JUMP_MIN_V;
      this.jumpHoldTimer = this.cfg.JUMP_HOLD_MAX_S;
      this.squashX = 0.84;
      this.squashY = 1.22;
      this.onJumpFx();
      return true;
    }

    // 空中二段跳
    if (this.jumpsLeft > 0) {
      this.jumpBufferTimer = 0;
      this.fastFalling = false;
      this.jumpsLeft = 0;
      this.vy = -this.cfg.DOUBLE_JUMP_V;
      this.jumpHoldTimer = 0;
      this.flipTimer = 0.36;
      this.squashX = 0.9;
      this.squashY = 1.15;
      this.onDoubleJumpFx();
      return true;
    }

    return false;
  }

  stumble() {
    this.stumbleTimer = this.cfg.STUMBLE_TIME;
    this.invincibleTimer = Math.max(this.invincibleTimer, this.cfg.HIT_INVINCIBLE);
  }

  startDash() {
    this.dashTimer = this.cfg.DASH_TIME;
    this.stumbleTimer = 0;
  }

  reviveReset() {
    this.dead = false;
    this.deadTimer = 0;
    this.y = this.cfg.GROUND_Y;
    this.vy = 0;
    this.onGround = true;
    this.onPlatform = false;
    this.jumpsLeft = 2;
    this.sliding = false;
    this.slideHeld = false;
    this.slideTimer = 0;
    this.slideCooldown = 0;
    this.fastFalling = false;
    this.stumbleTimer = 0;
    this.pitSlowTimer = 0;
    this.invincibleTimer = Math.max(this.invincibleTimer, this.cfg.REVIVE_INVINCIBLE);
    this.state = 'run';
  }

  recoverFromPit() {
    this.y = this.cfg.GROUND_Y - 10;
    this.vy = -340; // 小弹起落回安全地面，更自然
    this.onGround = false;
    this.jumpsLeft = 2;
    this.sliding = false;
    this.fastFalling = false;
    this.invincibleTimer = Math.max(this.invincibleTimer, this.cfg.HIT_INVINCIBLE);
    if (this.dashTimer <= 0) {
      this.pitSlowTimer = this.cfg.PIT_RECOVER_SLOW;
    }
  }

  getHitbox() {
    const box = this.sliding ? this.cfg.HITBOX_SLIDE : this.cfg.HITBOX_STAND;
    return {
      x: this.x - box.w * 0.5,
      y: this.y - box.h,
      w: box.w,
      h: box.h,
    };
  }

  isInvincible() {
    return this.invincibleTimer > 0 || this.dashTimer > 0;
  }

  update(dt, speed, level) {
    // 挤压弹性恢复
    this.squashX += (1 - this.squashX) * Math.min(1, dt * 14);
    this.squashY += (1 - this.squashY) * Math.min(1, dt * 14);

    if (this.dead) {
      this.deadTimer += dt;
      this.state = 'dead';
      return { fellInPit: false };
    }

    // 计时器递减
    if (this.stumbleTimer > 0) this.stumbleTimer = Math.max(0, this.stumbleTimer - dt);
    if (this.invincibleTimer > 0) this.invincibleTimer = Math.max(0, this.invincibleTimer - dt);
    if (this.dashTimer > 0) this.dashTimer = Math.max(0, this.dashTimer - dt);
    if (this.pitSlowTimer > 0) this.pitSlowTimer = Math.max(0, this.pitSlowTimer - dt);
    if (this.slideCooldown > 0) this.slideCooldown = Math.max(0, this.slideCooldown - dt);
    if (this.flipTimer > 0) this.flipTimer = Math.max(0, this.flipTimer - dt);
    if (this.coyoteTimer > 0) this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    if (this.jumpBufferTimer > 0) this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

    // 奔跑动画相位
    this.runPhase += dt * (speed / 360) * 18;

    // 冲刺残影记录
    if (this.dashTimer > 0) {
      this._afterimageAcc += dt;
      if (this._afterimageAcc >= 0.055) {
        this._afterimageAcc = 0;
        this.afterimages.push({
          x: this.x,
          y: this.y,
          sliding: this.sliding,
          alpha: 0.45,
        });
        if (this.afterimages.length > 5) this.afterimages.shift();
      }
    }
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      const img = this.afterimages[i];
      img.x -= speed * dt;
      img.alpha -= dt * 1.9;
      if (img.alpha <= 0) this.afterimages.splice(i, 1);
    }

    // 滑铲计时
    if (this.sliding) {
      this.slideTimer += dt;
      if (!this.slideHeld && this.slideTimer >= this.cfg.SLIDE_MIN) {
        this.sliding = false;
        this.slideTimer = 0;
        this.slideCooldown = this.cfg.SLIDE_COOLDOWN;
      } else if (this.slideTimer >= this.cfg.SLIDE_MAX) {
        this.sliding = false;
        this.slideTimer = 0;
        this.slideCooldown = this.cfg.SLIDE_COOLDOWN;
      }
    }

    const prevY = this.y;
    const wasOnGround = this.onGround;

    // 检查脚下是否有坑
    const overPit = level.isOverPit(this.x);

    // 如果本来在地面上，但走到了坑上方，则离地并启动土狼时间
    if (this.onGround && !this.onPlatform && overPit) {
      this.onGround = false;
      this.coyoteTimer = this.cfg.COYOTE_TIME;
      if (this.sliding) {
        this.sliding = false;
        this.slideTimer = 0;
      }
    }

    // 如果本来在平台上，但已经离开平台水平范围
    if (this.onGround && this.onPlatform) {
      const plat = level.getSupportingPlatform(this.x, this.y);
      if (!plat) {
        this.onGround = false;
        this.onPlatform = false;
        this.coyoteTimer = this.cfg.COYOTE_TIME;
      }
    }

    // 垂直物理
    if (!this.onGround) {
      let g = this.fastFalling ? this.cfg.FAST_FALL_GRAVITY : this.cfg.GRAVITY;
      if (this.jumpHeld && this.jumpHoldTimer > 0 && this.vy < 0) {
        g = Math.max(400, this.cfg.GRAVITY - this.cfg.JUMP_HOLD_ACCEL);
        this.jumpHoldTimer = Math.max(0, this.jumpHoldTimer - dt);
      }
      this.vy += g * dt;
      this.y += this.vy * dt;

      // 1. 单向平台落地检测
      if (this.vy >= 0) {
        const landedPlat = level.findLandingPlatform(this.x, prevY, this.y);
        if (landedPlat) {
          this.y = landedPlat.y;
          this.vy = 0;
          this.onGround = true;
          this.onPlatform = true;
          this.jumpsLeft = 2;
          this.fastFalling = false;
          this.flipTimer = 0;
          this._onLanded(wasOnGround);
        }
      }

      // 2. 主地面落地检测（非坑段）
      if (!this.onGround && !overPit && this.vy >= 0 && prevY <= this.cfg.GROUND_Y + 14 && this.y >= this.cfg.GROUND_Y) {
        this.y = this.cfg.GROUND_Y;
        this.vy = 0;
        this.onGround = true;
        this.onPlatform = false;
        this.jumpsLeft = 2;
        this.fastFalling = false;
        this.flipTimer = 0;
        this._onLanded(wasOnGround);
      }
    }

    // 落地后消费预输入跳跃或自动衔接滑铲
    if (this.onGround) {
      if (this.jumpBufferTimer > 0) {
        this._tryConsumeJump();
      } else if (this.slideHeld && !this.sliding && this.slideCooldown <= 0) {
        this._beginSlide();
      }
    }

    // 判定掉坑
    let fellInPit = false;
    if (this.y > this.cfg.PIT_FALL_Y) {
      fellInPit = true;
    }

    // 更新状态标签
    if (this.dashTimer > 0) {
      this.state = this.sliding ? 'slide' : 'dash';
    } else if (this.stumbleTimer > 0.5) {
      this.state = 'stumble';
    } else if (this.sliding) {
      this.state = 'slide';
    } else if (!this.onGround) {
      if (this.flipTimer > 0) this.state = 'doubleJump';
      else this.state = this.vy < 0 ? 'jump' : 'fall';
    } else {
      this.state = 'run';
    }

    return { fellInPit };
  }

  _onLanded(wasOnGround) {
    if (!wasOnGround) {
      this.squashX = 1.18;
      this.squashY = 0.82;
      this.onLandFx(this.x, this.y);
    }
  }
}
