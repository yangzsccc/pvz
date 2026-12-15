/**
 * Zero-dependency Web Audio API SFX synthesizer for Plants vs Zombies.
 * Unlocks cleanly on the first iOS Safari touch gesture.
 */

export class SoundManager {
  constructor(initialMuted = false) {
    this.muted = Boolean(initialMuted);
    this.ctx = null;
    this.noiseBuffer = null;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
  }

  unlock() {
    if (typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this._buildNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  _buildNoiseBuffer() {
    if (!this.ctx) return;
    const len = Math.floor(this.ctx.sampleRate * 0.65);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  }

  _ready() {
    if (this.muted) return false;
    if (!this.ctx) this.unlock();
    return Boolean(this.ctx && this.ctx.state !== 'suspended');
  }

  _tone(type, f1, f2, dur, peak = 0.14, delay = 0) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f1, now);
    if (f2 !== f1) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), now + dur);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  _noise(dur, filterFreq, peak = 0.25, delay = 0) {
    if (!this._ready() || !this.noiseBuffer) return;
    const now = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.frequency.exponentialRampToValueAtTime(110, now + dur);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(peak, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.03);
  }

  playEvent(evt) {
    if (!evt || this.muted) return;

    switch (evt.type) {
      case 'ui_click':
        this._tone('triangle', 620, 740, 0.05, 0.09);
        break;
      case 'action_denied':
        this._tone('sawtooth', 190, 130, 0.1, 0.09);
        break;
      case 'plant_place':
        this._tone('sine', 240, 140, 0.1, 0.16);
        this._noise(0.07, 650, 0.12);
        break;
      case 'shovel_dig':
        this._noise(0.11, 900, 0.14);
        this._tone('triangle', 320, 180, 0.09, 0.1);
        break;
      case 'sun_collect':
        this._tone('sine', 784, 1046, 0.1, 0.14, 0);
        this._tone('triangle', 1046, 1396, 0.14, 0.13, 0.05);
        break;
      case 'shoot_pea':
        this._tone('triangle', 520, 260, 0.065, 0.08);
        break;
      case 'shoot_ice':
        this._tone('sine', 920, 480, 0.08, 0.08);
        break;
      case 'hit_splat':
        this._noise(0.055, 700, 0.09);
        this._tone('sine', 240, 120, 0.05, 0.06);
        break;
      case 'hit_bucket':
        this._tone('square', 820, 620, 0.06, 0.09);
        this._tone('triangle', 1240, 980, 0.05, 0.06, 0.01);
        break;
      case 'zombie_chomp':
        this._noise(0.07, 500, 0.09);
        this._tone('sawtooth', 150, 95, 0.06, 0.05);
        break;
      case 'pole_vault':
        this._tone('sine', 280, 720, 0.16, 0.12);
        break;
      case 'newspaper_rip':
        this._noise(0.14, 2400, 0.2);
        this._tone('sawtooth', 260, 480, 0.22, 0.12, 0.06);
        break;
      case 'chomper_bite':
        this._tone('sawtooth', 320, 90, 0.15, 0.16);
        this._noise(0.12, 850, 0.18);
        break;
      case 'potato_armed':
        this._tone('triangle', 480, 760, 0.11, 0.1);
        break;
      case 'cherry_explode':
      case 'potato_explode':
        this._noise(0.45, 950, 0.34);
        this._tone('sine', 135, 34, 0.4, 0.26);
        break;
      case 'jalapeno_burn':
        this._noise(0.55, 1600, 0.3);
        this._tone('sawtooth', 220, 65, 0.45, 0.18);
        break;
      case 'first_zombie':
        this._tone('sawtooth', 175, 145, 0.24, 0.1, 0);
        this._tone('sawtooth', 160, 120, 0.3, 0.1, 0.22);
        break;
      case 'huge_wave':
        this._tone('sawtooth', 294, 294, 0.18, 0.14, 0);
        this._tone('sawtooth', 349, 349, 0.18, 0.14, 0.18);
        this._tone('sawtooth', 262, 220, 0.42, 0.16, 0.36);
        break;
      case 'pet_puppy':
        this._tone('triangle', 540, 780, 0.08, 0.14, 0);
        this._tone('triangle', 620, 880, 0.09, 0.14, 0.09);
        break;
      case 'pet_cat':
        this._tone('sine', 660, 920, 0.11, 0.12, 0);
        this._tone('sine', 920, 560, 0.15, 0.11, 0.1);
        break;
      case 'pet_charge':
        if (evt.pet === 'puppy') {
          this._tone('triangle', 560, 860, 0.09, 0.18, 0);
          this._tone('triangle', 640, 980, 0.11, 0.18, 0.1);
        } else {
          this._tone('sine', 740, 1120, 0.12, 0.16, 0);
          this._tone('sine', 1080, 620, 0.18, 0.15, 0.11);
        }
        this._noise(0.28, 1200, 0.18, 0.05);
        break;
      case 'level_win':
        this._tone('triangle', 523, 523, 0.11, 0.18, 0);
        this._tone('triangle', 659, 659, 0.11, 0.18, 0.11);
        this._tone('triangle', 784, 784, 0.13, 0.18, 0.22);
        this._tone('triangle', 1046, 1046, 0.34, 0.2, 0.34);
        break;
      case 'game_over':
        this._tone('sawtooth', 330, 310, 0.2, 0.14, 0);
        this._tone('sawtooth', 294, 277, 0.2, 0.14, 0.2);
        this._tone('sawtooth', 262, 185, 0.48, 0.15, 0.4);
        break;
      default:
        break;
    }
  }
}
