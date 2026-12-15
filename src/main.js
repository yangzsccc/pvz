/**
 * Main controller for Plants vs Zombies (Family Garden Edition).
 * Connects PvzEngine, PvzRenderer, SoundManager, landscape touch controls,
 * Seed Bank, Seed Picker, Boyfriend Dave dialog, Polaroid rewards, and offline SW.
 */

import { PLANT_SPECS, worldToGrid } from './constants.js';
import { ADVENTURE_LEVELS } from './levels.js';
import { PvzEngine } from './engine.js';
import { PvzRenderer } from './renderer.js';
import { SoundManager } from './audio.js';
import {
  clearProgress,
  loadPrefs,
  loadProgress,
  savePrefs,
  saveProgress,
} from './storage.js';

const $ = (id) => document.getElementById(id);

const els = {
  canvas: $('game-canvas'),
  lawnStage: $('lawn-stage'),
  rotateGuard: $('rotate-guard'),
  btnBypassRotate: $('btn-bypass-rotate'),

  hudSun: $('hud-sun'),
  seedBar: $('seed-bar'),
  btnShovel: $('btn-shovel'),
  btnSpeed: $('btn-speed'),
  hudSpeed: $('hud-speed'),
  hudStage: $('hud-stage'),
  hudWaveFill: $('hud-wave-fill'),
  btnSound: $('btn-sound'),
  iconSoundSvg: $('icon-sound-svg'),
  btnPause: $('btn-pause'),

  screenTitle: $('screen-title'),
  levelStrip: $('level-strip'),
  btnStartAdventure: $('btn-start-adventure'),
  btnStartEndless: $('btn-start-endless'),
  titleEndlessBest: $('title-endless-best'),
  recEndless: $('rec-endless'),
  iosInstallTip: $('ios-install-tip'),
  btnDismissTip: $('btn-dismiss-tip'),

  screenSeedSelect: $('screen-seed-select'),
  seedCount: $('seed-count'),
  seedPreviewDesc: $('seed-preview-desc'),
  btnConfirmSeeds: $('btn-confirm-seeds'),
  seedPickerGrid: $('seed-picker-grid'),

  screenDave: $('screen-dave'),
  daveStageBadge: $('dave-stage-badge'),
  daveText: $('dave-text'),
  btnDaveGo: $('btn-dave-go'),

  screenVictory: $('screen-victory'),
  vicArt: $('vic-art'),
  vicCaption: $('vic-caption'),
  vicTitle: $('vic-title'),
  vicUnlockBox: $('vic-unlock-box'),
  vicUnlockSvg: $('vic-unlock-svg'),
  vicUnlockName: $('vic-unlock-name'),
  vicUnlockTip: $('vic-unlock-tip'),
  btnNextLevel: $('btn-next-level'),
  btnVicHome: $('btn-vic-home'),

  screenGameOver: $('screen-gameover'),
  goCaption: $('go-caption'),
  goTitle: $('go-title'),
  goSummary: $('go-summary'),
  btnRetry: $('btn-retry'),
  btnGoHome: $('btn-go-home'),

  screenPause: $('screen-pause'),
  pauseInfo: $('pause-info'),
  btnResume: $('btn-resume'),
  btnRestart: $('btn-restart'),
  btnPauseHome: $('btn-pause-home'),
  btnResetProgress: $('btn-reset-progress'),
};

const VICTORY_POLAROIDS = [
  {
    src: './assets/art/pvz_pets_charge.jpg',
    caption: '卷毛狗和布偶猫随时准备冲锋，谁也别想进咱家门！',
  },
  {
    src: './assets/art/pvz_family_cover.jpg',
    caption: '轻松守住花园！全家给你鼓掌比心 ♥',
  },
  {
    src: './assets/art/pets_meme.jpg',
    caption: '狗子激动得又压到猫头上了，猫：赢了就行别压我…',
  },
  {
    src: './assets/art/boyfriend_dave.jpg',
    caption: '男朋友戴夫宣布：你是花园里最厉害的指挥官 ♥',
  },
];

const prefs = loadPrefs();
let progress = loadProgress();
let chosenAdventureLevel = progress.highestLevel;
let seedCardRefs = {};
let resetArmed = false;

const sound = new SoundManager(prefs.muted);
const renderer = new PvzRenderer(els.canvas);

const engine = new PvzEngine({
  onEvent(evt) {
    sound.playEvent(evt);
    handleEngineEvent(evt);
  },
});

engine.loadTitlePreview();

