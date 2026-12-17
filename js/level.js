// 关卡导演 / Chunk 系统（32 个手工设计模板，D0~D3 每带 8 个）
// 坐标约定：全部运行时实体使用「屏幕空间 x」（每帧 x -= speed * dt），简洁无精度漂移

import { CFG, bandAt } from './config.js';

// 障碍尺寸规格表（供生成器、碰撞检测、validate-chunks 共用）
export const OBS_SPEC = {
  firecracker: { w: 78, h: 70, bottomOffset: 0 },
  crate: { w: 112, h: 82, bottomOffset: 0 },
  lanternBar: { w: 150, h: 32, bottomOffset: 54 }, // 底部距地 54px，滑铲(40px)可轻松通过
  pit: { w: 156, h: 160, bottomOffset: -160 },
  longPit: { w: 268, h: 160, bottomOffset: -160 },
  rollingDrum: { w: 68, h: 68, bottomOffset: 0, extraVx: 120 },
  platform: { w: 210, h: 22, bottomOffset: 84 }, // 单向梅花桩平台，可通过 dy 覆写高度
  swingLantern: { w: 66, h: 74, bottomOffset: 76, swingAmp: 58, swingPeriod: 1.6 },
};

// 32 个 Chunk 模板（每段首尾至少 140px 安全平地，坑不跨边界）
export const CHUNKS = [
  // ── Band 0: D0 入门（0–200m，单个基础障碍）────────────────────
  {
    id: 'd0-firecracker-arc',
    band: 0,
    length: 920,
    obstacles: [{ type: 'firecracker', dx: 420 }],
    pickups: [
      { type: 'fu', dx: 340, dy: 90 },
      { type: 'fu', dx: 400, dy: 145 },
      { type: 'fu', dx: 460, dy: 160 },
      { type: 'fu', dx: 520, dy: 130 },
    ],
  },
  {
    id: 'd0-lantern-slide',
    band: 0,
    length: 960,
    obstacles: [{ type: 'lanternBar', dx: 420, w: 140 }],
    pickups: [
      { type: 'fu', dx: 360, dy: 30 },
      { type: 'fu', dx: 430, dy: 30 },
      { type: 'fu', dx: 500, dy: 30 },
      { type: 'fu', dx: 570, dy: 30 },
    ],
  },
  {
    id: 'd0-small-pit',
    band: 0,
    length: 940,
    obstacles: [{ type: 'pit', dx: 400, w: 148 }],
    pickups: [
      { type: 'fu', dx: 390, dy: 130 },
      { type: 'fu', dx: 455, dy: 165 },
      { type: 'fu', dx: 520, dy: 130 },
      { type: 'hongbao', dx: 455, dy: 220 },
    ],
  },
  {
    id: 'd0-firecracker-low-fu',
    band: 0,
    length: 880,
    obstacles: [{ type: 'firecracker', dx: 450 }],
    pickups: [
      { type: 'fu', dx: 220, dy: 38 },
      { type: 'fu', dx: 280, dy: 38 },
      { type: 'fu', dx: 485, dy: 160 },
      { type: 'fu', dx: 640, dy: 38 },
    ],
  },
  {
    id: 'd0-lantern-wide',
    band: 0,
    length: 1000,
    obstacles: [{ type: 'lanternBar', dx: 440, w: 165 }],
    pickups: [
      { type: 'fu', dx: 450, dy: 28 },
      { type: 'fu', dx: 515, dy: 28 },
      { type: 'fu', dx: 580, dy: 28 },
      { type: 'hongbao', dx: 520, dy: 185 },
    ],
  },
  {
    id: 'd0-crate-intro',
    band: 0,
    length: 960,
    obstacles: [{ type: 'crate', dx: 430 }],
    pickups: [
      { type: 'fu', dx: 380, dy: 120 },
      { type: 'fu', dx: 450, dy: 175 },
      { type: 'fu', dx: 520, dy: 175 },
      { type: 'fu', dx: 590, dy: 120 },
    ],
  },
  {
    id: 'd0-pit-clean',
    band: 0,
    length: 920,
    obstacles: [{ type: 'pit', dx: 390, w: 160 }],
    pickups: [
      { type: 'fu', dx: 240, dy: 40 },
      { type: 'fu', dx: 440, dy: 150 },
      { type: 'fu', dx: 500, dy: 150 },
      { type: 'fu', dx: 680, dy: 40 },
    ],
  },
  {
    id: 'd0-reward-run',
    band: 0,
    length: 900,
    obstacles: [{ type: 'firecracker', dx: 500 }],
    pickups: [
      { type: 'fu', dx: 220, dy: 40 },
      { type: 'fu', dx: 280, dy: 40 },
      { type: 'fu', dx: 340, dy: 40 },
      { type: 'hongbao', dx: 535, dy: 190 },
    ],
  },

  // ── Band 1: D1 进阶（200–500m，双连、坑+横杆、滚爆竹筒）─────────
  {
    id: 'd1-double-firecracker',
    band: 1,
    length: 1280,
    obstacles: [
      { type: 'firecracker', dx: 300 },
      { type: 'firecracker', dx: 820 },
    ],
    pickups: [
      { type: 'fu', dx: 335, dy: 155 },
      { type: 'fu', dx: 560, dy: 42 },
      { type: 'fu', dx: 620, dy: 42 },
      { type: 'fu', dx: 855, dy: 155 },
    ],
  },
  {
    id: 'd1-pit-then-lantern',
    band: 1,
    length: 1320,
    obstacles: [
      { type: 'pit', dx: 280, w: 165 },
      { type: 'lanternBar', dx: 840, w: 160 },
    ],
    pickups: [
      { type: 'fu', dx: 340, dy: 165 },
      { type: 'fu', dx: 400, dy: 165 },
      { type: 'fu', dx: 870, dy: 28 },
      { type: 'fu', dx: 940, dy: 28 },
    ],
  },
  {
    id: 'd1-lantern-then-crate',
    band: 1,
    length: 1320,
    obstacles: [
      { type: 'lanternBar', dx: 280, w: 150 },
      { type: 'crate', dx: 840 },
    ],
    pickups: [
      { type: 'fu', dx: 310, dy: 28 },
      { type: 'fu', dx: 380, dy: 28 },
      { type: 'hongbao', dx: 890, dy: 210 },
    ],
  },
  {
    id: 'd1-crate-then-pit',
    band: 1,
    length: 1300,
    obstacles: [
      { type: 'crate', dx: 280 },
      { type: 'pit', dx: 820, w: 170 },
    ],
    pickups: [
      { type: 'fu', dx: 310, dy: 175 },
      { type: 'fu', dx: 370, dy: 175 },
      { type: 'fu', dx: 880, dy: 160 },
      { type: 'fu', dx: 940, dy: 160 },
    ],
  },
  {
    id: 'd1-rolling-drum-solo',
    band: 1,
    length: 1120,
    obstacles: [{ type: 'rollingDrum', dx: 760 }],
    pickups: [
      { type: 'fu', dx: 420, dy: 150 },
      { type: 'fu', dx: 480, dy: 180 },
      { type: 'fu', dx: 540, dy: 150 },
      { type: 'hongbao', dx: 480, dy: 245 },
    ],
  },
  {
    id: 'd1-double-crate',
    band: 1,
    length: 1360,
    obstacles: [
      { type: 'crate', dx: 290 },
      { type: 'crate', dx: 870 },
    ],
    pickups: [
      { type: 'fu', dx: 340, dy: 175 },
      { type: 'fu', dx: 600, dy: 42 },
      { type: 'fu', dx: 920, dy: 175 },
    ],
  },
  {
    id: 'd1-firecracker-then-lantern',
    band: 1,
    length: 1280,
    obstacles: [
      { type: 'firecracker', dx: 300 },
      { type: 'lanternBar', dx: 820, w: 170 },
    ],
    pickups: [
      { type: 'fu', dx: 335, dy: 155 },
      { type: 'fu', dx: 850, dy: 28 },
      { type: 'fu', dx: 915, dy: 28 },
      { type: 'fu', dx: 980, dy: 28 },
    ],
  },
  {
    id: 'd1-rolling-after-pit',
    band: 1,
    length: 1380,
    obstacles: [
      { type: 'pit', dx: 260, w: 160 },
      { type: 'rollingDrum', dx: 1020 },
    ],
    pickups: [
      { type: 'fu', dx: 320, dy: 160 },
      { type: 'fu', dx: 680, dy: 145 },
      { type: 'hongbao', dx: 740, dy: 205 },
    ],
  },

  // ── Band 2: D2 高手（500–900m，梅花桩平台、摆动灯笼、长坑）───────
  {
    id: 'd2-platform-steps',
    band: 2,
    length: 1400,
    obstacles: [
      { type: 'platform', dx: 260, w: 210, dy: 84 },
      { type: 'firecracker', dx: 520 },
      { type: 'platform', dx: 660, w: 220, dy: 158 },
      { type: 'crate', dx: 960 },
    ],
    pickups: [
      { type: 'fu', dx: 330, dy: 135 },
      { type: 'fu', dx: 395, dy: 135 },
      { type: 'fu', dx: 730, dy: 210 },
      { type: 'hongbao', dx: 795, dy: 230 },
    ],
  },
  {
    id: 'd2-long-pit-doublejump',
    band: 2,
    length: 1200,
    obstacles: [{ type: 'longPit', dx: 440, w: 270 }],
    pickups: [
      { type: 'fu', dx: 490, dy: 155 },
      { type: 'fu', dx: 565, dy: 215 },
      { type: 'fu', dx: 640, dy: 195 },
      { type: 'hongbao', dx: 565, dy: 270 },
    ],
  },
  {
    id: 'd2-swing-lantern-mid',
    band: 2,
    length: 1260,
    obstacles: [
      { type: 'swingLantern', dx: 460, phase: 0 },
      { type: 'firecracker', dx: 940 },
    ],
    pickups: [
      { type: 'fu', dx: 460, dy: 30 },
      { type: 'fu', dx: 700, dy: 42 },
      { type: 'fu', dx: 975, dy: 155 },
    ],
  },
  {
    id: 'd2-platform-over-pit',
    band: 2,
    length: 1380,
    obstacles: [
      { type: 'pit', dx: 380, w: 260 },
      { type: 'platform', dx: 410, w: 200, dy: 88 },
      { type: 'lanternBar', dx: 960, w: 175 },
    ],
    pickups: [
      { type: 'fu', dx: 470, dy: 140 },
      { type: 'fu', dx: 540, dy: 140 },
      { type: 'fu', dx: 1000, dy: 28 },
      { type: 'fu', dx: 1070, dy: 28 },
    ],
  },
  {
    id: 'd2-triple-rhythm',
    band: 2,
    length: 1520,
    obstacles: [
      { type: 'firecracker', dx: 240 },
      { type: 'lanternBar', dx: 700, w: 165 },
      { type: 'pit', dx: 1160, w: 175 },
    ],
    pickups: [
      { type: 'fu', dx: 275, dy: 155 },
      { type: 'fu', dx: 740, dy: 28 },
      { type: 'fu', dx: 805, dy: 28 },
      { type: 'hongbao', dx: 1235, dy: 195 },
    ],
  },
  {
    id: 'd2-rolling-and-swing',
    band: 2,
    length: 1440,
    obstacles: [
      { type: 'swingLantern', dx: 360, phase: 1.2 },
      { type: 'rollingDrum', dx: 1040 },
    ],
    pickups: [
      { type: 'fu', dx: 360, dy: 28 },
      { type: 'fu', dx: 760, dy: 165 },
      { type: 'fu', dx: 820, dy: 165 },
    ],
  },
  {
    id: 'd2-twin-platforms',
    band: 2,
    length: 1460,
    obstacles: [
      { type: 'platform', dx: 260, w: 210, dy: 86 },
      { type: 'crate', dx: 530 },
      { type: 'platform', dx: 740, w: 220, dy: 156 },
      { type: 'pit', dx: 1050, w: 175 },
    ],
    pickups: [
      { type: 'fu', dx: 340, dy: 138 },
      { type: 'fu', dx: 820, dy: 212 },
      { type: 'hongbao', dx: 880, dy: 240 },
    ],
  },
  {
    id: 'd2-crate-slide-crate',
    band: 2,
    length: 1540,
    obstacles: [
      { type: 'crate', dx: 230 },
      { type: 'lanternBar', dx: 720, w: 170 },
      { type: 'firecracker', dx: 1210 },
    ],
    pickups: [
      { type: 'fu', dx: 280, dy: 175 },
      { type: 'fu', dx: 760, dy: 28 },
      { type: 'fu', dx: 830, dy: 28 },
      { type: 'fu', dx: 1245, dy: 155 },
    ],
  },

  // ── Band 3: D3 极限（≥900m，高速 3–4 连招混合）───────────────────
  {
    id: 'd3-gauntlet-mix',
    band: 3,
    length: 1600,
    obstacles: [
      { type: 'firecracker', dx: 220 },
      { type: 'lanternBar', dx: 700, w: 180 },
      { type: 'crate', dx: 1220 },
    ],
    pickups: [
      { type: 'fu', dx: 255, dy: 155 },
      { type: 'fu', dx: 750, dy: 28 },
      { type: 'fu', dx: 820, dy: 28 },
      { type: 'hongbao', dx: 1275, dy: 210 },
    ],
  },
  {
    id: 'd3-sky-poles',
    band: 3,
    length: 1580,
    obstacles: [
      { type: 'platform', dx: 240, w: 200, dy: 86 },
      { type: 'pit', dx: 480, w: 220 },
      { type: 'platform', dx: 740, w: 220, dy: 156 },
      { type: 'swingLantern', dx: 1180, phase: 0.6 },
    ],
    pickups: [
      { type: 'fu', dx: 320, dy: 138 },
      { type: 'fu', dx: 820, dy: 212 },
      { type: 'fu', dx: 880, dy: 212 },
      { type: 'hongbao', dx: 1180, dy: 220 },
    ],
  },
  {
    id: 'd3-long-pit-combo',
    band: 3,
    length: 1560,
    obstacles: [
      { type: 'longPit', dx: 340, w: 280 },
      { type: 'lanternBar', dx: 1080, w: 185 },
    ],
    pickups: [
      { type: 'fu', dx: 420, dy: 185 },
      { type: 'fu', dx: 490, dy: 230 },
      { type: 'fu', dx: 560, dy: 185 },
      { type: 'fu', dx: 1140, dy: 28 },
    ],
  },
  {
    id: 'd3-drum-and-pit',
    band: 3,
    length: 1580,
    obstacles: [
      { type: 'rollingDrum', dx: 640 },
      { type: 'pit', dx: 1080, w: 190 },
    ],
    pickups: [
      { type: 'fu', dx: 440, dy: 170 },
      { type: 'hongbao', dx: 500, dy: 220 },
      { type: 'fu', dx: 1160, dy: 175 },
    ],
  },
  {
    id: 'd3-double-swing',
    band: 3,
    length: 1540,
    obstacles: [
      { type: 'swingLantern', dx: 360, phase: 0 },
      { type: 'crate', dx: 820 },
      { type: 'swingLantern', dx: 1260, phase: 2.1 },
    ],
    pickups: [
      { type: 'fu', dx: 360, dy: 28 },
      { type: 'fu', dx: 870, dy: 175 },
      { type: 'fu', dx: 1260, dy: 28 },
    ],
  },
  {
    id: 'd3-lantern-drum-jump',
    band: 3,
    length: 1600,
    obstacles: [
      { type: 'lanternBar', dx: 240, w: 180 },
      { type: 'rollingDrum', dx: 1120 },
    ],
    pickups: [
      { type: 'fu', dx: 290, dy: 28 },
      { type: 'fu', dx: 360, dy: 28 },
      { type: 'fu', dx: 820, dy: 175 },
      { type: 'hongbao', dx: 880, dy: 225 },
    ],
  },
  {
    id: 'd3-platform-chasm',
    band: 3,
    length: 1580,
    obstacles: [
      { type: 'pit', dx: 320, w: 280 },
      { type: 'platform', dx: 360, w: 200, dy: 90 },
      { type: 'crate', dx: 920 },
      { type: 'firecracker', dx: 1360 },
    ],
    pickups: [
      { type: 'fu', dx: 430, dy: 145 },
      { type: 'fu', dx: 495, dy: 145 },
      { type: 'fu', dx: 970, dy: 180 },
      { type: 'fu', dx: 1395, dy: 160 },
    ],
  },
  {
    id: 'd3-finale-sprint',
    band: 3,
    length: 1600,
    obstacles: [
      { type: 'firecracker', dx: 240 },
      { type: 'pit', dx: 740, w: 185 },
      { type: 'lanternBar', dx: 1240, w: 180 },
    ],
    pickups: [
      { type: 'fu', dx: 275, dy: 155 },
      { type: 'hongbao', dx: 825, dy: 215 },
      { type: 'fu', dx: 1290, dy: 28 },
      { type: 'fu', dx: 1360, dy: 28 },
    ],
  },
];

