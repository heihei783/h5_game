// 4 场景国潮视差背景 + 地面（自动抠出坑口）+ 横向转场 + 夜景氛围层

import { CFG } from '../config.js';

const W = CFG.DESIGN_W;
const H = CFG.DESIGN_H;
const GY = CFG.GROUND_Y;

const PALETTES = [
  // S0: 村口晨光
  {
    skyTop: '#FDE8C8',
    skyMid: '#FFF3DA',
    skyBot: '#F7CFA0',
    mountain1: '#D8A48F',
    mountain2: '#B87A6A',
    mid: '#8F3D38',
    groundTop: '#B23A2E',
    groundMain: '#5C3A31',
    groundDark: '#3A231E',
    sunColor: '#FF9F1C',
  },
  // S1: 灯笼长街
  {
    skyTop: '#8E1B2B',
    skyMid: '#C83E37',
    skyBot: '#F29F58',
    mountain1: '#70202C',
    mountain2: '#551824',
    mid: '#40121E',
    groundTop: '#C8102E',
    groundMain: '#4A2C2A',
    groundDark: '#2D1918',
    sunColor: '#F5C542',
  },
  // S2: 社火广场
  {
    skyTop: '#5B1A33',
    skyMid: '#9B2236',
    skyBot: '#E87A3E',
    mountain1: '#4D1A30',
    mountain2: '#3A1426',
    mid: '#2E1122',
    groundTop: '#D93829',
    groundMain: '#4E2A28',
    groundDark: '#2E1818',
    sunColor: '#FFD166',
  },
  // S3: 烟花夜空
  {
    skyTop: '#0F172A',
    skyMid: '#1E2A44',
    skyBot: '#2E3B5E',
    mountain1: '#1A243B',
    mountain2: '#131B2E',
    mid: '#0F1526',
    groundTop: '#8C1D2E',
    groundMain: '#283044',
    groundDark: '#181E2C',
    sunColor: '#FFF6E5',
  },
];

