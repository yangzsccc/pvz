/**
 * Deterministic PopCap-accurate Plants vs Zombies simulation engine.
 * Decoupled from DOM/Canvas/Web Audio for clean Node unit & integration testing.
 */

import {
  ECONOMY,
  PLANT_ORDER,
  PLANT_SPECS,
  WORLD,
  ZOMBIE_SPECS,
  cellCenterX,
  cellCenterY,
} from './constants.js';
import {
  RECOMMENDED_DECK,
  buildEndlessWave,
  getAdventureLevel,
} from './levels.js';

export class PvzEngine {
  constructor(options = {}) {
    this.rng = options.rng || Math.random;
    this.onEvent = options.onEvent || (() => {});

    this.mode = 'title'; // 'title' | 'seed_select' | 'dave_intro' | 'playing' | 'paused' | 'victory' | 'game_over'
    this.gameKind = 'adventure'; // 'adventure' | 'endless'
    this.level = 1;
    this.levelName = '';
    this.activeRows = [0, 1, 2, 3, 4];
    this.unlockedPlants = ['sunflower', 'peashooter'];
    this.selectedDeck = ['sunflower', 'peashooter'];
    this.pendingUnlock = null;
    this.daveIntroText = '';

    this.speedMultiplier = 1; // 1 or 2
    this.sun = ECONOMY.STARTING_SUN;
    this.selectedPlant = null;
    this.shovelActive = false;

    this.cooldowns = {};
    this.plants = [];
    this.zombies = [];
    this.projectiles = [];
    this.suns = [];
    this.mowers = [];
    this.effects = [];
    this.floatingTexts = [];
    this.laneFlames = [];

    this.waves = [];
    this.waveIndex = 0; // next wave to spawn
    this.totalWaves = 0;
    this.waveTimer = 14;
    this.spawnQueue = []; // staggered zombie spawns within a wave
    this.endlessWavesCleared = 0;
    this.zombiesDefeated = 0;

    this.skySunTimer = ECONOMY.FIRST_SKY_SUN_DELAY;
    this.banner = null; // { text, subtext, timer, maxTimer, style }
    this.elapsed = 0;
    this.shake = 0;
    this.nextId = 1;
  }

  _uid(prefix) {
    return `${prefix}_${this.nextId++}`;
  }

  _emit(type, payload = {}) {
    this.onEvent({ type, ...payload });
  }

  loadTitlePreview() {
    this.mode = 'title';
    this.activeRows = [0, 1, 2, 3, 4];
    this.plants = [];
    this.zombies = [];
    this.projectiles = [];
    this.suns = [];
    this.effects = [];
    this.floatingTexts = [];
    this.laneFlames = [];
    this.banner = null;
    this._initMowers(this.activeRows);
  }

  /**
   * Prepares an Adventure level (1..10). If the player has > MAX_SEED_SLOTS plants,
   * enters 'seed_select' first; otherwise enters 'dave_intro' ready to play!
   */
  prepareAdventureLevel(levelNum, skipIntro = false) {
    const def = getAdventureLevel(levelNum);
    this.gameKind = 'adventure';
    this.level = def.level;
    this.levelName = def.name;
    this.activeRows = [...def.activeRows];
    this.unlockedPlants = [...def.startingPlants];
    this.pendingUnlock = def.unlocks;
    this.daveIntroText = def.daveIntro;
    this.waves = def.waves.map((w) => ({
      ...w,
      spawns: w.spawns.map((s) => ({ ...s })),
    }));
    this.totalWaves = this.waves.length;

    if (this.unlockedPlants.length > ECONOMY.MAX_SEED_SLOTS) {
      this.selectedDeck = RECOMMENDED_DECK.filter((id) =>
        this.unlockedPlants.includes(id)
      ).slice(0, ECONOMY.MAX_SEED_SLOTS);
      this.mode = 'seed_select';
      this._initMowers(this.activeRows);
      this._emit('enter_seed_select', { level: this.level });
      return;
    }

    this.selectedDeck = [...this.unlockedPlants];
    this._resetBattleState();
    if (skipIntro) {
      this.mode = 'playing';
      this._emit('battle_start', { level: this.level, gameKind: this.gameKind });
    } else {
      this.mode = 'dave_intro';
      this._emit('enter_dave_intro', { level: this.level, text: this.daveIntroText });
    }
  }

  /**
   * Prepares Endless Survival mode with all 10 plants available in Seed Selection.
   */
  prepareEndlessMode(skipSeedSelect = false) {
    this.gameKind = 'endless';
    this.level = 1;
    this.levelName = '无尽花园生存';
    this.activeRows = [0, 1, 2, 3, 4];
    this.unlockedPlants = [...PLANT_ORDER];
    this.pendingUnlock = null;
    this.daveIntroText =
      '无尽生存模式！全 10 种植物任你搭配，看看咱俩和猫狗能一起守住多少波！';
    this.selectedDeck = [...RECOMMENDED_DECK];
    this.waves = [];
    this.totalWaves = 0;

    if (skipSeedSelect) {
      this._resetBattleState();
      this.mode = 'playing';
      this._emit('battle_start', { level: 1, gameKind: 'endless' });
    } else {
      this.mode = 'seed_select';
      this._initMowers(this.activeRows);
      this._emit('enter_seed_select', { gameKind: 'endless' });
    }
  }