let nextEntityId = 1;

export class Level {
  constructor(cfg = CFG, rng = Math.random) {
    this.cfg = cfg;
    this.rng = rng; // 可注入随机源（便于每日挑战/种子扩展）
    this.reset();
  }

  reset() {
    this.obstacles = [];
    this.pickups = [];
    this.spawnCursor = CFG.DESIGN_W + 120; // 屏幕空间右端生成游标
    this.lastChunkId = null;
    this.lastObstacleRightX = 0;
    this.nextBaozhuDist = 200 + this.rng() * 80; // 200~280m 出现第一个爆竹
    this.bufferTimer = 0;
    this.dashCooldownTimer = 0;
    this.time = 0;

    // 热身引导福字（0–60m）
    for (let i = 0; i < 6; i++) {
      this.spawnPickup('fu', 620 + i * 76, CFG.GROUND_Y - 56 - Math.sin((i / 5) * Math.PI) * 95);
    }
  }

  addBuffer(seconds) {
    this.bufferTimer = Math.max(this.bufferTimer, seconds);
  }

  notifyDashEnded() {
    this.dashCooldownTimer = this.cfg.DASH_COOLDOWN_AFTER;
  }

  getObstacles() {
    return this.obstacles;
  }

  getPickups() {
    return this.pickups;
  }

