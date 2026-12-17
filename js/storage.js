// localStorage 安全读写 + 内存降级封装

export const KEYS = {
  best: 'wushinaian.best',
  settings: 'wushinaian.settings',
  meta: 'wushinaian.meta',
};

const memStore = new Map();

function cloneFallback(fallback) {
  if (fallback && typeof fallback === 'object') {
    return JSON.parse(JSON.stringify(fallback));
  }
  return fallback;
}

export function loadJSON(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw != null) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return { ...cloneFallback(fallback), ...parsed };
      }
    }
  } catch {
    // 隐私模式或存储异常时回退内存
    if (memStore.has(key)) {
      return cloneFallback(memStore.get(key));
    }
  }
  return cloneFallback(fallback);
}

export function saveJSON(key, value) {
  memStore.set(key, cloneFallback(value));
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadBest() {
  const data = loadJSON(KEYS.best, { version: 1, distance: 0, score: 0, at: 0 });
  return {
    version: 1,
    distance: Number.isFinite(data.distance) && data.distance >= 0 ? Math.floor(data.distance) : 0,
    score: Number.isFinite(data.score) && data.score >= 0 ? Math.floor(data.score) : 0,
    at: Number.isFinite(data.at) ? data.at : 0,
  };
}

export function saveBest(distance, score) {
  const cur = loadBest();
  const isNewBest = distance > cur.distance;
  const next = {
    version: 1,
    distance: Math.max(cur.distance, Math.floor(distance)),
    score: Math.max(cur.score, Math.floor(score)),
    at: Date.now(),
  };
  saveJSON(KEYS.best, next);
  return { best: next, isNewBest };
}

export function loadSettings() {
  const data = loadJSON(KEYS.settings, { version: 1, muted: false });
  return { version: 1, muted: Boolean(data.muted) };
}

export function saveSettings(muted) {
  saveJSON(KEYS.settings, { version: 1, muted: Boolean(muted) });
}

export function loadMeta() {
  const data = loadJSON(KEYS.meta, { version: 1, tutorialDone: false });
  return { version: 1, tutorialDone: Boolean(data.tutorialDone) };
}

export function saveMeta(tutorialDone) {
  saveJSON(KEYS.meta, { version: 1, tutorialDone: Boolean(tutorialDone) });
}
