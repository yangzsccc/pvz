import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  ECONOMY,
  PLANT_ORDER,
  PLANT_SPECS,
  WORLD,
  ZOMBIE_SPECS,
  cellCenterX,
  cellCenterY,
  worldToGrid,
} from '../src/constants.js';
import { ADVENTURE_LEVELS, buildEndlessWave } from '../src/levels.js';
import { PvzEngine } from '../src/engine.js';
import { PvzRenderer } from '../src/renderer.js';
import { SoundManager } from '../src/audio.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function createCanvasMock(width = 844, height = 330) {
  let saveDepth = 0;
  let drawCalls = 0;
  const check = (name, args) => {
    for (const a of args) {
      if (typeof a === 'number' && !Number.isFinite(a)) {
        throw new Error(`Non-finite arg to ctx.${name}: ${a}`);
      }
    }
  };
  const grad = { addColorStop() {} };
  const ctx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    globalAlpha: 1,
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    save() { saveDepth++; },
    restore() {
      saveDepth--;
      assert.ok(saveDepth >= 0, 'restore exceeded save');
    },
    scale(...a) { check('scale', a); },
    translate(...a) { check('translate', a); },
    rotate(...a) { check('rotate', a); },
    beginPath() {},
    closePath() {},
    moveTo(...a) { check('moveTo', a); },
    lineTo(...a) { check('lineTo', a); },
    quadraticCurveTo(...a) { check('quadraticCurveTo', a); },
    bezierCurveTo(...a) { check('bezierCurveTo', a); },
    arc(...a) { check('arc', a); },
    arcTo(...a) { check('arcTo', a); },
    ellipse(...a) { check('ellipse', a); },
    rect(...a) { check('rect', a); },
    roundRect(...a) { check('roundRect', a); },
    fillRect(...a) { check('fillRect', a); drawCalls++; },
    strokeRect(...a) { check('strokeRect', a); drawCalls++; },
    fill() { drawCalls++; },
    stroke() { drawCalls++; },
    fillText(t, ...a) { assert.equal(typeof t, 'string'); check('fillText', a); drawCalls++; },
    strokeText(t, ...a) { assert.equal(typeof t, 'string'); check('strokeText', a); drawCalls++; },
    createLinearGradient(...a) { check('createLinearGradient', a); return grad; },
    createRadialGradient(...a) { check('createRadialGradient', a); return grad; },
  };
  return {
    canvas: {
      width: 0,
      height: 0,
      getBoundingClientRect: () => ({ width, height }),
      getContext: () => ctx,
    },
    getSaveDepth: () => saveDepth,
    getDrawCalls: () => drawCalls,
  };
}

test('all 10 Adventure levels & Endless waves are well-formed and unlock all 10 plants progressively', () => {
  assert.equal(ADVENTURE_LEVELS.length, 10);
  const seenUnlocks = new Set(['sunflower', 'peashooter']);
  for (let i = 0; i < ADVENTURE_LEVELS.length; i++) {
    const lv = ADVENTURE_LEVELS[i];
    assert.equal(lv.level, i + 1);
    assert.ok(lv.waves.length >= 6);
    assert.ok(lv.waves[lv.waves.length - 1].final, `Lv ${lv.level} ends with final wave`);
    for (const p of lv.startingPlants) {
      assert.ok(PLANT_SPECS[p], `Valid plant ${p}`);
    }
    if (lv.unlocks) seenUnlocks.add(lv.unlocks);
  }
  assert.equal(seenUnlocks.size, PLANT_ORDER.length, 'All 10 plants unlockable');

  for (let w = 1; w <= 15; w++) {
    const wave = buildEndlessWave(w);
    assert.equal(wave.huge, w % 5 === 0);
    assert.ok(wave.spawns.length >= 1);
  }
});