  spawnPickup(type, x, y) {
    const r = type === 'baozhu' ? 30 : type === 'hongbao' ? 26 : 22;
    this.pickups.push({
      id: nextEntityId++,
      type,
      x,
      y,
      r,
      taken: false,
      phase: this.rng() * Math.PI * 2,
    });
  }

  consumePickup(entity) {
    entity.taken = true;
  }

  removeObstacle(entity) {
    entity.alive = false;
  }

  clearAhead(x0, x1, fillPits = true) {
    for (const obs of this.obstacles) {
      if (!obs.alive) continue;
      const obsRight = obs.x + obs.w;
      if (obsRight < x0 || obs.x > x1) continue;

      if (obs.type === 'pit' || obs.type === 'longPit') {
        if (fillPits) {
          // 复活时在坑上方铺设安全梅花桩平桥，防止复活即掉坑
          this.obstacles.push({
            id: nextEntityId++,
            type: 'platform',
            x: obs.x - 16,
            y: CFG.GROUND_Y - 4,
            w: obs.w + 32,
            h: 22,
            alive: true,
            isSafeBridge: true,
          });
        }
      } else if (obs.type !== 'platform') {
        obs.alive = false;
      }
    }
  }

  // 检查某 x 坐标脚下是否为坑（两边各给 12px 边缘宽容）
  isOverPit(x) {
    for (const obs of this.obstacles) {
      if (!obs.alive) continue;
      if (obs.type === 'pit' || obs.type === 'longPit') {
        if (x > obs.x + 12 && x < obs.x + obs.w - 12) {
          return true;
        }
      }
    }
    return false;
  }

