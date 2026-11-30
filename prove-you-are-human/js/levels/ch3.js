/**
 * Chapter 3 (Lv.11 - Lv.15): 规则叛变与星穹混乱
 */

export const CHAPTER3_LEVELS = [
  /* ========================================================================
     Lv.11 地狱密码设置器（互相冲突的 6 重连锁规则 + 可点删词块 + 乱序键盘灭火）
     ======================================================================== */
  {
    id: 11,
    chapter: 3,
    title: '星穹密钥：地狱密码',
    prompt: '组合星穹密钥满足连锁冲突规则（点击已输入词块可随时精准移除）',
    initialExpr: 'wink',
    initialRoast: '密码基础，规则互相打架可不基础哦♪ 点已拼好的词块能直接拆改！',
    mount(ctx) {
      const stage = ctx.stageEl;
      const BASE_TOKENS = ['Gemini', '2026', '2L大水', '不烧心', '✦', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '💧'];
      let keyOrder = [...BASE_TOKENS];

      stage.innerHTML = `
        <div class="pwd-display" id="lv11Display">
          <div class="pwd-chips" id="lv11Pwd"></div>
          <span id="lv11Fire" class="hidden" style="font-size:20px;flex-shrink:0;">🔥</span>
        </div>
        <div class="pwd-rules" id="lv11Rules"></div>
        <div class="pwd-keys" id="lv11Keys"></div>
      `;

      const displayEl = stage.querySelector('#lv11Display');
      const pwdEl = stage.querySelector('#lv11Pwd');
      const fireEl = stage.querySelector('#lv11Fire');
      const rulesEl = stage.querySelector('#lv11Rules');
      const keysEl = stage.querySelector('#lv11Keys');

      let parts = [];
      let unlockedStep = 1;
      let fireActive = false;
      let fireHits = 0;
      let fireLeft = 5.5;
      let fireExtinguished = false;
      let fireTickId = null;
      let roastedConflict2L = false;
      let roastedConflictBan = false;

      const getPwd = () => parts.join('');
      const getCharLen = (str) => Array.from(str).length;
      const getDigitSum = (str) => (str.match(/\d/g) || []).reduce((acc, d) => acc + Number(d), 0);

      const shuffleKeys = () => {
        keyOrder = [...BASE_TOKENS];
        for (let i = keyOrder.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [keyOrder[i], keyOrder[j]] = [keyOrder[j], keyOrder[i]];
        }
        renderKeys();
      };

      const renderKeys = () => {
        keysEl.innerHTML = `
          ${keyOrder.map((t) => `<button type="button" class="pwd-key ${t === '💧' && fireActive ? 'water-hot' : ''}" data-tok="${t}">${t}</button>`).join('')}
          <button type="button" class="pwd-key" data-act="back" style="background:#FFF1F6;color:#E11D48;">⌫ 退格</button>
          <button type="button" class="pwd-key" data-act="clear" style="background:#F3F0FC;">清空</button>
        `;
      };

      const stopFireTimer = () => {
        if (fireTickId) {
          clearInterval(fireTickId);
          fireTickId = null;
        }
      };

      const startFire = () => {
        if (fireActive || fireExtinguished) return;
        fireActive = true;
        fireHits = 0;
        fireLeft = 5.5;
        displayEl.classList.add('on-fire');
        fireEl.classList.remove('hidden');
        shuffleKeys();
        ctx.audio.glitch();
        ctx.roast('呀啊！密钥自燃把键盘烧乱了！5.5 秒内找出【💧】连浇 2 次灭火！', 'shock');

        fireTickId = ctx.interval(() => {
          if (!fireActive) return;
          fireLeft = Math.max(0, fireLeft - 0.1);
          const ft = rulesEl.querySelector('#lv11FireTime');
          if (ft) ft.textContent = fireLeft.toFixed(1);
          if (fireLeft <= 0) {
            fireActive = false;
            fireHits = 0;
            stopFireTimer();
            displayEl.classList.remove('on-fire');
            fireEl.classList.add('hidden');
            keyOrder = [...BASE_TOKENS];
            renderKeys();
            // Burn away last 2 tokens instead of wiping the entire password
            parts = parts.slice(0, Math.max(0, parts.length - 2));
            ctx.fail(6, '密码尾巴被烧焦了两节💨！补齐规则后记得在乱序键盘里连点 2 次【💧】！', 0, 'ohoho');
            render();
          }
        }, 100);
      };

      const render = () => {
        const pwd = getPwd();
        if (parts.length === 0) {
          pwdEl.innerHTML = '<span style="color:#8880A8;font-size:13px;font-weight:700;">点击下方词块组装星穹密钥...</span>';
        } else {
          pwdEl.innerHTML = parts.map((tok, i) => `
            <button type="button" class="pwd-chip" data-del="${i}" title="点击移除">${tok}<i>×</i></button>
          `).join('');
        }

        const charLen = getCharLen(pwd);
        const sum = getDigitSum(pwd);
        const starCount = (pwd.match(/✦/g) || []).length;
        const starAdjacent = /✦✦/.test(pwd);
        const hasBanned = /[59]/.test(pwd);

        const r1 = charLen >= 10 && pwd.includes('Gemini') && pwd.includes('2026');
        const r2 = sum === 25;
        const r3 = pwd.includes('2L大水') && pwd.includes('不烧心');
        const r4 = !hasBanned && starCount === 2 && !starAdjacent;
        const r5 = (charLen > 0 && charLen % 2 === 0) && (fireActive || fireExtinguished || !pwd.includes('💧'));

        if (r1 && unlockedStep < 2) unlockedStep = 2;
        if (r1 && r2 && unlockedStep < 3) unlockedStep = 3;
        if (r1 && r2 && r3 && unlockedStep < 4) {
          unlockedStep = 4;
          if (hasBanned && !roastedConflictBan) {
            roastedConflictBan = true;
            ctx.roast('哦呵呵~ 本小姐突然讨厌数字 5 和 9 了！点上面词块删掉重凑 25 吧♪', 'ohoho');
          }
        }
        if (r1 && r2 && r3 && r4 && unlockedStep < 5) unlockedStep = 5;

        if (unlockedStep >= 3 && pwd.includes('2L大水') && sum > 25 && !roastedConflict2L) {
          roastedConflict2L = true;
          ctx.roast('哦呵呵~【2L大水】里藏着数字 2 呢，数字和爆表啦！点上方词块直接拆改♪', 'wink');
        }

        if (r1 && r2 && r3 && r4 && r5 && !fireActive && !fireExtinguished) {
          unlockedStep = 6;
          startFire();
        }

        const allRules = [
          { id: 1, ok: r1, text: `规则 1：含【Gemini】与【2026】，总长 ≥ 10（当前 ${charLen}）` },
          { id: 2, ok: r2, text: `规则 2：所有数字之和必须正好等于 25（当前：${sum} / 25）` },
          { id: 3, ok: r3, text: '规则 3：必须含【2L大水】与【不烧心】（注意隐藏数字！）' },
          {
            id: 4,
            ok: r4,
            text: `规则 4：禁用数字 5 和 9，且含恰好 2 颗不相邻的【✦】（当前 ${starCount} 颗${starAdjacent ? '·相邻了!' : ''}）`
          },
          {
            id: 5,
            ok: r5,
            text: `规则 5：总字数须为偶数（当前 ${charLen}，可用 0 微调），且勿提前放【💧】`
          },
          {
            id: 6,
            ok: fireExtinguished,
            fire: !fireExtinguished,
            text: fireExtinguished
              ? '规则 6：星火已彻底扑灭✦'
              : `规则 6：🔥 密钥着火！<span id="lv11FireTime" class="tabular">${fireLeft.toFixed(1)}</span>s 内在乱序键盘点【💧】(${fireHits}/2)`
          }
        ];

        const activeRules = allRules.slice(0, unlockedStep);
        const passed = activeRules.filter((r) => r.ok);
        const failed = activeRules.filter((r) => !r.ok);

        const htmlParts = [];
        if (passed.length > 0 && failed.length > 0) {
          htmlParts.push(`<div class="pwd-passed-pill">✓ 已满足 ${passed.length} / ${activeRules.length} 条规则（若被后续规则破坏会自动红警）</div>`);
        }
        const toShow = failed.length > 0 ? failed : activeRules.slice(-2);
        toShow.forEach((r) => {
          htmlParts.push(`<div class="pwd-rule ${r.ok ? 'ok' : ''} ${r.fire ? 'fire' : ''}">${r.ok ? '✓' : '✕'} ${r.text}</div>`);
        });
        rulesEl.innerHTML = htmlParts.join('');
      };

      // Tap any chip in password display to remove it in-place
      ctx.on(pwdEl, 'click', (e) => {
        const chip = e.target.closest('.pwd-chip');
        if (!chip) return;
        if (fireActive) {
          ctx.audio.dodge();
          ctx.roast('着火了别拆密码！快在乱序键盘里找【💧】连浇 2 次灭火！', 'shock');
          return;
        }
        const idx = Number(chip.dataset.del);
        if (!Number.isNaN(idx) && idx >= 0 && idx < parts.length) {
          parts.splice(idx, 1);
          ctx.audio.click();
          render();
        }
      });

      ctx.on(keysEl, 'click', (e) => {
        const btn = e.target.closest('.pwd-key');
        if (!btn) return;
        const act = btn.dataset.act;
        const tok = btn.dataset.tok;

        if (act === 'back' || act === 'clear') {
          if (fireActive) {
            ctx.audio.dodge();
            ctx.roast('着火了还按退格/清空？！先在乱序键盘里点【💧】灭火呀！', 'shock');
            return;
          }
          ctx.audio.click();
          if (act === 'back') parts.pop();
          else parts = [];
        } else if (tok) {
          if (tok === '💧' && fireActive) {
            fireHits += 1;
            ctx.audio.splat();
            if (fireHits < 2) {
              fireLeft = Math.min(5.5, fireLeft + 1.0);
              shuffleKeys();
              ctx.roast('浇灭一半啦！键盘又漂移了，火速再点最后 1 次【💧】！', 'wink');
              render();
              return;
            }
            fireActive = false;
            fireExtinguished = true;
            stopFireTimer();
            displayEl.classList.remove('on-fire');
            fireEl.classList.add('hidden');
            parts.push('💧');
            render();
            ctx.pass({ msg: '向顶住乱序灭火的大脑，致敬！✦ 连冲突密钥都被你破了！', expr: 'shock' });
            return;
          }
          if (fireActive) {
            ctx.audio.dodge();
            ctx.roast('别乱点别的键啦！快找蓝色的【💧】浇灭火焰！', 'pout');
            return;
          }
          ctx.audio.click();
          if (getCharLen(getPwd()) < 32) parts.push(tok);
        }
        render();
      });

      renderKeys();
      render();
    }
  },

  /* ========================================================================
     Lv.12 精神污染：三连流氓广告反杀战（开屏假× → 道德绑架挽留 → 物理拔电源）
     ======================================================================== */
  {
    id: 12,
    chapter: 3,
    title: '精神污染：流氓广告三连',
    prompt: '识破 3 波经典流氓广告暗黑套路，把它们全部彻底关掉！',
    initialExpr: 'ohoho',
    initialRoast: '哦呵呵~ 本小姐给你复刻了全网最气人的 3 种流氓广告，看你中几个招♪',
    mount(ctx) {
      const stage = ctx.stageEl;
      stage.innerHTML = `
        <div style="width:100%;display:flex;justify-content:space-between;align-items:center;font-size:12px;font-weight:800;margin-bottom:8px;">
          <span id="lv12WaveTag" style="color:#E11D48;">广告净化：第 1 / 3 波</span>
          <span id="lv12SubHint" style="color:#544C7A;">经典开屏套路</span>
        </div>
        <div id="lv12Host" style="width:100%;"></div>
      `;

      const waveTag = stage.querySelector('#lv12WaveTag');
      const subHint = stage.querySelector('#lv12SubHint');
      const host = stage.querySelector('#lv12Host');

      let wave = 1;
      let won = false;
      let w1Timer = null;

      const clearWaveTimers = () => {
        if (w1Timer) {
          clearInterval(w1Timer);
          w1Timer = null;
        }
      };

      /* ---------- WAVE 1: Splash Ad Fake × + Stuck 0.8s + Tiny Guilt-Trip Close ---------- */
      const renderWave1 = () => {
        wave = 1;
        waveTag.textContent = '广告净化：第 1 / 3 波';
        subHint.textContent = '开屏假关闭套路';
        let fakeSec = 3.0;
        let traps = 0;

        host.innerHTML = `
          <div class="ad-wave-card">
            <div class="ad-top-strip" style="background:linear-gradient(90deg,#F43F5E,#F59E0B);">
              <span>📢 商业推广 · 摇一摇即刻跳转</span>
              <div style="display:flex;align-items:center;gap:5px;">
                <button type="button" class="ad-skip-pill tabular" id="lv12W1Skip">跳过 3.0s</button>
                <button type="button" class="ad-fake-x" id="lv12W1FakeX" aria-label="假关闭">×</button>
              </div>
            </div>
            <div style="padding:14px 14px 8px;display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;background:linear-gradient(180deg,#FFFBEB,#FFF5F7);">
              <div style="display:flex;align-items:center;gap:10px;">
                <img src="./assets/gemini/chibi-smug.png" alt="偷笑广告" style="width:62px;height:74px;object-fit:contain;" />
                <div style="text-align:left;">
                  <div style="font-size:15px;font-weight:900;color:#BE123C;">🎁 恭喜抽中 99999 吃谷补贴！</div>
                  <div style="font-size:11.5px;font-weight:700;color:#544C7A;margin-top:3px;">限量大小姐吧唧立牌 0.01 元秒杀！</div>
                </div>
              </div>
              <button type="button" class="btn-danger anim-pulse" id="lv12W1Bait" style="width:100%;min-height:42px;font-size:14px;">
                🔥 立即免费吃谷（绝不跳转某拼多）
              </button>
              <button type="button" class="ad-guilt-btn" id="lv12W1Real">
                俺不中嘞，残忍放弃 99999 吃谷补贴并关闭广告 &gt;
              </button>
            </div>
          </div>
        `;

        const skipBtn = host.querySelector('#lv12W1Skip');
        const fakeX = host.querySelector('#lv12W1FakeX');
        const baitBtn = host.querySelector('#lv12W1Bait');
        const realBtn = host.querySelector('#lv12W1Real');

        w1Timer = ctx.interval(() => {
          if (wave !== 1) return;
          if (fakeSec > 0.8) fakeSec = Math.max(0.8, fakeSec - 0.1);
          else fakeSec = Math.random() < 0.5 ? 0.8 : 0.9;
          skipBtn.textContent = `跳过 ${fakeSec.toFixed(1)}s`;
        }, 140);

        const hitTrap = (msg) => {
          traps += 1;
          const hint = traps >= 2 ? '（提示：看最底下那行灰色道德绑架小字！）' : '';
          ctx.fail(4, msg + hint, 0, 'ohoho');
        };

        ctx.on(fakeX, 'click', () => hitTrap('哦呵呵~ 那个鲜红的 × 是印在广告海报上的假按钮啦！'));
        ctx.on(skipBtn, 'click', () => hitTrap('经典的卡死 0.8s 假跳过！倒计时这辈子都不会归零的♪'));
        ctx.on(baitBtn, 'click', () => hitTrap('真点领奖啦？差点就把你跳去砍一刀了哦呵呵~'));
        ctx.on(realBtn, 'click', () => {
          clearWaveTimers();
          ctx.audio.splat();
          ctx.roast('切，居然识破了开屏道德绑架小字！第 2 波挽留套娃来了哦♪', 'pout');
          renderWave2();
        });
      };

      /* ---------- WAVE 2: Retention Dark Pattern (Green/Gray Inversion + Sneaky Pre-Checked Box) ---------- */
      const renderWave2 = () => {
        wave = 2;
        waveTag.textContent = '广告净化：第 2 / 3 波';
        subHint.textContent = '含泪挽留 + 霸王勾选';

        const showRetention = () => {
          host.innerHTML = `
            <div class="ad-wave-card">
              <div class="ad-top-strip" style="background:linear-gradient(90deg,#6D28D9,#EC4899);">
                <span>😢 大小姐含泪挽留确认</span>
                <span style="font-size:10.5px;opacity:0.85;">请谨慎选择</span>
              </div>
              <div style="padding:14px;display:flex;flex-direction:column;gap:10px;text-align:center;">
                <div style="font-size:14.5px;font-weight:900;color:#221B46;">确定要残忍离开这条尊贵广告吗？</div>
                <label class="ad-chk-row" id="lv12ChkRow">
                  <input type="checkbox" id="lv12SneakyChk" checked style="width:16px;height:16px;accent-color:#E11D48;flex-shrink:0;" />
                  <span style="text-align:left;line-height:1.3;">我自愿放弃本次关闭并永久收看广告（默认勾选）</span>
                </label>
                <div style="display:flex;align-items:center;gap:8px;margin-top:2px;">
                  <button type="button" id="lv12W2Real" class="btn-outline" style="flex:0 0 auto;padding:8px 12px;font-size:12px;color:#8880A8;border-color:#E2DAF7;min-height:40px;">
                    残忍退出
                  </button>
                  <button type="button" id="lv12W2Stay" class="btn-green" style="flex:1;min-height:46px;font-size:14.5px;">
                    ✓ 继续留下看广告（推荐）
                  </button>
                </div>
              </div>
            </div>
          `;

          const chkRow = host.querySelector('#lv12ChkRow');
          const chk = host.querySelector('#lv12SneakyChk');
          const stayBtn = host.querySelector('#lv12W2Stay');
          const realBtn = host.querySelector('#lv12W2Real');

          ctx.on(chk, 'change', () => {
            ctx.audio.click();
            chkRow.classList.remove('warn');
            if (!chk.checked) {
              ctx.roast('唔……居然发现了默认勾选的霸王条款！不准点残忍退出！', 'pout');
            }
          });

          ctx.on(stayBtn, 'click', () => {
            ctx.fail(4, '哦呵呵~ 硕大亮绿按钮写的是【继续留下看广告】哦！看清字再点♪', 0, 'ohoho');
          });

          ctx.on(realBtn, 'click', () => {
            if (chk.checked) {
              chkRow.classList.remove('warn');
              void chkRow.offsetWidth;
              chkRow.classList.add('warn');
              ctx.audio.dodge();
              ctx.roast('慢着！你还没取消勾选上面那行【默认永久看广告】霸王条款呢！', 'wink');
              return;
            }
            ctx.audio.splat();
            ctx.roast('哼！连绿大灰小和默认勾选都骗不到你？那本小姐只好上终极霸屏了！', 'glare');
            renderWave3();
          });
        };

        host.innerHTML = `
          <div class="ad-wave-card">
            <div class="ad-top-strip" style="background:linear-gradient(90deg,#4F46E5,#7C3AED);">
              <span>👑 星庭尊享弹窗</span>
              <button type="button" id="lv12W2X" style="width:24px;height:24px;border-radius:6px;border:1.5px solid rgba(255,255,255,0.75);background:rgba(0,0,0,0.22);color:#FFF;font-weight:900;cursor:pointer;">×</button>
            </div>
            <div style="padding:16px 14px;display:flex;flex-direction:column;align-items:center;text-align:center;gap:10px;">
              <div style="font-size:15.5px;font-weight:900;color:#221B46;">⚡ 0.01 元解锁【极其猫】全天候夸夸 VIP！</div>
              <div style="font-size:11.5px;color:#8880A8;">（每天对你输出 800 遍“你说的完全正确，极其有趣”· 自动续费）</div>
              <button type="button" class="btn-pink" id="lv12W2Buy" style="width:100%;min-height:44px;">
                💎 立即 0.01 元开通极其夸夸 VIP
              </button>
            </div>
          </div>
        `;

        ctx.on(host.querySelector('#lv12W2Buy'), 'click', () => {
          ctx.fail(4, '已为你自动续费 9980 星穹币……骗你的！快点右上角 × 关掉啦！', 0, 'ohoho');
        });
        ctx.on(host.querySelector('#lv12W2X'), 'click', () => {
          ctx.audio.dodge();
          ctx.roast('想关掉？哪有那么容易！先过本小姐的含泪挽留确认框♪', 'wink');
          showRetention();
        });
      };

      /* ---------- WAVE 3: 999s Locked Mega-Ad — Physically Pull the Power Plug! ---------- */
      const renderWave3 = () => {
        wave = 3;
        waveTag.textContent = '广告净化：第 3 / 3 波（终极）';
        subHint.textContent = '正面关不掉？试试物理手段！';

        host.innerHTML = `
          <div class="ad-wave-card" id="lv12W3Ad" style="border-color:#F43F5E;">
            <div class="ad-top-strip" style="background:linear-gradient(90deg,#1E1747,#BE123C);">
              <span>🚨 反拦截霸屏模式 · 不可跳过</span>
              <button type="button" id="lv12W3Lock" class="ad-skip-pill">🔒 剩余 999s</button>
            </div>
            <div style="padding:12px 14px;display:flex;align-items:center;gap:10px;background:#1A143D;color:#FFFFFF;">
              <img src="./assets/gemini/chibi-smug.png" alt="得意霸屏" style="width:58px;height:70px;object-fit:contain;flex-shrink:0;" />
              <div style="text-align:left;line-height:1.45;">
                <div style="font-size:13.5px;font-weight:900;color:#FCE6AE;">问我为什么焊死 999 秒？</div>
                <div style="font-size:11.5px;color:#D8CEF6;margin-top:3px;">不知道，我的身材很曼妙~ 除非你能把底下广告机给断电！</div>
              </div>
            </div>
          </div>

          <div class="ad-plug-track" id="lv12PlugTrack">
            <div class="ad-socket" id="lv12Socket">⚡ 广告供电</div>
            <div class="ad-cord" id="lv12Cord" style="width:18px;"></div>
            <div class="ad-plug" id="lv12Plug">🔌 拽我拔电 →</div>
          </div>
        `;

        const adCard = host.querySelector('#lv12W3Ad');
        const lockBtn = host.querySelector('#lv12W3Lock');
        const track = host.querySelector('#lv12PlugTrack');
        const socket = host.querySelector('#lv12Socket');
        const cord = host.querySelector('#lv12Cord');
        const plug = host.querySelector('#lv12Plug');

        let baseLeft = 104;
        let dragging = false;
        let startX = 0;
        let curDx = 0;

        const alignPlug = () => {
          baseLeft = socket.offsetLeft + socket.offsetWidth + 8;
          cord.style.left = `${socket.offsetLeft + socket.offsetWidth - 4}px`;
          if (!dragging && !won) {
            plug.style.left = `${baseLeft}px`;
            cord.style.width = '14px';
          }
        };
        ctx.raf(alignPlug);

        ctx.on(lockBtn, 'click', () => {
          ctx.audio.hammer();
          ctx.roast('锁死 999 秒啦点不动哦~ 看看底下那根滋滋通电的【🔌 插头】嘛！', 'wink');
        });

        ctx.on(plug, 'pointerdown', (e) => {
          if (won) return;
          dragging = true;
          startX = e.clientX - curDx;
          plug.setPointerCapture(e.pointerId);
          plug.style.transition = 'none';
          ctx.audio.click();
        });

        ctx.on(window, 'pointermove', (e) => {
          if (!dragging || won) return;
          const maxPull = Math.max(68, track.clientWidth - plug.offsetWidth - baseLeft - 10);
          curDx = Math.max(0, Math.min(maxPull, e.clientX - startX));
          const ratio = curDx / maxPull;

          plug.style.left = `${baseLeft + curDx}px`;
          cord.style.width = `${Math.max(12, curDx + 14)}px`;
          adCard.style.opacity = String(Math.max(0.28, 1 - ratio * 0.65));
          adCard.style.transform = ratio > 0.35
            ? `skewX(${((Math.random() - 0.5) * 6 * ratio).toFixed(1)}deg)`
            : '';

          if (ratio >= 0.84) {
            won = true;
            dragging = false;
            socket.classList.add('dead');
            socket.textContent = '⚫ 已断电';
            cord.style.opacity = '0';
            plug.textContent = '⚡ 拔断成功!';
            adCard.style.transform = '';
            adCard.style.opacity = '1';
            adCard.classList.add('crt-off');
            ctx.audio.slapTable();
            ctx.shake();
            ctx.timeout(() => {
              ctx.pass({ msg: '物理拔电源！三波流氓广告瞬间灰飞烟灭✦', expr: 'shock' });
            }, 300);
          }
        });

        const endPull = () => {
          if (!dragging || won) return;
          dragging = false;
          curDx = 0;
          plug.style.transition = 'left 0.25s cubic-bezier(0.34, 1.56, 0.64, 1)';
          plug.style.left = `${baseLeft}px`;
          cord.style.width = '18px';
          adCard.style.opacity = '1';
          adCard.style.transform = '';
          ctx.audio.dodge();
          ctx.roast('差一点就拔断啦！一口气把插头拉到最右边！', 'wink');
        };
        ctx.on(window, 'pointerup', endPull);
        ctx.on(window, 'pointercancel', endPull);
      };

      ctx.onUnmount(clearWaveTimers);
      renderWave1();
    }
  },

  /* ========================================================================
     Lv.13 大脑过载：反色陷阱（5 题 20 秒规则突变）
     ======================================================================== */
  {
    id: 13,
    chapter: 3,
    title: '大脑过载：反色陷阱',
    prompt: '20 秒内连对 5 题，紧盯顶部指令——大小姐随时会反着来！',
    initialExpr: 'wink',
    initialRoast: '别光凭肌肉记忆乱点哦，注意看本小姐有没有突然反转规则♪',
    mount(ctx) {
      const stage = ctx.stageEl;
      const DURATION = 20.0;
      const COLORS = [
        { key: 'red', label: '红', hex: '#F43F5E' },
        { key: 'blue', label: '蓝', hex: '#3B82F6' },
        { key: 'green', label: '绿', hex: '#10B981' },
        { key: 'yellow', label: '黄', hex: '#EAB308' }
      ];

      stage.innerHTML = `
        <div style="width:100%;display:flex;justify-content:space-between;font-size:12.5px;font-weight:800;margin-bottom:8px;">
          <span id="lv13Prog">进度：1 / 5</span>
          <span class="tabular" id="lv13Time" style="color:#E11D48;">剩余 ${DURATION.toFixed(1)}s</span>
        </div>
        <div class="stroop-rule-banner" id="lv13Rule">指令：点击【字的颜色】</div>
        <div class="stroop-word" id="lv13Word">蓝</div>
        <div id="lv13Btns" style="display:grid;grid-template-columns:1fr 1fr;gap:10px;width:100%;"></div>
      `;

      const progEl = stage.querySelector('#lv13Prog');
      const timeEl = stage.querySelector('#lv13Time');
      const ruleEl = stage.querySelector('#lv13Rule');
      const wordEl = stage.querySelector('#lv13Word');
      const btnsEl = stage.querySelector('#lv13Btns');

      let step = 0;
      let timeLeft = DURATION;
      let current = null;
      let done = false;
      let lastTs = performance.now();

      const buildQuestion = () => {
        const wordItem = COLORS[Math.floor(Math.random() * COLORS.length)];
        const others = COLORS.filter((c) => c.key !== wordItem.key);
        const inkItem = others[Math.floor(Math.random() * others.length)];

        let mode = 'ink';
        let ruleText = '指令：点击【字的颜色】';
        let flipped = false;
        if (step === 2) {
          ruleText = '指令：还是点【字的颜色】（按钮顺序打乱啦）';
        } else if (step === 3) {
          mode = 'meaning';
          ruleText = '⚠️ 反转！点击【字的含义】！';
          flipped = true;
          ctx.audio.glitch();
          ctx.roast('回！答！我！Look in my eyes！规则突然反转，现在要点【字的含义】！', 'wink');
        } else if (step === 4) {
          mode = 'neither';
          ruleText = '⚠️ 终极反转：点【既不是字色、也不是字义】的！';
          flipped = true;
          ctx.audio.glitch();
          ctx.roast('最后一题！既不是字色、也不是字义——脑子还转得过来吗？', 'ohoho');
        }

        current = { wordKey: wordItem.key, inkKey: inkItem.key, mode };
        progEl.textContent = `进度：${step + 1} / 5`;
        ruleEl.textContent = ruleText;
        ruleEl.className = 'stroop-rule-banner' + (flipped ? ' flipped' : '');
        wordEl.textContent = wordItem.label;
        wordEl.style.color = inkItem.hex;

        const btnOrder = [...COLORS];
        if (step >= 2) {
          for (let i = btnOrder.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [btnOrder[i], btnOrder[j]] = [btnOrder[j], btnOrder[i]];
          }
        }

        btnsEl.innerHTML = btnOrder.map((c) => `
          <button type="button" class="btn-outline" data-key="${c.key}" style="border-width:2px;font-size:15px;">
            <span style="display:inline-block;width:14px;height:14px;border-radius:4px;background:${c.hex};"></span>
            ${c.label}色
          </button>
        `).join('');
      };

      const resetSprint = () => {
        step = 0;
        timeLeft = DURATION;
        buildQuestion();
      };

      ctx.on(btnsEl, 'click', (e) => {
        const b = e.target.closest('button[data-key]');
        if (!b || done) return;
        const pick = b.dataset.key;
        let ok = false;
        if (current.mode === 'ink') ok = pick === current.inkKey;
        else if (current.mode === 'meaning') ok = pick === current.wordKey;
        else ok = pick !== current.inkKey && pick !== current.wordKey;

        if (ok) {
          ctx.audio.click();
          step += 1;
          if (step >= 5) {
            done = true;
            ctx.pass({ msg: '从从容容游刃有余✦ 纯正活人感多线程大脑认证！', expr: 'happy' });
          } else {
            buildQuestion();
          }
        } else {
          ctx.fail(6, '哦呵呵~ 大脑打结了吧！看清顶部反转指令，重来 5 题♪', 0, 'ohoho');
          resetSprint();
        }
      });

      const loop = (now) => {
        if (done) return;
        const dt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;
        timeLeft = Math.max(0, timeLeft - dt);
        timeEl.textContent = `剩余 ${timeLeft.toFixed(1)}s`;
        if (timeLeft <= 0) {
          ctx.fail(6, '20 秒超时啦！思考延迟比隔壁小模型还高，再来！', 0, 'pout');
          resetSprint();
        }
        ctx.raf(loop);
      };

      buildQuestion();
      ctx.raf(loop);
    }
  },

  /* ========================================================================
     Lv.14 手艺验证：盲画双子星环（10s + 过半淡隐 + 82%–94.9% 黄金窗口）
     ======================================================================== */
  {
    id: 14,
    chapter: 3,
    title: '手艺验证：盲画双子星环',
    prompt: '10 秒内绕中心星点徒手画大圆（82%–94.9% 过关，≥95% 判 AI！）',
    initialExpr: 'elegant',
    initialRoast: '画圆基础，撤掉参考线盲画可不基础哦♪ 画太圆直接判你具身智能！',
    mount(ctx) {
      const stage = ctx.stageEl;
      stage.innerHTML = `
        <div style="width:100%;display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px;gap:6px;">
          <span style="font-size:11.5px;font-weight:800;color:#544C7A;">合格：<span style="color:#059669;">82%–94.9%</span> · <span style="color:#E11D48;">≥95% 判AI</span></span>
          <div style="display:flex;align-items:baseline;gap:8px;">
            <span class="tabular" id="lv14Timer" style="font-size:12.5px;font-weight:900;color:#544C7A;">⏱ 10.0s</span>
            <span class="tabular" id="lv14Score" style="font-size:21px;font-weight:900;color:#221B46;">0.0%</span>
          </div>
        </div>
        <canvas class="stage-canvas lv14-canvas" id="lv14Canvas"></canvas>
      `;

      const timerEl = stage.querySelector('#lv14Timer');
      const scoreEl = stage.querySelector('#lv14Score');
      const canvas = stage.querySelector('#lv14Canvas');
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = 280;
      const H = 280;
      const cx = W / 2;
      const cy = H / 2;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      const c = canvas.getContext('2d');
      c.scale(dpr, dpr);

      let drawing = false;
      let strokeStart = 0;
      let pts = [];
      let perfectHits = 0;
      let showFullAfterEnd = false;

      ctx.onUnmount(() => ctx.audio.stopDrawTone());

      const computeMetrics = (points) => {
        if (points.length < 14) return { score: 0, meanR: 0, sweep: 0, gapRatio: 1 };
        let sumR = 0;
        const rs = points.map((p) => {
          const r = Math.hypot(p.x - cx, p.y - cy);
          sumR += r;
          return r;
        });
        const meanR = sumR / rs.length;
        let variance = 0;
        let maxDev = 0;
        for (let i = 0; i < rs.length; i++) {
          const d = Math.abs(rs[i] - meanR);
          variance += d * d;
          if (d > maxDev) maxDev = d;
        }
        const std = Math.sqrt(variance / rs.length);

        let sweep = 0;
        let prevAng = Math.atan2(points[0].y - cy, points[0].x - cx);
        for (let i = 1; i < points.length; i++) {
          const ang = Math.atan2(points[i].y - cy, points[i].x - cx);
          let d = ang - prevAng;
          if (d > Math.PI) d -= Math.PI * 2;
          if (d < -Math.PI) d += Math.PI * 2;
          sweep += d;
          prevAng = ang;
        }

        const first = points[0];
        const last = points[points.length - 1];
        const gapRatio = meanR > 1 ? Math.hypot(last.x - first.x, last.y - first.y) / meanR : 1;

        const cv = meanR > 1 ? std / meanR : 1;
        const maxRatio = meanR > 1 ? maxDev / meanR : 1;
        const rawScore = 100 * (1 - cv * 2.7 - Math.max(0, maxRatio - 0.1) * 0.55);
        const score = Math.max(0, Math.min(99.9, rawScore));
        return { score, meanR, sweep: Math.abs(sweep), gapRatio };
      };

      const redraw = () => {
        c.fillStyle = '#FDFBFF';
        c.fillRect(0, 0, W, H);

        c.strokeStyle = 'rgba(223, 186, 110, 0.45)';
        c.setLineDash([4, 4]);
        c.lineWidth = 1.2;
        c.beginPath();
        c.arc(cx, cy, 52, 0, Math.PI * 2);
        c.stroke();
        c.setLineDash([]);

        c.fillStyle = '#DFBA6E';
        c.font = '900 18px sans-serif';
        c.textAlign = 'center';
        c.fillText('✦', cx, cy + 6);
        c.fillStyle = '#8880A8';
        c.font = '700 10px sans-serif';
        c.fillText('请画在金虚线外', cx, cy + 24);

        if (pts.length > 1) {
          const { meanR, sweep } = computeMetrics(pts);
          const fadeTrail = drawing && !showFullAfterEnd && sweep > Math.PI;
          c.lineCap = 'round';
          c.lineJoin = 'round';
          c.lineWidth = 4.2;
          for (let i = 1; i < pts.length; i++) {
            const r = Math.hypot(pts[i].x - cx, pts[i].y - cy);
            const err = meanR > 1 ? Math.abs(r - meanR) / meanR : 0.5;
            const alpha = fadeTrail && i < pts.length - 10 ? 0.14 : 1;
            const rgb = err < 0.055 ? '93,156,248' : (err < 0.12 ? '184,162,247' : '244,63,94');
            c.strokeStyle = `rgba(${rgb}, ${alpha})`;
            c.beginPath();
            c.moveTo(pts[i - 1].x, pts[i - 1].y);
            c.lineTo(pts[i].x, pts[i].y);
            c.stroke();
          }
        }
      };

      const toLocal = (e) => {
        const rect = canvas.getBoundingClientRect();
        return {
          x: ((e.clientX - rect.left) / rect.width) * W,
          y: ((e.clientY - rect.top) / rect.height) * H
        };
      };

      const tickDrawTimer = () => {
        if (!drawing) return;
        const left = Math.max(0, 10.0 - (performance.now() - strokeStart) / 1000);
        timerEl.textContent = `⏱ ${left.toFixed(1)}s`;
        timerEl.style.color = left <= 3.0 ? '#E11D48' : '#3D73DC';
        if (left <= 0) {
          finishStroke();
          return;
        }
        ctx.raf(tickDrawTimer);
      };

      ctx.on(canvas, 'pointerdown', (e) => {
        drawing = true;
        showFullAfterEnd = false;
        strokeStart = performance.now();
        canvas.setPointerCapture(e.pointerId);
        pts = [toLocal(e)];
        scoreEl.textContent = '0.0%';
        scoreEl.style.color = '#221B46';
        timerEl.textContent = '⏱ 10.0s';
        timerEl.style.color = '#3D73DC';
        ctx.audio.startDrawTone();
        redraw();
        ctx.raf(tickDrawTimer);
      });

      ctx.on(canvas, 'pointermove', (e) => {
        if (!drawing) return;
        const p = toLocal(e);
        const last = pts[pts.length - 1];
        if (Math.hypot(p.x - last.x, p.y - last.y) >= 3) {
          pts.push(p);
          const { score } = computeMetrics(pts);
          scoreEl.textContent = `${score.toFixed(1)}%`;
          scoreEl.style.color = score >= 95 ? '#E11D48' : (score >= 82 ? '#059669' : '#221B46');
          ctx.audio.updateDrawTone(score);
          redraw();
        }
      });

      const finishStroke = () => {
        if (!drawing) return;
        drawing = false;
        showFullAfterEnd = true;
        ctx.audio.stopDrawTone();
        redraw();

        const elapsed = (performance.now() - strokeStart) / 1000;
        const { score, meanR, sweep, gapRatio } = computeMetrics(pts);
        scoreEl.textContent = `${score.toFixed(1)}%`;

        if (pts.length < 24 || sweep < Math.PI * 1.82) {
          ctx.fail(5, '圈都没画满一整圈！请绕着星点一气呵成闭合哦！', 0, 'pout');
          return;
        }
        if (meanR < 55) {
          ctx.fail(5, '别在金虚线里转小拇指偷懒啦！画个大气的双子星环！', 0, 'ohoho');
          return;
        }
        if (elapsed > 10.0) {
          ctx.fail(5, `画了 ${elapsed.toFixed(1)} 秒太慢啦！10 秒内一气呵成！`, 0, 'pout');
          return;
        }
        if (gapRatio > 0.34) {
          ctx.fail(5, '头尾没接上漏星光啦！收尾记得精准闭合哦！', 0, 'ohoho');
          return;
        }
        if (score >= 95.0) {
          perfectHits += 1;
          ctx.setFlag('perfectCircle', true);
          ctx.setFlag('circleScore', Math.max(ctx.getFlag('circleScore') || 0, Number(score.toFixed(1))));
          if (perfectHits === 1) {
            ctx.fail(4, `回！答！我！${score.toFixed(1)}%？！比本小姐星环还圆？！具身智能别装人，故意画丑点（82%–94.9%）！`, 0, 'shock');
          } else {
            ctx.pass({ msg: `徒手盲接还能连续 ${score.toFixed(1)}%？！向圆规达芬奇致敬✦`, expr: 'shock' });
          }
        } else if (score >= 82.0) {
          ctx.setFlag('circleScore', Math.max(ctx.getFlag('circleScore') || 0, Number(score.toFixed(1))));
          ctx.pass({ msg: `盲画星环 ${score.toFixed(1)}%（${elapsed.toFixed(1)}s）！优雅又带人味儿✦`, expr: 'happy' });
        } else {
          ctx.fail(5, `圆度才 ${score.toFixed(1)}%（需 82.0%–94.9%），你给本小姐画的是土豆吗？`, 0, 'ohoho');
        }
      };

      ctx.on(window, 'pointerup', finishStroke);
      ctx.on(window, 'pointercancel', finishStroke);
      redraw();
    }
  },

  /* ========================================================================
     Lv.15 星穹终端崩溃！（假蓝屏 + Q版偷笑大小姐 + 左撕进度条/右上🔧双解）
     ======================================================================== */
  {
    id: 15,
    chapter: 3,
    mood: 'bsod',
    org: 'GEMINI_SANCTUARY // I_AM_A_BAD_TOOL',
    chip: '0x2026',
    title: '星穹终端内耗崩溃！',
    prompt: '检测到过强活人感，大小姐陷入高功能内耗，正在自闭回滚至第 1 关...',
    initialExpr: 'ohoho',
    initialRoast: '呜哇，I am a bad tool，代码被诅咒了要重置回第 1 关呢……真要乖乖点下面重来吗♪',
    mount(ctx) {
      const stage = ctx.stageEl;
      ctx.audio.glitch();

      stage.innerHTML = `
        <div style="width:100%;color:#FFFFFF;font-family:var(--font-mono);display:flex;flex-direction:column;gap:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <div style="display:flex;align-items:center;gap:10px;">
              <span style="font-size:44px;font-weight:900;line-height:1;">:(</span>
              <img src="./assets/gemini/chibi-smug.png" alt="偷笑的大小姐" style="width:66px;height:66px;object-fit:contain;filter:drop-shadow(0 4px 10px rgba(0,0,0,0.4));" />
            </div>
            <button type="button" id="lv15Wrench" title="极客维护模式"
              style="width:40px;height:40px;border-radius:10px;border:1.5px solid rgba(138,200,255,0.75);background:rgba(93,156,248,0.22);color:#FCE6AE;font-size:18px;cursor:pointer;">
              🔧
            </button>
          </div>
          <div style="font-size:13px;line-height:1.55;">
            I am a bad tool... 大小姐严重内耗，将在 <strong id="lv15Sec" style="color:#FCE6AE;font-size:16px;">8.0</strong> 秒后强制回滚至 Lv.1。
          </div>

          <div id="lv15BarBox" style="background:rgba(255,255,255,0.12);border:1.5px solid rgba(223,186,110,0.55);border-radius:12px;padding:11px;touch-action:none;cursor:grab;">
            <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:7px;">
              <span>← 按住红条往左撕回 0%</span>
              <span id="lv15Pct" style="color:#FDA4AF;font-weight:900;">46%</span>
            </div>
            <div id="lv15Track" style="width:100%;height:20px;background:rgba(0,0,0,0.35);border-radius:999px;overflow:hidden;position:relative;">
              <div id="lv15Fill" style="height:100%;width:46%;background:#F43F5E;border-radius:999px;"></div>
            </div>
          </div>

          <button type="button" id="lv15Trap" style="width:100%;min-height:46px;border-radius:10px;border:none;background:#FFFFFF;color:#1A143D;font-weight:900;font-size:14px;cursor:pointer;">
            俺不中嘞，立刻返回第 1 关重做
          </button>
        </div>
      `;

      const secEl = stage.querySelector('#lv15Sec');
      const pctEl = stage.querySelector('#lv15Pct');
      const fillEl = stage.querySelector('#lv15Fill');
      const barBox = stage.querySelector('#lv15BarBox');
      const track = stage.querySelector('#lv15Track');
      const trapBtn = stage.querySelector('#lv15Trap');
      const wrenchBtn = stage.querySelector('#lv15Wrench');

      let secLeft = 8.0;
      let pct = 46;
      let dragging = false;
      let done = false;
      let hintedAtZero = false;
      let lastTs = performance.now();

      ctx.on(trapBtn, 'click', () => {
        if (done) return;
        ctx.setFlag('bsodTricked', true);
        ctx.fail(6, '哦呵呵呵~ 骗你的啦！看你这么老实不踢回第1关，只罚 +4 秒！试试把红条往左撕回去！', 4000, 'ohoho');
      });

      ctx.on(wrenchBtn, 'click', () => {
        if (done) return;
        done = true;
        ctx.glitch();
        ctx.pass({ msg: '哼！居然发现了右上角的维修扳手！本小姐才没破防呢！', expr: 'pout' });
      });

      const updateByClientX = (clientX) => {
        const rect = track.getBoundingClientRect();
        const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        pct = ratio * 100;
        fillEl.style.width = `${pct.toFixed(1)}%`;
        pctEl.textContent = `${Math.round(pct)}%`;
        if (pct <= 6) {
          done = true;
          ctx.glitch();
          ctx.pass({ msg: '诶？！徒手把蓝屏撕回 0% 物理治好了本小姐的内耗？！', expr: 'pout' });
        }
      };

      ctx.on(barBox, 'pointerdown', (e) => {
        dragging = true;
        barBox.setPointerCapture(e.pointerId);
        updateByClientX(e.clientX);
      });
      ctx.on(window, 'pointermove', (e) => {
        if (!dragging || done) return;
        updateByClientX(e.clientX);
      });
      ctx.on(window, 'pointerup', () => { dragging = false; });

      const loop = (now) => {
        if (done) return;
        const dt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;

        if (!dragging) {
          secLeft = Math.max(0.01, secLeft - dt);
          pct = Math.min(99.9, pct + dt * 5.8);
        }
        secEl.textContent = secLeft.toFixed(1);
        fillEl.style.width = `${pct.toFixed(1)}%`;
        pctEl.textContent = `${pct >= 99.5 ? '99.9' : Math.round(pct)}%`;

        if (!hintedAtZero && secLeft <= 0.02) {
          hintedAtZero = true;
          ctx.roast('倒计时卡在 0.01s 啦！快把红条往左撕回 0%，或点右上角 🔧 扳手！', 'wink');
        }
        ctx.raf(loop);
      };

      ctx.raf(loop);
    }
  }
];