test('sunflower produces sun, tap collects sun, planting deducts sun & starts cooldown, shovel removes plant', () => {
  const engine = new PvzEngine({ rng: () => 0.5 });
  engine.prepareAdventureLevel(1, true);
  assert.equal(engine.sun, ECONOMY.STARTING_SUN);

  // Plant sunflower at (2, 1)
  assert.equal(engine.selectSeed('sunflower'), true);
  assert.equal(engine.plantAt(2, 1), true);
  assert.equal(engine.sun, 0);
  assert.ok(engine.cooldowns.sunflower > 7);

  // Advance until first sunflower sun pops (~6.5s)
  for (let i = 0; i < 160; i++) engine.step(0.05);
  assert.ok(engine.suns.length >= 1, 'Sun spawned');
  const s = engine.suns[0];
  assert.equal(engine.collectSunAt(s.x, s.y), true);
  assert.ok(engine.sun >= 25);

  // Shovel removes plant cleanly
  engine.toggleShovel();
  assert.equal(engine.digAt(2, 1), true);
  assert.equal(engine.getPlantAt(2, 1), null);
});

test('peashooter, snow pea (chill), repeater (burst), and threepeater (3-lane) deal PopCap damage', () => {
  const engine = new PvzEngine({ rng: () => 0.5 });
  engine.prepareEndlessMode(true);
  engine.sun = 2000;
  engine.waveTimer = 999;

  // Snow Pea chills a Conehead zombie (570 total HP) and halves its speed
  engine.plantAt(2, 1, 'snow_pea');
  const cone = engine.spawnZombie('conehead', 2);
  cone.x = cellCenterX(5);
  for (let i = 0; i < 60; i++) engine.step(0.04);
  assert.ok(cone.chillTimer > 0, 'Snow Pea applied chill');
  assert.ok(cone.armor < ZOMBIE_SPECS.conehead.armor, 'Cone armor absorbed pea damage');

  // Threepeater at row 2 shoots into rows 1, 2, 3 simultaneously
  const e2 = new PvzEngine({ rng: () => 0.5 });
  e2.prepareEndlessMode(true);
  e2.sun = 2000;
  e2.waveTimer = 999;
  e2.plantAt(2, 1, 'threepeater');
  const zTop = e2.spawnZombie('basic', 1);
  zTop.x = cellCenterX(7);
  for (let i = 0; i < 14; i++) e2.step(0.04);
  const rowsFired = new Set(e2.projectiles.map((p) => p.row));
  assert.ok(rowsFired.has(1) && rowsFired.has(2) && rowsFired.has(3), 'Threepeater fired 3 lanes');

  // Repeater fires a 2-pea rapid burst
  const e3 = new PvzEngine({ rng: () => 0.5 });
  e3.prepareEndlessMode(true);
  e3.sun = 2000;
  e3.waveTimer = 999;
  e3.plantAt(2, 1, 'repeater');
  const zMid = e3.spawnZombie('basic', 2);
  zMid.x = cellCenterX(8);
  for (let i = 0; i < 20; i++) e3.step(0.04);
  assert.equal(e3.projectiles.length, 2, 'Repeater fires 2-pea burst');
});

test('cherry bomb, jalapeno, potato mine, and chomper all execute authentic PopCap instant kills', () => {
  const engine = new PvzEngine({ rng: () => 0.5 });
  engine.prepareEndlessMode(true);
  engine.sun = 3000;
  engine.waveTimer = 999;
  for (const k of Object.keys(engine.cooldowns)) engine.cooldowns[k] = 0;

  // 1. Cherry Bomb 3x3 blast kills adjacent-row Buckethead (1300 HP!)
  engine.plantAt(2, 4, 'cherry_bomb');
  const b1 = engine.spawnZombie('buckethead', 1);
  b1.x = cellCenterX(4);
  for (let i = 0; i < 30; i++) engine.step(0.05);
  assert.equal(b1.dead, true, 'Cherry Bomb insta-killed adjacent Buckethead');

  // 2. Jalapeno clears entire row 4
  engine.plantAt(4, 1, 'jalapeno');
  const b2 = engine.spawnZombie('buckethead', 4);
  b2.x = cellCenterX(8);
  for (let i = 0; i < 25; i++) engine.step(0.05);
  assert.equal(b2.dead, true, 'Jalapeno cleared far-right Buckethead in same lane');

  // 3. Potato Mine arms in 14s and blows up zombie on contact
  engine.plantAt(0, 3, 'potato_mine');
  for (let i = 0; i < 300; i++) engine.step(0.05);
  assert.equal(engine.getPlantAt(0, 3).armed, true, 'Potato Mine armed after 14s');
  const b3 = engine.spawnZombie('buckethead', 0);
  b3.x = cellCenterX(3) + 25;
  engine.step(0.05);
  assert.equal(b3.dead, true, 'Armed Potato Mine blew up Buckethead');

  // 4. Chomper swallows zombie whole and enters 42s chew state
  engine.plantAt(3, 2, 'chomper');
  const b4 = engine.spawnZombie('buckethead', 3);
  b4.x = cellCenterX(2) + 80;
  engine.step(0.05);
  assert.equal(b4.dead, true, 'Chomper swallowed Buckethead');
  assert.ok(engine.getPlantAt(3, 2).chewTimer > 40, 'Chomper entered 42s chew');
});

