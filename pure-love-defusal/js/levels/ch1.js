/**
 * Chapter 1 (EP.01 - EP.04): 校园日常的青梅危局
 */

export const CHAPTER1_LEVELS = [
  /* ========================================================================
     EP.01 长腿的直球选项
     ======================================================================== */
  {
    id: 1,
    chapter: 1,
    chip: 'EP.01',
    tag: '开局',
    title: '长腿的直球选项',
    prompt: '抓住害羞逃跑的【直球告白选项】，绝不能选钢铁直男回复！',
    initialMood: 'happy',
    initialLine: '这周末樱花满开了呢……你要不要，和我两个人一起去神社呀？',
    mount(ctx) {
      const stage = ctx.stageEl;
      stage.innerHTML = `
        <div class="lv1-wrap">
          <div class="lv1-hero">
            <img class="lv1-chibi" id="lv1Chibi" src="${ctx.getArtSrc('chibi-welcome')}" alt="星野樱迎宾" />
            <span class="anime-pill">🌸 樱丘学园 · 第 1 集名场面</span>
          </div>
          <div class="lv1-choices">
            <div class="lv1-slot" id="lv1Slot">（直球选项原本在这里）</div>
            <button class="anime-btn danger" id="lv1Trap" type="button">🎮 抱歉，周末我要在家打排位上分</button>
          </div>
        </div>
        <button class="lv1-runner" id="lv1Runner" type="button">
          <span id="lv1RunText">💖 好呀！只有我们两个人！</span>
        </button>
      `;

      const chibi = stage.querySelector('#lv1Chibi');
      const slot = stage.querySelector('#lv1Slot');
      const trap = stage.querySelector('#lv1Trap');
      const runner = stage.querySelector('#lv1Runner');
      const runText = stage.querySelector('#lv1RunText');

      let catches = 0;

      const snapToSlot = () => {
        const sRect = stage.getBoundingClientRect();
        const rRect = slot.getBoundingClientRect();
        const left = Math.max(8, rRect.left - sRect.left + (rRect.width - runner.offsetWidth) / 2);
        const top = Math.max(8, rRect.top - sRect.top + (rRect.height - runner.offsetHeight) / 2);
        runner.style.left = `${left}px`;
        runner.style.top = `${top}px`;
      };
      ctx.raf(snapToSlot);
      ctx.on(window, 'resize', () => { if (catches === 0 || catches >= 3) snapToSlot(); });

      ctx.on(trap, 'click', () => {
        ctx.startTimer();
        chibi.src = ctx.getArtSrc('chibi-panic');
        ctx.fail('哼！！周末打排位比跟青梅赏樱还重要吗？！胃痛值飙升！', { mood: 'pout', pain: 10 });
      });

      ctx.on(runner, 'pointerdown', (e) => {
        e.stopPropagation();
        ctx.startTimer();
        if (catches >= 3) return;
        catches += 1;

        const w = stage.clientWidth;
        const rw = runner.offsetWidth;

        if (catches === 1) {
          ctx.audio.dodge();
          runner.classList.add('escaped');
          runText.textContent = '🏃💨 好呀只有我们俩！(害羞逃跑中)';
          slot.textContent = '哎呀！直球选项害羞长腿跑了！';
          runner.style.left = '12px';
          runner.style.top = '16px';
          chibi.src = ctx.getArtSrc('chibi-blush');
          ctx.say('呀啊！那个选项怎么自己害羞跑掉了？！快把它抓回来呀！', 'blush');
        } else if (catches === 2) {
          ctx.audio.dodge();
          runText.textContent = '💦 别追了我要冒蒸汽了！';
          runner.style.left = `${Math.max(12, w - rw - 12)}px`;
          runner.style.top = '88px';
          ctx.say('它躲到右边喘气去了！趁现在一把按住它！', 'panic');
        } else {
          runner.classList.remove('escaped');
          runText.textContent = '✓ 💖 好呀！只有我们两个人！';
          chibi.src = ctx.getArtSrc('chibi-cheer');
          snapToSlot();
          ctx.pass({ msg: '直球锁定！樱嘴角已经压不住啦♥', mood: 'love' });
        }
      });
    }
  },

  /* ========================================================================
     EP.02 抢下败犬理发剪
     ======================================================================== */
  {
    id: 2,
    chapter: 1,
    chip: 'EP.02',
    tag: '败犬预警',
    title: '抢下败犬理发剪',
    prompt: '按住剪刀往下拖进【纯爱回收箱】，绝不能让黑长直青梅剪短发！',
    initialMood: 'cry',
    initialLine: '听说……剪掉长发就能告别过去的自己。我是不是也该剪短了呢……',
    mount(ctx) {
      const stage = ctx.stageEl;
      stage.innerHTML = `
        <div class="lv2-arena">
          <div class="lv2-hair-zone" id="lv2HairZone">
            <img src="${ctx.getArtSrc('expr-cry')}" id="lv2Face" style="width:52px;height:52px;border-radius:12px;border:2px solid #FF8BB3;" alt="黑长直" />
            <div style="flex:1;">
              <div style="font-size:12.5px;font-weight:900;color:#9D174D;">🚨 黑长直发梢防线（<span id="lv2Round">第 1 / 2 把</span>）</div>
              <div class="meter-bar" style="margin-top:5px;"><div class="meter-fill danger" id="lv2Danger" style="width:20%"></div></div>
            </div>
          </div>
          <div class="lv2-bin" id="lv2Bin">🗑️ 纯爱回收箱 · 把剪刀拖到这里彻底销毁！</div>
        </div>
        <div class="lv2-scissors" id="lv2Scissors" role="button" aria-label="败犬剪刀">✂️</div>
      `;

      const sc = stage.querySelector('#lv2Scissors');
      const bin = stage.querySelector('#lv2Bin');
      const dangerFill = stage.querySelector('#lv2Danger');
      const roundLabel = stage.querySelector('#lv2Round');
      const faceImg = stage.querySelector('#lv2Face');

      let round = 1;
      let dragging = false;
      let activePid = null;
      let scX = 0;
      let scY = 175;
      let grabDx = 0;
      let grabDy = 0;
      let lastTs = performance.now();
      let settled = false;

      const resetScissors = () => {
        scX = (stage.clientWidth - 84) / 2 + (round === 2 ? 42 : -24);
        scY = 172;
        sc.style.left = `${scX}px`;
        sc.style.top = `${scY}px`;
      };
      ctx.raf(resetScissors);

      const isOverBin = () => {
        const scRect = sc.getBoundingClientRect();
        const bRect = bin.getBoundingClientRect();
        const cx = scRect.left + scRect.width / 2;
        const cy = scRect.top + scRect.height / 2;
        return cx >= bRect.left - 10 && cx <= bRect.right + 10 && cy >= bRect.top - 12 && cy <= bRect.bottom + 12;
      };

      ctx.on(sc, 'pointerdown', (e) => {
        e.preventDefault();
        ctx.startTimer();
        dragging = true;
        activePid = e.pointerId;
        sc.classList.add('grabbed');
        if (sc.setPointerCapture) sc.setPointerCapture(e.pointerId);
        const sRect = stage.getBoundingClientRect();
        grabDx = (e.clientX - sRect.left) - scX;
        grabDy = (e.clientY - sRect.top) - scY;
        ctx.audio.click();
      });

      ctx.on(sc, 'pointermove', (e) => {
        if (!dragging || e.pointerId !== activePid) return;
        const sRect = stage.getBoundingClientRect();
        scX = Math.max(6, Math.min(stage.clientWidth - 90, (e.clientX - sRect.left) - grabDx));
        scY = Math.max(20, Math.min(stage.clientHeight - 86, (e.clientY - sRect.top) - grabDy));
        sc.style.left = `${scX}px`;
        sc.style.top = `${scY}px`;
        bin.classList.toggle('hot', isOverBin());
      });

      const release = (e) => {
        if (!dragging || (activePid !== null && e.pointerId !== activePid)) return;
        dragging = false;
        activePid = null;
        sc.classList.remove('grabbed');
        bin.classList.remove('hot');

        if (isOverBin()) {
          ctx.audio.crack();
          if (round === 1) {
            round = 2;
            roundLabel.textContent = '第 2 / 2 把（备用剪刀！）';
            sc.textContent = '✂️';
            faceImg.src = ctx.getArtSrc('expr-shock');
            ctx.say('太好了！等等——她书包里居然藏了第二把备用剪刀！！快再抢下来！', 'shock');
            resetScissors();
          } else {
            settled = true;
            faceImg.src = ctx.getArtSrc('expr-blush');
            ctx.pass({ msg: '成功守住黑长直！败犬魔咒被你当场粉碎啦♥', mood: 'blush' });
          }
        }
      };

      ctx.on(sc, 'pointerup', release);
      ctx.on(sc, 'pointercancel', release);

      let rafId = 0;
      const tick = (now) => {
        if (settled) return;
        const dt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;

        if (!dragging) {
          const speed = round === 1 ? 30 : 44;
          scY -= speed * dt;
          scX += Math.sin(now / 260) * (round === 2 ? 26 : 12) * dt;
          scX = Math.max(12, Math.min(stage.clientWidth - 96, scX));
          sc.style.left = `${scX}px`;
          sc.style.top = `${scY}px`;

          if (scY <= 58) {
            ctx.fail('咔嚓一声差点剪断黑长直！快把剪刀往下拽进回收箱！', { mood: 'cry', pain: 10 });
            resetScissors();
          }
        }

        const pct = Math.max(5, Math.min(100, Math.round(((200 - scY) / 145) * 100)));
        dangerFill.style.width = `${pct}%`;
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
      ctx.addCleanup(() => cancelAnimationFrame(rafId));
    }
  },

  /* ========================================================================
     EP.03 雨天只能有一把伞
     ======================================================================== */
  {
    id: 3,
    chapter: 1,
    chip: 'EP.03',
    tag: '共伞福利',
    title: '雨天只能有一把伞',
    prompt: '销毁钢铁直男多带的 3 把备用伞（防风伞需长按掰断），只留粉色小伞！',
    initialMood: 'pout',
    initialLine: '明明下这么大雨，你包里怎么背着四把伞啊？！这样还怎么共撑一把伞嘛…',
    mount(ctx) {
      const stage = ctx.stageEl;
      stage.innerHTML = `
        <div class="lv3-rain">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="anime-pill">🌧️ 放学雷阵雨</span>
            <span class="anime-pill" id="lv3Left">多余雨伞：3 把</span>
          </div>
          <div class="lv3-grid">
            <button class="lv3-umb" id="u1" type="button">
              <span style="font-size:32px;">☂️</span>
              <strong style="font-size:12.5px;">便利店透明伞</strong>
              <span style="font-size:10.5px;opacity:0.85;">轻点 1 下吹飞</span>
            </button>
            <button class="lv3-umb" id="u2" type="button">
              <span style="font-size:32px;">🌂</span>
              <strong style="font-size:12.5px;">黑色折叠伞</strong>
              <span id="u2Tip" style="font-size:10.5px;opacity:0.85;">连点 2 下折断</span>
            </button>
            <button class="lv3-umb" id="u3" type="button">
              <span style="font-size:32px;">🛡️</span>
              <strong style="font-size:12.5px;">十骨防风钢伞</strong>
              <span style="font-size:10.5px;opacity:0.85;">长按 0.8s 掰断</span>
              <span class="lv3-hold-bar"><i id="u3Fill"></i></span>
            </button>
            <button class="lv3-umb pink-keep" id="uPink" type="button">
              <span style="font-size:32px;">🌸</span>
              <strong style="font-size:12.5px;">樱花粉小伞</strong>
              <span style="font-size:10.5px;color:#FFE4EE;">♥ 留着共撑！</span>
            </button>
          </div>
          <div style="text-align:center;font-size:11.5px;opacity:0.9;">提示：绝不能弄坏右下角的樱花粉小伞！</div>
        </div>
      `;

      const u1 = stage.querySelector('#u1');
      const u2 = stage.querySelector('#u2');
      const u2Tip = stage.querySelector('#u2Tip');
      const u3 = stage.querySelector('#u3');
      const u3Fill = stage.querySelector('#u3Fill');
      const uPink = stage.querySelector('#uPink');
      const leftLabel = stage.querySelector('#lv3Left');

      const broken = { u1: false, u2: false, u3: false };
      let u2Hits = 0;

      const checkWin = () => {
        const rem = ['u1', 'u2', 'u3'].filter((k) => !broken[k]).length;
        leftLabel.textContent = `多余雨伞：${rem} 把`;
        if (rem === 0) {
          ctx.pass({ msg: '只剩一把粉色小伞啦！肩膀靠得这么近…心跳好快♥', mood: 'blush' });
        }
      };

      ctx.on(u1, 'click', () => {
        ctx.startTimer();
        if (broken.u1) return;
        broken.u1 = true;
        u1.classList.add('broken');
        ctx.audio.crack();
        ctx.say('漂亮！透明伞随风起飞了！还剩两把多余的！', 'happy');
        checkWin();
      });

      ctx.on(u2, 'click', () => {
        ctx.startTimer();
        if (broken.u2) return;
        u2Hits += 1;
        ctx.audio.slap();
        if (u2Hits === 1) {
          u2Tip.textContent = '裂开了！再点 1 下！';
          u2.style.transform = 'rotate(-6deg)';
        } else {
          broken.u2 = true;
          u2.classList.add('broken');
          ctx.audio.crack();
          ctx.say('折叠伞报废！就差最后那把钢铁直男防风伞了！', 'smug');
          checkWin();
        }
      });

      // Hold-to-bend steel umbrella
      let holding = false;
      let holdStart = 0;
      let holdRaf = 0;

      const stopHold = () => {
        if (!holding) return;
        holding = false;
        cancelAnimationFrame(holdRaf);
        if (!broken.u3) u3Fill.style.width = '0%';
      };

      const stepHold = () => {
        if (!holding || broken.u3) return;
        const pct = Math.min(100, ((performance.now() - holdStart) / 760) * 100);
        u3Fill.style.width = `${pct}%`;
        if (pct >= 100) {
          holding = false;
          broken.u3 = true;
          u3.classList.add('broken');
          ctx.audio.crack();
          checkWin();
          return;
        }
        holdRaf = requestAnimationFrame(stepHold);
      };

      ctx.on(u3, 'pointerdown', (e) => {
        e.preventDefault();
        ctx.startTimer();
        if (broken.u3) return;
        holding = true;
        holdStart = performance.now();
        ctx.audio.click();
        holdRaf = requestAnimationFrame(stepHold);
      });
      ctx.on(window, 'pointerup', stopHold);
      ctx.on(window, 'pointercancel', stopHold);
      ctx.addCleanup(() => cancelAnimationFrame(holdRaf));

      ctx.on(uPink, 'click', () => {
        ctx.startTimer();
        ctx.fail('喂！！你把唯一能共撑的粉色小伞弄坏，咱俩要淋成落汤鸡啦！', { mood: 'panic', pain: 10 });
      });
    }
  },

  /* ========================================================================
     EP.04 热可可贴脸杀
     ======================================================================== */
  {
    id: 4,
    chapter: 1,
    chip: 'EP.04',
    tag: '温柔微操',
    title: '热可可贴脸杀',
    prompt: '先从贩卖机买对【热可可】，再轻轻拖到樱的脸颊旁（别太猛会烫到！）',
    initialMood: 'happy',
    initialLine: '呼……晚风有点冷呢。自动贩卖机就在旁边，你会给我买什么呀？',
    mount(ctx) {
      const stage = ctx.stageEl;

      const renderMachine = () => {
        const drinks = [
          { id: 'cocoa', emoji: '☕', name: '暖呼呼热可可', tag: 'HOT 55℃', ok: true },
          { id: 'ice', emoji: '🧊', name: '超冰美式咖啡', tag: 'ICE 0℃', ok: false, roast: '大冷天请青梅喝冰美式？你真是凭实力单身啊！' },
          { id: 'water', emoji: '💧', name: '常温矿泉水', tag: '多喝热水', ok: false, roast: '虽然不出错，但浪漫指数直接归零了啦！' },
          { id: 'wasabi', emoji: '🧪', name: '芥末怪味汽水', tag: '整蛊限定', ok: false, roast: '呜哇！你是想谋杀青梅竹马吗？！' }
        ].sort(() => Math.random() - 0.5);

        stage.innerHTML = `
          <div class="lv4-machine">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span class="anime-pill">🏪 校园自动贩卖机</span>
              <span style="font-size:11.5px;font-weight:800;color:#9D4B6C;">步骤 1 / 2：选购热饮</span>
            </div>
            <div class="lv4-shelf">
              ${drinks.map((d) => `
                <button class="lv4-drink" data-id="${d.id}" type="button">
                  <span style="font-size:30px;">${d.emoji}</span>
                  <strong style="font-size:13px;">${d.name}</strong>
                  <span style="font-size:10px;font-weight:800;color:${d.ok ? '#DC2626' : '#64748B'};">${d.tag}</span>
                </button>
              `).join('')}
            </div>
            <div style="text-align:center;font-size:11.5px;color:#8C6D80;font-weight:700;">恋爱番经典福利回，千万别选错直男饮品！</div>
          </div>
        `;

        stage.querySelectorAll('.lv4-drink').forEach((btn) => {
          ctx.on(btn, 'click', () => {
            ctx.startTimer();
            const picked = drinks.find((x) => x.id === btn.dataset.id);
            if (!picked.ok) {
              ctx.fail(picked.roast, { mood: 'pout', pain: 8 });
              return;
            }
            ctx.audio.pop();
            ctx.say('买到热可可啦！现在轻轻拖到我脸颊旁边…不许太用力砸过来哦！', 'blush');
            renderCheekPhase();
          });
        });
      };

      const renderCheekPhase = () => {
        stage.innerHTML = `
          <div class="lv4-cheek-stage" id="lv4Area">
            <span class="anime-pill">步骤 2 / 2：慢慢把热可可贴到樱的右脸颊</span>
            <div style="position:relative;display:inline-block;">
              <img src="${ctx.getArtSrc('expr-blush')}" style="width:138px;height:138px;border-radius:22px;border:3px solid #FF8BB3;box-shadow:0 8px 20px rgba(255,92,141,0.22);" alt="星野樱" />
              <div id="lv4Target" style="position:absolute;right:8px;bottom:24px;width:48px;height:48px;border-radius:50%;border:2.5px dashed #FF4D88;background:rgba(255,92,141,0.2);display:grid;place-items:center;font-size:11px;font-weight:900;color:#BE185D;">贴这里</div>
            </div>
            <div style="width:82%;">
              <div class="meter-bar"><div class="meter-fill" id="lv4Warm" style="width:0%"></div></div>
            </div>
            <div class="lv4-cocoa-can" id="lv4Can" style="left:22px;bottom:22px;">
              <span style="font-size:26px;">☕</span>
              <span>热可可</span>
            </div>
          </div>
        `;

        const can = stage.querySelector('#lv4Can');
        const target = stage.querySelector('#lv4Target');
        const warmFill = stage.querySelector('#lv4Warm');

        let dragging = false;
        let pid = null;
        let cx = 22;
        let cy = stage.clientHeight - 106;
        let lastX = 0;
        let lastY = 0;
        let holdMs = 0;
        let settled = false;

        const resetCan = () => {
          cx = 22;
          cy = Math.max(160, stage.clientHeight - 108);
          can.style.left = `${cx}px`;
          can.style.top = `${cy}px`;
          can.style.bottom = 'auto';
          holdMs = 0;
          warmFill.style.width = '0%';
        };
        ctx.raf(resetCan);

        ctx.on(can, 'pointerdown', (e) => {
          e.preventDefault();
          dragging = true;
          pid = e.pointerId;
          lastX = e.clientX;
          lastY = e.clientY;
          if (can.setPointerCapture) can.setPointerCapture(e.pointerId);
          ctx.audio.click();
        });

        ctx.on(can, 'pointermove', (e) => {
          if (!dragging || e.pointerId !== pid || settled) return;
          const speed = Math.hypot(e.clientX - lastX, e.clientY - lastY);
          lastX = e.clientX;
          lastY = e.clientY;

          const sRect = stage.getBoundingClientRect();
          cx = Math.max(6, Math.min(stage.clientWidth - 72, e.clientX - sRect.left - 33));
          cy = Math.max(6, Math.min(stage.clientHeight - 88, e.clientY - sRect.top - 41));
          can.style.left = `${cx}px`;
          can.style.top = `${cy}px`;

          const tRect = target.getBoundingClientRect();
          const cRect = can.getBoundingClientRect();
          const dist = Math.hypot(
            (cRect.left + cRect.width / 2) - (tRect.left + tRect.width / 2),
            (cRect.top + cRect.height / 2) - (tRect.top + tRect.height / 2)
          );

          if (dist < 46) {
            if (speed > 42) {
              dragging = false;
              ctx.fail('好烫好烫！！你这是拿着 55℃ 热可可往脸颊上砸呀！慢一点啦！', { mood: 'shock', pain: 8 });
              resetCan();
              return;
            }
            holdMs += 45;
            warmFill.style.width = `${Math.min(100, (holdMs / 360) * 100)}%`;
            if (holdMs >= 360) {
              settled = true;
              ctx.pass({ msg: '呜哇…好暖和…你这家伙偶尔也挺温柔的嘛♥', mood: 'blush' });
            }
          }
        });

        const endDrag = (e) => {
          if (e.pointerId === pid) {
            dragging = false;
            pid = null;
          }
        };
        ctx.on(can, 'pointerup', endDrag);
        ctx.on(can, 'pointercancel', endDrag);
      };

      renderMachine();
    }
  }
];
