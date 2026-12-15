/**
 * Crisp HD Retina Canvas 2D Cartoon Renderer for Plants vs Zombies (Family Edition).
 * Renders full-bleed sunny backyard porch + 5x9 checkered lawn + street edge,
 * all 10 animated classic plants, all 6 classic zombies (with armor cracks, chill tint,
 * pole vault arc, and newspaper rage), charging curly doodle puppy & Ragdoll cat
 * guardian lawnmowers, glowing suns, Jalapeno lane fire, particles, and wave banners.
 */

import { PLANT_SPECS, WORLD, cellCenterX, cellCenterY } from './constants.js';

const INK = '#24160A';

export class PvzRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    if (this.ctx && typeof this.ctx.roundRect !== 'function') {
      this.ctx.roundRect = function roundRectFallback(x, y, w, h, r = 0) {
        const rad = Math.min(Number(r) || 0, Math.abs(w) / 2, Math.abs(h) / 2);
        this.moveTo(x + rad, y);
        this.arcTo(x + w, y, x + w, y + h, rad);
        this.arcTo(x + w, y + h, x, y + h, rad);
        this.arcTo(x, y + h, x, y, rad);
        this.arcTo(x, y, x + w, y, rad);
        this.closePath();
      };
    }
    this.dpr = 1;
    this.viewW = WORLD.WIDTH;
    this.viewH = WORLD.HEIGHT;
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.hoverCell = null;
    this.resize();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 3);
    this.viewW = rect.width;
    this.viewH = rect.height;
    this.canvas.width = Math.round(rect.width * this.dpr);
    this.canvas.height = Math.round(rect.height * this.dpr);

    this.scale = Math.min(rect.width / WORLD.WIDTH, rect.height / WORLD.HEIGHT);
    this.offsetX = (rect.width - WORLD.WIDTH * this.scale) / 2;
    this.offsetY = (rect.height - WORLD.HEIGHT * this.scale) / 2;
  }

  screenToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - this.offsetX) / (this.scale || 1),
      y: (clientY - rect.top - this.offsetY) / (this.scale || 1),
    };
  }

  render(engine) {
    const ctx = this.ctx;
    if (!ctx) return;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Full-bleed lush garden backdrop (zero black bars on ultra-wide iPhones)
    ctx.fillStyle = '#4B8B32';
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    const shakeX = engine.shake > 0 ? Math.sin(engine.elapsed * 92) * engine.shake * 0.55 : 0;
    const shakeY = engine.shake > 0 ? Math.cos(engine.elapsed * 108) * engine.shake * 0.55 : 0;

    ctx.save();
    ctx.translate(this.offsetX + shakeX, this.offsetY + shakeY);
    ctx.scale(this.scale, this.scale);

    // 1. Backyard porch, checkered 5x9 lawn, sidewalk & hedges
    this._drawBackyardAndLawn(ctx, engine);

    // 2. Interactive placement highlight / ghost preview
    if (engine.mode === 'playing') {
      this._drawGridFeedback(ctx, engine);
    }

    // 3. Draw lane-by-lane depth sorted (top row -> bottom row) for clean overlap
    for (let row = 0; row < WORLD.ROWS; row++) {
      // Guardian Pet Lawnmower in this row
      const mower = engine.mowers.find((m) => m.row === row && m.state !== 'spent');
      if (mower) {
        this._drawPetMower(ctx, mower, engine.elapsed);
      }

      // Plants in this row
      for (const p of engine.plants) {
        if (!p.removed && p.row === row) {
          this._drawPlant(ctx, p, engine.elapsed);
        }
      }

      // Jalapeno flame wave in this row
      for (const fl of engine.laneFlames) {
        if (fl.row === row) {
          this._drawLaneFlame(ctx, fl, engine.elapsed);
        }
      }

      // Zombies in this row sorted slightly by x
      const rowZombies = engine.zombies
        .filter((z) => !z.removed && z.row === row)
        .sort((a, b) => a.x - b.x);
      for (const z of rowZombies) {
        this._drawZombie(ctx, z, engine.elapsed);
      }
    }

    // 4. Flying peas & frozen peas
    for (const b of engine.projectiles) {
      if (!b.removed) this._drawProjectile(ctx, b);
    }

    // 5. Particles & explosions
    this._drawEffects(ctx, engine.effects);

    // 6. Collectible glowing Sun orbs (always on top so never obscured!)
    for (const s of engine.suns) {
      if (!s.removed) this._drawSun(ctx, s, engine.elapsed);
    }

    // 7. Floating texts & dramatic wave banners
    this._drawFloatingTexts(ctx, engine.floatingTexts);
    if (engine.banner) {
      this._drawBanner(ctx, engine.banner);
    }

    ctx.restore();
    ctx.restore();
  }

  _drawBackyardAndLawn(ctx, engine) {
    // Extended green border margins left/right/top/bottom
    ctx.fillStyle = '#4B8B32';
    ctx.fillRect(-300, -100, WORLD.WIDTH + 600, WORLD.HEIGHT + 200);

    // Cozy home porch on the left (extended to -300)
    const porchRight = WORLD.GRID_LEFT - 10;
    const porchGrad = ctx.createLinearGradient(0, 0, porchRight, 0);
    porchGrad.addColorStop(0, '#8D5524');
    porchGrad.addColorStop(0.52, '#A96B35');
    porchGrad.addColorStop(0.55, '#D6C7B2');
    porchGrad.addColorStop(1, '#BEB09B');
    ctx.fillStyle = porchGrad;
    ctx.fillRect(-300, 0, porchRight + 300, WORLD.HEIGHT);

    // Warm wooden home porch floor planks (x = -300..78)
    ctx.strokeStyle = 'rgba(60, 30, 10, 0.35)';
    ctx.lineWidth = 2;
    for (let py = 36; py < WORLD.HEIGHT; py += 28) {
      ctx.beginPath();
      ctx.moveTo(-300, py);
      ctx.lineTo(74, py);
      ctx.stroke();
    }

    // Porch edge railing & cozy "Our Home ♥" doormat at center
    ctx.fillStyle = '#6B3E1D';
    ctx.fillRect(68, 0, 10, WORLD.HEIGHT);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.strokeRect(68, 0, 10, WORLD.HEIGHT);

    // Cozy welcome doormat with tiny heart on the porch
    ctx.fillStyle = '#C27D38';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(14, 198, 48, 84, 8);
    ctx.fill();
    ctx.stroke();
    this._drawHeart(ctx, 38, 232, 9, '#FB7185');
    ctx.fillStyle = '#FFF8E7';
    ctx.font = '900 10px "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('咱的家', 38, 258);

    // Right suburban stone curb & street edge (x = 904..1300)
    const streetX = WORLD.GRID_LEFT + WORLD.COLS * WORLD.CELL_W;
    ctx.fillStyle = '#9CA3AF';
    ctx.fillRect(streetX, 0, 18, WORLD.HEIGHT);
    ctx.fillStyle = '#6B7280';
    ctx.fillRect(streetX + 18, 0, 360, WORLD.HEIGHT);
    // Dashed yellow street line
    ctx.fillStyle = '#FCD34D';
    for (let sy = 20; sy < WORLD.HEIGHT; sy += 64) {
      ctx.fillRect(streetX + 54, sy, 8, 34);
    }

    // Top & bottom garden wooden fence / bush trim
    ctx.fillStyle = '#3A7426';
    ctx.fillRect(WORLD.GRID_LEFT - 10, 0, WORLD.COLS * WORLD.CELL_W + 10, WORLD.GRID_TOP);
    ctx.fillRect(
      WORLD.GRID_LEFT - 10,
      WORLD.GRID_TOP + WORLD.ROWS * WORLD.CELL_H,
      WORLD.COLS * WORLD.CELL_W + 10,
      WORLD.HEIGHT - (WORLD.GRID_TOP + WORLD.ROWS * WORLD.CELL_H)
    );

    // Cute bushes along top hedge
    for (let bx = WORLD.GRID_LEFT + 20; bx < streetX; bx += 76) {
      ctx.fillStyle = '#2F631F';
      ctx.beginPath();
      ctx.arc(bx, 14, 18, 0, Math.PI * 2);
      ctx.arc(bx + 24, 18, 15, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5x9 Checkered Lawn Grid!
    for (let row = 0; row < WORLD.ROWS; row++) {
      const isActive = engine.activeRows.includes(row);
      for (let col = 0; col < WORLD.COLS; col++) {
        const x = WORLD.GRID_LEFT + col * WORLD.CELL_W;
        const y = WORLD.GRID_TOP + row * WORLD.CELL_H;
        const even = (row + col) % 2 === 0;
        if (isActive) {
          ctx.fillStyle = even ? '#6EC34B' : '#5DB23E';
        } else {
          ctx.fillStyle = even ? '#B98C56' : '#AB7E4A';
        }
        ctx.fillRect(x, y, WORLD.CELL_W, WORLD.CELL_H);

        // Subtle tiny grass blades on active lawn tiles
        if (isActive && (row * 7 + col * 13) % 3 === 0) {
          ctx.strokeStyle = 'rgba(42, 96, 26, 0.25)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x + 16, y + 66);
          ctx.lineTo(x + 13, y + 58);
          ctx.moveTo(x + 16, y + 66);
          ctx.lineTo(x + 20, y + 59);
          ctx.stroke();
        }
      }
    }

    // Subtle crisp border framing the lawn
    ctx.strokeStyle = 'rgba(36, 22, 10, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(
      WORLD.GRID_LEFT,
      WORLD.GRID_TOP,
      WORLD.COLS * WORLD.CELL_W,
      WORLD.ROWS * WORLD.CELL_H
    );
  }

  _drawGridFeedback(ctx, engine) {
    if (engine.selectedPlant) {
      for (const row of engine.activeRows) {
        for (let col = 0; col < WORLD.COLS; col++) {
          if (!engine.getPlantAt(row, col)) {
            const x = WORLD.GRID_LEFT + col * WORLD.CELL_W;
            const y = WORLD.GRID_TOP + row * WORLD.CELL_H;
            ctx.fillStyle = 'rgba(254, 240, 138, 0.14)';
            ctx.fillRect(x + 2, y + 2, WORLD.CELL_W - 4, WORLD.CELL_H - 4);
          }
        }
      }
      if (this.hoverCell && engine.canPlantAt(engine.selectedPlant, this.hoverCell.row, this.hoverCell.col)) {
        const x = WORLD.GRID_LEFT + this.hoverCell.col * WORLD.CELL_W;
        const y = WORLD.GRID_TOP + this.hoverCell.row * WORLD.CELL_H;
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 3, y + 3, WORLD.CELL_W - 6, WORLD.CELL_H - 6);
      }
    } else if (engine.shovelActive) {
      for (const p of engine.plants) {
        if (p.removed) continue;
        const x = WORLD.GRID_LEFT + p.col * WORLD.CELL_W;
        const y = WORLD.GRID_TOP + p.row * WORLD.CELL_H;
        ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
        ctx.strokeStyle = '#FCA5A5';
        ctx.lineWidth = 2;
        ctx.fillRect(x + 3, y + 3, WORLD.CELL_W - 6, WORLD.CELL_H - 6);
        ctx.strokeRect(x + 3, y + 3, WORLD.CELL_W - 6, WORLD.CELL_H - 6);
      }
    }
  }

  _drawPetMower(ctx, mower, elapsed) {
    const charging = mower.state === 'charging';
    const bounceY = mower.bounce > 0
      ? -Math.sin((mower.bounce / 0.45) * Math.PI) * 10
      : charging
        ? -Math.abs(Math.sin(elapsed * 26)) * 6
        : Math.sin(elapsed * 3.5 + mower.row) * 1.2;

    ctx.save();
    ctx.translate(mower.x, mower.y + bounceY);

    // Charging speed lines behind pet!
    if (charging) {
      ctx.strokeStyle = 'rgba(255, 250, 220, 0.78)';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (const ly of [-12, 0, 12]) {
        ctx.beginPath();
        ctx.moveTo(-26, ly);
        ctx.lineTo(-52 - Math.sin(elapsed * 30 + ly) * 10, ly);
        ctx.stroke();
      }
    }

    // Soft ground shadow
    ctx.fillStyle = 'rgba(20, 12, 4, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 22, 22, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;

    if (mower.pet === 'puppy') {
      // Curly Caramel Doodle Puppy Guardian (Pink Harness, White Snout/Paws, Wagging Tail!)
      const wag = Math.sin(elapsed * (charging ? 26 : 8) + mower.row) * 0.45;
      ctx.save();
      ctx.translate(-17, 2);
      ctx.rotate(-0.4 + wag);
      ctx.fillStyle = '#A85B2A';
      ctx.beginPath();
      ctx.ellipse(-6, -4, 9, 4, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFBEB';
      ctx.beginPath();
      ctx.arc(-12, -7, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // White running paws
      const kick = charging ? Math.sin(elapsed * 28) * 6 : 0;
      ctx.fillStyle = '#FFF7ED';
      ctx.beginPath();
      ctx.ellipse(-10 + kick, 18, 5.5, 3.4, 0, 0, Math.PI * 2);
      ctx.ellipse(11 - kick, 18, 5.5, 3.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Body + pastel pink harness
      ctx.fillStyle = '#B8652E';
      ctx.beginPath();
      ctx.ellipse(-1, 6, 18, 12.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#F9A8D4';
      ctx.beginPath();
      ctx.roundRect(-5, -5, 11, 21, 4);
      ctx.fill();
      ctx.stroke();

      // Head + floppy ear
      ctx.fillStyle = '#B8652E';
      ctx.beginPath();
      ctx.arc(12, -5, 12.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#9A4D20';
      ctx.beginPath();
      ctx.ellipse(4, -2, 5, 8.5, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // White muzzle + pink tongue + nose + bright eyes
      ctx.fillStyle = '#FFFDF7';
      ctx.beginPath();
      ctx.ellipse(18, -1, 7.5, 5.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FB7185';
      ctx.beginPath();
      ctx.ellipse(19, 5, 3.2, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(23, -2, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(14, -8, 2.3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Fluffy Blue-Bicolor Ragdoll Cat Guardian (Inverted V, Blue Grumpy Battle Eyes!)
      const sway = Math.sin(elapsed * (charging ? 20 : 3.5) + mower.row) * 0.3;
      ctx.save();
      ctx.translate(-17, 3);
      ctx.rotate(sway);
      ctx.fillStyle = '#9A938C';
      ctx.beginPath();
      ctx.ellipse(-9, -6, 12, 5.2, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      const kick = charging ? Math.sin(elapsed * 26) * 6 : 0;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(-9 + kick, 18, 5.5, 3.3, 0, 0, Math.PI * 2);
      ctx.ellipse(11 - kick, 18, 5.5, 3.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Fluffy white body + grey saddle
      ctx.fillStyle = '#FAF5EE';
      ctx.beginPath();
      ctx.ellipse(-1, 6, 19, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#A8A099';
      ctx.beginPath();
      ctx.ellipse(-4, 1, 10, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Grey ears + fluffy head
      ctx.fillStyle = '#8C857F';
      ctx.beginPath();
      ctx.moveTo(4, -14);
      ctx.lineTo(7, -24);
      ctx.lineTo(13, -15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(14, -15);
      ctx.lineTo(19, -24);
      ctx.lineTo(22, -13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FAF5EE';
      ctx.beginPath();
      ctx.ellipse(13, -5, 12.5, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Grey bicolor patches + white V
      ctx.fillStyle = '#9C948D';
      ctx.beginPath();
      ctx.arc(8, -7, 5.5, Math.PI * 0.6, Math.PI * 1.9);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(18, -7, 5.5, Math.PI * 1.1, Math.PI * 2.4);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(14, -10);
      ctx.lineTo(9, 1);
      ctx.lineTo(19, 1);
      ctx.closePath();
      ctx.fill();

      // Fierce grumpy blue eyes & pink nose
      for (const ex of [9.5, 17.5]) {
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.ellipse(ex, -6, 2.8, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(ex + 0.6, -6, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.moveTo(6, -9);
      ctx.lineTo(12.5, -7.2);
      ctx.moveTo(21, -9);
      ctx.lineTo(15, -7.2);
      ctx.stroke();

      ctx.fillStyle = '#F472B6';
      ctx.beginPath();
      ctx.arc(14.5, -2.5, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawPlant(ctx, p, elapsed) {
    ctx.save();
    ctx.translate(p.x, p.y);

    // Ground shadow
    ctx.fillStyle = 'rgba(20, 40, 10, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 26, 22, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle sway + hit brightness
    const sway = Math.sin(p.animPhase) * 0.06;
    const recoilX = -p.recoil * 5;
    ctx.translate(recoilX, 0);
    ctx.rotate(sway);

    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;

    switch (p.type) {
      case 'sunflower':
        this._drawSunflower(ctx, p);
        break;
      case 'peashooter':
        this._drawPeashooter(ctx, '#4ADE80', '#16A34A', false, false);
        break;
      case 'snow_pea':
        this._drawPeashooter(ctx, '#7DD3FC', '#0284C7', true, false);
        break;
      case 'repeater':
        this._drawPeashooter(ctx, '#22C55E', '#15803D', false, true);
        break;
      case 'threepeater':
        this._drawThreepeater(ctx, p);
        break;
      case 'wallnut':
        this._drawWallnut(ctx, p);
        break;
      case 'cherry_bomb':
        this._drawCherryBomb(ctx, p);
        break;
      case 'potato_mine':
        this._drawPotatoMine(ctx, p, elapsed);
        break;
      case 'chomper':
        this._drawChomper(ctx, p, elapsed);
        break;
      case 'jalapeno':
        this._drawJalapeno(ctx, p, elapsed);
        break;
      default:
        break;
    }

    // Brief white flash when bitten
    if (p.hitFlash > 0.2) {
      ctx.fillStyle = `rgba(255, 255, 255, ${p.hitFlash * 0.35})`;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawLeafBase(ctx, color = '#16A34A') {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(-12, 22, 13, 6, -0.25, 0, Math.PI * 2);
    ctx.ellipse(12, 22, 13, 6, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Stem
    ctx.lineWidth = 6;
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.moveTo(0, 22);
    ctx.quadraticCurveTo(-4, 8, 0, -4);
    ctx.stroke();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = '#22C55E';
    ctx.beginPath();
    ctx.moveTo(0, 22);
    ctx.quadraticCurveTo(-4, 8, 0, -4);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
  }

  _drawSunflower(ctx, p) {
    this._drawLeafBase(ctx);
    // Warm glow right when producing sun
    if (p.recoil > 0.1 || p.sunTimer < 1.5) {
      const glow = ctx.createRadialGradient(0, -10, 4, 0, -10, 34);
      glow.addColorStop(0, 'rgba(254, 240, 138, 0.75)');
      glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -10, 34, 0, Math.PI * 2);
      ctx.fill();
    }
    // 12 sunny petals
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.save();
      ctx.translate(0, -10);
      ctx.rotate(a);
      ctx.fillStyle = i % 2 === 0 ? '#FACC15' : '#F59E0B';
      ctx.beginPath();
      ctx.ellipse(0, -19, 5.5, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    // Smiling center face
    ctx.fillStyle = '#92400E';
    ctx.beginPath();
    ctx.arc(0, -10, 14.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-5, -13, 2.2, 0, Math.PI * 2);
    ctx.arc(5, -13, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-5.6, -13.7, 0.9, 0, Math.PI * 2);
    ctx.arc(4.4, -13.7, 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -9, 6.2, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  _drawPeashooter(ctx, light, dark, isIce, isRepeater) {
    this._drawLeafBase(ctx, dark);
    // Back head crest (ice crystals or repeater leaves)
    if (isIce) {
      ctx.fillStyle = '#BAE6FD';
      for (const [cx, cy] of [[-19, -20], [-23, -12], [-18, -4]]) {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx - 9, cy - 4);
        ctx.lineTo(cx + 2, cy + 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.ellipse(-18, -18, 9, 4.5, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (isRepeater) {
        ctx.beginPath();
        ctx.ellipse(-20, -10, 8.5, 4, 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Round head
    const grad = ctx.createRadialGradient(-4, -18, 2, 0, -12, 20);
    grad.addColorStop(0, isIce ? '#E0F2FE' : '#BBF7D0');
    grad.addColorStop(0.5, light);
    grad.addColorStop(1, dark);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(-2, -12, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Snout cannon
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.roundRect(8, -20, 16, 15, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#14532D';
    ctx.beginPath();
    ctx.ellipse(23, -12.5, 3.5, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Eye (and fierce brow for Repeater)
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(5, -16, 2.8, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(4.2, -17.3, 1.1, 0, Math.PI * 2);
    ctx.fill();

    if (isRepeater) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.lineTo(10, -19.5);
      ctx.stroke();
    }
  }

  _drawThreepeater(ctx, p) {
    this._drawLeafBase(ctx, '#15803D');
    const heads = [
      { x: -10, y: -25, s: 0.68 },
      { x: 4, y: -13, s: 0.72 },
      { x: -8, y: 1, s: 0.68 },
    ];
    for (const h of heads) {
      ctx.save();
      ctx.translate(h.x, h.y + Math.sin(p.animPhase + h.y) * 1.4);
      ctx.scale(h.s, h.s);
      ctx.fillStyle = '#4ADE80';
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(8, -7, 13, 13, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#14532D';
      ctx.beginPath();
      ctx.ellipse(20, -0.5, 3, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(4, -3, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawWallnut(ctx, p) {
    const ratio = p.hp / p.maxHp;
    const grad = ctx.createRadialGradient(-6, -12, 3, 0, 0, 28);
    grad.addColorStop(0, '#E5B273');
    grad.addColorStop(0.65, '#B7793E');
    grad.addColorStop(1, '#784418');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 2, 22, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Eyes
    for (const ex of [-7, 7]) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex, -6, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(ex + 1, -6, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Authentic 3 damage stages (smiling -> cracked worried -> battered teardrop)
    if (ratio > 0.66) {
      ctx.beginPath();
      ctx.arc(0, 4, 6.5, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    } else if (ratio > 0.33) {
      ctx.beginPath();
      ctx.moveTo(-6, 8);
      ctx.lineTo(6, 7);
      ctx.stroke();
      // Crack 1
      ctx.beginPath();
      ctx.moveTo(14, -14);
      ctx.lineTo(7, -8);
      ctx.lineTo(12, -2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, 12, 5.5, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      // Heavy cracks + cute teardrop
      ctx.beginPath();
      ctx.moveTo(15, -15);
      ctx.lineTo(7, -7);
      ctx.lineTo(13, 0);
      ctx.moveTo(-16, 4);
      ctx.lineTo(-9, 10);
      ctx.stroke();
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.ellipse(-11, 2, 2.5, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawCherryBomb(ctx, p) {
    const fuseFrac = 1 - p.fuseTimer / PLANT_SPECS.cherry_bomb.fuseTime;
    const swell = 1 + fuseFrac * 0.42;
    ctx.save();
    ctx.scale(swell, swell);

    // Green stems
    ctx.strokeStyle = '#15803D';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.quadraticCurveTo(-4, -24, 2, -26);
    ctx.quadraticCurveTo(10, -24, 13, 2);
    ctx.stroke();

    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    for (const [cx, cy, r] of [[-12, 8, 15], [13, 10, 14]]) {
      ctx.fillStyle = fuseFrac > 0.7 ? '#F87171' : '#DC2626';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Angry scowl eyes
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(cx - 4, cy - 2, 3, 0, Math.PI * 2);
      ctx.arc(cx + 4, cy - 2, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(cx - 4, cy - 2, 1.3, 0, Math.PI * 2);
      ctx.arc(cx + 4, cy - 2, 1.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy - 7);
      ctx.lineTo(cx, cy - 4);
      ctx.lineTo(cx + 8, cy - 7);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawPotatoMine(ctx, p, elapsed) {
    // Dirt mound
    ctx.fillStyle = '#78350F';
    ctx.beginPath();
    ctx.ellipse(0, 20, 22, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!p.armed) {
      // Buried spud peeking slightly while arming
      ctx.fillStyle = '#D9A76A';
      ctx.beginPath();
      ctx.arc(0, 16, 10, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Arming progress ring bar
      const prog = 1 - p.armTimer / PLANT_SPECS.potato_mine.armTime;
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(-16, 26, 32, 4);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(-16, 26, 32 * Math.max(0, Math.min(1, prog)), 4);
      return;
    }

    // Armed smiling potato + blinking red beacon!
    ctx.fillStyle = '#E0B074';
    ctx.beginPath();
    ctx.ellipse(0, 8, 18, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Antenna
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(0, -18);
    ctx.stroke();
    const blink = Math.sin(elapsed * 12) > 0;
    ctx.fillStyle = blink ? '#EF4444' : '#FCA5A5';
    ctx.beginPath();
    ctx.arc(0, -20, blink ? 5.5 : 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cute wide eyes & grin
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-6, 6, 3.6, 0, Math.PI * 2);
    ctx.arc(6, 6, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-5.5, 6, 1.5, 0, Math.PI * 2);
    ctx.arc(6.5, 6, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawChomper(ctx, p, elapsed) {
    this._drawLeafBase(ctx, '#15803D');
    const chewing = p.chewTimer > 0;
    const chewScale = chewing ? 1 + Math.sin(elapsed * 10) * 0.08 : 1;

    ctx.save();
    ctx.translate(2, -10);
    ctx.scale(chewScale, 2 - chewScale);

    // Purple spiky head
    ctx.fillStyle = '#9333EA';
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (chewing) {
      // Closed bulging chewing mouth + chew progress bar
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.ellipse(10, 0, 8, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      const prog = 1 - p.chewTimer / PLANT_SPECS.chomper.chewTime;
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(-18, 28, 36, 4.5);
      ctx.fillStyle = '#C084FC';
      ctx.fillRect(-18, 28, 36 * Math.max(0, Math.min(1, prog)), 4.5);
      return;
    }

    // Wide open hungry jaws with sharp white teeth!
    ctx.fillStyle = '#7F1D1D';
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.lineTo(22, -12);
    ctx.lineTo(22, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    for (const ty of [-8, -2, 4]) {
      ctx.beginPath();
      ctx.moveTo(14, ty - 2);
      ctx.lineTo(20, ty);
      ctx.lineTo(14, ty + 2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  _drawJalapeno(ctx, p, elapsed) {
    const fuseFrac = 1 - p.fuseTimer / PLANT_SPECS.jalapeno.fuseTime;
    const shake = Math.sin(elapsed * 60) * 3 * fuseFrac;
    ctx.save();
    ctx.translate(shake, 0);
    ctx.scale(1 + fuseFrac * 0.28, 1 + fuseFrac * 0.28);

    // Stem
    ctx.fillStyle = '#16A34A';
    ctx.beginPath();
    ctx.roundRect(-4, -28, 8, 10, 3);
    ctx.fill();
    ctx.stroke();

    // Fiery pepper body
    const grad = ctx.createLinearGradient(0, -22, 0, 24);
    grad.addColorStop(0, fuseFrac > 0.65 ? '#FDE047' : '#EF4444');
    grad.addColorStop(1, '#991B1B');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-12, -16);
    ctx.quadraticCurveTo(0, -22, 12, -16);
    ctx.quadraticCurveTo(15, 6, 4, 24);
    ctx.quadraticCurveTo(-14, 14, -12, -16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Angry glowing eyes
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(-4.5, -4, 3.2, 0, Math.PI * 2);
    ctx.arc(4.5, -4, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  _drawLaneFlame(ctx, fl, elapsed) {
    const alpha = Math.max(0, fl.life / fl.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    const left = WORLD.GRID_LEFT - 10;
    const width = WORLD.COLS * WORLD.CELL_W + 40;
    const grad = ctx.createLinearGradient(0, fl.y - 34, 0, fl.y + 34);
    grad.addColorStop(0, 'rgba(239, 68, 68, 0.2)');
    grad.addColorStop(0.3, '#FB923C');
    grad.addColorStop(0.55, '#FEF08A');
    grad.addColorStop(1, '#DC2626');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(left, fl.y - 30, width, 60, 22);
    ctx.fill();

    // Dancing cartoon flame tongues
    ctx.fillStyle = '#FFF7ED';
    for (let x = left + 20; x < left + width - 20; x += 48) {
      const h = 16 + Math.sin(elapsed * 32 + x) * 10;
      ctx.beginPath();
      ctx.arc(x, fl.y, h, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawZombie(ctx, z, elapsed) {
    ctx.save();

    let jumpY = 0;
    if (z.vaultTimer > 0) {
      const p = 1 - z.vaultTimer / z.vaultDuration;
      jumpY = -Math.sin(p * Math.PI) * 58;
    }

    const walkBob = z.dead ? 0 : Math.abs(Math.sin(z.animPhase)) * 3.5;
    ctx.translate(z.x, z.y + jumpY - walkBob);

    if (z.dead) {
      ctx.globalAlpha = Math.max(0, z.deathTimer / 0.6);
      if (z.flingVx !== 0) {
        ctx.rotate(z.flingRot);
      } else {
        ctx.rotate(0.7 * (1 - z.deathTimer / 0.55));
      }
    }

    // Ground shadow
    if (jumpY === 0 && !z.dead) {
      ctx.fillStyle = 'rgba(20, 35, 10, 0.25)';
      ctx.beginPath();
      ctx.ellipse(0, 28, 19, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const chilled = z.chillTimer > 0;
    const skin = chilled ? '#7DD3FC' : '#A3B86C';
    const coat = chilled ? '#3B82F6' : z.type === 'pole_vaulter' ? '#DC2626' : '#6B4423';
    const legSwing = Math.sin(z.animPhase) * 6;

    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;

    // Legs
    ctx.fillStyle = chilled ? '#1D4ED8' : '#334155';
    ctx.beginPath();
    ctx.roundRect(-9 + legSwing * 0.5, 10, 7, 17, 3);
    ctx.roundRect(2 - legSwing * 0.5, 10, 7, 17, 3);
    ctx.fill();
    ctx.stroke();

    // Tattered suit jacket torso
    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.roundRect(-13, -12, 26, 25, 6);
    ctx.fill();
    ctx.stroke();

    // Classic red tie
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.moveTo(-4, -10);
    ctx.lineTo(2, -10);
    ctx.lineTo(0, 5);
    ctx.lineTo(-4, 7);
    ctx.closePath();
    ctx.fill();

    // Outstretched arm (drops below 50% HP just like PopCap!)
    if (z.hp > z.maxHp * 0.5) {
      ctx.fillStyle = coat;
      ctx.beginPath();
      ctx.roundRect(-25, -8, 16, 7, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.arc(-25, -4.5, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Pole vaulter's vaulting pole (while holding pole)
    if (z.hasPole) {
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-34, 8);
      ctx.lineTo(24, -14);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.1;
    }

    // Flag zombie's red brain flag!
    if (z.type === 'flag') {
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-18, 4);
      ctx.lineTo(-18, -40);
      ctx.stroke();
      ctx.fillStyle = '#EF4444';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-18, -40);
      ctx.lineTo(6, -34 + Math.sin(elapsed * 9) * 3);
      ctx.lineTo(-18, -24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Zombie head
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.ellipse(-2, -23, 14.5, 15.5, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Goofy asymmetric PvZ eyes (glowing red when Newspaper Zombie is enraged!)
    ctx.fillStyle = z.enraged ? '#FCA5A5' : '#FEF9C3';
    ctx.beginPath();
    ctx.arc(-8, -25, 4.4, 0, Math.PI * 2);
    ctx.arc(2, -24, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = z.enraged ? '#B91C1C' : INK;
    ctx.beginPath();
    ctx.arc(-8.5, -25, 1.8, 0, Math.PI * 2);
    ctx.arc(1.5, -24, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Goofy zombie mouth
    ctx.fillStyle = '#5C1919';
    ctx.beginPath();
    ctx.ellipse(-4, -14, 6.5, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FEF9C3';
    ctx.fillRect(-7, -17, 3, 3.2);
    ctx.fillRect(-1, -17, 3, 3.2);

    // Pole Vaulter athletic headband
    if (z.type === 'pole_vaulter') {
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(-15, -33, 26, 5);
      ctx.strokeRect(-15, -33, 26, 5);
    }

    // Traffic Cone armor (Conehead)
    if (z.armorType === 'cone' && z.armor > 0) {
      const dmg = 1 - z.armor / z.maxArmor;
      ctx.save();
      ctx.translate(-2, -34);
      ctx.rotate(dmg * 0.22);
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.moveTo(-15, 2);
      ctx.lineTo(15, 2);
      ctx.lineTo(5, -24);
      ctx.lineTo(-5, -24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FED7AA';
      ctx.fillRect(-8, -12, 16, 4.5);
      if (dmg > 0.35) {
        ctx.beginPath();
        ctx.moveTo(-4, -18);
        ctx.lineTo(2, -8);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Metal Bucket armor (Buckethead)
    if (z.armorType === 'bucket' && z.armor > 0) {
      const dmg = 1 - z.armor / z.maxArmor;
      ctx.save();
      ctx.translate(-2, -31);
      ctx.rotate(dmg * 0.16);
      const bGrad = ctx.createLinearGradient(-15, 0, 15, 0);
      bGrad.addColorStop(0, '#94A3B8');
      bGrad.addColorStop(0.45, '#E2E8F0');
      bGrad.addColorStop(1, '#64748B');
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.moveTo(-16, 4);
      ctx.lineTo(16, 4);
      ctx.lineTo(12, -21);
      ctx.lineTo(-12, -21);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Classic red paint drip on bucket
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.arc(6, -12, 4, 0, Math.PI * 2);
      ctx.fill();
      if (dmg > 0.4) {
        ctx.beginPath();
        ctx.moveTo(-8, -14);
        ctx.lineTo(-2, -4);
        ctx.lineTo(-7, 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Held Newspaper shield (Newspaper Zombie)
    if (z.armorType === 'newspaper' && z.armor > 0) {
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.roundRect(-28, -18, 17, 24, 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 1.4;
      for (const ny of [-13, -8, -3, 2]) {
        ctx.beginPath();
        ctx.moveTo(-25, ny);
        ctx.lineTo(-14, ny);
        ctx.stroke();
      }
    }

    // Hit flash highlight
    if (z.hitFlash > 0.25 && !z.dead) {
      ctx.fillStyle = `rgba(255, 255, 255, ${z.hitFlash * 0.35})`;
      ctx.beginPath();
      ctx.arc(0, -10, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawProjectile(ctx, b) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.fillStyle = b.ice ? 'rgba(125, 211, 252, 0.35)' : 'rgba(134, 239, 172, 0.32)';
    ctx.beginPath();
    ctx.ellipse(-9, 0, 11, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = b.ice ? '#38BDF8' : '#4ADE80';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-2.5, -2.5, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawSun(ctx, s, elapsed) {
    const blink = !s.collected && s.life < 2.5 && Math.sin(elapsed * 22) > 0;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.globalAlpha = blink ? 0.52 : 1;

    // Soft sunny halo
    const glow = ctx.createRadialGradient(0, 0, 5, 0, 0, 32);
    glow.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
    glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.fill();

    // Spinning golden sun rays
    ctx.save();
    ctx.rotate(elapsed * 0.9);
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    const rays = 12;
    for (let i = 0; i < rays * 2; i++) {
      const a = (i / (rays * 2)) * Math.PI * 2;
      const rad = i % 2 === 0 ? 23 : 16;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Cute glowing inner orb
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(0, 0, 13.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawHeart(ctx, x, y, size, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, size * 0.85);
    ctx.bezierCurveTo(-size * 1.25, size * 0.1, -size * 1.15, -size * 0.9, 0, -size * 0.25);
    ctx.bezierCurveTo(size * 1.15, -size * 0.9, size * 1.25, size * 0.1, 0, size * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  _drawEffects(ctx, effects) {
    for (const e of effects) {
      const alpha = Math.max(0, Math.min(1, e.life / e.maxLife));
      ctx.save();
      ctx.globalAlpha = alpha;
      if (e.kind === 'ring') {
        ctx.strokeStyle = '#FDE047';
        ctx.lineWidth = 7 * alpha + 2;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
        ctx.stroke();
      } else if (e.kind === 'heart') {
        this._drawHeart(ctx, e.x, e.y, e.size, e.color);
      } else {
        ctx.fillStyle = e.color;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  _drawFloatingTexts(ctx, texts) {
    for (const ft of texts) {
      const alpha = ft.life < 0.35 ? Math.max(0, ft.life / 0.35) : 1;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${ft.size}px "PingFang SC", "Arial Rounded MT Bold", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = INK;
      ctx.lineJoin = 'round';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }

  _drawBanner(ctx, banner) {
    const fade = banner.timer < 0.35 ? banner.timer / 0.35 : 1;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, fade));

    const cx = WORLD.WIDTH / 2;
    const cy = WORLD.HEIGHT / 2;
    const isHuge = banner.style === 'huge';

    ctx.fillStyle = isHuge ? 'rgba(153, 27, 27, 0.88)' : 'rgba(54, 83, 20, 0.88)';
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(cx - 245, cy - 42, 490, 84, 18);
    ctx.fill();
    ctx.stroke();

    ctx.font = '900 30px "PingFang SC", "Arial Rounded MT Bold", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 5;
    ctx.strokeStyle = INK;
    ctx.strokeText(banner.text, cx, banner.subtext ? cy - 9 : cy);
    ctx.fillStyle = isHuge ? '#FEE2E2' : '#FEF08A';
    ctx.fillText(banner.text, cx, banner.subtext ? cy - 9 : cy);

    if (banner.subtext) {
      ctx.font = '800 15px "PingFang SC", sans-serif';
      ctx.fillStyle = '#FDE047';
      ctx.fillText(banner.subtext, cx, cy + 22);
    }

    ctx.restore();
  }
}
