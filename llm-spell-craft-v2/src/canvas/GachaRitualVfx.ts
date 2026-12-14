/**
 * 60FPS Cinematic Gacha Summon Canvas VFX Engine.
 *
 * Modes:
 * - 'warp': 3D starfield warp + spiraling starlight comets + sacred astrolabe
 *           + 429 spiderweb glass shatter fakeout -> Gold/Rainbow Supernova burst.
 * - 'ambient': lush celestial starfield + rising rarity embers & soft god-rays
 *              behind the Full-Screen Hero Arrival Showcase & 10-Card Grid.
 */
import type { GachaRarity } from '@/types';

export interface VfxPalette {
  c1: string;
  c2: string;
  c3: string;
  bg: string;
  rays: number;
  prism: boolean;
}

export const VFX_PALETTES: Record<GachaRarity, VfxPalette> = {
  R:   { c1: '#38BDF8', c2: '#BAE6FD', c3: '#0284C7', bg: '#040B1C', rays: 8,  prism: false },
  SR:  { c1: '#A855F7', c2: '#E9D5FF', c3: '#38BDF8', bg: '#0B0620', rays: 12, prism: false },
  SSR: { c1: '#FACC15', c2: '#FEF9C3', c3: '#FB923C', bg: '#160E04', rays: 16, prism: false },
  UR:  { c1: '#E879F9', c2: '#FEF08A', c3: '#38BDF8', bg: '#12061E', rays: 22, prism: true },
};

export type VfxMode = 'warp' | 'ambient';

export interface StartWarpOptions {
  rarity?: GachaRarity;
  fakeout?: boolean;
  count?: number;
  onFakeoutCue?: (() => void) | null;
  onCrackCue?: (() => void) | null;
  onBurst?: (() => void) | null;
  onComplete?: (() => void) | null;
}

interface StarParticle {
  ang: number;
  dist: number;
  speed: number;
  size: number;
  hue: number;
  twinkle: number;
}

interface Point2D {
  x: number;
  y: number;
}

interface CometParticle {
  angle: number;
  radius: number;
  angSpeed: number;
  delay: number;
  trail: Point2D[];
  hueOffset: number;
  x: number;
  y: number;
  alpha: number;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  streak: boolean;
  life: number;
  maxLife: number;
}

interface ShardParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  size: number;
  life: number;
  maxLife: number;
}

interface RingParticle {
  x: number;
  y: number;
  r: number;
  maxR: number;
  color: string;
  life: number;
  maxLife: number;
}

export class GachaRitualVFX {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D | null;
  private w = 430;
  private h = 840;
  private dpr = 1;
  private running = false;
  private rafId = 0;
  private lastTs = 0;

  private mode: VfxMode = 'ambient';
  private elapsed = 0;
  private targetRarity: GachaRarity = 'R';
  private displayRarity: GachaRarity = 'R';
  private isFakeout = false;
  private fakeoutPhase: 0 | 1 | 2 = 0;
  private pullCount = 10;
  private burstTriggered = false;
  private completed = false;

  private onFakeoutCue: (() => void) | null = null;
  private onCrackCue: (() => void) | null = null;
  private onBurst: (() => void) | null = null;
  private onComplete: (() => void) | null = null;

  private stars: StarParticle[] = [];
  private comets: CometParticle[] = [];
  private sparks: SparkParticle[] = [];
  private shards: ShardParticle[] = [];
  private cracks: Point2D[][] = [];
  private rings: RingParticle[] = [];
  private flash = 0;
  private flashColor = '#FFFFFF';
  private shake = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  resize(): void {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(280, Math.round(rect.width || this.canvas.parentElement?.clientWidth || 430));
    const h = Math.max(460, Math.round(rect.height || this.canvas.parentElement?.clientHeight || 840));
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    if (this.w !== w || this.h !== h || this.canvas.width !== Math.round(w * this.dpr)) {
      this.w = w;
      this.h = h;
      this.canvas.width = Math.round(w * this.dpr);
      this.canvas.height = Math.round(h * this.dpr);
    }
  }

