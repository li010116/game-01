/**
 * Zero-asset Web Audio Synthesizer + Adaptive Dynamic BGM Engine
 * Modes: 'title' (oceanic starlight piano), 'battle' (132 BPM anime synth drive),
 *        'boss' (urgent hi-energy lead + kick/hat), 'silent'
 * Supports smooth LowPass muffle when Workshop / Upgrade modals pause the battle!
 */
import type { GachaRarity } from '@/types';

export type BgmMode = 'title' | 'battle' | 'boss' | 'silent';

export type CastSoundKind =
  | 'whale_tide'
  | 'r1_beam'
  | 'moe_lance'
  | 'gpu_overheat'
  | 'kv_frost'
  | 'context_blade'
  | (string & {});

interface WindowWithWebkitAudio extends Window {
  AudioContext?: typeof AudioContext;
  webkitAudioContext?: typeof AudioContext;
}

export class DeepWhaleAudio {
  ctx: AudioContext | null = null;
  masterGain: GainNode | null = null;
  bgmGain: GainNode | null = null;
  bgmFilter: BiquadFilterNode | null = null;
  muted = false;
  bgmEnabled = true;
  bgmMode: BgmMode = 'silent';

  private _bgmTimer: ReturnType<typeof setInterval> | null = null;
  private _bgmStep = 0;
  private _muffled = false;

  private _noiseBuf: AudioBuffer | null = null;
  private _lastCastAt = 0;
  private _lastHitAt = 0;
  private _lastKillAt = 0;
  private _lastGemAt = 0;
  private _lastZapAt = 0;
  private _lastChainAt = 0;
  private _lastGrazeAt = 0;
  private _gemStep = 0;
  private _gemResetAt = 0;