  toggleDeckPlant(plantId) {
    if (this.mode !== 'seed_select') return false;
    if (!this.unlockedPlants.includes(plantId)) return false;

    const idx = this.selectedDeck.indexOf(plantId);
    if (idx >= 0) {
      this.selectedDeck.splice(idx, 1);
      this._emit('ui_click');
      return true;
    }
    if (this.selectedDeck.length >= ECONOMY.MAX_SEED_SLOTS) {
      return false;
    }
    this.selectedDeck.push(plantId);
    this._emit('ui_click');
    return true;
  }

  confirmSeedDeck(skipIntro = false) {
    if (this.mode !== 'seed_select') return false;
    if (this.selectedDeck.length === 0) return false;
    this._resetBattleState();
    if (skipIntro || this.gameKind === 'endless') {
      this.mode = 'playing';
      this._emit('battle_start', { level: this.level, gameKind: this.gameKind });
    } else {
      this.mode = 'dave_intro';
      this._emit('enter_dave_intro', { level: this.level, text: this.daveIntroText });
    }
    return true;
  }

  startBattleFromDave() {
    if (this.mode !== 'dave_intro') return false;
    this.mode = 'playing';
    this._showBanner('准备… 种植物！', '', 1.8, 'ready');
    this._emit('battle_start', { level: this.level, gameKind: this.gameKind });
    return true;
  }

  _resetBattleState() {
    this.sun = ECONOMY.STARTING_SUN;
    this.selectedPlant = null;
    this.shovelActive = false;
    this.speedMultiplier = 1;
    this.plants = [];
    this.zombies = [];
    this.projectiles = [];
    this.suns = [];
    this.effects = [];
    this.floatingTexts = [];
    this.laneFlames = [];
    this.spawnQueue = [];
    this.waveIndex = 0;
    this.endlessWavesCleared = 0;
    this.zombiesDefeated = 0;
    this.skySunTimer = ECONOMY.FIRST_SKY_SUN_DELAY;
    this.waveTimer = this.gameKind === 'endless' ? 11 : (this.waves[0]?.delay ?? 14);
    this.banner = null;
    this.shake = 0;

    this.cooldowns = {};
    for (const pid of this.selectedDeck) {
      const spec = PLANT_SPECS[pid];
      this.cooldowns[pid] = spec ? spec.initialCooldown : 0;
    }

    this._initMowers(this.activeRows);
  }

  _initMowers(activeRows) {
    this.mowers = activeRows.map((row) => ({
      row,
      pet: row % 2 === 0 ? 'puppy' : 'cat', // alternating curly doodle puppy & Ragdoll cat
      x: WORLD.MOWER_X,
      y: cellCenterY(row),
      state: 'ready', // 'ready' | 'charging' | 'spent'
      bounce: 0,
    }));
  }

  togglePause() {
    if (this.mode === 'playing') {
      this.mode = 'paused';
      this._emit('paused');
    } else if (this.mode === 'paused') {
      this.mode = 'playing';
      this._emit('resumed');
    }
  }

  toggleSpeed() {
    this.speedMultiplier = this.speedMultiplier === 1 ? 2 : 1;
    this._emit('ui_click');
    return this.speedMultiplier;
  }

  selectSeed(plantId) {
    if (this.mode !== 'playing') return false;
    if (!this.selectedDeck.includes(plantId)) return false;
    const spec = PLANT_SPECS[plantId];
    if (!spec) return false;
    if ((this.cooldowns[plantId] || 0) > 0 || this.sun < spec.cost) {
      this._emit('action_denied');
      return false;
    }
    this.shovelActive = false;
    this.selectedPlant = this.selectedPlant === plantId ? null : plantId;
    this._emit('ui_click');
    return true;
  }

  toggleShovel() {
    if (this.mode !== 'playing') return false;
    this.selectedPlant = null;
    this.shovelActive = !this.shovelActive;
    this._emit('ui_click');
    return this.shovelActive;
  }

  getPlantAt(row, col) {
    return this.plants.find((p) => !p.removed && p.row === row && p.col === col) || null;
  }

  canPlantAt(plantId, row, col) {
    if (!this.activeRows.includes(row)) return false;
    if (col < 0 || col >= WORLD.COLS) return false;
    if (this.getPlantAt(row, col)) return false;
    const spec = PLANT_SPECS[plantId];
    if (!spec) return false;
    if (this.sun < spec.cost) return false;
    if ((this.cooldowns[plantId] || 0) > 0) return false;
    return true;
  }

