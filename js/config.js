// 《舞狮逃年》全局数值与配置表
// 所有坐标基于 1280×720 设计分辨率

export const CFG = {
  DESIGN_W: 1280,
  DESIGN_H: 720,
  GROUND_Y: 600,
  PLAYER_X: 260,
  PX_PER_M: 24,
  FIXED_DT: 1 / 60,
  MAX_FRAME_DT: 0.1,
  MAX_STEPS_PER_FRAME: 5,

  // 速度曲线：每 100m 提速 +10%，上限 2x
  SPEED_BASE: 360,
  SPEED_CAP: 720,
  SPEED_STEP_M: 100,
  SPEED_STEP_RATE: 0.1,

  // 玩家物理与手感（含轻度土狼时间与输入缓冲优化）
  GRAVITY: 2400,
  FAST_FALL_GRAVITY: 6200,
  JUMP_MIN_V: 720,
  JUMP_MAX_V: 1060,
  JUMP_HOLD_MAX_S: 0.15,
  JUMP_HOLD_ACCEL: 1950, // 按住时抵消部分重力，实现自然的可变跳高
  JUMP_CUT_V: 480,       // 早松手时截断上升速度
  DOUBLE_JUMP_V: 880,
  COYOTE_TIME: 0.08,     // 80ms 边缘宽容
  JUMP_BUFFER_TIME: 0.10,// 100ms 落地前预输入缓冲

  SLIDE_MIN: 0.45,
  SLIDE_MAX: 1.1,
  SLIDE_COOLDOWN: 0.08,

  HITBOX_STAND: { w: 64, h: 88 },
  HITBOX_SLIDE: { w: 84, h: 40 },
  OBSTACLE_SHRINK: 0.12, // 障碍物每边内缩 12%
  PICKUP_EXPAND: 1.25,   // 拾取物判定放大 25%

  // 危险条与状态计时
  DANGER_MAX: 3,
  STUMBLE_TIME: 1.0,
  STUMBLE_SPEED: 0.55,
  HIT_INVINCIBLE: 0.85,
  REVIVE_INVINCIBLE: 3.0,
  PIT_FALL_Y: 760,       // GROUND_Y + 160
  PIT_RECOVER_SLOW: 0.35,

  // 爆竹冲刺（狮王冲刺）
  DASH_TIME: 4.0,
  DASH_SPEED: 1.3,
  DASH_SCORE: 200,
  DASH_COOLDOWN_AFTER: 2.0,

  // 复活
  REVIVE_DANGER: 2,
  REVIVE_PROMPT_S: 5.0,
  REVIVE_RECOVER_S: 1.5,
  REVIVE_START_SPEED: 0.85,
  LUNGE_TIME: 0.8,

  // 节奏与场景
  WARMUP_M: 60,
  WARMUP_TIME: 2.5,
  SCENE_LEN_M: 200,
  SCENE_TRANSITION_S: 0.8,
  SCENE_BUFFER_S: 1.0,
  NIGHT_START_M: 800,
  COUNTDOWN_S: 1.8,

  // 分数与称号
  PICKUP_SCORE: { fu: 10, hongbao: 50 },
  TITLES: [
    [1600, '年兽克星'],
    [1000, '烟花下的狮王'],
    [500, '社火场万人迷'],
    [200, '灯笼街小旋风'],
    [0, '狮童初出村'],
  ],
  SCENE_NAMES: ['村口晨光', '灯笼长街', '社火广场', '烟花夜空'],

  // 粒子池上限
  MAX_PARTICLES: 200,

  // 配色表（国潮红金）
  COLORS: {
    red: '#C8102E',
    gold: '#F5C542',
    orange: '#FF9F1C',
    cream: '#FFF6E5',
    ink: '#1B1B1F',
    vermilion: '#E63946',
    jade: '#2E8B57',
    night: '#1E2A44',
    beast: '#20263A',
    cloud: 'rgba(255,255,255,0.8)',
  },
};

export function speedAt(distanceM) {
  const step = Math.floor(Math.max(0, distanceM) / CFG.SPEED_STEP_M);
  return Math.min(CFG.SPEED_BASE * (1 + CFG.SPEED_STEP_RATE * step), CFG.SPEED_CAP);
}

export function titleAt(distanceM) {
  for (const [minDist, title] of CFG.TITLES) {
    if (distanceM >= minDist) return title;
  }
  return CFG.TITLES[CFG.TITLES.length - 1][1];
}

export function sceneIndexAt(distanceM) {
  return Math.floor(Math.max(0, distanceM) / CFG.SCENE_LEN_M) % 4;
}

export function bandAt(distanceM) {
  if (distanceM < 200) return 0;
  if (distanceM < 500) return 1;
  if (distanceM < 900) return 2;
  return 3;
}
