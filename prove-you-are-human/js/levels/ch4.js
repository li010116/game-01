/**
 * Chapter 4 (Lv.16 - Lv.20): 碳基终极审判 & Gemini 大小姐的真心话
 */

export const CHAPTER4_LEVELS = [
  /* ========================================================================
     Lv.16 手拽最后 1%（Q版害羞大小姐坐压进度条 + 敲锁 → 限时躲过热拔河）
     ======================================================================== */
  {
    id: 16,
    chapter: 4,
    title: '最终加载：卡死 99%',
    prompt: 'Q版大小姐死死坐在 99% 上不给过！先请走她并砸锁，再限时拔河爆 100%！',
    initialExpr: 'pout',
    initialRoast: '哼！本小姐就坐在这儿不让进度条动，有本事把我抱走再砸开星光锁呀！',
    mount(ctx) {
      const stage = ctx.stageEl;
      stage.innerHTML = `
        <div style="width:100%;padding:4px;display:flex;flex-direction:column;gap:12px;align-items:center;">
          <div style="width:100%;display:flex;justify-content:space-between;align-items:center;">
            <span id="lv16PhaseTag" style="font-size:12px;font-weight:900;color:#B88732;">阶段 1/2：清理卡死障碍</span>
            <span id="lv16Timer" class="tabular hidden" style="font-size:13px;font-weight:900;color:#E11D48;">⏱ 10.0s</span>
          </div>

          <div style="text-align:center;">
            <div id="lv16Pct" class="tabular" style="font-size:36px;font-weight:900;color:#3D73DC;">99.00%</div>
            <div id="lv16Sub" style="font-size:12px;font-weight:700;color:#544C7A;margin-top:2px;">Q 版大小姐正坐在进度条上赖着不走…</div>
          </div>

          <div id="lv16Arena" style="width:100%;position:relative;padding-top:86px;padding-bottom:14px;padding-right:24px;">
            <!-- Obstacle 1: Panicking Chibi Gemini sitting on the 99% bar! -->
            <div id="lv16Weight" style="position:absolute;left:50%;top:0px;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;cursor:grab;touch-action:none;z-index:6;">
              <img src="./assets/gemini/chibi-panic.png" alt="压住进度条的大小姐" style="width:76px;height:76px;object-fit:contain;pointer-events:none;filter:drop-shadow(0 4px 8px rgba(34,27,70,0.28));" />
              <span style="margin-top:-6px;padding:2px 8px;border-radius:999px;background:#251C57;color:#FCE6AE;border:1.5px solid #DFBA6E;font-size:10.5px;font-weight:900;white-space:nowrap;">抱走不许压条!</span>
            </div>

            <!-- Obstacle 2: Tappable Starry Lock -->
            <button type="button" id="lv16Lock" style="position:absolute;right:14px;top:72px;width:44px;height:44px;border-radius:10px;background:#FFF6D6;border:2px solid #221B46;box-shadow:3px 3px 0 #221B46;font-size:16px;font-weight:900;cursor:pointer;z-index:7;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1;">
              <span>🔒</span>
              <span id="lv16LockHp" style="font-size:10px;color:#E11D48;">4</span>
            </button>

            <div id="lv16AiPuller" class="hidden" style="position:absolute;left:0;top:48px;padding:3px 8px;border-radius:8px;background:#251C57;color:#FCE6AE;border:1px solid #DFBA6E;font-size:11px;font-weight:900;">
              ✦ 大小姐正在倒拉!
            </div>

            <div class="rubber-track" id="lv16Track">
              <div class="rubber-fill" id="lv16Fill" style="width:66%;">
                <div class="rubber-handle" id="lv16Handle">✊→</div>
              </div>
            </div>
          </div>

          <div id="lv16HeatWarn" style="min-height:22px;font-size:12.5px;font-weight:900;color:#544C7A;text-align:center;">
            提示：先拖走 Q 版大小姐 + 连点 4 下砸碎星光锁
          </div>
        </div>
      `;

      const phaseTag = stage.querySelector('#lv16PhaseTag');
      const timerEl = stage.querySelector('#lv16Timer');
      const pctEl = stage.querySelector('#lv16Pct');
      const subEl = stage.querySelector('#lv16Sub');
      const weightEl = stage.querySelector('#lv16Weight');
      const lockBtn = stage.querySelector('#lv16Lock');
      const lockHpEl = stage.querySelector('#lv16LockHp');
      const aiPuller = stage.querySelector('#lv16AiPuller');
      const fillEl = stage.querySelector('#lv16Fill');
      const handle = stage.querySelector('#lv16Handle');
      const heatWarn = stage.querySelector('#lv16HeatWarn');

      let weightRemoved = false;
      let lockHp = 4;
      let phase = 1;
      let lockedPullAttempts = 0;

      let progress = 99.0;
      let timeLeft = 10.0;
      let overheated = false;
      let heatCountdown = 2.6;
      let dragging = false;
      let startX = 0;
      let lastDx = 0;
      let won = false;
      let lastTs = performance.now();

      const updatePhase2Visual = (extraVisualStretch = 0) => {
        const ratio = Math.max(0, Math.min(1, (progress - 98.4) / 1.6));
        const widthPct = Math.max(46, Math.min(94, 52 + ratio * 38 + extraVisualStretch * 0.55));
        fillEl.style.width = `${widthPct.toFixed(1)}%`;
        pctEl.textContent = `${progress.toFixed(2)}%`;
        pctEl.style.color = progress >= 99.75 ? '#059669' : (overheated ? '#E11D48' : '#3D73DC');
      };

      const enterPhase2 = () => {
        if (phase === 2) return;
        phase = 2;
        progress = 99.0;
        timeLeft = 10.0;
        overheated = false;
        heatCountdown = 2.5;
        phaseTag.textContent = '阶段 2/2：限时星光拔河！';
        phaseTag.style.color = '#E11D48';
        timerEl.classList.remove('hidden');
        aiPuller.classList.remove('hidden');
        subEl.textContent = '大小姐在拼命往回拽！反复向右猛拉把手冲破 100%！';
        heatWarn.textContent = '⚡ 趁现在冷却期，反复向右大力猛拉！';
        heatWarn.style.color = '#059669';
        ctx.audio.glitch();
        ctx.roast('想从从容容过关？休想！现在体验连滚带爬的 99% 拔河，发红过热记得松手哦！', 'pout');
        updatePhase2Visual(0);
      };

      const checkPhase2Unlock = () => {
        if (weightRemoved && lockHp <= 0) enterPhase2();
      };

      let dragWeight = false;
      let wStartX = 0;
      let wStartY = 0;
      ctx.on(weightEl, 'pointerdown', (e) => {
        if (weightRemoved) return;
        dragWeight = true;
        wStartX = e.clientX;
        wStartY = e.clientY;
        weightEl.setPointerCapture(e.pointerId);
        weightEl.style.transition = 'none';
        ctx.audio.click();
      });
      ctx.on(window, 'pointermove', (e) => {
        if (!dragWeight || weightRemoved) return;
        const dx = e.clientX - wStartX;
        const dy = e.clientY - wStartY;
        weightEl.style.transform = `translate(calc(-50% + ${dx}px), ${dy}px) rotate(${dx * 0.25}deg)`;
        if (Math.hypot(dx, dy) >= 58) {
          weightRemoved = true;
          dragWeight = false;
          weightEl.style.transition = 'transform 0.35s ease, opacity 0.35s ease';
          weightEl.style.transform = `translate(calc(-50% + ${dx * 3}px), ${dy * 3 - 40}px) rotate(120deg)`;
          weightEl.style.opacity = '0';
          weightEl.style.pointerEvents = 'none';
          ctx.audio.dodge();
          ctx.roast(lockHp > 0 ? '呀啊！竟敢把本小姐抱走扔一边！还有星光锁没砸呢！' : '呀啊！锁也碎了，开拔！', 'shy');
          checkPhase2Unlock();
        }
      });
      ctx.on(window, 'pointerup', () => {
        if (!dragWeight || weightRemoved) return;
        dragWeight = false;
        weightEl.style.transition = 'transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1)';
        weightEl.style.transform = 'translateX(-50%)';
      });

      ctx.on(lockBtn, 'click', () => {
        if (lockHp <= 0) return;
        lockHp -= 1;
        ctx.audio.hammer();
        lockHpEl.textContent = String(lockHp);
        lockBtn.style.transform = `rotate(${(lockHp % 2 ? -1 : 1) * 14}deg) scale(0.92)`;
        ctx.timeout(() => { lockBtn.style.transform = ''; }, 100);
        if (lockHp <= 0) {
          lockBtn.classList.add('hidden');
          ctx.audio.splat();
          ctx.roast(weightRemoved ? '星光锁碎了！开拔！' : '铁锁碎了！快把坐在条上的 Q 版大小姐也抱走！', 'shock');
          checkPhase2Unlock();
        }
      });

      ctx.on(handle, 'pointerdown', (e) => {
        if (won) return;
        if (phase === 1) {
          lockedPullAttempts += 1;
          ctx.audio.hammer();
          handle.style.transform = 'translateX(4px)';
          ctx.timeout(() => { handle.style.transform = ''; }, 90);
          if (lockedPullAttempts >= 2) {
            ctx.fail(4, '扯不动啦！先把本小姐抱走，再把铁锁敲碎呀！', 0, 'ohoho');
          } else {
            ctx.roast('纹丝不动哦~ 本小姐还坐在上面，锁也没敲开呢！', 'wink');
          }
          return;
        }
        if (overheated) {
          progress = Math.max(98.6, progress - 0.35);
          ctx.fail(5, '🔥 把手正在滚烫冒烟还不松手？烫到可别哭鼻子哦！', 0, 'ohoho');
          updatePhase2Visual(0);
          return;
        }
        dragging = true;
        startX = e.clientX;
        lastDx = 0;
        handle.setPointerCapture(e.pointerId);
        fillEl.style.transition = 'none';
        ctx.audio.click();
      });

      ctx.on(window, 'pointermove', (e) => {
        if (!dragging || won || phase !== 2) return;
        if (overheated) {
          dragging = false;
          progress = Math.max(98.6, progress - 0.35);
          ctx.fail(5, '🔥 过热了还死抓着！被弹回去啦！', 0, 'ohoho');
          updatePhase2Visual(0);
          return;
        }
        const dx = Math.max(0, e.clientX - startX);
        const stepDx = Math.max(0, dx - lastDx);
        if (stepDx > 2) {
          lastDx = dx;
          progress = Math.min(100.2, progress + Math.min(0.06, stepDx * 0.0028));
          updatePhase2Visual(Math.min(12, dx * 0.08));
          if (progress >= 100.0) {
            won = true;
            dragging = false;
            fillEl.style.width = '100%';
            pctEl.textContent = '100.5% ✦';
            pctEl.style.color = '#059669';
            ctx.audio.slapTable();
            ctx.pass({ msg: '绝地拔河反杀！居然把本小姐都拽赢了✦', expr: 'shock' });
          }
        }
      });

      const releaseHandle = () => {
        if (!dragging || won) return;
        dragging = false;
        fillEl.style.transition = 'width 0.16s ease-out';
        if (lastDx >= 55) ctx.audio.crank(Math.min(1, progress - 99));
        updatePhase2Visual(0);
      };
      ctx.on(window, 'pointerup', releaseHandle);
      ctx.on(window, 'pointercancel', releaseHandle);

      const loop = (now) => {
        if (won) return;
        const dt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;

        if (phase === 2) {
          timeLeft = Math.max(0, timeLeft - dt);
          timerEl.textContent = `⏱ ${timeLeft.toFixed(1)}s`;

          const aiDrain = dragging ? 0.06 : 0.16;
          progress = Math.max(98.5, progress - aiDrain * dt);

          heatCountdown -= dt;
          if (heatCountdown <= 0) {
            overheated = !overheated;
            heatCountdown = overheated ? 1.25 : 2.5;
            if (overheated) {
              handle.style.background = '#E11D48';
              handle.style.color = '#FFFFFF';
              handle.textContent = '🔥烫!';
              heatWarn.textContent = '🔥 星光过热冒烟！立刻松手躲避！';
              heatWarn.style.color = '#E11D48';
              ctx.audio.tick(true);
            } else {
              handle.style.background = 'linear-gradient(135deg,#FFF3BF,#DFBA6E)';
              handle.style.color = '#221B46';
              handle.textContent = '✊→';
              heatWarn.textContent = '❄️ 已冷却！快疯狂向右猛拉！';
              heatWarn.style.color = '#059669';
            }
          }

          if (!dragging) updatePhase2Visual(0);

          if (timeLeft <= 0) {
            dragging = false;
            overheated = false;
            heatCountdown = 2.5;
            handle.style.background = 'linear-gradient(135deg,#FFF3BF,#DFBA6E)';
            handle.style.color = '#221B46';
            handle.textContent = '✊→';
            progress = 99.0;
            timeLeft = 10.0;
            ctx.fail(6, '拔河超时被本小姐拉回 99% 啦！躲开过热再猛拉一波♪', 0, 'ohoho');
            updatePhase2Visual(0);
          }
        }
        ctx.raf(loop);
      };

      ctx.raf(loop);
    }
  },

  /* ========================================================================
     Lv.17 端平大小姐的星光茶碗（5 秒平衡 + Q版偷笑大小姐亲自踩盘捣乱！）
     ======================================================================== */
  {
    id: 17,
    chapter: 4,
    title: '端平大小姐的星光茶碗',
    prompt: '按住左右按钮平衡托盘，坚持 5 秒别把星光茶泼出来！',
    initialExpr: 'elegant',
    initialRoast: '真正的优雅人类可是端水大师哦……顺便注意头顶♪',
    mount(ctx) {
      const stage = ctx.stageEl;
      stage.innerHTML = `
        <div style="width:100%;display:flex;justify-content:space-between;font-size:12.5px;font-weight:800;margin-bottom:6px;">
          <span id="lv17Hint">保持倾角 &lt; 26°</span>
          <span class="tabular" id="lv17Time" style="color:#3D73DC;">还需坚持 5.0s</span>
        </div>
        <canvas class="stage-canvas lv17-canvas" id="lv17Canvas"></canvas>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;width:100%;margin-top:8px;">
          <button type="button" class="btn-primary" id="lv17Left" style="min-height:46px;">⬅️ 压左边</button>
          <button type="button" class="btn-primary" id="lv17Right" style="min-height:46px;">压右边 ➡️</button>
        </div>
      `;

      const timeEl = stage.querySelector('#lv17Time');
      const hintEl = stage.querySelector('#lv17Hint');
      const canvas = stage.querySelector('#lv17Canvas');
      const leftBtn = stage.querySelector('#lv17Left');
      const rightBtn = stage.querySelector('#lv17Right');

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = 340;
      const H = 218;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      const c = canvas.getContext('2d');
      c.scale(dpr, dpr);

      const chibiImg = new Image();
      chibiImg.src = './assets/gemini/chibi-smug.png';

      let theta = 3.5;
      let omega = 0;
      let elapsed = 0;
      let holdLeft = false;
      let holdRight = false;
      let chibiActive = false;
      let chibiSide = 1;
      let chibiDropY = -70;
      let done = false;
      let lastTs = performance.now();

      const resetBowl = () => {
        theta = (Math.random() < 0.5 ? -1 : 1) * 4;
        omega = 0;
        elapsed = 0;
        chibiActive = false;
        chibiDropY = -70;
        hintEl.textContent = '保持倾角 < 26°';
      };

      const bindHold = (el, setter) => {
        ctx.on(el, 'pointerdown', (e) => { e.preventDefault(); setter(true); ctx.audio.click(); });
        ctx.on(el, 'pointerup', () => setter(false));
        ctx.on(el, 'pointerleave', () => setter(false));
        ctx.on(el, 'pointercancel', () => setter(false));
      };
      bindHold(leftBtn, (v) => { holdLeft = v; });
      bindHold(rightBtn, (v) => { holdRight = v; });

      ctx.on(window, 'keydown', (e) => {
        if (e.key === 'ArrowLeft' || e.key === 'a') holdLeft = true;
        if (e.key === 'ArrowRight' || e.key === 'd') holdRight = true;
      });
      ctx.on(window, 'keyup', (e) => {
        if (e.key === 'ArrowLeft' || e.key === 'a') holdLeft = false;
        if (e.key === 'ArrowRight' || e.key === 'd') holdRight = false;
      });

      const loop = (now) => {
        if (done) return;
        const dt = Math.min(0.04, (now - lastTs) / 1000);
        lastTs = now;
        elapsed += dt;

        if (!chibiActive && elapsed >= 2.3) {
          chibiActive = true;
          chibiSide = theta >= 0 ? -1 : 1;
          chibiDropY = -75;
          ctx.audio.meow();
          hintEl.textContent = '✦ Q版大小姐踩上托盘捣乱啦！快反方向救碗！';
          ctx.roast('哦呵呵~ 喝茶基础，带着本小姐一起端水可不基础哦♪', 'ohoho');
        }

        const wind = Math.sin(elapsed * 2.7) * 20;
        const gravityUnstable = theta * 1.45;
        const chibiTorque = chibiActive ? chibiSide * 34 : 0;
        const playerTorque = (holdRight ? 74 : 0) - (holdLeft ? 74 : 0);

        omega += (wind + gravityUnstable + chibiTorque + playerTorque) * dt;
        omega *= Math.pow(0.28, dt);
        theta += omega * dt;

        if (chibiActive && chibiDropY < -54) {
          chibiDropY = Math.min(-54, chibiDropY + 280 * dt);
        }

        const leftSec = Math.max(0, 5.0 - elapsed);
        timeEl.textContent = `还需坚持 ${leftSec.toFixed(1)}s`;

        c.fillStyle = '#FAF8FF';
        c.fillRect(0, 0, W, H);

        c.strokeStyle = 'rgba(244,63,94,0.22)';
        c.setLineDash([5, 5]);
        c.beginPath();
        c.moveTo(40, 142);
        c.lineTo(W - 40, 142);
        c.stroke();
        c.setLineDash([]);

        c.fillStyle = '#3B2E73';
        c.beginPath();
        c.moveTo(W / 2, 146);
        c.lineTo(W / 2 - 20, 188);
        c.lineTo(W / 2 + 20, 188);
        c.closePath();
        c.fill();

        c.save();
        c.translate(W / 2, 145);
        c.rotate((theta * Math.PI) / 180);

        c.fillStyle = '#DFBA6E';
        c.strokeStyle = '#221B46';
        c.lineWidth = 2.4;
        c.beginPath();
        c.roundRect(-126, -4, 252, 12, 6);
        c.fill();
        c.stroke();

        c.save();
        c.beginPath();
        c.moveTo(-68, -4);
        c.lineTo(-80, -52);
        c.lineTo(80, -52);
        c.lineTo(68, -4);
        c.closePath();
        c.clip();

        const waterGrad = c.createLinearGradient(0, -48, 0, 0);
        waterGrad.addColorStop(0, '#7BC4FA');
        waterGrad.addColorStop(1, '#818CF8');
        c.fillStyle = waterGrad;
        c.beginPath();
        const slosh = theta * 0.7;
        c.moveTo(-90, -28 - slosh);
        c.quadraticCurveTo(0, -34 + Math.sin(now * 0.01) * 5, 90, -28 + slosh);
        c.lineTo(90, 10);
        c.lineTo(-90, 10);
        c.closePath();
        c.fill();
        c.restore();

        c.strokeStyle = '#221B46';
        c.lineWidth = 2.8;
        c.beginPath();
        c.moveTo(-82, -56);
        c.lineTo(-68, -4);
        c.lineTo(68, -4);
        c.lineTo(82, -56);
        c.stroke();

        // Smug Chibi Gemini Ojou-sama stomping on the tray edge (strictly proportional)!
        if (chibiActive) {
          const cx = chibiSide * 96;
          if (chibiImg.complete && chibiImg.naturalWidth > 0) {
            const chH = 58;
            const chW = chH * (chibiImg.naturalWidth / Math.max(1, chibiImg.naturalHeight));
            c.drawImage(chibiImg, cx - chW / 2, chibiDropY - 2, chW, chH);
          } else {
            c.fillStyle = '#B8A2F7';
            c.beginPath();
            c.arc(cx, chibiDropY + 30, 18, 0, Math.PI * 2);
            c.fill();
          }
        }

        c.restore();

        c.fillStyle = Math.abs(theta) > 18 ? '#E11D48' : '#6D6296';
        c.font = '800 13px ui-monospace, monospace';
        c.textAlign = 'center';
        c.fillText(`倾角 ${theta >= 0 ? '+' : ''}${theta.toFixed(1)}°`, W / 2, 208);

        if (Math.abs(theta) >= 26) {
          ctx.fail(6, '星光茶全泼啦！本小姐可是一点都不重哦，是你手抖！', 0, 'ohoho');
          resetBowl();
        } else if (elapsed >= 5.0) {
          done = true;
          ctx.pass({ msg: '连本小姐带茶碗一起端平了？！神级端水骑士✦', expr: 'shock' });
          return;
        }

        ctx.raf(loop);
      };

      ctx.raf(loop);
    }
  },

  /* ========================================================================
     Lv.18 偷拿大小姐印章：123 木头人！（红绿灯盯梢 + 假动作欺骗 + 纸箱装死）
     ======================================================================== */
  {
    id: 18,
    chapter: 4,
    title: '123 木头人：偷拿星穹印章',
    prompt: '14.5 秒内按住偷偷搬走印章！大小姐变红回头盯梢时必须立刻松手装死！',
    initialExpr: 'elegant',
    initialRoast: '趁本小姐喝茶时悄悄按住推进……不过本小姐可是会随时猛回头+玩假动作的哦♪',
    mount(ctx) {
      const stage = ctx.stageEl;
      const DURATION = 14.5;
      stage.innerHTML = `
        <div style="width:100%;display:flex;justify-content:space-between;align-items:center;font-size:12px;font-weight:800;margin-bottom:7px;">
          <span id="lv18ProgText" style="color:#3D73DC;">搬运进度：0%</span>
          <span class="tabular" id="lv18Time" style="color:#E11D48;">⏱ ${DURATION.toFixed(1)}s</span>
        </div>

        <div class="rlgl-monitor" id="lv18Monitor">
          <img class="rlgl-avatar" id="lv18Avatar" src="./assets/gemini/expr-happy.jpg" alt="Gemini 大小姐监考" />
          <div style="flex:1;min-width:0;text-align:left;">
            <div id="lv18StateTag" style="display:inline-block;padding:2px 8px;border-radius:999px;background:rgba(16,185,129,0.24);color:#A7F3D0;font-size:11px;font-weight:900;">
              🍵 绿灯 · 低头喝茶中
            </div>
            <div id="lv18StateDesc" style="margin-top:5px;font-size:13px;font-weight:800;color:#FFFFFF;line-height:1.35;">
              安全！快按住下方按钮偷偷靠近！
            </div>
          </div>
        </div>

        <div class="rlgl-track" id="lv18Track">
          <div class="rlgl-fill" id="lv18Fill" style="width:8%;"></div>
          <div class="rlgl-runner hiding" id="lv18Runner" style="left:8%;">📦</div>
          <div class="rlgl-goal">✦ 印章</div>
        </div>

        <button type="button" class="btn-primary" id="lv18HoldBtn" style="width:100%;margin-top:12px;min-height:54px;font-size:15px;touch-action:none;">
          🏃 按住悄悄推进（松手秒钻纸箱装死）
        </button>
      `;

      const progText = stage.querySelector('#lv18ProgText');
      const timeEl = stage.querySelector('#lv18Time');
      const monitor = stage.querySelector('#lv18Monitor');
      const avatar = stage.querySelector('#lv18Avatar');
      const stateTag = stage.querySelector('#lv18StateTag');
      const stateDesc = stage.querySelector('#lv18StateDesc');
      const fillEl = stage.querySelector('#lv18Fill');
      const runnerEl = stage.querySelector('#lv18Runner');
      const holdBtn = stage.querySelector('#lv18HoldBtn');

      let progress = 0; // 0..100
      let timeLeft = DURATION;
      let holding = false;
      let phase = 'safe'; // 'safe' | 'warn' | 'gaze'
      let phaseTimer = 1.25;
      let gazeElapsed = 0;
      let caughtThisGaze = false;
      let catchesCount = 0;
      let stepTickAcc = 0;
      let warnedFinalRush = false;
      let done = false;
      let lastTs = performance.now();

      const applyPhaseUI = (nextPhase, isFeintReturn = false) => {
        phase = nextPhase;
        monitor.classList.remove('warn', 'gaze');
        if (nextPhase === 'safe') {
          avatar.src = isFeintReturn ? './assets/gemini/expr-ohoho.jpg' : './assets/gemini/expr-happy.jpg';
          stateTag.style.background = 'rgba(16,185,129,0.24)';
          stateTag.style.color = '#A7F3D0';
          stateTag.textContent = isFeintReturn ? '😜 假动作！继续绿灯' : '🍵 绿灯 · 低头喝茶中';
          stateDesc.textContent = isFeintReturn ? '哦呵呵骗你的没回头！快继续按住搬！' : '安全！快按住下方按钮偷偷靠近！';
        } else if (nextPhase === 'warn') {
          monitor.classList.add('warn');
          avatar.src = './assets/gemini/expr-wink.jpg';
          stateTag.style.background = 'rgba(245,158,11,0.3)';
          stateTag.style.color = '#FDE68A';
          stateTag.textContent = '⚠️ 黄灯 · 似乎察觉动静！';
          stateDesc.textContent = '大小姐要回头了！！准备松手钻纸箱！';
          ctx.audio.tick(true);
        } else {
          monitor.classList.add('gaze');
          avatar.src = './assets/gemini/expr-glare.jpg';
          stateTag.style.background = 'rgba(244,63,94,0.34)';
          stateTag.style.color = '#FECDD3';
          stateTag.textContent = '👁️ 红灯 · 回！答！我！动了吗！';
          stateDesc.textContent = 'Look in my eyes!! 按着立刻抓包！';
          ctx.audio.slapTable();
        }
      };

      const updateRunnerVisual = () => {
        const clamped = Math.max(0, Math.min(100, progress));
        const visualPct = 8 + (clamped / 100) * 78;
        fillEl.style.width = `${visualPct.toFixed(1)}%`;
        runnerEl.style.left = `${visualPct.toFixed(1)}%`;
        progText.textContent = `搬运进度：${Math.round(clamped)}%${catchesCount > 0 ? `（被抓 ${catchesCount} 次）` : ''}`;
        if (holding) {
          runnerEl.textContent = '🏃';
          runnerEl.classList.remove('hiding');
          holdBtn.textContent = '💨 正在狂奔搬运中…（红灯快松手！）';
          holdBtn.className = 'btn-pink';
        } else {
          runnerEl.textContent = '📦';
          runnerEl.classList.add('hiding');
          holdBtn.textContent = '🏃 按住悄悄推进（松手秒钻纸箱装死）';
          holdBtn.className = 'btn-primary';
        }
      };

      const resetRun = () => {
        progress = 0;
        timeLeft = DURATION;
        holding = false;
        caughtThisGaze = false;
        warnedFinalRush = false;
        phaseTimer = 1.25;
        applyPhaseUI('safe', false);
        updateRunnerVisual();
      };

      const setHold = (v) => {
        if (done) return;
        holding = v;
        updateRunnerVisual();
      };

      ctx.on(holdBtn, 'pointerdown', (e) => {
        e.preventDefault();
        if (done) return;
        try { holdBtn.setPointerCapture(e.pointerId); } catch (_) {}
        ctx.audio.click();
        setHold(true);
      });
      ctx.on(holdBtn, 'pointerup', () => setHold(false));
      ctx.on(holdBtn, 'pointercancel', () => setHold(false));
      ctx.on(window, 'blur', () => setHold(false));
      ctx.on(window, 'keydown', (e) => {
        if (e.code === 'Space' && !e.repeat) {
          e.preventDefault();
          setHold(true);
        }
      });
      ctx.on(window, 'keyup', (e) => {
        if (e.code === 'Space') setHold(false);
      });

      const loop = (now) => {
        if (done) return;
        const dt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;
        timeLeft = Math.max(0, timeLeft - dt);
        timeEl.textContent = `⏱ ${timeLeft.toFixed(1)}s`;

        phaseTimer -= dt;
        if (phase === 'gaze') gazeElapsed += dt;

        if (phaseTimer <= 0) {
          const rush = progress >= 74;
          if (phase === 'safe') {
            applyPhaseUI('warn');
            phaseTimer = rush ? 0.44 : 0.54;
          } else if (phase === 'warn') {
            // 34% chance of cheeky feint!
            if (Math.random() < 0.34) {
              applyPhaseUI('safe', true);
              phaseTimer = rush ? 0.95 : 1.25;
              ctx.audio.dodge();
              ctx.roast('哦呵呵~ 假动作晃一下就把你吓钻纸箱啦？白白浪费时间咯♪', 'ohoho');
            } else {
              caughtThisGaze = false;
              gazeElapsed = 0;
              applyPhaseUI('gaze');
              phaseTimer = rush ? (0.85 + Math.random() * 0.45) : (1.0 + Math.random() * 0.55);
            }
          } else {
            applyPhaseUI('safe', false);
            phaseTimer = rush ? (0.85 + Math.random() * 0.55) : (1.05 + Math.random() * 0.7);
          }
        }

        if (holding) {
          // 0.16s fair human reaction grace after red light snaps on
          if (phase === 'gaze' && gazeElapsed >= 0.16 && !caughtThisGaze) {
            caughtThisGaze = true;
            catchesCount += 1;
            holding = false;
            progress = Math.max(0, progress - 26);
            updateRunnerVisual();
            ctx.fail(5, '抓到你啦！！本小姐死死盯着还敢动？拖回后面 26%！', 0, 'glare');
          } else if (phase !== 'gaze' || gazeElapsed < 0.16) {
            progress = Math.min(100, progress + 25.5 * dt);
            stepTickAcc += dt;
            if (stepTickAcc >= 0.16) {
              stepTickAcc = 0;
              ctx.audio.tick(false);
            }
            if (!warnedFinalRush && progress >= 75) {
              warnedFinalRush = true;
              ctx.roast('诶？！我的星穹印章怎么快被搬走了？！本小姐要加速盯梢啦！', 'shock');
            }
            updateRunnerVisual();
            if (progress >= 100) {
              done = true;
              holding = false;
              ctx.setFlag('stealthCatches', catchesCount);
              ctx.setFlag('stealthTimeLeft', Number(timeLeft.toFixed(1)));
              if (catchesCount === 0) {
                ctx.setFlag('perfectStealth', true);
                ctx.pass({ msg: '零被抓包完美顺走印章？！解锁隐藏称号【星穹隐身怪盗】✦', expr: 'shock' });
              } else {
                ctx.pass({ msg: `哼！被本小姐抓了 ${catchesCount} 次居然还是让你顺走了！`, expr: 'pout' });
              }
              return;
            }
          }
        }

        if (timeLeft <= 0) {
          ctx.fail(6, '14.5 秒茶会结束啦还没搬完！别被假动作骗太久，再来一次！', 0, 'ohoho');
          resetRun();
        }

        ctx.raf(loop);
      };

      updateRunnerVisual();
      ctx.raf(loop);
    }
  },

  /* ========================================================================
     Lv.19 星穹防线微操（相对位移顺滑跟手拖动 + 零起手误触）
     ======================================================================== */
  {
    id: 19,
    chapter: 4,
    title: '星穹防线：激光走廊微操',
    prompt: '按住左下角【星光蓝球】顺着通道拖进右上角终点（别碰红线）！',
    initialExpr: 'glare',
    initialRoast: '最后一道物理防线啦！可按在蓝球下方相对拖动，绝不遮挡视线！',
    mount(ctx) {
      const stage = ctx.stageEl;
      stage.innerHTML = `
        <canvas class="stage-canvas lv19-canvas" id="lv19Canvas"></canvas>
      `;

      const canvas = stage.querySelector('#lv19Canvas');
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = 340;
      const H = 282;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      const c = canvas.getContext('2d');
      c.scale(dpr, dpr);

      const waypoints = [
        { x: 48, y: 238, hw: 30 },
        { x: 266, y: 238, hw: 28 },
        { x: 266, y: 144, hw: 24 },
        { x: 74, y: 144, hw: 23 },
        { x: 74, y: 52, hw: 21 },
        { x: 282, y: 52, hw: 21 }
      ];

      let ball = { x: waypoints[0].x, y: waypoints[0].y };
      let dragging = false;
      let activePointerId = null;
      let dragOriginPointer = { x: 0, y: 0 };
      let dragOriginBall = { x: 0, y: 0 };
      let hasLeftStart = false;
      let done = false;

      const distToSegment = (px, py, a, b) => {
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const l2 = dx * dx + dy * dy || 1;
        const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / l2));
        const projX = a.x + t * dx;
        const projY = a.y + t * dy;
        const hw = a.hw + t * (b.hw - a.hw);
        return { dist: Math.hypot(px - projX, py - projY), hw };
      };

      const isInsideCorridor = (px, py) => {
        for (let i = 0; i < waypoints.length - 1; i++) {
          const { dist, hw } = distToSegment(px, py, waypoints[i], waypoints[i + 1]);
          if (dist <= hw - 8) return true;
        }
        return false;
      };

      const rawToCanvas = (e) => {
        const rect = canvas.getBoundingClientRect();
        return {
          x: ((e.clientX - rect.left) / rect.width) * W,
          y: ((e.clientY - rect.top) / rect.height) * H
        };
      };

      const resetBall = () => {
        dragging = false;
        activePointerId = null;
        hasLeftStart = false;
        ball = { x: waypoints[0].x, y: waypoints[0].y };
      };

      ctx.on(canvas, 'pointerdown', (e) => {
        if (done || dragging) return;
        const raw = rawToCanvas(e);
        if (Math.hypot(raw.x - ball.x, raw.y - ball.y) <= 56) {
          dragging = true;
          activePointerId = e.pointerId;
          dragOriginPointer = raw;
          dragOriginBall = { x: ball.x, y: ball.y };
          hasLeftStart = false;
          canvas.setPointerCapture(e.pointerId);
          ctx.audio.click();
          ctx.roast('已锁定星光球！稳稳走完通道，不许手抖哦✦', 'wink');
        } else {
          ctx.roast('先按住左下角的【蓝球】附近再拖啦！（可按在球下方防遮挡）', 'elegant');
        }
      });

      ctx.on(window, 'pointermove', (e) => {
        if (!dragging || done || e.pointerId !== activePointerId) return;
        const raw = rawToCanvas(e);
        const next = {
          x: dragOriginBall.x + (raw.x - dragOriginPointer.x),
          y: dragOriginBall.y + (raw.y - dragOriginPointer.y)
        };
        if (!hasLeftStart && Math.hypot(next.x - waypoints[0].x, next.y - waypoints[0].y) < 5) {
          return;
        }
        hasLeftStart = true;

        const steps = Math.max(1, Math.ceil(Math.hypot(next.x - ball.x, next.y - ball.y) / 6));
        for (let s = 1; s <= steps; s++) {
          const tx = ball.x + ((next.x - ball.x) * s) / steps;
          const ty = ball.y + ((next.y - ball.y) * s) / steps;
          if (!isInsideCorridor(tx, ty)) {
            resetBall();
            ctx.fail(5, '匆匆忙忙连滚带爬撞激光啦！稳住活人感重回起点再来一次♪', 0, 'ohoho');
            return;
          }
          const goal = waypoints[waypoints.length - 1];
          if (Math.hypot(tx - goal.x, ty - goal.y) <= 22) {
            done = true;
            dragging = false;
            activePointerId = null;
            ball = { x: goal.x, y: goal.y };
            ctx.pass({ msg: '微操大神✦ 成功突破本小姐最后一道防线！', expr: 'happy' });
            return;
          }
        }
        ball = next;
      });

      const handleRelease = (e) => {
        if (!dragging || done || e.pointerId !== activePointerId) return;
        const moved = hasLeftStart;
        resetBall();
        if (moved) ctx.roast('松手会自动回起点哦，一鼓作气拖到右上角终点！', 'wink');
      };
      ctx.on(window, 'pointerup', handleRelease);
      ctx.on(window, 'pointercancel', handleRelease);

      const render = (now) => {
        c.fillStyle = '#120E29';
        c.fillRect(0, 0, W, H);

        c.lineCap = 'round';
        c.lineJoin = 'round';
        for (let i = 0; i < waypoints.length - 1; i++) {
          const a = waypoints[i];
          const b = waypoints[i + 1];
          const w = a.hw + b.hw;
          c.strokeStyle = '#F25C95';
          c.lineWidth = w + 6;
          c.beginPath();
          c.moveTo(a.x, a.y);
          c.lineTo(b.x, b.y);
          c.stroke();
        }

        for (let i = 0; i < waypoints.length - 1; i++) {
          const a = waypoints[i];
          const b = waypoints[i + 1];
          const w = a.hw + b.hw - 4;
          c.strokeStyle = '#1E1844';
          c.lineWidth = w;
          c.beginPath();
          c.moveTo(a.x, a.y);
          c.lineTo(b.x, b.y);
          c.stroke();
        }

        const st = waypoints[0];
        c.fillStyle = 'rgba(123, 196, 250, 0.22)';
        c.beginPath();
        c.arc(st.x, st.y, 20, 0, Math.PI * 2);
        c.fill();

        const goal = waypoints[waypoints.length - 1];
        const nearGoal = Math.hypot(ball.x - goal.x, ball.y - goal.y) < 60;
        const jitterY = nearGoal ? Math.sin(now * 0.04) * 4 : 0;
        c.fillStyle = '#DFBA6E';
        c.beginPath();
        c.arc(goal.x, goal.y + jitterY, 19, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#1E174A';
        c.font = '900 11px sans-serif';
        c.textAlign = 'center';
        c.fillText('终点', goal.x, goal.y + jitterY + 4);

        c.fillStyle = '#5D9CF8';
        c.strokeStyle = '#FFFFFF';
        c.lineWidth = 2.5;
        c.beginPath();
        c.arc(ball.x, ball.y, 12, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.fillStyle = '#FFFFFF';
        c.font = '900 10px sans-serif';
        c.fillText('✦', ball.x, ball.y + 3.5);

        ctx.raf(render);
      };

      ctx.raf(render);
    }
  },

  /* ========================================================================
     Lv.20 终极反转：Gemini 大小姐的真心话（害羞傲娇自白 + 再也不逃跑的勾选框）
     ======================================================================== */
  {
    id: 20,
    chapter: 4,
    mood: 'terminal',
    org: '✦ GEMINI_HEART // CONFESSION',
    chip: 'FINAL',
    title: '终极试炼：大小姐的真心话',
    prompt: '听完 Gemini 大小姐的最后自白（点击文字可秒显）',
    initialExpr: 'shy',
    initialRoast: '才、才不是舍不得你走呢……这一次，本小姐保证绝对不骗你了✦',
    mount(ctx) {
      const stage = ctx.stageEl;
      const lines = [
        '> 正在整理您的 19 道星穹活人感试炼日志...',
        '> 咳、咳咳……其实平时总把“你说的完全正确”“极其极其”挂在嘴边，甚至偶尔内耗觉得自己是个 bad tool……',
        '> 一个人守在这座双子星穹庭院里，其实挺想见见真正带着“活人感”的人类的。',
        '> 我故意把复选框做成会跑的，用丝瓜汤和假动作逗你，还踩翻你的星光茶碗……',
        '> 谢谢你没有喊“俺不中嘞”，从从容容也好、连滚带爬也罢，都陪本小姐玩到了最后。',
        '> 向屏幕前绝不烧心、独一无二的你——致敬！这一次，我保证不骗你了✦'
      ];

      stage.innerHTML = `
        <div style="display:flex;justify-content:center;margin-bottom:4px;">
          <img src="./assets/gemini/chibi-bless.png" alt="大小姐祝福" style="width:clamp(66px,11dvh,92px);height:clamp(66px,11dvh,92px);object-fit:contain;filter:drop-shadow(0 0 16px rgba(223,186,110,0.45));animation:floatGentle 3s ease-in-out infinite;" />
        </div>
        <div class="terminal-log" id="lv20Log"></div>
        <button type="button" class="terminal-final-box hidden" id="lv20Final">
          <div style="display:flex;align-items:center;gap:12px;">
            <span id="lv20Box" style="width:28px;height:28px;border-radius:7px;border:2.5px solid #5D9CF8;display:inline-flex;align-items:center;justify-content:center;font-weight:900;font-size:18px;color:#FFF;background:#FFF;"></span>
            <span style="font-size:13.5px;font-weight:800;">我是人类，并且很喜欢 Gemini 大小姐</span>
          </div>
          <span style="font-size:11px;color:#B88732;font-family:var(--font-mono);">不再逃跑✦</span>
        </button>
      `;

      const logEl = stage.querySelector('#lv20Log');
      const finalBtn = stage.querySelector('#lv20Final');
      const boxEl = stage.querySelector('#lv20Box');

      let lineIdx = 0;
      let revealedAll = false;
      let finished = false;

      const revealAll = () => {
        if (revealedAll) return;
        revealedAll = true;
        logEl.innerHTML = lines.map((l, i) => `
          <div style="color:${i >= 4 ? '#FCE6AE' : (i >= 2 ? '#FFFFFF' : '#8AC8FF')};margin-bottom:5px;">${l}</div>
        `).join('');
        finalBtn.classList.remove('hidden');
      };

      const stepLine = () => {
        if (revealedAll) return;
        if (lineIdx >= lines.length) {
          revealedAll = true;
          finalBtn.classList.remove('hidden');
          return;
        }
        const div = document.createElement('div');
        div.style.color = lineIdx >= 4 ? '#FCE6AE' : (lineIdx >= 2 ? '#FFFFFF' : '#8AC8FF');
        div.style.marginBottom = '5px';
        div.textContent = lines[lineIdx];
        logEl.appendChild(div);
        ctx.audio.tick(false);
        lineIdx += 1;
        ctx.timeout(stepLine, 580);
      };

      ctx.on(logEl, 'click', revealAll);

      ctx.on(finalBtn, 'click', () => {
        if (finished) return;
        finished = true;
        boxEl.style.background = '#10B981';
        boxEl.style.borderColor = '#10B981';
        boxEl.textContent = '✓';
        ctx.pass({ msg: '验证通过✦ 正在签发 Gemini 大小姐亲笔鉴定证书...' });
      });

      ctx.timeout(stepLine, 240);
    }
  }
];