  private _initStars(): void {
    this.stars = [];
    for (let i = 0; i < 110; i++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 0.08 + Math.random() * 1.15;
      this.stars.push({
        ang,
        dist,
        speed: 0.45 + Math.random() * 1.35,
        size: 0.8 + Math.random() * 2.0,
        hue: Math.random() * 360,
        twinkle: Math.random() * Math.PI * 2,
      });
    }
  }

  private _initComets(count: number): void {
    this.comets = [];
    const n = count >= 10 ? 10 : 3;
    for (let i = 0; i < n; i++) {
      const startAng = -Math.PI * 0.85 + (i / n) * Math.PI * 2;
      this.comets.push({
        angle: startAng,
        radius: 0.78 + (i % 3) * 0.14,
        angSpeed: 2.8 + (i % 4) * 0.45,
        delay: i * 0.032,
        trail: [],
        hueOffset: (i * 36) % 360,
        x: this.w * 0.5,
        y: this.h * 0.46,
        alpha: 0,
      });
    }
  }

  private _spawnCrackAndShards(): void {
    const cx = this.w * 0.5;
    const cy = this.h * 0.46;
    this.cracks = [];
    const branchCount = 14;
    for (let i = 0; i < branchCount; i++) {
      const baseAng = (Math.PI * 2 * i) / branchCount + (Math.random() - 0.5) * 0.22;
      const pts: Point2D[] = [{ x: cx, y: cy }];
      let r = 0;
      let a = baseAng;
      for (let s = 0; s < 6; s++) {
        r += 26 + Math.random() * 52;
        a += (Math.random() - 0.5) * 0.24;
        pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
      }
      this.cracks.push(pts);
    }

    this.shards = [];
    for (let i = 0; i < 34; i++) {
      const a = Math.random() * Math.PI * 2;
      const dist = 10 + Math.random() * 95;
      const spd = 210 + Math.random() * 440;
      this.shards.push({
        x: cx + Math.cos(a) * dist,
        y: cy + Math.sin(a) * dist,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 40,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 14,
        size: 8 + Math.random() * 18,
        life: 0.95 + Math.random() * 0.4,
        maxLife: 1.25,
      });
    }
  }