  plantAt(row, col, forcedPlantId = null) {
    const pid = forcedPlantId || this.selectedPlant;
    if (!pid || !this.canPlantAt(pid, row, col)) {
      this._emit('action_denied');
      return false;
    }

    const spec = PLANT_SPECS[pid];
    this.sun -= spec.cost;
    this.cooldowns[pid] = spec.cooldown;

    const plant = {
      id: this._uid('p'),
      type: pid,
      row,
      col,
      x: cellCenterX(col),
      y: cellCenterY(row),
      hp: spec.hp,
      maxHp: spec.hp,
      fireTimer: spec.fireInterval ? 0.45 : 0,
      burstPending: 0,
      burstTimer: 0,
      sunTimer: spec.firstSunDelay ?? 0,
      armTimer: spec.armTime ?? 0,
      armed: !spec.armTime,
      fuseTimer: spec.fuseTime ?? 0,
      chewTimer: 0,
      animPhase: this.rng() * Math.PI * 2,
      recoil: 0,
      hitFlash: 0,
      removed: false,
    };

    this.plants.push(plant);
    this.selectedPlant = null;
    this._spawnDirtPuff(plant.x, plant.y + 18, 7);
    this._emit('plant_place', { plantId: pid, row, col });
    return true;
  }

  digAt(row, col) {
    const existing = this.getPlantAt(row, col);
    if (!existing) {
      this.shovelActive = false;
      return false;
    }
    existing.removed = true;
    this.shovelActive = false;
    this._spawnDirtPuff(existing.x, existing.y + 16, 9);
    this._emit('shovel_dig', { row, col });
    return true;
  }

  collectSunAt(worldX, worldY) {
    if (this.mode !== 'playing') return false;
    for (let i = this.suns.length - 1; i >= 0; i--) {
      const s = this.suns[i];
      if (s.collected) continue;
      if (Math.hypot(worldX - s.x, worldY - s.y) <= ECONOMY.SUN_HIT_RADIUS) {
        s.collected = true;
        s.collectProgress = 0;
        s.startX = s.x;
        s.startY = s.y;
        this.sun += s.value;
        this._spawnFloatingText(s.x, s.y - 10, `+${s.value}`, '#FDE047', 17);
        this._emit('sun_collect', { value: s.value, total: this.sun });
        return true;
      }
    }
    return false;
  }

  /**
   * Cute zero-balance-impact pet interaction: tapping a resting guardian pet
   * on the left porch makes it bounce with a sweet bark/meow & bubble!
   */
  pokeMowerPet(worldX, worldY) {
    if (this.mode !== 'playing') return false;
    for (const m of this.mowers) {
      if (m.state !== 'ready') continue;
      if (Math.hypot(worldX - m.x, worldY - m.y) <= 34) {
        m.bounce = 0.45;
        const msg =
          m.pet === 'puppy'
            ? '汪！有我守门放心！'
            : '本喵镇守此路喵～';
        this._spawnFloatingText(m.x + 12, m.y - 24, msg, '#FFF8E7', 13);
        this._spawnHearts(m.x, m.y - 12, 3);
        this._emit(m.pet === 'puppy' ? 'pet_puppy' : 'pet_cat');
        return true;
      }
    }
    return false;
  }

  /**
   * Advances simulation by `rawDt` seconds, honoring 1x/2x speed via fixed substeps
   * so physics & collision are identical regardless of speed multiplier.
   */
  step(rawDt) {
    const dt = Math.min(0.05, Math.max(0, rawDt));
    const substeps = this.mode === 'playing' ? this.speedMultiplier : 1;
    for (let s = 0; s < substeps; s++) {
      this._stepOnce(dt);
    }
  }