  getSupportingPlatform(x, y) {
    for (const obs of this.obstacles) {
      if (!obs.alive || obs.type !== 'platform') continue;
      if (x >= obs.x - 16 && x <= obs.x + obs.w + 16 && Math.abs(y - obs.y) <= 6) {
        return obs;
      }
    }
    return null;
  }

  findLandingPlatform(x, prevY, currY) {
    let best = null;
    for (const obs of this.obstacles) {
      if (!obs.alive || obs.type !== 'platform') continue;
      if (x >= obs.x - 16 && x <= obs.x + obs.w + 16) {
        if (prevY <= obs.y + 10 && currY >= obs.y) {
          if (!best || obs.y < best.y) best = obs;
        }
      }
    }
    return best;
  }

  // 掉坑后确保复位点安全：把当前及前方紧邻的坑滑过，并清除落点附近障碍
  ensureSafeLandingAfterPit(playerX) {
    let shiftX = 0;
    for (const obs of this.obstacles) {
      if (!obs.alive) continue;
      if ((obs.type === 'pit' || obs.type === 'longPit') && obs.x <= playerX + 60 && obs.x + obs.w >= playerX - 40) {
        const needed = obs.x + obs.w + 56 - playerX;
        if (needed > shiftX) shiftX = needed;
      }
    }
    if (shiftX > 0) {
      for (const obs of this.obstacles) obs.x -= shiftX;
      for (const p of this.pickups) p.x -= shiftX;
      this.spawnCursor -= shiftX;
      this.lastObstacleRightX -= shiftX;
    }
    // 清除落点周围非平台障碍
    this.clearAhead(playerX - 60, playerX + 180, true);
  }

