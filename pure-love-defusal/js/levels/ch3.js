/**
 * Chapter 3 (EP.09 - EP.12): 高能胃痛预警与脑洞反转
 */

export const CHAPTER3_LEVELS = [
  /* ========================================================================
     EP.09 限时撤回直男发言
     ======================================================================== */
  {
    id: 9,
    chapter: 3,
    chip: 'EP.09',
    tag: '情商抢救',
    title: '限时撤回直男发言',
    prompt: '在自动发送前删光死刑回复，拼出 3 条高情商直球词条发送给樱！',
    initialMood: 'happy',
    initialLine: '叮咚~ 我刚给你发了新发卡的自拍哦！你觉得……好看吗？',
    mount(ctx) {
      const stage = ctx.stageEl;
      stage.innerHTML = `
        <div class="lv9-phone">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:11.5px;font-weight:900;color:#BE185D;">💬 樱丘聊天室 · 星野 樱</span>
            <span class="anime-pill danger" id="lv9Timer">自动发送：14.0s</span>
          </div>
          <div class="lv9-msg-her">🌸 樱：我今天换了新樱花发卡，好看吗？（附自拍）</div>
          <div class="lv9-draft-box">
            <div class="lv9-draft-text toxic" id="lv9Draft">还行吧跟我妈那个挺像的</div>
            <button class="btn-mini" id="lv9Del" type="button" style="background:#DC2626;">⌫ 狂删</button>
          </div>
          <div class="lv9-chips" id="lv9Chips"></div>
          <button class="anime-btn pink" id="lv9Send" type="button" disabled style="opacity:0.45;">📨 删光直男话并拼满 3 句甜言才能发</button>
        </div>
      `;

      const timerEl = stage.querySelector('#lv9Timer');
      const draftEl = stage.querySelector('#lv9Draft');
      const delBtn = stage.querySelector('#lv9Del');
      const chipsWrap = stage.querySelector('#lv9Chips');
      const sendBtn = stage.querySelector('#lv9Send');

      const chips = [
        { id: 'g1', text: '超级可爱！', ok: true },
        { id: 'b1', text: '多喝热水', ok: false, roast: '夸发卡发什么多喝热水啊！！' },
        { id: 'g2', text: '最配樱了', ok: true },
        { id: 'b2', text: '一般般吧', ok: false, roast: '“一般般吧”四个字直接让好感度清零！' },
        { id: 'g3', text: '心跳加速♥', ok: true },
        { id: 'b3', text: '多少钱买的', ok: false, roast: '气氛破坏大王！谁问你价格啦！' }
      ].sort(() => Math.random() - 0.5);

      let toxicText = '还行吧跟我妈那个挺像的';
      const picked = [];
      let remainMs = 14000;
      let lastTs = performance.now();
      let settled = false;

      const renderChips = () => {
        chipsWrap.innerHTML = chips.map((c) => `
          <button class="lv9-chip ${picked.includes(c.text) ? 'used' : ''}" data-id="${c.id}" type="button">${c.text}</button>
        `).join('');

        chipsWrap.querySelectorAll('.lv9-chip').forEach((btn) => {
          ctx.on(btn, 'click', () => {
            if (settled) return;
            ctx.startTimer();
            if (toxicText.length > 0) {
              ctx.audio.fail();
              ctx.say('先把输入框里那句“跟我妈那个挺像的”狂按删除清空呀！', 'panic');
              return;
            }
            const item = chips.find((x) => x.id === btn.dataset.id);
            if (!item.ok) {
              ctx.fail(item.roast, { mood: 'pout', pain: 8 });
              return;
            }
            if (picked.includes(item.text)) return;
            picked.push(item.text);
            ctx.audio.pop();
            updateDraftUI();
            renderChips();
          });
        });
      };

      const updateDraftUI = () => {
        if (toxicText.length > 0) {
          draftEl.textContent = toxicText;
          draftEl.classList.add('toxic');
          sendBtn.disabled = true;
          sendBtn.style.opacity = '0.45';
        } else {
          draftEl.classList.remove('toxic');
          draftEl.textContent = picked.length ? picked.join(' ') : '（已清空！快点下方 3 条直球词条）';
          const ready = picked.length >= 3;
          sendBtn.disabled = !ready;
          sendBtn.style.opacity = ready ? '1' : '0.5';
          sendBtn.textContent = ready ? '💖 立刻发送高情商直球！' : `还差 ${3 - picked.length} 条高情商词条`;
        }
      };

      ctx.on(delBtn, 'click', () => {
        if (settled) return;
        ctx.startTimer();
        if (toxicText.length > 0) {
          toxicText = toxicText.slice(0, Math.max(0, toxicText.length - 3));
          ctx.audio.click();
          if (toxicText.length === 0) {
            ctx.say('删干净啦！趁倒计时结束前，点选 3 句夸她的词条发送！', 'happy');
          }
          updateDraftUI();
        }
      });

      ctx.on(sendBtn, 'click', () => {
        if (settled || toxicText.length > 0 || picked.length < 3) return;
        settled = true;
        ctx.audio.pop();
        ctx.pass({ msg: '撤回抢救成功！樱捧着手机红温滚来滚去啦♥', mood: 'blush' });
      });

      renderChips();
      updateDraftUI();

      let rafId = 0;
      const tick = (now) => {
        if (settled) return;
        const dt = Math.min(80, now - lastTs);
        lastTs = now;
        remainMs = Math.max(0, remainMs - dt);
        timerEl.textContent = `自动发送：${(remainMs / 1000).toFixed(1)}s`;
        if (remainMs <= 0) {
          ctx.fail('惨案！那条钢铁直男发言自动发出去了！时光倒流再抢救一次！', { mood: 'cry', pain: 10 });
          remainMs = 14000;
        }
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
      ctx.addCleanup(() => cancelAnimationFrame(rafId));
    }
  },

  /* ========================================================================
     EP.10 忍住不看胃痛剧透按钮
     ======================================================================== */
  {
    id: 10,
    chapter: 3,
    chip: 'EP.10',
    tag: '定力考验',
    title: '别碰那个胃痛剧透按钮',
    prompt: '绝不要点中间发光的红按钮！稳稳长按右下角【坚守纯爱】盾牌 4.5 秒！',
    initialMood: 'pout',
    initialLine: '你…你该不会想点那个《白色相簿》胃痛修罗场按钮吧？盯——',
    mount(ctx) {
      const stage = ctx.stageEl;
      stage.innerHTML = `
        <div class="lv10-arena">
          <div style="width:100%;display:flex;justify-content:space-between;align-items:center;">
            <span class="anime-pill danger" id="lv10Bait">🔥 限时开放：胃痛名场面 CG</span>
            <span class="anime-pill" id="lv10Prog">纯爱定力：0%</span>
          </div>
          <button class="lv10-big-red" id="lv10Red" type="button">
            🔴 点我开启<br>《白色相簿》<br>胃痛路线！
          </button>
          <div style="width:100%;display:flex;flex-direction:column;gap:7px;">
            <div class="meter-bar"><div class="meter-fill" id="lv10Fill" style="width:0%"></div></div>
            <button class="lv10-shield-btn" id="lv10Shield" type="button">🛡️ 长按坚守纯爱（4.5s）</button>
          </div>
        </div>
      `;

      const redBtn = stage.querySelector('#lv10Red');
      const baitEl = stage.querySelector('#lv10Bait');
      const progEl = stage.querySelector('#lv10Prog');
      const fillEl = stage.querySelector('#lv10Fill');
      const shieldBtn = stage.querySelector('#lv10Shield');

      const baits = [
        '🔥 点一下送超清青梅雨中落泪 CG！',
        '😈 就看一眼胃痛剧情，保证不疼！',
        '🎁 其实点红按钮可以直接跳关（才怪）',
        '👀 99% 的二次元都忍不住点了一下！'
      ];
      let baitIdx = 0;
      let pressedRed = false;
      let holding = false;
      let holdMs = 0;
      let settled = false;
      let lastTs = performance.now();

      ctx.interval(() => {
        if (settled) return;
        baitIdx = (baitIdx + 1) % baits.length;
        baitEl.textContent = baits[baitIdx];
      }, 1500);

      ctx.on(redBtn, 'click', () => {
        if (settled) return;
        ctx.startTimer();
        pressedRed = true;
        ctx.setFlag('pressedPainButton', true);
        holdMs = Math.max(0, holdMs - 1500);
        ctx.fail('抓到了！！你竟然真的点了胃痛按钮！快松手去按右下角的纯爱盾牌！', { mood: 'cry', pain: 12 });
      });

      ctx.on(shieldBtn, 'pointerdown', (e) => {
        e.preventDefault();
        if (settled) return;
        ctx.startTimer();
        holding = true;
        shieldBtn.classList.add('holding');
        ctx.audio.click();
        ctx.say('对！就按住那个绿色纯爱盾牌千万别松手，无视红色诱惑！', 'happy');
      });

      const stopHold = () => {
        holding = false;
        shieldBtn.classList.remove('holding');
      };
      ctx.on(window, 'pointerup', stopHold);
      ctx.on(window, 'pointercancel', stopHold);

      let rafId = 0;
      const tick = (now) => {
        if (settled) return;
        const dt = Math.min(60, now - lastTs);
        lastTs = now;
        if (holding) {
          holdMs += dt;
          if (holdMs >= 4500) {
            settled = true;
            if (!pressedRed) ctx.setFlag('resistedNtrButton', true);
            fillEl.style.width = '100%';
            progEl.textContent = '纯爱定力：100%';
            ctx.pass({
              msg: pressedRed
                ? '虽然手滑偷瞄了一眼，但最后还是守住了纯爱防线！'
                : '不动如山的纯粹爱意！胃痛编剧被你的定力彻底劝退♥',
              mood: pressedRed ? 'pout' : 'love'
            });
            return;
          }
        } else {
          holdMs = Math.max(0, holdMs - dt * 0.45);
        }
        const pct = Math.min(100, Math.round((holdMs / 4500) * 100));
        fillEl.style.width = `${pct}%`;
        progEl.textContent = `纯爱定力：${pct}%`;
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
      ctx.addCleanup(() => cancelAnimationFrame(rafId));
    }
  },

  /* ========================================================================
     EP.11 1.314 秒心动盲停（硬核晒分指标）
     ======================================================================== */
  {
    id: 11,
    chapter: 3,
    chip: 'EP.11',
    tag: '心跳同步',
    title: '1.314 秒心动盲停',
    prompt: '0.50 秒后樱花会遮住秒表！凭心跳默数，在【1.314 秒 ±0.22s】牵起她的手！',
    initialMood: 'blush',
    initialLine: '只要在 1.314 秒那一瞬间同时牵手，就说明我们心意相通哦……准备好了吗？',
    mount(ctx) {
      const stage = ctx.stageEl;
      stage.innerHTML = `
        <div class="lv11-box">
          <span class="anime-pill">🎯 目标：1.314s（误差 ≤ 0.22s 过关，≤ 0.06s 解锁神手金章）</span>
          <div class="lv11-clock">
            <span id="lv11Time">0.000</span>
            <div class="lv11-curtain" id="lv11Curtain">🌸 樱花遮住了秒表<br>凭心跳默数 1.314s！</div>
          </div>
          <div id="lv11Hint" style="font-size:12.5px;font-weight:800;color:#831843;text-align:center;">
            点击下方按钮启动心跳计时，觉得到了 1.314 秒再按一次！
          </div>
          <button class="anime-btn pink" id="lv11Btn" type="button" style="width:88%;">💓 启动心跳同步计时</button>
        </div>
      `;

      const timeEl = stage.querySelector('#lv11Time');
      const curtain = stage.querySelector('#lv11Curtain');
      const hintEl = stage.querySelector('#lv11Hint');
      const btn = stage.querySelector('#lv11Btn');

      let running = false;
      let startPerf = 0;
      let rafId = 0;
      let beat2Played = false;
      let settled = false;

      const tick = () => {
        if (!running || settled) return;
        const sec = (performance.now() - startPerf) / 1000;
        timeEl.textContent = sec.toFixed(3);
        if (sec >= 0.5) {
          curtain.classList.add('show');
        }
        if (sec >= 0.56 && !beat2Played) {
          beat2Played = true;
          ctx.audio.heartbeat();
        }
        if (sec >= 3.2) {
          running = false;
          curtain.classList.remove('show');
          btn.textContent = '💓 重新启动心跳计时';
          ctx.fail('超时啦！你默数太慢，樱都害羞得缩回手了！', { mood: 'pout', pain: 7 });
          return;
        }
        rafId = requestAnimationFrame(tick);
      };

      ctx.on(btn, 'pointerdown', () => {
        if (settled) return;
        ctx.startTimer();
        if (!running) {
          running = true;
          beat2Played = false;
          startPerf = performance.now();
          curtain.classList.remove('show');
          btn.textContent = '🤝 就是现在！牵起她的手！';
          hintEl.textContent = '噗通…噗通… 默数到 1.314 秒立刻按下！';
          ctx.audio.heartbeat();
          rafId = requestAnimationFrame(tick);
        } else {
          running = false;
          cancelAnimationFrame(rafId);
          const sec = (performance.now() - startPerf) / 1000;
          const diff = sec - 1.314;
          const absDiff = Math.abs(diff);
          curtain.classList.remove('show');
          timeEl.textContent = sec.toFixed(3);

          if (absDiff <= 0.22) {
            settled = true;
            ctx.setFlag('heartbeatSec', sec);
            ctx.setFlag('heartbeatDiff', diff);
            if (absDiff <= 0.06) ctx.setFlag('godHeartbeat', true);
            const sign = diff >= 0 ? '+' : '';
            hintEl.textContent = `实测 ${sec.toFixed(3)}s（误差 ${sign}${diff.toFixed(3)}s）✨`;
            ctx.pass({
              msg: absDiff <= 0.06
                ? `神级同步 ${sec.toFixed(3)}s！！连心跳节奏都完全重合啦♥`
                : `精准牵手 ${sec.toFixed(3)}s！手指相扣瞬间樱脸红透了♥`,
              mood: 'love'
            });
          } else {
            btn.textContent = '💓 再试一次心跳同步';
            hintEl.textContent = `实测 ${sec.toFixed(3)}s（${diff < 0 ? '太心急提前了' : '稍微慢了一拍'}）`;
            ctx.fail(`实测 ${sec.toFixed(3)} 秒！离 1.314 秒差了 ${absDiff.toFixed(2)} 秒，再来一次！`, { mood: 'blush', pain: 7 });
          }
        }
      });

      ctx.addCleanup(() => cancelAnimationFrame(rafId));
    }
  },

  /* ========================================================================
     EP.12 粉碎三选一 BE 选项框
     ======================================================================== */
  {
    id: 12,
    chapter: 3,
    chip: 'EP.12',
    tag: '粉碎剧本',
    title: '粉碎三选一 BE 选项框',
    prompt: '三个选项全是绝望 BE！别顺从它——连点把三个选项框全部砸碎，挖出真结局！',
    initialMood: 'cry',
    initialLine: '怎么只剩这三个绝望选项啊……难道编剧真的不打算给我们好结局了吗？',
    mount(ctx) {
      const stage = ctx.stageEl;
      stage.innerHTML = `
        <div class="lv12-stack" id="lv12Stack">
          <button class="lv12-true-btn" id="lv12True" type="button">✨ ★ 我喜欢你，请和我交往！ ★ ✨</button>
          <button class="lv12-be-opt" data-idx="0" type="button">A. 对不起，我一直只把你当妹妹看 <span class="hp" style="float:right;color:#EF4444;">[3/3]</span></button>
          <button class="lv12-be-opt" data-idx="1" type="button">B. 其实我明天就要全家出国留学了 <span class="hp" style="float:right;color:#EF4444;">[3/3]</span></button>
          <button class="lv12-be-opt" data-idx="2" type="button">C. 我真正暗恋的其实是你的闺蜜 <span class="hp" style="float:right;color:#EF4444;">[3/3]</span></button>
        </div>
      `;

      const trueBtn = stage.querySelector('#lv12True');
      const opts = Array.from(stage.querySelectorAll('.lv12-be-opt'));
      const hp = [3, 3, 3];
      let revealed = false;
      let settled = false;

      opts.forEach((btn, i) => {
        ctx.on(btn, 'pointerdown', () => {
          if (settled || hp[i] <= 0) return;
          ctx.startTimer();
          hp[i] -= 1;
          ctx.audio.crack();
          const hpSpan = btn.querySelector('.hp');
          if (hp[i] === 2) {
            btn.classList.add('cracked-1');
            hpSpan.textContent = '💥 [2/3]';
            ctx.say('哦？！BE 选项框出现裂纹了！继续狠狠砸碎它们！', 'shock');
          } else if (hp[i] === 1) {
            btn.classList.add('cracked-2');
            hpSpan.textContent = '💥💥 [1/3]';
          } else {
            btn.classList.add('smashed');
            ctx.audio.slap();
            const remaining = hp.filter((x) => x > 0).length;
            if (remaining === 0) {
              revealed = true;
              trueBtn.classList.add('revealed');
              ctx.audio.pop();
              ctx.say('全部 BE 选项都被砸得稀碎！快按下底下发光的真告白按钮！！', 'love');
            } else {
              ctx.say(`砸碎了！还剩 ${remaining} 个胃痛选项框，全部清掉！`, 'smug');
            }
          }
        });
      });

      ctx.on(trueBtn, 'click', () => {
        if (!revealed || settled) return;
        settled = true;
        ctx.audio.stamp();
        ctx.pass({ msg: '手撕胃痛三选一！纯爱战神自己写出真结局♥', mood: 'love' });
      });
    }
  }
];