function handleEngineEvent(evt) {
  switch (evt.type) {
    case 'enter_seed_select':
      renderSeedPicker();
      syncAllUI();
      break;
    case 'enter_dave_intro':
      els.daveStageBadge.textContent = `第 ${engine.level} 关 · ${engine.levelName}`;
      els.daveText.textContent = engine.daveIntroText;
      syncAllUI();
      break;
    case 'battle_start':
      buildSeedBar();
      syncAllUI();
      break;
    case 'level_win': {
      const nextHighest = Math.min(10, engine.level + 1);
      progress = saveProgress({
        highestLevel: nextHighest,
        completedAdventure: engine.level >= 10,
      });
      chosenAdventureLevel = progress.highestLevel;
      populateVictoryModal();
      syncAllUI();
      break;
    }
    case 'game_over':
      if (engine.gameKind === 'endless' && engine.endlessWavesCleared > 0) {
        progress = saveProgress({ bestEndlessWave: engine.endlessWavesCleared });
      }
      populateGameOverModal();
      syncAllUI();
      break;
    case 'paused':
    case 'resumed':
      syncAllUI();
      break;
    default:
      break;
  }
}

function updateSoundIcon() {
  const useEl = els.iconSoundSvg.querySelector('use');
  if (useEl) {
    useEl.setAttribute('href', sound.muted ? '#ico-sound-off' : '#ico-sound-on');
  }
}

function renderTitleScreen() {
  els.levelStrip.innerHTML = '';
  for (const lv of ADVENTURE_LEVELS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    const unlocked = lv.level <= progress.highestLevel;
    btn.className = `lv-chip${chosenAdventureLevel === lv.level ? ' is-active' : ''}`;
    btn.textContent = `1-${lv.level}`;
    btn.disabled = !unlocked;
    btn.addEventListener('click', () => {
      sound.unlock();
      chosenAdventureLevel = lv.level;
      renderTitleScreen();
    });
    els.levelStrip.appendChild(btn);
  }

  const def = ADVENTURE_LEVELS[chosenAdventureLevel - 1];
  els.btnStartAdventure.textContent = `第 ${def.level} 关 · ${def.name}`;

  if (progress.bestEndlessWave > 0) {
    els.titleEndlessBest.classList.remove('hidden');
    els.recEndless.textContent = String(progress.bestEndlessWave);
  } else {
    els.titleEndlessBest.classList.add('hidden');
  }

  const ua = navigator.userAgent || '';
  const isIOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isStandalone =
    window.navigator.standalone === true ||
    window.matchMedia('(display-mode: standalone)').matches;
  els.iosInstallTip.classList.toggle(
    'hidden',
    !(isIOS && !isStandalone && !loadPrefs().installTipDismissed)
  );
}

function renderSeedPicker() {
  els.seedCount.textContent = String(engine.selectedDeck.length);
  els.btnConfirmSeeds.disabled = engine.selectedDeck.length === 0;
  els.seedPickerGrid.innerHTML = '';

  for (const pid of engine.unlockedPlants) {
    const spec = PLANT_SPECS[pid];
    const picked = engine.selectedDeck.includes(pid);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `pick-card${picked ? ' is-picked' : ''}`;
    btn.setAttribute('role', 'listitem');
    btn.innerHTML = `
      <svg aria-hidden="true"><use href="#ico-${pid}"/></svg>
      <strong>${spec.shortName}</strong>
      <span>${spec.cost}</span>
    `;
    btn.addEventListener('click', () => {
      sound.unlock();
      els.seedPreviewDesc.textContent = `${spec.name}（${spec.cost} 阳光）：${spec.description}`;
      engine.toggleDeckPlant(pid);
      renderSeedPicker();
    });
    els.seedPickerGrid.appendChild(btn);
  }
}

function buildSeedBar() {
  els.seedBar.innerHTML = '';
  seedCardRefs = {};

  for (const pid of engine.selectedDeck) {
    const spec = PLANT_SPECS[pid];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'seed-card';
    btn.setAttribute('role', 'listitem');
    btn.setAttribute('aria-label', `${spec.name} ${spec.cost}阳光`);
    btn.innerHTML = `
      <svg aria-hidden="true"><use href="#ico-${pid}"/></svg>
      <span class="seed-cost">${spec.cost}</span>
      <div class="seed-cd-veil"></div>
    `;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      sound.unlock();
      engine.selectSeed(pid);
      syncHudFrame();
    });
    els.seedBar.appendChild(btn);
    seedCardRefs[pid] = {
      btn,
      veil: btn.querySelector('.seed-cd-veil'),
    };
  }
}