  constructor() {
    if (typeof window !== 'undefined') {
      const unlock = () => {
        const ctx = this.ensureCtx();
        if (
          ctx &&
          ctx.state === 'running' &&
          this.bgmMode !== 'silent' &&
          this._bgmTimer === null &&
          this.bgmEnabled &&
          !this.muted
        ) {
          this._startBgmLoop();
        }
      };
      window.addEventListener('pointerdown', unlock, { passive: true });
      window.addEventListener('touchend', unlock, { passive: true });
      window.addEventListener('click', unlock, { passive: true });
      window.addEventListener('keydown', unlock, { passive: true });
    }

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this._stopBgmLoop();
          if (this.ctx && this.ctx.state === 'running') {
            this.ctx.suspend().catch(() => {});
          }
        } else if (!this.muted && this.ctx) {
          if (this.ctx.state === 'suspended') {
            this.ctx
              .resume()
              .then(() => {
                if (
                  !document.hidden &&
                  !this.muted &&
                  this.bgmEnabled &&
                  this.bgmMode !== 'silent' &&
                  this._bgmTimer === null &&
                  this.ctx?.state === 'running'
                ) {
                  this._startBgmLoop();
                }
              })
              .catch(() => {});
          } else if (this.ctx.state === 'running' && this.bgmEnabled && this.bgmMode !== 'silent') {
            this._startBgmLoop();
          }
        }
      });
    }
  }

  ensureCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const win = window as WindowWithWebkitAudio;
      const AC = win.AudioContext ?? win.webkitAudioContext;
      if (!AC) return null;
      const ctx = new AC();
      this.ctx = ctx;
      this.masterGain = ctx.createGain();
      this.masterGain.gain.value = 0.88;
      this.masterGain.connect(ctx.destination);

      this.bgmFilter = ctx.createBiquadFilter();
      this.bgmFilter.type = 'lowpass';
      this.bgmFilter.frequency.value = this._muffled ? 620 : 9500;
      this.bgmGain = ctx.createGain();
      this.bgmGain.gain.value = this._muffled ? 0.14 : 0.24;
      this.bgmFilter.connect(this.bgmGain).connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx
        .resume()
        .then(() => {
          if (
            !this.muted &&
            this.bgmEnabled &&
            this.bgmMode !== 'silent' &&
            this._bgmTimer === null &&
            this.ctx?.state === 'running'
          ) {
            this._startBgmLoop();
          }
        })
        .catch(() => {});
    }
    return this.ctx;
  }

  vibrate(_pattern?: number | number[]): void {
    // Mobile haptic vibration disabled
  }

  setMuted(flag: boolean, playFeedback = false): boolean {
    const next = Boolean(flag);
    if (next === this.muted && !playFeedback) return this.muted;
    this.muted = next;
    if (this.muted) {
      this._stopBgmLoop();
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.04);
      }
    } else {
      const ctx = playFeedback ? this.ensureCtx() : this.ctx;
      if (ctx) {
        if (ctx.state === 'suspended') {
          ctx
            .resume()
            .then(() => {
              if (
                !this.muted &&
                this.bgmEnabled &&
                this.bgmMode !== 'silent' &&
                this._bgmTimer === null &&
                this.ctx?.state === 'running'
              ) {
                this._startBgmLoop();
              }
            })
            .catch(() => {});
        }
        if (this.masterGain) {
          this.masterGain.gain.setTargetAtTime(0.88, ctx.currentTime, 0.04);
        }
        if (this.bgmEnabled && this.bgmMode !== 'silent' && ctx.state === 'running') {
          this._startBgmLoop();
        }
      }
      if (playFeedback) this.uiClick();
    }
    return this.muted;
  }

  toggleMute(): boolean {
    return this.setMuted(!this.muted, true);
  }

  setBgmMode(mode: BgmMode): void {
    if (this.bgmMode === mode) return;
    this.bgmMode = mode;
    this._bgmStep = 0;
    this._stopBgmLoop();
    if (
      !this.muted &&
      this.bgmEnabled &&
      mode !== 'silent' &&
      this.ctx &&
      this.ctx.state === 'running'
    ) {
      this._startBgmLoop();
    }
  }

  setBgmMuffled(flag: boolean): void {
    this._muffled = Boolean(flag);
    if (!this.ctx || !this.bgmFilter || !this.bgmGain) return;
    const t = this.ctx.currentTime;
    this.bgmFilter.frequency.setTargetAtTime(this._muffled ? 620 : 9500, t, 0.09);
    this.bgmGain.gain.setTargetAtTime(this._muffled ? 0.14 : 0.24, t, 0.09);
  }

  private _stopBgmLoop(): void {
    if (this._bgmTimer !== null) {
      clearInterval(this._bgmTimer);
      this._bgmTimer = null;
    }
  }

  private _startBgmLoop(): void {
    this._stopBgmLoop();
    if (this.muted || !this.bgmEnabled || this.bgmMode === 'silent') return;
    const stepMs = this.bgmMode === 'title' ? 260 : this.bgmMode === 'boss' ? 112 : 120;
    this._bgmTimer = setInterval(() => this._tickBgm(), stepMs);
  }

  private _tickBgm(): void {
    if (
      this.muted ||
      !this.bgmEnabled ||
      !this.ctx ||
      !this.bgmFilter ||
      this.ctx.state !== 'running'
    ) {
      return;
    }
    const ctx = this.ctx;
    const t = ctx.currentTime + 0.01;
    const step = this._bgmStep++;

    if (this.bgmMode === 'title') {
      // Gentle oceanic glass-piano arpeggio (D minor 9 / F maj7 / C maj9 / A minor 7)
      const chords: readonly (readonly number[])[] = [
        [293.66, 349.23, 440.0, 523.25, 659.25],
        [349.23, 440.0, 523.25, 659.25, 783.99],
        [261.63, 329.63, 392.0, 493.88, 587.33],
        [220.0, 261.63, 329.63, 392.0, 523.25],
      ];
      const bar = Math.floor(step / 8) % chords.length;
      const chord = chords[bar];
      const note = chord[step % chord.length];
      this._bgmNote(note, t, 0.42, 'sine', 0.16);
      if (step % 8 === 0) {
        this._bgmNote(chord[0] * 0.5, t, 1.4, 'triangle', 0.13);
      }
      return;
    }

    const isBoss = this.bgmMode === 'boss';
    // 16-step anime synthwave / cyber-danmaku sequence (D minor pentatonic / Aeolian)
    const bassProg = isBoss
      ? [146.83, 146.83, 116.54, 130.81] // D3 -> D3 -> Bb2 -> C3
      : [146.83, 116.54, 130.81, 110.0]; // D3 -> Bb2 -> C3 -> A2
    const bar = Math.floor(step / 16) % 4;
    const sub = step % 16;
    const root = bassProg[bar];

    // Driving 8th-note bass pulse
    if (sub % 2 === 0) {
      const oct = sub % 4 === 2 ? 2 : 1;
      this._bgmNote(
        root * oct * 0.5,
        t,
        0.11,
        isBoss ? 'sawtooth' : 'triangle',
        isBoss ? 0.16 : 0.13,
      );
    }

    // Kick on 0, 4, 8, 12 (+ extra syncopation in Boss mode)
    if (sub % 4 === 0 || (isBoss && sub === 14)) {
      const kick = ctx.createOscillator();
      const kg = ctx.createGain();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(isBoss ? 145 : 122, t);
      kick.frequency.exponentialRampToValueAtTime(38, t + 0.09);
      kg.gain.setValueAtTime(isBoss ? 0.34 : 0.24, t);
      kg.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      kick.connect(kg).connect(this.bgmFilter);
      kick.start(t);
      kick.stop(t + 0.11);
    }

    // Crisp hi-hat on off-beats
    if (sub % 2 === 1) {
      const src = ctx.createBufferSource();
      src.buffer = this.getNoise(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(6800, t);
      const hg = ctx.createGain();
      hg.gain.setValueAtTime(isBoss ? 0.09 : 0.055, t);
      hg.gain.exponentialRampToValueAtTime(0.001, t + 0.032);
      src.connect(hp).connect(hg).connect(this.bgmFilter);
      src.start(t);
      src.stop(t + 0.036);
    }

    // Melody / sparkle arp
    const leadPattern = isBoss
      ? [
          587.33, 0, 698.46, 880, 783.99, 0, 698.46, 659.25, 587.33, 523.25, 659.25, 783.99,
          880, 0, 1046.5, 880,
        ]
      : [
          587.33, 0, 659.25, 0, 698.46, 0, 880, 783.99, 659.25, 0, 587.33, 523.25, 587.33, 0,
          440, 0,
        ];
    const leadFreq = leadPattern[sub];
    if (leadFreq > 0) {
      const shift = bar === 1 ? 0.9438 : bar === 2 ? 1.0 : bar === 3 ? 0.8909 : 1.0;
      this._bgmNote(
        leadFreq * (isBoss ? 1 : shift),
        t,
        isBoss ? 0.1 : 0.14,
        isBoss ? 'square' : 'triangle',
        isBoss ? 0.09 : 0.1,
      );
    }
  }

  private _bgmNote(
    freq: number,
    t: number,
    dur: number,
    type: OscillatorType,
    vol: number,
  ): void {
    const ctx = this.ctx;
    if (!ctx || !this.bgmFilter) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    osc.connect(g).connect(this.bgmFilter);
    osc.start(t);
    osc.stop(t + dur + 0.015);
  }

  getNoise(ctx: AudioContext): AudioBuffer {
    if (this._noiseBuf && this._noiseBuf.sampleRate === ctx.sampleRate) {
      return this._noiseBuf;
    }
    const len = Math.floor(ctx.sampleRate * 0.4);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this._noiseBuf = buf;
    return buf;
  }

  uiClick(): void {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(920, t);
    osc.frequency.exponentialRampToValueAtTime(540, t + 0.038);
    g.gain.setValueAtTime(0.11, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.044);
    osc.connect(g).connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.048);
  }

  graze(): void {
    const now = performance.now();
    if (now - this._lastGrazeAt < 48) return;
    this._lastGrazeAt = now;
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1760, t);
    osc.frequency.exponentialRampToValueAtTime(2640, t + 0.045);
    g.gain.setValueAtTime(0.09, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
    osc.connect(g).connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.06);
  }

  cast(kind: CastSoundKind = 'whale_tide'): void {
    const now = performance.now();
    if (now - this._lastCastAt < 50) return;
    this._lastCastAt = now;
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();

    if (kind === 'r1_beam') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1480, t);
      osc.frequency.exponentialRampToValueAtTime(250, t + 0.16);
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
      const sub = ctx.createOscillator();
      const sg = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(175, t);
      sub.frequency.exponentialRampToValueAtTime(56, t + 0.16);
      sg.gain.setValueAtTime(0.14, t);
      sg.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
      sub.connect(sg).connect(this.masterGain);
      sub.start(t);
      sub.stop(t + 0.18);
    } else if (kind === 'moe_lance') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1240, t);
      osc.frequency.exponentialRampToValueAtTime(260, t + 0.08);
      g.gain.setValueAtTime(0.075, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    } else if (kind === 'gpu_overheat') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(310, t);
      osc.frequency.exponentialRampToValueAtTime(92, t + 0.11);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    } else if (kind === 'kv_frost') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1480, t);
      osc.frequency.exponentialRampToValueAtTime(2040, t + 0.062);
      g.gain.setValueAtTime(0.072, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.072);
    } else if (kind === 'context_blade') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(680, t);
      osc.frequency.exponentialRampToValueAtTime(1380, t + 0.068);
      g.gain.setValueAtTime(0.075, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.078);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(760 + Math.random() * 140, t);
      osc.frequency.exponentialRampToValueAtTime(1260, t + 0.055);
      g.gain.setValueAtTime(0.068, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
    }

    osc.connect(g).connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.19);
  }

  hit(crit = false, combo = 0): void {
    const now = performance.now();
    if (now - this._lastHitAt < 34) return;
    this._lastHitAt = now;
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const t = ctx.currentTime;

    const pitchBoost = 1 + Math.min(0.42, combo * 0.011);
    // Crisp tactile mid-punch
    const punch = ctx.createOscillator();
    const pg = ctx.createGain();
    punch.type = crit ? 'triangle' : 'sine';
    punch.frequency.setValueAtTime((crit ? 285 : 195) * pitchBoost, t);
    punch.frequency.exponentialRampToValueAtTime(50, t + 0.058);
    pg.gain.setValueAtTime(crit ? 0.17 : 0.105, t);
    pg.gain.exponentialRampToValueAtTime(0.001, t + 0.064);
    punch.connect(pg).connect(this.masterGain);
    punch.start(t);
    punch.stop(t + 0.07);

    // Sub-Bass Impact Thump (95Hz -> 42Hz chest weight!)
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(crit ? 102 : 90, t);
    sub.frequency.exponentialRampToValueAtTime(40, t + (crit ? 0.075 : 0.052));
    sg.gain.setValueAtTime(crit ? 0.19 : 0.095, t);
    sg.gain.exponentialRampToValueAtTime(0.001, t + (crit ? 0.082 : 0.058));
    sub.connect(sg).connect(this.masterGain);
    sub.start(t);
    sub.stop(t + 0.088);

    if (crit) {
      // Metallic anime crit chime + transient snap
      const bell = ctx.createOscillator();
      const bg = ctx.createGain();
      bell.type = 'triangle';
      bell.frequency.setValueAtTime(1620 * pitchBoost, t);
      bell.frequency.exponentialRampToValueAtTime(980, t + 0.072);
      bg.gain.setValueAtTime(0.115, t);
      bg.gain.exponentialRampToValueAtTime(0.001, t + 0.082);
      bell.connect(bg).connect(this.masterGain);
      bell.start(t);
      bell.stop(t + 0.088);

      const src = ctx.createBufferSource();
      src.buffer = this.getNoise(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(2400, t);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.075, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.028);
      src.connect(hp).connect(ng).connect(this.masterGain);
      src.start(t);
      src.stop(t + 0.032);
      this.vibrate(12);
    }
  }

  kill(isBoss = false, combo = 0): void {
    const now = performance.now();
    if (!isBoss && now - this._lastKillAt < 45) return;
    this._lastKillAt = now;
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const t = ctx.currentTime;

    const scale = 1 + Math.min(0.55, combo * 0.014);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime((isBoss ? 520 : 620) * scale, t);
    osc.frequency.exponentialRampToValueAtTime(
      (isBoss ? 140 : 1180) * scale,
      t + (isBoss ? 0.28 : 0.078),
    );
    g.gain.setValueAtTime(isBoss ? 0.2 : 0.095, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + (isBoss ? 0.3 : 0.088));
    osc.connect(g).connect(this.masterGain);
    osc.start(t);
    osc.stop(t + (isBoss ? 0.32 : 0.095));

    if (isBoss) {
      this.explode();
      this.vibrate([30, 25, 45]);
    }
  }

  zap(): void {
    const now = performance.now();
    if (now - this._lastZapAt < 65) return;
    this._lastZapAt = now;
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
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
    src.connect(flt).connect(g).connect(this.masterGain);
    src.start(t);
    src.stop(t + 0.08);
  }

  triggerChain(): void {
    const now = performance.now();
    if (now - this._lastChainAt < 75) return;
    this._lastChainAt = now;
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const masterGain = this.masterGain;
    const t = ctx.currentTime;
    [880, 1318.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + i * 0.026);
      g.gain.setValueAtTime(0.072, t + i * 0.026);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.026 + 0.078);
      osc.connect(g).connect(masterGain);
      osc.start(t + i * 0.026);
      osc.stop(t + i * 0.026 + 0.085);
    });
  }

  explode(): void {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const t = ctx.currentTime;

    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(118, t);
    sub.frequency.exponentialRampToValueAtTime(32, t + 0.24);
    sg.gain.setValueAtTime(0.26, t);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    sub.connect(sg).connect(this.masterGain);
    sub.start(t);
    sub.stop(t + 0.27);

    const src = ctx.createBufferSource();
    src.buffer = this.getNoise(ctx);
    const flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(1650, t);
    flt.frequency.exponentialRampToValueAtTime(170, t + 0.24);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.19, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    src.connect(flt).connect(g).connect(this.masterGain);
    src.start(t);
    src.stop(t + 0.26);
    this.vibrate(16);
  }

  gem(): void {
    const now = performance.now();
    if (now - this._lastGemAt < 38) return;
    this._lastGemAt = now;
    if (now > this._gemResetAt) this._gemStep = 0;
    this._gemResetAt = now + 520;
    const scale = [
      523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1567.98, 1760,
    ];
    const freq = scale[Math.min(scale.length - 1, this._gemStep)];
    this._gemStep = Math.min(scale.length - 1, this._gemStep + 1);

    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.18, t + 0.06);
    g.gain.setValueAtTime(0.068, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
    osc.connect(g).connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.082);
  }

  fever(): void {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const masterGain = this.masterGain;
    const t = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const st = t + i * 0.038;
      osc.frequency.setValueAtTime(freq, st);
      g.gain.setValueAtTime(0.11, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.24);
      osc.connect(g).connect(masterGain);
      osc.start(st);
      osc.stop(st + 0.26);
    });
    this.vibrate([16, 14, 24]);
  }

  ultReady(): void {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const masterGain = this.masterGain;
    const t = ctx.currentTime;
    [880, 1174.66, 1760].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i === 2 ? 'triangle' : 'sine';
      const st = t + i * 0.045;
      osc.frequency.setValueAtTime(freq, st);
      g.gain.setValueAtTime(0.085, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.22);
      osc.connect(g).connect(masterGain);
      osc.start(st);
      osc.stop(st + 0.24);
    });
    this.vibrate([12, 18, 18]);
  }

  pickup(): void {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const masterGain = this.masterGain;
    const t = ctx.currentTime;
    [783.99, 1046.5, 1567.98].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const st = t + i * 0.042;
      osc.frequency.setValueAtTime(freq, st);
      g.gain.setValueAtTime(0.12, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.18);
      osc.connect(g).connect(masterGain);
      osc.start(st);
      osc.stop(st + 0.2);
    });
    this.vibrate(18);
  }

  skyThunder(): void {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1040, t);
    osc.frequency.exponentialRampToValueAtTime(72, t + 0.17);
    g.gain.setValueAtTime(0.125, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(g).connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.19);

    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(108, t);
    sub.frequency.exponentialRampToValueAtTime(38, t + 0.19);
    sg.gain.setValueAtTime(0.2, t);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 0.21);
    sub.connect(sg).connect(this.masterGain);
    sub.start(t);
    sub.stop(t + 0.22);
    this.zap();
  }

  levelUp(): void {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const masterGain = this.masterGain;
    const t = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const st = t + i * 0.052;
      osc.frequency.setValueAtTime(freq, st);
      g.gain.setValueAtTime(0.12, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.24);
      osc.connect(g).connect(masterGain);
      osc.start(st);
      osc.stop(st + 0.26);
    });
  }

  ultimate(): void {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const masterGain = this.masterGain;
    const t = ctx.currentTime;
    [440, 554.37, 659.25, 880, 1108.73, 1318.5, 1760].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i >= 4 ? 'triangle' : 'sawtooth';
      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(3600, t);
      const st = t + i * 0.052;
      osc.frequency.setValueAtTime(freq, st);
      g.gain.setValueAtTime(0.11, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.62);
      osc.connect(flt).connect(g).connect(masterGain);
      osc.start(st);
      osc.stop(st + 0.66);
    });
    const swell = ctx.createOscillator();
    const sg = ctx.createGain();
    swell.type = 'sine';
    swell.frequency.setValueAtTime(75, t);
    swell.frequency.exponentialRampToValueAtTime(220, t + 0.55);
    sg.gain.setValueAtTime(0.16, t);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 0.62);
    swell.connect(sg).connect(masterGain);
    swell.start(t);
    swell.stop(t + 0.65);
    this.vibrate([22, 18, 35]);
  }

  ultimateFinisher(): void {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const masterGain = this.masterGain;
    const t = ctx.currentTime;
    const drop = ctx.createOscillator();
    const dg = ctx.createGain();
    drop.type = 'sine';
    drop.frequency.setValueAtTime(165, t);
    drop.frequency.exponentialRampToValueAtTime(28, t + 0.46);
    dg.gain.setValueAtTime(0.34, t);
    dg.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    drop.connect(dg).connect(masterGain);
    drop.start(t);
    drop.stop(t + 0.52);

    [523.25, 659.25, 783.99, 1046.5, 1567.98].forEach((freq) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + 0.04);
      g.gain.setValueAtTime(0.095, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.72);
      osc.connect(g).connect(masterGain);
      osc.start(t + 0.04);
      osc.stop(t + 0.75);
    });
    this.explode();
    this.vibrate([35, 20, 65]);
  }

  evolve(tier = 2): void {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const t = ctx.currentTime;
    const baseNotes = [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66];
    const count = Math.min(baseNotes.length, 3 + Math.max(1, tier - 1));
    const transpose = 1 + (Math.max(1, tier) - 2) * 0.06;
    for (let i = 0; i < count; i++) {
      const freq = baseNotes[i] * transpose;
      const st = t + i * 0.055;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i === count - 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, st);
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(i === count - 1 ? 0.16 : 0.11, st + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, st + (i === count - 1 ? 0.56 : 0.24));
      osc.connect(g).connect(this.masterGain);
      osc.start(st);
      osc.stop(st + 0.6);
    }
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(110 * transpose, t);
    sub.frequency.exponentialRampToValueAtTime(220 * transpose, t + 0.28);
    sg.gain.setValueAtTime(0.18, t);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
    sub.connect(sg).connect(this.masterGain);
    sub.start(t);
    sub.stop(t + 0.38);
    this.vibrate([20, 16, 40]);
  }

  damage(): void {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(195, t);
    osc.frequency.exponentialRampToValueAtTime(62, t + 0.17);
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
    osc.connect(g).connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.2);
    this.vibrate([22, 18, 28]);
  }

  defeat(): void {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const masterGain = this.masterGain;
    const t = ctx.currentTime;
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
    drop.connect(flt).connect(dg).connect(masterGain);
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
      osc.connect(g).connect(masterGain);
      osc.start(st);
      osc.stop(st + 0.4);
    });
    this.vibrate([45, 35, 85]);
  }

  bossWarn(): void {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const masterGain = this.masterGain;
    const t = ctx.currentTime;
    [0, 0.22].forEach((off) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(270, t + off);
      osc.frequency.linearRampToValueAtTime(175, t + off + 0.18);
      g.gain.setValueAtTime(0.13, t + off);
      g.gain.exponentialRampToValueAtTime(0.001, t + off + 0.19);
      osc.connect(g).connect(masterGain);
      osc.start(t + off);
      osc.stop(t + off + 0.2);
    });
  }

  gachaCharge(): void {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const masterGain = this.masterGain;
    const t = ctx.currentTime;
    const sweep = ctx.createOscillator();
    const sg = ctx.createGain();
    sweep.type = 'triangle';
    sweep.frequency.setValueAtTime(180, t);
    sweep.frequency.exponentialRampToValueAtTime(1180, t + 0.72);
    sg.gain.setValueAtTime(0.01, t);
    sg.gain.linearRampToValueAtTime(0.14, t + 0.55);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 0.78);
    sweep.connect(sg).connect(masterGain);
    sweep.start(t);
    sweep.stop(t + 0.8);

    [440, 554.37, 659.25, 880, 1108.73].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const st = t + i * 0.11;
      osc.frequency.setValueAtTime(freq, st);
      g.gain.setValueAtTime(0.07, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.16);
      osc.connect(g).connect(masterGain);
      osc.start(st);
      osc.stop(st + 0.17);
    });
  }

  gachaFakeout(): void {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const t = ctx.currentTime;
    // Brief 429 error buzz
    const buzz = ctx.createOscillator();
    const bg = ctx.createGain();
    buzz.type = 'sawtooth';
    buzz.frequency.setValueAtTime(160, t);
    buzz.frequency.setValueAtTime(125, t + 0.08);
    bg.gain.setValueAtTime(0.14, t);
    bg.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    buzz.connect(bg).connect(this.masterGain);
    buzz.start(t);
    buzz.stop(t + 0.24);

    // Glass-crack noise burst at +0.36s
    const crackAt = t + 0.36;
    const nSrc = ctx.createBufferSource();
    nSrc.buffer = this.getNoise(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(2400, crackAt);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.24, crackAt);
    ng.gain.exponentialRampToValueAtTime(0.001, crackAt + 0.26);
    nSrc.connect(hp).connect(ng).connect(this.masterGain);
    nSrc.start(crackAt);
    nSrc.stop(crackAt + 0.28);

    // Dramatic sub impact + rainbow override riser
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(140, crackAt);
    sub.frequency.exponentialRampToValueAtTime(38, crackAt + 0.34);
    sg.gain.setValueAtTime(0.28, crackAt);
    sg.gain.exponentialRampToValueAtTime(0.001, crackAt + 0.38);
    sub.connect(sg).connect(this.masterGain);
    sub.start(crackAt);
    sub.stop(crackAt + 0.4);
  }

  gachaReveal(rarity: GachaRarity = 'R'): void {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const masterGain = this.masterGain;
    const t = ctx.currentTime;
    const notesByRarity: Record<GachaRarity, readonly number[]> = {
      R: [523.25, 659.25],
      SR: [523.25, 659.25, 783.99, 1046.5],
      SSR: [523.25, 659.25, 783.99, 987.77, 1318.51, 1567.98],
      UR: [392.0, 523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98, 2093.0],
    };
    const notes = notesByRarity[rarity] ?? notesByRarity.R;
    const step = rarity === 'UR' ? 0.055 : rarity === 'SSR' ? 0.065 : 0.075;

    if (rarity === 'UR' || rarity === 'SSR') {
      const sub = ctx.createOscillator();
      const sg = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(rarity === 'UR' ? 130 : 105, t);
      sub.frequency.exponentialRampToValueAtTime(42, t + 0.32);
      sg.gain.setValueAtTime(rarity === 'UR' ? 0.26 : 0.18, t);
      sg.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      sub.connect(sg).connect(masterGain);
      sub.start(t);
      sub.stop(t + 0.38);
    }

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = rarity === 'UR' ? 'triangle' : 'sine';
      const st = t + i * step;
      const dur = rarity === 'UR' ? 0.52 : rarity === 'SSR' ? 0.42 : 0.26;
      osc.frequency.setValueAtTime(freq, st);
      g.gain.setValueAtTime(rarity === 'UR' ? 0.13 : 0.1, st);
      g.gain.exponentialRampToValueAtTime(0.0008, st + dur);
      osc.connect(g).connect(masterGain);
      osc.start(st);
      osc.stop(st + dur + 0.02);
    });
  }

  gachaFlip(rarity: GachaRarity = 'R'): void {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const t = ctx.currentTime;
    const base =
      rarity === 'UR'
        ? 1174.66
        : rarity === 'SSR'
          ? 987.77
          : rarity === 'SR'
            ? 783.99
            : 622.25;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(base * 0.72, t);
    osc.frequency.exponentialRampToValueAtTime(base, t + 0.08);
    g.gain.setValueAtTime(0.11, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(g).connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  gachaTicket(): void {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const masterGain = this.masterGain;
    const t = ctx.currentTime;
    [880, 1108.73, 1318.51, 1760].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const st = t + i * 0.055;
      osc.frequency.setValueAtTime(freq, st);
      g.gain.setValueAtTime(0.12, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.24);
      osc.connect(g).connect(masterGain);
      osc.start(st);
      osc.stop(st + 0.26);
    });
  }
}

export const audio = new DeepWhaleAudio();