  _hasActiveBaozhu() {
    for (const p of this.pickups) {
      if (!p.taken && p.type === 'baozhu') return true;
    }
    return false;
  }

  _minGapPx(band, speed) {
    const sec = band === 0 ? 1.0 : band === 1 ? 0.8 : band === 2 ? 0.75 : 0.7;
    return sec * speed;
  }

  _spawnNextChunk(distance, speed, isDashing) {
    // 1. 热身期或缓冲期：追加空平地
    if (distance < this.cfg.WARMUP_M || this.bufferTimer > 0) {
      const gap = Math.max(320, speed * 0.8);
      // 热身期顺带放几个引导福字
      if (distance < this.cfg.WARMUP_M) {
        for (let i = 0; i < 4; i++) {
          this.spawnPickup('fu', this.spawnCursor + 80 + i * 68, CFG.GROUND_Y - 48);
        }
      }
      this.spawnCursor += gap;
      return;
    }

    const band = bandAt(distance);
    // 高难度带也混入少量前一档模板，节奏更有张弛
    const pool = CHUNKS.filter((c) => {
      if (c.id === this.lastChunkId) return false;
      if (band === 0) return c.band === 0;
      return c.band === band || (c.band === band - 1 && this.rng() < 0.3);
    });
    const chosen = pool[Math.floor(this.rng() * pool.length)] || CHUNKS[0];
    this.lastChunkId = chosen.id;

    // 校验与上一个障碍的最小反应间距
    const minGap = this._minGapPx(band, speed);
    const firstObsDx = chosen.obstacles.length > 0 ? Math.min(...chosen.obstacles.map((o) => o.dx)) : 0;
    if (this.lastObstacleRightX > 0 && (this.spawnCursor + firstObsDx) - this.lastObstacleRightX < minGap) {
      this.spawnCursor = this.lastObstacleRightX + minGap - firstObsDx + 40;
    }

    const baseX = this.spawnCursor;
    let chunkMaxRight = this.lastObstacleRightX;

    for (const def of chosen.obstacles) {
      const spec = OBS_SPEC[def.type];
      if (!spec) continue;
      const w = def.w ?? spec.w;
      const h = def.h ?? spec.h;
      const x = baseX + def.dx;
      let y;
      if (def.type === 'pit' || def.type === 'longPit') {
        y = CFG.GROUND_Y;
      } else if (def.type === 'platform') {
        y = CFG.GROUND_Y - (def.dy ?? spec.bottomOffset);
      } else {
        y = CFG.GROUND_Y - (def.dy ?? spec.bottomOffset) - h;
      }

      const ent = {
        id: nextEntityId++,
        type: def.type,
        x,
        baseX: x,
        y,
        w,
        h,
        alive: true,
        chunkId: chosen.id,
        extraVx: spec.extraVx || 0,
        rot: 0,
        phase: def.phase ?? 0,
        swingAmp: spec.swingAmp || 0,
        swingPeriod: spec.swingPeriod || 1.6,
        minX: baseX + 80, // 滚爆竹筒不越出所属 chunk
      };
      this.obstacles.push(ent);
      if (x + w > chunkMaxRight) chunkMaxRight = x + w;
    }

    for (const pdef of chosen.pickups || []) {
      const px = baseX + pdef.dx;
      const py = CFG.GROUND_Y - (pdef.dy ?? 44);
      this.spawnPickup(pdef.type, px, py);
    }

    // 爆竹生成频率：每 250m ± 50m 至少出现 1 个，场上最多 1 个，冲刺及冷却期不生成
    if (
      !isDashing &&
      this.dashCooldownTimer <= 0 &&
      !this._hasActiveBaozhu() &&
      distance >= this.nextBaozhuDist
    ) {
      // 放在 chunk 开头安全平地处，确保主路径必可达
      this.spawnPickup('baozhu', baseX + 110, CFG.GROUND_Y - 115);
      this.nextBaozhuDist = distance + 210 + this.rng() * 80;
    }

    this.lastObstacleRightX = chunkMaxRight;
    this.spawnCursor = baseX + chosen.length;
  }