function populateVictoryModal() {
  const card = VICTORY_POLAROIDS[(engine.level - 1) % VICTORY_POLAROIDS.length];
  els.vicArt.src = card.src;
  els.vicCaption.textContent = card.caption;
  els.vicTitle.textContent =
    engine.level >= 10
      ? '恭喜通关全部 10 关冒险！♥'
      : `第 ${engine.level} 关 守住啦！`;

  if (engine.pendingUnlock) {
    const spec = PLANT_SPECS[engine.pendingUnlock];
    els.vicUnlockBox.classList.remove('hidden');
    const useEl = els.vicUnlockSvg.querySelector('use');
    if (useEl) useEl.setAttribute('href', `#ico-${spec.id}`);
    els.vicUnlockName.textContent = `解锁新植物：${spec.name}（${spec.cost} 阳光）`;
    els.vicUnlockTip.textContent = spec.daveTip;
  } else {
    els.vicUnlockBox.classList.add('hidden');
  }

  els.btnNextLevel.textContent =
    engine.level >= 10 ? '挑战无尽生存 →' : `进入第 ${engine.level + 1} 关 →`;
}

function populateGameOverModal() {
  if (engine.gameKind === 'endless') {
    els.goTitle.textContent = `无尽生存 · 守住 ${engine.endlessWavesCleared} 波！`;
    els.goSummary.textContent = `共击退 ${engine.zombiesDefeated} 只僵尸（历史最高 ${progress.bestEndlessWave} 波），太厉害啦！`;
  } else {
    els.goTitle.textContent = '僵尸溜进门啦！';
    els.goSummary.textContent = `第 ${engine.level} 关差一点就守住啦！前排多放坚果墙或寒冰射手，稳赢！`;
  }
}

function syncHudFrame() {
  els.hudSun.textContent = String(engine.sun);
  els.btnShovel.classList.toggle('is-active', engine.shovelActive);
  els.hudSpeed.textContent = `${engine.speedMultiplier}×`;
  els.btnSpeed.classList.toggle('is-fast', engine.speedMultiplier === 2);

  if (engine.gameKind === 'endless') {
    els.hudStage.textContent = `无尽第 ${Math.max(1, engine.waveIndex)} 波`;
    els.hudWaveFill.style.width = `${((engine.waveIndex % 5) / 5) * 100}%`;
  } else {
    els.hudStage.textContent = `1-${engine.level} · ${engine.waveIndex}/${engine.totalWaves}`;
    const pct = engine.totalWaves > 0 ? (engine.waveIndex / engine.totalWaves) * 100 : 0;
    els.hudWaveFill.style.width = `${Math.min(100, pct)}%`;
  }

  for (const pid of engine.selectedDeck) {
    const ref = seedCardRefs[pid];
    if (!ref) continue;
    const spec = PLANT_SPECS[pid];
    const cd = engine.cooldowns[pid] || 0;
    const pct = spec.cooldown > 0 ? Math.min(100, (cd / spec.cooldown) * 100) : 0;
    ref.veil.style.height = `${pct}%`;
    const disabled = cd > 0 || engine.sun < spec.cost;
    ref.btn.classList.toggle('is-disabled', disabled);
    ref.btn.classList.toggle('is-selected', engine.selectedPlant === pid);
  }
}

function syncAllUI() {
  const m = engine.mode;
  els.screenTitle.classList.toggle('hidden', m !== 'title');
  els.screenSeedSelect.classList.toggle('hidden', m !== 'seed_select');
  els.screenDave.classList.toggle('hidden', m !== 'dave_intro');
  els.screenVictory.classList.toggle('hidden', m !== 'victory');
  els.screenGameOver.classList.toggle('hidden', m !== 'game_over');
  els.screenPause.classList.toggle('hidden', m !== 'paused');

  if (m === 'title') {
    renderTitleScreen();
  } else if (m === 'paused') {
    resetArmed = false;
    els.btnResetProgress.textContent = '重置本机通关记录';
    els.btnResetProgress.classList.remove('confirming');
    els.pauseInfo.textContent =
      engine.gameKind === 'endless'
        ? `无尽花园生存 · 第 ${Math.max(1, engine.waveIndex)} 波`
        : `第 ${engine.level} 关 · ${engine.levelName}`;
  }

  updateSoundIcon();
  syncHudFrame();
}

// ==================== Canvas & Button Interactions ====================

els.canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  sound.unlock();
  if (engine.mode !== 'playing') return;

  const pt = renderer.screenToWorld(e.clientX, e.clientY);

  // 1. Always prioritize collecting glowing Sun orbs first!
  if (engine.collectSunAt(pt.x, pt.y)) {
    syncHudFrame();
    return;
  }

  // 2. Playful tap on resting puppy/cat guardian on the left porch
  if (!engine.selectedPlant && !engine.shovelActive && engine.pokeMowerPet(pt.x, pt.y)) {
    return;
  }

  // 3. Grid planting or shovel digging
  const cell = worldToGrid(pt.x, pt.y);
  if (!cell) return;

  if (engine.shovelActive) {
    engine.digAt(cell.row, cell.col);
    syncHudFrame();
  } else if (engine.selectedPlant) {
    engine.plantAt(cell.row, cell.col);
    syncHudFrame();
  }
});