function drawCloud(ctx, x, y, scale, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.arc(24, -6, 26, 0, Math.PI * 2);
  ctx.arc(52, 0, 20, 0, Math.PI * 2);
  ctx.arc(26, 8, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMiniLantern(ctx, x, y, sway, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway);
  ctx.scale(scale, scale);

  // 挂绳
  ctx.strokeStyle = '#F5C542';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(0, 0);
  ctx.stroke();

  // 光晕
  ctx.fillStyle = 'rgba(245, 197, 66, 0.25)';
  ctx.beginPath();
  ctx.arc(0, 14, 24, 0, Math.PI * 2);
  ctx.fill();

  // 灯笼体
  ctx.fillStyle = '#C8102E';
  ctx.strokeStyle = '#1B1B1F';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 14, 15, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 金盖与金穗
  ctx.fillStyle = '#F5C542';
  ctx.fillRect(-7, 0, 14, 4);
  ctx.fillRect(-6, 25, 12, 4);
  ctx.strokeStyle = '#F5C542';
  ctx.beginPath();
  ctx.moveTo(0, 29);
  ctx.lineTo(0, 41);
  ctx.stroke();
  ctx.restore();
}

function drawSkyAndFar(ctx, sceneIndex, cameraX, time, isNight) {
  const pal = PALETTES[sceneIndex % 4];
  const grad = ctx.createLinearGradient(0, 0, 0, GY);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(0.58, pal.skyMid);
  grad.addColorStop(1, pal.skyBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, GY);

  // 太阳或弯月
  ctx.save();
  if (sceneIndex === 3 || isNight) {
    // 星星
    ctx.fillStyle = 'rgba(255, 246, 229, 0.75)';
    for (let i = 0; i < 28; i++) {
      const sx = ((i * 197 + 43) % W);
      const sy = 36 + ((i * 89) % 240);
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 2 + i));
      ctx.globalAlpha = tw;
      ctx.beginPath();
      ctx.arc(sx, sy, (i % 3 === 0) ? 2.4 : 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // 明月
    ctx.fillStyle = '#FFF6E5';
    ctx.beginPath();
    ctx.arc(1030, 118, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.skyTop;
    ctx.beginPath();
    ctx.arc(1048, 108, 36, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // 暖日
    const sunGrad = ctx.createRadialGradient(990, 130, 12, 990, 130, 120);
    sunGrad.addColorStop(0, pal.sunColor);
    sunGrad.addColorStop(0.5, 'rgba(245, 197, 66, 0.25)');
    sunGrad.addColorStop(1, 'rgba(245, 197, 66, 0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(990, 130, 120, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFE082';
    ctx.beginPath();
    ctx.arc(990, 130, 44, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 祥云（L0 慢滚动）
  const cloudScroll = (cameraX * 0.06) % (W + 260);
  const cloudColor = sceneIndex === 3 ? 'rgba(255,255,255,0.12)' : 'rgba(255,246,229,0.55)';
  for (let i = 0; i < 4; i++) {
    let cx = ((i * 380 - cloudScroll) % (W + 260));
    if (cx < -140) cx += W + 260;
    drawCloud(ctx, cx, 110 + (i % 2) * 52, 0.9 + (i % 2) * 0.2, cloudColor);
  }

  // L1 远山（滚动系数 0.20）
  const mScroll = (cameraX * 0.2) % 640;
  ctx.fillStyle = pal.mountain1;
  ctx.beginPath();
  ctx.moveTo(0, GY);
  for (let x = -640; x <= W + 640; x += 320) {
    const px = x - mScroll;
    ctx.quadraticCurveTo(px + 160, GY - 230, px + 320, GY - 90);
  }
  ctx.lineTo(W, GY);
  ctx.closePath();
  ctx.fill();

  const mScroll2 = (cameraX * 0.28) % 520;
  ctx.fillStyle = pal.mountain2;
  ctx.beginPath();
  ctx.moveTo(0, GY);
  for (let x = -520; x <= W + 520; x += 260) {
    const px = x - mScroll2;
    ctx.quadraticCurveTo(px + 130, GY - 155, px + 260, GY - 55);
  }
  ctx.lineTo(W, GY);
  ctx.closePath();
  ctx.fill();
}

function drawMidground(ctx, sceneIndex, cameraX, time) {
  const pal = PALETTES[sceneIndex % 4];
  const scroll = (cameraX * 0.5) % 480;

  ctx.save();
  if (sceneIndex === 0) {
    // 村口晨光：村舍屋檐剪影 + 偶挂小灯笼
    for (let x = -480; x <= W + 480; x += 480) {
      const bx = x - scroll;
      ctx.fillStyle = pal.mid;
      ctx.fillRect(bx + 40, GY - 115, 160, 115);
      // 飞檐屋顶
      ctx.beginPath();
      ctx.moveTo(bx + 18, GY - 112);
      ctx.quadraticCurveTo(bx + 120, GY - 175, bx + 222, GY - 112);
      ctx.closePath();
      ctx.fill();

      // 暖窗
      ctx.fillStyle = '#F5C542';
      ctx.globalAlpha = 0.7;
      ctx.fillRect(bx + 95, GY - 82, 22, 24);
      ctx.fillRect(bx + 128, GY - 82, 22, 24);
      ctx.globalAlpha = 1;

      // 牌楼门柱
      ctx.fillStyle = '#9E2A2B';
      ctx.fillRect(bx + 310, GY - 145, 16, 145);
      ctx.fillRect(bx + 420, GY - 145, 16, 145);
      ctx.fillRect(bx + 296, GY - 152, 154, 16);
      drawMiniLantern(ctx, bx + 373, GY - 134, Math.sin(time * 2.5) * 0.08, 0.72);
    }
  } else if (sceneIndex === 1) {
    // 灯笼长街：连排檐廊与成串红灯笼
    for (let x = -480; x <= W + 480; x += 240) {
      const bx = x - scroll;
      ctx.fillStyle = pal.mid;
      ctx.fillRect(bx + 16, GY - 140, 190, 140);
      ctx.fillStyle = '#6A1B27';
      ctx.fillRect(bx + 6, GY - 150, 210, 18);
      // 暖色摊位灯
      ctx.fillStyle = 'rgba(245, 197, 66, 0.35)';
      ctx.fillRect(bx + 40, GY - 90, 140, 50);
      drawMiniLantern(ctx, bx + 60, GY - 132, Math.sin(time * 3 + bx * 0.01) * 0.1, 0.8);
      drawMiniLantern(ctx, bx + 165, GY - 132, Math.sin(time * 3 + 1.2 + bx * 0.01) * 0.1, 0.8);
    }
  } else if (sceneIndex === 2) {
    // 社火广场：高台、大鼓、彩旗、舞龙剪影
    for (let x = -480; x <= W + 480; x += 480) {
      const bx = x - scroll;
      // 彩旗杆
      ctx.strokeStyle = '#F5C542';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(bx + 50, GY);
      ctx.lineTo(bx + 50, GY - 185);
      ctx.stroke();
      ctx.fillStyle = '#E63946';
      ctx.beginPath();
      ctx.moveTo(bx + 50, GY - 185);
      ctx.lineTo(bx + 115, GY - 165);
      ctx.lineTo(bx + 50, GY - 142);
      ctx.closePath();
      ctx.fill();

      // 社火大鼓
      ctx.fillStyle = '#9B1B30';
      ctx.beginPath();
      ctx.ellipse(bx + 210, GY - 58, 46, 38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F5C542';
      ctx.beginPath();
      ctx.ellipse(bx + 210, GY - 58, 30, 24, 0, 0, Math.PI * 2);
      ctx.fill();

      // 舞龙波浪剪影
      ctx.strokeStyle = 'rgba(245, 197, 66, 0.55)';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let k = 0; k <= 6; k++) {
        const dx = bx + 290 + k * 24;
        const dy = GY - 95 + Math.sin(time * 4 + k * 0.9) * 18;
        if (k === 0) ctx.moveTo(dx, dy);
        else ctx.lineTo(dx, dy);
      }
      ctx.stroke();
    }
  } else {
    // 烟花夜空：剪影阁楼 + 金色灯火
    for (let x = -480; x <= W + 480; x += 480) {
      const bx = x - scroll;
      ctx.fillStyle = pal.mid;
      // 两层古阁
      ctx.fillRect(bx + 70, GY - 130, 140, 130);
      ctx.fillRect(bx + 95, GY - 190, 90, 60);
      ctx.beginPath();
      ctx.moveTo(bx + 50, GY - 130);
      ctx.lineTo(bx + 140, GY - 160);
      ctx.lineTo(bx + 230, GY - 130);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(bx + 75, GY - 190);
      ctx.lineTo(bx + 140, GY - 225);
      ctx.lineTo(bx + 205, GY - 190);
      ctx.closePath();
      ctx.fill();

      // 阁楼金灯
      ctx.fillStyle = 'rgba(245, 197, 66, 0.85)';
      ctx.fillRect(bx + 126, GY - 172, 28, 22);
      ctx.fillRect(bx + 106, GY - 95, 22, 28);
      ctx.fillRect(bx + 152, GY - 95, 22, 28);

      drawMiniLantern(ctx, bx + 350, GY - 115, Math.sin(time * 2.2) * 0.08, 0.85);
    }
  }
  ctx.restore();
}

function drawGround(ctx, sceneIndex, cameraX, obstacles = []) {
  const pal = PALETTES[sceneIndex % 4];

  // 收集当前屏幕内的坑区间并排序，用来把地面分段绘制
  const pits = [];
  for (const obs of obstacles) {
    if (obs.alive && (obs.type === 'pit' || obs.type === 'longPit')) {
      const l = Math.max(0, obs.x);
      const r = Math.min(W, obs.x + obs.w);
      if (r > l) pits.push([l, r]);
    }
  }
  pits.sort((a, b) => a[0] - b[0]);

  // 坑底深渊与祥云
  if (pits.length > 0) {
    for (const [l, r] of pits) {
      const pitGrad = ctx.createLinearGradient(0, GY, 0, H);
      pitGrad.addColorStop(0, '#161A2B');
      pitGrad.addColorStop(1, '#090B14');
      ctx.fillStyle = pitGrad;
      ctx.fillRect(l, GY, r - l, H - GY);

      // 坑底祥云
      ctx.fillStyle = 'rgba(255, 246, 229, 0.22)';
      const mid = (l + r) * 0.5;
      ctx.beginPath();
      ctx.arc(mid - 28, H - 18, 26, 0, Math.PI * 2);
      ctx.arc(mid + 6, H - 24, 32, 0, Math.PI * 2);
      ctx.arc(mid + 38, H - 16, 24, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 计算实心路面段
  const segs = [];
  let cursor = 0;
  for (const [l, r] of pits) {
    if (l > cursor) segs.push([cursor, l]);
    cursor = Math.max(cursor, r);
  }
  if (cursor < W) segs.push([cursor, W]);

  const tileOffset = cameraX % 96;

  for (const [l, r] of segs) {
    const sw = r - l;
    // 主体土层
    const gGrad = ctx.createLinearGradient(0, GY, 0, H);
    gGrad.addColorStop(0, pal.groundMain);
    gGrad.addColorStop(1, pal.groundDark);
    ctx.fillStyle = gGrad;
    ctx.fillRect(l, GY, sw, H - GY);

    // 喜庆红金上沿路基
    ctx.fillStyle = pal.groundTop;
    ctx.fillRect(l, GY, sw, 18);
    ctx.fillStyle = '#F5C542';
    ctx.fillRect(l, GY + 16, sw, 4);

    // 石板纹理与微弱鞭炮纸屑（低对比，不与障碍混淆）
    ctx.save();
    ctx.beginPath();
    ctx.rect(l, GY + 20, sw, H - GY - 20);
    ctx.clip();

    ctx.strokeStyle = 'rgba(255, 246, 229, 0.1)';
    ctx.lineWidth = 2;
    for (let x = -96; x <= W + 96; x += 96) {
      const tx = x - tileOffset;
      ctx.beginPath();
      ctx.moveTo(tx, GY + 22);
      ctx.lineTo(tx, H);
      ctx.stroke();
    }

    // 零散小纸屑
    ctx.fillStyle = 'rgba(230, 57, 70, 0.35)';
    for (let x = -96; x <= W + 96; x += 144) {
      const tx = x - (cameraX % 144);
      ctx.fillRect(tx + 20, GY + 34, 8, 4);
      ctx.fillRect(tx + 82, GY + 56, 6, 4);
    }
    ctx.restore();

    // 坑沿收边描线
    ctx.strokeStyle = '#1B1B1F';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(l, GY + 1);
    ctx.lineTo(r, GY + 1);
    ctx.stroke();
  }
}

export function drawScene(ctx, { sceneIndex, cameraX, time, isNight, obstacles }) {
  drawSkyAndFar(ctx, sceneIndex, cameraX, time, isNight);
  drawMidground(ctx, sceneIndex, cameraX, time);

  // d >= 800 第二轮循环叠加夜景金辉氛围层
  if (isNight && sceneIndex !== 3) {
    ctx.save();
    ctx.fillStyle = 'rgba(20, 28, 54, 0.32)';
    ctx.fillRect(0, 0, W, GY);
    ctx.restore();
  }

  drawGround(ctx, sceneIndex, cameraX, obstacles);
}

export function drawSceneTransition(ctx, { from, to, progress, cameraX, time, isNight, obstacles }) {
  // 旧场景为底，新场景自右向左滑动揭幕
  drawScene(ctx, { sceneIndex: from, cameraX, time, isNight, obstacles });

  const splitX = W * (1 - progress);
  ctx.save();
  ctx.beginPath();
  ctx.rect(splitX, 0, W - splitX, H);
  ctx.clip();
  drawScene(ctx, { sceneIndex: to, cameraX, time, isNight, obstacles });
  ctx.restore();

  // 金红祥云转场光带
  ctx.save();
  const bandGrad = ctx.createLinearGradient(splitX - 24, 0, splitX + 24, 0);
  bandGrad.addColorStop(0, 'rgba(245,197,66,0)');
  bandGrad.addColorStop(0.5, 'rgba(245,197,66,0.75)');
  bandGrad.addColorStop(1, 'rgba(245,197,66,0)');
  ctx.fillStyle = bandGrad;
  ctx.fillRect(splitX - 24, 0, 48, H);
  ctx.restore();
}
