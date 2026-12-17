// 《舞狮逃年》主入口：Game 状态机、固定时间步主循环、碰撞判定与模块装配

import { CFG, speedAt, titleAt, sceneIndexAt } from './config.js';
import { loadBest, saveBest, loadSettings, saveSettings, loadMeta, saveMeta } from './storage.js';
import { Input } from './input.js';
import { AudioSys } from './audio.js';
import { Player } from './player.js';
import { Beast } from './beast.js';
import { Level } from './level.js';
import { FX } from './fx.js';
import { drawScene, drawSceneTransition } from './render/scene.js';
import { drawLion, drawBeast, drawObstacle, drawPickup } from './render/actors.js';
import { UI } from './ui.js';
import { renderReportPNG, downloadBlob, copyText, shareText } from './share.js';

function aabbOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export class Game {
  constructor() {
    this.canvas = document.getElementById('game');
    this.ctx = this.canvas.getContext('2d');
    this.overlayRoot = document.getElementById('overlay');

    this.best = loadBest();
    this.settings = loadSettings();
    this.meta = loadMeta();

    this.audio = new AudioSys();
    this.audio.setMuted(this.settings.muted);

    this.player = new Player(CFG);
    this.beast = new Beast();
    this.level = new Level(CFG);
    this.fx = new FX(CFG);

    // 绑定玩家动作反馈
    this.player.onJumpFx = () => this.audio.playSfx('jump');
    this.player.onDoubleJumpFx = () => {
      this.audio.playSfx('doubleJump');
      this.fx.spawn('doubleJump', this.player.x, this.player.y);
    };
    this.player.onSlideFx = () => this.audio.playSfx('slide');
    this.player.onLandFx = (x, y) => this.fx.spawn('land', x, y);

    this.ui = new UI({
      onStart: () => {
        this.audio.unlock();
        this.audio.playSfx('click');
        this.toCountdown();
      },
      onPause: () => {
        this.audio.playSfx('click');
        this.toPaused();
      },
      onResume: () => {
        this.audio.playSfx('click');
        this.resumeFromPause();
      },
      onRestart: () => {
        this.audio.playSfx('click');
        this.toCountdown();
      },
      onTitle: () => {
        this.audio.playSfx('click');
        this.toTitle();
      },
      onRevive: () => {
        this.audio.playSfx('click');
        this.doRevive();
      },
      onGiveUp: () => {
        this.audio.playSfx('click');
        this.settle();
      },
      onRetry: () => {
        this.audio.playSfx('click');
        this.toCountdown();
      },
      onSaveReport: () => this.handleSaveReport(),
      onCopyText: () => this.handleCopyText(),
      onToggleMute: () => this.toggleMute(),
      onRotateDismiss: () => {
        try { sessionStorage.setItem('wushinaian.rotateDismissed', '1'); } catch {}
        this.ui.showRotateHint(false);
      },
    });

    this.input = new Input(this.canvas, this.overlayRoot);
    this.input.onAnyGesture = () => this.audio.unlock();
    this.input.onJumpStart = () => {
      if (this.state.mode === 'Playing' && !this.state.lunging) {
        this.player.startJump();
      }
    };
    this.input.onJumpEnd = () => {
      if (this.state.mode === 'Playing') {
        this.player.endJump();
      }
    };
    this.input.onSlideStart = () => {
      if (this.state.mode === 'Playing' && !this.state.lunging) {
        this.player.startSlide();
      }
    };
    this.input.onSlideEnd = () => {
      if (this.state.mode === 'Playing') {
        this.player.endSlide();
      }
    };
    this.input.onPause = () => {
      if (this.state.mode === 'Playing' && !this.state.lunging) {
        this.toPaused();
      } else if (this.state.mode === 'Paused') {
        this.resumeFromPause();
      }
    };
    this.input.onMute = () => this.toggleMute();
    this.input.onBlur = () => {
      if (this.state.mode === 'Playing') {
        this.toPaused();
      }
    };

    // 运行时状态
    this.state = {
      mode: 'Title',
      time: 0,
      runTime: 0,
      cameraX: 0,
      distancePx: 0,
      distance: 0,
      speed: CFG.SPEED_BASE,
      score: 0,
      counts: { fu: 0, hongbao: 0, smash: 0 },
      danger: CFG.DANGER_MAX,
      reviveUsed: false,
      reviveRecoverTimer: 0,
      reviveCountdown: CFG.REVIVE_PROMPT_S,
      lastReviveTickSec: 4,
      lunging: false,
      wasDashing: false,

      sceneIndex: 0,
      sceneFrom: 0,
      sceneTransition: 0, // >0 表示正在转场

      countdown: 0,
      lastCountdownStep: '',

      guideJumpShown: false,
      guideSlideShown: false,

      settled: false,
      lastResult: null,
    };

    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.dpr = 1;

    this._acc = 0;
    this._lastNow = 0;
    this._rafId = 0;

    window.addEventListener('resize', () => this.onResize());
    document.addEventListener('visibilitychange', () => this.onVisibilityChange());

    this.ui.setMuted(this.settings.muted);
    this.onResize();
    this.toTitle();
  }

  start() {
    this._lastNow = performance.now();
    const loop = (now) => {
      this.frame(now);
      this._rafId = requestAnimationFrame(loop);
    };
    this._rafId = requestAnimationFrame(loop);
  }

  onResize() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.scale = Math.min(vw / CFG.DESIGN_W, vh / CFG.DESIGN_H);
    const cssW = CFG.DESIGN_W * this.scale;
    const cssH = CFG.DESIGN_H * this.scale;
    this.offsetX = Math.floor((vw - cssW) * 0.5);
    this.offsetY = Math.floor((vh - cssH) * 0.5);

    this.canvas.width = Math.floor(vw * this.dpr);
    this.canvas.height = Math.floor(vh * this.dpr);
    this.canvas.style.width = `${vw}px`;
    this.canvas.style.height = `${vh}px`;

    this.ui.setLayout(this.scale, this.offsetX, this.offsetY);
    this._checkOrientation();
  }

  _checkOrientation() {
    const isCoarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    const isPortrait = window.innerHeight > window.innerWidth;
    let dismissed = false;
    try { dismissed = sessionStorage.getItem('wushinaian.rotateDismissed') === '1'; } catch {}
    this.ui.showRotateHint(isCoarse && isPortrait && !dismissed);
  }

  onVisibilityChange() {
    if (document.hidden) {
      this.input.resetHeld();
      this.audio.suspend();
      if (this.state.mode === 'Playing' && !this.state.lunging) {
        this.toPaused();
      }
    } else {
      this.audio.resume();
      this._lastNow = performance.now();
    }
  }

  toggleMute() {
    this.audio.unlock();
    this.settings.muted = !this.settings.muted;
    saveSettings(this.settings.muted);
    this.audio.setMuted(this.settings.muted);
    this.ui.setMuted(this.settings.muted);
  }

  // ── 状态切换 ───────────────────────────────────────────────
  toTitle() {
    this.state.mode = 'Title';
    this.state.lunging = false;
    this.player.reset();
    this.beast.reset();
    this.level.reset();
    this.fx.reset();
    this.ui.showCountdown('');
    this.ui.showHUD(false);
    this.ui.updateTitleBest(this.best);
    this.ui.showScreen('title');
    this.audio.setUrgent(false);
    this.audio.setBgmMode('title');
  }

  _resetRun() {
    const s = this.state;
    s.runTime = 0;
    s.cameraX = 0;
    s.distancePx = 0;
    s.distance = 0;
    s.speed = CFG.SPEED_BASE;
    s.score = 0;
    s.counts = { fu: 0, hongbao: 0, smash: 0 };
    s.danger = CFG.DANGER_MAX;
    s.reviveUsed = false;
    s.reviveRecoverTimer = 0;
    s.reviveCountdown = CFG.REVIVE_PROMPT_S;
    s.lastReviveTickSec = 4;
    s.lunging = false;
    s.wasDashing = false;
    s.sceneIndex = 0;
    s.sceneFrom = 0;
    s.sceneTransition = 0;
    s.guideJumpShown = false;
    s.guideSlideShown = false;
    s.settled = false;
    s.lastResult = null;

    this.player.reset();
    this.beast.reset();
    this.level.reset();
    this.fx.reset();
    this.input.resetHeld();
  }

  toCountdown() {
    this._resetRun();
    this.state.mode = 'Countdown';
    this.state.countdown = CFG.COUNTDOWN_S;
    this.state.lastCountdownStep = '';
    this.ui.showScreen(null);
    this.ui.showHUD(true);
    this._syncHUD();
    this.audio.startBgm();
    this.audio.setBgmMode('normal');
    this.audio.setUrgent(false);
  }

  toPlaying() {
    this.state.mode = 'Playing';
    this.ui.showCountdown('');
    this.ui.showScreen(null);
    this.ui.showHUD(true);
    this.audio.setBgmMode('normal');
  }

  toPaused() {
    if (this.state.mode !== 'Playing') return;
    this.state.mode = 'Paused';
    this.input.resetHeld();
    this.ui.updatePauseStats(this.state.distance, this.best.distance);
    this.ui.showScreen('pause');
    this.audio.duckBgm(true);
  }

  resumeFromPause() {
    if (this.state.mode !== 'Paused') return;
    this.state.mode = 'Playing';
    this.ui.showScreen(null);
    this.audio.duckBgm(false);
    this._lastNow = performance.now();
  }

  // ── 伤害 / 掉坑 / 复活 / 结算 ──────────────────────────────
  onPlayerHit(source) {
    const s = this.state;
    if (s.lunging) return;

    if (source === 'pit') {
      this.audio.playSfx('pit');
      this.level.ensureSafeLandingAfterPit(this.player.x);
      this.player.recoverFromPit();
      if (this.player.dashTimer > 0) {
        // 冲刺中掉坑：不扣血、不中断冲刺，直接弹回安全地面
        return;
      }
      if (this.player.invincibleTimer > CFG.HIT_INVINCIBLE) {
        // 复活无敌中掉坑不扣血
        return;
      }
    } else {
      if (this.player.isInvincible()) return;
      this.audio.playSfx('hit');
      this.player.stumble();
    }

    this.fx.spawn('hit', this.player.x, this.player.y);
    s.danger = Math.max(0, s.danger - 1);
    this.beast.sync(s.danger);

    if (s.danger === 1) {
      this.audio.playSfx('dangerLow');
      this.audio.setUrgent(true);
    }

    if (s.danger <= 0) {
      this.onDangerZero();
    }
  }

  onDangerZero() {
    const s = this.state;
    s.lunging = true;
    this.player.dead = true;
    this.player.deadTimer = 0;
    this.input.resetHeld();
    this.audio.setUrgent(false);

    this.beast.lunge(() => {
      s.lunging = false;
      if (!s.reviveUsed) {
        s.mode = 'RevivePrompt';
        s.reviveCountdown = CFG.REVIVE_PROMPT_S;
        s.lastReviveTickSec = 4;
        this.ui.updateReviveCountdown(s.reviveCountdown, CFG.REVIVE_PROMPT_S);
        this.ui.showScreen('revive');
        this.audio.duckBgm(true);
      } else {
        this.settle();
      }
    });
  }

  doRevive() {
    const s = this.state;
    if (s.mode !== 'RevivePrompt' || s.reviveUsed) return;

    s.reviveUsed = true;
    s.danger = CFG.REVIVE_DANGER;
    s.reviveRecoverTimer = CFG.REVIVE_RECOVER_S;

    // 清除前方 1.2 * v_base 区间障碍并填平坑洞
    const baseV = speedAt(s.distance);
    this.level.clearAhead(this.player.x - 40, this.player.x + baseV * 1.25, true);

    this.player.reviveReset();
    this.beast.sync(s.danger);
    this.beast.retreat();
    this.fx.spawn('revive', this.player.x, this.player.y);
    this.audio.playSfx('revive');
    this.audio.duckBgm(false);

    this.toPlaying();
  }

  settle() {
    const s = this.state;
    if (s.settled) return;
    s.settled = true;
    s.mode = 'Result';

    if (!this.meta.tutorialDone) {
      this.meta.tutorialDone = true;
      saveMeta(true);
    }

    const { best, isNewBest } = saveBest(s.distance, s.score);
    this.best = best;

    const result = {
      distance: s.distance,
      title: titleAt(s.distance),
      score: s.score,
      counts: { ...s.counts },
      isNewBest,
      best: best.distance,
      bestScore: best.score,
    };
    s.lastResult = result;

    this.ui.showHUD(false);
    this.ui.showCountdown('');
    this.ui.showResult(result);
    this.audio.duckBgm(true);
    this.audio.playSfx(isNewBest ? 'newRecord' : 'result');
  }

  async handleSaveReport() {
    const res = this.state.lastResult;
    if (!res) return;
    this.audio.playSfx('click');
    try {
      const blob = await renderReportPNG(res);
      const filename = `舞狮逃年_${res.distance}米_战报.png`;
      await downloadBlob(blob, filename, (url) => this.ui.showPosterPreview(url));
      this.ui.toast('战报已生成！');
    } catch {
      this.ui.toast('保存失败，请重试');
    }
  }

  async handleCopyText() {
    const res = this.state.lastResult;
    if (!res) return;
    this.audio.playSfx('click');
    const ok = await copyText(shareText(res));
    if (ok) {
      this.ui.markCopied();
      this.ui.toast('战报文案已复制');
    } else {
      this.ui.toast('复制失败，请手动复制');
    }
  }

  // ── 固定时间步主循环 ───────────────────────────────────────
  frame(now) {
    const rawDt = Math.max(0, (now - this._lastNow) / 1000);
    this._lastNow = now;
    this._acc += Math.min(rawDt, CFG.MAX_FRAME_DT);

    let steps = 0;
    while (this._acc >= CFG.FIXED_DT && steps < CFG.MAX_STEPS_PER_FRAME) {
      this.update(CFG.FIXED_DT);
      this._acc -= CFG.FIXED_DT;
      steps++;
    }

    this.render();
  }

  _computeEffectiveSpeed() {
    const base = speedAt(this.state.distance);
    if (this.state.lunging) {
      return base * Math.max(0, 1 - this.player.deadTimer / CFG.LUNGE_TIME);
    }
    if (this.player.dashTimer > 0) {
      return base * CFG.DASH_SPEED;
    }
    if (this.player.stumbleTimer > 0) {
      return base * CFG.STUMBLE_SPEED;
    }
    if (this.player.pitSlowTimer > 0) {
      return base * 0.72;
    }
    if (this.state.reviveRecoverTimer > 0) {
      const p = 1 - this.state.reviveRecoverTimer / CFG.REVIVE_RECOVER_S;
      const mult = CFG.REVIVE_START_SPEED + (1 - CFG.REVIVE_START_SPEED) * p;
      return base * mult;
    }
    return base;
  }

  update(dt) {
    const s = this.state;
    s.time += dt;

    // 1. 消费输入队列
    this.input.flushFrame();

    // 标题页：缓慢滚动背景 + 装饰烟花
    if (s.mode === 'Title') {
      s.cameraX += 110 * dt;
      this.player.runPhase += dt * 14;
      this.fx.updateCelebration(dt * 0.55);
      this.fx.update(dt);
      return;
    }

    // 结算页：夜空烟花庆祝
    if (s.mode === 'Result') {
      if (s.lastResult && s.lastResult.isNewBest) {
        this.fx.updateCelebration(dt * 1.2);
      } else {
        this.fx.updateCelebration(dt * 0.45);
      }
      this.fx.update(dt);
      return;
    }

    // 暂停：完全冻结
    if (s.mode === 'Paused') {
      return;
    }

    // 复活弹窗：独立 5 秒倒计时，世界冻结
    if (s.mode === 'RevivePrompt') {
      s.reviveCountdown -= dt;
      this.ui.updateReviveCountdown(s.reviveCountdown, CFG.REVIVE_PROMPT_S);
      const secCeil = Math.ceil(s.reviveCountdown);
      if (secCeil <= 3 && secCeil >= 1 && secCeil < s.lastReviveTickSec) {
        s.lastReviveTickSec = secCeil;
        this.audio.playSfx('tick');
      }
      if (s.reviveCountdown <= 0) {
        this.settle();
      }
      return;
    }

    // 开局倒计时：1.8s (3 -> 2 -> 1 -> 跑!)
    if (s.mode === 'Countdown') {
      s.countdown -= dt;
      let label = '';
      if (s.countdown > 1.25) label = '3';
      else if (s.countdown > 0.7) label = '2';
      else if (s.countdown > 0.2) label = '1';
      else label = '跑！';

      if (label !== s.lastCountdownStep) {
        s.lastCountdownStep = label;
        this.ui.showCountdown(label);
        this.audio.playSfx(label === '跑！' ? 'go' : 'countdown');
      }
      if (s.countdown <= 0) {
        this.toPlaying();
      }
      return;
    }

    // ── Playing 主逻辑 ───────────────────────────────────────
    s.runTime += dt;
    if (s.reviveRecoverTimer > 0) {
      s.reviveRecoverTimer = Math.max(0, s.reviveRecoverTimer - dt);
    }

    // 首局气泡引导
    if (!this.meta.tutorialDone) {
      if (!s.guideJumpShown && s.runTime >= 1.0) {
        s.guideJumpShown = true;
        this.ui.showGuide('点一下 / 空格 跳跃，按住跳更高，空中可二段跳！', 2400);
      }
      if (!s.guideSlideShown) {
        for (const obs of this.level.getObstacles()) {
          if (obs.alive && obs.type === 'lanternBar' && obs.x < CFG.PLAYER_X + 520 && obs.x > CFG.PLAYER_X + 120) {
            s.guideSlideShown = true;
            this.ui.showGuide('向下滑 / ↓ 键 滑铲钻过灯笼横杆！', 2200);
            break;
          }
        }
      }
    }

    // 冲刺结束检测
    const dashingNow = this.player.dashTimer > 0;
    if (s.wasDashing && !dashingNow) {
      this.level.notifyDashEnded();
    }
    s.wasDashing = dashingNow;

    // 速度与世界推进
    s.speed = this._computeEffectiveSpeed();
    const movePx = s.speed * dt;
    s.cameraX += movePx;
    if (!s.lunging) {
      s.distancePx += movePx;
      s.distance = Math.floor(s.distancePx / CFG.PX_PER_M);
    }

    // 场景每 200m 切换
    const nextScene = sceneIndexAt(s.distance);
    if (nextScene !== s.sceneIndex && !s.lunging) {
      s.sceneFrom = s.sceneIndex;
      s.sceneIndex = nextScene;
      s.sceneTransition = CFG.SCENE_TRANSITION_S;
      this.level.addBuffer(CFG.SCENE_BUFFER_S);
      this.audio.playSfx('sceneSwitch');
      this.ui.showSceneName(CFG.SCENE_NAMES[nextScene]);
      for (let i = 0; i < 3; i++) {
        this.fx.spawn('firework', 280 + i * 340, 140 + (i % 2) * 70);
      }
    }
    if (s.sceneTransition > 0) {
      s.sceneTransition = Math.max(0, s.sceneTransition - dt);
    }

    // 夜景常驻零星烟花
    if ((s.sceneIndex === 3 || s.distance >= CFG.NIGHT_START_M) && Math.random() < dt * 0.9) {
      this.fx.spawn('firework', 220 + Math.random() * 880, 90 + Math.random() * 190);
    }

    // 玩家与关卡更新
    const { fellInPit } = this.player.update(dt, s.speed, this.level);
    this.level.update(dt, s.distance, s.speed, dashingNow);
    this.beast.update(dt, s.speed);
    this.fx.update(dt);

    if (s.lunging) {
      this._syncHUD();
      return;
    }

    // 掉坑判定
    if (fellInPit) {
      this.onPlayerHit('pit');
      this._syncHUD();
      return;
    }

    // 障碍碰撞（AABB，障碍内缩 12% 宽容）
    const pBox = this.player.getHitbox();
    for (const obs of this.level.getObstacles()) {
      if (!obs.alive) continue;
      if (obs.type === 'pit' || obs.type === 'longPit' || obs.type === 'platform') continue;

      const shrinkX = obs.w * CFG.OBSTACLE_SHRINK;
      const shrinkY = obs.h * CFG.OBSTACLE_SHRINK;
      const oBox = {
        x: obs.x + shrinkX,
        y: obs.y + shrinkY,
        w: obs.w - shrinkX * 2,
        h: obs.h - shrinkY * 2,
      };

      if (aabbOverlap(pBox, oBox)) {
        if (this.player.dashTimer > 0) {
          // 狮王冲刺撞碎障碍！
          this.level.removeObstacle(obs);
          s.counts.smash++;
          s.score += CFG.DASH_SCORE;
          this.fx.spawn('smash', obs.x + obs.w * 0.5, obs.y + obs.h * 0.5);
          this.audio.playSfx('smash');
        } else if (!this.player.isInvincible()) {
          this.onPlayerHit('obstacle');
          break;
        }
      }
    }

    // 拾取物碰撞（圆形放大 25%）
    const pcx = pBox.x + pBox.w * 0.5;
    const pcy = pBox.y + pBox.h * 0.5;
    const pRadius = Math.max(pBox.w, pBox.h) * 0.52;

    for (const item of this.level.getPickups()) {
      if (item.taken) continue;
      const dx = item.x - pcx;
      const dy = item.y - pcy;
      const hitR = pRadius + item.r * CFG.PICKUP_EXPAND;
      if (dx * dx + dy * dy <= hitR * hitR) {
        this.level.consumePickup(item);
        if (item.type === 'fu') {
          s.counts.fu++;
          s.score += CFG.PICKUP_SCORE.fu;
          this.fx.spawn('fuPick', item.x, item.y);
          this.audio.playSfx('fu');
        } else if (item.type === 'hongbao') {
          s.counts.hongbao++;
          s.score += CFG.PICKUP_SCORE.hongbao;
          this.fx.spawn('hongbaoPick', item.x, item.y);
          this.audio.playSfx('hongbao');
        } else if (item.type === 'baozhu') {
          // 爆竹：炸退年兽 + 危险条 +1 + 4 秒狮王冲刺
          s.danger = Math.min(CFG.DANGER_MAX, s.danger + 1);
          this.beast.sync(s.danger);
          this.beast.retreat();
          this.player.startDash();
          this.audio.setUrgent(false);
          this.audio.playSfx('baozhu');
          this.fx.spawn('baozhu', item.x, item.y);
          this.fx.addText('狮王冲刺！', this.player.x + 20, this.player.y - 115, '#FFE066');
        }
      }
    }

    this._syncHUD();
  }

  _syncHUD() {
    this.ui.updateHUD({
      distance: this.state.distance,
      best: this.best.distance,
      danger: this.state.danger,
      dashLeft: this.player.dashTimer,
      dashTotal: CFG.DASH_TIME,
    });
  }

  // ── 渲染 ───────────────────────────────────────────────────
  render() {
    const ctx = this.ctx;
    const vw = this.canvas.width;
    const vh = this.canvas.height;

    // 留边底色（深红墨色，与国潮风格融为一体）
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#140B12';
    ctx.fillRect(0, 0, vw, vh);

    // 映射到 1280×720 设计坐标并裁剪到视口内
    ctx.save();
    ctx.setTransform(
      this.scale * this.dpr,
      0,
      0,
      this.scale * this.dpr,
      this.offsetX * this.dpr,
      this.offsetY * this.dpr
    );
    ctx.beginPath();
    ctx.rect(0, 0, CFG.DESIGN_W, CFG.DESIGN_H);
    ctx.clip();

    const shake = this.fx.getShakeOffset();
    ctx.save();
    ctx.translate(shake.x, shake.y);

    const s = this.state;
    const isNight = s.mode === 'Result' || s.distance >= CFG.NIGHT_START_M;
    const sceneIdx = s.mode === 'Result' ? 3 : s.sceneIndex;
    const obstacles = s.mode === 'Title' || s.mode === 'Result' ? [] : this.level.getObstacles();

    // 1. 场景背景 + 地面
    if (s.sceneTransition > 0) {
      const progress = 1 - s.sceneTransition / CFG.SCENE_TRANSITION_S;
      drawSceneTransition(ctx, {
        from: s.sceneFrom,
        to: s.sceneIndex,
        progress,
        cameraX: s.cameraX,
        time: s.time,
        isNight,
        obstacles,
      });
    } else {
      drawScene(ctx, {
        sceneIndex: sceneIdx,
        cameraX: s.cameraX,
        time: s.time,
        isNight,
        obstacles,
      });
    }

    // 2. 障碍与拾取物（仅局内）
    if (s.mode !== 'Title' && s.mode !== 'Result') {
      for (const obs of obstacles) {
        drawObstacle(ctx, obs, s.time);
      }
      for (const item of this.level.getPickups()) {
        drawPickup(ctx, item, s.time);
      }
      // 3. 年兽与舞狮
      drawBeast(ctx, this.beast, s.time);
      drawLion(ctx, this.player, s.time);
    } else if (s.mode === 'Title') {
      // 标题页：装饰舞狮原地欢快小跑
      drawLion(ctx, this.player, s.time);
    }

    // 4. 粒子与飘字
    this.fx.draw(ctx);
    ctx.restore();

    // 5. 前景红闪（不随屏幕震动）
    this.fx.drawForeground(ctx);

    ctx.restore();
  }
}

// 启动
window.addEventListener('DOMContentLoaded', () => {
  const game = new Game();
  game.start();
  // 暴露只读调试句柄，便于验收测试
  window.__GAME__ = game;
});
