import type { BattleEngineHost } from './types';

const MOVEMENT_KEY_CODES = new Set<string>([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
]);

/**
 * Releases any active pointer capture and resets pointer, tap-tracking, and keyboard input state.
 */
export function clearActiveInputs(eng: BattleEngineHost): void {
  if (
    eng.pointer?.active &&
    eng.pointer.id != null &&
    typeof eng.canvas?.releasePointerCapture === 'function'
  ) {
    try {
      if (eng.canvas.hasPointerCapture?.(eng.pointer.id)) {
        eng.canvas.releasePointerCapture(eng.pointer.id);
      }
    } catch {
      // Ignore pointer capture release errors on detached or already-released pointers
    }
  }
  if (eng.pointer) {
    eng.pointer.active = false;
    eng.pointer.id = null;
  }
  if (eng._tapTrack) {
    eng._tapTrack.downTime = 0;
    eng._tapTrack.lastTapTime = 0;
    eng._tapTrack.maxMove = 0;
  }
  eng.keys?.clear();
}

/**
 * Binds all window, document, and canvas input listeners for the battle engine.
 * Returns an idempotent `unbind()` cleanup function that removes every listener so unmount leaks zero handlers.
 */
export function bindEngineInputs(eng: BattleEngineHost): () => void {
  const canvas = eng.canvas;

  const onResize = (): void => {
    eng.resize();
  };

  const onBlur = (): void => {
    eng._clearActiveInputs();
  };

  const onVisibility = (): void => {
    if (document.hidden) {
      eng._clearActiveInputs();
      if (eng.running && !eng.paused && !eng.defeatSeq && !eng.victorySeq) {
        eng.cb.onAutoPause?.();
      }
    }
  };

  const onKeyDown = (e: KeyboardEvent): void => {
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable)
    ) {
      return;
    }
    if (!eng.running || eng.paused || eng.defeatSeq || eng.victorySeq) return;
    if (MOVEMENT_KEY_CODES.has(e.code)) {
      eng.keys.add(e.code);
    }
    if (e.code === 'Space') {
      e.preventDefault();
      eng.triggerUltimate();
    }
  };

  const onKeyUp = (e: KeyboardEvent): void => {
    eng.keys.delete(e.code);
  };

  const onContextMenu = (e: MouseEvent): void => {
    if (eng.running) e.preventDefault();
  };

  const onPointerDown = (e: PointerEvent): void => {
    if (!eng.running || eng.paused || Boolean(eng.defeatSeq || eng.victorySeq)) return;
    // PC Right-Click: instant EX Ultimate release even mid-drag without interrupting Left-Click drag!
    if (e.pointerType === 'mouse' && e.button === 2) {
      e.preventDefault();
      if (eng.ultCharge >= 100) eng.triggerUltimate();
      return;
    }
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    // Preserve primary drag finger if a second finger touches down (and allow instant 2-finger EX release when full!)
    if (eng.pointer.active && eng.pointer.id !== e.pointerId) {
      if (eng.ultCharge >= 100) eng.triggerUltimate();
      return;
    }
    eng._refreshLayoutCache();
    const r = eng._canvasRect || canvas.getBoundingClientRect();
    const nx = (e.clientX - r.left) * (eng.w / Math.max(1, r.width));
    const ny = (e.clientY - r.top) * (eng.h / Math.max(1, r.height));
    const now = performance.now();
    const tt = eng._tapTrack;

    // Double-tap / double-click anywhere on battlefield triggers EX Ultimate immediately when ready!
    if (tt && eng.ultCharge >= 100 && tt.lastTapTime > 0 && now - tt.lastTapTime <= 340) {
      if (Math.hypot(nx - tt.lastTapX, ny - tt.lastTapY) <= 84) {
        tt.lastTapTime = 0;
        tt.downTime = 0;
        tt.maxMove = 999;
        eng.triggerUltimate();
      }
    }

    if (tt && tt.maxMove !== 999) {
      tt.downTime = now;
      tt.downX = nx;
      tt.downY = ny;
      tt.maxMove = 0;
    }

    eng.pointer.active = true;
    eng.pointer.id = e.pointerId;
    eng.pointer.isMouse = e.pointerType !== 'touch';
    eng.pointer.dragged = false;
    eng.pointer.lastX = nx;
    eng.pointer.lastY = ny;
    if (typeof canvas.setPointerCapture === 'function') {
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failure on detached or synthetic pointers
      }
    }
  };

  const onPointerMove = (e: PointerEvent): void => {
    if (
      !eng.pointer.active ||
      e.pointerId !== eng.pointer.id ||
      !eng.running ||
      eng.paused ||
      Boolean(eng.defeatSeq || eng.victorySeq)
    ) {
      return;
    }
    if (eng.pointer.isMouse && typeof e.buttons === 'number' && (e.buttons & 1) === 0) {
      eng.pointer.active = false;
      eng.pointer.id = null;
      return;
    }
    const r = eng._canvasRect || (eng._canvasRect = canvas.getBoundingClientRect());
    const nx = (e.clientX - r.left) * (eng.w / Math.max(1, r.width));
    const ny = (e.clientY - r.top) * (eng.h / Math.max(1, r.height));
    const dx = nx - eng.pointer.lastX;
    const dy = ny - eng.pointer.lastY;
    eng.pointer.lastX = nx;
    eng.pointer.lastY = ny;
    if (eng._tapTrack && eng._tapTrack.downTime > 0) {
      const dist = Math.hypot(nx - eng._tapTrack.downX, ny - eng._tapTrack.downY);
      if (dist > eng._tapTrack.maxMove) eng._tapTrack.maxMove = dist;
      if (dist > 1.5) eng.pointer.dragged = true;
    } else {
      eng.pointer.dragged = true;
    }
    if (eng.player) {
      if (eng.pointer.isMouse) {
        // PC mouse/pen: direct 1:1 cursor tracking (zero deadzone, zero drift, instant lock!)
        eng.player.x = eng._clampX(nx);
        eng.player.y = eng._clampY(ny);
      } else {
        // Mobile touch: smooth relative offset drag so finger never covers protagonist hitbox
        eng.player.x = eng._clampX(eng.player.x + dx * 1.2);
        eng.player.y = eng._clampY(eng.player.y + dy * 1.2);
      }
      eng.player.tilt = Math.max(-0.24, Math.min(0.24, dx * 0.025));
    }
  };

  const stopPtr = (e: PointerEvent): void => {
    if (
      e.type === 'pointerup' &&
      eng.pointer.isMouse &&
      typeof e.button === 'number' &&
      e.button !== 0
    ) {
      return;
    }
    if (e.pointerId === eng.pointer.id) {
      const tt = eng._tapTrack;
      if (tt && e.type === 'pointerup' && tt.downTime > 0) {
        const dtMs = performance.now() - tt.downTime;
        if (dtMs <= 260 && tt.maxMove <= 28) {
          tt.lastTapTime = performance.now();
          tt.lastTapX = eng.pointer.lastX;
          tt.lastTapY = eng.pointer.lastY;
        } else {
          tt.lastTapTime = 0;
        }
      }
      if (tt) {
        tt.downTime = 0;
        tt.maxMove = 0;
      }
      eng.pointer.active = false;
      eng.pointer.id = null;
    }
  };

  window.addEventListener('resize', onResize);
  window.addEventListener('blur', onBlur);
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('contextmenu', onContextMenu);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerup', stopPtr);
  window.addEventListener('pointercancel', stopPtr);
  canvas.addEventListener('lostpointercapture', stopPtr);

  let unbound = false;
  return () => {
    if (unbound) return;
    unbound = true;
    window.removeEventListener('resize', onResize);
    window.removeEventListener('blur', onBlur);
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    canvas.removeEventListener('contextmenu', onContextMenu);
    canvas.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', stopPtr);
    window.removeEventListener('pointercancel', stopPtr);
    canvas.removeEventListener('lostpointercapture', stopPtr);
    clearActiveInputs(eng);
  };
}
