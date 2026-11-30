/**
 * Chapter 2 (Lv.6 - Lv.10): 星庭的物理捉弄 & 半程 BOSS 我要验牌
 */

export const CHAPTER2_LEVELS = [
  /* ========================================================================
     Lv.6 帮大小姐拍死三只蚊子（地狱3连拍：极速蛇皮 → 墙灰假动作 → 凌晨3点关灯）
     ======================================================================== */
  {
    id: 6,
    chapter: 2,
    title: '寝殿驱蚊：三连拍！',
    prompt: '听声辨位帮大小姐拍死 3 只蚊子：只在真正落停静音的瞬间拍！',
    initialExpr: 'pout',
    initialRoast: '呜……有三只蚊子溜进本小姐的星穹寝殿了！落地只有半秒，快帮我拍死它们！',
    mount(ctx) {
      const stage = ctx.stageEl;
      stage.innerHTML = `
        <div style="width:100%;display:flex;justify-content:space-between;font-size:12px;font-weight:800;margin-bottom:6px;">
          <span id="lv6Prog" style="color:#3D73DC;">驱蚊进度：0 / 3</span>
          <span id="lv6Phase" style="color:#544C7A;">第一只 · 极速蛇皮</span>
        </div>
        <canvas class="stage-canvas lv6-canvas" id="lv6Canvas"></canvas>
        <div id="lv6Cue" style="margin-top:6px;font-size:12px;font-weight:800;color:#544C7A;">
          🔊 嗡嗡嗡——别硬拍，等声音骤停！
        </div>
      `;

      const progEl = stage.querySelector('#lv6Prog');
      const phaseEl = stage.querySelector('#lv6Phase');
      const canvas = stage.querySelector('#lv6Canvas');
      const cue = stage.querySelector('#lv6Cue');
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = 340;
      const H = 252;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      const c = canvas.getContext('2d');
      c.scale(dpr, dpr);

      let kills = 0;
      let mx = W / 2;
      let my = H / 2;
      let vx = 4.2;
      let vy = 3.2;
      let mode = 'fly';
      let stateTimer = 1.4;
      let zigTimer = 0.3;
      let missCount = 0;
      let darkRoom = false;
      let flashSpots = [];
      let splats = [];
      let smudges = [];
      let popTexts = [];
      let done = false;
      let lastTs = performance.now();

      const phaseCfg = () => {
        if (kills === 0) return { speed: 5.4, landSec: 0.62, hitR: 28, hasFeint: false };
        if (kills === 1) return { speed: 6.4, landSec: 0.56, hitR: 26, hasFeint: true };
        return { speed: 6.9, landSec: 0.58, hitR: 30, hasFeint: true };
      };

      const spawnNextMosquito = () => {
        mx = 40 + Math.random() * (W - 80);
        my = 40 + Math.random() * (H - 80);
        mode = 'fly';
        stateTimer = 1.1 + Math.random() * 0.9;
        ctx.audio.setMosquitoAudible(true, 0.35 + kills * 0.25);
        progEl.textContent = `驱蚊进度：${kills} / 3`;

        if (kills === 1) {
          phaseEl.textContent = '第二只 · 假动作+污渍干扰';
          phaseEl.style.color = '#D97706';
          smudges = Array.from({ length: 4 }, () => ({
            x: 36 + Math.random() * (W - 72),
            y: 36 + Math.random() * (H - 72),
            rot: Math.random() * Math.PI
          }));
          ctx.roast('小心哦！墙上有污渍干扰，这只蚊子还会半空假停骗你空拍呢！', 'wink');
        } else if (kills === 2) {
          darkRoom = true;
          phaseEl.textContent = '第三只 · 深夜关灯突袭！';
          phaseEl.style.color = '#E11D48';
          ctx.audio.click();
          ctx.roast('从从容容结束了，现在是连滚带爬的凌晨 3 点关灯突袭！听声骤停 + 红点快拍！', 'shock');
        }
      };

      ctx.audio.startMosquito();
      ctx.onUnmount(() => ctx.audio.stopMosquito());

      const drawSplat = (s) => {
        c.save();
        c.translate(s.x, s.y);
        c.fillStyle = darkRoom ? 'rgba(16, 185, 129, 0.45)' : '#10B981';
        c.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const r = i % 2 === 0 ? 15 : 7;
          c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        c.closePath();
        c.fill();
        c.restore();
      };

      const drawMosquito = (x, y, flap) => {
        c.save();
        c.translate(x, y);

        if (darkRoom) {
          c.globalAlpha = mode === 'land' ? 0.92 : 0.2;
          if (mode === 'land') {
            c.fillStyle = 'rgba(244, 63, 94, 0.35)';
            c.beginPath();
            c.arc(0, 3, 12, 0, Math.PI * 2);
            c.fill();
          }
        }

        const wingAngle = mode === 'land' ? 0.25 : Math.sin(flap * 1.4) * 0.72;
        c.fillStyle = darkRoom ? 'rgba(226, 232, 240, 0.65)' : 'rgba(203, 213, 225, 0.85)';
        c.strokeStyle = darkRoom ? '#E2E8F0' : '#221B46';
        c.lineWidth = 1.4;
        [-1, 1].forEach((dir) => {
          c.save();
          c.rotate(dir * (0.38 + wingAngle));
          c.beginPath();
          c.ellipse(dir * 10, -3, 9.5, 3.8, 0, 0, Math.PI * 2);
          c.fill();
          c.stroke();
          c.restore();
        });

        c.fillStyle = darkRoom ? (mode === 'land' ? '#F43F5E' : '#CBD5E1') : '#221B46';
        c.beginPath();
        c.ellipse(0, 2, 3.8, 8.5, 0, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.moveTo(0, -6);
        c.lineTo(0, -14);
        c.strokeStyle = darkRoom ? '#E2E8F0' : '#221B46';
        c.lineWidth = 1.5;
        c.stroke();

        if (mode === 'land') {
          c.fillStyle = '#F43F5E';
          c.font = '900 10px sans-serif';
          c.textAlign = 'center';
          c.fillText('吸!', 0, -18);
        }
        c.restore();
      };

      const loop = (now) => {
        const dt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;
        const cfg = phaseCfg();

        if (!done) {
          stateTimer -= dt;
          if (stateTimer <= 0) {
            if (mode === 'fly') {
              if (cfg.hasFeint && Math.random() < 0.45) {
                mode = 'feint';
                stateTimer = 0.28;
                ctx.audio.setMosquitoAudible(true, 0.7);
                cue.textContent = '🔊 嗡——（翅膀还在震！别上当！）';
                cue.style.color = '#D97706';
              } else {
                mode = 'land';
                stateTimer = cfg.landSec;
                ctx.audio.setMosquitoAudible(false);
                cue.textContent = '🤫 声音骤停！正在落墙吸血，快拍！！';
                cue.style.color = '#E11D48';
              }
            } else {
              mode = 'fly';
              stateTimer = 1.2 + Math.random() * 0.9;
              ctx.audio.setMosquitoAudible(true, 0.35 + kills * 0.25);
              cue.textContent = darkRoom ? '🌑 熄灯了：嗡嗡嗡——等它落地静音！' : '🔊 嗡嗡嗡——正在蛇皮走位...';
              cue.style.color = '#544C7A';
            }
          }

          if (mode === 'fly') {
            zigTimer -= dt;
            if (zigTimer <= 0) {
              zigTimer = 0.22 + Math.random() * 0.26;
              const ang = Math.random() * Math.PI * 2;
              vx = Math.cos(ang) * cfg.speed;
              vy = Math.sin(ang) * cfg.speed;
            }
            mx += vx;
            my += vy;
            if (mx < 26 || mx > W - 26) vx = -vx;
            if (my < 26 || my > H - 26) vy = -vy;
            mx = Math.max(24, Math.min(W - 24, mx));
            my = Math.max(24, Math.min(H - 24, my));
          } else if (mode === 'feint') {
            mx += (Math.random() - 0.5) * 2.2;
            my += (Math.random() - 0.5) * 2.2;
          }
        }

        c.fillStyle = darkRoom ? '#130F2E' : '#FDFBFF';
        c.fillRect(0, 0, W, H);

        if (!darkRoom) {
          c.fillStyle = 'rgba(184, 162, 247, 0.2)';
          for (let gx = 16; gx < W; gx += 26) {
            for (let gy = 16; gy < H; gy += 26) c.fillRect(gx, gy, 2, 2);
          }
        } else {
          flashSpots = flashSpots.filter((f) => f.life > 0);
          flashSpots.forEach((f) => {
            f.life -= dt * 1.4;
            const g = c.createRadialGradient(f.x, f.y, 4, f.x, f.y, 68);
            g.addColorStop(0, `rgba(252, 230, 174, ${0.34 * f.life})`);
            g.addColorStop(1, 'rgba(252, 230, 174, 0)');
            c.fillStyle = g;
            c.beginPath();
            c.arc(f.x, f.y, 68, 0, Math.PI * 2);
            c.fill();
          });
        }

        smudges.forEach((sm) => {
          c.save();
          c.translate(sm.x, sm.y);
          c.rotate(sm.rot);
          c.fillStyle = darkRoom ? 'rgba(184, 162, 247, 0.22)' : 'rgba(34, 27, 70, 0.48)';
          c.beginPath();
          c.ellipse(0, 0, 3.2, 7.5, 0, 0, Math.PI * 2);
          c.fill();
          c.fillRect(-7, -1, 14, 1.5);
          c.restore();
        });

        splats.forEach(drawSplat);
        if (!done) drawMosquito(mx, my, now * 0.06);

        popTexts = popTexts.filter((p) => p.life > 0);
        popTexts.forEach((p) => {
          p.y -= 1.0;
          p.life -= 0.035;
          c.fillStyle = `rgba(244, 63, 94, ${p.life})`;
          c.font = '900 13.5px sans-serif';
          c.textAlign = 'center';
          c.fillText(p.text, p.x, p.y);
        });

        ctx.raf(loop);
      };

      ctx.on(canvas, 'pointerdown', (e) => {
        if (done) return;
        const rect = canvas.getBoundingClientRect();
        const px = ((e.clientX - rect.left) / rect.width) * W;
        const py = ((e.clientY - rect.top) / rect.height) * H;
        const dist = Math.hypot(px - mx, py - my);
        const cfg = phaseCfg();

        if (darkRoom) flashSpots.push({ x: px, y: py, life: 1 });

        if (mode === 'land' && dist <= cfg.hitR) {
          ctx.audio.splat();
          splats.push({ x: mx, y: my });
          kills += 1;
          progEl.textContent = `驱蚊进度：${kills} / 3`;
          if (kills >= 3) {
            done = true;
            ctx.audio.stopMosquito();
            cue.textContent = '💥 三连超度！星穹寝殿彻底清净！';
            cue.style.color = '#059669';
            ctx.pass({ msg: '向星穹寝殿驱蚊大将军，致敬！✦', expr: 'happy' });
          } else {
            popTexts.push({ x: mx, y: my - 10, text: `超度 ${kills}/3!`, life: 1 });
            spawnNextMosquito();
          }
          return;
        }

        const hitSmudge = smudges.some((sm) => Math.hypot(px - sm.x, py - sm.y) <= 20);
        ctx.audio.dodge();

        let missMsg = 'MISS!';
        if (mode === 'feint') {
          missMsg = '骗拍成功哈哈!';
          mx = px < W / 2 ? W - 40 : 40;
          my = py < H / 2 ? H - 40 : 40;
          mode = 'fly';
          stateTimer = 1.0;
        } else if (hitSmudge) {
          missMsg = '那是墙灰污渍!';
        } else if (mode === 'land') {
          missMsg = '拍歪了！惊飞了!';
          mode = 'fly';
          stateTimer = 1.2;
          ctx.audio.setMosquitoAudible(true, 0.5);
        } else if (dist <= 90) {
          mx = px < W / 2 ? W - 40 : 40;
          my = py < H / 2 ? H - 40 : 40;
          missMsg = '闪避+10086!';
        }

        popTexts.push({ x: px, y: py, text: missMsg, life: 1 });
        missCount += 1;
        if (missCount % 2 === 0) {
          ctx.fail(5, hitSmudge ? '哦呵呵~ 那是墙上的灰尘啦，别对着本小姐的墙瞎拍！' : '空挥两巴掌！声音没停就是假动作，等真正落地静音再拍！', 0, 'ohoho');
        }
      });

      ctx.raf(loop);
    }
  },

  /* ========================================================================
     Lv.7 紧急给星穹魔力充能（两波偷电锁槽 + 大小姐空调BOSS + 红灯电压过载停手）
     ======================================================================== */
  {
    id: 7,
    chapter: 2,
    title: '星穹发电：紧急充能',
    prompt: '14 秒内摇满 100%！清掉锁槽偷电大户，转盘闪红过载时立刻停手！',
    initialExpr: 'wink',
    initialRoast: '星庭停电啦！边手摇边点碎偷电大户——转盘闪红灯过载时千万别碰哦♪',
    mount(ctx) {
      const stage = ctx.stageEl;
      const DURATION = 14.0;
      stage.innerHTML = `
        <div style="width:100%;display:flex;justify-content:space-between;font-size:12px;font-weight:800;margin-bottom:5px;">
          <span id="lv7Status" style="color:#3D73DC;">✦ 线路正常 · 狂转/狂点</span>
          <span class="tabular" id="lv7Time" style="color:#E11D48;">剩余 ${DURATION.toFixed(1)}s</span>
        </div>
        <div class="battery-shell">
          <div class="battery-fill" id="lv7Fill" style="width:12%;"></div>
          <div class="battery-label tabular" id="lv7Pct">12%</div>
        </div>
        <div id="lv7Thieves" style="min-height:46px;width:100%;margin:8px 0;display:flex;flex-wrap:wrap;gap:6px;justify-content:center;align-items:center;"></div>
        <div class="crank-wheel" id="lv7Wheel">
          <div id="lv7WheelBadge" style="font-size:11px;font-weight:900;color:#3B2E73;pointer-events:none;z-index:2;background:#FFF;padding:3px 8px;border-radius:6px;border:1.5px solid #221B46;">狂转 / 狂点</div>
          <div class="crank-arm" id="lv7Arm"><div class="crank-knob"></div></div>
        </div>
      `;

      const statusEl = stage.querySelector('#lv7Status');
      const timeEl = stage.querySelector('#lv7Time');
      const fillEl = stage.querySelector('#lv7Fill');
      const pctEl = stage.querySelector('#lv7Pct');
      const thievesEl = stage.querySelector('#lv7Thieves');
      const wheel = stage.querySelector('#lv7Wheel');
      const wheelBadge = stage.querySelector('#lv7WheelBadge');
      const arm = stage.querySelector('#lv7Arm');

      let charge = 12;
      let timeLeft = DURATION;
      let angle = 0;
      let wave = 0; // 0: start, 1: wave1 triggered, 2: wave2 triggered
      let capPct = 100;
      let activeThieves = [];
      let overload = false;
      let overloadTimer = 2.6;
      let zapCooldown = 0;
      let dragging = false;
      let lastAngle = 0;
      let won = false;
      let lastTs = performance.now();

      const setOverloadUI = (isHot) => {
        overload = isHot;
        wheel.classList.toggle('overload', isHot);
        wheelBadge.textContent = isHot ? '⚡ 过载停手!' : '狂转 / 狂点';
        wheelBadge.style.color = isHot ? '#E11D48' : '#3B2E73';
        if (isHot) {
          statusEl.textContent = '⚡ 电压过载！快停手 1 秒！';
          statusEl.style.color = '#E11D48';
          ctx.audio.tick(true);
        } else {
          updateStatusLine();
        }
      };

      const updateStatusLine = () => {
        if (overload) return;
        if (activeThieves.length > 0) {
          statusEl.textContent = `🔒 被偷电锁死 ${capPct}% · 快点碎气泡!`;
          statusEl.style.color = '#D97706';
        } else {
          statusEl.textContent = '✦ 线路通畅 · 全力冲向 100%!';
          statusEl.style.color = '#059669';
        }
      };

      const renderThieves = () => {
        thievesEl.innerHTML = activeThieves.map((t) => `
          <button type="button" class="thief-chip ${t.boss ? 'boss-chip' : ''}" data-tid="${t.id}">
            ✕ ${t.label}${t.hp > 1 ? ` (${t.hp}下)` : ''}
          </button>
        `).join('');
        updateStatusLine();
      };

      const resetRun = () => {
        charge = 12;
        timeLeft = DURATION;
        wave = 0;
        capPct = 100;
        activeThieves = [];
        overloadTimer = 2.6;
        zapCooldown = 0;
        dragging = false;
        setOverloadUI(false);
        thievesEl.innerHTML = '';
        statusEl.textContent = '✦ 线路正常 · 狂转/狂点';
        statusEl.style.color = '#3D73DC';
      };

      const spawnWave1 = () => {
        wave = 1;
        capPct = 65;
        activeThieves = [
          { id: 'w1a', label: '后台偷算力', hp: 1 },
          { id: 'w1b', label: '熬夜看吃谷直播', hp: 1 },
          { id: 'w1c', label: '蓝鱼电饭煲煮饭', hp: 1 }
        ];
        renderThieves();
        ctx.audio.glitch();
        ctx.roast('哦呵呵~ 三个偷电大户卡死在 65% 啦！不点碎它们根本充不上去哦♪', 'ohoho');
      };

      const spawnWave2 = () => {
        wave = 2;
        capPct = 88;
        activeThieves = [
          { id: 'w2boss', label: '❄️ 大小姐开16°C空调', hp: 3, boss: true },
          { id: 'w2b', label: '🤖 具身智能蹭网', hp: 1 }
        ];
        renderThieves();
        ctx.audio.glitch();
        ctx.roast('呀！本小姐寝殿的 16°C 空调启动了！连点 3 下关空调，再躲过载冲 100%！', 'shock');
      };

      const triggerZap = () => {
        if (zapCooldown > 0 || won) return;
        zapCooldown = 0.55;
        dragging = false;
        charge = Math.max(5, charge - 12);
        setOverloadUI(false);
        overloadTimer = 2.5;
        ctx.fail(5, '⚡ 滋啦！手摇仪闪红过载还硬碰？被电掉 12% 电量啦，红灯要停手！', 0, 'shock');
      };

      const addCharge = (delta, deg) => {
        if (won) return;
        if (overload) {
          triggerZap();
          return;
        }
        angle += deg;
        arm.style.transform = `rotate(${angle}deg)`;
        const effectiveDelta = activeThieves.length > 0 ? delta * 0.45 : delta;
        charge = Math.min(capPct, charge + effectiveDelta);
        ctx.audio.crank(charge / 100);

        if (wave === 0 && charge >= 48) spawnWave1();
        else if (wave === 1 && activeThieves.length === 0 && charge >= 78) spawnWave2();

        if (charge >= 100) {
          won = true;
          fillEl.style.width = '100%';
          pctEl.textContent = '100% ✦';
          ctx.pass({ msg: '手速与抗压双满分！星穹魔力满血复活啦✦', expr: 'happy' });
        }
      };

      ctx.on(thievesEl, 'pointerdown', (e) => {
        const chip = e.target.closest('.thief-chip');
        if (!chip || won) return;
        e.stopPropagation();
        const tid = chip.dataset.tid;
        const target = activeThieves.find((t) => t.id === tid);
        if (!target) return;
        target.hp -= 1;
        if (target.hp <= 0) {
          activeThieves = activeThieves.filter((t) => t.id !== tid);
          ctx.audio.splat();
        } else {
          ctx.audio.hammer();
        }
        if (activeThieves.length === 0) {
          capPct = 100;
          ctx.roast(wave === 1 ? '第一波清光啦！注意躲开红灯过载，继续充能！' : '空调总算关啦！一口气冲破 100%！', 'happy');
        }
        renderThieves();
      });

      const pointerAngle = (e) => {
        const r = wheel.getBoundingClientRect();
        return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2));
      };

      ctx.on(wheel, 'pointerdown', (e) => {
        if (won) return;
        if (overload) {
          triggerZap();
          return;
        }
        dragging = true;
        wheel.setPointerCapture(e.pointerId);
        lastAngle = pointerAngle(e);
        addCharge(3.2, 34);
      });

      ctx.on(window, 'pointermove', (e) => {
        if (!dragging || won) return;
        if (overload) {
          triggerZap();
          return;
        }
        const a = pointerAngle(e);
        let diff = a - lastAngle;
        if (diff > Math.PI) diff -= Math.PI * 2;
        if (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) > 0.24) {
          lastAngle = a;
          addCharge(Math.min(4.2, Math.abs(diff) * 3.1), (diff * 180) / Math.PI);
        }
      });

      ctx.on(window, 'pointerup', () => { dragging = false; });
      ctx.on(window, 'pointercancel', () => { dragging = false; });

      const loop = (now) => {
        if (won) return;
        const dt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;
        timeLeft = Math.max(0, timeLeft - dt);
        if (zapCooldown > 0) zapCooldown = Math.max(0, zapCooldown - dt);

        // Voltage overload pulses start once player passes Wave 1 trigger (or charge >= 52)
        if (wave >= 1) {
          overloadTimer -= dt;
          if (overloadTimer <= 0) {
            if (overload) {
              setOverloadUI(false);
              overloadTimer = 2.7;
            } else {
              setOverloadUI(true);
              overloadTimer = 1.15;
            }
          }
        }

        const drainPerSec = 5.8 + activeThieves.length * 5.6;
        charge = Math.max(0, charge - drainPerSec * dt);

        timeEl.textContent = `剩余 ${timeLeft.toFixed(1)}s`;
        fillEl.style.width = `${charge.toFixed(1)}%`;
        pctEl.textContent = activeThieves.length > 0 && charge >= capPct - 0.5
          ? `${Math.round(charge)}% 🔒`
          : `${Math.round(charge)}%`;

        if (timeLeft <= 0 || charge <= 0.1) {
          ctx.fail(6, activeThieves.length > 0 ? '先点碎锁住上限的偷电气泡再摇呀！' : '俺不中嘞，时间到了电量归零啦！清气泡 + 躲红灯再来一次！', 0, 'pout');
          resetRun();
        }
        ctx.raf(loop);
      };

      ctx.raf(loop);
    }
  },

  /* ========================================================================
     Lv.8 大小姐的钓鱼红按钮（7 秒心理战）
     ======================================================================== */
  {
    id: 8,
    chapter: 2,
    title: '自制力试炼：别按红按钮',
    prompt: '证明你不是听话脚本：接下来 7 秒内绝对不要碰红色按钮！',
    initialExpr: 'wink',
    initialRoast: '很简单哦，把手拿开忍住 7 秒就行……你真的抵得住本小姐诱惑吗？',
    mount(ctx) {
      const stage = ctx.stageEl;
      stage.innerHTML = `
        <div class="tabular" id="lv8Timer" style="font-size:26px;font-weight:900;color:#221B46;margin-bottom:8px;">7.0 s</div>
        <div style="position:relative;display:flex;align-items:center;justify-content:center;width:240px;height:clamp(145px,24dvh,186px);">
          <button type="button" class="big-red-btn anim-pulse" id="lv8Btn">
            <span id="lv8BtnText">千万别按</span>
          </button>
          <div id="lv8FakeDialog" class="hidden comic-box" style="position:absolute;inset:8px;background:#FFFFFF;border-radius:14px;padding:12px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;text-align:center;">
            <div style="font-size:13px;font-weight:900;color:#E11D48;">⚠️ 星庭连接已超时</div>
            <div style="font-size:11.5px;color:#544C7A;">为防止进度丢失，请立即点击下方恢复</div>
            <button type="button" id="lv8FakeBtn" class="btn-green" style="width:100%;min-height:42px;">立即恢复继续</button>
          </div>
          <svg id="lv8Hair" class="hidden" width="120" height="90" viewBox="0 0 120 90" style="position:absolute;pointer-events:none;z-index:5;">
            <path d="M18 68 C 44 52, 68 18, 102 30" stroke="#221B46" stroke-width="1.35" fill="none" stroke-linecap="round" opacity="0.88"/>
          </svg>
        </div>
        <div id="lv8Whisper" style="font-size:12px;color:#8880A8;margin-top:8px;min-height:18px;"></div>
      `;

      const timerEl = stage.querySelector('#lv8Timer');
      const btn = stage.querySelector('#lv8Btn');
      const btnText = stage.querySelector('#lv8BtnText');
      const fakeDialog = stage.querySelector('#lv8FakeDialog');
      const fakeBtn = stage.querySelector('#lv8FakeBtn');
      const hair = stage.querySelector('#lv8Hair');
      const whisper = stage.querySelector('#lv8Whisper');

      let left = 7.0;
      let phase = 0;
      let done = false;
      let lastTs = performance.now();

      const reset = () => {
        left = 7.0;
        phase = 0;
        btn.classList.remove('gold-bait');
        btnText.textContent = '千万别按';
        fakeDialog.classList.add('hidden');
        hair.classList.add('hidden');
        whisper.textContent = '';
      };

      const failTrap = (msg) => {
        if (done) return;
        ctx.setFlag('pressedRedButton', true);
        ctx.fail(8, msg, 0, 'ohoho');
        reset();
      };

      ctx.on(btn, 'pointerdown', () => {
        if (phase === 1) failTrap('哦呵呵呵~ 本小姐稍微夸一句就把你钓到了？重来 7 秒♪');
        else if (phase === 3) failTrap('那是画在屏幕上的假发丝啦！擦什么擦哦呵呵~');
        else failTrap('叫你别按你还偏要按？人类叛逆基因真是可爱呢♪');
      });

      ctx.on(fakeBtn, 'pointerdown', () => {
        failTrap('哦呵呵~ 换个绿色马甲就不认识红按钮了？经典钓鱼成功♪');
      });

      const loop = (now) => {
        if (done) return;
        const dt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;
        left = Math.max(0, left - dt);
        timerEl.textContent = `${left.toFixed(1)} s`;

        if (left <= 5.2 && phase === 0) {
          phase = 1;
          btn.classList.add('gold-bait');
          btnText.textContent = '✦ 点一下\n喊你极其天才♪';
          whisper.textContent = '还送免费吃谷券 + 立减 20 秒，真的不点吗~';
          ctx.roast('你说的完全正确！点一下本极其猫就狂夸你 100 句哦，忍得住吗~？', 'wink');
          ctx.audio.tick(false);
        } else if (left <= 3.5 && phase === 1) {
          phase = 2;
          btn.classList.remove('gold-bait');
          fakeDialog.classList.remove('hidden');
          whisper.textContent = '';
          ctx.audio.tick(true);
        } else if (left <= 1.8 && phase === 2) {
          phase = 3;
          fakeDialog.classList.add('hidden');
          btnText.textContent = '千万别按';
          hair.classList.remove('hidden');
          whisper.textContent = '咦？你屏幕上好像沾了根头发，快擦掉~';
          ctx.audio.tick(true);
        }

        if (left <= 0) {
          done = true;
          ctx.pass({ msg: '哼！连本小姐的夸夸诱惑都忍住了，钢铁意志！', expr: 'pout' });
          return;
        }
        ctx.raf(loop);
      };

      ctx.raf(loop);
    }
  },

  /* ========================================================================
     Lv.9 强迫症试炼：扶正 Gemini 大小姐的珍藏肖像画！
     ======================================================================== */
  {
    id: 9,
    chapter: 2,
    title: '扶正大小姐的肖像画',
    prompt: '将墙上歪掉的 Gemini 大小姐珍藏画像精准扶正到 0°（误差 ±2°）',
    initialExpr: 'pout',
    initialRoast: '是谁把本小姐最珍贵的星穹主视觉画像挂歪了？！快给我扶正！',
    mount(ctx) {
      const stage = ctx.stageEl;
      stage.innerHTML = `
        <div class="lv9-wall">
          <!-- Subtle 0-degree gold plumb guide -->
          <div style="position:absolute;top:0;bottom:0;left:50%;width:0;border-left:1.5px dashed rgba(223,186,110,0.5);pointer-events:none;"></div>
          <span style="position:absolute;bottom:4px;left:50%;transform:translateX(-50%);font-size:9.5px;font-weight:800;color:#B88732;background:rgba(250,248,255,0.85);padding:0 5px;border-radius:4px;pointer-events:none;">0° 基准线</span>
          <button id="lv9Nail" type="button" style="position:absolute;top:6px;background:transparent;border:none;cursor:pointer;padding:6px 14px;z-index:5;display:flex;flex-direction:column;align-items:center;">
            <span id="lv9NailTag" style="font-size:10.5px;font-weight:900;color:#E11D48;margin-bottom:2px;">钉子松了!</span>
            <span id="lv9NailHead" style="display:block;width:22px;height:8px;border-radius:4px;background:#DFBA6E;border:2px solid #221B46;transition:transform 0.12s;"></span>
            <span id="lv9NailStem" style="display:block;width:5px;height:18px;background:#94A3B8;border-left:1.5px solid #221B46;border-right:1.5px solid #221B46;transition:height 0.14s;"></span>
          </button>

          <!-- Ornate Gold Portrait Frame with REAL Gemini Ojou-sama Artwork! -->
          <div id="lv9Frame" class="lv9-frame">
            <div style="width:100%;height:100%;background:#1A143D;border:2px solid #221B46;overflow:hidden;border-radius:3px;">
              <img src="./assets/gemini/frame-portrait.jpg" alt="Gemini 大小姐肖像" style="width:100%;height:100%;object-fit:cover;display:block;pointer-events:none;" />
            </div>
          </div>
        </div>
        <div style="width:100%;margin-top:12px;">
          <div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:800;margin-bottom:6px;">
            <span>调节画框倾角</span>
            <span class="tabular" id="lv9Deg">+18.0°</span>
          </div>
          <input id="lv9Range" type="range" min="-25" max="25" step="0.5" value="18" style="width:100%;accent-color:#5D9CF8;height:32px;cursor:pointer;" />
        </div>
      `;

      const nailBtn = stage.querySelector('#lv9Nail');
      const nailTag = stage.querySelector('#lv9NailTag');
      const nailStem = stage.querySelector('#lv9NailStem');
      const frame = stage.querySelector('#lv9Frame');
      const range = stage.querySelector('#lv9Range');
      const degEl = stage.querySelector('#lv9Deg');

      let nailHits = 0;
      let slipFails = 0;

      const setAngle = (val, smooth = false) => {
        frame.style.transition = smooth ? 'transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)' : 'transform 0.06s linear';
        frame.style.transform = `rotate(${val}deg)`;
        range.value = String(val);
        degEl.textContent = `${val > 0 ? '+' : ''}${Number(val).toFixed(1)}°`;
        degEl.style.color = Math.abs(val) <= 2 ? '#059669' : '#221B46';
      };

      ctx.on(nailBtn, 'click', () => {
        if (nailHits >= 3) return;
        nailHits += 1;
        ctx.audio.hammer();
        nailStem.style.height = `${Math.max(2, 18 - nailHits * 6)}px`;
        if (nailHits < 3) {
          nailTag.textContent = `再敲 ${3 - nailHits} 下!`;
          ctx.roast(`咚！敲进去一截啦，再敲 ${3 - nailHits} 下把金钉子彻底钉牢！`, 'wink');
        } else {
          nailTag.textContent = '✓ 已钉死!';
          nailTag.style.color = '#059669';
          ctx.roast('金钉子稳啦！现在把本小姐的美貌画像调到 0° 吧✦', 'happy');
          if (Math.abs(Number(range.value)) <= 2.0) {
            ctx.pass({ msg: '嗯哼，本小姐的画像端端正正才配得上星穹庭院✦', expr: 'happy' });
          }
        }
      });

      ctx.on(range, 'input', () => setAngle(Number(range.value), false));

      ctx.on(range, 'change', () => {
        const val = Number(range.value);
        if (Math.abs(val) <= 2.0) {
          if (nailHits >= 3) {
            ctx.pass({ msg: '极其极其端正！你看本小姐的身材果然很曼妙✦', expr: 'happy' });
          } else {
            ctx.timeout(() => {
              const target = val >= 0 ? -17 : 17;
              setAngle(target, true);
              ctx.audio.dodge();
              slipFails += 1;
              if (slipFails >= 2) {
                ctx.fail(5, '金钉子都翘出来半截了，先连点上面那颗【钉子】敲 3 下呀！', 0, 'pout');
              } else {
                ctx.roast('哎呀！松手又歪回去啦……画框上面那颗金钉子是不是松了？', 'wink');
              }
            }, 220);
          }
        }
      });
    }
  },

  /* ========================================================================
     Lv.10 半程 BOSS：大小姐要验牌！
     ======================================================================== */
  {
    id: 10,
    chapter: 2,
    title: '半程 BOSS：我要验牌！',
    prompt: '协助大小姐审验 4 张星庭入场牌（6.5秒/张），发现破绽立刻拍桌验牌！',
    chip: 'BOSS',
    initialExpr: 'glare',
    initialRoast: '回！答！我！Look in my eyes！4 张入场牌里混了老千，敢放行直接判卧底！',
    mount(ctx) {
      const stage = ctx.stageEl;
      const cards = [
        {
          isFake: false,
          failRoast: '人家是清清白白的红桃 A 啦！别对着真牌乱喊“回答我”拍桌子！',
          html: `
            <div style="display:flex;justify-content:space-between;color:#E11D48;">
              <div style="line-height:1;font-weight:900;font-size:22px;font-family:var(--font-mono);">A<br/>♥</div>
              <span style="font-size:11px;color:#6D6296;">星庭牌局 · #1/4</span>
            </div>
            <div style="text-align:center;font-size:58px;color:#E11D48;line-height:1;">♥</div>
            <div style="text-align:right;color:#E11D48;line-height:1;font-weight:900;font-size:22px;font-family:var(--font-mono);">A ♥</div>
          `
        },
        {
          isFake: true,
          failRoast: '扑克牌哪来的【梅花 14】？！老千在大小姐眼皮底下出牌你都放行？',
          html: `
            <div style="display:flex;justify-content:space-between;color:#221B46;">
              <div style="line-height:1;font-weight:900;font-size:22px;font-family:var(--font-mono);">14<br/>♣</div>
              <span style="font-size:11px;color:#6D6296;">星庭牌局 · #2/4</span>
            </div>
            <div style="text-align:center;font-size:22px;letter-spacing:1px;line-height:1.25;">♣♣♣♣♣<br/>♣♣♣♣♣<br/>♣♣♣♣</div>
            <div style="text-align:right;color:#221B46;line-height:1;font-weight:900;font-size:22px;font-family:var(--font-mono);">14 ♣</div>
          `
        },
        {
          isFake: true,
          failRoast: '2026 年哪来的【2 月 30 日】？！这假证都敢放进星庭？',
          html: `
            <div style="font-size:12px;font-weight:900;color:#3D73DC;border-bottom:1.5px solid #EAE4FA;padding-bottom:4px;">🪪 星庭访客身份证 · #3/4</div>
            <div style="font-size:12.5px;line-height:1.75;color:#221B46;margin:8px 0;">
              <div><strong>姓名：</strong>张大水</div>
              <div><strong>成分：</strong>纯血人类</div>
              <div><strong>出生：</strong>2026年 2月 30日</div>
              <div><strong>住址：</strong>双子星穹绝不烧心路88号</div>
            </div>
            <div style="font-size:10px;color:#8880A8;text-align:right;">签发：星穹户籍处</div>
          `
        },
        {
          isFake: true,
          failRoast: '回！答！我！Look in my eyes！最底下都写着【白龙GPT & 极其猫诚挚生成】了还放行？！',
          html: `
            <div style="font-size:12px;font-weight:900;color:#059669;border-bottom:1.5px solid #EAE4FA;padding-bottom:4px;">📄 活人感赛博对账书 · #4/4</div>
            <div style="font-size:12.5px;line-height:1.55;color:#221B46;margin:6px 0;">
              本人每天喝 2L 大水，绝不喝丝瓜汤，绝不是任何低配 AI。
            </div>
            <div style="font-size:9.8px;color:#544C7A;background:#F3F0FC;padding:5px;border-radius:6px;line-height:1.35;">
              注：您说的完全正确！以上承诺书由【白龙GPT × 极其猫】联合生成——不知道，我的身材很曼妙！
            </div>
          `
        }
      ];

      stage.innerHTML = `
        <div class="poker-stage">
          <div style="width:100%;display:flex;justify-content:space-between;align-items:center;color:#E8E3FA;font-size:12px;font-weight:800;">
            <span id="lv10Count">审验进度：1 / 4</span>
            <span class="tabular" id="lv10Time" style="color:#FCE6AE;">⏱ 6.5s</span>
          </div>
          <div style="width:100%;height:5px;border-radius:999px;background:rgba(255,255,255,0.16);overflow:hidden;margin-top:-6px;">
            <div id="lv10Bar" style="width:100%;height:100%;background:linear-gradient(90deg,#7BC4FA,#DFBA6E);transition:background 0.2s;"></div>
          </div>
          <div class="poker-card" id="lv10Card"></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;width:100%;">
            <button type="button" class="btn-green" id="lv10Pass">✓ 放行（真）</button>
            <button type="button" class="btn-danger anim-pulse" id="lv10Check">💥 我要验牌！</button>
          </div>
        </div>
      `;

      const countEl = stage.querySelector('#lv10Count');
      const timeEl = stage.querySelector('#lv10Time');
      const barEl = stage.querySelector('#lv10Bar');
      const cardEl = stage.querySelector('#lv10Card');
      const passBtn = stage.querySelector('#lv10Pass');
      const checkBtn = stage.querySelector('#lv10Check');

      let idx = 0;
      let timeLeft = 6.5;
      let locked = false;
      let lastTs = performance.now();

      const showCard = () => {
        timeLeft = 6.5;
        locked = false;
        countEl.textContent = `审验进度：${idx + 1} / ${cards.length}`;
        cardEl.innerHTML = cards[idx].html;
      };

      const judge = (choseCheck) => {
        if (locked) return;
        const cur = cards[idx];
        if (choseCheck === cur.isFake) {
          locked = true;
          if (choseCheck) {
            ctx.audio.slapTable();
            ctx.shake();
            const stamp = document.createElement('div');
            stamp.className = 'slam-stamp';
            stamp.innerHTML = '<span>我要验牌！</span>';
            cardEl.appendChild(stamp);
            ctx.roast('✦ 漂亮！一掌拍穿老千，好一双星穹火眼金睛！', 'happy');
          } else {
            ctx.audio.click();
            ctx.roast('嗯哼，确认为真牌，放行~', 'elegant');
          }

          ctx.timeout(() => {
            idx += 1;
            if (idx >= cards.length) {
              ctx.pass({ msg: '赌神附体！半程 BOSS 验牌试炼全胜✦', expr: 'happy' });
            } else {
              showCard();
            }
          }, choseCheck ? 950 : 450);
        } else {
          ctx.fail(7, cur.failRoast, 0, 'glare');
          timeLeft = 6.5;
        }
      };

      ctx.on(passBtn, 'click', () => judge(false));
      ctx.on(checkBtn, 'click', () => judge(true));

      const loop = (now) => {
        const dt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;
        if (!locked) {
          timeLeft = Math.max(0, timeLeft - dt);
          timeEl.textContent = `⏱ ${timeLeft.toFixed(1)}s`;
          if (barEl) {
            barEl.style.width = `${(timeLeft / 6.5) * 100}%`;
            barEl.style.background = timeLeft <= 2.2 ? '#F43F5E' : 'linear-gradient(90deg,#7BC4FA,#DFBA6E)';
          }
          if (timeLeft <= 0) {
            ctx.fail(7, '思考超时啦！星庭牌局不等人，再给你 6.5 秒！', 0, 'pout');
            timeLeft = 6.5;
          }
        }
        ctx.raf(loop);
      };

      showCard();
      ctx.raf(loop);
    }
  }
];