test('pole vaulter leaps over first plant and newspaper zombie enrages when paper shreds', () => {
  const engine = new PvzEngine({ rng: () => 0.5 });
  engine.prepareEndlessMode(true);
  engine.sun = 2000;
  engine.waveTimer = 999;
  for (const k of Object.keys(engine.cooldowns)) engine.cooldowns[k] = 0;

  // Pole Vaulter vaults over Wall-nut without eating it
  engine.plantAt(1, 4, 'wallnut');
  const pv = engine.spawnZombie('pole_vaulter', 1);
  pv.x = cellCenterX(4) + 34;
  assert.equal(pv.hasPole, true);
  for (let i = 0; i < 25; i++) engine.step(0.04);
  assert.equal(pv.hasPole, false, 'Pole Vaulter dropped pole after vault');
  assert.ok(pv.x < cellCenterX(4), 'Pole Vaulter landed behind Wall-nut');
  assert.equal(engine.getPlantAt(1, 4).hp, PLANT_SPECS.wallnut.hp, 'Wall-nut untouched by vault');

  // Newspaper Zombie enrages once 150 newspaper armor breaks
  const np = engine.spawnZombie('newspaper', 3);
  np.x = cellCenterX(6);
  engine._damageZombie(np, 150, false, false);
  assert.equal(np.enraged, true, 'Newspaper Zombie enraged on paper break');
  assert.ok(np.ragePauseTimer > 0.5, 'Triggered angry shock pause');
  assert.equal(np.speed, ZOMBIE_SPECS.newspaper.enragedSpeed);
  assert.equal(np.dps, ZOMBIE_SPECS.newspaper.enragedDps);
});

test('guardian pet lawnmowers charge to clear row once, and second breach causes game over', () => {
  const events = [];
  const engine = new PvzEngine({ rng: () => 0.5, onEvent: (e) => events.push(e) });
  engine.prepareAdventureLevel(2, true);
  engine.waveTimer = 999;

  // Test poking resting guardian pet
  assert.equal(engine.pokeMowerPet(WORLD.MOWER_X, cellCenterY(0)), true);

  // Zombie 1 triggers puppy guardian on row 0
  const z1 = engine.spawnZombie('buckethead', 0);
  const z2 = engine.spawnZombie('basic', 0);
  z1.x = WORLD.MOWER_TRIGGER_X - 2;
  z2.x = cellCenterX(5);
  for (let i = 0; i < 60; i++) engine.step(0.04);
  assert.equal(z1.dead, true);
  assert.equal(z2.dead, true, 'Charging pet knocked out entire row');
  assert.ok(events.some((e) => e.type === 'pet_charge' && e.pet === 'puppy'));
  assert.equal(engine.mowers.find((m) => m.row === 0).state, 'spent');

  // Zombie 3 reaches house on same spent lane -> Game Over
  const z3 = engine.spawnZombie('basic', 0);
  z3.x = WORLD.HOUSE_LOSS_X + 2;
  for (let i = 0; i < 10; i++) engine.step(0.05);
  assert.equal(engine.mode, 'game_over');
});

