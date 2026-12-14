/**
 * Celebratory Silk Ribbon & Metallic Confetti Canvas Controller.
 * Encapsulates the full-screen celebratory confetti overlay (twin side cannons
 * + top ribbon shower) without module-level mutable state.
 */

export type ConfettiIntensity = 'normal' | 'big' | 'mega';

type ConfettiKind = 'ribbon' | 'foil' | 'star';

interface ConfettiParticle {
  kind: ConfettiKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  drag: number;
  w: number;
  h: number;
  rot: number;
  vRot: number;
  flip: number;
  vFlip: number;
  swayPhase: number;
  swayFreq: number;
  swayAmp: number;
  color: string;
  color2: string;
  age: number;
  life: number;
}

export interface ConfettiControllerOptions {
  container?: HTMLElement | null;
  anchorEl?: HTMLElement | null;
}

const CONFETTI_PALETTE = [
  '#FACC15',
  '#FEF08A',
  '#38BDF8',
  '#F472B6',
  '#C084FC',
  '#34D399',
  '#FB7185',
  '#FFFFFF',
] as const;

export class ConfettiController {
  private readonly container: HTMLElement | null;
  private readonly anchorEl: HTMLElement | null;
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private particles: ConfettiParticle[] = [];
  private rafId = 0;
  private lastTs = 0;
  private w = 0;
  private h = 0;
  private dpr = 1;
  private timers: number[] = [];
  private destroyed = false;

  constructor(options: ConfettiControllerOptions = {}) {
    this.container = options.container ?? null;
    this.anchorEl = options.anchorEl ?? null;
  }

  private ensureCanvas(): CanvasRenderingContext2D | null {
    if (this.destroyed || typeof document === 'undefined') return null;

    if (!this.canvas) {
      const c = document.createElement('canvas');
      c.id = 'rewardConfettiCanvas';
      c.className = 'reward-confetti-canvas';
      c.setAttribute('aria-hidden', 'true');
      (this.container ?? document.body).appendChild(c);
      this.canvas = c;
      this.ctx = c.getContext('2d');
    }

    const w = Math.max(320, window.innerWidth || 360);
    const h = Math.max(480, window.innerHeight || 728);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (this.w !== w || this.h !== h || this.dpr !== dpr) {
      this.w = w;
      this.h = h;
      this.dpr = dpr;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
    }
    this.canvas.style.display = 'block';
    return this.ctx;
  }

  private spawnWave(scale: 'normal' | 'big'): void {
    const shellEl =
      this.anchorEl ||
      document.getElementById('cabinetShell') ||
      document.querySelector<HTMLElement>('.cabinet-shell') ||
      document.body;
    const rect =
      shellEl && typeof shellEl.getBoundingClientRect === 'function'
        ? shellEl.getBoundingClientRect()
        : { left: 0, right: this.w, top: 0, bottom: this.h, width: this.w, height: this.h };

    const leftX = Math.max(12, rect.left + 14);
    const rightX = Math.min(this.w - 12, rect.right - 14);
    const midX = (leftX + rightX) * 0.5;
    const spanW = Math.max(260, rightX - leftX);
    const launchY = Math.min(this.h - 24, rect.top + rect.height * 0.78);
    const isGrand = scale === 'big';

    const pushParticle = (x: number, y: number, vx: number, vy: number, kind: ConfettiKind): void => {
      const color = CONFETTI_PALETTE[Math.floor(Math.random() * CONFETTI_PALETTE.length)];
      const color2 = CONFETTI_PALETTE[Math.floor(Math.random() * CONFETTI_PALETTE.length)];
      this.particles.push({
        kind,
        x,
        y,
        vx,
        vy,
        gravity: kind === 'ribbon' ? (240 + Math.random() * 140) : (320 + Math.random() * 190),
        drag: kind === 'ribbon' ? 0.986 : 0.982,
        w: kind === 'ribbon'
          ? (5.5 + Math.random() * 4.5)
          : (kind === 'star' ? (7 + Math.random() * 5) : (7 + Math.random() * 5.5)),
        h: kind === 'ribbon'
          ? (18 + Math.random() * 14)
          : (kind === 'star' ? (7 + Math.random() * 5) : (10 + Math.random() * 6)),
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * (kind === 'ribbon' ? 5.2 : 9.5),
        flip: Math.random() * Math.PI * 2,
        vFlip: 4.5 + Math.random() * 7.5,
        swayPhase: Math.random() * Math.PI * 2,
        swayFreq: 2.2 + Math.random() * 2.8,
        swayAmp: kind === 'ribbon' ? (28 + Math.random() * 34) : (14 + Math.random() * 18),
        color,
        color2,
        age: 0,
        life: (isGrand ? 2.8 : 2.35) + Math.random() * 0.95,
      });
    };

    // 1. Twin side party-popper cannons firing diagonally inward & upward
    const sideCount = isGrand ? 36 : 26;
    for (let side = 0; side < 2; side++) {
      const ox = side === 0 ? leftX : rightX;
      const dir = side === 0 ? 1 : -1;
      for (let i = 0; i < sideCount; i++) {
        const spread = Math.random();
        const angle = -Math.PI * 0.44 + dir * (0.14 + spread * 0.56);
        const speed = (520 + Math.random() * 460) * (isGrand ? 1.08 : 1);
        const r = Math.random();
        const kind: ConfettiKind = r < 0.52 ? 'ribbon' : (r < 0.86 ? 'foil' : 'star');
        pushParticle(
          ox + dir * (Math.random() * 12),
          launchY + (Math.random() - 0.5) * 32,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed,
          kind
        );
      }
    }

    // 2. Top celebratory ribbon shower drifting across the viewport
    const topCount = isGrand ? 42 : 28;
    for (let i = 0; i < topCount; i++) {
      const r = Math.random();
      const kind: ConfettiKind = r < 0.62 ? 'ribbon' : (r < 0.9 ? 'foil' : 'star');
      pushParticle(
        midX + (Math.random() - 0.5) * spanW * 0.96,
        Math.max(0, rect.top - 10) - Math.random() * 70,
        (Math.random() - 0.5) * 140,
        90 + Math.random() * 220,
        kind
      );
    }
  }

