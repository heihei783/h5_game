// 开发期 Chunk 静态规则与可达性校验脚本
// 用法：node tools/validate-chunks.js

import { CHUNKS, OBS_SPEC } from '../js/level.js';
import { CFG } from '../js/config.js';

const errors = [];
const bandCounts = [0, 0, 0, 0];
const ids = new Set();

const BAND_SPEEDS = [360, 468, 576, 720];

for (const chunk of CHUNKS) {
  if (ids.has(chunk.id)) {
    errors.push(`[${chunk.id}] 重复的 chunk id`);
  }
  ids.add(chunk.id);

  if (chunk.band < 0 || chunk.band > 3) {
    errors.push(`[${chunk.id}] 非法 band: ${chunk.band}`);
  } else {
    bandCounts[chunk.band]++;
  }

  if (chunk.length < 800 || chunk.length > 1600) {
    errors.push(`[${chunk.id}] length=${chunk.length} 超出 [800, 1600] 规范范围`);
  }

  // 检查首尾 120px 安全平地 & 障碍合法性
  const obsList = chunk.obstacles || [];
  for (const obs of obsList) {
    const spec = OBS_SPEC[obs.type];
    if (!spec) {
      errors.push(`[${chunk.id}] 未知障碍类型: ${obs.type}`);
      continue;
    }
    const w = obs.w ?? spec.w;
    if (obs.dx < 120) {
      errors.push(`[${chunk.id}] 障碍 ${obs.type} dx=${obs.dx} 侵入起始 120px 安全区`);
    }
    if (obs.dx + w > chunk.length - 120) {
      errors.push(`[${chunk.id}] 障碍 ${obs.type} 右端 ${obs.dx + w} 侵入末尾 120px 安全区 (length=${chunk.length})`);
    }
  }

  // 检查横杆与平台是否非法叠加
  const platforms = obsList.filter((o) => o.type === 'platform');
  const bars = obsList.filter((o) => o.type === 'lanternBar');
  for (const bar of bars) {
    const bw = bar.w ?? OBS_SPEC.lanternBar.w;
    for (const plat of platforms) {
      const pw = plat.w ?? OBS_SPEC.platform.w;
      if (bar.dx < plat.dx + pw && bar.dx + bw > plat.dx) {
        errors.push(`[${chunk.id}] 横杆与平台水平重叠`);
      }
    }
  }

  // 检查滑铲横杆是否能被滑铲无伤通过
  for (const bar of bars) {
    const bottomClearance = bar.dy ?? OBS_SPEC.lanternBar.bottomOffset;
    if (bottomClearance <= CFG.HITBOX_SLIDE.h) {
      errors.push(`[${chunk.id}] 横杆净空 ${bottomClearance}px <= 滑铲高度 ${CFG.HITBOX_SLIDE.h}px`);
    }
  }

  // 简易速度可达性检查：单段坑宽 <= 对应难度最大二段跳水平距离
  const speed = BAND_SPEEDS[chunk.band] ?? 360;
  const maxAirTimeSingle = (2 * CFG.JUMP_MAX_V) / CFG.GRAVITY; // ~0.88s
  const maxAirTimeDouble = maxAirTimeSingle + (2 * CFG.DOUBLE_JUMP_V) / CFG.GRAVITY; // ~1.61s
  for (const obs of obsList) {
    if (obs.type === 'pit' || obs.type === 'longPit') {
      const w = obs.w ?? OBS_SPEC[obs.type].w;
      const limit = speed * (obs.type === 'pit' ? maxAirTimeSingle * 0.9 : maxAirTimeDouble * 0.75);
      if (w > limit) {
        errors.push(`[${chunk.id}] 坑宽 ${w}px 超出 band ${chunk.band} (v=${speed}) 可达上限 ${Math.round(limit)}px`);
      }
    }
  }
}

if (CHUNKS.length < 32) {
  errors.push(`模板总数 ${CHUNKS.length} < 32`);
}
bandCounts.forEach((cnt, b) => {
  if (cnt < 8) errors.push(`Band D${b} 模板数 ${cnt} < 8`);
});

console.log(`=== Chunk 模板校验报告 ===`);
console.log(`总模板数: ${CHUNKS.length} (D0=${bandCounts[0]}, D1=${bandCounts[1]}, D2=${bandCounts[2]}, D3=${bandCounts[3]})`);

if (errors.length > 0) {
  console.error(`发现 ${errors.length} 个问题:`);
  for (const err of errors) console.error('  ✗', err);
  process.exit(1);
} else {
  console.log('✓ 全部 32 个模板静态规则与可达性校验通过（0 失败）！');
}
