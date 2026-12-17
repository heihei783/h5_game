// DOM 覆盖层 UI 控制器：标题页 / HUD / 暂停 / 复活弹窗 / 结算战报 / 竖屏提示 / Toast

import { titleAt } from './config.js';

export class UI {
  constructor(handlers) {
    this.h = handlers;

    this.overlay = document.getElementById('overlay');
    this.screens = {
      title: document.getElementById('screen-title'),
      pause: document.getElementById('screen-pause'),
      revive: document.getElementById('modal-revive'),
      result: document.getElementById('screen-result'),
    };
    this.hud = document.getElementById('hud');
    this.rotateOverlay = document.getElementById('overlay-rotate');
    this.sceneNameEl = document.getElementById('scene-name');
    this.countdownEl = document.getElementById('countdown-banner');
    this.guideEl = document.getElementById('hud-guide');
    this.toastEl = document.getElementById('toast');
    this.posterPreview = document.getElementById('poster-preview');
    this.posterImg = document.getElementById('poster-img');

    // HUD 元素
    this.hudDist = document.getElementById('hud-distance');
    this.hudBest = document.getElementById('hud-best');
    this.hudLanterns = Array.from(document.querySelectorAll('#hud-danger .lantern-slot'));
    this.hudDashWrap = document.getElementById('hud-dash');
    this.hudDashFill = document.getElementById('hud-dash-fill');

    // 标题页最佳记录
    this.titleBestEl = document.getElementById('title-best');

    // 暂停页信息
    this.pauseStatsEl = document.getElementById('pause-stats');

    // 复活倒计时
    this.reviveSecEl = document.getElementById('revive-sec');
    this.reviveRingEl = document.getElementById('revive-ring-fg');

    // 结算页元素
    this.resNewBest = document.getElementById('res-new-best');
    this.resDistance = document.getElementById('res-distance');
    this.resTitle = document.getElementById('res-title');
    this.resScore = document.getElementById('res-score');
    this.resFu = document.getElementById('res-fu');
    this.resHongbao = document.getElementById('res-hongbao');
    this.resSmash = document.getElementById('res-smash');
    this.resBest = document.getElementById('res-best');
    this.btnCopyText = document.getElementById('btn-copy-text');

    this.muteBtns = Array.from(document.querySelectorAll('.btn-mute'));

    this._lastDistText = '';
    this._lastBestText = '';
    this._lastDanger = -1;
    this._lastMilestone = 0;
    this._toastTimer = null;
    this._sceneTimer = null;
    this._guideTimer = null;
    this._copyTimer = null;
    this._posterUrl = null;

    this._bindButtons();
  }