  burst(intensity: ConfettiIntensity = 'normal'): void {
    if (this.destroyed) return;
    if (!this.ensureCanvas()) return;

    this.spawnWave(intensity === 'normal' ? 'normal' : 'big');
    if (intensity === 'mega') {
      const timerId = window.setTimeout(() => {
        this.timers = this.timers.filter((id) => id !== timerId);
        if (this.destroyed) return;
        if (!this.ensureCanvas()) return;
        this.spawnWave('normal');
        this.ensureLoop();
      }, 280);
      this.timers.push(timerId);
    }

    this.ensureLoop();
  }

  private ensureLoop(): void {
    if (!this.rafId && !this.destroyed) {
      this.lastTs = 0;
      this.rafId = window.requestAnimationFrame(this.step);
    }
  }

  private readonly step = (ts: number): void => {
    const ctx = this.ctx;
    const canvas = this.canvas;
    if (!ctx || !canvas || !this.particles.length) {
      this.rafId = 0;
      if (ctx && canvas) ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (canvas) canvas.style.display = 'none';
      return;
    }

    const dt = this.lastTs ? Math.min(0.04, Math.max(0.008, (ts - this.lastTs) / 1000)) : 0.016;
    this.lastTs = ts;

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);

    const list = this.particles;
    const maxY = this.h + 48;
    let writeIdx = 0;

    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      p.age += dt;
      if (p.age >= p.life || p.y > maxY) continue;

      const dragPow = Math.pow(p.drag, dt * 60);
      p.vx *= dragPow;
      p.vy = p.vy * dragPow + p.gravity * dt;
      p.swayPhase += p.swayFreq * dt;
      p.x += (p.vx + Math.sin(p.swayPhase) * p.swayAmp) * dt;
      p.y += p.vy * dt;
      p.rot += p.vRot * dt;
      p.flip += p.vFlip * dt;

      const fadeStart = p.life * 0.68;
      const alpha = p.age > fadeStart
        ? Math.max(0, 1 - (p.age - fadeStart) / Math.max(0.1, p.life - fadeStart))
        : Math.min(1, p.age / 0.08);
      const flipCos = Math.cos(p.flip);
      const scaleX = Math.max(0.18, Math.abs(flipCos));

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);

      if (p.kind === 'ribbon') {
        // Twisting S-curve silk streamer
        const bend = Math.sin(p.flip * 1.15) * p.w * 0.72;
        ctx.fillStyle = flipCos >= 0 ? p.color : p.color2;
        ctx.beginPath();
        ctx.moveTo(-p.w * 0.5 * scaleX, -p.h * 0.5);
        ctx.quadraticCurveTo(bend, 0, -p.w * 0.45 * scaleX, p.h * 0.5);
        ctx.lineTo(p.w * 0.45 * scaleX, p.h * 0.5);
        ctx.quadraticCurveTo(bend + p.w * 0.85 * scaleX, 0, p.w * 0.5 * scaleX, -p.h * 0.5);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === 'star') {
        const rOuter = p.w * 0.56;
        const rInner = rOuter * 0.34;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const rad = k % 2 === 0 ? rOuter : rInner;
          const a = (k * Math.PI) / 4;
          const sx = Math.cos(a) * rad;
          const sy = Math.sin(a) * rad;
          if (k === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.scale(scaleX, 1);
        ctx.fillStyle = flipCos >= 0 ? p.color : p.color2;
        ctx.fillRect(-p.w * 0.5, -p.h * 0.5, p.w, p.h);
      }

      ctx.restore();
      list[writeIdx++] = p;
    }

    list.length = writeIdx;
    if (list.length > 0) {
      this.rafId = window.requestAnimationFrame(this.step);
    } else {
      this.rafId = 0;
      ctx.clearRect(0, 0, this.w, this.h);
      canvas.style.display = 'none';
    }
  };

  destroy(): void {
    this.destroyed = true;
    if (this.rafId) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    for (const id of this.timers) {
      window.clearTimeout(id);
    }
    this.timers = [];
    this.particles = [];
    if (this.canvas) {
      this.canvas.remove();
      this.canvas = null;
    }
    this.ctx = null;
  }
}
