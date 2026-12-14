import { battleController } from '@/store/battleController';

let safeTopProbeEl: HTMLDivElement | null = null;

function readEnvSafeAreaTop(): number {
  if (!document.body) return 0;
  if (!safeTopProbeEl) {
    safeTopProbeEl = document.createElement('div');
    safeTopProbeEl.style.cssText =
      'position:fixed;top:0;left:0;width:0;height:0;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top, 0px);';
    document.body.appendChild(safeTopProbeEl);
  }
  const px = parseFloat(getComputedStyle(safeTopProbeEl).paddingTop);
  return Number.isFinite(px) && px > 0 ? px : 0;
}

export function isMobileControlEnv(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isMobile =
    /Android|iPhone|iPad|iPod|Mobile|HarmonyOS|OpenHarmony/i.test(ua) ||
    (Boolean(window.matchMedia?.('(pointer: coarse)').matches) && window.innerHeight >= window.innerWidth);
  const forcePreview = /(?:^\?|&)biliapp=1(?:&|$)/.test(location.search || '');
  return isMobile || forcePreview;
}

export function applyHostSafeTop(shellScale = 1): void {
  const ua = navigator.userAgent || '';
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  const isMobile =
    /Android|iPhone|iPad|iPod|Mobile|HarmonyOS|OpenHarmony/i.test(ua) ||
    (Boolean(window.matchMedia?.('(pointer: coarse)').matches) && window.innerHeight >= window.innerWidth);
  const isBiliApp =
    /BiliApp|Bilibili|BiliComic|mobi_app\/|Buvid\//i.test(ua) ||
    Boolean(window.biliBridge || window.biliApp);
  const isInAppWebView =
    /;\s*wv\)/i.test(ua) ||
    (isIOS && /AppleWebKit/i.test(ua) && !/Safari\/|CriOS|FxiOS|EdgiOS/i.test(ua));
  const hostStr = `${location.hostname || ''} ${document.referrer || ''}`;
  const isBiliHost =
    /(?:bilibili\.com|hdslb\.com|biligame\.com)/i.test(hostStr) ||
    Boolean(window.biliToy || window.studio?.sdk?.toy);
  const forcePreview = /(?:^\?|&)biliapp=1(?:&|$)/.test(location.search || '');

  const realSafeTop = readEnvSafeAreaTop();
  const safeScale = Number.isFinite(shellScale) && shellScale > 0 ? shellScale : 1;
  const needsBiliCapsuleClearance = forcePreview || (isMobile && (isBiliApp || (isInAppWebView && isBiliHost)));

  let hostTopPx = realSafeTop;
  if (needsBiliCapsuleClearance) {
    const statusBarH = Math.max(realSafeTop, isIOS ? 47 : 38);
    const capsuleH = realSafeTop >= 74 ? 0 : 42;
    hostTopPx = statusBarH + capsuleH;
  }

  const scaledPx = Math.round(hostTopPx / safeScale);
  const statusOnlyPx = needsBiliCapsuleClearance
    ? Math.round(Math.max(realSafeTop, isIOS ? 47 : 38) / safeScale)
    : Math.round(realSafeTop / safeScale);

  document.documentElement.style.setProperty('--host-safe-top', `${scaledPx}px`);
  document.documentElement.style.setProperty('--host-status-top', `${statusOnlyPx}px`);
  const isMobileControl = isMobile || forcePreview;
  document.documentElement.classList.toggle('is-bili-mobile', needsBiliCapsuleClearance);
  document.documentElement.classList.toggle('is-desktop-mouse', !isMobileControl);
}

export function fitCabinetViewport(shell: HTMLElement | null): void {
  if (!shell) return;
  const vw = Math.round(window.visualViewport?.width || window.innerWidth);
  const vh = Math.round(window.visualViewport?.height || window.innerHeight);
  const isPortrait = vh >= vw;
  let shellScale = 1;

  if (isPortrait && vw > 520) {
    const baseW = 430;
    shellScale = vw / baseW;
    shell.style.width = `${baseW}px`;
    shell.style.height = `${Math.ceil(vh / shellScale)}px`;
    shell.style.maxWidth = 'none';
    shell.style.margin = '0';
    shell.style.transform = `scale(${shellScale})`;
  } else if (isPortrait) {
    shell.style.width = '100%';
    shell.style.height = `${vh}px`;
    shell.style.maxWidth = 'none';
    shell.style.margin = '0';
    shell.style.transform = 'none';
  } else {
    const cabW = Math.min(470, Math.round(vh * 0.57), Math.round(vw * 0.94));
    shell.style.width = `${cabW}px`;
    shell.style.height = `${vh}px`;
    shell.style.maxWidth = `${cabW}px`;
    shell.style.margin = '0 auto';
    shell.style.transform = 'none';
  }
  applyHostSafeTop(shellScale);
  battleController.getEngine()?.resize();
}

export function installCanvasRoundRectPolyfill(): void {
  if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
    (CanvasRenderingContext2D.prototype as any).roundRect = function (
      this: CanvasRenderingContext2D,
      x: number,
      y: number,
      w: number,
      h: number,
      radii: number | number[] = 0
    ) {
      const r = Math.min(
        typeof radii === 'number' ? radii : Array.isArray(radii) ? radii[0] || 0 : 0,
        Math.abs(w) / 2,
        Math.abs(h) / 2
      );
      this.moveTo(x + r, y);
      this.arcTo(x + w, y, x + w, y + h, r);
      this.arcTo(x + w, y + h, x, y + h, r);
      this.arcTo(x, y + h, x, y, r);
      this.arcTo(x, y, x + w, y, r);
      this.closePath();
      return this;
    };
  }
}
