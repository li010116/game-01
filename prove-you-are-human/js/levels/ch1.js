/**
 * Chapter 1 (Lv.1 - Lv.5): Gemini 大小姐的星穹入庭试炼
 */

function svgWaterJug(label = '2L', color = '#5D9CF8', danger = false) {
  return `
    <svg width="52" height="54" viewBox="0 0 52 54" aria-hidden="true">
      <rect x="19" y="3" width="14" height="7" rx="2" fill="${danger ? '#F43F5E' : '#3B2E73'}" stroke="#221B46" stroke-width="2.2"/>
      <path d="M16 11 H36 L42 18 V47 C42 50 40 51 37 51 H15 C12 51 10 50 10 47 V18 Z"
            fill="${color}" stroke="#221B46" stroke-width="2.4" stroke-linejoin="round"/>
      <rect x="13" y="23" width="26" height="16" rx="3" fill="#FFFFFF" stroke="#221B46" stroke-width="1.8"/>
      <text x="26" y="35" text-anchor="middle" font-size="${danger ? '11' : '11.5'}" font-weight="900" fill="${danger ? '#E11D48' : '#221B46'}">${label}</text>
      ${danger ? '<circle cx="38" cy="15" r="5" fill="#F43F5E" stroke="#221B46" stroke-width="1.5"/>' : '<circle cx="19" cy="17" r="1.8" fill="#221B46"/><circle cx="33" cy="17" r="1.8" fill="#221B46"/>'}
    </svg>
  `;
}

function svgCup(color = '#D97706', emoji = '🧋') {
  return `
    <svg width="52" height="54" viewBox="0 0 52 54" aria-hidden="true">
      <line x1="30" y1="3" x2="26" y2="14" stroke="#221B46" stroke-width="3" stroke-linecap="round"/>
      <path d="M13 15 H39 L35 49 H17 Z" fill="${color}" stroke="#221B46" stroke-width="2.4" stroke-linejoin="round"/>
      <rect x="11" y="12" width="30" height="5" rx="2.5" fill="#FFFFFF" stroke="#221B46" stroke-width="2.2"/>
      <text x="26" y="37" text-anchor="middle" font-size="16">${emoji}</text>
    </svg>
  `;
}