  _stepOnce(dt) {
    this.elapsed += dt;

    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt * 36);
    }

    if (this.banner) {
      this.banner.timer -= dt;
      if (this.banner.timer <= 0) this.banner = null;
    }

    this._updateEffects(dt);

    if (this.mode !== 'playing') {
      return;
    }

    // 1. Seed cooldowns
    for (const pid of this.selectedDeck) {
      if (this.cooldowns[pid] > 0) {
        this.cooldowns[pid] = Math.max(0, this.cooldowns[pid] - dt);
      }
    }

    // 2. Natural sky sun drops
    this.skySunTimer -= dt;
    if (this.skySunTimer <= 0) {
      this.skySunTimer = ECONOMY.SKY_SUN_INTERVAL + (this.rng() - 0.5) * 1.8;
      this._spawnSkySun();
    }

    // 3. Wave pacing & staggered zombie spawning
    this._updateWaves(dt);

    // 4. Plants
    this._updatePlants(dt);

    // 5. Projectiles
    this._updateProjectiles(dt);

    // 6. Zombies
    this._updateZombies(dt);

    // 7. Pet Guardian Lawnmowers
    this._updateMowers(dt);

    // 8. Suns
    this._updateSuns(dt);

    // Cleanup removed entities
    this.plants = this.plants.filter((p) => !p.removed);
    this.zombies = this.zombies.filter((z) => !z.removed);
    this.projectiles = this.projectiles.filter((b) => !b.removed);
    this.suns = this.suns.filter((s) => !s.removed);

    // 9. Adventure Victory check
    if (
      this.gameKind === 'adventure' &&
      this.waveIndex >= this.waves.length &&
      this.spawnQueue.length === 0 &&
      this.zombies.every((z) => z.dead)
    ) {
      this.mode = 'victory';
      this._spawnHearts(WORLD.WIDTH / 2, WORLD.HEIGHT / 2, 16);
      this._emit('level_win', {
        level: this.level,
        unlocks: this.pendingUnlock,
        zombiesDefeated: this.zombiesDefeated,
      });
    }
  }

  _showBanner(text, subtext = '', duration = 2.6, style = 'wave') {
    this.banner = { text, subtext, timer: duration, maxTimer: duration, style };
  }

  _updateWaves(dt) {
    // Drain staggered spawn queue
    for (let i = this.spawnQueue.length - 1; i >= 0; i--) {
      const q = this.spawnQueue[i];
      q.delay -= dt;
      if (q.delay <= 0) {
        this.spawnZombie(q.type, q.row);
        this.spawnQueue.splice(i, 1);
      }
    }

    const hasMoreWaves =
      this.gameKind === 'endless' || this.waveIndex < this.waves.length;
    if (!hasMoreWaves) return;

    const liveZombies = this.zombies.filter((z) => !z.dead).length;

    // Authentic PopCap early wave clear acceleration: if player cleared current wave,
    // advance next wave smoothly instead of making them wait 15+ seconds
    if (
      this.waveIndex > 0 &&
      liveZombies === 0 &&
      this.spawnQueue.length === 0 &&
      this.waveTimer > 2.4
    ) {
      this.waveTimer = 2.4;
      if (this.gameKind === 'endless') {
        this.endlessWavesCleared = Math.max(this.endlessWavesCleared, this.waveIndex);
      }
    }

    this.waveTimer -= dt;
    if (this.waveTimer <= 0) {
      const nextWave =
        this.gameKind === 'endless'
          ? buildEndlessWave(this.waveIndex + 1)
          : this.waves[this.waveIndex];

      this.waveIndex += 1;
      if (this.gameKind === 'endless' && this.waveIndex > 1) {
        this.endlessWavesCleared = Math.max(this.endlessWavesCleared, this.waveIndex - 1);
      }

      this._triggerWave(nextWave);

      if (this.gameKind === 'endless') {
        this.waveTimer = buildEndlessWave(this.waveIndex + 1).delay;
      } else if (this.waveIndex < this.waves.length) {
        this.waveTimer = this.waves[this.waveIndex].delay;
      }
    }
  }

  _triggerWave(wave) {
    if (wave.huge) {
      const title = wave.final
        ? '最后一波僵尸来袭！'
        : this.gameKind === 'endless'
          ? `第 ${this.waveIndex} 波 · 大波僵尸来袭！`
          : '一大波僵尸正在接近！';
      this._showBanner(title, '全员备战！', 2.9, 'huge');
      this._emit('huge_wave', { waveIndex: this.waveIndex, final: Boolean(wave.final) });
    } else if (this.waveIndex === 1) {
      this._emit('first_zombie');
    }

    // Flatten spawn groups & distribute evenly across active rows with natural stagger
    const list = [];
    for (const g of wave.spawns) {
      for (let i = 0; i < g.count; i++) {
        list.push(g.type);
      }
    }

    // Shuffle non-flag zombies slightly so rows feel organic
    for (let i = list.length - 1; i > 1; i--) {
      if (list[i] === 'flag') continue;
      const j = 1 + Math.floor(this.rng() * i);
      if (list[j] !== 'flag') {
        [list[i], list[j]] = [list[j], list[i]];
      }
    }

    list.forEach((type, idx) => {
      const row =
        this.activeRows[Math.floor(this.rng() * this.activeRows.length)];
      const stagger =
        type === 'flag'
          ? 0.2
          : (wave.huge ? 0.65 : 0.9) * idx + this.rng() * 0.45;
      this.spawnQueue.push({ type, row, delay: stagger });
    });
  }

  spawnZombie(type, row) {
    const spec = ZOMBIE_SPECS[type];
    if (!spec) throw new Error(`Unknown zombie type: ${type}`);
    const z = {
      id: this._uid('z'),
      type,
      row,
      x: WORLD.ZOMBIE_SPAWN_X + this.rng() * 22,
      y: cellCenterY(row),
      hp: spec.hp,
      maxHp: spec.hp,
      armor: spec.armor,
      maxArmor: spec.armor,
      armorType: spec.armorType,
      speed: spec.speed,
      dps: spec.dps,
      hasPole: Boolean(spec.canVault),
      vaultTimer: 0,
      vaultDuration: 0.62,
      vaultStartX: 0,
      vaultTargetX: 0,
      enraged: false,
      ragePauseTimer: 0,
      chillTimer: 0,
      eatTargetId: null,
      biteSfxTimer: 0,
      hitFlash: 0,
      animPhase: this.rng() * Math.PI * 2,
      dead: false,
      deathTimer: 0,
      flingVx: 0,
      flingVy: 0,
      flingRot: 0,
      removed: false,
    };
    this.zombies.push(z);
    return z;
  }

  _hasTargetInRow(row, minX) {
    return this.zombies.some(
      (z) => !z.dead && z.row === row && z.x >= minX && z.x <= WORLD.WIDTH + 12
    );
  }

  _updatePlants(dt) {
    for (const p of this.plants) {
      if (p.removed) continue;
      p.animPhase += dt * 4.5;
      if (p.recoil > 0) p.recoil = Math.max(0, p.recoil - dt * 5);
      if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt * 6);

      const spec = PLANT_SPECS[p.type];

      if (p.type === 'sunflower') {
        p.sunTimer -= dt;
        if (p.sunTimer <= 0) {
          p.sunTimer = spec.sunInterval;
          p.recoil = 1;
          this._spawnPlantSun(p.x, p.y - 12);
        }
        continue;
      }

      if (p.type === 'cherry_bomb') {
        p.fuseTimer -= dt;
        if (p.fuseTimer <= 0) {
          this._detonateCherryBomb(p);
        }
        continue;
      }

      if (p.type === 'jalapeno') {
        p.fuseTimer -= dt;
        if (p.fuseTimer <= 0) {
          this._detonateJalapeno(p);
        }
        continue;
      }

      if (p.type === 'potato_mine') {
        if (!p.armed) {
          p.armTimer -= dt;
          if (p.armTimer <= 0) {
            p.armed = true;
            this._spawnDirtPuff(p.x, p.y + 10, 8);
            this._emit('potato_armed');
          }
        } else {
          // Explode when any live zombie steps near
          const trigger = this.zombies.find(
            (z) =>
              !z.dead &&
              z.vaultTimer <= 0 &&
              z.row === p.row &&
              Math.abs(z.x - p.x) <= 40
          );
          if (trigger) {
            this._detonatePotatoMine(p);
          }
        }
        continue;
      }

      if (p.type === 'chomper') {
        if (p.chewTimer > 0) {
          p.chewTimer = Math.max(0, p.chewTimer - dt);
        } else {
          const prey = this.zombies
            .filter(
              (z) =>
                !z.dead &&
                z.vaultTimer <= 0 &&
                z.row === p.row &&
                z.x >= p.x - 16 &&
                z.x <= p.x + spec.reach
            )
            .sort((a, b) => a.x - b.x)[0];
          if (prey) {
            this._damageZombie(prey, spec.damage, false, true);
            p.chewTimer = spec.chewTime;
            p.recoil = 1;
            this._spawnBurst(prey.x, prey.y, '#A855F7', 10);
            this._spawnFloatingText(p.x + 18, p.y - 26, '一口闷！', '#FDE047', 16);
            this._emit('chomper_bite');
          }
        }
        continue;
      }

      // Shooter plants: peashooter, snow_pea, repeater, threepeater
      if (spec.fireInterval) {
        if (p.burstPending > 0) {
          p.burstTimer -= dt;
          if (p.burstTimer <= 0) {
            p.burstPending -= 1;
            this._fireShooter(p);
          }
        }

        p.fireTimer -= dt;
        if (p.fireTimer <= 0) {
          const hasEnemy = this._shooterHasTarget(p);
          if (hasEnemy) {
            p.fireTimer = spec.fireInterval;
            this._fireShooter(p);
            if (spec.burstCount > 1) {
              p.burstPending = spec.burstCount - 1;
              p.burstTimer = spec.burstGap;
            }
          } else {
            p.fireTimer = 0.15;
          }
        }
      }
    }
  }

  _shooterHasTarget(p) {
    if (p.type === 'threepeater') {
      for (const dr of [-1, 0, 1]) {
        const r = p.row + dr;
        if (r >= 0 && r < WORLD.ROWS && this.activeRows.includes(r)) {
          if (this._hasTargetInRow(r, p.x - 14)) return true;
        }
      }
      return false;
    }
    return this._hasTargetInRow(p.row, p.x - 14);
  }

  _fireShooter(p) {
    const spec = PLANT_SPECS[p.type];
    const isIce = p.type === 'snow_pea';
    p.recoil = 1;

    if (p.type === 'threepeater') {
      for (const dr of [-1, 0, 1]) {
        const targetRow = p.row + dr;
        if (targetRow < 0 || targetRow >= WORLD.ROWS || !this.activeRows.includes(targetRow)) {
          continue;
        }
        this.projectiles.push({
          id: this._uid('b'),
          row: targetRow,
          x: p.x + 24,
          y: p.y - 10,
          targetY: cellCenterY(targetRow) - 10,
          damage: spec.damage,
          ice: false,
          removed: false,
        });
      }
    } else {
      this.projectiles.push({
        id: this._uid('b'),
        row: p.row,
        x: p.x + 24,
        y: p.y - 10,
        targetY: p.y - 10,
        damage: spec.damage,
        ice: isIce,
        removed: false,
      });
    }
    this._emit(isIce ? 'shoot_ice' : 'shoot_pea');
  }

  _detonateCherryBomb(p) {
    const spec = PLANT_SPECS.cherry_bomb;
    p.removed = true;
    this.shake = 14;
    this._spawnExplosion(p.x, p.y, spec.blastRadius);
    this._spawnFloatingText(p.x, p.y - 18, 'BOOM!', '#FB923C', 24);

    for (const z of this.zombies) {
      if (z.dead) continue;
      if (Math.hypot(z.x - p.x, z.y - p.y) <= spec.blastRadius) {
        this._damageZombie(z, spec.damage, false, true);
      }
    }
    this._emit('cherry_explode');
  }

  _detonateJalapeno(p) {
    const spec = PLANT_SPECS.jalapeno;
    p.removed = true;
    this.shake = 13;
    this.laneFlames.push({
      row: p.row,
      y: cellCenterY(p.row),
      life: 0.75,
      maxLife: 0.75,
    });
    this._spawnFloatingText(p.x, p.y - 18, '整行清场！', '#FDE047', 22);

    for (const z of this.zombies) {
      if (z.dead || z.row !== p.row) continue;
      this._damageZombie(z, spec.damage, false, true);
    }
    this._emit('jalapeno_burn');
  }

  _detonatePotatoMine(p) {
    const spec = PLANT_SPECS.potato_mine;
    p.removed = true;
    this.shake = 11;
    this._spawnExplosion(p.x, p.y, spec.blastRadius);
    this._spawnFloatingText(p.x, p.y - 20, 'SPUDOW!', '#FDE047', 22);

    for (const z of this.zombies) {
      if (z.dead || z.row !== p.row) continue;
      if (Math.abs(z.x - p.x) <= spec.blastRadius) {
        this._damageZombie(z, spec.damage, false, true);
      }
    }
    this._emit('potato_explode');
  }

  _updateProjectiles(dt) {
    for (const b of this.projectiles) {
      if (b.removed) continue;
      b.x += ECONOMY.PEA_SPEED * dt;
      // Smoothly converge Threepeater side-lane peas onto their lane Y
      if (Math.abs(b.y - b.targetY) > 0.5) {
        const diff = b.targetY - b.y;
        b.y += Math.sign(diff) * Math.min(Math.abs(diff), 280 * dt);
      }

      if (b.x > WORLD.WIDTH + 30) {
        b.removed = true;
        continue;
      }

      // Hit closest live zombie in this lane
      let hit = null;
      let minX = Infinity;
      for (const z of this.zombies) {
        if (z.dead || z.row !== b.row || z.vaultTimer > 0) continue;
        if (b.x >= z.x - 22 && b.x <= z.x + 28 && z.x < minX) {
          minX = z.x;
          hit = z;
        }
      }

      if (hit) {
        b.removed = true;
        this._damageZombie(hit, b.damage, b.ice, false);
        this._spawnBurst(b.x, b.y, b.ice ? '#67E8F9' : '#86EFAC', 5);
      }
    }
  }

  _damageZombie(z, amount, applyChill = false, instant = false) {
    if (z.dead) return;
    z.hitFlash = 1;

    if (applyChill) {
      z.chillTimer = PLANT_SPECS.snow_pea.chillDuration;
    }

    let remaining = amount;
    let hitBucket = false;

    if (z.armor > 0) {
      if (z.armorType === 'bucket') hitBucket = true;
      const absorbed = Math.min(z.armor, remaining);
      z.armor -= absorbed;
      remaining -= absorbed;

      // Iconic Newspaper Zombie rage trigger when newspaper shreds!
      if (z.armor <= 0 && z.armorType === 'newspaper' && !z.enraged && z.hp > remaining) {
        z.enraged = true;
        z.ragePauseTimer = 0.9;
        z.speed = ZOMBIE_SPECS.newspaper.enragedSpeed;
        z.dps = ZOMBIE_SPECS.newspaper.enragedDps;
        this._spawnFloatingText(z.x, z.y - 36, '?! 气死我了!', '#FCA5A5', 16);
        this._emit('newspaper_rip');
      }
    }

    if (remaining > 0) {
      z.hp -= remaining;
    }

    if (!instant) {
      this._emit(hitBucket ? 'hit_bucket' : 'hit_splat');
    }

    if (z.hp <= 0) {
      z.hp = 0;
      z.dead = true;
      z.deathTimer = 0.55;
      this.zombiesDefeated += 1;
      this._spawnBurst(z.x, z.y - 8, '#A3E635', 7);
    }
  }

  _updateZombies(dt) {
    for (const z of this.zombies) {
      if (z.removed) continue;
      if (z.hitFlash > 0) z.hitFlash = Math.max(0, z.hitFlash - dt * 7);

      if (z.dead) {
        z.deathTimer -= dt;
        z.x += z.flingVx * dt;
        z.y += z.flingVy * dt;
        z.flingRot += dt * 11;
        if (z.deathTimer <= 0) z.removed = true;
        continue;
      }

      if (z.chillTimer > 0) {
        z.chillTimer = Math.max(0, z.chillTimer - dt);
      }
      const chillMult = z.chillTimer > 0 ? PLANT_SPECS.snow_pea.chillFactor : 1;

      // Newspaper rage shock pause
      if (z.ragePauseTimer > 0) {
        z.ragePauseTimer = Math.max(0, z.ragePauseTimer - dt);
        z.animPhase += dt * 18;
        continue;
      }

      // Pole Vaulting jump arc over first plant!
      if (z.vaultTimer > 0) {
        z.vaultTimer = Math.max(0, z.vaultTimer - dt);
        const progress = 1 - z.vaultTimer / z.vaultDuration;
        z.x = z.vaultStartX + (z.vaultTargetX - z.vaultStartX) * progress;
        continue;
      }

      // Check for plant blocking this zombie
      const blockingPlant = this.plants
        .filter(
          (p) =>
            !p.removed &&
            p.row === z.row &&
            z.x >= p.x - 10 &&
            z.x <= p.x + 36
        )
        .sort((a, b) => b.x - a.x)[0];

      if (blockingPlant) {
        // Pole vaulter leaps cleanly over its first encountered plant!
        if (z.hasPole) {
          z.hasPole = false;
          z.speed = ZOMBIE_SPECS.pole_vaulter.walkSpeedAfterVault;
          z.vaultTimer = z.vaultDuration;
          z.vaultStartX = z.x;
          z.vaultTargetX = Math.max(WORLD.MOWER_TRIGGER_X - 6, blockingPlant.x - 54);
          this._emit('pole_vault');
          continue;
        }

        // Bite the plant
        z.animPhase += dt * 8 * chillMult;
        blockingPlant.hp -= z.dps * chillMult * dt;
        blockingPlant.hitFlash = 0.6;
        z.biteSfxTimer -= dt * chillMult;
        if (z.biteSfxTimer <= 0) {
          z.biteSfxTimer = 0.65;
          this._emit('zombie_chomp');
        }
        if (blockingPlant.hp <= 0) {
          blockingPlant.removed = true;
          this._spawnDirtPuff(blockingPlant.x, blockingPlant.y, 7);
        }
        continue;
      }

      // Walk left toward the house
      z.animPhase += dt * (z.enraged ? 11 : 5.5) * chillMult;
      z.x -= z.speed * chillMult * dt;

      // Trigger Guardian Pet Lawnmower if still present on this lane!
      if (z.x <= WORLD.MOWER_TRIGGER_X) {
        const mower = this.mowers.find((m) => m.row === z.row);
        if (mower && mower.state === 'ready') {
          mower.state = 'charging';
          this.shake = 10;
          const shout =
            mower.pet === 'puppy' ? '汪汪冲锋！！' : '本喵驾到！！';
          this._spawnFloatingText(mower.x + 30, mower.y - 24, shout, '#FDE047', 20);
          this._spawnHearts(mower.x + 10, mower.y - 10, 6);
          this._emit('pet_charge', { pet: mower.pet, row: mower.row });
        }
      }

      // Reached house front door after mower already spent -> Game Over!
      if (z.x <= WORLD.HOUSE_LOSS_X) {
        this.mode = 'game_over';
        this._emit('game_over', {
          level: this.level,
          gameKind: this.gameKind,
          endlessWavesCleared: this.endlessWavesCleared,
        });
        return;
      }
    }
  }

  _updateMowers(dt) {
    for (const m of this.mowers) {
      if (m.bounce > 0) m.bounce = Math.max(0, m.bounce - dt);
      if (m.state !== 'charging') continue;

      m.x += ECONOMY.MOWER_SPEED * dt;

      // Bowl over every zombie in this lane with hilarious comic spin!
      for (const z of this.zombies) {
        if (z.dead || z.row !== m.row) continue;
        if (Math.abs(z.x - m.x) <= 44) {
          z.dead = true;
          z.deathTimer = 0.65;
          z.flingVx = 240 + this.rng() * 140;
          z.flingVy = -220 - this.rng() * 120;
          this.zombiesDefeated += 1;
          this._spawnBurst(z.x, z.y, '#FDE047', 8);
          this._spawnHearts(z.x, z.y - 12, 3);
        }
      }

      if (m.x > WORLD.WIDTH + 60) {
        m.state = 'spent';
      }
    }
  }

  _spawnSkySun() {
    const col = Math.floor(this.rng() * WORLD.COLS);
    const row = this.activeRows[Math.floor(this.rng() * this.activeRows.length)];
    const targetX = cellCenterX(col) + (this.rng() - 0.5) * 32;
    const targetY = cellCenterY(row) + (this.rng() - 0.5) * 18;
    this.suns.push({
      id: this._uid('sun'),
      x: targetX,
      y: -16,
      targetY,
      vy: 56,
      vx: 0,
      value: ECONOMY.SUN_VALUE,
      life: ECONOMY.SUN_LIFETIME,
      collected: false,
      collectProgress: 0,
      startX: targetX,
      startY: -16,
      fromPlant: false,
      removed: false,
    });
  }

  _spawnPlantSun(x, y) {
    const side = this.rng() < 0.5 ? -1 : 1;
    this.suns.push({
      id: this._uid('sun'),
      x,
      y,
      targetY: y + 20,
      vx: side * (24 + this.rng() * 16),
      vy: -78,
      value: ECONOMY.SUN_VALUE,
      life: ECONOMY.SUN_LIFETIME,
      collected: false,
      collectProgress: 0,
      startX: x,
      startY: y,
      fromPlant: true,
      removed: false,
    });
  }

  _updateSuns(dt) {
    for (const s of this.suns) {
      if (s.removed) continue;
      if (s.collected) {
        s.collectProgress += dt * 3.2;
        const p = Math.min(1, s.collectProgress);
        const ease = 1 - Math.pow(1 - p, 3);
        s.x = s.startX + (44 - s.startX) * ease;
        s.y = s.startY + (14 - s.startY) * ease;
        if (p >= 1) s.removed = true;
        continue;
      }

      if (s.fromPlant) {
        if (s.y < s.targetY || s.vy < 0) {
          s.vy += 240 * dt;
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          if (s.y >= s.targetY && s.vy > 0) {
            s.y = s.targetY;
            s.vy = 0;
            s.vx = 0;
          }
        }
      } else if (s.y < s.targetY) {
        s.y = Math.min(s.targetY, s.y + s.vy * dt);
      }

      s.life -= dt;
      if (s.life <= 0) s.removed = true;
    }
  }

  // --- Particle & FX helpers ---

  _spawnFloatingText(x, y, text, color = '#FDE047', size = 18) {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      size,
      life: 1.1,
      maxLife: 1.1,
      vy: -36,
    });
  }

  _spawnBurst(x, y, color, count = 7) {
    for (let i = 0; i < count; i++) {
      const a = this.rng() * Math.PI * 2;
      const spd = 45 + this.rng() * 115;
      this.effects.push({
        kind: 'dot',
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 20,
        size: 3 + this.rng() * 4,
        color,
        life: 0.35 + this.rng() * 0.25,
        maxLife: 0.6,
        gravity: 220,
      });
    }
  }

  _spawnDirtPuff(x, y, count = 7) {
    for (let i = 0; i < count; i++) {
      const a = this.rng() * Math.PI * 2;
      const spd = 30 + this.rng() * 65;
      this.effects.push({
        kind: 'dot',
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 25,
        size: 4 + this.rng() * 4,
        color: i % 2 === 0 ? '#92400E' : '#B45309',
        life: 0.3 + this.rng() * 0.22,
        maxLife: 0.52,
        gravity: 180,
      });
    }
  }

  _spawnHearts(x, y, count = 5) {
    const colors = ['#FB7185', '#F472B6', '#FDA4AF'];
    for (let i = 0; i < count; i++) {
      this.effects.push({
        kind: 'heart',
        x: x + (this.rng() - 0.5) * 32,
        y: y + (this.rng() - 0.5) * 16,
        vx: (this.rng() - 0.5) * 75,
        vy: -55 - this.rng() * 65,
        size: 5 + this.rng() * 3.5,
        color: colors[i % colors.length],
        life: 0.75 + this.rng() * 0.4,
        maxLife: 1.15,
        gravity: 28,
      });
    }
  }

  _spawnExplosion(x, y, radius) {
    this.effects.push({
      kind: 'ring',
      x,
      y,
      radius: 14,
      maxRadius: radius,
      life: 0.38,
      maxLife: 0.38,
    });
    const palette = ['#FFF7ED', '#FDE047', '#FB923C', '#EF4444'];
    for (let i = 0; i < 22; i++) {
      const a = this.rng() * Math.PI * 2;
      const spd = 50 + this.rng() * radius * 1.9;
      this.effects.push({
        kind: 'dot',
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 6 + this.rng() * 8,
        color: palette[i % palette.length],
        life: 0.35 + this.rng() * 0.35,
        maxLife: 0.7,
        gravity: 80,
      });
    }
  }

  _updateEffects(dt) {
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const e = this.effects[i];
      e.life -= dt;
      if (e.life <= 0) {
        this.effects.splice(i, 1);
        continue;
      }
      if (e.kind === 'ring') {
        const p = 1 - e.life / e.maxLife;
        e.radius = 14 + (e.maxRadius - 14) * (1 - Math.pow(1 - p, 3));
      } else {
        e.vy += e.gravity * dt;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
      }
    }

    for (let i = this.laneFlames.length - 1; i >= 0; i--) {
      this.laneFlames[i].life -= dt;
      if (this.laneFlames[i].life <= 0) {
        this.laneFlames.splice(i, 1);
      }
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * dt;
      ft.vy *= 0.93;
    }
  }
}
