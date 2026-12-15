/**
 * Resilient localStorage persistence for Adventure progress, unlocked plants,
 * Endless Survival best wave, and audio settings.
 */

const KEYS = {
  PROGRESS: 'pvz_family_progress_v1',
  PREFS: 'pvz_family_prefs_v1',
};

function getStore() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // ignore private mode restrictions
  }
  return null;
}

export function loadProgress() {
  const store = getStore();
  const fallback = {
    highestLevel: 1,
    completedAdventure: false,
    bestEndlessWave: 0,
  };
  if (!store) return fallback;
  try {
    const raw = store.getItem(KEYS.PROGRESS);
    if (!raw) return fallback;
    const p = JSON.parse(raw);
    return {
      highestLevel: Math.max(1, Math.min(10, Math.floor(Number(p.highestLevel) || 1))),
      completedAdventure: Boolean(p.completedAdventure),
      bestEndlessWave: Math.max(0, Math.floor(Number(p.bestEndlessWave) || 0)),
    };
  } catch {
    return fallback;
  }
}

export function saveProgress(update) {
  const store = getStore();
  const cur = loadProgress();
  const next = {
    highestLevel: Math.max(cur.highestLevel, Math.min(10, Number(update.highestLevel) || 1)),
    completedAdventure: cur.completedAdventure || Boolean(update.completedAdventure),
    bestEndlessWave: Math.max(cur.bestEndlessWave, Number(update.bestEndlessWave) || 0),
  };
  if (store) {
    try {
      store.setItem(KEYS.PROGRESS, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

export function clearProgress() {
  const store = getStore();
  if (!store) return;
  try {
    store.removeItem(KEYS.PROGRESS);
  } catch {
    // ignore
  }
}

export function loadPrefs() {
  const store = getStore();
  const fallback = { muted: false, installTipDismissed: false };
  if (!store) return fallback;
  try {
    const raw = store.getItem(KEYS.PREFS);
    if (!raw) return fallback;
    const p = JSON.parse(raw);
    return {
      muted: Boolean(p.muted),
      installTipDismissed: Boolean(p.installTipDismissed),
    };
  } catch {
    return fallback;
  }
}

export function savePrefs(partial) {
  const store = getStore();
  const next = { ...loadPrefs(), ...partial };
  if (store) {
    try {
      store.setItem(KEYS.PREFS, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}
