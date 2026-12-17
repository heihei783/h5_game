// 程序化国潮矢量角色与实体绘制：舞狮、年兽、8 种障碍物、3 种拾取物

import { CFG } from '../config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

// ── 舞狮（玩家） ─────────────────────────────────────────────
export function drawLion(ctx, player, time) {
  // 冲刺残影
  if (player.afterimages && player.afterimages.length > 0) {
    for (const img of player.afterimages) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, img.alpha * 0.6);
      ctx.translate(img.x, img.y);
      ctx.fillStyle = '#FF9F1C';
      ctx.beginPath();
      if (img.sliding) {
        ctx.roundRect(-48, -42, 96, 40, 18);
      } else {
        ctx.roundRect(-42, -96, 86, 86, 26);
      }
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.save();

  // 无敌闪烁（每 0.08s 切换透明度）
  if (player.invincibleTimer > 0 && player.dashTimer <= 0 && !player.dead) {
    if (Math.floor(time / 0.08) % 2 === 0) {
      ctx.globalAlpha = 0.42;
    }
  }

  // 死亡被叼走演出
  let offsetX = 0;
  let offsetY = 0;
  let rot = 0;
  if (player.dead) {
    offsetX = -Math.min(60, player.deadTimer * 95);
    offsetY = -Math.sin(Math.min(1, player.deadTimer * 2) * Math.PI) * 32;
    rot = -player.deadTimer * 5;
  } else if (player.flipTimer > 0) {
    // 二段跳 360° 前空翻
    const p = 1 - player.flipTimer / 0.36;
    rot = p * Math.PI * 2;
  } else if (player.stumbleTimer > 0.55) {
    // 踉跄抖动
    offsetX = Math.sin(time * 55) * 5;
    rot = -0.14;
  } else if (player.state === 'jump') {
    rot = -0.12;
  } else if (player.state === 'fall') {
    rot = 0.08;
  }

  ctx.translate(player.x + offsetX, player.y + offsetY);

  // 地面影子
  if (!player.dead && player.y <= CFG.GROUND_Y + 20) {
    const heightRatio = Math.max(0.25, 1 - (CFG.GROUND_Y - player.y) / 280);
    ctx.save();
    ctx.translate(0, CFG.GROUND_Y - player.y);
    ctx.fillStyle = 'rgba(27, 27, 31, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 42 * heightRatio, 8 * heightRatio, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 冲刺火焰光环
  if (player.dashTimer > 0) {
    ctx.save();
    const pulse = 1 + Math.sin(time * 28) * 0.08;
    const aura = ctx.createRadialGradient(0, -45, 16, 0, -45, 78 * pulse);
    aura.addColorStop(0, 'rgba(245, 197, 66, 0.55)');
    aura.addColorStop(0.55, 'rgba(230, 57, 70, 0.38)');
    aura.addColorStop(1, 'rgba(230, 57, 70, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -45, 78 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // 速度线
    ctx.strokeStyle = 'rgba(245, 197, 66, 0.75)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const ly = -20 - i * 20;
      const lx = -58 - ((time * 420 + i * 35) % 45);
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx - 34, ly);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 旋转中心在身体中部
  ctx.translate(0, -46);
  ctx.rotate(rot);
  ctx.scale(player.squashX, player.squashY);
  ctx.translate(0, 46);

  if (player.sliding) {
    _drawLionSliding(ctx, time);
  } else {
    _drawLionStanding(ctx, player, time);
  }

  // 踉跄头顶转圈小星星
  if (player.stumbleTimer > 0.45 && !player.dead) {
    for (let i = 0; i < 3; i++) {
      const a = time * 8 + (i * Math.PI * 2) / 3;
      const sx = Math.cos(a) * 28;
      const sy = -108 + Math.sin(a) * 8;
      ctx.fillStyle = '#F5C542';
      ctx.beginPath();
      ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function _drawLionStanding(ctx, player, time) {
  const phase = player.runPhase;
  const bob = player.onGround ? Math.abs(Math.sin(phase)) * -7 : 0;
  const legSwing = player.onGround ? Math.sin(phase) * 16 : 10;

  ctx.strokeStyle = '#1B1B1F';
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';

  // 1. 狮尾（左后方摇摆）
  const tailWag = Math.sin(time * 14) * 10;
  ctx.strokeStyle = '#F5C542';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-36, -34 + bob);
  ctx.quadraticCurveTo(-56, -46 + bob + tailWag, -52, -62 + bob + tailWag);
  ctx.stroke();
  ctx.fillStyle = '#C8102E';
  ctx.strokeStyle = '#1B1B1F';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(-52, -64 + bob + tailWag, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 2. 四条腿（带金色小靴）
  const legs = [
    { x: -24, swing: -legSwing },
    { x: -10, swing: legSwing * 0.85 },
    { x: 10, swing: -legSwing * 0.85 },
    { x: 24, swing: legSwing },
  ];
  for (const leg of legs) {
    ctx.save();
    ctx.translate(leg.x, -20 + bob * 0.5);
    ctx.rotate((leg.swing * Math.PI) / 180 * 2.2);
    ctx.fillStyle = '#C8102E';
    ctx.strokeStyle = '#1B1B1F';
    ctx.lineWidth = 2.5;
    roundRect(ctx, -6, 0, 12, 18, 5);
    ctx.fill();
    ctx.stroke();
    // 金靴
    ctx.fillStyle = '#F5C542';
    roundRect(ctx, -7, 13, 16, 8, 4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 3. 狮被（身体：红底 + 翠绿金边云纹）
  ctx.fillStyle = '#C8102E';
  ctx.strokeStyle = '#1B1B1F';
  ctx.lineWidth = 3;
  roundRect(ctx, -40, -64 + bob, 66, 44, 18);
  ctx.fill();
  ctx.stroke();

  // 狮被翠绿彩带与金点
  ctx.fillStyle = '#2E8B57';
  roundRect(ctx, -35, -34 + bob, 56, 11, 5);
  ctx.fill();
  ctx.fillStyle = '#F5C542';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(-26 + i * 15, -48 + bob, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. 狮头（偏右上方，喜庆大头）
  const headBob = bob * 1.25;
  ctx.save();
  ctx.translate(16, -68 + headBob);

  // 白色绒毛围脖
  ctx.fillStyle = '#FFF6E5';
  ctx.strokeStyle = '#1B1B1F';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(-18 + i * 10, 18, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // 狮头主轮廓
  ctx.fillStyle = '#C8102E';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(4, -2, 30, 27, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 额头金色「王」纹 / 独角
  ctx.fillStyle = '#F5C542';
  ctx.beginPath();
  ctx.moveTo(6, -34);
  ctx.lineTo(16, -20);
  ctx.lineTo(-2, -20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 跳动大红绒球
  const pomY = -36 + Math.sin(time * 18) * 3;
  ctx.fillStyle = '#FF9F1C';
  ctx.beginPath();
  ctx.arc(7, pomY, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 耳朵
  ctx.fillStyle = '#F5C542';
  ctx.beginPath();
  ctx.ellipse(-18, -16, 9, 12, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 大眼睛（喜庆弯眉）
  ctx.fillStyle = '#FFF6E5';
  ctx.beginPath();
  ctx.arc(15, -7, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1B1B1F';
  ctx.beginPath();
  ctx.arc(18, -7, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(19.5, -9, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // 金色粗眉
  ctx.strokeStyle = '#F5C542';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(14, -12, 11, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();

  // 嘴巴（张嘴喜庆笑）
  const mouthOpen = !player.onGround || player.dashTimer > 0 ? 9 : 5 + Math.sin(phase) * 2;
  ctx.fillStyle = '#590814';
  ctx.strokeStyle = '#1B1B1F';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(22, 10, 12, mouthOpen, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 鼻头
  ctx.fillStyle = '#F5C542';
  ctx.beginPath();
  ctx.ellipse(26, 1, 7, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function _drawLionSliding(ctx, time) {
  // 压低滑铲姿态（总高约 40px，清晰钻过横杆）
  ctx.strokeStyle = '#1B1B1F';
  ctx.lineWidth = 3;

  // 身后红金速度线
  ctx.strokeStyle = 'rgba(245, 197, 66, 0.85)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const sy = -10 - i * 11;
    const sx = -48 - ((time * 320 + i * 22) % 30);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx - 26, sy);
    ctx.stroke();
  }

  // 扁平狮被
  ctx.fillStyle = '#C8102E';
  ctx.strokeStyle = '#1B1B1F';
  ctx.lineWidth = 3;
  roundRect(ctx, -46, -34, 72, 28, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#2E8B57';
  roundRect(ctx, -42, -16, 62, 8, 4);
  ctx.fill();

  // 压低的狮头
  ctx.fillStyle = '#C8102E';
  ctx.beginPath();
  ctx.ellipse(24, -22, 24, 17, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 眼睛与绒球
  ctx.fillStyle = '#FFF6E5';
  ctx.beginPath();
  ctx.arc(32, -25, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1B1B1F';
  ctx.beginPath();
  ctx.arc(34, -25, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#F5C542';
  ctx.beginPath();
  ctx.arc(18, -38, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

// ── 年兽 ─────────────────────────────────────────────────────
export function drawBeast(ctx, beast, time) {
  ctx.save();
  ctx.translate(beast.x, beast.y);
  if (beast.tumbleAngle) {
    ctx.translate(0, -56);
    ctx.rotate(beast.tumbleAngle);
    ctx.translate(0, 56);
  }

  const bob = Math.abs(Math.sin(beast.runPhase)) * -8;
  const legSwing = Math.sin(beast.runPhase) * 18;

  ctx.strokeStyle = '#1B1B1F';
  ctx.lineWidth = 3;

  // 地面影
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 56, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // 四足
  for (const lx of [-34, -14, 14, 34]) {
    const dir = lx < 0 ? -1 : 1;
    ctx.save();
    ctx.translate(lx, -24 + bob * 0.5);
    ctx.rotate(((legSwing * dir) * Math.PI) / 180 * 2);
    ctx.fillStyle = '#20263A';
    roundRect(ctx, -8, 0, 16, 24, 6);
    ctx.fill();
    ctx.stroke();
    // 利爪
    ctx.fillStyle = '#F5C542';
    ctx.fillRect(-6, 20, 15, 6);
    ctx.restore();
  }

  // 庞大黑蓝身躯
  ctx.fillStyle = '#20263A';
  ctx.beginPath();
  ctx.ellipse(-6, -58 + bob, 56, 38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 红色鬃毛脊背
  ctx.fillStyle = '#C8102E';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(-40 + i * 20, -88 + bob, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // 狰狞兽头
  ctx.save();
  ctx.translate(34, -74 + bob);

  // 弯红角
  ctx.fillStyle = '#E63946';
  ctx.beginPath();
  ctx.moveTo(-6, -24);
  ctx.quadraticCurveTo(-20, -54, 10, -52);
  ctx.quadraticCurveTo(0, -36, 8, -24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 头颅
  ctx.fillStyle = '#262E47';
  ctx.beginPath();
  ctx.ellipse(6, 0, 34, 28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 血盆大口 + 獠牙
  const jawOpen = beast.state === 'lunge' ? 18 : 10 + Math.sin(time * 12) * 4;
  ctx.fillStyle = '#6B0F1A';
  ctx.beginPath();
  ctx.ellipse(24, 12, 18, jawOpen, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 獠牙
  ctx.fillStyle = '#FFF6E5';
  ctx.beginPath();
  ctx.moveTo(16, 4);
  ctx.lineTo(20, 14);
  ctx.lineTo(24, 4);
  ctx.moveTo(28, 4);
  ctx.lineTo(32, 14);
  ctx.lineTo(36, 4);
  ctx.fill();

  // 凶狠金瞳
  ctx.fillStyle = '#F5C542';
  ctx.beginPath();
  ctx.ellipse(16, -8, 9, 6, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#C8102E';
  ctx.beginPath();
  ctx.arc(19, -8, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  ctx.restore();
}

// ── 障碍物绘制 ───────────────────────────────────────────────
export function drawObstacle(ctx, obs, time) {
  if (!obs.alive) return;
  if (obs.type === 'pit' || obs.type === 'longPit') return; // 坑由 scene.js 抠空地面呈现

  ctx.save();
  ctx.strokeStyle = '#1B1B1F';
  ctx.lineWidth = 3;

  switch (obs.type) {
    case 'firecracker': {
      // 鞭炮堆（3 根大红炮仗 + 冒火星引线）
      const cx = obs.x + obs.w * 0.5;
      const by = obs.y + obs.h;
      const sticks = [
        { dx: -18, dy: 0, rot: -0.15, h: 58 },
        { dx: 18, dy: 0, rot: 0.15, h: 58 },
        { dx: 0, dy: -6, rot: 0, h: 68 },
      ];
      for (const s of sticks) {
        ctx.save();
        ctx.translate(cx + s.dx, by + s.dy);
        ctx.rotate(s.rot);
        ctx.fillStyle = '#E63946';
        roundRect(ctx, -12, -s.h, 24, s.h, 6);
        ctx.fill();
        ctx.stroke();
        // 金带
        ctx.fillStyle = '#F5C542';
        ctx.fillRect(-12, -s.h + 10, 24, 7);
        ctx.fillRect(-12, -16, 24, 7);
        ctx.restore();
      }
      // 闪亮火星
      const sparkR = 5 + Math.sin(time * 28) * 2.5;
      ctx.fillStyle = '#FFD166';
      ctx.beginPath();
      ctx.arc(cx, obs.y - 6, sparkR, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'crate': {
      // 年货大红木箱
      ctx.fillStyle = '#A4161A';
      roundRect(ctx, obs.x, obs.y, obs.w, obs.h, 8);
      ctx.fill();
      ctx.stroke();

      // 金色边框与斜木条
      ctx.strokeStyle = '#F5C542';
      ctx.lineWidth = 4;
      ctx.strokeRect(obs.x + 7, obs.y + 7, obs.w - 14, obs.h - 14);

      // 菱形红纸贴“年货”
      const cx = obs.x + obs.w * 0.5;
      const cy = obs.y + obs.h * 0.5;
      ctx.fillStyle = '#FFF6E5';
      ctx.strokeStyle = '#1B1B1F';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 22);
      ctx.lineTo(cx + 28, cy);
      ctx.lineTo(cx, cy + 22);
      ctx.lineTo(cx - 28, cy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#C8102E';
      ctx.font = '900 18px "Noto Sans SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('年货', cx, cy + 1);
      break;
    }

    case 'lanternBar': {
      // 挂灯笼串（横杆）：上方拉绳 + 红金横杆 + 两盏醒目灯笼（底部留滑铲通道）
      const x0 = obs.x;
      const x1 = obs.x + obs.w;
      const y0 = obs.y;

      // 顶部垂绳
      ctx.strokeStyle = '#F5C542';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x0 + 18, 0);
      ctx.lineTo(x0 + 18, y0);
      ctx.moveTo(x1 - 18, 0);
      ctx.lineTo(x1 - 18, y0);
      ctx.stroke();

      // 横杆主体
      ctx.fillStyle = '#C8102E';
      ctx.strokeStyle = '#1B1B1F';
      ctx.lineWidth = 3;
      roundRect(ctx, x0, y0, obs.w, obs.h, 10);
      ctx.fill();
      ctx.stroke();

      // 金纹装饰
      ctx.fillStyle = '#F5C542';
      ctx.fillRect(x0 + 8, y0 + 10, obs.w - 16, 12);

      // 挂在横杆上的两盏小灯笼
      for (const lx of [x0 + 28, x1 - 28]) {
        ctx.fillStyle = '#E63946';
        ctx.beginPath();
        ctx.ellipse(lx, y0 + obs.h * 0.5, 18, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // 下方微弱下滑提示箭头（清晰易懂）
      ctx.fillStyle = 'rgba(245, 197, 66, 0.55)';
      const mid = (x0 + x1) * 0.5;
      const ay = y0 + obs.h + 16 + Math.sin(time * 8) * 3;
      ctx.beginPath();
      ctx.moveTo(mid - 8, ay - 5);
      ctx.lineTo(mid + 8, ay - 5);
      ctx.lineTo(mid, ay + 5);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'rollingDrum': {
      // 滚爆竹筒（旋转红金大圆筒）
      const cx = obs.x + obs.w * 0.5;
      const cy = obs.y + obs.h * 0.5;
      const r = obs.w * 0.5;
      ctx.translate(cx, cy);
      ctx.rotate(obs.rot);

      ctx.fillStyle = '#C8102E';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#F5C542';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, r - 8, 0, Math.PI * 2);
      ctx.stroke();

      // 旋转辐条
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * -18, Math.sin(a) * -18);
        ctx.lineTo(Math.cos(a) * 18, Math.sin(a) * 18);
        ctx.stroke();
      }
      ctx.fillStyle = '#F5C542';
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'platform': {
      // 梅花桩台阶（单向平台）
      // 支撑木桩
      const pillarW = 18;
      ctx.fillStyle = '#6D3B2F';
      ctx.fillRect(obs.x + 22, obs.y + obs.h, pillarW, CFG.GROUND_Y - (obs.y + obs.h) + 20);
      ctx.strokeRect(obs.x + 22, obs.y + obs.h, pillarW, CFG.GROUND_Y - (obs.y + obs.h) + 20);
      ctx.fillRect(obs.x + obs.w - 40, obs.y + obs.h, pillarW, CFG.GROUND_Y - (obs.y + obs.h) + 20);
      ctx.strokeRect(obs.x + obs.w - 40, obs.y + obs.h, pillarW, CFG.GROUND_Y - (obs.y + obs.h) + 20);

      // 平台顶面（亮金红边，表示可踩）
      ctx.fillStyle = obs.isSafeBridge ? '#F5C542' : '#B23A2E';
      roundRect(ctx, obs.x, obs.y, obs.w, obs.h, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#F5C542';
      ctx.fillRect(obs.x + 6, obs.y + 3, obs.w - 12, 6);
      break;
    }

    case 'swingLantern': {
      // 摆动大灯笼
      const cx = obs.x + obs.w * 0.5;
      const cy = obs.y + obs.h * 0.5;
      const pivotX = obs.baseX + obs.w * 0.5;

      // 悬挂绳
      ctx.strokeStyle = '#F5C542';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(pivotX, 0);
      ctx.lineTo(cx, obs.y);
      ctx.stroke();

      // 光晕
      ctx.fillStyle = 'rgba(245, 197, 66, 0.25)';
      ctx.beginPath();
      ctx.arc(cx, cy, obs.w * 0.72, 0, Math.PI * 2);
      ctx.fill();

      // 大灯笼本体
      ctx.fillStyle = '#C8102E';
      ctx.strokeStyle = '#1B1B1F';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(cx, cy, obs.w * 0.5, obs.h * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 金色灯骨
      ctx.strokeStyle = '#F5C542';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, obs.w * 0.24, obs.h * 0.46, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#F5C542';
      ctx.fillRect(cx - 14, obs.y - 2, 28, 7);
      ctx.fillRect(cx - 12, obs.y + obs.h - 6, 24, 7);
      break;
    }
  }

  ctx.restore();
}

// ── 拾取物绘制 ───────────────────────────────────────────────
export function drawPickup(ctx, p, time) {
  if (p.taken) return;
  const bob = Math.sin(time * 5 + p.phase) * 5;

  ctx.save();
  ctx.translate(p.x, p.y + bob);

  if (p.type === 'fu') {
    // 金红菱形福字牌
    const scaleX = 0.85 + 0.15 * Math.cos(time * 4 + p.phase);
    ctx.scale(scaleX, 1);

    ctx.fillStyle = 'rgba(245, 197, 66, 0.28)';
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#C8102E';
    ctx.strokeStyle = '#F5C542';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -21);
    ctx.lineTo(21, 0);
    ctx.lineTo(0, 21);
    ctx.lineTo(-21, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F5C542';
    ctx.font = '900 18px "Noto Sans SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('福', 0, 1);
  } else if (p.type === 'hongbao') {
    // 金边红包
    ctx.fillStyle = 'rgba(255, 159, 28, 0.3)';
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#D61C2F';
    ctx.strokeStyle = '#F5C542';
    ctx.lineWidth = 3;
    roundRect(ctx, -18, -24, 36, 48, 6);
    ctx.fill();
    ctx.stroke();

    // 封口弧线与金圆扣
    ctx.beginPath();
    ctx.moveTo(-18, -8);
    ctx.quadraticCurveTo(0, 4, 18, -8);
    ctx.stroke();

    ctx.fillStyle = '#F5C542';
    ctx.beginPath();
    ctx.arc(0, -2, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#C8102E';
    ctx.font = '900 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('¥', 0, -1);
  } else if (p.type === 'baozhu') {
    // 爆竹捆（强光晕呼吸动画，极高辨识度）
    const pulse = 1 + Math.sin(time * 9) * 0.14;
    const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, 46 * pulse);
    glow.addColorStop(0, 'rgba(255, 224, 102, 0.85)');
    glow.addColorStop(0.55, 'rgba(230, 57, 70, 0.45)');
    glow.addColorStop(1, 'rgba(230, 57, 70, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 46 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(pulse * 0.95, pulse * 0.95);
    ctx.strokeStyle = '#1B1B1F';
    ctx.lineWidth = 2.5;
    for (const dx of [-11, 0, 11]) {
      ctx.fillStyle = '#E63946';
      roundRect(ctx, dx - 6, -24, 12, 48, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F5C542';
      ctx.fillRect(dx - 6, -15, 12, 6);
      ctx.fillRect(dx - 6, 9, 12, 6);
    }
    // 顶部火星
    ctx.fillStyle = '#FFF6E5';
    ctx.beginPath();
    ctx.arc(0, -30, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