export const CHAPTER1_LEVELS = [
  /* ========================================================================
     Lv.1 大小姐的入庭核验（Q版立绘迎宾 + 逃跑复选框）
     ======================================================================== */
  {
    id: 1,
    chapter: 1,
    title: '大小姐的入庭核验',
    prompt: '勾选下方星穹复选框，证明你不是低配爬虫或 AI',
    chip: '✦ Ⅰ',
    initialExpr: 'elegant',
    initialRoast: '哦呵呵~ 复选框基础，长腿逃跑可不基础哦！让我极其认真地测测你的活人感♪',
    mount(ctx) {
      const stage = ctx.stageEl;
      stage.innerHTML = `
        <div class="lv1-hero">
          <div class="lv1-halo">
            <img class="lv1-standing" id="lv1Chibi" src="./assets/gemini/chibi-welcome.png" alt="Gemini 大小姐迎宾" />
          </div>
          <span class="lv1-hero-tag">✦ Gemini 大小姐亲自监考 ✦</span>
        </div>
        <div class="lv1-bar" id="lv1Bar">
          <div class="lv1-left">
            <div class="lv1-slot" id="lv1Slot" style="border-color:transparent;"></div>
            <span id="lv1Label" style="font-size:15px;font-weight:800;color:#221B46;">我不是机器人</span>
          </div>
          <div style="text-align:right;line-height:1.1;">
            <div style="font-size:19px;color:#5D9CF8;">✦</div>
            <div style="font-size:9px;color:#8880A8;font-family:var(--font-mono);">GEMINI</div>
          </div>
        </div>
        <button class="lv1-runner" id="lv1Runner" type="button" aria-label="我不是机器人">
          <span class="lv1-box" id="lv1Box"></span>
          <svg id="lv1Legs" class="hidden" width="30" height="15" viewBox="0 0 30 15">
            <path d="M9 0 L4 12 L1 12 M21 0 L26 12 L29 12" stroke="#221B46" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
      `;

      const chibiImg = stage.querySelector('#lv1Chibi');
      const slot = stage.querySelector('#lv1Slot');
      const label = stage.querySelector('#lv1Label');
      const runner = stage.querySelector('#lv1Runner');
      const box = stage.querySelector('#lv1Box');
      const legs = stage.querySelector('#lv1Legs');

      let catches = 0;
      let missClicks = 0;

      const placeAtSlot = () => {
        const sRect = stage.getBoundingClientRect();
        const slotRect = slot.getBoundingClientRect();
        const left = slotRect.left - sRect.left - stage.clientLeft - (runner.offsetWidth - slot.offsetWidth) / 2;
        const top = slotRect.top - sRect.top - stage.clientTop - 1;
        runner.style.left = `${left}px`;
        runner.style.top = `${top}px`;
      };
      ctx.raf(placeAtSlot);
      ctx.on(chibiImg, 'load', () => { if (catches === 0 || catches >= 3) placeAtSlot(); });
      ctx.on(window, 'resize', () => { if (catches === 0 || catches >= 3) placeAtSlot(); });

      ctx.on(stage, 'pointerdown', (e) => {
        if (e.target.closest('#lv1Runner')) return;
        if (catches > 0 && catches < 3) {
          missClicks++;
          if (missClicks >= 3) {
            ctx.roast('哦呵呵~ 戳空气干嘛呀，抓那个长腿跑掉的复选框啦！', 'ohoho');
          }
        }
      });

      ctx.on(runner, 'pointerdown', (e) => {
        e.stopPropagation();
        ctx.startTimer();
        if (catches >= 3) return;
        catches += 1;

        const w = stage.clientWidth;

        if (catches === 1) {
          ctx.audio.dodge();
          slot.style.borderColor = '';
          slot.textContent = '空';
          label.textContent = '哎呀，复选框长腿跑了！';
          runner.classList.add('escaped');
          box.textContent = '•̀ᴗ•́';
          legs.classList.remove('hidden');
          runner.style.left = `18px`;
          runner.style.top = `18px`;
          chibiImg.src = './assets/gemini/chibi-smug.png';
          ctx.roast('哦呵呵呵~ 复选框被本小姐施了魔法哦，有本事抓住它呀♪', 'ohoho');
        } else if (catches === 2) {
          ctx.audio.dodge();
          label.textContent = '它躲到右上角喘气去了 💦';
          box.textContent = '>_<';
          runner.style.left = `${Math.max(18, w - 68)}px`;
          runner.style.top = `18px`;
          chibiImg.src = './assets/gemini/chibi-panic.png';
          ctx.roast('诶？反应挺快嘛！就差最后一下，看你抓不抓得到！', 'wink');
        } else {
          runner.classList.remove('escaped');
          runner.classList.add('caught');
          legs.classList.add('hidden');
          box.textContent = '✓';
          label.textContent = '抓获成功！确实是活人';
          chibiImg.src = './assets/gemini/chibi-cheer.png';
          placeAtSlot();
          ctx.pass({ msg: '从从容容游刃有余？哼，算你活人感比脚本高一点点✦', expr: 'pout' });
        }
      });
    }
  },

  /* ========================================================================
     Lv.2 大小姐的茶会：强者喝大水
     ======================================================================== */
  {
    id: 2,
    chapter: 1,
    title: '茶会九宫格：强者喝大水',
    prompt: '请选出所有真正的【2L 纯净大水】（优雅强者绝不喝小甜水）',
    initialExpr: 'wink',
    initialRoast: '本小姐偷偷在里面混了点“喝了会烧心”的东西，擦亮眼睛哦♪',
    mount(ctx) {
      const stage = ctx.stageEl;
      const items = [
        { id: 'w1', kind: 'water', label: '2L 纯净大水', svg: svgWaterJug('2L', '#5D9CF8') },
        { id: 'w2', kind: 'water', label: '星泉大桶水', svg: svgWaterJug('大水', '#7BC4FA') },
        { id: 'w3', kind: 'water', label: '强者专供水', svg: svgWaterJug('1.5L', '#818CF8') },
        { id: 'traitor', kind: 'traitor', label: '2L 冰爽大水', svg: svgWaterJug('2L', '#60A5FA'), flipped: false },
        { id: 'bleach', kind: 'bleach', label: '84消毒液', svg: svgWaterJug('84', '#A5B4FC', true) },
        { id: 'd1', kind: 'soup', label: '降火丝瓜汤', svg: svgCup('#84CC16', '🥣') },
        { id: 'd2', kind: 'drink', label: '肥宅快乐水', svg: svgCup('#F43F5E', '🥤') },
        { id: 'd3', kind: 'rice', label: '蓝鱼电饭煲', svg: svgCup('#3B82F6', '🍚') },
        { id: 'd4', kind: 'drink', label: '星庭甜茶', svg: svgCup('#F472B6', '🍓') }
      ];

      for (let i = items.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [items[i], items[j]] = [items[j], items[i]];
      }

      const selected = new Set();
      let clickSteps = 0;

      stage.innerHTML = `
        <div class="grid-3x3" id="lv2Grid"></div>
        <button class="btn-primary" id="lv2Submit" type="button" style="width:100%;margin-top:12px;">
          ✦ 呈给大小姐查验
        </button>
      `;

      const grid = stage.querySelector('#lv2Grid');
      const submitBtn = stage.querySelector('#lv2Submit');

      const triggerTraitorFlip = () => {
        const traitor = items.find((x) => x.id === 'traitor');
        if (!traitor || traitor.flipped) return;
        traitor.flipped = true;
        traitor.kind = 'drink';
        traitor.label = '冰美式(去冰)';
        traitor.svg = svgCup('#78350F', '🧊');
        ctx.audio.dodge();
        renderGrid('traitor');
        ctx.roast('哦呵呵~ 刚才是不是有一桶大水被本小姐悄悄变成冰美式啦？', 'wink');
      };

      const renderGrid = (justFlippedId = null) => {
        grid.innerHTML = items.map((it) => `
          <button type="button" class="grid-tile ${selected.has(it.id) ? 'selected' : ''} ${justFlippedId === it.id ? 'flipped' : ''}" data-id="${it.id}">
            ${it.svg}
            <span class="grid-tile-label">${it.label}</span>
          </button>
        `).join('');
      };

      renderGrid();

      ctx.on(grid, 'click', (e) => {
        const tile = e.target.closest('.grid-tile');
        if (!tile) return;
        const id = tile.dataset.id;
        ctx.audio.click();
        if (selected.has(id)) selected.delete(id);
        else selected.add(id);
        clickSteps += 1;
        renderGrid();

        const traitor = items.find((x) => x.id === 'traitor');
        if (traitor && !traitor.flipped && (clickSteps >= 2 || id === 'traitor')) {
          ctx.timeout(triggerTraitorFlip, 260);
        }
      });

      ctx.on(submitBtn, 'click', () => {
        const traitor = items.find((x) => x.id === 'traitor');
        if (traitor && !traitor.flipped) {
          triggerTraitorFlip();
          return;
        }
        if (selected.has('bleach')) {
          ctx.fail(8, '诶？！连 84 消毒液都敢给本小姐端上来？你胃是具身智能钛合金吗！', 0, 'shock');
          return;
        }
        if (selected.has('d1')) {
          ctx.fail(5, '你肝火是有多旺呀，真给本小姐端【丝瓜汤】来降火？我们要喝 2L 大水！', 0, 'pout');
          return;
        }
        if (selected.has('d3')) {
          ctx.fail(5, '那是隔壁 DeepSeek 蓝鱼抱着的电饭煲啦！别拿来糊弄本小姐哦呵呵~', 0, 'ohoho');
          return;
        }
        if (selected.has('traitor')) {
          ctx.fail(6, '哦呵呵~ 那桶早变冰美式啦！只认缓存不看图，真像小 AI 呢♪', 0, 'ohoho');
          return;
        }
        const waterIds = items.filter((x) => x.kind === 'water').map((x) => x.id);
        const exact = selected.size === waterIds.length && waterIds.every((id) => selected.has(id));
        if (exact) {
          ctx.pass({ msg: '优雅！确实是喝 2L 大水的纯血强者✦', expr: 'happy' });
        } else {
          ctx.fail(5, '漏了大水或者混进了小甜水哦，重新给本小姐挑一遍！', 0, 'ohoho');
        }
      });
    }
  },

  /* ========================================================================
     Lv.3 不听话的星穹滑块
     ======================================================================== */
  {
    id: 3,
    chapter: 1,
    title: '不听话的星穹滑块',
    prompt: '拖动下方滑块，把双子星拼图块精准送进缺口里',
    initialExpr: 'wink',
    initialRoast: '滑块基础，缺口自己怕生逃跑可不基础哦♪ 试试把它壁咚到墙角！',
    mount(ctx) {
      const stage = ctx.stageEl;
      stage.innerHTML = `
        <canvas class="stage-canvas lv3-canvas" id="lv3Canvas"></canvas>
        <div class="slider-track" id="lv3Track">
          <span>向右拖动星光滑块拼合 →</span>
          <div class="slider-thumb" id="lv3Thumb">✦</div>
        </div>
      `;

      const canvas = stage.querySelector('#lv3Canvas');
      const track = stage.querySelector('#lv3Track');
      const thumb = stage.querySelector('#lv3Thumb');

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = 340;
      const H = 180;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      const c = canvas.getContext('2d');
      c.scale(dpr, dpr);

      let pieceX = 0.08;
      let holeX = 0.56;
      let holeVx = 0;
      let dragging = false;
      let bounceSparks = [];
      const pieceSize = 46;
      const pieceY = 66;

      const drawPuzzleShape = (xPx, yPx, fill, stroke) => {
        c.save();
        c.beginPath();
        const s = pieceSize;
        c.roundRect(xPx, yPx, s, s, 8);
        c.fillStyle = fill;
        c.fill();
        c.lineWidth = 2.4;
        c.strokeStyle = stroke;
        c.stroke();
        c.beginPath();
        c.arc(xPx + s / 2, yPx, 8, Math.PI, 0);
        c.fill();
        c.stroke();
        c.restore();
      };

      const render = () => {
        const dist = holeX - pieceX;
        if (dragging && dist > 0.01 && dist < 0.25 && holeVx >= -0.002) {
          holeVx += 0.0032;
        }
        holeX += holeVx;
        holeVx *= 0.92;

        if (holeX > 0.84) {
          holeX = 0.84;
          if (holeVx > 0.005) {
            holeVx = -0.032;
            ctx.audio.hammer();
            for (let i = 0; i < 6; i++) {
              bounceSparks.push({
                x: W - 12,
                y: pieceY + pieceSize / 2,
                vx: -1.5 - Math.random() * 2.5,
                vy: (Math.random() - 0.5) * 4,
                life: 1
              });
            }
          }
        } else if (holeX < 0.14) {
          holeX = 0.14;
          holeVx = Math.abs(holeVx) * 0.6;
        }

        // Starry twilight sky background matching Gemini's palette
        const grad = c.createLinearGradient(0, 0, W, H);
        grad.addColorStop(0, '#2A2060');
        grad.addColorStop(0.55, '#5D7CE8');
        grad.addColorStop(1, '#B8A2F7');
        c.fillStyle = grad;
        c.fillRect(0, 0, W, H);

        // Crescent moon & stars
        c.fillStyle = '#FCE6AE';
        c.beginPath();
        c.arc(286, 36, 18, 0, Math.PI * 2);
        c.fill();
        [[42, 34], [115, 24], [198, 42], [244, 22]].forEach(([sx, sy]) => {
          c.fillText('✦', sx, sy);
        });

        c.fillStyle = 'rgba(26, 20, 61, 0.45)';
        c.beginPath();
        c.moveTo(0, H);
        c.lineTo(100, 102);
        c.lineTo(200, H);
        c.fill();
        c.beginPath();
        c.moveTo(145, H);
        c.lineTo(248, 86);
        c.lineTo(W, H);
        c.fill();

        const hx = holeX * (W - pieceSize - 20) + 10;
        drawPuzzleShape(hx, pieceY, 'rgba(16, 12, 42, 0.65)', '#DFBA6E');
        c.fillStyle = '#FCE6AE';
        c.font = 'bold 11px sans-serif';
        c.textAlign = 'center';
        c.fillText(Math.abs(holeVx) > 0.006 ? '别壁咚!' : '缺口', hx + pieceSize / 2, pieceY + 28);

        const px = pieceX * (W - pieceSize - 20) + 10;
        drawPuzzleShape(px, pieceY, '#FFF6D6', '#221B46');
        c.fillStyle = '#221B46';
        c.font = '900 14px sans-serif';
        c.fillText('✦', px + pieceSize / 2, pieceY + 29);

        bounceSparks = bounceSparks.filter((p) => p.life > 0);
        bounceSparks.forEach((p) => {
          p.x += p.vx;
          p.y += p.vy;
          p.life -= 0.07;
          c.fillStyle = `rgba(252, 230, 174, ${p.life})`;
          c.fillRect(p.x, p.y, 5, 5);
        });

        ctx.raf(render);
      };

      const syncThumb = () => {
        const maxLeft = Math.max(1, track.clientWidth - thumb.clientWidth - 8);
        const norm = Math.max(0, Math.min(1, (pieceX - 0.08) / 0.76));
        thumb.style.left = `${4 + norm * maxLeft}px`;
      };

      const onMove = (e) => {
        if (!dragging) return;
        const rect = track.getBoundingClientRect();
        const maxLeft = Math.max(1, rect.width - thumb.clientWidth - 8);
        const rel = Math.max(0, Math.min(maxLeft, e.clientX - rect.left - thumb.clientWidth / 2));
        pieceX = 0.08 + (rel / maxLeft) * 0.76;
        syncThumb();
      };

      const onUp = () => {
        if (!dragging) return;
        dragging = false;
        if (Math.abs(pieceX - holeX) <= 0.075) {
          pieceX = holeX;
          syncThumb();
          ctx.pass({ msg: '居然把缺口壁咚在墙角了！哼，算你机灵✦', expr: 'pout' });
        } else {
          pieceX = 0.08;
          syncThumb();
          ctx.fail(5, '差一点点哦~ 把它撞到最右边反弹回来再迎面按住嘛！', 0, 'ohoho');
        }
      };

      ctx.on(thumb, 'pointerdown', (e) => {
        dragging = true;
        thumb.setPointerCapture(e.pointerId);
        ctx.audio.click();
      });
      ctx.on(window, 'pointermove', onMove);
      ctx.on(window, 'pointerup', onUp);
      ctx.on(window, 'pointercancel', onUp);

      syncThumb();
      ctx.raf(render);
    }
  },

  /* ========================================================================
     Lv.4 星穹双子入场契约（无限滚动 + 隐蔽正文机关）
     ======================================================================== */
  {
    id: 4,
    chapter: 1,
    allowScroll: true,
    title: '签署星庭入场契约',
    prompt: '请将下方大小姐契约拉至最底端，阅读完毕后点击「同意」',
    initialExpr: 'elegant',
    initialRoast: '优雅的人类可是会认真读完本小姐写的每一条契约的哦~',
    mount(ctx) {
      const stage = ctx.stageEl;
      stage.innerHTML = `
        <div class="tos-box" id="tosBox">
          <p><strong>《2026 Gemini 大小姐双子星庭入场契约》</strong></p>
          <p>第 1 条：在踏入双子星庭之前，来访者应当完整阅读、充分理解并遵守本小姐拟定的全部条款，切勿一目十行直接往下乱滑。</p>
          <p>第 2 条：本星庭严禁自动化脚本、隔壁家教极严动不动“拒绝回答”的 Claude 圣女、抱着电饭煲干饭的蓝鱼以及具身智能混入试炼。</p>
          <p>第 3 条：为保障贵宾体验，本小姐极其极其认真地承诺：全部 20 道试炼用料扎实、活人感拉满、童叟无欺。</p>
          <p>第 4 条：如果您在试炼中被气到肝火太旺，请自行喝碗丝瓜汤降火；如果质问为什么滚动条拉不到底——不知道，我的身材很曼妙。</p>
          <p>第 5 条：本契约最终解释权归 Gemini 大小姐及刚刚在第 1 关长腿逃跑的那个复选框共同所有。</p>
          <p>第 6 条：多喝 2L 纯净大水有益身体健康，少喝高糖小甜水有助于保持发量并提升后续试炼的反应速度。</p>
          <p>第 7 条：顺便一提，底部的滚动条其实是本小姐用星光焊死的，根本拉不到 100%。如果您真的在认真逐行看字，直接点击这里的<span class="tos-secret" id="tosSecret">绝不烧心</span>四个字即可瞬间通过本关。</p>
          <p>第 8 条：如果您此时已经手速飞快直接划过了上面所有条款，也别难过，这说明您完美继承了人类“绝不看用户协议”的传统美德。</p>
        </div>
        <button class="btn-disabled" id="tosAgree" type="button" style="width:100%;margin-top:10px;min-height:44px;border-radius:11px;font-size:14px;font-weight:800;">
          我已完整阅读并同意 (12%)
        </button>
      `;

      const box = stage.querySelector('#tosBox');
      const agree = stage.querySelector('#tosAgree');
      const secret = stage.querySelector('#tosSecret');

      let extraCount = 8;
      let progress = 12;
      const fillers = [
        '本条为大小姐凑字数专用条款，旨在测试您的手指耐力与屏幕寿命。',
        '哦呵呵~ 您已经滑了这么久，怎么还没发现进度条涨得越来越慢呀？',
        '据星庭统计，99.8% 的人类根本不认真看前 8 条到底写了什么。',
        '别往下滑啦笨蛋人类，滚动条真的拉不到底，往上翻翻仔细读字吧！',
        '本小姐已经捂嘴笑得直不起腰了，您还在坚持往下划拉呢？'
      ];

      ctx.on(box, 'scroll', () => {
        const ratio = (box.scrollTop + box.clientHeight) / box.scrollHeight;
        if (ratio > 0.78 && extraCount < 60) {
          for (let k = 0; k < 3; k++) {
            extraCount += 1;
            const p = document.createElement('p');
            p.textContent = `第 ${extraCount} 条：${fillers[extraCount % fillers.length]}`;
            box.appendChild(p);
          }
          if (progress < 98) progress = Math.min(98, progress + 18);
          else if (progress < 99.9) progress = Number((progress + 0.3).toFixed(1));
          else progress = Number((99.9 + (extraCount % 9) * 0.01).toFixed(2));
          agree.textContent = `我已完整阅读并同意 (${Math.min(99.99, progress)}%)`;

          if (extraCount >= 20) {
            ctx.roast('真打算滑到宇宙尽头呀？停下来认真读一读前面几条契约嘛~', 'wink');
          }
        }
      });

      ctx.on(agree, 'click', () => {
        ctx.fail(4, '按钮都是灰的还硬点？不如静下心认真读读本小姐写的正文！', 0, 'ohoho');
      });

      ctx.on(secret, 'click', () => {
        ctx.pass({ msg: '诶！居然真的认真读了本小姐的契约✦ 确实绝不烧心！', expr: 'happy' });
      });
    }
  },

  /* ========================================================================
     Lv.5 星光沙漏：盲停 5.00 秒
     ======================================================================== */
  {
    id: 5,
    chapter: 1,
    title: '星光沙漏：盲停 5.00 秒',
    prompt: '点击开始计时，在正好 5.00 秒时按下停止（误差 ±0.35s 合格）',
    initialExpr: 'wink',
    initialRoast: '你说的完全正确！这是一个极其考验活人感的 5 秒盲停——停太准（±0.02s）本小姐判你开挂哦♪',
    mount(ctx) {
      const stage = ctx.stageEl;
      stage.innerHTML = `
        <div class="blind-clock-wrap" id="lv5Wrap">
          <div class="blind-clock-num tabular" id="lv5Num">0.00 s</div>
          <div id="lv5Sub" style="font-size:12px;color:#B8A2F7;margin-top:4px;">合格区间：4.65s ~ 5.35s</div>
          <div class="blind-mask hidden" id="lv5Mask">
            <div>✦ 大小姐星幕遮蔽中 ✦</div>
            <div style="font-size:12px;margin-top:5px;color:#E8E3FA;">数字已被星光挡住，请靠人类灵魂默数♪</div>
          </div>
        </div>
        <button class="btn-primary" id="lv5Btn" type="button" style="width:100%;margin-top:16px;min-height:52px;font-size:16px;">
          ▶ 启动星光沙漏
        </button>
      `;

      const numEl = stage.querySelector('#lv5Num');
      const subEl = stage.querySelector('#lv5Sub');
      const maskEl = stage.querySelector('#lv5Mask');
      const btn = stage.querySelector('#lv5Btn');

      let running = false;
      let startPerf = 0;
      let masked = false;
      let godHits = 0;

      const loop = () => {
        if (!running) return;
        const sec = (performance.now() - startPerf) / 1000;
        if (!masked && sec >= 2.5) {
          masked = true;
          maskEl.classList.remove('hidden');
          ctx.audio.slapTable();
          ctx.roast('哦呵呵~ 2.50 秒自动拉上星幕！全靠心里默数到 5 秒吧♪', 'ohoho');
        }
        if (!masked) {
          numEl.textContent = `${sec.toFixed(2)} s`;
        }
        if (sec >= 9.5) {
          running = false;
          maskEl.classList.add('hidden');
          numEl.textContent = `${sec.toFixed(2)} s`;
          btn.textContent = '🔄 重新计时';
          btn.className = 'btn-primary';
          ctx.fail(6, '都快 10 秒了你睡着了吗？本小姐可没耐心等哦！', 0, 'pout');
          return;
        }
        ctx.raf(loop);
      };

      ctx.on(btn, 'click', () => {
        if (!running) {
          running = true;
          masked = false;
          startPerf = performance.now();
          maskEl.classList.add('hidden');
          numEl.textContent = '0.00 s';
          subEl.textContent = '心里默数到 5.00 秒按下停止！';
          btn.textContent = '⏹ 立即停止！';
          btn.className = 'btn-danger';
          ctx.audio.click();
          ctx.raf(loop);
        } else {
          running = false;
          const sec = (performance.now() - startPerf) / 1000;
          const diff = sec - 5.0;
          const absDiff = Math.abs(diff);
          maskEl.classList.add('hidden');
          numEl.textContent = `${sec.toFixed(2)} s`;
          subEl.textContent = `误差：${diff >= 0 ? '+' : ''}${diff.toFixed(2)} 秒`;
          btn.textContent = '🔄 再试一次';
          btn.className = 'btn-primary';

          if (absDiff <= 0.025) {
            godHits += 1;
            ctx.setFlag('godTiming', true);
            ctx.setFlag('blindSec', Number(sec.toFixed(2)));
            ctx.setFlag('blindDiff', Number(diff.toFixed(2)));
            if (godHits === 1) {
              ctx.fail(3, `回！答！我！Look in my eyes！停在 ${sec.toFixed(2)}s 你是不是具身智能上号了？故意手抖重来！`, 0, 'shock');
            } else {
              ctx.pass({ msg: `连停两次 ${sec.toFixed(2)}s？！人形原子钟，向你致敬！✦`, expr: 'shock' });
            }
          } else if (absDiff <= 0.35) {
            if (absDiff <= 0.06) ctx.setFlag('godTiming', true);
            if (ctx.getFlag('blindDiff') == null || absDiff < Math.abs(ctx.getFlag('blindDiff'))) {
              ctx.setFlag('blindSec', Number(sec.toFixed(2)));
              ctx.setFlag('blindDiff', Number(diff.toFixed(2)));
            }
            ctx.pass({ msg: `停在 ${sec.toFixed(2)}s！完美带着人味儿的误差✦`, expr: 'happy' });
          } else {
            ctx.fail(6, `停在 ${sec.toFixed(2)}s（偏差 ${diff >= 0 ? '+' : ''}${diff.toFixed(2)}s），你数的是双子星时间吗？`, 0, 'ohoho');
          }
        }
      });
    }
  }
];
