/**
 * Zero-asset Web Audio API Arcane Bullet-Heaven Sound Synthesizer (Enhanced Impact Edition)
 * Layered crisp magic casts, pitch-escalating combo hits, bassy explosions, electric zaps,
 * arcane trigger chimes, kill shatters, and subtle mobile haptics.
 */
class ArcaneAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this._noiseBuf = null;
    this._lastCastAt = 0;
    this._lastHitAt = 0;
    this._lastKillAt = 0;
    this._lastGemAt = 0;
    this._lastZapAt = 0;
    this._lastChainAt = 0;
    this._gemStep = 0;
    this._gemResetAt = 0;

    const unlock = () => {
      this.ensureCtx();
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      } else if (!document.hidden && !this.muted && this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    });
  }

  ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  vibrate(pattern) {
    if (this.muted) return;
    try {
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch (_) {}
  }

  toggleMute() {
    this.muted = !this.muted;
    if (!this.muted) this.uiClick();
    return this.muted;
  }

  getNoise(ctx) {
    if (this._noiseBuf && this._noiseBuf.sampleRate === ctx.sampleRate) return this._noiseBuf;
    const len = Math.floor(ctx.sampleRate * 0.4);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this._noiseBuf = buf;
    return buf;
  }

  uiClick() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(880, t);
    osc.frequency.exponentialRampToValueAtTime(520, t + 0.042);
    g.gain.setValueAtTime(0.11, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.048);
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.052);
  }

  cast(kind = 'sakura_bolt') {
    const now = performance.now();
    if (now - this._lastCastAt < 50) return;
    this._lastCastAt = now;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();

    if (kind === 'prism_beam') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1480, t);
      osc.frequency.exponentialRampToValueAtTime(260, t + 0.16);
      g.gain.setValueAtTime(0.095, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
      const sub = ctx.createOscillator();
      const sg = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(180, t);
      sub.frequency.exponentialRampToValueAtTime(58, t + 0.16);
      sg.gain.setValueAtTime(0.14, t);
      sg.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
      sub.connect(sg).connect(ctx.destination);
      sub.start(t);
      sub.stop(t + 0.18);
    } else if (kind === 'thunder_lance') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1180, t);
      osc.frequency.exponentialRampToValueAtTime(240, t + 0.085);
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.095);
    } else if (kind === 'flame_orb') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(320, t);
      osc.frequency.exponentialRampToValueAtTime(95, t + 0.11);
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    } else if (kind === 'frost_prism') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1420, t);
      osc.frequency.exponentialRampToValueAtTime(1960, t + 0.065);
      g.gain.setValueAtTime(0.075, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
    } else if (kind === 'star_blade') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(640, t);
      osc.frequency.exponentialRampToValueAtTime(1320, t + 0.07);
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(820 + Math.random() * 140, t);
      osc.frequency.exponentialRampToValueAtTime(1320, t + 0.055);
      g.gain.setValueAtTime(0.07, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
    }

    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.19);
  }

  hit(crit = false, combo = 0) {
    const now = performance.now();
    if (now - this._lastHitAt < 34) return;
    this._lastHitAt = now;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Punchy low impact transient + crisp bright slap
    const pitchBoost = 1 + Math.min(0.45, combo * 0.012);
    const punch = ctx.createOscillator();
    const pg = ctx.createGain();
    punch.type = crit ? 'triangle' : 'sine';
    punch.frequency.setValueAtTime((crit ? 260 : 185) * pitchBoost, t);
    punch.frequency.exponentialRampToValueAtTime(52, t + 0.055);
    pg.gain.setValueAtTime(crit ? 0.16 : 0.095, t);
    pg.gain.exponentialRampToValueAtTime(0.001, t + 0.062);
    punch.connect(pg).connect(ctx.destination);
    punch.start(t);
    punch.stop(t + 0.068);

    if (crit) {
      const bell = ctx.createOscillator();
      const bg = ctx.createGain();
      bell.type = 'triangle';
      bell.frequency.setValueAtTime(1480 * pitchBoost, t);
      bell.frequency.exponentialRampToValueAtTime(920, t + 0.07);
      bg.gain.setValueAtTime(0.11, t);
      bg.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      bell.connect(bg).connect(ctx.destination);
      bell.start(t);
      bell.stop(t + 0.085);
      this.vibrate(10);
    }
  }

  kill(isBoss = false, combo = 0) {
    const now = performance.now();
    if (!isBoss && now - this._lastKillAt < 45) return;
    this._lastKillAt = now;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Crisp crystalline pop + burst
    const scale = 1 + Math.min(0.6, combo * 0.015);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime((isBoss ? 520 : 620) * scale, t);
    osc.frequency.exponentialRampToValueAtTime((isBoss ? 140 : 1180) * scale, t + (isBoss ? 0.28 : 0.08));
    g.gain.setValueAtTime(isBoss ? 0.2 : 0.1, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + (isBoss ? 0.3 : 0.09));
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + (isBoss ? 0.32 : 0.095));

    if (isBoss) {
      this.explode();
      this.vibrate([30, 25, 45]);
    }
  }

  zap() {
    const now = performance.now();
    if (now - this._lastZapAt < 65) return;
    this._lastZapAt = now;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoise(ctx);
    const flt = ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(2800, t);
    flt.Q.setValueAtTime(2.5, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.11, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
    src.connect(flt).connect(g).connect(ctx.destination);
    src.start(t);
    src.stop(t + 0.08);
  }

  triggerChain() {
    const now = performance.now();
    if (now - this._lastChainAt < 75) return;
    this._lastChainAt = now;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    [880, 1318.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + i * 0.028);
      g.gain.setValueAtTime(0.075, t + i * 0.028);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.028 + 0.08);
      osc.connect(g).connect(ctx.destination);
      osc.start(t + i * 0.028);
      osc.stop(t + i * 0.028 + 0.085);
    });
  }

  explode() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Deep sub-bass punch
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(135, t);
    sub.frequency.exponentialRampToValueAtTime(34, t + 0.22);
    sg.gain.setValueAtTime(0.22, t);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    sub.connect(sg).connect(ctx.destination);
    sub.start(t);
    sub.stop(t + 0.25);

    // Filtered fiery noise crackle
    const src = ctx.createBufferSource();
    src.buffer = this.getNoise(ctx);
    const flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(1350, t);
    flt.frequency.exponentialRampToValueAtTime(160, t + 0.22);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.23);
    src.connect(flt).connect(g).connect(ctx.destination);
    src.start(t);
    src.stop(t + 0.24);
    this.vibrate(14);
  }

  gem() {
    const now = performance.now();
    if (now - this._lastGemAt < 38) return;
    this._lastGemAt = now;
    if (now > this._gemResetAt) this._gemStep = 0;
    this._gemResetAt = now + 520;
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1567.98, 1760];
    const freq = scale[Math.min(scale.length - 1, this._gemStep)];
    this._gemStep = Math.min(scale.length - 1, this._gemStep + 1);

    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.18, t + 0.06);
    g.gain.setValueAtTime(0.072, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.078);
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.085);
  }

  fever() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const st = t + i * 0.04;
      osc.frequency.setValueAtTime(freq, st);
      g.gain.setValueAtTime(0.12, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.25);
      osc.connect(g).connect(ctx.destination);
      osc.start(st);
      osc.stop(st + 0.27);
    });
    this.vibrate([16, 14, 24]);
  }

  pickup() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    [783.99, 1046.5, 1567.98].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const st = t + i * 0.042;
      osc.frequency.setValueAtTime(freq, st);
      g.gain.setValueAtTime(0.13, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.18);
      osc.connect(g).connect(ctx.destination);
      osc.start(st);
      osc.stop(st + 0.2);
    });
    this.vibrate(18);
  }

  skyThunder() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(980, t);
    osc.frequency.exponentialRampToValueAtTime(75, t + 0.16);
    g.gain.setValueAtTime(0.11, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.18);
    this.zap();
  }

  levelUp() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const st = t + i * 0.055;
      osc.frequency.setValueAtTime(freq, st);
      g.gain.setValueAtTime(0.13, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.24);
      osc.connect(g).connect(ctx.destination);
      osc.start(st);
      osc.stop(st + 0.26);
    });
  }

  ultimate() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    // Act I: Dramatic crystalline anime cut-in arpeggio + sub power swell
    [440, 554.37, 659.25, 880, 1108.73, 1318.5, 1760].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i >= 4 ? 'triangle' : 'sawtooth';
      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(3600, t);
      const st = t + i * 0.055;
      osc.frequency.setValueAtTime(freq, st);
      g.gain.setValueAtTime(0.11, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.65);
      osc.connect(flt).connect(g).connect(ctx.destination);
      osc.start(st);
      osc.stop(st + 0.68);
    });
    const swell = ctx.createOscillator();
    const sg = ctx.createGain();
    swell.type = 'sine';
    swell.frequency.setValueAtTime(75, t);
    swell.frequency.exponentialRampToValueAtTime(220, t + 0.55);
    sg.gain.setValueAtTime(0.16, t);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 0.62);
    swell.connect(sg).connect(ctx.destination);
    swell.start(t);
    swell.stop(t + 0.65);
    this.vibrate([22, 18, 35]);
  }

  ultimateFinisher() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    // Act II Grand Finisher: Sub-bass thunder drop + radiant chord fanfare
    const drop = ctx.createOscillator();
    const dg = ctx.createGain();
    drop.type = 'sine';
    drop.frequency.setValueAtTime(190, t);
    drop.frequency.exponentialRampToValueAtTime(32, t + 0.42);
    dg.gain.setValueAtTime(0.28, t);
    dg.gain.exponentialRampToValueAtTime(0.001, t + 0.46);
    drop.connect(dg).connect(ctx.destination);
    drop.start(t);
    drop.stop(t + 0.48);

    [523.25, 659.25, 783.99, 1046.5, 1567.98].forEach((freq) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + 0.04);
      g.gain.setValueAtTime(0.085, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.72);
      osc.connect(g).connect(ctx.destination);
      osc.start(t + 0.04);
      osc.stop(t + 0.75);
    });
    this.explode();
    this.vibrate([35, 20, 65]);
  }

  damage() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(195, t);
    osc.frequency.exponentialRampToValueAtTime(62, t + 0.17);
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.2);
    this.vibrate([22, 18, 28]);
  }

  defeat() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    // Dramatic descending barrier-shatter chime + deep power-down bass!
    const drop = ctx.createOscillator();
    const dg = ctx.createGain();
    drop.type = 'sawtooth';
    const flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(1100, t);
    flt.frequency.exponentialRampToValueAtTime(90, t + 0.72);
    drop.frequency.setValueAtTime(165, t);
    drop.frequency.exponentialRampToValueAtTime(34, t + 0.72);
    dg.gain.setValueAtTime(0.24, t);
    dg.gain.exponentialRampToValueAtTime(0.001, t + 0.76);
    drop.connect(flt).connect(dg).connect(ctx.destination);
    drop.start(t);
    drop.stop(t + 0.78);

    [587.33, 493.88, 392.0, 293.66].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const st = t + i * 0.11;
      osc.frequency.setValueAtTime(freq, st);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.94, st + 0.34);
      g.gain.setValueAtTime(0.11, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.38);
      osc.connect(g).connect(ctx.destination);
      osc.start(st);
      osc.stop(st + 0.4);
    });
    this.vibrate([45, 35, 85]);
  }

  bossWarn() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    [0, 0.22].forEach((off) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(270, t + off);
      osc.frequency.linearRampToValueAtTime(175, t + off + 0.18);
      g.gain.setValueAtTime(0.13, t + off);
      g.gain.exponentialRampToValueAtTime(0.001, t + off + 0.19);
      osc.connect(g).connect(ctx.destination);
      osc.start(t + off);
      osc.stop(t + off + 0.2);
    });
  }
}

export const audio = new ArcaneAudio();