els.canvas.addEventListener('pointermove', (e) => {
  if (engine.mode !== 'playing' || !engine.selectedPlant) {
    renderer.hoverCell = null;
    return;
  }
  const pt = renderer.screenToWorld(e.clientX, e.clientY);
  renderer.hoverCell = worldToGrid(pt.x, pt.y);
});

els.btnBypassRotate.addEventListener('click', () => {
  document.body.classList.add('allow-portrait');
  setTimeout(() => renderer.resize(), 60);
});

els.btnShovel.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  sound.unlock();
  engine.toggleShovel();
  syncHudFrame();
});

els.btnSpeed.addEventListener('click', () => {
  sound.unlock();
  engine.toggleSpeed();
  syncHudFrame();
});

els.btnSound.addEventListener('click', () => {
  sound.unlock();
  sound.setMuted(!sound.muted);
  savePrefs({ muted: sound.muted });
  updateSoundIcon();
});

els.btnPause.addEventListener('click', () => {
  sound.unlock();
  if (engine.mode === 'playing' || engine.mode === 'paused') {
    engine.togglePause();
  }
});

els.btnStartAdventure.addEventListener('click', () => {
  sound.unlock();
  engine.prepareAdventureLevel(chosenAdventureLevel);
});

els.btnStartEndless.addEventListener('click', () => {
  sound.unlock();
  engine.prepareEndlessMode();
});

els.btnDismissTip.addEventListener('click', () => {
  savePrefs({ installTipDismissed: true });
  els.iosInstallTip.classList.add('hidden');
});

els.btnConfirmSeeds.addEventListener('click', () => {
  sound.unlock();
  engine.confirmSeedDeck();
});

els.btnDaveGo.addEventListener('click', () => {
  sound.unlock();
  engine.startBattleFromDave();
});

els.btnNextLevel.addEventListener('click', () => {
  sound.unlock();
  if (engine.level >= 10) {
    engine.prepareEndlessMode();
  } else {
    engine.prepareAdventureLevel(engine.level + 1);
  }
});

els.btnVicHome.addEventListener('click', () => {
  sound.unlock();
  engine.loadTitlePreview();
  syncAllUI();
});

els.btnRetry.addEventListener('click', () => {
  sound.unlock();
  if (engine.gameKind === 'endless') {
    engine.prepareEndlessMode();
  } else {
    engine.prepareAdventureLevel(engine.level, true);
  }
});

els.btnGoHome.addEventListener('click', () => {
  sound.unlock();
  engine.loadTitlePreview();
  syncAllUI();
});

els.btnResume.addEventListener('click', () => {
  sound.unlock();
  engine.togglePause();
});

els.btnRestart.addEventListener('click', () => {
  sound.unlock();
  if (engine.gameKind === 'endless') {
    engine.prepareEndlessMode();
  } else {
    engine.prepareAdventureLevel(engine.level, true);
  }
});

els.btnPauseHome.addEventListener('click', () => {
  sound.unlock();
  engine.loadTitlePreview();
  syncAllUI();
});

els.btnResetProgress.addEventListener('click', () => {
  sound.unlock();
  if (!resetArmed) {
    resetArmed = true;
    els.btnResetProgress.textContent = '再次点击确认清空全部进度';
    els.btnResetProgress.classList.add('confirming');
    return;
  }
  resetArmed = false;
  clearProgress();
  progress = loadProgress();
  chosenAdventureLevel = 1;
  engine.loadTitlePreview();
  syncAllUI();
});

// Keyboard shortcuts for desktop testing
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  sound.unlock();
  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (engine.mode === 'playing' || engine.mode === 'paused') {
      engine.togglePause();
    }
  } else if (e.code === 'KeyS') {
    if (engine.mode === 'playing') {
      engine.toggleShovel();
      syncHudFrame();
    }
  } else if (e.code === 'KeyF') {
    if (engine.mode === 'playing') {
      engine.toggleSpeed();
      syncHudFrame();
    }
  } else if (e.code === 'KeyM') {
    sound.setMuted(!sound.muted);
    savePrefs({ muted: sound.muted });
    updateSoundIcon();
  }
});

// Auto-pause when switching apps or locking iPhone
document.addEventListener('visibilitychange', () => {
  if (document.hidden && engine.mode === 'playing') {
    engine.togglePause();
  }
});

const resizeObserver = new ResizeObserver(() => renderer.resize());
resizeObserver.observe(els.lawnStage);
window.addEventListener('orientationchange', () => {
  setTimeout(() => renderer.resize(), 150);
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

// ==================== Main Loop ====================

let lastTime = performance.now();

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;

  if (engine.mode === 'title') {
    engine.elapsed += dt;
  } else {
    engine.step(dt);
  }

  renderer.render(engine);
  if (engine.mode === 'playing') {
    syncHudFrame();
  }

  requestAnimationFrame(frame);
}

syncAllUI();
requestAnimationFrame(frame);