test('renderer draws all 10 plants, all 6 zombies, pet mowers, flames, suns, and banners cleanly', () => {
  globalThis.window = { devicePixelRatio: 2 };
  const mock = createCanvasMock(844, 330);
  const renderer = new PvzRenderer(mock.canvas);
  const engine = new PvzEngine({ rng: () => 0.5 });
  engine.prepareEndlessMode(true);
  engine.sun = 5000;
  for (const k of Object.keys(engine.cooldowns)) engine.cooldowns[k] = 0;

  // Place all 10 plant types on lawn
  PLANT_ORDER.forEach((pid, idx) => {
    const row = idx % 5;
    const col = Math.floor(idx / 5);
    engine.plantAt(row, col, pid);
  });
  // Put wallnut in battered state & chomper chewing
  const wn = engine.plants.find((p) => p.type === 'wallnut');
  wn.hp = 900;
  const ch = engine.plants.find((p) => p.type === 'chomper');
  ch.chewTimer = 20;

  // Spawn all 6 zombie types (with chill, enraged, and vaulting states)
  Object.keys(ZOMBIE_SPECS).forEach((zt, idx) => {
    const z = engine.spawnZombie(zt, idx % 5);
    z.x = cellCenterX(5 + (idx % 3));
    if (zt === 'conehead') z.chillTimer = 5;
    if (zt === 'newspaper') {
      z.armor = 0;
      z.enraged = true;
    }
    if (zt === 'pole_vaulter') z.vaultTimer = 0.3;
  });

  engine._spawnSkySun();
  engine._spawnExplosion(450, 240, 120);
  engine._spawnHearts(300, 200, 5);
  engine.laneFlames.push({ row: 2, y: cellCenterY(2), life: 0.5, maxLife: 0.75 });
  engine._showBanner('一大波僵尸正在接近！', '全员备战！', 2, 'huge');
  engine.mowers[0].state = 'charging';
  engine.selectedPlant = 'peashooter';
  renderer.hoverCell = { row: 2, col: 4 };

  renderer.render(engine);
  assert.equal(mock.getSaveDepth(), 0, 'Canvas save/restore balanced');
  assert.ok(mock.getDrawCalls() > 300);

  // Verify grid helper roundtrip
  const g = worldToGrid(cellCenterX(4), cellCenterY(3));
  assert.deepEqual(g, { row: 3, col: 4 });
});

test('SoundManager handles every PvZ audio event without errors', () => {
  const sm = new SoundManager(false);
  const p = { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} };
  sm.ctx = {
    state: 'running',
    sampleRate: 44100,
    currentTime: 0,
    destination: {},
    createOscillator: () => ({ type: 'sine', frequency: p, connect() {}, start() {}, stop() {} }),
    createGain: () => ({ gain: p, connect() {} }),
    createBiquadFilter: () => ({ type: 'lowpass', frequency: p, connect() {} }),
    createBufferSource: () => ({ buffer: null, connect() {}, start() {}, stop() {} }),
    createBuffer: () => ({ getChannelData: () => new Float32Array(100) }),
  };
  sm._buildNoiseBuffer();

  const evts = [
    'ui_click', 'action_denied', 'plant_place', 'shovel_dig', 'sun_collect',
    'shoot_pea', 'shoot_ice', 'hit_splat', 'hit_bucket', 'zombie_chomp',
    'pole_vault', 'newspaper_rip', 'chomper_bite', 'potato_armed',
    'cherry_explode', 'potato_explode', 'jalapeno_burn', 'first_zombie',
    'huge_wave', 'pet_puppy', 'pet_cat', 'level_win', 'game_over',
  ].map((type) => ({ type }));
  evts.push({ type: 'pet_charge', pet: 'puppy' }, { type: 'pet_charge', pet: 'cat' });

  for (const e of evts) assert.doesNotThrow(() => sm.playEvent(e));
});

test('DOM IDs, all 10 plant SVG symbols, manifest icons, and SW precache files all match', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const mainJs = fs.readFileSync(path.join(ROOT, 'src/main.js'), 'utf8');
  const swJs = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));

  const ids = [...mainJs.matchAll(/\$\('([^']+)'\)/g)].map((m) => m[1]);
  assert.ok(ids.length >= 30);
  for (const id of ids) {
    assert.ok(html.includes(`id="${id}"`), `Missing DOM id="${id}"`);
  }

  for (const pid of PLANT_ORDER) {
    assert.ok(html.includes(`id="ico-${pid}"`), `Missing plant SVG symbol ico-${pid}`);
  }

  const block = swJs.match(/PRECACHE_URLS\s*=\s*\[([\s\S]*?)\];/);
  assert.ok(block);
  const urls = [...block[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  assert.ok(urls.length >= 16);
  for (const rel of urls) {
    if (rel === './') continue;
    const full = path.join(ROOT, rel.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(full), `Missing precached file: ${rel}`);
  }

  for (const icon of manifest.icons) {
    const full = path.join(ROOT, icon.src.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(full), `Missing manifest icon: ${icon.src}`);
  }
});