  update(dt, distance, speed, isDashing) {
    this.time += dt;
    if (this.bufferTimer > 0) this.bufferTimer = Math.max(0, this.bufferTimer - dt);
    if (this.dashCooldownTimer > 0) this.dashCooldownTimer = Math.max(0, this.dashCooldownTimer - dt);

    const dx = speed * dt;
    this.spawnCursor -= dx;
    this.lastObstacleRightX -= dx;

    // 滚动并更新障碍物
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      if (!obs.alive) {
        this.obstacles.splice(i, 1);
        continue;
      }

      if (obs.type === 'rollingDrum') {
        obs.baseX -= dx;
        obs.minX -= dx;
        obs.x -= (speed + obs.extraVx) * dt;
        if (obs.x < obs.minX) obs.x = obs.minX;
        obs.rot -= dt * 7.5;
      } else if (obs.type === 'swingLantern') {
        obs.baseX -= dx;
        const omega = (Math.PI * 2) / obs.swingPeriod;
        obs.x = obs.baseX + Math.sin(this.time * omega + obs.phase) * obs.swingAmp;
      } else {
        obs.x -= dx;
      }

      if (obs.x + obs.w < -260) {
        this.obstacles.splice(i, 1);
      }
    }

    // 滚动并回收拾取物
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      if (p.taken) {
        this.pickups.splice(i, 1);
        continue;
      }
      p.x -= dx;
      if (p.x < -120) {
        this.pickups.splice(i, 1);
      }
    }

    // 保持前方 2 屏预生成
    while (this.spawnCursor < CFG.DESIGN_W * 2.1) {
      this._spawnNextChunk(distance, speed, isDashing);
    }
  }
}