  private _spawnBurstSparks(cx: number, cy: number, pal: VfxPalette, count = 64): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 120 + Math.random() * 520;
      const col = pal.prism
        ? `hsl(${Math.floor(Math.random() * 360)}, 96%, 72%)`
        : (i % 3 === 0 ? pal.c2 : (i % 2 === 0 ? pal.c1 : pal.c3));
      this.sparks.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 1.8 + Math.random() * 3.4,
        color: col,
        streak: true,
        life: 0.55 + Math.random() * 0.65,
        maxLife: 1.15,
      });
    }
  }

  startWarp({
    rarity = 'R',
    fakeout = false,
    count = 10,
    onFakeoutCue = null,
    onCrackCue = null,
    onBurst = null,
    onComplete = null,
  }: StartWarpOptions = {}): void {
    this.resize();
    this.mode = 'warp';
    this.elapsed = 0;
    this.targetRarity = rarity;
    this.displayRarity = fakeout ? 'R' : rarity;
    this.isFakeout = Boolean(fakeout);
    this.fakeoutPhase = 0;
    this.pullCount = count;
    this.burstTriggered = false;
    this.completed = false;
    this.onFakeoutCue = onFakeoutCue;
    this.onCrackCue = onCrackCue;
    this.onBurst = onBurst;
    this.onComplete = onComplete;

    this.sparks = [];
    this.shards = [];
    this.cracks = [];
    this.rings = [];
    this.flash = 0.25;
    this.flashColor = '#38BDF8';
    this.shake = 0;
    this._initStars();
    this._initComets(this.pullCount);

    this._ensureRunning();
  }

  setAmbient(rarity: GachaRarity = 'SSR'): void {
    this.resize();
    this.mode = 'ambient';
    this.displayRarity = rarity;
    this.targetRarity = rarity;
    this.cracks = [];
    this.shards = [];
    this.shake = 0;
    if (!this.stars.length) this._initStars();
    this._ensureRunning();
  }

  pulseAmbient(rarity: GachaRarity = 'SSR'): void {
    this.displayRarity = rarity;
    this.targetRarity = rarity;
    const pal = VFX_PALETTES[rarity] || VFX_PALETTES.R;
    const cx = this.w * 0.5;
    const cy = this.h * 0.36;
    this.flash = rarity === 'UR' ? 0.55 : (rarity === 'SSR' ? 0.42 : 0.22);
    this.flashColor = pal.c2;
    this.rings.push({
      x: cx,
      y: cy,
      r: 16,
      maxR: Math.max(this.w, this.h) * 0.68,
      color: pal.c1,
      life: 0.52,
      maxLife: 0.52,
    });
    this._spawnBurstSparks(cx, cy, pal, rarity === 'UR' ? 54 : (rarity === 'SSR' ? 40 : 20));
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.rafId);
    this.rafId = 0;
  }

  private _ensureRunning(): void {
    if (this.running) return;
    this.running = true;
    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame((ts) => this._loop(ts));
  }

  private _loop(now: number): void {
    if (!this.running) return;
    const dt = Math.min(0.04, Math.max(0.001, (now - this.lastTs) / 1000));
    this.lastTs = now;
    try {
      this._update(dt);
      this._render();
    } catch {
      // Ignore transient frame errors to keep animation loop resilient.
    }
    if (this.running) {
      this.rafId = requestAnimationFrame((ts) => this._loop(ts));
    }
  }

  private _update(dt: number): void {
    this.elapsed += dt;
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 1.9);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 36);

    const cx = this.w * 0.5;
    const cy = this.h * 0.46;
    const pal = VFX_PALETTES[this.displayRarity] || VFX_PALETTES.R;

    if (this.mode === 'warp') {
      // Starfield rushes inward during charge, explodes outward after burst!
      const dir = this.burstTriggered ? 1.8 : -0.75;
      for (const s of this.stars) {
        s.dist += s.speed * dir * dt;
        s.twinkle += dt * 4;
        if (s.dist < 0.03) s.dist = 1.15;
        if (s.dist > 1.35) s.dist = 0.06;
      }

      // Spiraling comets converging into singularity center
      const convergeTime = this.isFakeout ? 0.58 : 0.72;
      for (const c of this.comets) {
        const localT = Math.max(0, this.elapsed - c.delay);
        const prog = Math.min(1, localT / convergeTime);
        c.angle += c.angSpeed * (1 + prog * 2.2) * dt;
        const rNorm = Math.max(0, (1 - Math.pow(prog, 1.55)) * 0.85);
        const rx = cx + Math.cos(c.angle) * this.w * 0.56 * rNorm;
        const ry = cy + Math.sin(c.angle) * this.h * 0.34 * rNorm;
        c.x = rx;
        c.y = ry;
        c.alpha = prog >= 1 ? Math.max(0, 1 - (localT - convergeTime) * 6) : Math.min(1, prog * 3);
        c.trail.push({ x: rx, y: ry });
        if (c.trail.length > 14) c.trail.shift();
      }

      // Timeline Choreography
      if (this.isFakeout) {
        if (this.fakeoutPhase === 0 && this.elapsed >= 0.56) {
          this.fakeoutPhase = 1;
          this.displayRarity = 'R';
          this.flash = 0.42;
          this.flashColor = '#38BDF8';
          this.rings.push({ x: cx, y: cy, r: 12, maxR: this.w * 0.65, color: '#38BDF8', life: 0.45, maxLife: 0.45 });
          this.onFakeoutCue?.();
        }
        if (this.fakeoutPhase === 1 && this.elapsed >= 1.12) {
          this.fakeoutPhase = 2;
          this.displayRarity = this.targetRarity;
          const tPal = VFX_PALETTES[this.targetRarity] || VFX_PALETTES.UR;
          this.shake = 18;
          this.flash = 0.88;
          this.flashColor = tPal.c2;
          this._spawnCrackAndShards();
          this._spawnBurstSparks(cx, cy, tPal, 90);
          this.rings.push({ x: cx, y: cy, r: 10, maxR: this.h * 0.72, color: tPal.c1, life: 0.62, maxLife: 0.62 });
          this.rings.push({ x: cx, y: cy, r: 10, maxR: this.h * 0.52, color: tPal.c2, life: 0.48, maxLife: 0.48 });
          this.burstTriggered = true;
          this.onCrackCue?.();
          this.onBurst?.();
        }
        if (!this.completed && this.elapsed >= 1.92) {
          this.completed = true;
          this.onComplete?.();
        }
      } else {
        if (!this.burstTriggered && this.elapsed >= 0.72) {
          this.burstTriggered = true;
          this.displayRarity = this.targetRarity;
          const tPal = VFX_PALETTES[this.targetRarity] || VFX_PALETTES.R;
          this.shake = this.targetRarity === 'UR' ? 14 : (this.targetRarity === 'SSR' ? 10 : 5);
          this.flash = this.targetRarity === 'UR' ? 0.92 : (this.targetRarity === 'SSR' ? 0.78 : 0.46);
          this.flashColor = tPal.c2;
          this._spawnBurstSparks(cx, cy, tPal, this.targetRarity === 'UR' ? 92 : (this.targetRarity === 'SSR' ? 72 : 42));
          this.rings.push({ x: cx, y: cy, r: 12, maxR: this.h * 0.68, color: tPal.c1, life: 0.56, maxLife: 0.56 });
          this.rings.push({ x: cx, y: cy, r: 10, maxR: this.h * 0.46, color: tPal.c2, life: 0.42, maxLife: 0.42 });
          this.onBurst?.();
        }
        if (!this.completed && this.elapsed >= 1.38) {
          this.completed = true;
          this.onComplete?.();
        }
      }
    } else {
      // Gentle ambient drift + rising rarity embers
      for (const s of this.stars) {
        s.twinkle += dt * 2.5;
        s.ang += dt * 0.03 * s.speed;
      }
      if (
        this.sparks.length < 44 &&
        Math.random() < (this.displayRarity === 'UR' || this.displayRarity === 'SSR' ? 0.48 : 0.24)
      ) {
        const col = pal.prism
          ? `hsl(${Math.floor((this.elapsed * 90 + Math.random() * 140) % 360)}, 95%, 72%)`
          : (Math.random() < 0.4 ? pal.c2 : pal.c1);
        this.sparks.push({
          x: Math.random() * this.w,
          y: this.h + 8,
          vx: (Math.random() - 0.5) * 26,
          vy: -(36 + Math.random() * 64),
          size: 1.4 + Math.random() * 2.4,
          color: col,
          streak: false,
          life: 1.8 + Math.random() * 1.4,
          maxLife: 3.2,
        });
      }
    }

    // Update rings, sparks & flying glass shards
    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].life -= dt;
      if (this.rings[i].life <= 0) this.rings.splice(i, 1);
    }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const p = this.sparks[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.sparks.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.streak) {
        p.vx *= 0.94;
        p.vy *= 0.94;
      }
    }
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const sh = this.shards[i];
      sh.life -= dt;
      if (sh.life <= 0) {
        this.shards.splice(i, 1);
        continue;
      }
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      sh.vy += 420 * dt;
      sh.rot += sh.vrot * dt;
    }
  }

  private _render(): void {
    const ctx = this.ctx;
    if (!ctx) return;

    const W = this.w;
    const H = this.h;
    const cx = W * 0.5;
    const cy = this.mode === 'warp' ? H * 0.46 : H * 0.34;
    const pal = VFX_PALETTES[this.displayRarity] || VFX_PALETTES.R;

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Camera shake during shatter/burst
    if (this.shake > 0.3) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    // 1. Deep Cosmic Backdrop
    const bgGrad = ctx.createRadialGradient(cx, cy, 18, cx, cy, Math.max(W, H) * 0.85);
    bgGrad.addColorStop(0, `${pal.c1}${this.mode === 'warp' ? '33' : '24'}`);
    bgGrad.addColorStop(0.45, pal.bg);
    bgGrad.addColorStop(1, '#02040B');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(-20, -20, W + 40, H + 40);

    // 2. Rotating Volumetric Celestial God-Rays
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalCompositeOperation = 'lighter';
    const rayAlpha = this.mode === 'warp'
      ? (this.burstTriggered ? 0.34 : 0.14)
      : (this.displayRarity === 'UR' || this.displayRarity === 'SSR' ? 0.15 : 0.08);
    const rayLen = Math.max(W, H) * 0.85;
    for (let i = 0; i < pal.rays; i++) {
      const a = (Math.PI * 2 * i) / pal.rays + this.elapsed * (i % 2 === 0 ? 0.22 : -0.14);
      const spread = i % 3 === 0 ? 0.085 : 0.042;
      const col = pal.prism
        ? `hsl(${(i * 28 + this.elapsed * 85) % 360}, 95%, 68%)`
        : (i % 2 === 0 ? pal.c1 : pal.c2);
      const rg = ctx.createLinearGradient(0, 0, Math.cos(a) * rayLen, Math.sin(a) * rayLen);
      rg.addColorStop(0, col);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = rayAlpha * (0.6 + 0.4 * Math.sin(this.elapsed * 3 + i));
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a - spread) * rayLen, Math.sin(a - spread) * rayLen);
      ctx.lineTo(Math.cos(a + spread) * rayLen, Math.sin(a + spread) * rayLen);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 3. 3D Perspective Warp Stars
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const s of this.stars) {
      const r = s.dist * Math.max(W, H) * 0.62;
      const sx = cx + Math.cos(s.ang) * r;
      const sy = cy + Math.sin(s.ang) * r;
      const tw = 0.45 + 0.55 * Math.sin(s.twinkle);
      ctx.globalAlpha = Math.min(1, tw * (this.mode === 'warp' ? 0.85 : 0.52));
      ctx.strokeStyle = pal.prism ? `hsl(${(s.hue + this.elapsed * 60) % 360}, 92%, 78%)` : pal.c2;
      ctx.fillStyle = ctx.strokeStyle;
      if (this.mode === 'warp') {
        const len = (this.burstTriggered ? 28 : 14) * s.dist;
        ctx.lineWidth = s.size * 0.85;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - Math.cos(s.ang) * len, sy - Math.sin(s.ang) * len);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(sx, sy, s.size * 0.75, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // 4. Warp Center Sacred Astrolabe & Spiraling Comets
    if (this.mode === 'warp') {
      // Spiraling Starlight Comets
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const c of this.comets) {
        if (c.alpha <= 0.02 || c.trail.length < 2) continue;
        const cCol = pal.prism ? `hsl(${(c.hueOffset + this.elapsed * 160) % 360}, 95%, 72%)` : pal.c1;
        for (let k = 1; k < c.trail.length; k++) {
          const t0 = c.trail[k - 1];
          const t1 = c.trail[k];
          const frac = k / c.trail.length;
          ctx.strokeStyle = frac > 0.75 ? '#FFFFFF' : cCol;
          ctx.globalAlpha = frac * c.alpha * 0.85;
          ctx.lineWidth = 1.5 + frac * 4.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(t0.x, t0.y);
          ctx.lineTo(t1.x, t1.y);
          ctx.stroke();
        }
        // Comet head flare
        const hg = ctx.createRadialGradient(c.x, c.y, 1, c.x, c.y, 16);
        hg.addColorStop(0, '#FFFFFF');
        hg.addColorStop(0.45, cCol);
        hg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = c.alpha;
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(c.x, c.y, 16, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Central Rotating Sacred Astrolabe + Singularity Prism
      ctx.save();
      ctx.translate(cx, cy);
      ctx.globalCompositeOperation = 'lighter';
      const coreScale = this.burstTriggered
        ? 1.45 + Math.min(1.6, (this.elapsed - 0.7) * 2.2)
        : 0.75 + Math.min(0.45, this.elapsed * 0.65);

      // Outer magic mandala rings
      ctx.save();
      ctx.rotate(this.elapsed * 1.45);
      ctx.strokeStyle = pal.c1;
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = 2;
      ctx.setLineDash([16, 8, 4, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, 88 * coreScale, 0, Math.PI * 2);
      ctx.stroke();

      // Inscribed 8-point sacred star polygon
      ctx.setLineDash([]);
      ctx.lineWidth = 1.4;
      ctx.globalAlpha = 0.55;
      for (let sq = 0; sq < 2; sq++) {
        ctx.rotate(Math.PI / 4);
        const s = 54 * coreScale;
        ctx.strokeRect(-s, -s, s * 2, s * 2);
      }
      ctx.restore();

      ctx.save();
      ctx.rotate(-this.elapsed * 2.2);
      ctx.strokeStyle = pal.c2;
      ctx.globalAlpha = 0.8;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, 62 * coreScale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Central prismatic star flare (cross lens flare)
      const flareR = (this.burstTriggered ? 165 : 74) * coreScale;
      const cg = ctx.createRadialGradient(0, 0, 2, 0, 0, flareR);
      cg.addColorStop(0, '#FFFFFF');
      cg.addColorStop(0.28, pal.c2);
      cg.addColorStop(0.62, `${pal.c1}88`);
      cg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(0, 0, flareR, 0, Math.PI * 2);
      ctx.fill();

      // Razor-sharp horizontal + vertical anime star glint
      const glintW = (this.burstTriggered ? W * 0.95 : 150) * coreScale;
      ctx.fillStyle = '#FFFFFF';
      ctx.globalAlpha = this.burstTriggered ? 0.95 : 0.78;
      ctx.beginPath();
      ctx.ellipse(0, 0, glintW * 0.5, 3.2 * coreScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, 0, 3.2 * coreScale, glintW * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Spiderweb Glass Shatter Cracks + Tumbling Shards (Fakeout Moment!)
      if (this.cracks.length) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.8;
        ctx.globalAlpha = Math.max(0, 1 - Math.max(0, this.elapsed - 1.12) * 1.4);
        for (const pts of this.cracks) {
          ctx.beginPath();
          pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
          ctx.stroke();
        }
        ctx.restore();
      }
      if (this.shards.length) {
        ctx.save();
        for (const sh of this.shards) {
          ctx.save();
          ctx.translate(sh.x, sh.y);
          ctx.rotate(sh.rot);
          ctx.globalAlpha = Math.max(0, sh.life / sh.maxLife);
          ctx.fillStyle = pal.prism ? '#E0F2FE' : pal.c2;
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(0, -sh.size);
          ctx.lineTo(sh.size * 0.65, sh.size * 0.45);
          ctx.lineTo(-sh.size * 0.55, sh.size * 0.7);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }
    }

    // 5. Expanding Shockwave Rings & Sparks
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const rg of this.rings) {
      const prog = 1 - rg.life / rg.maxLife;
      const curR = rg.r + (rg.maxR - rg.r) * (1 - Math.pow(1 - prog, 3));
      ctx.strokeStyle = rg.color;
      ctx.globalAlpha = Math.max(0, (1 - prog) * 0.9);
      ctx.lineWidth = 2 + (1 - prog) * 8;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, curR, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const p of this.sparks) {
      const a = Math.max(0, Math.min(1, p.life / (p.maxLife * 0.5)));
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.strokeStyle = p.color;
      if (p.streak) {
        ctx.lineWidth = p.size * 0.85;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // 6. Full-screen Prism / Gold Flash Wash
    if (this.flash > 0.01) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.85, this.flash);
      ctx.fillStyle = this.flashColor;
      ctx.fillRect(-20, -20, W + 40, H + 40);
      ctx.restore();
    }

    ctx.restore();
  }
}
