/**
 * Chapter 4 (EP.13 - EP.16): 夏日祭烟花终极救场
 */

export const CHAPTER4_LEVELS = [
  /* ========================================================================
     EP.13 神社抽签：趁她没回头手改大凶为大吉（Canvas 绘画 + 木头人偷看机制）
     ======================================================================== */
  {
    id: 13,
    chapter: 4,
    chip: 'EP.13',
    tag: '偷天换日',
    title: '偷改大凶签为大吉',
    prompt: '趁樱没回头，用红笔涂掉“凶”并画颗爱心！她回头看时必须立刻停笔！',
    initialMood: 'happy',
    initialLine: '我去买份章鱼烧马上回头看你的恋情签哦！肯定是超甜的“大吉”对吧♪',
    mount(ctx) {
      const stage = ctx.stageEl;
      stage.innerHTML = `
        <div class="lv13-wrap">
          <div class="lv13-watch-bar" id="lv13Bar">
            <span id="lv13State">🍢 樱在看章鱼烧摊位（趁现在偷改！）</span>
            <span id="lv13Pct" style="color:#E11D62;">进度 0%</span>
          </div>
          <div class="lv13-canvas-wrap" id="lv13Wrap">
            <canvas class="stage-canvas" id="lv13Canvas"></canvas>
          </div>
          <button class="anime-btn pink" id="lv13Done" type="button" style="width:100%;padding:8px 12px;opacity:0.45;" disabled>
            ✨ 把“大凶”涂改成爱心/大吉后递给她看
          </button>
        </div>
      `;

      const bar = stage.querySelector('#lv13Bar');
      const stateTxt = stage.querySelector('#lv13State');
      const pctTxt = stage.querySelector('#lv13Pct');
      const wrap = stage.querySelector('#lv13Wrap');
      const canvas = stage.querySelector('#lv13Canvas');
      const doneBtn = stage.querySelector('#lv13Done');
      const c2d = canvas.getContext('2d');

      let cw = 320;
      let ch = 190;
      const dpr = Math.min(2, window.devicePixelRatio || 1);

      const drawBaseOmikuji = () => {
        cw = Math.max(240, wrap.clientWidth);
        ch = Math.max(150, wrap.clientHeight);
        canvas.width = Math.floor(cw * dpr);
        canvas.height = Math.floor(ch * dpr);
        c2d.setTransform(dpr, 0, 0, dpr, 0, 0);

        c2d.fillStyle = '#FFFDF4';
        c2d.fillRect(0, 0, cw, ch);
        c2d.strokeStyle = '#DC2626';
        c2d.lineWidth = 3;
        c2d.strokeRect(8, 8, cw - 16, ch - 16);

        c2d.fillStyle = '#B91C1C';
        c2d.font = '900 13px sans-serif';
        c2d.textAlign = 'center';
        c2d.fillText('樱丘神社 · 恋情御神签', cw / 2, 28);

        // Big ominous "大 凶"
        c2d.fillStyle = '#1E1B3A';
        c2d.font = '900 54px serif';
        c2d.fillText('大  凶', cw / 2, ch * 0.56);

        // Soft guide circle over "凶"
        c2d.save();
        c2d.setLineDash([5, 5]);
        c2d.strokeStyle = 'rgba(255, 77, 136, 0.55)';
        c2d.lineWidth = 2;
        c2d.beginPath();
        c2d.arc(cw * 0.63, ch * 0.48, 36, 0, Math.PI * 2);
        c2d.stroke();
        c2d.restore();

        c2d.fillStyle = '#9A6C83';
        c2d.font = '700 11px sans-serif';
        c2d.fillText('↑ 用红笔在虚线区把“凶”涂改成大吉 / 画颗爱心 ↑', cw / 2, ch - 16);
      };
      ctx.raf(drawBaseOmikuji);

      let mode = 'safe'; // safe -> warn -> watch
      let nextSwitch = performance.now() + 2800;
      let drawing = false;
      let activePid = null;
      let lastPt = null;
      let inkCount = 0;
      let targetHits = 0;
      let caughtCount = 0;
      let settled = false;

      const getLocalPt = (e) => {
        const r = canvas.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      };

      const checkCaught = () => {
        if (mode !== 'watch' || settled) return false;
        drawing = false;
        activePid = null;
        caughtCount += 1;
        ctx.fail('抓包！！樱转头看见你正拿红笔偷改御神签！她回头时一定要立刻松手！', { mood: 'shock', pain: 10 });
        return true;
      };

      ctx.on(canvas, 'pointerdown', (e) => {
        e.preventDefault();
        if (settled) return;
        ctx.startTimer();
        if (checkCaught()) return;
        drawing = true;
        activePid = e.pointerId;
        lastPt = getLocalPt(e);
        if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
      });

      ctx.on(canvas, 'pointermove', (e) => {
        if (!drawing || e.pointerId !== activePid || settled) return;
        if (checkCaught()) return;
        const pt = getLocalPt(e);
        c2d.strokeStyle = '#E11D48';
        c2d.lineWidth = 7;
        c2d.lineCap = 'round';
        c2d.lineJoin = 'round';
        c2d.beginPath();
        c2d.moveTo(lastPt.x, lastPt.y);
        c2d.lineTo(pt.x, pt.y);
        c2d.stroke();
        lastPt = pt;

        inkCount += 1;
        const distToBad = Math.hypot(pt.x - cw * 0.63, pt.y - ch * 0.48);
        if (distToBad < 56) targetHits += 1;

        const pct = Math.min(100, Math.round((targetHits / 22) * 100));
        pctTxt.textContent = `进度 ${pct}%`;
        if (pct >= 100) {
          doneBtn.disabled = false;
          doneBtn.style.opacity = '1';
          doneBtn.textContent = '💖 完美伪造大吉！递给樱看！';
        }
      });

      const endDraw = (e) => {
        if (e.pointerId === activePid) {
          drawing = false;
          activePid = null;
        }
      };
      ctx.on(canvas, 'pointerup', endDraw);
      ctx.on(canvas, 'pointercancel', endDraw);

      ctx.on(doneBtn, 'click', () => {
        if (settled || doneBtn.disabled) return;
        settled = true;
        const accuracy = Math.min(99.2, Math.max(74.5, 76 + Math.min(22, (targetHits / Math.max(1, inkCount)) * 24) - caughtCount * 4));
        ctx.setFlag('heartScore', Number(accuracy.toFixed(1)));
        ctx.setFlag('stealthCatches', caughtCount);
        ctx.setFlag('perfectStealth', caughtCount === 0);
        ctx.pass({
          msg: caughtCount === 0
            ? `零抓包神笔手改大吉（纯度 ${accuracy.toFixed(1)}%）！樱开心地把签收进钱包啦♥`
            : `虽然险些露馅，但樱还是信了这支手绘“大吉”签♪`,
          mood: 'love'
        });
      });

      let rafId = 0;
      const tick = (now) => {
        if (settled) return;
        if (now >= nextSwitch) {
          if (mode === 'safe') {
            mode = 'warn';
            nextSwitch = now + 820;
            bar.classList.remove('watching');
            stateTxt.textContent = '⚠️ 她买完章鱼烧准备转身了！快停笔！';
            ctx.audio.click();
          } else if (mode === 'warn') {
            mode = 'watch';
            nextSwitch = now + 1500;
            bar.classList.add('watching');
            stateTxt.textContent = '👀 樱回头看签了！别动装作什么都没发生！';
            ctx.say('诶？抽到什么签啦？让我看看嘛~', 'happy');
          } else {
            mode = 'safe';
            nextSwitch = now + 2600 + Math.random() * 800;
            bar.classList.remove('watching');
            stateTxt.textContent = '🍢 她又被苹果糖吸引转过去了（快画！）';
          }
        }
        if (mode === 'watch' && drawing) {
          checkCaught();
        }
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
      ctx.addCleanup(() => cancelAnimationFrame(rafId));
    }
  },

  /* ========================================================================
     EP.14 夏日祭温柔捞金鱼
     ======================================================================== */
  {
    id: 14,
    chapter: 4,
    chip: 'EP.14',
    tag: '细腻微操',
    title: '夏日祭温柔捞锦鲤',
    prompt: '轻缓拖动纸网稳稳套住发光【缘结锦鲤】0.9 秒！甩太猛或碰猫爪会撕破纸网！',
    initialMood: 'love',
    initialLine: '哇！那条闪闪发光的樱粉锦鲤好漂亮！帮我把它温柔捞起来嘛~',
    mount(ctx) {
      const stage = ctx.stageEl;
      stage.innerHTML = `
        <div style="width:100%;height:100%;display:flex;flex-direction:column;gap:6px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="anime-pill" id="lv14Paper">🕸️ 纸网耐久：100%</span>
            <span class="anime-pill" id="lv14Catch">捞起进度：0%</span>
          </div>
          <div style="flex:1;position:relative;border-radius:14px;overflow:hidden;border:2.5px solid #38BDF8;touch-action:none;" id="lv14Wrap">
            <canvas class="stage-canvas" id="lv14Canvas"></canvas>
          </div>
        </div>
      `;

      const paperEl = stage.querySelector('#lv14Paper');
      const catchEl = stage.querySelector('#lv14Catch');
      const wrap = stage.querySelector('#lv14Wrap');
      const canvas = stage.querySelector('#lv14Canvas');
      const c2d = canvas.getContext('2d');

      let cw = 320;
      let ch = 250;
      const dpr = Math.min(2, window.devicePixelRatio || 1);

      const resize = () => {
        cw = Math.max(240, wrap.clientWidth);
        ch = Math.max(200, wrap.clientHeight);
        canvas.width = Math.floor(cw * dpr);
        canvas.height = Math.floor(ch * dpr);
        c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      ctx.raf(resize);

      const scoop = { x: 160, y: 185, r: 28, active: false };
      let paperHp = 100;
      let catchMs = 0;
      let t = 0;
      let lastTs = performance.now();
      let settled = false;

      const updatePointer = (e) => {
        const r = canvas.getBoundingClientRect();
        const nx = Math.max(26, Math.min(cw - 26, e.clientX - r.left));
        const ny = Math.max(26, Math.min(ch - 26, e.clientY - r.top));
        const dist = Math.hypot(nx - scoop.x, ny - scoop.y);
        if (scoop.active && dist > 18) {
          paperHp = Math.max(0, paperHp - (dist - 18) * 1.15);
        }
        scoop.x = nx;
        scoop.y = ny;
      };

      ctx.on(canvas, 'pointerdown', (e) => {
        e.preventDefault();
        ctx.startTimer();
        scoop.active = true;
        if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
        updatePointer(e);
      });
      ctx.on(canvas, 'pointermove', (e) => {
        if (!scoop.active || settled) return;
        updatePointer(e);
      });
      const release = () => { scoop.active = false; };
      ctx.on(canvas, 'pointerup', release);
      ctx.on(canvas, 'pointercancel', release);

      let rafId = 0;
      const tick = (now) => {
        if (settled) return;
        const dt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;
        t += dt;

        // Smooth figure-8 path for golden sakura Koi
        const fx = cw * 0.5 + Math.sin(t * 1.35) * (cw * 0.31);
        const fy = ch * 0.48 + Math.sin(t * 2.7) * (ch * 0.24);
        const fAngle = Math.atan2(Math.cos(t * 2.7) * ch * 0.24 * 2.7, Math.cos(t * 1.35) * cw * 0.31 * 1.35);

        // Cat paw splash periodic hazard
        const pawPhase = (t % 3.2);
        const pawActive = pawPhase > 2.2;
        const pawX = cw * (0.28 + 0.44 * ((Math.floor(t / 3.2) % 2)));
        const pawY = ch * 0.36;

        // Render water pond
        const grad = c2d.createLinearGradient(0, 0, 0, ch);
        grad.addColorStop(0, '#0EA5E9');
        grad.addColorStop(1, '#0369A1');
        c2d.fillStyle = grad;
        c2d.fillRect(0, 0, cw, ch);

        // Ripples
        c2d.strokeStyle = 'rgba(255,255,255,0.16)';
        c2d.lineWidth = 1.5;
        c2d.beginPath();
        c2d.arc(fx, fy, 20 + ((t * 24) % 24), 0, Math.PI * 2);
        c2d.stroke();

        // Draw Koi
        c2d.save();
        c2d.translate(fx, fy);
        c2d.rotate(fAngle);
        c2d.fillStyle = '#FF8BB3';
        c2d.beginPath();
        c2d.ellipse(0, 0, 19, 9.5, 0, 0, Math.PI * 2);
        c2d.fill();
        c2d.fillStyle = '#FEF08A';
        c2d.beginPath();
        c2d.ellipse(5, 0, 8, 5, 0, 0, Math.PI * 2);
        c2d.fill();
        // Tail
        c2d.fillStyle = '#FFE4EE';
        c2d.beginPath();
        c2d.moveTo(-16, 0);
        c2d.lineTo(-28, -9 + Math.sin(t * 14) * 3);
        c2d.lineTo(-28, 9 + Math.sin(t * 14) * 3);
        c2d.closePath();
        c2d.fill();
        c2d.restore();

        // Draw cat paw warning/splash
        if (pawPhase > 1.7) {
          c2d.save();
          c2d.strokeStyle = pawActive ? '#FDE047' : 'rgba(254, 240, 138, 0.55)';
          c2d.lineWidth = pawActive ? 4 : 2;
          c2d.setLineDash(pawActive ? [] : [4, 4]);
          c2d.beginPath();
          c2d.arc(pawX, pawY, 32, 0, Math.PI * 2);
          c2d.stroke();
          c2d.font = '24px sans-serif';
          c2d.textAlign = 'center';
          c2d.textBaseline = 'middle';
          c2d.fillText(pawActive ? '🐾💦' : '🐾', pawX, pawY);
          c2d.restore();

          if (pawActive && scoop.active && Math.hypot(scoop.x - pawX, scoop.y - pawY) < 48) {
            paperHp = Math.max(0, paperHp - 65 * dt);
          }
        }

        // Draw paper scoop (Poi)
        c2d.save();
        c2d.fillStyle = `rgba(255, 255, 255, ${0.25 + (paperHp / 100) * 0.45})`;
        c2d.strokeStyle = '#FF5C8D';
        c2d.lineWidth = 4;
        c2d.beginPath();
        c2d.arc(scoop.x, scoop.y, scoop.r, 0, Math.PI * 2);
        c2d.fill();
        c2d.stroke();
        // Handle
        c2d.beginPath();
        c2d.moveTo(scoop.x, scoop.y + scoop.r);
        c2d.lineTo(scoop.x, scoop.y + scoop.r + 22);
        c2d.stroke();

        // Progress ring around scoop
        if (catchMs > 0) {
          c2d.strokeStyle = '#FDE047';
          c2d.lineWidth = 4;
          c2d.beginPath();
          c2d.arc(scoop.x, scoop.y, scoop.r + 5, -Math.PI / 2, -Math.PI / 2 + (catchMs / 900) * Math.PI * 2);
          c2d.stroke();
        }
        c2d.restore();

        // Catch logic
        const distToFish = Math.hypot(scoop.x - fx, scoop.y - fy);
        if (scoop.active && distToFish <= 34) {
          catchMs += dt * 1000;
          if (catchMs >= 900) {
            settled = true;
            ctx.pass({ msg: '温柔一网捞起缘结锦鲤！樱眼里全是崇拜的小星星♥', mood: 'love' });
            return;
          }
        } else {
          catchMs = Math.max(0, catchMs - dt * 360);
        }

        if (paperHp <= 0) {
          paperHp = 100;
          catchMs = 0;
          scoop.active = false;
          ctx.fail('嘶啦！纸网破掉啦！手指放慢匀速跟着鱼游，顺便躲开猫爪！', { mood: 'panic', pain: 8 });
        }

        paperEl.textContent = `🕸️ 纸网耐久：${Math.round(paperHp)}%`;
        catchEl.textContent = `捞起进度：${Math.min(100, Math.round((catchMs / 900) * 100))}%`;
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
      ctx.addCleanup(() => cancelAnimationFrame(rafId));
    }
  },

  /* ========================================================================
     EP.15 烟花大会：静音护航告白（Canvas 节奏动作高潮）
     ======================================================================== */
  {
    id: 15,
    chapter: 4,
    chip: 'EP.15',
    tag: '终极名场面',
    title: '烟花大会：静音护航',
    prompt: '樱正在烟花下真情告白！在升空的巨型烟花炸响前点击它们套上【静音罩】！',
    initialMood: 'blush',
    initialLine: '其实我一直……（喂！怎么偏偏这时候放这么大声的烟花呀！）',
    mount(ctx) {
      const stage = ctx.stageEl;
      stage.innerHTML = `
        <div style="width:100%;height:100%;display:flex;flex-direction:column;gap:6px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="anime-pill" id="lv15Prog">💖 告白进度：0%</span>
            <span class="anime-pill" id="lv15Muted">🔇 已静音：0 发</span>
          </div>
          <div style="flex:1;position:relative;border-radius:14px;overflow:hidden;border:2px solid #818CF8;touch-action:none;" id="lv15Wrap">
            <canvas class="stage-canvas" id="lv15Canvas"></canvas>
            <div id="lv15Sub" style="position:absolute;left:8px;right:8px;bottom:8px;padding:7px 10px;border-radius:10px;background:rgba(15,23,42,0.82);border:1.5px solid #FF8BB3;color:#FFF;font-size:12.5px;font-weight:900;text-align:center;pointer-events:none;">
              🌸 “其实从很小的时候起……”
            </div>
          </div>
        </div>
      `;

      const progEl = stage.querySelector('#lv15Prog');
      const mutedEl = stage.querySelector('#lv15Muted');
      const subEl = stage.querySelector('#lv15Sub');
      const wrap = stage.querySelector('#lv15Wrap');
      const canvas = stage.querySelector('#lv15Canvas');
      const c2d = canvas.getContext('2d');

      const lines = [
        '🌸 “其实从很小的时候起……”',
        '🌸 “每次看烟花我都偷偷许愿……”',
        '🌸 “希望明年、后年、每一年……”',
        '💖 “都能一直牵着你的手走下去！！”'
      ];

      let cw = 320;
      let ch = 240;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const resize = () => {
        cw = Math.max(240, wrap.clientWidth);
        ch = Math.max(200, wrap.clientHeight);
        canvas.width = Math.floor(cw * dpr);
        canvas.height = Math.floor(ch * dpr);
        c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      ctx.raf(resize);

      const shells = [];
      const bursts = [];
      const DURATION = 10.5;
      let elapsed = 0;
      let spawnTimer = 0.55;
      let mutedCount = 0;
      let missedCount = 0;
      let lastTs = performance.now();
      let settled = false;

      const spawnShell = () => {
        const colors = ['#FDE047', '#FB7185', '#38BDF8', '#C084FC'];
        shells.push({
          x: 42 + Math.random() * (cw - 84),
          y: ch - 12,
          vy: -(88 + Math.random() * 34),
          detonateY: 36 + Math.random() * 44,
          r: 22,
          color: colors[Math.floor(Math.random() * colors.length)]
        });
      };

      ctx.on(canvas, 'pointerdown', (e) => {
        if (settled) return;
        ctx.startTimer();
        const rect = canvas.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;

        for (let i = shells.length - 1; i >= 0; i--) {
          const s = shells[i];
          if (Math.hypot(px - s.x, py - s.y) <= 44) {
            shells.splice(i, 1);
            mutedCount += 1;
            mutedEl.textContent = `🔇 已静音：${mutedCount} 发`;
            ctx.audio.pop();
            bursts.push({ x: s.x, y: s.y, r: 8, maxR: 38, alpha: 1, muted: true, color: '#FF8BB3' });
            return;
          }
        }
      });

      let rafId = 0;
      const tick = (now) => {
        if (settled) return;
        const dt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;
        elapsed += dt;
        spawnTimer -= dt;

        if (spawnTimer <= 0 && elapsed < DURATION - 1.1) {
          spawnShell();
          spawnTimer = 1.05 + Math.random() * 0.35;
        }

        // Draw night sky
        const grad = c2d.createLinearGradient(0, 0, 0, ch);
        grad.addColorStop(0, '#0F172A');
        grad.addColorStop(1, '#312E81');
        c2d.fillStyle = grad;
        c2d.fillRect(0, 0, cw, ch);

        // Stars
        c2d.fillStyle = 'rgba(255,255,255,0.5)';
        for (let i = 0; i < 16; i++) {
          c2d.fillRect((i * 53) % cw, (i * 31) % (ch * 0.65), 2, 2);
        }

        // Update shells
        for (let i = shells.length - 1; i >= 0; i--) {
          const s = shells[i];
          s.y += s.vy * dt;

          // Trail
          c2d.strokeStyle = s.color;
          c2d.lineWidth = 3;
          c2d.beginPath();
          c2d.moveTo(s.x, s.y);
          c2d.lineTo(s.x, s.y + 24);
          c2d.stroke();

          // Glowing target bubble
          c2d.fillStyle = 'rgba(255,255,255,0.18)';
          c2d.strokeStyle = s.color;
          c2d.lineWidth = 2.5;
          c2d.beginPath();
          c2d.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          c2d.fill();
          c2d.stroke();

          c2d.font = '18px sans-serif';
          c2d.textAlign = 'center';
          c2d.textBaseline = 'middle';
          c2d.fillText('🧨', s.x, s.y);

          if (s.y <= s.detonateY) {
            shells.splice(i, 1);
            missedCount += 1;
            elapsed = Math.max(0, elapsed - 1.2);
            ctx.audio.boom();
            bursts.push({ x: s.x, y: s.y, r: 10, maxR: 72, alpha: 1, muted: false, color: s.color });
            subEl.textContent = '💥 砰——！！（烟花太吵把告白盖过去了！）';
            ctx.fail('砰！！漏掉一发烟花盖过了樱的告白！快点掉升空的烟花弹！', { mood: 'panic', pain: 8 });
          }
        }

        // Update bursts
        for (let i = bursts.length - 1; i >= 0; i--) {
          const b = bursts[i];
          b.r += 110 * dt;
          b.alpha -= 2.1 * dt;
          if (b.alpha <= 0) {
            bursts.splice(i, 1);
            continue;
          }
          c2d.save();
          c2d.globalAlpha = Math.max(0, b.alpha);
          c2d.strokeStyle = b.color;
          c2d.lineWidth = 3;
          c2d.beginPath();
          c2d.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          c2d.stroke();
          c2d.font = 'bold 13px sans-serif';
          c2d.fillStyle = '#FFF';
          c2d.textAlign = 'center';
          c2d.fillText(b.muted ? '🔇 静音♥' : '💥 BOOM!', b.x, b.y);
          c2d.restore();
        }

        const pct = Math.min(100, Math.round((elapsed / DURATION) * 100));
        progEl.textContent = `💖 告白进度：${pct}%`;
        const lineIdx = Math.min(lines.length - 1, Math.floor((pct / 100) * lines.length));
        if (!subEl.textContent.includes('💥') || (now % 1200 < 80)) {
          subEl.textContent = lines[lineIdx];
        }

        if (elapsed >= DURATION) {
          settled = true;
          ctx.setFlag('perfectFireworks', missedCount === 0);
          ctx.pass({
            msg: missedCount === 0
              ? '全弹完美静音！！整片夜空只听见樱的心跳和告白声♥'
              : '护航成功！男主终于清清楚楚听见了全句告白♪',
            mood: 'love'
          });
          return;
        }
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
      ctx.addCleanup(() => cancelAnimationFrame(rafId));
    }
  },

  /* ========================================================================
     EP.16 终极纯爱印章：击退编剧盖下 HE 结局
     ======================================================================== */
  {
    id: 16,
    chapter: 4,
    chip: 'FINAL',
    tag: '最终章',
    title: '击退编剧盖下 HE 章',
    prompt: '先狂拍 4 下把想盖“开放式结局”的编剧黑手赶走，再瞄准中间盖下纯爱金印！',
    initialMood: 'love',
    initialLine: '最后一页剧本了！拜托你亲手把我们的结局盖上【纯爱 HE】大金章吧♥',
    mount(ctx) {
      const stage = ctx.stageEl;
      stage.innerHTML = `
        <div class="lv16-arena">
          <div class="lv16-script-paper" id="lv16Paper">
            <div style="text-align:center;font-size:12px;font-weight:900;color:#78350F;border-bottom:1.5px dashed #D6B08C;padding-bottom:5px;">
              📜《樱丘学园纯爱物语 · 最终回契约书》
            </div>
            <div style="position:absolute;left:50%;top:42px;bottom:14px;width:4px;transform:translateX(-50%);background:rgba(255,77,136,0.22);border-radius:99px;"></div>
            <div class="lv16-target" id="lv16Target" style="top:76px;left:95px;">♥ HE 契约栏 ♥</div>
            <button class="lv16-writer-hand" id="lv16Writer" type="button">
              🖋️ 胃痛编剧之手<br><span id="lv16WriterHp">试图写开放式结局！(点 4 下赶走)</span>
            </button>
          </div>
          <button class="lv16-stamp-seal" id="lv16Stamp" type="button" style="opacity:0.4;">
            🌸<br>盖下<br>纯爱 HE
          </button>
        </div>
      `;

      const paper = stage.querySelector('#lv16Paper');
      const target = stage.querySelector('#lv16Target');
      const writer = stage.querySelector('#lv16Writer');
      const writerHpEl = stage.querySelector('#lv16WriterHp');
      const stampBtn = stage.querySelector('#lv16Stamp');

      let writerHp = 4;
      let phase = 'writer'; // writer -> stamp -> done
      let t = 0;
      let lastTs = performance.now();
      let settled = false;

      ctx.on(writer, 'pointerdown', () => {
        if (phase !== 'writer' || settled) return;
        ctx.startTimer();
        writerHp -= 1;
        ctx.audio.slap();
        writer.style.transform = `translateX(${(4 - writerHp) * 16}px) rotate(${(4 - writerHp) * 6}deg)`;
        if (writerHp > 0) {
          writerHpEl.textContent = `还敢赖着不走！再拍 ${writerHp} 下！`;
        } else {
          phase = 'stamp';
          writer.classList.add('hidden');
          stampBtn.style.opacity = '1';
          ctx.audio.pop();
          ctx.say('胃痛编剧被轰出片场啦！等【HE 契约栏】晃到正中央粉线上，狠狠按下金印！！', 'love');
        }
      });

      ctx.on(stampBtn, 'pointerdown', () => {
        if (settled) return;
        ctx.startTimer();
        if (phase === 'writer') {
          ctx.audio.fail();
          ctx.say('先把右上角那只乱改剧本的【胃痛编剧之手】拍走呀！', 'panic');
          return;
        }
        const pRect = paper.getBoundingClientRect();
        const tRect = target.getBoundingClientRect();
        const offset = Math.abs((tRect.left + tRect.width / 2) - (pRect.left + pRect.width / 2));

        if (offset <= 48) {
          settled = true;
          ctx.audio.stamp();
          target.style.background = '#FF4D88';
          target.style.color = '#FFF';
          target.textContent = '💮 纯爱 HE 终章已锁定！';
          ctx.pass({ msg: '完美盖章！16 个名场面全部纯爱 HE，星野樱永远属于你啦♥♥', mood: 'love' });
        } else {
          ctx.fail('盖歪了一点点！等【HE 契约栏】晃到中间粉色准星再按下去！', { mood: 'blush', pain: 6 });
        }
      });

      let rafId = 0;
      const tick = (now) => {
        if (settled) return;
        const dt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;
        t += dt;
        const pw = paper.clientWidth || 320;
        const centerLeft = (pw - 112) / 2;
        const amp = Math.max(46, (pw - 134) / 2);
        const x = phase === 'stamp'
          ? centerLeft + Math.sin(t * 2.55) * amp
          : centerLeft;
        target.style.left = `${x}px`;
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
      ctx.addCleanup(() => cancelAnimationFrame(rafId));
    }
  }
];
