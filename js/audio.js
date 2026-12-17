// WebAudio 程序化合成音频系统：春节锣鼓 BGM + 全部 SFX
// 零外部音频文件；首次手势解锁；不支持时静默降级

const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0]; // C5 D5 E5 G5 A5
const BGM_MELODY = [
  523.25, 0, 659.25, 783.99, 880.0, 0, 783.99, 659.25,
  587.33, 0, 659.25, 523.25, 392.0, 0, 523.25, 0,
];

export class AudioSys {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.bgmGain = null;
    this.sfxGain = null;
    this.noiseBuffer = null;

    this.muted = false;
    this.unlocked = false;
    this.bgmPlaying = false;
    this.bgmMode = 'normal'; // 'title' | 'normal' | 'ducked'
    this.urgent = false;

    this._bgmTimer = null;
    this._nextNoteTime = 0;
    this._stepIndex = 0;
    this._barCount = 0;

    // 限流：同一 SFX 30ms 内去重
    this._lastSfxAt = new Map();
    // 连续拾取福字升调
    this._fuCombo = 0;
    this._lastFuAt = 0;
  }

  unlock() {
    if (this.unlocked && this.ctx) {
      if (this.ctx.state === 'suspended' && !this.muted) {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 4;

      this.masterGain = this.ctx.createGain();
      this.bgmGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.bgmGain.gain.value = 0.22;
      this.sfxGain.gain.value = 0.55;
      this.masterGain.gain.value = this.muted ? 0 : 1;

      this.bgmGain.connect(comp);
      this.sfxGain.connect(comp);
      comp.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.noiseBuffer = this._createNoiseBuffer(0.6);
      this.unlocked = true;

      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (this.bgmPlaying) {
        this._startScheduler();
      }
    } catch {
      this.ctx = null;
      this.unlocked = false;
    }
  }

  _createNoiseBuffer(durationSec) {
    const len = Math.floor(this.ctx.sampleRate * durationSec);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, now, 0.02);
    }
  }

  setBgmMode(mode) {
    this.bgmMode = mode;
    if (!this.bgmGain || !this.ctx) return;
    const now = this.ctx.currentTime;
    const target = mode === 'title' ? 0.14 : mode === 'ducked' ? 0.06 : 0.22;
    this.bgmGain.gain.cancelScheduledValues(now);
    this.bgmGain.gain.setTargetAtTime(target, now, 0.08);
  }

  duckBgm(on) {
    this.setBgmMode(on ? 'ducked' : 'normal');
  }

  setUrgent(isUrgent) {
    this.urgent = Boolean(isUrgent);
  }

  suspend() {
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended' && !this.muted) {
      this.ctx.resume().catch(() => {});
    }
  }

  startBgm() {
    this.bgmPlaying = true;
    if (!this.unlocked || !this.ctx) return;
    this._startScheduler();
  }

  stopBgm() {
    this.bgmPlaying = false;
    if (this._bgmTimer !== null) {
      clearInterval(this._bgmTimer);
      this._bgmTimer = null;
    }
  }

  _startScheduler() {
    if (this._bgmTimer !== null || !this.ctx) return;
    this._nextNoteTime = this.ctx.currentTime + 0.05;
    this._stepIndex = 0;
    this._bgmTimer = setInterval(() => this._scheduleBgm(), 25);
  }

  _scheduleBgm() {
    if (!this.bgmPlaying || !this.ctx || this.ctx.state !== 'running') return;
    const stepDur = 0.25; // 120 BPM 八分音符 = 0.25s, 16步 = 4s
    const lookahead = 0.12;
    while (this._nextNoteTime < this.ctx.currentTime + lookahead) {
      this._playBgmStep(this._stepIndex, this._nextNoteTime);
      this._nextNoteTime += stepDur;
      this._stepIndex = (this._stepIndex + 1) % 16;
      if (this._stepIndex === 0) this._barCount++;
    }
  }

  _playBgmStep(step, t) {
    if (this.muted) return;
    // 大鼓：主拍 0, 4, 8, 12
    if (step === 0 || step === 8) {
      this._drumBig(t, 0.75, this.bgmGain);
    } else if (step === 4 || step === 12) {
      this._drumBig(t, 0.55, this.bgmGain);
    }
    // 堂鼓：弱拍反打 + 危急时加花
    if (step === 2 || step === 6 || step === 10 || step === 14) {
      this._drumSmall(t, 0.42, this.bgmGain);
    }
    if (this.urgent && (step % 2 === 1)) {
      this._drumSmall(t, 0.28, this.bgmGain);
    }
    // 每 4 小节结尾三连加花
    if (this._barCount % 4 === 3 && step >= 13) {
      this._drumSmall(t, 0.5, this.bgmGain);
      this._drumSmall(t + 0.12, 0.45, this.bgmGain);
    }
    // 锣：第 7、15 步（咚咚锵的“锵”）
    if (step === 7 || step === 15) {
      this._gong(t, step === 15 ? 0.32 : 0.22, 0.75, this.bgmGain);
    }
    // 镲：点缀
    if (step === 3 || step === 11) {
      this._cymbal(t, 0.16, 0.1, this.bgmGain);
    }
    // 五声音阶拨弦点缀
    const freq = BGM_MELODY[step];
    if (freq > 0) {
      this._pluck(t, freq, 0.14, this.bgmGain);
    }
  }

  // ── 乐器合成原语 ───────────────────────────────────────────
  _drumBig(t, vol, dest) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.16);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    osc.connect(g).connect(dest);
    osc.start(t);
    osc.stop(t + 0.25);
  }

  _drumSmall(t, vol, dest) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, t);
    osc.frequency.exponentialRampToValueAtTime(150, t + 0.08);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    osc.connect(g).connect(dest);
    osc.start(t);
    osc.stop(t + 0.12);
  }

  _gong(t, vol, dur, dest) {
    const freqs = [415, 554, 809, 1117];
    for (let i = 0; i < freqs.length; i++) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freqs[i], t);
      g.gain.setValueAtTime(vol * (0.45 / (i + 1)), t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g).connect(dest);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }
    this._cymbal(t, vol * 0.45, Math.min(dur * 0.4, 0.25), dest);
  }

  _cymbal(t, vol, dur, dest) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(4200, t);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(hp).connect(g).connect(dest);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  _pluck(t, freq, vol, dest) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(g).connect(dest);
    osc.start(t);
    osc.stop(t + 0.23);
  }

  // ── 音效 (SFX) ─────────────────────────────────────────────
  playSfx(name) {
    if (!this.unlocked || !this.ctx || this.muted) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    const nowMs = performance.now();
    const prev = this._lastSfxAt.get(name) || 0;
    if (nowMs - prev < 30) return;
    this._lastSfxAt.set(name, nowMs);

    const t = this.ctx.currentTime;
    const dest = this.sfxGain;

    switch (name) {
      case 'jump': {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(380, t);
        osc.frequency.exponentialRampToValueAtTime(680, t + 0.11);
        g.gain.setValueAtTime(0.45, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
        osc.connect(g).connect(dest);
        osc.start(t);
        osc.stop(t + 0.14);
        this._drumSmall(t, 0.25, dest);
        break;
      }

      case 'doubleJump': {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(620, t);
        osc.frequency.exponentialRampToValueAtTime(1040, t + 0.14);
        g.gain.setValueAtTime(0.45, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        osc.connect(g).connect(dest);
        osc.start(t);
        osc.stop(t + 0.17);
        this._gong(t, 0.28, 0.35, dest);
        break;
      }

      case 'slide': {
        if (!this.noiseBuffer) return;
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1800, t);
        bp.frequency.exponentialRampToValueAtTime(480, t + 0.2);
        bp.Q.value = 1.6;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.38, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        src.connect(bp).connect(g).connect(dest);
        src.start(t);
        src.stop(t + 0.24);
        break;
      }

      case 'fu': {
        if (nowMs - this._lastFuAt > 1200) {
          this._fuCombo = 0;
        }
        const idx = Math.min(this._fuCombo, PENTATONIC.length - 1);
        this._fuCombo = Math.min(this._fuCombo + 1, PENTATONIC.length - 1);
        this._lastFuAt = nowMs;

        const freq = PENTATONIC[idx];
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.03, t + 0.11);
        g.gain.setValueAtTime(0.45, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        osc.connect(g).connect(dest);
        osc.start(t);
        osc.stop(t + 0.17);
        break;
      }

      case 'hongbao': {
        const notes = [659.25, 880.0, 1046.5];
        notes.forEach((f, i) => {
          const st = t + i * 0.055;
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(f, st);
          g.gain.setValueAtTime(0.42, st);
          g.gain.exponentialRampToValueAtTime(0.001, st + 0.16);
          osc.connect(g).connect(dest);
          osc.start(st);
          osc.stop(st + 0.17);
        });
        break;
      }

      case 'hit': {
        this._drumBig(t, 0.9, dest);
        if (this.noiseBuffer) {
          const src = this.ctx.createBufferSource();
          src.buffer = this.noiseBuffer;
          const lp = this.ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(1200, t);
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.55, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
          src.connect(lp).connect(g).connect(dest);
          src.start(t);
          src.stop(t + 0.25);
        }
        break;
      }

      case 'pit': {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(340, t);
        osc.frequency.exponentialRampToValueAtTime(110, t + 0.28);
        g.gain.setValueAtTime(0.5, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        osc.connect(g).connect(dest);
        osc.start(t);
        osc.stop(t + 0.32);
        break;
      }

      case 'baozhu': {
        this._drumBig(t, 1.0, dest);
        for (let i = 0; i < 4; i++) {
          this._cymbal(t + i * 0.06, 0.55, 0.12, dest);
        }
        this._gong(t + 0.08, 0.65, 0.85, dest);
        break;
      }

      case 'smash': {
        this._cymbal(t, 0.45, 0.12, dest);
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(720, t);
        osc.frequency.exponentialRampToValueAtTime(180, t + 0.13);
        g.gain.setValueAtTime(0.32, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
        osc.connect(g).connect(dest);
        osc.start(t);
        osc.stop(t + 0.16);
        break;
      }

      case 'revive': {
        this._gong(t, 0.75, 1.0, dest);
        PENTATONIC.forEach((f, i) => {
          this._pluck(t + i * 0.07, f, 0.35, dest);
        });
        for (let i = 0; i < 5; i++) {
          this._cymbal(t + i * 0.055, 0.35, 0.09, dest);
        }
        break;
      }

      case 'dangerLow': {
        this._drumSmall(t, 0.7, dest);
        this._drumSmall(t + 0.09, 0.7, dest);
        break;
      }

      case 'click': {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(780, t);
        osc.frequency.exponentialRampToValueAtTime(420, t + 0.035);
        g.gain.setValueAtTime(0.18, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
        osc.connect(g).connect(dest);
        osc.start(t);
        osc.stop(t + 0.05);
        break;
      }

      case 'countdown': {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(523.25, t);
        g.gain.setValueAtTime(0.35, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        osc.connect(g).connect(dest);
        osc.start(t);
        osc.stop(t + 0.15);
        break;
      }

      case 'go': {
        this._gong(t, 0.55, 0.7, dest);
        this._drumBig(t, 0.75, dest);
        break;
      }

      case 'sceneSwitch': {
        this._drumBig(t, 0.65, dest);
        this._gong(t + 0.05, 0.45, 0.6, dest);
        break;
      }

      case 'tick': {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, t);
        g.gain.setValueAtTime(0.25, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
        osc.connect(g).connect(dest);
        osc.start(t);
        osc.stop(t + 0.08);
        break;
      }

      case 'result': {
        this._drumBig(t, 0.7, dest);
        this._gong(t + 0.1, 0.55, 1.1, dest);
        break;
      }

      case 'newRecord': {
        this._gong(t, 0.65, 1.2, dest);
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
          this._pluck(t + i * 0.09, f, 0.4, dest);
        });
        this._cymbal(t + 0.45, 0.45, 0.25, dest);
        break;
      }
    }
  }

  update() {}

  destroy() {
    this.stopBgm();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
