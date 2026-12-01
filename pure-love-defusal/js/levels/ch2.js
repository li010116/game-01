/**
 * Chapter 2 (EP.05 - EP.08): 天台与修罗场的物理拆弹
 */

export const CHAPTER2_LEVELS = [
  /* ========================================================================
     EP.05 把黄毛转校生拖出镜头
     ======================================================================== */
  {
    id: 5,
    chapter: 2,
    chip: 'EP.05',
    tag: '紧急驱逐',
    title: '把黄毛转校生拖出镜头',
    prompt: '按住油腻黄毛转校生往右硬拖出教室门外，再拍开他的手锁死门！',
    initialMood: 'panic',
    initialLine: '呜哇！隔壁班那个叼着玫瑰花的金发转校生又往我这边滑过来了！快拦住他！',
    mount(ctx) {
      const stage = ctx.stageEl;
      stage.innerHTML = `
        <div class="lv5-room" id="lv5Room">
          <div style="position:absolute;left:10px;top:10px;z-index:3;">
            <span class="anime-pill danger" id="lv5Status">🚨 黄毛入侵中！向右拖出去！</span>
          </div>
          <div style="position:absolute;left:14px;bottom:18px;display:flex;align-items:center;gap:6px;">
            <img src="${ctx.getArtSrc('expr-panic')}" style="width:58px;height:58px;border-radius:14px;border:2.5px solid #FF5C8D;" alt="星野樱" />
            <span style="font-size:11px;font-weight:900;color:#BE185D;background:#FFF;padding:4px 8px;border-radius:10px;border:1.5px solid #FBCFE8;">纯爱安全区</span>
          </div>
          <div class="lv5-door-frame" id="lv5Door">教室门<br>👉<br>驱逐区</div>
          <div class="lv5-rival" id="lv5Rival">
            <img src="${ctx.getArtSrc('rival-blonde')}" alt="黄毛转校生" />
            <div style="font-size:11px;font-weight:900;color:#92400E;">✨ 杰克·黄 ✨<br>“小妹妹加个好友~”</div>
          </div>
          <button class="lv5-hand-grab hidden" id="lv5Hand" type="button" aria-label="拍开扒门的手">🖐️</button>
          <button class="anime-btn pink hidden" id="lv5Lock" type="button" style="position:absolute;right:16px;bottom:22px;z-index:9;">🔒 立刻锁死教室门！</button>
        </div>
      `;

      const rival = stage.querySelector('#lv5Rival');
      const status = stage.querySelector('#lv5Status');
      const hand = stage.querySelector('#lv5Hand');
      const lockBtn = stage.querySelector('#lv5Lock');

      let phase = 'drag'; // drag -> hand -> lock -> done
      let rx = 148;
      let dragging = false;
      let pid = null;
      let startClientX = 0;
      let startRx = 0;
      let handHits = 0;
      let lastTs = performance.now();

      const syncPos = () => {
        rival.style.left = `${rx}px`;
      };
      ctx.raf(() => {
        rx = Math.max(106, stage.clientWidth - 196);
        syncPos();
      });

      ctx.on(rival, 'pointerdown', (e) => {
        if (phase !== 'drag') return;
        e.preventDefault();
        ctx.startTimer();
        dragging = true;
        pid = e.pointerId;
        startClientX = e.clientX;
        startRx = rx;
        if (rival.setPointerCapture) rival.setPointerCapture(e.pointerId);
        ctx.audio.click();
      });

      ctx.on(rival, 'pointermove', (e) => {
        if (!dragging || e.pointerId !== pid || phase !== 'drag') return;
        const dx = e.clientX - startClientX;
        rx = Math.max(58, Math.min(stage.clientWidth - 36, startRx + dx));
        syncPos();

        if (rx >= stage.clientWidth - 78) {
          dragging = false;
          phase = 'hand';
          rival.classList.add('hidden');
          hand.classList.remove('hidden');
          status.textContent = '🖐️ 他扒住门框了！连拍 3 下把他拍出去！';
          ctx.audio.dodge();
          ctx.say('这家伙脸皮怎么这么厚！手还扒在门框上，快把他手拍下去！', 'pout');
        }
      });

      const release = (e) => {
        if (e.pointerId === pid) {
          dragging = false;
          pid = null;
        }
      };
      ctx.on(rival, 'pointerup', release);
      ctx.on(rival, 'pointercancel', release);

      ctx.on(hand, 'click', () => {
        if (phase !== 'hand') return;
        handHits += 1;
        ctx.audio.slap();
        hand.style.transform = `translateX(${handHits * 10}px) rotate(${handHits * 12}deg)`;
        if (handHits >= 3) {
          phase = 'lock';
          hand.classList.add('hidden');
          lockBtn.classList.remove('hidden');
          status.textContent = '✅ 拍出去了！快点击下方按钮把门反锁！';
          status.classList.remove('danger');
          ctx.say('趁现在！把教室门锁死，彻底断绝牛头人剧本！', 'smug');
        }
      });

      ctx.on(lockBtn, 'click', () => {
        if (phase !== 'lock') return;
        phase = 'done';
        ctx.audio.stamp();
        ctx.pass({ msg: '黄毛驱逐成功！纯爱教室结界已反锁♥', mood: 'love' });
      });

      let rafId = 0;
      const tick = (now) => {
        if (phase === 'done') return;
        const dt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;
        if (phase === 'drag' && !dragging) {
          rx -= 36 * dt;
          syncPos();
          if (rx <= 66) {
            ctx.fail('警报！黄毛滑进搭讪距离了！抓住他使劲往右边门外拖！', { mood: 'panic', pain: 9 });
            rx = Math.max(130, stage.clientWidth - 155);
            syncPos();
          }
        }
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
      ctx.addCleanup(() => cancelAnimationFrame(rafId));
    }
  },

  /* ========================================================================
     EP.06 天台狂风消音器（双解法：拉低风速滑块 OR 手抓告白文字）
     ======================================================================== */
  {
    id: 6,
    chapter: 2,
    chip: 'EP.06',
    tag: '脑洞破框',
    title: '天台狂风消音器',
    prompt: '12 级台风把表白吹散了！让男主听清【我最喜欢你了！】（有隐藏神解法）',
    initialMood: 'blush',
    initialLine: '我——最——喜——欢——你——了！（可恶，风太大他光顾着喊“啊？你说啥？”）',
    mount(ctx) {
      const stage = ctx.stageEl;
      stage.innerHTML = `
        <div class="lv6-sky" id="lv6Sky">
          <div class="lv6-wind-panel">
            <span>💨 天台风速</span>
            <input id="lv6Slider" type="range" min="0" max="12" value="12" aria-label="天台风速调节" />
            <span id="lv6WindVal" style="width:42px;text-align:right;color:#2563EB;">12级</span>
          </div>
          <div style="text-align:center;z-index:2;margin-top:8px;">
            <span class="anime-pill" id="lv6Sub">男主：“啊？风太大我听不清！！”</span>
          </div>
          <div id="lv6WordsLayer" style="position:relative;flex:1;width:100%;"></div>
          <div style="display:flex;justify-content:center;gap:6px;z-index:3;" id="lv6Slots">
            <span class="anime-pill" data-idx="0">？</span>
            <span class="anime-pill" data-idx="1">？？？</span>
            <span class="anime-pill" data-idx="2">？</span>
            <span class="anime-pill" data-idx="3">！！</span>
          </div>
        </div>
      `;

      const slider = stage.querySelector('#lv6Slider');
      const windVal = stage.querySelector('#lv6WindVal');
      const sub = stage.querySelector('#lv6Sub');
      const wordsLayer = stage.querySelector('#lv6WordsLayer');
      const slotEls = Array.from(stage.querySelectorAll('#lv6Slots .anime-pill'));

      const tokens = ['我', '最喜欢', '你', '了！'];
      const caught = [false, false, false, false];
      let windLevel = 12;
      let settled = false;

      const nodes = tokens.map((txt, i) => {
        const el = document.createElement('button');
        el.type = 'button';
        el.className = 'lv6-word';
        el.textContent = txt;
        wordsLayer.appendChild(el);
        const item = {
          el,
          idx: i,
          x: 24 + i * 64,
          y: 26 + (i % 2) * 58,
          vx: (i % 2 === 0 ? 1 : -1) * (120 + i * 24),
          vy: (i % 2 === 0 ? 90 : -95)
        };
        ctx.on(el, 'pointerdown', () => {
          if (settled || caught[i]) return;
          ctx.startTimer();
          caught[i] = true;
          el.classList.add('caught');
          el.style.display = 'none';
          slotEls[i].textContent = txt;
          slotEls[i].style.background = '#FFE4EE';
          ctx.audio.pop();
          if (caught.every(Boolean)) {
            settled = true;
            ctx.pass({ msg: '徒手抓回全部告白字块！天台风也吹不散这句喜欢♥', mood: 'love' });
          }
        });
        return item;
      });

      ctx.on(slider, 'input', () => {
        ctx.startTimer();
        windLevel = Number(slider.value);
        windVal.textContent = `${windLevel}级`;
        if (windLevel <= 1 && !settled) {
          settled = true;
          ctx.setFlag('windSliderHero', true);
          sub.textContent = '男主：“听得一清二楚！！我也最喜欢你！”';
          slotEls.forEach((s, i) => {
            s.textContent = tokens[i];
            s.style.background = '#FFE4EE';
          });
          nodes.forEach((n) => { n.el.style.display = 'none'; });
          ctx.pass({ msg: '天才脑洞！直接把天台台风调到 0 级，这才是专业拆雷♥', mood: 'shock' });
        } else if (windLevel <= 5) {
          sub.textContent = '男主：“诶？风变小了，好像听见‘喜欢’了！”';
          ctx.say('哇！你居然可以直接拖动右上角风速条？！再往左拉到底试试！', 'happy');
        }
      });

      let lastTs = performance.now();
      let rafId = 0;
      const tick = (now) => {
        if (settled) return;
        const dt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;
        const w = Math.max(220, wordsLayer.clientWidth - 76);
        const h = Math.max(110, wordsLayer.clientHeight - 40);
        const scale = Math.max(0.15, windLevel / 12);

        for (const n of nodes) {
          if (caught[n.idx]) continue;
          n.x += n.vx * scale * dt;
          n.y += n.vy * scale * dt;
          if (n.x < 4) { n.x = 4; n.vx = Math.abs(n.vx); }
          if (n.x > w) { n.x = w; n.vx = -Math.abs(n.vx); }
          if (n.y < 4) { n.y = 4; n.vy = Math.abs(n.vy); }
          if (n.y > h) { n.y = h; n.vy = -Math.abs(n.vy); }
          n.el.style.left = `${n.x}px`;
          n.el.style.top = `${n.y}px`;
        }
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
      ctx.addCleanup(() => cancelAnimationFrame(rafId));
    }
  },

  /* ========================================================================
     EP.07 用创可贴封住死亡 Flag
     ======================================================================== */
  {
    id: 7,
    chapter: 2,
    chip: 'EP.07',
    tag: '极速封印',
    title: '创可贴封住死亡 Flag',
    prompt: '在男主把 5 句经典 BE/好人卡台词念完前，火速点击贴上【纯爱封口贴】！',
    initialMood: 'panic',
    initialLine: '不好！他眼神突然开始深情望向远方了！快拿封口贴堵住他的嘴！',
    mount(ctx) {
      const stage = ctx.stageEl;
      stage.innerHTML = `
        <div class="lv7-arena">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="anime-pill danger">⚠️ 死亡 Flag 吟唱中</span>
            <span class="anime-pill" id="lv7Count">已封印：0 / 5</span>
          </div>
          <div id="lv7Field" style="position:relative;flex:1;width:100%;overflow:hidden;"></div>
          <div style="text-align:center;font-size:12px;font-weight:900;color:#92400E;background:#FEF3C7;padding:6px 10px;border-radius:10px;border:1.5px solid #F59E0B;">
            🩹 猛戳冒出来的红字气泡，啪一声贴上纯爱封口胶带！
          </div>
        </div>
      `;

      const field = stage.querySelector('#lv7Field');
      const countEl = stage.querySelector('#lv7Count');

      const flagLines = [
        { text: '“等学园祭结束我就有话对你说…”', ms: 3400 },
        { text: '“其实我下学期可能要转学了…”', ms: 3200 },
        { text: '“能和你做一辈子好朋友真好！”', ms: 3000 },
        { text: '“你真是个温柔的好女孩，但是…”', ms: 2900 },
        { text: '🔥“今晚月色真美，但风有点凉快”', ms: 2600, gold: true }
      ];

      let sealedCount = 0;
      let cursor = 0;
      let activeBubble = null;
      let settled = false;

      const spawnNext = () => {
        if (settled) return;
        const spec = flagLines[cursor % flagLines.length];
        cursor += 1;

        const el = document.createElement('button');
        el.type = 'button';
        el.className = `lv7-bubble${spec.gold ? ' gold' : ''}`;
        el.innerHTML = `
          <div>${spec.text}</div>
          <div class="meter-bar" style="height:5px;margin-top:5px;"><div class="meter-fill danger" style="width:0%"></div></div>
        `;
        const maxW = Math.max(100, field.clientWidth - 216);
        const maxH = Math.max(60, field.clientHeight - 78);
        el.style.left = `${10 + Math.random() * maxW}px`;
        el.style.top = `${10 + Math.random() * maxH}px`;
        field.appendChild(el);

        const bar = el.querySelector('.meter-fill');
        const born = performance.now();
        let done = false;

        activeBubble = {
          el,
          update(now) {
            if (done) return;
            const pct = Math.min(100, ((now - born) / spec.ms) * 100);
            bar.style.width = `${pct}%`;
            if (pct >= 100) {
              done = true;
              el.remove();
              activeBubble = null;
              ctx.fail('糟了！这句死亡 Flag 被他完整念出口了！下一句快贴住！', { mood: 'cry', pain: 9 });
              ctx.timeout(spawnNext, 320);
            }
          }
        };

        ctx.on(el, 'pointerdown', () => {
          if (done || settled) return;
          ctx.startTimer();
          done = true;
          activeBubble = null;
          ctx.audio.tape();
          el.classList.add('sealed');
          const stamp = document.createElement('div');
          stamp.className = 'lv7-tape-stamp';
          stamp.textContent = '🩹 纯爱封口贴 · 禁言！';
          el.appendChild(stamp);

          sealedCount += 1;
          countEl.textContent = `已封印：${sealedCount} / 5`;
          ctx.timeout(() => el.remove(), 420);

          if (sealedCount >= 5) {
            settled = true;
            ctx.pass({ msg: '五连封口贴！男主嘴上贴满胶带再也立不了 Flag 啦♪', mood: 'smug' });
          } else {
            ctx.say(`封得漂亮！第 ${sealedCount} 颗 Flag 哑火，下一句来了！`, 'happy');
            ctx.timeout(spawnNext, 260);
          }
        });
      };

      ctx.timeout(spawnNext, 250);

      let rafId = 0;
      const tick = (now) => {
        if (settled) return;
        if (activeBubble) activeBubble.update(now);
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
      ctx.addCleanup(() => cancelAnimationFrame(rafId));
    }
  },

  /* ========================================================================
     EP.08 粉碎 120cm 社交距离
     ======================================================================== */
  {
    id: 8,
    chapter: 2,
    chip: 'EP.08',
    tag: '强行贴贴',
    title: '粉碎 120cm 社交距离',
    prompt: '往中间拖拽或狂按推挤按钮，把两人距离压到 10cm 以内并稳住 1.2 秒！',
    initialMood: 'blush',
    initialLine: '长椅明明这么宽，坐这么近……是不是太、太让人心跳加速了啦！',
    mount(ctx) {
      const stage = ctx.stageEl;
      stage.innerHTML = `
        <div class="lv8-bench-area">
          <div style="width:100%;display:flex;justify-content:space-between;align-items:center;">
            <span class="anime-pill">📏 当前距离：<strong id="lv8Dist">120 cm</strong></span>
            <span class="anime-pill" id="lv8LockTxt">贴贴锁定：0%</span>
          </div>
          <div class="lv8-track" id="lv8Track">
            <div style="position:absolute;left:50%;top:12px;transform:translateX(-50%);font-size:20px;opacity:0.4;" id="lv8Heart">💗</div>
            <div class="lv8-actor" id="lv8Left">
              <img src="${ctx.getArtSrc('expr-blush')}" alt="星野樱" />
              <span style="font-size:10px;font-weight:900;color:#BE185D;">星野 樱</span>
            </div>
            <div class="lv8-actor" id="lv8Right" style="border-color:#3B82F6;">
              <div style="width:56px;height:56px;border-radius:10px;background:#DBEAFE;display:grid;place-items:center;font-size:30px;">👦</div>
              <span style="font-size:10px;font-weight:900;color:#1D4ED8;">木头男主</span>
            </div>
          </div>
          <div style="width:100%;display:flex;flex-direction:column;gap:7px;">
            <div class="meter-bar"><div class="meter-fill" id="lv8Fill" style="width:0%"></div></div>
            <button class="anime-btn pink" id="lv8Push" type="button">👉 给我往中间靠紧点！ 👈（可拖拽或连点）</button>
          </div>
        </div>
      `;

      const track = stage.querySelector('#lv8Track');
      const leftEl = stage.querySelector('#lv8Left');
      const rightEl = stage.querySelector('#lv8Right');
      const distEl = stage.querySelector('#lv8Dist');
      const lockTxt = stage.querySelector('#lv8LockTxt');
      const fillEl = stage.querySelector('#lv8Fill');
      const heartEl = stage.querySelector('#lv8Heart');
      const pushBtn = stage.querySelector('#lv8Push');

      // sep represents separation from 0 (touching) to 120 (far apart)
      let sep = 120;
      let holdMs = 0;
      let settled = false;
      let dragSide = null;
      let lastX = 0;

      const renderPos = () => {
        const tw = track.clientWidth || 320;
        const actorW = 78;
        const center = tw / 2;
        const maxSpread = Math.max(24, (tw - actorW * 2 - 16) / 2);
        const offset = (sep / 120) * maxSpread;
        leftEl.style.left = `${center - actorW - offset}px`;
        rightEl.style.left = `${center + offset}px`;
        distEl.textContent = `${Math.round(sep)} cm`;
        const pct = Math.min(100, Math.round((holdMs / 1200) * 100));
        fillEl.style.width = `${pct}%`;
        lockTxt.textContent = `贴贴锁定：${pct}%`;
        heartEl.style.opacity = sep <= 14 ? '1' : '0.3';
        heartEl.style.transform = `translateX(-50%) scale(${sep <= 14 ? 1.45 : 1})`;
      };
      ctx.raf(renderPos);

      ctx.on(pushBtn, 'pointerdown', () => {
        if (settled) return;
        ctx.startTimer();
        sep = Math.max(0, sep - 22);
        ctx.audio.pop();
        renderPos();
      });

      const startActorDrag = (side) => (e) => {
        e.preventDefault();
        ctx.startTimer();
        dragSide = side;
        lastX = e.clientX;
        if (e.currentTarget.setPointerCapture) e.currentTarget.setPointerCapture(e.pointerId);
      };

      ctx.on(leftEl, 'pointerdown', startActorDrag('left'));
      ctx.on(rightEl, 'pointerdown', startActorDrag('right'));

      ctx.on(window, 'pointermove', (e) => {
        if (!dragSide || settled) return;
        const dx = e.clientX - lastX;
        lastX = e.clientX;
        if (dragSide === 'left') sep = Math.max(0, Math.min(120, sep - dx * 0.95));
        else sep = Math.max(0, Math.min(120, sep + dx * 0.95));
        renderPos();
      });

      const endDrag = () => { dragSide = null; };
      ctx.on(window, 'pointerup', endDrag);
      ctx.on(window, 'pointercancel', endDrag);

      let lastTs = performance.now();
      let rafId = 0;
      const tick = (now) => {
        if (settled) return;
        const dt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;

        // Shy spring-back resistance!
        if (!dragSide) {
          sep = Math.min(120, sep + (sep < 22 ? 32 : 24) * dt);
        }

        if (sep <= 12) {
          holdMs += dt * 1000;
          if (holdMs >= 1200) {
            settled = true;
            renderPos();
            ctx.pass({ msg: '肩膀成功贴贴！全剧最甜 0 厘米名场面达成♥', mood: 'love' });
            return;
          }
        } else {
          holdMs = Math.max(0, holdMs - dt * 520);
        }

        renderPos();
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
      ctx.addCleanup(() => cancelAnimationFrame(rafId));
    }
  }
];
