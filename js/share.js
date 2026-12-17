// 战报 PNG 离屏绘制（1080×1440 竖版贺岁海报）+ 分享文案复制（三级降级）

export function shareText(result) {
  return `我在《舞狮逃年》跑了 ${result.distance} 米，拿到了「${result.title}」称号，年兽只看到我的狮尾！你能跑多远？`;
}

export async function copyText(text) {
  // 1. Clipboard API
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // 降级
  }

  // 2. execCommand('copy')
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    if (ok) return true;
  } catch {
    // 降级
  }

  // 3. prompt 兜底
  try {
    window.prompt('复制以下战报文案：', text);
    return true;
  } catch {
    return false;
  }
}

export function renderReportPNG(result) {
  return new Promise((resolve, reject) => {
    const W = 1080;
    const H = 1440;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      reject(new Error('Canvas 2D unavailable'));
      return;
    }

    // 1. 红金国潮海报底色
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#9E0B22');
    bg.addColorStop(0.5, '#C8102E');
    bg.addColorStop(1, '#7A091B');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // 放射暗纹光芒
    ctx.save();
    ctx.translate(W / 2, 540);
    ctx.fillStyle = 'rgba(245, 197, 66, 0.08)';
    for (let i = 0; i < 16; i++) {
      ctx.rotate((Math.PI * 2) / 16);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-42, -900);
      ctx.lineTo(42, -900);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 装饰烟花
    const drawBurst = (cx, cy, r, col) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = col;
      ctx.lineWidth = 4;
      for (let i = 0; i < 12; i++) {
        const a = (Math.PI * 2 * i) / 12;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3);
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.stroke();
      }
      ctx.restore();
    };
    drawBurst(180, 220, 70, 'rgba(245,197,66,0.45)');
    drawBurst(900, 260, 82, 'rgba(255,159,28,0.45)');
    drawBurst(200, 1180, 62, 'rgba(255,246,229,0.35)');
    drawBurst(880, 1140, 74, 'rgba(245,197,66,0.4)');

    // 双层金框
    ctx.strokeStyle = '#F5C542';
    ctx.lineWidth = 10;
    ctx.strokeRect(42, 42, W - 84, H - 84);
    ctx.lineWidth = 3;
    ctx.strokeRect(62, 62, W - 124, H - 124);

    // 顶部标题
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFE082';
    ctx.font = '700 36px "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('春节贺岁跑酷 · 战报', W / 2, 165);

    ctx.font = '900 112px "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#590814';
    ctx.strokeText('舞 狮 逃 年', W / 2, 295);
    const titleGrad = ctx.createLinearGradient(0, 200, 0, 310);
    titleGrad.addColorStop(0, '#FFF6E5');
    titleGrad.addColorStop(0.5, '#F5C542');
    titleGrad.addColorStop(1, '#FF9F1C');
    ctx.fillStyle = titleGrad;
    ctx.fillText('舞 狮 逃 年', W / 2, 295);

    // 中央米白卷轴卡片
    ctx.fillStyle = '#FFF6E5';
    ctx.strokeStyle = '#F5C542';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(110, 380, W - 220, 690, 36);
    ctx.fill();
    ctx.stroke();

    // 新纪录徽章
    if (result.isNewBest) {
      ctx.fillStyle = '#E63946';
      ctx.beginPath();
      ctx.roundRect(W / 2 - 130, 418, 260, 54, 27);
      ctx.fill();
      ctx.fillStyle = '#FFE082';
      ctx.font = '900 30px "Noto Sans SC", "Microsoft YaHei", sans-serif';
      ctx.fillText('★ 新 纪 录 ★', W / 2, 456);
    }

    // 大号米数
    ctx.fillStyle = '#C8102E';
    ctx.font = '900 148px "Noto Sans SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`${result.distance}`, W / 2, 625);
    ctx.fillStyle = '#7A091B';
    ctx.font = '700 44px "Noto Sans SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('奔 跑 米 数（米）', W / 2, 690);

    // 称号条
    ctx.fillStyle = '#C8102E';
    ctx.beginPath();
    ctx.roundRect(220, 742, W - 440, 84, 42);
    ctx.fill();
    ctx.fillStyle = '#F5C542';
    ctx.font = '900 44px "Noto Sans SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`称号：${result.title}`, W / 2, 799);

    // 三项统计
    ctx.fillStyle = '#1B1B1F';
    ctx.font = '700 36px "Noto Sans SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`福气分：${result.score}`, W / 2, 905);
    ctx.font = '600 32px "Noto Sans SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#4A3A35';
    ctx.fillText(
      `福字 ${result.counts.fu}  ·  红包 ${result.counts.hongbao}  ·  冲刺撞碎 ${result.counts.smash}`,
      W / 2,
      970
    );
    ctx.fillStyle = '#8C5E4A';
    ctx.font = '600 28px "Noto Sans SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`历史最佳：${result.best} 米  ｜  最高福气分：${result.bestScore}`, W / 2, 1028);

    // 底部贺岁口号
    ctx.fillStyle = '#FFE082';
    ctx.font = '900 46px "Noto Sans SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('“年兽只看到我的狮尾！”', W / 2, 1210);
    ctx.fillStyle = 'rgba(255, 246, 229, 0.85)';
    ctx.font = '600 30px "Noto Sans SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('大年初一踩桩狂奔 · 扫码或打开链接来挑战', W / 2, 1280);

    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('toBlob failed'));
    }, 'image/png');
  });
}

export async function downloadBlob(blob, filename, previewHost) {
  const url = URL.createObjectURL(blob);
  const isTouch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;

  // 桌面直接触发下载；移动端同时提供长按预览弹窗确保可保存
  try {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } catch {
    // 忽略，下面降级
  }

  if (isTouch && previewHost) {
    previewHost(url);
    return true;
  }

  setTimeout(() => URL.revokeObjectURL(url), 15000);
  return true;
}