  _bind(id, fn) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      fn();
    });
  }

  _bindButtons() {
    this._bind('btn-start', () => this.h.onStart());
    this._bind('btn-pause', () => this.h.onPause());
    this._bind('btn-resume', () => this.h.onResume());
    this._bind('btn-restart', () => this.h.onRestart());
    this._bind('btn-title', () => this.h.onTitle());
    this._bind('btn-revive', () => this.h.onRevive());
    this._bind('btn-giveup', () => this.h.onGiveUp());
    this._bind('btn-retry', () => this.h.onRetry());
    this._bind('btn-save-report', () => this.h.onSaveReport());
    this._bind('btn-copy-text', () => this.h.onCopyText());
    this._bind('btn-result-title', () => this.h.onTitle());
    this._bind('btn-rotate-continue', () => this.h.onRotateDismiss());
    this._bind('btn-poster-close', () => this.hidePosterPreview());

    for (const btn of this.muteBtns) {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.h.onToggleMute();
      });
    }
  }

  setLayout(scale, offsetX, offsetY) {
    this.overlay.style.transform = `translate(${offsetX}px, ${offsetY}px) scale(${scale})`;
  }

  setMuted(muted) {
    for (const btn of this.muteBtns) {
      btn.textContent = muted ? '🔇' : '🔊';
      btn.setAttribute('aria-label', muted ? '取消静音' : '静音');
      btn.classList.toggle('is-muted', muted);
    }
  }

  updateTitleBest(best) {
    if (!best || best.distance <= 0) {
      this.titleBestEl.textContent = '历史最佳：暂无（快来创造第一条纪录！）';
    } else {
      this.titleBestEl.textContent = `历史最佳：${best.distance} 米 ｜ 称号：${titleAt(best.distance)}`;
    }
  }

  showScreen(name) {
    for (const [k, el] of Object.entries(this.screens)) {
      if (!el) continue;
      el.hidden = k !== name;
    }
    // 键盘可达：自动聚焦当前弹窗主按钮
    const focusMap = {
      title: 'btn-start',
      pause: 'btn-resume',
      revive: 'btn-revive',
      result: 'btn-retry',
    };
    if (name && focusMap[name]) {
      const btn = document.getElementById(focusMap[name]);
      if (btn) setTimeout(() => btn.focus(), 30);
    }
  }

  showHUD(visible) {
    this.hud.hidden = !visible;
    if (!visible) {
      this.hideGuide();
    }
  }

  updatePauseStats(distance, bestDistance) {
    this.pauseStatsEl.textContent = `当前：${distance} 米 ｜ 历史最佳：${bestDistance} 米`;
  }

  updateHUD({ distance, best, danger, dashLeft, dashTotal }) {
    const distStr = `${distance} 米`;
    if (distStr !== this._lastDistText) {
      this._lastDistText = distStr;
      this.hudDist.textContent = distStr;
      const milestone = Math.floor(distance / 100);
      if (milestone > this._lastMilestone && distance > 0) {
        this._lastMilestone = milestone;
        this.hudDist.classList.remove('pop');
        void this.hudDist.offsetWidth;
        this.hudDist.classList.add('pop');
      } else if (distance === 0) {
        this._lastMilestone = 0;
      }
    }

    const bestStr = `最佳 ${Math.max(best, distance)} 米`;
    if (bestStr !== this._lastBestText) {
      this._lastBestText = bestStr;
      this.hudBest.textContent = bestStr;
    }

    if (danger !== this._lastDanger) {
      this._lastDanger = danger;
      this.hudLanterns.forEach((el, idx) => {
        el.classList.toggle('is-lit', idx < danger);
      });
    }

    if (dashLeft > 0) {
      this.hudDashWrap.hidden = false;
      const pct = Math.max(0, Math.min(100, (dashLeft / dashTotal) * 100));
      this.hudDashFill.style.width = `${pct.toFixed(1)}%`;
    } else {
      this.hudDashWrap.hidden = true;
    }
  }

  showCountdown(text) {
    if (!text) {
      this.countdownEl.hidden = true;
      return;
    }
    this.countdownEl.hidden = false;
    if (this.countdownEl.textContent !== text) {
      this.countdownEl.textContent = text;
      this.countdownEl.classList.remove('pop');
      void this.countdownEl.offsetWidth;
      this.countdownEl.classList.add('pop');
    }
  }

  updateReviveCountdown(sec, total) {
    const display = Math.max(0, Math.ceil(sec));
    this.reviveSecEl.textContent = String(display);
    if (this.reviveRingEl) {
      const circ = 2 * Math.PI * 26;
      const frac = Math.max(0, Math.min(1, sec / total));
      this.reviveRingEl.style.strokeDasharray = `${circ}`;
      this.reviveRingEl.style.strokeDashoffset = `${circ * (1 - frac)}`;
    }
  }

  showResult(data) {
    this.resNewBest.hidden = !data.isNewBest;
    this.resDistance.textContent = `${data.distance} 米`;
    this.resTitle.textContent = `称号：${data.title}`;
    this.resScore.textContent = String(data.score);
    this.resFu.textContent = String(data.counts.fu);
    this.resHongbao.textContent = String(data.counts.hongbao);
    this.resSmash.textContent = String(data.counts.smash);
    this.resBest.textContent = `历史最佳：${data.best} 米 ｜ 最高福气分：${data.bestScore}`;
    this.showScreen('result');
  }

  markCopied() {
    this.btnCopyText.textContent = '已复制 ✓';
    clearTimeout(this._copyTimer);
    this._copyTimer = setTimeout(() => {
      this.btnCopyText.textContent = '复制分享文案';
    }, 1500);
  }

  showGuide(text, durationMs = 2200) {
    this.guideEl.textContent = text;
    this.guideEl.hidden = false;
    clearTimeout(this._guideTimer);
    this._guideTimer = setTimeout(() => this.hideGuide(), durationMs);
  }

  hideGuide() {
    this.guideEl.hidden = true;
    clearTimeout(this._guideTimer);
  }

  showSceneName(name) {
    this.sceneNameEl.textContent = `— ${name} —`;
    this.sceneNameEl.hidden = false;
    this.sceneNameEl.classList.remove('show');
    void this.sceneNameEl.offsetWidth;
    this.sceneNameEl.classList.add('show');
    clearTimeout(this._sceneTimer);
    this._sceneTimer = setTimeout(() => {
      this.sceneNameEl.hidden = true;
    }, 1400);
  }

  showRotateHint(show) {
    this.rotateOverlay.hidden = !show;
  }

  toast(msg) {
    this.toastEl.textContent = msg;
    this.toastEl.hidden = false;
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this.toastEl.hidden = true;
    }, 2200);
  }

  showPosterPreview(url) {
    if (this._posterUrl) URL.revokeObjectURL(this._posterUrl);
    this._posterUrl = url;
    this.posterImg.src = url;
    this.posterPreview.hidden = false;
  }

  hidePosterPreview() {
    this.posterPreview.hidden = true;
    if (this._posterUrl) {
      URL.revokeObjectURL(this._posterUrl);
      this._posterUrl = null;
    }
  }
}
