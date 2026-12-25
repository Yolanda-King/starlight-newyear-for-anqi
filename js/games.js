/**
 * 盒内互动体验引擎：
 * 1. 火漆手写信 (letter)
 * 2. 3D 翻转拍立得 (polaroid)
 * 3. Canvas 鎏金刮刮乐 (scratch)
 * 4. 友谊默契鉴定局 (quiz) —— 无对错之分，支持随时重新答题
 * 5. 收集新年星光小游戏 (catcher)
 * 6. 写实法式 DIY 跨年蛋糕工坊 (cake) —— 多层蛋糕胚、点击淋面流淌动画、真实水果顶部/侧边贴合、物理星火仙女棒
 * 7. 蛋糕视角抬升 → 日本「四尺玉」级盛大跨年烟花秀
 */
(function (global) {
  /* =========================================================
     0. 金粉 / 星尘粒子撒花效果
     ========================================================= */
  const confettiCanvas = document.getElementById('confetti-canvas');
  const confettiCtx = confettiCanvas ? confettiCanvas.getContext('2d') : null;
  let confettiParticles = [];
  let confettiRaf = null;

  function resizeConfetti() {
    if (!confettiCanvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    confettiCanvas.width = window.innerWidth * dpr;
    confettiCanvas.height = window.innerHeight * dpr;
    if (confettiCtx) confettiCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  window.addEventListener('resize', resizeConfetti);
  resizeConfetti();

  function drawFourPointStar(ctx, cx, cy, r) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.quadraticCurveTo(cx, cy, cx + r, cy);
    ctx.quadraticCurveTo(cx, cy, cx, cy + r);
    ctx.quadraticCurveTo(cx, cy, cx - r, cy);
    ctx.quadraticCurveTo(cx, cy, cx, cy - r);
    ctx.fill();
  }

  function tickConfetti() {
    if (!confettiCtx) return;
    confettiCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    confettiParticles = confettiParticles.filter((p) => p.alpha > 0.02);
    for (const p of confettiParticles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.vx *= 0.99;
      p.rot += p.vRot;
      p.alpha -= p.decay;

      confettiCtx.save();
      confettiCtx.globalAlpha = Math.max(0, p.alpha);
      confettiCtx.translate(p.x, p.y);
      confettiCtx.rotate(p.rot);
      confettiCtx.fillStyle = p.color;

      if (p.shape === 'star') {
        drawFourPointStar(confettiCtx, 0, 0, p.size);
      } else {
        confettiCtx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.62);
      }
      confettiCtx.restore();
    }

    if (confettiParticles.length > 0) {
      confettiRaf = requestAnimationFrame(tickConfetti);
    } else {
      confettiRaf = null;
      confettiCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
  }

  function burstGoldConfetti(x = window.innerWidth / 2, y = window.innerHeight * 0.42, count = 46) {
    if (!confettiCtx) return;
    const palette = ['#fff6d6', '#f2d68d', '#d4af37', '#f7e5b5', '#b9d1ff'];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 2.6 + Math.random() * 5.8;
      confettiParticles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.4,
        gravity: 0.11 + Math.random() * 0.05,
        size: 4 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.16,
        color: palette[Math.floor(Math.random() * palette.length)],
        shape: Math.random() > 0.45 ? 'star' : 'rect',
        alpha: 1,
        decay: 0.011 + Math.random() * 0.01
      });
    }
    if (!confettiRaf) confettiRaf = requestAnimationFrame(tickConfetti);
  }

  /* =========================================================
     1. 暖心火漆手写信 (letter)
     ========================================================= */
  function renderLetter(container, box) {
    const c = box.content;
    const wrap = document.createElement('div');
    wrap.className = 'letter-stage';

    const envelope = document.createElement('div');
    envelope.className = 'envelope-card';
    envelope.innerHTML = `
      <div class="wax-seal">${escapeHtml(c.sealText || 'OPEN')}</div>
      <p class="envelope-prompt">点击火漆印章，展开这封暖心手写信</p>
      <p class="envelope-sub">封存着一句专属于你的新年话语</p>
    `;

    envelope.addEventListener('click', () => {
      global.SoundFX && global.SoundFX.playSparkle();
      burstGoldConfetti(window.innerWidth / 2, window.innerHeight * 0.46, 36);

      const paragraphsHtml = (c.paragraphs || [])
        .map(
          (p, idx) =>
            `<p class="letter-paragraph" style="animation-delay:${(idx + 1) * 0.16}s">${escapeHtml(p)}</p>`
        )
        .join('');

      wrap.innerHTML = `
        <article class="letter-paper">
          <div class="letter-salutation">${escapeHtml(c.salutation || '')}</div>
          ${paragraphsHtml}
          <div class="letter-signature">—— ${escapeHtml(c.signature || '')}</div>
          ${c.ps ? `<div class="letter-ps">${escapeHtml(c.ps)}</div>` : ''}
        </article>
      `;
    });

    wrap.appendChild(envelope);
    container.appendChild(wrap);
    return () => {};
  }

  /* =========================================================
     2. 3D 翻转拍立得回忆卡 (polaroid)
     ========================================================= */
  function renderPolaroid(container, box) {
    const c = box.content;
    const wrap = document.createElement('div');
    wrap.className = 'polaroid-wrap';

    wrap.innerHTML = `
      <div class="polaroid-scene" title="点击翻转拍立得">
        <div class="polaroid-card" id="polaroid-card">
          <div class="polaroid-face polaroid-front">
            <div class="polaroid-photo-frame">
              <img src="${escapeAttr(c.image)}" alt="${escapeAttr(c.caption || box.title)}" />
            </div>
            <p class="polaroid-caption">${escapeHtml(c.caption || '')}</p>
            <div class="polaroid-meta">
              <span>${escapeHtml(c.shotDate || '')}</span>
              <span>${escapeHtml(c.location || '')}</span>
            </div>
          </div>
          <div class="polaroid-face polaroid-back">
            <span class="polaroid-stamp">${escapeHtml(c.moodStamp || 'MEMORY')}</span>
            <div>
              <h3>${escapeHtml(c.backTitle || '照片背面的话')}</h3>
              <p>${escapeHtml(c.backMessage || '')}</p>
            </div>
            <div class="polaroid-meta">
              <span>✦ STARLIGHT ARCHIVE</span>
              <span>点击翻回正面</span>
            </div>
          </div>
        </div>
      </div>
      <button type="button" class="flip-hint-btn" id="polaroid-flip-btn">↻ 翻转拍立得，查看背面悄悄话</button>
    `;

    container.appendChild(wrap);

    const card = wrap.querySelector('#polaroid-card');
    const scene = wrap.querySelector('.polaroid-scene');
    const flipBtn = wrap.querySelector('#polaroid-flip-btn');
    let flipped = false;
    let firstFlip = true;

    function toggleFlip() {
      flipped = !flipped;
      card.classList.toggle('is-flipped', flipped);
      flipBtn.textContent = flipped ? '↻ 翻回照片正面' : '↻ 翻转拍立得，查看背面悄悄话';
      global.SoundFX && global.SoundFX.playSparkle();
      if (firstFlip) {
        firstFlip = false;
        burstGoldConfetti(window.innerWidth / 2, window.innerHeight * 0.45, 24);
      }
    }

    scene.addEventListener('click', toggleFlip);
    flipBtn.addEventListener('click', toggleFlip);

    return () => {};
  }

  /* =========================================================
     3. Canvas 鎏金刮刮乐兑换券 (scratch)
     ========================================================= */
  function renderScratch(container, box, helpers) {
    const c = box.content;
    const storageKey = `starlight_scratch_day_${box.day}`;
    let alreadyRevealed = localStorage.getItem(storageKey) === '1';

    const wrap = document.createElement('div');
    wrap.className = 'scratch-wrap';
    wrap.innerHTML = `
      <p class="scratch-instruction">${escapeHtml(c.instruction || '轻轻刮开金色星粉图层')}</p>
      <div class="scratch-stage" id="scratch-stage">
        <div class="scratch-prize-layer">
          <span class="ticket-label">${escapeHtml(c.ticketLabel || 'VIP VOUCHER')}</span>
          <h3 class="ticket-title">${escapeHtml(c.prizeTitle || '')}</h3>
          <p class="ticket-desc">${escapeHtml(c.prizeDesc || '')}</p>
          <span class="ticket-serial">${escapeHtml(c.serialNo || '')}</span>
        </div>
        <canvas class="scratch-canvas ${alreadyRevealed ? 'is-revealed' : ''}" id="scratch-canvas"></canvas>
      </div>
      <div class="scratch-footer">
        <span id="scratch-progress-text">${alreadyRevealed ? '✦ 兑换券已解锁！记得截图保存哦' : escapeHtml(c.hint || '刮开涂层即可解锁')}</span>
        <button type="button" class="flip-hint-btn" id="scratch-replay-btn">再刮一次</button>
      </div>
    `;

    container.appendChild(wrap);

    const stage = wrap.querySelector('#scratch-stage');
    const canvas = wrap.querySelector('#scratch-canvas');
    const progressText = wrap.querySelector('#scratch-progress-text');
    const replayBtn = wrap.querySelector('#scratch-replay-btn');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    let isDrawing = false;
    let revealed = alreadyRevealed;
    let strokeCounter = 0;

    function initCoating() {
      const rect = stage.getBoundingClientRect();
      const width = Math.max(Math.round(rect.width), 300);
      const height = Math.max(Math.round(rect.height), 220);
      canvas.width = width;
      canvas.height = height;

      ctx.globalCompositeOperation = 'source-over';
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#c39732');
      grad.addColorStop(0.35, '#f2d992');
      grad.addColorStop(0.68, '#d4af37');
      grad.addColorStop(1, '#9c731d');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      for (let i = 0; i < 420; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,250,230,0.34)' : 'rgba(92,64,12,0.18)';
        ctx.fillRect(Math.random() * width, Math.random() * height, 2, 2);
      }

      ctx.strokeStyle = 'rgba(255, 248, 224, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(12, 12, width - 24, height - 24);

      ctx.fillStyle = '#332408';
      ctx.font = '600 18px "Noto Serif SC", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✦ 刮开香槟金粉 · 揭晓专属兑换券 ✦', width / 2, height / 2);
    }

    function getPoint(e) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * canvas.width,
        y: ((e.clientY - rect.top) / rect.height) * canvas.height
      };
    }

    function scratchAt(x, y) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(x, y, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    function checkRevealRatio() {
      if (revealed) return;
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let transparent = 0;
      const step = 16;
      let total = 0;
      for (let i = 3; i < pixels.length; i += 4 * step) {
        total++;
        if (pixels[i] < 100) transparent++;
      }
      const ratio = transparent / Math.max(total, 1);
      const pct = Math.min(100, Math.round(ratio * 100));
      progressText.textContent = `已刮开 ${pct}%`;

      if (ratio >= 0.44) {
        revealed = true;
        canvas.classList.add('is-revealed');
        localStorage.setItem(storageKey, '1');
        progressText.textContent = '✦ 恭喜解锁专属兑换券！快截图找我兑现吧';
        global.SoundFX && global.SoundFX.playSparkle();
        burstGoldConfetti(window.innerWidth / 2, window.innerHeight * 0.45, 55);
        helpers && helpers.toast && helpers.toast('刮开成功！专属兑换券已生效 🎟️');
      }
    }

    const onPointerDown = (e) => {
      if (revealed) return;
      isDrawing = true;
      canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
      const pt = getPoint(e);
      scratchAt(pt.x, pt.y);
    };

    const onPointerMove = (e) => {
      if (!isDrawing || revealed) return;
      const pt = getPoint(e);
      scratchAt(pt.x, pt.y);
      strokeCounter++;
      if (strokeCounter % 6 === 0) checkRevealRatio();
    };

    const onPointerUp = () => {
      if (!isDrawing) return;
      isDrawing = false;
      checkRevealRatio();
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);

    replayBtn.addEventListener('click', () => {
      revealed = false;
      strokeCounter = 0;
      localStorage.removeItem(storageKey);
      canvas.classList.remove('is-revealed');
      progressText.textContent = c.hint || '按住刮开金色涂层';
      initCoating();
    });

    requestAnimationFrame(() => initCoating());

    return () => {
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
    };
  }

  /* =========================================================
     4. 友谊默契鉴定局 (quiz) —— 无对错之分，可随时重新答题
     ========================================================= */
  function renderQuiz(container, box) {
    const c = box.content;
    const questions = c.questions || [];
    let current = 0;
    let selections = new Array(questions.length).fill(null);

    const wrap = document.createElement('div');
    wrap.className = 'quiz-wrap';
    container.appendChild(wrap);

    function restartQuiz() {
      current = 0;
      selections = new Array(questions.length).fill(null);
      renderStep();
    }

    function renderStep() {
      if (current >= questions.length) {
        global.SoundFX && global.SoundFX.playSparkle();
        burstGoldConfetti(window.innerWidth / 2, window.innerHeight * 0.45, 48);

        const keywords = questions
          .map((q, i) => {
            const idx = selections[i] ?? 0;
            return (q.keywords && q.keywords[idx]) || q.options[idx];
          })
          .filter(Boolean);

        const tagsHtml = keywords
          .map((kw) => `<span class="quiz-keyword-pill">✦ ${escapeHtml(kw)}</span>`)
          .join('');

        wrap.innerHTML = `
          <div class="quiz-result-card">
            <span class="modal-day-badge">ONLY US · 2027</span>
            <h3 class="quiz-badge-title">${escapeHtml(c.resultTitle || '我们的 2027 专属默契档案')}</h3>
            <div class="quiz-keyword-tags">${tagsHtml}</div>
            <p class="scratch-instruction">${escapeHtml(c.closingNote || '')}</p>
            <div class="quiz-easter-egg-box" id="quiz-easter-egg-box">
              <button type="button" class="quiz-easter-egg-btn" id="quiz-easter-egg-btn">
                <span>✨</span>
                <span>${escapeHtml(c.easterEggPrompt || '拆开最后的隐藏彩蛋')}</span>
                <span>✨</span>
              </button>
            </div>
            <button type="button" class="gold-action-btn" id="quiz-restart-btn">↺ 重新答题，换一种心情试试</button>
          </div>
        `;
        const eggBox = wrap.querySelector('#quiz-easter-egg-box');
        const eggBtn = wrap.querySelector('#quiz-easter-egg-btn');
        if (eggBtn && eggBox) {
          eggBtn.addEventListener('click', () => {
            global.SoundFX && global.SoundFX.playSparkle();
            burstGoldConfetti(window.innerWidth / 2, window.innerHeight * 0.46, 56);
            eggBox.innerHTML = `
              <div class="quiz-easter-egg-card">
                <div class="quiz-easter-egg-title">${escapeHtml(c.easterEggTitle || '✦ 隐藏彩蛋')}</div>
                <p class="quiz-easter-egg-text">${escapeHtml(
                  c.easterEggMessage || '其实很多很多事情，我都愿意和你一起尝试 ✨'
                )}</p>
              </div>
            `;
          });
        }
        wrap.querySelector('#quiz-restart-btn').addEventListener('click', restartQuiz);
        return;
      }

      const q = questions[current];
      const chosenIdx = selections[current];

      const optionsHtml = q.options
        .map((opt, idx) => {
          const activeClass = chosenIdx === idx ? 'is-correct' : '';
          return `<button type="button" class="quiz-option-btn ${activeClass}" data-index="${idx}">${String.fromCharCode(65 + idx)}. ${escapeHtml(opt)}</button>`;
        })
        .join('');

      const noteText =
        chosenIdx !== null
          ? (q.optionNotes && q.optionNotes[chosenIdx]) || '你的每个选择，都是我最喜欢的答案 ✨'
          : '';

      wrap.innerHTML = `
        <div class="quiz-progress">
          <span>QUESTION ${current + 1} / ${questions.length}</span>
          <span>✦ 默契鉴定</span>
        </div>
        <h3 class="quiz-question">${escapeHtml(q.question)}</h3>
        <div class="quiz-options">${optionsHtml}</div>
        <div class="quiz-feedback ${chosenIdx === null ? 'is-hidden' : ''}" id="quiz-feedback">${escapeHtml(noteText)}</div>
        <div class="quiz-actions-bar">
          <button type="button" class="flip-hint-btn" id="quiz-reset-inline-btn">↺ 重新答题</button>
          <button type="button" class="gold-action-btn" id="quiz-next-btn" ${chosenIdx === null ? 'disabled' : ''}>
            ${current === questions.length - 1 ? '生成专属默契档案 ✦' : '下一题 →'}
          </button>
        </div>
      `;

      const buttons = wrap.querySelectorAll('.quiz-option-btn');
      const feedback = wrap.querySelector('#quiz-feedback');
      const nextBtn = wrap.querySelector('#quiz-next-btn');
      const resetInlineBtn = wrap.querySelector('#quiz-reset-inline-btn');

      buttons.forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.index);
          selections[current] = idx;

          buttons.forEach((b) => b.classList.remove('is-correct'));
          btn.classList.add('is-correct');

          global.SoundFX && global.SoundFX.playSparkle();
          burstGoldConfetti(window.innerWidth / 2, window.innerHeight * 0.48, 18);

          const chosenNote =
            (q.optionNotes && q.optionNotes[idx]) || '你的每个选择，都是我最喜欢的答案 ✨';
          feedback.textContent = chosenNote;
          feedback.classList.remove('is-hidden');
          nextBtn.disabled = false;
        });
      });

      resetInlineBtn.addEventListener('click', restartQuiz);
      nextBtn.addEventListener('click', () => {
        current++;
        renderStep();
      });
    }

    renderStep();
    return () => {};
  }

  /* =========================================================
     5. 15 秒收集新年星光小游戏 (catcher)
     ========================================================= */
  function renderCatcher(container, box) {
    const c = box.content;
    const duration = Number(c.duration || 15);
    const targetScore = Number(c.targetScore || 120);
    const bestKey = `starlight_catcher_best_day_${box.day}`;
    let bestScore = Number(localStorage.getItem(bestKey) || 0);

    const wrap = document.createElement('div');
    wrap.className = 'catcher-wrap';
    wrap.innerHTML = `
      <div class="catcher-hud">
        <span>得分<strong id="catcher-score">0</strong></span>
        <span>目标<strong>${targetScore}</strong></span>
        <span>倒计时<strong id="catcher-time">${duration}s</strong></span>
        <span>最高<strong id="catcher-best">${bestScore}</strong></span>
      </div>
      <div class="catcher-canvas-box">
        <canvas id="catcher-canvas"></canvas>
        <div class="catcher-overlay" id="catcher-overlay">
          <h3>✦ 收集新年星光 ✦</h3>
          <p>${escapeHtml(c.instruction || '')}</p>
          <button type="button" class="gold-action-btn" id="catcher-start-btn">开始挑战</button>
        </div>
      </div>
    `;

    container.appendChild(wrap);

    const canvas = wrap.querySelector('#catcher-canvas');
    const ctx = canvas.getContext('2d');
    const scoreEl = wrap.querySelector('#catcher-score');
    const timeEl = wrap.querySelector('#catcher-time');
    const bestEl = wrap.querySelector('#catcher-best');
    const overlay = wrap.querySelector('#catcher-overlay');

    let rafId = null;
    let running = false;
    let score = 0;
    let timeLeft = duration;
    let lastTimestamp = 0;
    let spawnTimer = 0;
    let items = [];
    let popups = [];

    const width = 480;
    const height = 300;
    canvas.width = width;
    canvas.height = height;

    const catcher = { x: width / 2, y: height - 28, width: 84, height: 16 };

    function moveCatcherByClientX(clientX) {
      const rect = canvas.getBoundingClientRect();
      const rel = ((clientX - rect.left) / rect.width) * width;
      catcher.x = Math.max(catcher.width / 2 + 8, Math.min(width - catcher.width / 2 - 8, rel));
    }

    const onPointerMove = (e) => {
      if (!running) return;
      moveCatcherByClientX(e.clientX);
    };

    const onTouchMove = (e) => {
      if (!running || !e.touches.length) return;
      e.preventDefault();
      moveCatcherByClientX(e.touches[0].clientX);
    };

    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerdown', onPointerMove);
    canvas.addEventListener('touchmove', onTouchMove, { passive: false });

    function spawnItem() {
      const r = Math.random();
      let type = 'star';
      let value = 15;
      let speed = 135 + Math.random() * 85;
      let radius = 13;

      if (r > 0.78) {
        type = 'bonus';
        value = 30;
        speed = 175 + Math.random() * 75;
        radius = 15;
      } else if (r < 0.2) {
        type = 'cloud';
        value = -10;
        speed = 150 + Math.random() * 75;
        radius = 15;
      }

      items.push({
        x: 24 + Math.random() * (width - 48),
        y: -20,
        type,
        value,
        speed,
        radius,
        swayPhase: Math.random() * Math.PI * 2
      });
    }

    function drawBackground() {
      const g = ctx.createLinearGradient(0, 0, 0, height);
      g.addColorStop(0, '#07122b');
      g.addColorStop(1, '#122859');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = 'rgba(246, 227, 173, 0.35)';
      for (let i = 0; i < 18; i++) {
        ctx.fillRect((i * 73) % width, (i * 41) % (height - 50), 1.5, 1.5);
      }
    }

    function drawCatcherTray() {
      const left = catcher.x - catcher.width / 2;
      const top = catcher.y - catcher.height / 2;
      const grad = ctx.createLinearGradient(left, top, left + catcher.width, top);
      grad.addColorStop(0, '#a67f22');
      grad.addColorStop(0.5, '#fae4a8');
      grad.addColorStop(1, '#a67f22');

      ctx.save();
      ctx.shadowColor = 'rgba(236, 209, 142, 0.65)';
      ctx.shadowBlur = 14;
      ctx.fillStyle = grad;
      if (typeof ctx.roundRect === 'function') {
        ctx.beginPath();
        ctx.roundRect(left, top, catcher.width, catcher.height, 9);
        ctx.fill();
      } else {
        ctx.fillRect(left, top, catcher.width, catcher.height);
      }

      ctx.fillStyle = '#132347';
      ctx.font = 'bold 12px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✦', catcher.x, catcher.y + 0.5);
      ctx.restore();
    }

    function drawItem(it) {
      ctx.save();
      ctx.translate(it.x, it.y);
      if (it.type === 'star') {
        ctx.shadowColor = 'rgba(248, 226, 162, 0.85)';
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#f8e3a6';
        drawFourPointStar(ctx, 0, 0, it.radius);
      } else if (it.type === 'bonus') {
        ctx.shadowColor = 'rgba(230, 96, 96, 0.75)';
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#b92d3a';
        ctx.beginPath();
        ctx.arc(0, 2, it.radius - 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#f5d88f';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#fbe5a7';
        ctx.font = 'bold 12px "Noto Serif SC", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('福', 0, 2);
      } else {
        ctx.fillStyle = '#536486';
        ctx.beginPath();
        ctx.arc(-6, 2, 9, 0, Math.PI * 2);
        ctx.arc(4, 0, 10, 0, Math.PI * 2);
        ctx.arc(11, 4, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function endGame() {
      running = false;
      if (score > bestScore) {
        bestScore = score;
        localStorage.setItem(bestKey, String(bestScore));
        bestEl.textContent = String(bestScore);
      }

      const won = score >= targetScore;
      if (won) {
        global.SoundFX && global.SoundFX.playSparkle();
        burstGoldConfetti(window.innerWidth / 2, window.innerHeight * 0.45, 58);
      }

      overlay.classList.remove('is-hidden');
      overlay.innerHTML = `
        <h3>${won ? escapeHtml(c.winTitle) : `本次收集了 ${score} 分星光`}</h3>
        <p>${escapeHtml(won ? c.winMessage : c.tryAgainMessage)}</p>
        <button type="button" class="gold-action-btn" id="catcher-retry-btn">再来一局 ✦</button>
      `;
      overlay.querySelector('#catcher-retry-btn').addEventListener('click', startGame);
    }

    function loop(timestamp) {
      if (!running) return;
      if (!lastTimestamp) lastTimestamp = timestamp;
      const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.05);
      lastTimestamp = timestamp;

      timeLeft = Math.max(0, timeLeft - dt);
      timeEl.textContent = `${Math.ceil(timeLeft)}s`;

      spawnTimer += dt;
      if (spawnTimer >= 0.42) {
        spawnTimer = 0;
        spawnItem();
      }

      drawBackground();

      const nextItems = [];
      for (const it of items) {
        it.y += it.speed * dt;
        it.x += Math.sin(it.y * 0.03 + it.swayPhase) * 18 * dt;

        const hitY = it.y + it.radius >= catcher.y - catcher.height / 2 && it.y - it.radius <= catcher.y + catcher.height / 2;
        const hitX = Math.abs(it.x - catcher.x) <= catcher.width / 2 + it.radius * 0.7;

        if (hitY && hitX) {
          score = Math.max(0, score + it.value);
          scoreEl.textContent = String(score);
          global.SoundFX && global.SoundFX.playCatch(it.type);
          popups.push({
            x: it.x,
            y: catcher.y - 16,
            text: it.value > 0 ? `+${it.value}` : `${it.value}`,
            color: it.value > 0 ? '#fae4a4' : '#ff9f9f',
            alpha: 1
          });
          continue;
        }

        if (it.y < height + 30) {
          drawItem(it);
          nextItems.push(it);
        }
      }
      items = nextItems;
      drawCatcherTray();

      popups = popups.filter((p) => p.alpha > 0.02);
      for (const p of popups) {
        p.y -= 42 * dt;
        p.alpha -= 1.5 * dt;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.font = 'bold 16px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
      }

      if (timeLeft <= 0) {
        endGame();
        return;
      }

      rafId = requestAnimationFrame(loop);
    }

    function startGame() {
      score = 0;
      timeLeft = duration;
      items = [];
      popups = [];
      spawnTimer = 0;
      lastTimestamp = 0;
      scoreEl.textContent = '0';
      timeEl.textContent = `${duration}s`;
      overlay.classList.add('is-hidden');
      running = true;
      rafId = requestAnimationFrame(loop);
    }

    drawBackground();
    drawCatcherTray();
    wrap.querySelector('#catcher-start-btn').addEventListener('click', startGame);

    return () => {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerMove);
      canvas.removeEventListener('touchmove', onTouchMove);
    };
  }

  /* =========================================================
     6. 写实法式高定蛋糕渲染器（无描边体积光影 + 淋面流淌 + 真实水果 + 物理仙女棒）
     ========================================================= */
  const CAKE_BASES = [
    {
      id: 'vanilla',
      name: '香草戚风',
      light: '#f8e4be',
      mid: '#e6c185',
      dark: '#b98b4c',
      rim: '#cfa467',
      topCenter: '#fae8c5',
      topEdge: '#d9ad6d',
      crumb: 'rgba(138, 92, 40, 0.16)'
    },
    {
      id: 'blueberry',
      name: '蓝莓丝绒',
      light: '#9eaad4',
      mid: '#6e7db0',
      dark: '#414f7d',
      rim: '#596799',
      topCenter: '#aeb9df',
      topEdge: '#5b6a9c',
      crumb: 'rgba(34, 42, 74, 0.22)'
    },
    {
      id: 'choco',
      name: '黑巧海绵',
      light: '#8c604b',
      mid: '#633e2d',
      dark: '#3b2116',
      rim: '#523123',
      topCenter: '#7d523e',
      topEdge: '#47281b',
      crumb: 'rgba(28, 14, 8, 0.28)'
    }
  ];

  const CAKE_CREAMS = [
    {
      id: 'vanilla',
      name: '香草生乳',
      topLight: '#ffffff',
      topMid: '#faf3e4',
      topEdge: '#e3d5bc',
      dripLight: '#fffdf7',
      dripMain: '#f6eddc',
      dripShadow: '#cbbba0',
      dripRim: '#dfd1b9',
      bulbShade: 'rgba(138, 114, 80, 0.16)',
      glossRgb: '255, 255, 255',
      gloss: 'rgba(255, 255, 255, 0.72)',
      glossStrength: 0.42,
      viscosity: 0.96
    },
    {
      id: 'strawberry',
      name: '草莓奶油',
      topLight: '#fff5f8',
      topMid: '#f9ceda',
      topEdge: '#dc99ac',
      dripLight: '#fde4eb',
      dripMain: '#f5c2d0',
      dripShadow: '#c27f93',
      dripRim: '#d998aa',
      bulbShade: 'rgba(135, 52, 76, 0.18)',
      glossRgb: '255, 245, 248',
      gloss: 'rgba(255, 245, 248, 0.72)',
      glossStrength: 0.48,
      viscosity: 1.0
    },
    {
      id: 'seasalt',
      name: '海盐奶蓝',
      topLight: '#f7fbff',
      topMid: '#d0e2fa',
      topEdge: '#95b4dc',
      dripLight: '#e6f0fd',
      dripMain: '#c6dcf8',
      dripShadow: '#80a0c9',
      dripRim: '#9cb9df',
      bulbShade: 'rgba(54, 84, 126, 0.18)',
      glossRgb: '255, 255, 255',
      gloss: 'rgba(255, 255, 255, 0.72)',
      glossStrength: 0.46,
      viscosity: 0.98
    },
    {
      id: 'ganache',
      name: '黑巧镜面',
      topLight: '#7a4b35',
      topMid: '#482619',
      topEdge: '#230f08',
      dripLight: '#693c28',
      dripMain: '#3e1e13',
      dripShadow: '#190a05',
      dripRim: '#32170e',
      bulbShade: 'rgba(10, 3, 1, 0.34)',
      glossRgb: '255, 236, 220',
      gloss: 'rgba(255, 236, 220, 0.75)',
      glossStrength: 0.76,
      viscosity: 1.08
    }
  ];

  // 纯写真实水果名字 + 无黑边柔光写实 SVG 缩略图标
  const CAKE_FRUITS = [
    {
      id: 'strawberry',
      name: '草莓',
      svg: `<svg viewBox="0 0 28 28" width="22" height="22"><defs><radialGradient id="sb" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#ff6b6b"/><stop offset="55%" stop-color="#cf2431"/><stop offset="100%" stop-color="#7d0e1a"/></radialGradient></defs><path d="M14 25 C8 21.5 5.5 14 7.5 9.2 C9.5 6.2 18.5 6.2 20.5 9.2 C22.5 14 20 21.5 14 25Z" fill="url(#sb)"/><path d="M8.5 8.8 L11.8 6.5 L14 4.4 L16.2 6.5 L19.5 8.8 L16 9.6 L14 8.2 L12 9.6Z" fill="#3f7d3a"/><ellipse cx="10.5" cy="12" rx="1.6" ry="3.4" fill="#fff" opacity="0.32" transform="rotate(-14 10.5 12)"/></svg>`
    },
    {
      id: 'blueberry',
      name: '蓝莓',
      svg: `<svg viewBox="0 0 28 28" width="22" height="22"><defs><radialGradient id="bb" cx="32%" cy="28%" r="70%"><stop offset="0%" stop-color="#88a2dc"/><stop offset="55%" stop-color="#3b4f85"/><stop offset="100%" stop-color="#1d284b"/></radialGradient></defs><circle cx="11.5" cy="16" r="6.8" fill="url(#bb)"/><circle cx="18.2" cy="14" r="5.5" fill="url(#bb)"/><circle cx="10" cy="13.5" r="1.5" fill="#fff" opacity="0.34"/></svg>`
    },
    {
      id: 'peach',
      name: '水蜜桃',
      svg: `<svg viewBox="0 0 28 28" width="22" height="22"><defs><linearGradient id="pc" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#fff0cf"/><stop offset="60%" stop-color="#f8b28e"/><stop offset="100%" stop-color="#df6f6c"/></linearGradient></defs><path d="M5 17.5 C7.5 8.5 18 6.5 23 12.2 C20.5 21 10 22.8 5 17.5Z" fill="url(#pc)"/></svg>`
    },
    {
      id: 'orange',
      name: '甜橙',
      svg: `<svg viewBox="0 0 28 28" width="22" height="22"><path d="M4 18.5 A10 10 0 0 1 24 18.5 Z" fill="#e68923"/><path d="M6.2 18.5 A7.8 7.8 0 0 1 21.8 18.5 Z" fill="#ffb84d"/><path d="M14 18.5 L9.8 12.5 M14 18.5 L14 10.7 M14 18.5 L18.2 12.5" stroke="#fff3d1" stroke-width="1.2" opacity="0.8"/></svg>`
    },
    {
      id: 'cherry',
      name: '车厘子',
      svg: `<svg viewBox="0 0 28 28" width="22" height="22"><defs><radialGradient id="ch" cx="30%" cy="28%" r="72%"><stop offset="0%" stop-color="#d64053"/><stop offset="55%" stop-color="#7c1021"/><stop offset="100%" stop-color="#3c050f"/></radialGradient></defs><path d="M11 16 Q13.5 7 18 4.8 Q17.2 10.5 18.8 17" stroke="#5c6e46" stroke-width="1.4" fill="none"/><circle cx="10.5" cy="19" r="5.3" fill="url(#ch)"/><circle cx="18.6" cy="19.6" r="4.8" fill="url(#ch)"/><ellipse cx="8.8" cy="17" rx="1.6" ry="1" fill="#fff" opacity="0.58" transform="rotate(-30 8.8 17)"/></svg>`
    },
    {
      id: 'kiwi',
      name: '猕猴桃切片',
      svg: `<svg viewBox="0 0 28 28" width="22" height="22"><defs><radialGradient id="kw" cx="50%" cy="50%" r="52%"><stop offset="0%" stop-color="#f5f7d8"/><stop offset="28%" stop-color="#dcefa0"/><stop offset="68%" stop-color="#7bbf37"/><stop offset="93%" stop-color="#457f1d"/><stop offset="100%" stop-color="#7c5b34"/></radialGradient></defs><ellipse cx="14" cy="14" rx="10.8" ry="9.4" fill="url(#kw)"/><ellipse cx="14" cy="14" rx="3.4" ry="2.6" fill="#f7f9e2"/><g fill="#26190d"><circle cx="14" cy="9.4" r="0.85"/><circle cx="17.5" cy="10.6" r="0.85"/><circle cx="19.2" cy="14" r="0.85"/><circle cx="17.5" cy="17.4" r="0.85"/><circle cx="14" cy="18.6" r="0.85"/><circle cx="10.5" cy="17.4" r="0.85"/><circle cx="8.8" cy="14" r="0.85"/><circle cx="10.5" cy="10.6" r="0.85"/></g></svg>`
    },
    {
      id: 'mango',
      name: '芒果小块',
      svg: `<svg viewBox="0 0 28 28" width="22" height="22"><defs><linearGradient id="mg1" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#ffe574"/><stop offset="55%" stop-color="#f7ad22"/><stop offset="100%" stop-color="#d47208"/></linearGradient><linearGradient id="mg2" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#ffef99"/><stop offset="60%" stop-color="#f9bc2e"/><stop offset="100%" stop-color="#dd7f0d"/></linearGradient></defs><rect x="5" y="11" width="10.5" height="10.5" rx="2.6" fill="url(#mg1)" transform="rotate(-12 10 16)"/><rect x="13" y="12.5" width="9.5" height="9.5" rx="2.4" fill="url(#mg1)" transform="rotate(10 17.5 17)"/><rect x="10.5" y="5.5" width="9.8" height="9.8" rx="2.5" fill="url(#mg2)" transform="rotate(6 15 10.5)"/><ellipse cx="13.2" cy="8.2" rx="2.2" ry="1.1" fill="#fff8d6" opacity="0.65" transform="rotate(-15 13.2 8.2)"/></svg>`
    },
    {
      id: 'golddust',
      name: '撒金粉',
      svg: `<svg viewBox="0 0 28 28" width="22" height="22"><defs><radialGradient id="gdGlow" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#fff4c4" stop-opacity="0.65"/><stop offset="100%" stop-color="#d49b24" stop-opacity="0"/></radialGradient></defs><circle cx="14" cy="14" r="11" fill="url(#gdGlow)"/><circle cx="9.5" cy="9" r="1.3" fill="#fff6d1"/><circle cx="15.5" cy="7.5" r="1.0" fill="#f3c654"/><circle cx="19.5" cy="11.5" r="1.4" fill="#ffe799"/><circle cx="12.5" cy="13.5" r="1.5" fill="#fff9df"/><circle cx="7.5" cy="15.5" r="0.95" fill="#d9a12b"/><circle cx="16.8" cy="16.2" r="1.2" fill="#f7d06b"/><circle cx="11" cy="19.5" r="1.15" fill="#e6b23c"/><circle cx="19" cy="19.8" r="0.9" fill="#fff3c4"/><circle cx="14.5" cy="21.5" r="0.95" fill="#cf9522"/><circle cx="21" cy="15" r="0.8" fill="#fae296"/><circle cx="8" cy="12" r="0.75" fill="#f4ca5e"/><path d="M12.5 10.8 L12.85 13.15 L15.2 13.5 L12.85 13.85 L12.5 16.2 L12.15 13.85 L9.8 13.5 L12.15 13.15 Z" fill="#fffdf2" opacity="0.9"/></svg>`
    },
    {
      id: 'sugardust',
      name: '撒糖粉',
      svg: `<svg viewBox="0 0 28 28" width="22" height="22"><defs><radialGradient id="sdGlow" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#ffffff" stop-opacity="0.62"/><stop offset="100%" stop-color="#ffffff" stop-opacity="0"/></radialGradient></defs><circle cx="14" cy="14" r="11" fill="url(#sdGlow)"/><circle cx="9" cy="9.5" r="1.35" fill="#ffffff"/><circle cx="15" cy="7.8" r="1.05" fill="#f6f2eb"/><circle cx="19.5" cy="11" r="1.4" fill="#ffffff"/><circle cx="13.2" cy="13.8" r="1.65" fill="#ffffff" opacity="0.95"/><circle cx="7.8" cy="15.5" r="1.1" fill="#f4f0e8"/><circle cx="17.2" cy="16.5" r="1.3" fill="#ffffff"/><circle cx="11.2" cy="19.8" r="1.2" fill="#faf7f2"/><circle cx="19.2" cy="20" r="0.95" fill="#ffffff"/><circle cx="15" cy="21.4" r="1.05" fill="#eeeae0"/><circle cx="10.8" cy="13.2" r="0.85" fill="#ffffff"/><circle cx="20.6" cy="15" r="0.9" fill="#ffffff"/></svg>`
    },
    {
      id: 'sprinkles',
      name: '撒糖豆',
      svg: `<svg viewBox="0 0 28 28" width="22" height="22"><circle cx="9.2" cy="10.2" r="2.7" fill="#f295b0"/><circle cx="8.4" cy="9.3" r="0.8" fill="#fff" opacity="0.75"/><circle cx="17.8" cy="9.4" r="2.5" fill="#8dc4f5"/><circle cx="17.1" cy="8.6" r="0.75" fill="#fff" opacity="0.75"/><circle cx="13.8" cy="14.8" r="2.8" fill="#f5ce6b"/><circle cx="13" cy="13.9" r="0.8" fill="#fff" opacity="0.8"/><circle cx="8.4" cy="18.6" r="2.4" fill="#8fdcc0"/><circle cx="7.7" cy="17.9" r="0.7" fill="#fff" opacity="0.75"/><circle cx="19.4" cy="17.8" r="2.6" fill="#c7acf5"/><circle cx="18.7" cy="17" r="0.75" fill="#fff" opacity="0.75"/><circle cx="14.2" cy="21.4" r="2.1" fill="#fff6e6"/><circle cx="13.6" cy="20.8" r="0.6" fill="#fff" opacity="0.9"/></svg>`
    }
  ];

  const SPRINKLE_TYPES = new Set(['golddust', 'sugardust', 'sprinkles']);

  // 参考真实法式淋面蛋糕（Ganache / 生乳淋面）的多组自然流淌节奏：
  // 粗大厚重主垂流 × 细长拉丝垂滴 × 迷你小水珠 × 不规则间距，绝不平均排列
  const DRIP_VARIANTS = [
    [
      // 底层（12 条：大小粗细错落有致）
      [
        { pos: 0.045, len: 24, neck: 8.5, bulb: 10.5, shoulder: 18, delay: 0.14, speed: 0.92, skew: -0.7 },
        { pos: 0.115, len: 54, neck: 4.4, bulb: 7.8, shoulder: 13, delay: 0.06, speed: 0.86, skew: -0.5 },
        { pos: 0.185, len: 13, neck: 6.2, bulb: 7.4, shoulder: 15, delay: 0.22, speed: 1.05, skew: 0.2 },
        { pos: 0.275, len: 47, neck: 15.5, bulb: 18.8, shoulder: 28, delay: 0.0, speed: 1.15, skew: -0.4 },
        { pos: 0.365, len: 29, neck: 4.8, bulb: 7.6, shoulder: 13, delay: 0.15, speed: 0.88, skew: 0.4 },
        { pos: 0.445, len: 64, neck: 11.2, bulb: 15.4, shoulder: 23, delay: 0.02, speed: 1.06, skew: -0.3 },
        { pos: 0.535, len: 17, neck: 9.5, bulb: 11.2, shoulder: 20, delay: 0.2, speed: 0.98, skew: 0.3 },
        { pos: 0.615, len: 59, neck: 4.0, bulb: 7.4, shoulder: 12, delay: 0.08, speed: 0.82, skew: 0.6 },
        { pos: 0.71, len: 41, neck: 16.5, bulb: 19.6, shoulder: 29, delay: 0.03, speed: 1.14, skew: -0.2 },
        { pos: 0.795, len: 11, neck: 5.4, bulb: 6.8, shoulder: 13, delay: 0.24, speed: 1.02, skew: 0.1 },
        { pos: 0.87, len: 49, neck: 7.6, bulb: 11.2, shoulder: 17, delay: 0.07, speed: 0.95, skew: 0.5 },
        { pos: 0.95, len: 22, neck: 9.0, bulb: 11.0, shoulder: 18, delay: 0.16, speed: 0.9, skew: 0.7 }
      ],
      // 上层（9 条：精致轻盈的粗细对比）
      [
        { pos: 0.06, len: 18, neck: 7.5, bulb: 9.4, shoulder: 16, delay: 0.16, speed: 0.94, skew: -0.5 },
        { pos: 0.16, len: 44, neck: 4.2, bulb: 7.2, shoulder: 12, delay: 0.06, speed: 0.84, skew: -0.3 },
        { pos: 0.28, len: 33, neck: 13.8, bulb: 16.6, shoulder: 25, delay: 0.01, speed: 1.12, skew: -0.2 },
        { pos: 0.39, len: 12, neck: 5.5, bulb: 6.8, shoulder: 13, delay: 0.22, speed: 1.0, skew: 0.2 },
        { pos: 0.50, len: 48, neck: 9.6, bulb: 13.2, shoulder: 21, delay: 0.03, speed: 1.04, skew: 0.1 },
        { pos: 0.61, len: 24, neck: 4.4, bulb: 7.0, shoulder: 12, delay: 0.14, speed: 0.88, skew: 0.4 },
        { pos: 0.73, len: 39, neck: 14.2, bulb: 17.0, shoulder: 25, delay: 0.04, speed: 1.1, skew: -0.3 },
        { pos: 0.84, len: 15, neck: 5.8, bulb: 7.4, shoulder: 14, delay: 0.2, speed: 0.98, skew: 0.3 },
        { pos: 0.935, len: 27, neck: 6.8, bulb: 9.5, shoulder: 15, delay: 0.11, speed: 0.92, skew: 0.6 }
      ]
    ],
    [
      // 第二组真实淋面节奏（偏浓郁厚淋面 + 局部细丝）
      [
        { pos: 0.05, len: 32, neck: 10.0, bulb: 12.6, shoulder: 20, delay: 0.1, speed: 1.0, skew: -0.6 },
        { pos: 0.14, len: 14, neck: 6.0, bulb: 7.2, shoulder: 14, delay: 0.22, speed: 1.0, skew: -0.2 },
        { pos: 0.23, len: 62, neck: 13.4, bulb: 17.4, shoulder: 26, delay: 0.0, speed: 1.12, skew: -0.3 },
        { pos: 0.325, len: 44, neck: 3.8, bulb: 6.9, shoulder: 11, delay: 0.09, speed: 0.82, skew: 0.4 },
        { pos: 0.405, len: 22, neck: 11.2, bulb: 13.0, shoulder: 22, delay: 0.16, speed: 1.04, skew: -0.2 },
        { pos: 0.51, len: 56, neck: 16.2, bulb: 19.8, shoulder: 29, delay: 0.02, speed: 1.14, skew: 0.2 },
        { pos: 0.60, len: 12, neck: 5.2, bulb: 6.5, shoulder: 13, delay: 0.25, speed: 1.0, skew: 0.1 },
        { pos: 0.675, len: 63, neck: 4.5, bulb: 8.0, shoulder: 13, delay: 0.06, speed: 0.84, skew: -0.4 },
        { pos: 0.77, len: 36, neck: 12.8, bulb: 15.6, shoulder: 24, delay: 0.05, speed: 1.08, skew: 0.3 },
        { pos: 0.86, len: 48, neck: 5.2, bulb: 8.6, shoulder: 14, delay: 0.11, speed: 0.88, skew: 0.5 },
        { pos: 0.945, len: 19, neck: 8.4, bulb: 10.2, shoulder: 17, delay: 0.18, speed: 0.96, skew: 0.6 }
      ],
      [
        { pos: 0.065, len: 26, neck: 8.6, bulb: 11.0, shoulder: 18, delay: 0.12, speed: 0.98, skew: -0.5 },
        { pos: 0.18, len: 13, neck: 5.4, bulb: 6.8, shoulder: 13, delay: 0.22, speed: 1.02, skew: -0.2 },
        { pos: 0.295, len: 47, neck: 12.4, bulb: 15.6, shoulder: 24, delay: 0.01, speed: 1.1, skew: -0.2 },
        { pos: 0.415, len: 34, neck: 3.9, bulb: 6.8, shoulder: 11, delay: 0.1, speed: 0.84, skew: 0.4 },
        { pos: 0.535, len: 21, neck: 10.5, bulb: 12.4, shoulder: 20, delay: 0.17, speed: 1.0, skew: 0.1 },
        { pos: 0.66, len: 46, neck: 14.0, bulb: 17.2, shoulder: 26, delay: 0.03, speed: 1.12, skew: -0.2 },
        { pos: 0.785, len: 38, neck: 4.6, bulb: 7.6, shoulder: 13, delay: 0.08, speed: 0.86, skew: 0.4 },
        { pos: 0.92, len: 20, neck: 8.0, bulb: 9.8, shoulder: 16, delay: 0.16, speed: 0.94, skew: 0.5 }
      ]
    ],
    [
      // 第三组真实淋面节奏（轻盈拉丝细滴为主 + 两处厚重奶油瀑）
      [
        { pos: 0.04, len: 19, neck: 7.4, bulb: 9.2, shoulder: 16, delay: 0.17, speed: 0.94, skew: -0.6 },
        { pos: 0.125, len: 43, neck: 14.5, bulb: 17.8, shoulder: 26, delay: 0.02, speed: 1.12, skew: -0.3 },
        { pos: 0.22, len: 60, neck: 3.9, bulb: 7.2, shoulder: 12, delay: 0.07, speed: 0.82, skew: 0.3 },
        { pos: 0.295, len: 15, neck: 5.8, bulb: 7.2, shoulder: 14, delay: 0.21, speed: 1.02, skew: -0.2 },
        { pos: 0.385, len: 52, neck: 6.8, bulb: 10.4, shoulder: 16, delay: 0.05, speed: 0.92, skew: -0.4 },
        { pos: 0.47, len: 26, neck: 4.3, bulb: 6.9, shoulder: 12, delay: 0.15, speed: 0.88, skew: 0.3 },
        { pos: 0.565, len: 65, neck: 15.8, bulb: 19.6, shoulder: 28, delay: 0.0, speed: 1.15, skew: -0.2 },
        { pos: 0.665, len: 12, neck: 6.2, bulb: 7.4, shoulder: 14, delay: 0.24, speed: 1.0, skew: 0.2 },
        { pos: 0.74, len: 48, neck: 4.1, bulb: 7.4, shoulder: 12, delay: 0.09, speed: 0.84, skew: 0.5 },
        { pos: 0.835, len: 33, neck: 12.2, bulb: 14.8, shoulder: 23, delay: 0.06, speed: 1.06, skew: -0.2 },
        { pos: 0.935, len: 28, neck: 6.4, bulb: 9.2, shoulder: 15, delay: 0.13, speed: 0.92, skew: 0.6 }
      ],
      [
        { pos: 0.06, len: 21, neck: 7.0, bulb: 9.0, shoulder: 15, delay: 0.15, speed: 0.95, skew: -0.5 },
        { pos: 0.175, len: 39, neck: 13.0, bulb: 16.0, shoulder: 24, delay: 0.02, speed: 1.1, skew: -0.2 },
        { pos: 0.30, len: 48, neck: 4.0, bulb: 7.1, shoulder: 12, delay: 0.07, speed: 0.83, skew: 0.3 },
        { pos: 0.42, len: 14, neck: 5.8, bulb: 7.0, shoulder: 13, delay: 0.22, speed: 1.0, skew: -0.1 },
        { pos: 0.54, len: 45, neck: 14.4, bulb: 17.6, shoulder: 26, delay: 0.01, speed: 1.13, skew: -0.2 },
        { pos: 0.67, len: 31, neck: 4.5, bulb: 7.4, shoulder: 12, delay: 0.11, speed: 0.87, skew: 0.4 },
        { pos: 0.79, len: 18, neck: 9.4, bulb: 11.4, shoulder: 19, delay: 0.18, speed: 1.0, skew: 0.2 },
        { pos: 0.915, len: 34, neck: 5.2, bulb: 8.2, shoulder: 14, delay: 0.09, speed: 0.9, skew: 0.5 }
      ]
    ]
  ];

  // 角度归一化到 [-PI, PI)
  function normalizeAngle(rad) {
    return ((((rad + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;
  }

  // 将原本单面 [0, 1] 的自然淋面节奏扩展为 360° 全周闭环垂滴（正背两面各具粗细长短变化）
  const FULL_RING_DRIPS = DRIP_VARIANTS.map((variant, vIdx) =>
    variant.map((layerDrips, lIdx) => {
      const full = [];
      const frontSpan = Math.PI * 0.92;
      layerDrips.forEach((d) => {
        const angle = (d.pos - 0.5) * frontSpan;
        full.push({ ...d, angle });
      });
      // 用另一组变体错位映射到后半圆，保证整圈 360° 都有不重复的真实手工淋面节奏
      const backVariant = DRIP_VARIANTS[(vIdx + 1) % DRIP_VARIANTS.length];
      const backSource = backVariant[lIdx] || layerDrips;
      backSource.forEach((d, idx) => {
        const backAngle = Math.PI + (d.pos - 0.5) * frontSpan + ((idx % 2 === 0 ? 1 : -1) * 0.03);
        full.push({
          ...d,
          angle: normalizeAngle(backAngle)
        });
      });
      return full;
    })
  );

  // 将绑定在蛋糕局部柱坐标上的装饰物投影到当前旋转视角屏幕坐标
  function projectSurfaceItem(item, rects, scale, rotation) {
    const r = rects[item.layerIdx];
    if (!r) return null;

    if (item.surface === 'top') {
      const a = normalizeAngle((item.localAngle || 0) + rotation);
      const rad = typeof item.rad === 'number' ? item.rad : 0.4;
      const sx = r.cx + Math.sin(a) * rad * r.rx;
      const sy = r.topY + Math.cos(a) * rad * r.ry;
      const depth = Math.cos(a) * rad;
      return {
        visible: true,
        x: sx,
        y: sy,
        depth,
        alpha: 1,
        curve: Math.sin(a) * rad
      };
    }

    // 侧壁表面：绕圆柱前侧 [-PI/2, PI/2] 可见，转到背面自动隐去
    const a = normalizeAngle((item.localAngle || 0) + rotation);
    const cosA = Math.cos(a);
    if (cosA <= -0.06) return { visible: false };
    const sinA = Math.sin(a);
    const sx = r.cx + sinA * r.rx;
    const sy = r.topY + Math.max(0, cosA) * r.ry + (item.hOffset || 18) * scale;
    const alpha = Math.min(1, Math.max(0, (cosA + 0.06) / 0.24));
    if (alpha <= 0.02) return { visible: false };

    return {
      visible: true,
      x: sx,
      y: sy,
      depth: 1.4 + cosA,
      alpha,
      curve: sinA
    };
  }

  function getCakeLayerGeometry(layers, cx, plateY, scale = 1) {
    const rects = [];
    let currentBottom = plateY - 6 * scale;
    layers.forEach((layer, idx) => {
      const w = (idx === 0 ? 228 : 160) * scale;
      const h = (idx === 0 ? 80 : 62) * scale;
      const topY = currentBottom - h;
      rects.push({
        layer,
        idx,
        x: cx - w / 2,
        y: topY,
        w,
        h,
        rx: w / 2,
        ry: 16 * scale,
        cx,
        topY,
        bottomY: currentBottom
      });
      currentBottom = topY + 6 * scale;
    });
    return rects;
  }

  // 判断单个细金粉/糖粉/糖豆粒子是否落在蛋糕表面，并记录 3D 柱坐标以跟随转盘旋转
  function resolveGoldDustPoint(x, y, rects, rotation = 0) {
    for (let i = rects.length - 1; i >= 0; i--) {
      const r = rects[i];
      const normTopX = (x - r.cx) / (r.rx - 2);
      const normTopY = (y - r.topY) / (r.ry + 1);
      if (normTopX * normTopX + normTopY * normTopY <= 0.98) {
        const dxNorm = (x - r.cx) / r.rx;
        const dyNorm = (y - r.topY) / r.ry;
        const rad = Math.min(0.95, Math.hypot(dxNorm, dyNorm));
        const screenAngle = Math.atan2(dxNorm, dyNorm);
        return {
          surface: 'top',
          layerIdx: i,
          localAngle: normalizeAngle(screenAngle - rotation),
          rad,
          curve: dxNorm
        };
      }

      if (x >= r.x + 2 && x <= r.x + r.w - 2) {
        const sinA = Math.max(-0.98, Math.min(0.98, (x - r.cx) / r.rx));
        const screenAngle = Math.asin(sinA);
        const cosA = Math.cos(screenAngle);
        const topArcY = r.topY + cosA * r.ry;
        const bottomCurveY = r.bottomY + cosA * r.ry - 2;
        if (y >= topArcY - 2 && y <= bottomCurveY) {
          return {
            surface: 'side',
            layerIdx: i,
            localAngle: normalizeAngle(screenAngle - rotation),
            hOffset: Math.max(2, Math.min(r.h - 4, y - topArcY)),
            curve: sinA
          };
        }
      }
    }
    return null;
  }

  const GOLD_DUST_PALETTE = [
    '#fff6cc',
    '#f7d56e',
    '#e4ae30',
    '#c88c17',
    '#a96f0c',
    '#ffe596'
  ];

  const SUGAR_DUST_PALETTE = [
    '#ffffff',
    '#fdfbf7',
    '#f8f5ef',
    '#ffffff',
    '#f2ede4'
  ];

  // 高定法式马卡龙色系糖珠（彩珠）：带高光色、主色、暗部色
  const PEARL_SPRINKLE_PALETTE = [
    { light: '#ffd7e4', mid: '#ee89a8', dark: '#a83c5e' }, // 玫瑰粉珠
    { light: '#d6eeff', mid: '#7cbbf2', dark: '#316aa3' }, // 天空蓝珠
    { light: '#fff2c2', mid: '#f2c453', dark: '#9e6d12' }, // 香槟金珠
    { light: '#d6faea', mid: '#7fd4b3', dark: '#2d7d5e' }, // 薄荷绿珠
    { light: '#eadcff', mid: '#be9ef2', dark: '#6746a1' }, // 丁香紫珠
    { light: '#ffffff', mid: '#f7efe0', dark: '#b8a88c' }, // 珍珠白珠
    { light: '#ffe2cc', mid: '#f5a973', dark: '#b35722' }  // 蜜桃橘珠
  ];

  // 绘制附着在蛋糕表面与飘落中的写实撒粉 / 彩珠（金粉、白糖粉、彩色糖豆）
  function drawSprinkleGrain(ctx, x, y, r, g, scale, timeMs, alphaMul = 1) {
    const sideSquash = g.surface === 'side' ? Math.max(0.65, 1 - Math.abs(g.curve || 0) * 0.32) : 1;

    if (g.kind === 'sugar') {
      const baseAlpha = Math.min(1, g.alpha * alphaMul);
      if (baseAlpha <= 0.02) return;
      ctx.save();
      ctx.translate(x, y);
      if (g.isMist) {
        // 细腻如薄雪般的哑光糖粉雾晕
        const mistGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
        mistGrad.addColorStop(0, `rgba(255, 254, 250, ${(baseAlpha * 0.42).toFixed(3)})`);
        mistGrad.addColorStop(0.55, `rgba(252, 249, 242, ${(baseAlpha * 0.16).toFixed(3)})`);
        mistGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = mistGrad;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * sideSquash * 1.15, r * 0.88, g.rot || 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // 微米级哑光纯白糖粉微粒
        ctx.globalAlpha = baseAlpha;
        ctx.fillStyle = g.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * sideSquash, r * (g.isFlake ? 0.78 : 1), g.rot || 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    if (g.kind === 'pearl') {
      const baseAlpha = Math.min(1, g.alpha * alphaMul);
      if (baseAlpha <= 0.02) return;
      const rx = r * sideSquash;
      const ry = r;
      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = baseAlpha;

      // 糖豆柔和接触阴影
      ctx.fillStyle = 'rgba(14, 8, 5, 0.34)';
      ctx.beginPath();
      ctx.ellipse(0.6 * scale, ry * 0.52, rx * 0.96, ry * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();

      // 3D 立体球形彩珠渐层
      const pGrad = ctx.createRadialGradient(-rx * 0.34, -ry * 0.34, r * 0.1, 0, 0, r * 1.05);
      pGrad.addColorStop(0, g.light);
      pGrad.addColorStop(0.45, g.mid);
      pGrad.addColorStop(1, g.dark);
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // 釉面脆糖高光小点
      ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
      ctx.beginPath();
      ctx.ellipse(-rx * 0.32, -ry * 0.34, Math.max(0.55, rx * 0.28), Math.max(0.42, ry * 0.2), -0.45, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
      return;
    }

    // 默认：细闪食用金粉（kind === 'gold'）
    const twinkleWave = Math.sin(timeMs * 0.0046 + g.phase);
    const shimmer = g.twinkle ? 0.72 + (twinkleWave * 0.5 + 0.5) * 0.45 : 0.9 + twinkleWave * 0.1;
    const baseAlpha = Math.min(1, g.alpha * shimmer * alphaMul);
    if (baseAlpha <= 0.02) return;

    ctx.save();
    ctx.translate(x, y);

    // 极柔和暖金阴影衬底，确保在浅色香草奶油上依然清晰有金属颗粒质感
    if (r >= 1.0 * scale) {
      ctx.globalAlpha = baseAlpha * 0.28;
      ctx.fillStyle = '#7a4d06';
      ctx.beginPath();
      ctx.ellipse(0.35 * scale, 0.5 * scale, r * sideSquash * 1.05, r * 0.95, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = baseAlpha;

    if (g.isFlake) {
      ctx.rotate(g.rot || 0);
      ctx.scale(sideSquash, 1);
      ctx.fillStyle = g.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.45, r * 0.78, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = g.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * sideSquash, r, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 少量颗粒在棚拍柔光下折射出柔和微米级针尖星芒
    if (g.twinkle && twinkleWave > 0.52) {
      const glint = ((twinkleWave - 0.52) / 0.48) * alphaMul;
      const glR = r * 2.8;
      ctx.globalAlpha = Math.min(0.92, glint * 0.88);
      ctx.strokeStyle = '#fffdf0';
      ctx.lineWidth = Math.max(0.65, 0.8 * scale);
      ctx.beginPath();
      ctx.moveTo(-glR, 0);
      ctx.lineTo(glR, 0);
      ctx.moveTo(0, -glR);
      ctx.lineTo(0, glR);
      ctx.stroke();
    }

    ctx.restore();
  }

  // 按层渲染附着在蛋糕表面的金粉 / 糖粉 / 糖豆（随转盘 3D 旋转与层间遮挡）
  function drawLayerSprinkles(ctx, settledList, layerIdx, rects, scale, timeMs, rotation) {
    if (!settledList || !settledList.length) return;
    for (let i = 0; i < settledList.length; i++) {
      const g = settledList[i];
      if (g.layerIdx !== layerIdx) continue;
      const proj = projectSurfaceItem(g, rects, scale, rotation);
      if (!proj || !proj.visible) continue;
      drawSprinkleGrain(
        ctx,
        proj.x,
        proj.y,
        g.r * scale,
        { ...g, curve: proj.curve },
        scale,
        timeMs,
        proj.alpha
      );
    }
  }

  // 更新并绘制正在飘落中的撒粉/糖豆粒子（实时追踪旋转中的目标落点）
  function updateAndDrawFallingSprinkles(ctx, settledList, fallingList, rects, scale, dt, timeMs, rotation) {
    if (!fallingList || !fallingList.length) return;
    for (let i = fallingList.length - 1; i >= 0; i--) {
      const p = fallingList[i];
      p.progress += dt / p.duration;
      if (p.progress >= 1) {
        settledList.push(p.grain);
        fallingList.splice(i, 1);
        continue;
      }
      const proj = projectSurfaceItem(p.grain, rects, scale, rotation);
      if (!proj || !proj.visible) continue;
      const t = p.progress;
      const pow = p.grain.kind === 'pearl' ? 1.85 : 2.5;
      const eased = 1 - Math.pow(1 - t, pow);
      const sway = Math.sin(t * Math.PI * 2 + p.swayPhase) * p.swayAmp * (1 - t) * scale;
      const curX = proj.x + (p.startOffsetX || 0) * (1 - eased) * scale + sway;
      const curY = proj.y - (p.dropHeight || 34) * (1 - eased) * scale;
      const fadeIn = Math.min(1, t * 5) * proj.alpha;

      drawSprinkleGrain(
        ctx,
        curX,
        curY,
        p.grain.r * (0.86 + 0.14 * eased) * scale,
        { ...p.grain, curve: proj.curve },
        scale,
        timeMs,
        fadeIn
      );
    }
  }

  // 严格校验水果是否落在蛋糕的「顶部椭圆」或「侧壁」，并记录 3D 局部坐标以随转盘旋转
  function resolveFruitPlacement(x, y, layers, cx, plateY, rotation = 0) {
    const rects = getCakeLayerGeometry(layers, cx, plateY, 1);
    if (!rects.length) return null;

    // 优先从最上层往下检测
    for (let i = rects.length - 1; i >= 0; i--) {
      const r = rects[i];
      // 1. 检测蛋糕顶部椭圆区（含略微贴边容差）
      const normTopX = (x - r.cx) / (r.rx - 8);
      const normTopY = (y - r.topY) / (r.ry + 6);
      if (normTopX * normTopX + normTopY * normTopY <= 1.04) {
        const dxNorm = (x - r.cx) / r.rx;
        const dyNorm = (y - r.topY) / r.ry;
        const rad = Math.min(0.88, Math.hypot(dxNorm, dyNorm));
        const screenAngle = Math.atan2(dxNorm, dyNorm);
        return {
          surface: 'top',
          layerIdx: i,
          localAngle: normalizeAngle(screenAngle - rotation),
          rad,
          curve: dxNorm
        };
      }

      // 2. 检测蛋糕侧壁表面（严格限定在左右侧边轮廓内）
      const inSideX = x >= r.x + 10 && x <= r.x + r.w - 10;
      if (inSideX) {
        const sinA = Math.max(-0.94, Math.min(0.94, (x - r.cx) / r.rx));
        const screenAngle = Math.asin(sinA);
        const cosA = Math.cos(screenAngle);
        const topArcY = r.topY + cosA * r.ry;
        const botArcY = r.bottomY + cosA * r.ry;
        if (y >= topArcY - 4 && y <= botArcY - 6) {
          return {
            surface: 'side',
            layerIdx: i,
            localAngle: normalizeAngle(screenAngle - rotation),
            hOffset: Math.max(6, Math.min(r.h - 10, y - topArcY)),
            curve: sinA
          };
        }
      }
    }

    return null;
  }

  // 无描边写实水果绘制（立体体积渐变 + 湿润高光 + 真实接触投影）
  function drawRealisticFruit(ctx, id, x, y, scale = 1, rot = 0, surface = 'top', curve = 0, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.translate(x, y);

    // 贴在蛋糕侧壁时，顺着圆柱曲率呈现自然透视压缩与贴面倾角
    const sideSquashX = surface === 'side' ? Math.max(0.76, 1 - Math.abs(curve) * 0.24) : 1;
    const tilt = surface === 'side' ? curve * 0.22 : rot;
    ctx.rotate(tilt);
    ctx.scale(scale * sideSquashX, scale);

    // 真实柔和接触阴影
    ctx.save();
    ctx.fillStyle = surface === 'side' ? 'rgba(18, 12, 8, 0.34)' : 'rgba(24, 16, 10, 0.28)';
    ctx.beginPath();
    ctx.ellipse(surface === 'side' ? curve * 2 : 1, 10, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (id === 'strawberry') {
      const bodyGrad = ctx.createRadialGradient(-4, -4, 1.5, 1, 3, 16);
      bodyGrad.addColorStop(0, '#ff6d6a');
      bodyGrad.addColorStop(0.38, '#d92634');
      bodyGrad.addColorStop(0.78, '#9b1122');
      bodyGrad.addColorStop(1, '#5d0713');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(0, 13);
      ctx.bezierCurveTo(-11, 9.5, -13, -3, -8, -9);
      ctx.quadraticCurveTo(0, -11.5, 8, -9);
      ctx.bezierCurveTo(13, -3, 11, 9.5, 0, 13);
      ctx.closePath();
      ctx.fill();

      // 细微凹陷果籽（暗凹槽 + 暖金微点）
      [
        [-5, 2], [-1, -1], [4, 1], [-3, 7], [2, 6], [0, -5], [6, -3], [-6, -3], [0, 9]
      ].forEach(([sx, sy]) => {
        ctx.fillStyle = 'rgba(72, 6, 14, 0.55)';
        ctx.beginPath();
        ctx.ellipse(sx + 0.4, sy + 0.4, 1.0, 1.4, 0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f4d182';
        ctx.beginPath();
        ctx.ellipse(sx, sy, 0.65, 1.0, 0.15, 0, Math.PI * 2);
        ctx.fill();
      });

      // 湿润表皮镜面反光
      const gloss = ctx.createLinearGradient(-7, -7, -1, 2);
      gloss.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
      gloss.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = gloss;
      ctx.beginPath();
      ctx.ellipse(-4.8, -2.2, 2.3, 5.2, -0.22, 0, Math.PI * 2);
      ctx.fill();

      // 真实渐层深绿萼片
      const leafGrad = ctx.createLinearGradient(0, -13, 0, -6);
      leafGrad.addColorStop(0, '#629c49');
      leafGrad.addColorStop(1, '#265324');
      ctx.fillStyle = leafGrad;
      ctx.beginPath();
      ctx.moveTo(-9, -8);
      ctx.quadraticCurveTo(-5, -12, 0, -13.5);
      ctx.quadraticCurveTo(5, -12, 9, -8);
      ctx.lineTo(4.5, -6.5);
      ctx.lineTo(0, -8.5);
      ctx.lineTo(-4.5, -6.5);
      ctx.closePath();
      ctx.fill();
    } else if (id === 'blueberry') {
      [
        { bx: -4.2, by: 2.2, r: 7.4 },
        { bx: 5.8, by: 3.2, r: 6.4 }
      ].forEach((b) => {
        // 真实蓝莓果霜渐变
        const g = ctx.createRadialGradient(b.bx - 2.6, b.by - 2.8, 0.8, b.bx, b.by, b.r);
        g.addColorStop(0, '#9cb6ea');
        g.addColorStop(0.32, '#4a629d');
        g.addColorStop(0.75, '#273563');
        g.addColorStop(1, '#121933');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(b.bx, b.by, b.r, 0, Math.PI * 2);
        ctx.fill();

        // 真实微缩果脐星口
        ctx.fillStyle = 'rgba(13, 18, 38, 0.8)';
        ctx.beginPath();
        ctx.arc(b.bx + 0.5, b.by - b.r * 0.52, 2.0, 0, Math.PI * 2);
        ctx.fill();

        // 柔和果霜反光
        ctx.fillStyle = 'rgba(235, 245, 255, 0.42)';
        ctx.beginPath();
        ctx.ellipse(b.bx - 2.6, b.by - 1.8, 2.2, 1.3, -0.5, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (id === 'peach') {
      const g = ctx.createLinearGradient(-12, -8, 12, 10);
      g.addColorStop(0, '#fff6df');
      g.addColorStop(0.45, '#fdc79b');
      g.addColorStop(0.82, '#eb8a72');
      g.addColorStop(1, '#cc545a');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-13, 3.5);
      ctx.bezierCurveTo(-9, -9.5, 6, -11, 13.5, -3.5);
      ctx.bezierCurveTo(10, 8.5, -4, 11, -13, 3.5);
      ctx.closePath();
      ctx.fill();

      // 湿润多汁蜜桃切面光泽
      ctx.fillStyle = 'rgba(255, 252, 242, 0.52)';
      ctx.beginPath();
      ctx.ellipse(-2, -2.5, 6.8, 2.1, -0.22, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'orange') {
      // 外皮
      const rind = ctx.createLinearGradient(-13, 0, 13, 0);
      rind.addColorStop(0, '#c86812');
      rind.addColorStop(0.5, '#f29527');
      rind.addColorStop(1, '#b85a0c');
      ctx.fillStyle = rind;
      ctx.beginPath();
      ctx.arc(0, 6, 13.5, Math.PI, 0, false);
      ctx.closePath();
      ctx.fill();

      // 白囊薄边
      ctx.fillStyle = '#fff1d0';
      ctx.beginPath();
      ctx.arc(0, 5.6, 11.4, Math.PI, 0, false);
      ctx.closePath();
      ctx.fill();

      // 晶莹琥珀果肉
      const pulp = ctx.createRadialGradient(0, 4, 1, 0, 5, 10.5);
      pulp.addColorStop(0, '#ffd46f');
      pulp.addColorStop(0.7, '#f59c24');
      pulp.addColorStop(1, '#d97614');
      ctx.fillStyle = pulp;
      ctx.beginPath();
      ctx.arc(0, 5.5, 10.3, Math.PI, 0, false);
      ctx.closePath();
      ctx.fill();

      // 细腻橘瓣丝膜与水光
      ctx.strokeStyle = 'rgba(255, 247, 224, 0.72)';
      ctx.lineWidth = 1.1;
      [-0.78, -0.38, 0.02, 0.42, 0.8].forEach((a) => {
        ctx.beginPath();
        ctx.moveTo(0, 5.5);
        ctx.lineTo(Math.sin(a) * 10.2, 5.5 - Math.cos(a) * 10.2);
        ctx.stroke();
      });
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.beginPath();
      ctx.ellipse(-4, 0, 3.2, 1.3, -0.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'cherry') {
      // 纤细真实果柄
      ctx.strokeStyle = '#5c7244';
      ctx.lineWidth = 1.35;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6, 3);
      ctx.bezierCurveTo(-5, -7, 0, -13, 5, -14.5);
      ctx.bezierCurveTo(4.5, -6, 6, -1, 7, 4.5);
      ctx.stroke();

      [
        { cx: -6, cy: 6, r: 6.5 },
        { cx: 6.5, cy: 7, r: 6.0 }
      ].forEach((ch) => {
        const g = ctx.createRadialGradient(ch.cx - 2.3, ch.cy - 2.4, 0.6, ch.cx, ch.cy, ch.r);
        g.addColorStop(0, '#d9384e');
        g.addColorStop(0.35, '#8c0f22');
        g.addColorStop(0.8, '#4e0512');
        g.addColorStop(1, '#260208');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(ch.cx, ch.cy, ch.r, 0, Math.PI * 2);
        ctx.fill();

        // 车厘子标志性玻璃镜面反光
        ctx.fillStyle = 'rgba(255, 236, 240, 0.78)';
        ctx.beginPath();
        ctx.ellipse(ch.cx - 2.2, ch.cy - 2.2, 2.1, 1.2, -0.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 190, 200, 0.25)';
        ctx.beginPath();
        ctx.arc(ch.cx + 2, ch.cy + 2.4, 1.3, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (id === 'kiwi') {
      // 写实鲜切猕猴桃切片（薄褐果皮边 + 翡翠通透果肉 + 奶白果心 + 环状黑籽 + 湿润水光）
      const rx = 13.4;
      const ry = 10.6;

      // 外缘极薄暖褐果皮
      ctx.fillStyle = '#7e5c34';
      ctx.beginPath();
      ctx.ellipse(0, 0, rx + 0.85, ry + 0.75, 0, 0, Math.PI * 2);
      ctx.fill();

      // 翡翠通透果肉径向渐变
      const flesh = ctx.createRadialGradient(0, 0, 2, 0, 0, rx);
      flesh.addColorStop(0, '#f4f7d8');
      flesh.addColorStop(0.28, '#d4ec8e');
      flesh.addColorStop(0.66, '#7dc238');
      flesh.addColorStop(0.92, '#4a8920');
      flesh.addColorStop(1, '#376715');
      ctx.fillStyle = flesh;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // 浅色放射状果肉纤维脉络
      ctx.strokeStyle = 'rgba(244, 250, 214, 0.34)';
      ctx.lineWidth = 0.8;
      for (let i = 0; i < 16; i++) {
        const a = (Math.PI * 2 * i) / 16;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 3.4, Math.sin(a) * 2.6);
        ctx.lineTo(Math.cos(a) * (rx * 0.86), Math.sin(a) * (ry * 0.86));
        ctx.stroke();
      }

      // 奶白色椭圆形果心
      const core = ctx.createRadialGradient(-0.6, -0.5, 0.5, 0, 0, 4.6);
      core.addColorStop(0, '#fbfce8');
      core.addColorStop(1, '#ddeaa4');
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.4, 3.3, 0, 0, Math.PI * 2);
      ctx.fill();

      // 真实环状深棕水滴形小黑籽
      ctx.fillStyle = '#23170b';
      for (let i = 0; i < 13; i++) {
        const a = (Math.PI * 2 * i) / 13 + 0.14;
        const sx = Math.cos(a) * (6.2 + (i % 2) * 0.9);
        const sy = Math.sin(a) * (4.8 + (i % 2) * 0.7);
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(a);
        ctx.beginPath();
        ctx.ellipse(0, 0, 1.15, 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 鲜切表层湿润反光
      ctx.fillStyle = 'rgba(255, 255, 245, 0.34)';
      ctx.beginPath();
      ctx.ellipse(-4.2, -3.5, 4.4, 1.8, -0.35, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'mango') {
      // 写实鲜切金黄芒果小块（3 颗错落饱满多汁的立体芒果丁）
      const drawMangoCube = (mx, my, size, angle) => {
        ctx.save();
        ctx.translate(mx, my);
        ctx.rotate(angle);
        const h = size * 0.5;
        const cr = size * 0.24;

        // 芒果块本体柔和圆角正方形（模拟切丁光泽）
        const body = ctx.createLinearGradient(-h, -h, h, h);
        body.addColorStop(0, '#ffeb82');
        body.addColorStop(0.35, '#fcc030');
        body.addColorStop(0.75, '#ea9212');
        body.addColorStop(1, '#c66706');
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.moveTo(-h + cr, -h);
        ctx.lineTo(h - cr, -h);
        ctx.quadraticCurveTo(h, -h, h, -h + cr);
        ctx.lineTo(h, h - cr);
        ctx.quadraticCurveTo(h, h, h - cr, h);
        ctx.lineTo(-h + cr, h);
        ctx.quadraticCurveTo(-h, h, -h, h - cr);
        ctx.lineTo(-h, -h + cr);
        ctx.quadraticCurveTo(-h, -h, -h + cr, -h);
        ctx.closePath();
        ctx.fill();

        // 顶部受光棱面
        const topFace = ctx.createLinearGradient(-h, -h, h * 0.4, 0);
        topFace.addColorStop(0, 'rgba(255, 249, 200, 0.62)');
        topFace.addColorStop(1, 'rgba(255, 214, 92, 0)');
        ctx.fillStyle = topFace;
        ctx.beginPath();
        ctx.ellipse(-h * 0.16, -h * 0.28, h * 0.68, h * 0.4, -0.2, 0, Math.PI * 2);
        ctx.fill();

        // 湿润多汁晶莹高光点
        ctx.fillStyle = 'rgba(255, 255, 240, 0.68)';
        ctx.beginPath();
        ctx.ellipse(-h * 0.34, -h * 0.34, h * 0.26, h * 0.14, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };

      drawMangoCube(-5.2, 2.2, 10.6, -0.22);
      drawMangoCube(5.4, 3.0, 9.8, 0.18);
      drawMangoCube(0.4, -3.6, 10.2, 0.08);
    }

    ctx.restore();
  }

  // 真实物理仙女棒粒子渲染（支持随蛋糕转盘 3D 旋转）
  function updateAndDrawSparklers(ctx, sparklers, sparkPool, rects, cx, plateY, scale, dt, timeMs, rotation = 0) {
    const projected = sparklers
      .map((sp) => {
        const topRect = rects[sp.layerIdx] || rects[rects.length - 1];
        if (topRect && typeof sp.localAngle === 'number') {
          const a = normalizeAngle(sp.localAngle + rotation);
          const rad = typeof sp.rad === 'number' ? sp.rad : 0;
          const bx = topRect.cx + Math.sin(a) * rad * topRect.rx;
          const by = topRect.topY + Math.cos(a) * rad * topRect.ry + 1 * scale;
          const tilt = Math.sin(a) * rad * 1.1;
          return { sp, bx, by, tilt, depth: Math.cos(a) * rad };
        }
        return {
          sp,
          bx: cx + (sp.nx || 0) * scale,
          by: plateY + (sp.ny || -80) * scale,
          tilt: sp.tilt || 0,
          depth: 0
        };
      })
      .sort((a, b) => a.depth - b.depth);

    projected.forEach(({ sp, bx, by, tilt }) => {
      const rodH = 88 * scale;
      const tipX = bx + tilt * 18 * scale;
      const tipY = by - rodH;
      const midX = bx + (tipX - bx) * 0.45;
      const midY = by + (tipY - by) * 0.45;

      ctx.save();
      // 细金属钢丝棒身
      ctx.strokeStyle = '#9aa1ad';
      ctx.lineWidth = 1.9 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(midX, midY);
      ctx.stroke();

      // 粗糙灰褐火药涂层
      ctx.strokeStyle = '#6c645c';
      ctx.lineWidth = 3.8 * scale;
      ctx.beginPath();
      ctx.moveTo(midX, midY);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();

      if (sp.lit) {
        const flicker = 0.85 + Math.sin(timeMs * 0.036) * 0.18;
        const glow = ctx.createRadialGradient(tipX, tipY, 1, tipX, tipY, 34 * scale * flicker);
        glow.addColorStop(0, 'rgba(255, 255, 248, 1)');
        glow.addColorStop(0.26, 'rgba(255, 224, 130, 0.86)');
        glow.addColorStop(0.62, 'rgba(245, 165, 52, 0.28)');
        glow.addColorStop(1, 'rgba(245, 165, 52, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(tipX, tipY, 34 * scale * flicker, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(tipX, tipY, 3.4 * scale, 0, Math.PI * 2);
        ctx.fill();

        for (let i = 0; i < 4; i++) {
          const ang = Math.random() * Math.PI * 2;
          const speed = (68 + Math.random() * 148) * scale;
          sparkPool.push({
            x: tipX,
            y: tipY,
            px: tipX,
            py: tipY,
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed - 22 * scale,
            life: 0.22 + Math.random() * 0.34,
            branch: Math.random() > 0.56,
            color: Math.random() > 0.34 ? '#fff4c8' : '#ffbe55'
          });
        }
      }
      ctx.restore();
    });

    ctx.save();
    for (let i = sparkPool.length - 1; i >= 0; i--) {
      const p = sparkPool[i];
      p.px = p.x;
      p.py = p.y;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 240 * scale * dt;
      p.vx *= 0.94;
      p.vy *= 0.96;
      p.life -= dt;

      if (p.life <= 0) {
        sparkPool.splice(i, 1);
        continue;
      }

      const alpha = Math.min(1, p.life / 0.28);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1.4 * scale;
      ctx.beginPath();
      ctx.moveTo(p.px, p.py);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();

      if (p.branch && p.life < 0.14) {
        const bLen = 5.5 * scale;
        ctx.strokeStyle = '#fff9df';
        ctx.lineWidth = 0.95 * scale;
        for (let k = 0; k < 3; k++) {
          const a = (Math.PI * 2 * k) / 3 + p.x * 0.1;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + Math.cos(a) * bLen, p.y + Math.sin(a) * bLen);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  // 绘制写实法式淋面奶油（360° 全周闭环垂流 + 随转盘立体旋转 + 表面张力水滴膨大 + 湿润镜面高光）
  function drawFlowingGlazeOnLayer(ctx, r, cream, flowProgress, scale, dripVariant = 0, rotation = 0) {
    if (!cream || flowProgress <= 0.005) return;

    const topSpread = Math.min(1, flowProgress / 0.34);
    const easedTop = 1 - Math.pow(1 - topSpread, 3);
    const dripPhase = Math.max(0, (flowProgress - 0.2) / 0.8);
    const viscosity = cream.viscosity || 1;
    const glossStrength = cream.glossStrength || 0.76;

    const rimRx = r.rx + 1.4 * scale;
    const rimRy = r.ry + 0.9 * scale;
    const rimYAt = (x) => {
      const rel = Math.max(-1, Math.min(1, (x - r.cx) / rimRx));
      return r.topY + Math.sqrt(Math.max(0, 1 - rel * rel)) * rimRy;
    };

    ctx.save();

    // 1. 沿蛋糕前缘形成的一体化连续流淌液幕（360° 淋面实时投影到当前面向镜头的前半圆柱面）
    if (dripPhase > 0.01) {
      const variantSet = FULL_RING_DRIPS[dripVariant % FULL_RING_DRIPS.length] || FULL_RING_DRIPS[0];
      const rawDrips = variantSet[r.idx] || variantSet[0];
      const collarAlpha = Math.min(1, dripPhase * 3.4);
      const baseCollar = (4.8 + 2.4 * Math.min(1, dripPhase * 2)) * scale;
      const maxDropAllowed = r.h - 6.5 * scale;

      const computed = [];
      for (let i = 0; i < rawDrips.length; i++) {
        const d = rawDrips[i];
        const a = normalizeAngle(d.angle + rotation);
        // 仅保留面向镜头的前半圆柱面（含轻微边缘过渡区，保证转出侧缘时平滑收束）
        if (Math.abs(a) > Math.PI * 0.52) continue;

        const clampedA = Math.max(-Math.PI * 0.485, Math.min(Math.PI * 0.485, a));
        const sinA = Math.sin(clampedA);
        const cosA = Math.cos(clampedA);
        const edgeFade = Math.min(1, Math.max(0, (Math.PI * 0.52 - Math.abs(a)) / (Math.PI * 0.075)));

        const dx = r.cx + sinA * r.rx;
        const relX = sinA;
        const perspX = Math.max(0.28, cosA);
        const speed = d.speed || 1;
        const span = Math.max(0.24, (1 - d.delay) / speed);
        const rawT = Math.max(0, Math.min(1, (dripPhase - d.delay) / span));
        const easedDrop = 1 - Math.pow(1 - rawT, 3.1);

        const dropLen = Math.min(maxDropAllowed, d.len * viscosity * easedDrop * (0.35 + 0.65 * edgeFade) * scale);
        const stretchRatio = Math.min(1, d.len / 52);
        const neckPinch = 1 - 0.18 * easedDrop * stretchRatio;
        const neckHalf = Math.max(1.3 * scale, d.neck * 0.5 * perspX * neckPinch * scale);
        const bulbGrow = 0.68 + 0.32 * Math.min(1, rawT * 1.45);
        const bulbHalf = Math.max(neckHalf * 1.06, d.bulb * 0.5 * perspX * bulbGrow * scale);
        const shoulderHalf = Math.max(neckHalf * 1.45, d.shoulder * 0.5 * perspX * scale);
        const startY = rimYAt(dx) + baseCollar * 0.72;
        const tipY = startY + dropLen;
        const bulbR = Math.min(bulbHalf * 1.05, dropLen * 0.46);
        const bulbCenterY = tipY - bulbR;
        const skew = (d.skew || 0) * perspX * easedDrop * scale;

        computed.push({
          dx,
          relX,
          perspX,
          rawT,
          easedDrop,
          dropLen,
          neckHalf,
          bulbHalf,
          bulbR,
          shoulderHalf,
          startY,
          tipY,
          bulbCenterY,
          skew,
          leftX: dx - shoulderHalf,
          rightX: dx + shoulderHalf
        });
      }

      computed.sort((p1, p2) => p1.dx - p2.dx);

      // 相邻淋面肩部自然融合成光滑 U 型凹弧，防止路径交叉
      const leftEdge = r.x - 1.2 * scale;
      const rightEdge = r.x + r.w + 1.2 * scale;
      for (let i = 0; i < computed.length; i++) {
        const cur = computed[i];
        cur.leftX = Math.max(leftEdge + 1.5 * scale, cur.leftX);
        cur.rightX = Math.min(rightEdge - 1.5 * scale, cur.rightX);
        if (i > 0) {
          const prev = computed[i - 1];
          const mid = (prev.dx + cur.dx) * 0.5;
          if (prev.rightX > mid - 0.8 * scale) prev.rightX = mid - 0.8 * scale;
          if (cur.leftX < mid + 0.8 * scale) cur.leftX = mid + 0.8 * scale;
        }
      }

      const traceCurtainPath = () => {
        ctx.beginPath();
        ctx.moveTo(rightEdge, r.topY - 0.5 * scale);
        ctx.lineTo(leftEdge, r.topY - 0.5 * scale);
        ctx.lineTo(leftEdge, rimYAt(leftEdge) + baseCollar * 0.82);

        let prevX = leftEdge;
        let prevY = rimYAt(leftEdge) + baseCollar * 0.82;

        computed.forEach((c) => {
          const ly = rimYAt(c.leftX) + baseCollar * 0.78;
          const ry = rimYAt(c.rightX) + baseCollar * 0.78;

          // 与上一条淋面之间的柔润 U 形液面凹弧
          const gapMidX = (prevX + c.leftX) * 0.5;
          const gapDip = Math.min(3.2 * scale, (c.leftX - prevX) * 0.14);
          const gapMidY = rimYAt(gapMidX) + baseCollar * 0.66 - gapDip * 0.35;
          ctx.quadraticCurveTo(gapMidX, gapMidY, c.leftX, ly);

          if (c.dropLen > 3.2 * scale) {
            const availH = Math.max(2 * scale, c.bulbCenterY - Math.max(ly, ry));
            const shoulderDrop = Math.min(9.5 * scale, availH * 0.45);
            const waistY = Math.max(Math.max(ly, ry) + 0.8 * scale, Math.min(c.bulbCenterY - 0.8 * scale, c.startY + c.dropLen * 0.46));
            const leftWaistX = c.dx - c.neckHalf + c.skew * 0.25;
            const rightWaistX = c.dx + c.neckHalf + c.skew * 0.25;
            const leftBulbX = c.dx - c.bulbHalf + c.skew * 0.75;
            const rightBulbX = c.dx + c.bulbHalf + c.skew * 0.75;
            const tipX = c.dx + c.skew;

            // 左侧肩部过渡 → 细腰拉伸 → 水滴左侧弧面
            ctx.bezierCurveTo(
              c.leftX + (leftWaistX - c.leftX) * 0.68,
              ly + shoulderDrop,
              leftWaistX,
              waistY,
              leftBulbX,
              c.bulbCenterY
            );

            // 底部圆润饱满水滴球（表面张力弧）
            ctx.bezierCurveTo(
              leftBulbX - c.bulbHalf * 0.04,
              c.bulbCenterY + c.bulbR * 0.76,
              tipX - c.bulbHalf * 0.56,
              c.tipY,
              tipX,
              c.tipY
            );
            ctx.bezierCurveTo(
              tipX + c.bulbHalf * 0.56,
              c.tipY,
              rightBulbX + c.bulbHalf * 0.04,
              c.bulbCenterY + c.bulbR * 0.76,
              rightBulbX,
              c.bulbCenterY
            );

            // 水滴右侧弧面 → 细腰 → 右侧肩部自然汇入顶缘
            ctx.bezierCurveTo(
              rightWaistX,
              waistY,
              c.rightX - (c.rightX - rightWaistX) * 0.68,
              ry + shoulderDrop,
              c.rightX,
              ry
            );
          } else {
            // 刚刚探出边缘的迷你小浪头
            ctx.quadraticCurveTo(c.dx + c.skew, c.tipY, c.rightX, ry);
          }

          prevX = c.rightX;
          prevY = ry;
        });

        const endY = rimYAt(rightEdge) + baseCollar * 0.82;
        const tailMidX = (prevX + rightEdge) * 0.5;
        ctx.quadraticCurveTo(tailMidX, rimYAt(tailMidX) + baseCollar * 0.68, rightEdge, endY);
        ctx.lineTo(rightEdge, r.topY - 0.5 * scale);
        ctx.closePath();
      };

      ctx.globalAlpha = collarAlpha;

      // 1a. 双层柔和淋面厚度投影（在蛋糕胚侧壁上投下真实的奶油厚度感）
      ctx.save();
      ctx.translate(1.8 * scale, 3.6 * scale);
      traceCurtainPath();
      ctx.fillStyle = 'rgba(14, 8, 5, 0.14)';
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(0.7 * scale, 1.9 * scale);
      traceCurtainPath();
      ctx.fillStyle = 'rgba(18, 10, 6, 0.22)';
      ctx.fill();
      ctx.restore();

      // 1b. 连续淋面主体（5 段真实圆柱明暗光照）
      const bodyGrad = ctx.createLinearGradient(r.x, r.topY, r.x + r.w, r.topY);
      bodyGrad.addColorStop(0, cream.dripShadow);
      bodyGrad.addColorStop(0.16, cream.dripMain);
      bodyGrad.addColorStop(0.38, cream.dripLight || cream.topLight);
      bodyGrad.addColorStop(0.74, cream.dripMain);
      bodyGrad.addColorStop(0.93, cream.dripShadow);
      bodyGrad.addColorStop(1, cream.dripRim || cream.dripShadow);

      traceCurtainPath();
      ctx.fillStyle = bodyGrad;
      ctx.fill();

      // 1c. 裁切在淋面液幕内部：边缘体积阴影 + 卷边高光带 + 每条液滴专属光泽
      ctx.save();
      traceCurtainPath();
      ctx.clip();

      // 前缘卷边受光柔光带（液体越过蛋糕 90° 棱角处的柔和漫反射）
      const glossRgb = cream.glossRgb || '255, 255, 255';
      const rimGlow = ctx.createLinearGradient(r.x, r.topY, r.x + r.w, r.topY);
      rimGlow.addColorStop(0, `rgba(${glossRgb}, 0)`);
      rimGlow.addColorStop(0.24, `rgba(${glossRgb}, ${(0.22 * glossStrength).toFixed(3)})`);
      rimGlow.addColorStop(0.45, `rgba(${glossRgb}, ${(0.28 * glossStrength).toFixed(3)})`);
      rimGlow.addColorStop(0.82, `rgba(${glossRgb}, ${(0.12 * glossStrength).toFixed(3)})`);
      rimGlow.addColorStop(1, `rgba(${glossRgb}, 0)`);
      ctx.strokeStyle = rimGlow;
      ctx.globalAlpha = collarAlpha;
      ctx.lineWidth = 3.8 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.ellipse(r.cx - r.rx * 0.04, r.topY + 1.2 * scale, rimRx * 0.96, rimRy * 0.98, 0, Math.PI * 0.08, Math.PI * 0.92, false);
      ctx.stroke();

      // 逐条绘制真实物理光学体积（顺应左上方主灯方向，完全无硬边贴纸高光）
      computed.forEach((c) => {
        if (c.dropLen < 4.5 * scale) return;
        const tipX = c.dx + c.skew;
        // 越靠近左前侧主光区越受光，左右最外缘背光处自然衰减
        const lightFactor = Math.max(0.18, 1 - Math.abs(c.relX + 0.24) * 0.82);

        // 1) 液滴下沿柔和立体阴翳（从滴腹平缓过渡到滴底，塑造自然垂坠厚度）
        const bellyShade = ctx.createLinearGradient(tipX, c.bulbCenterY - c.bulbR * 0.4, tipX, c.tipY + 0.5 * scale);
        bellyShade.addColorStop(0, 'rgba(0, 0, 0, 0)');
        bellyShade.addColorStop(0.55, 'rgba(0, 0, 0, 0)');
        bellyShade.addColorStop(1, cream.bulbShade || 'rgba(0, 0, 0, 0.16)');
        ctx.globalAlpha = collarAlpha;
        ctx.fillStyle = bellyShade;
        ctx.beginPath();
        ctx.ellipse(tipX, c.bulbCenterY + c.bulbR * 0.16, c.bulbHalf * 1.12, c.bulbR * 1.02, 0, 0, Math.PI * 2);
        ctx.fill();

        // 2) 较长垂流的柔和柱面受光过渡（极低透明度的羽化光带）
        if (c.dropLen > 18 * scale && c.neckHalf > 2.2 * scale) {
          const sheenX1 = c.dx - c.neckHalf * 0.28 + c.skew * 0.2;
          const sheenX2 = tipX - c.bulbHalf * 0.26;
          const sheenAlpha = 0.2 * glossStrength * lightFactor * collarAlpha;
          const sheenGrad = ctx.createLinearGradient(sheenX1, c.startY + 2 * scale, sheenX2, c.bulbCenterY);
          sheenGrad.addColorStop(0, `rgba(${glossRgb}, 0)`);
          sheenGrad.addColorStop(0.45, `rgba(${glossRgb}, ${sheenAlpha.toFixed(3)})`);
          sheenGrad.addColorStop(1, `rgba(${glossRgb}, 0)`);
          ctx.globalAlpha = 1;
          ctx.strokeStyle = sheenGrad;
          ctx.lineWidth = Math.max(1.4 * scale, Math.min(3.4 * scale, c.neckHalf * 0.42));
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(sheenX1, c.startY + 4 * scale);
          ctx.quadraticCurveTo(
            sheenX1 - c.neckHalf * 0.06,
            (c.startY + c.bulbCenterY) * 0.5,
            sheenX2,
            c.bulbCenterY - c.bulbR * 0.15
          );
          ctx.stroke();
        }

        // 3) 滴珠鼓起弧面的羽化缎面柔光（纯径向羽化渐变到 0，彻底消除生硬白斑/圆点感）
        const glowX = tipX - c.bulbHalf * 0.26;
        const glowY = c.bulbCenterY - c.bulbR * 0.22;
        const glowR = Math.max(2.2 * scale, Math.min(c.bulbHalf, c.bulbR) * 0.92);
        const peakAlpha = (cream.id === 'ganache' ? 0.46 : 0.34) * glossStrength * lightFactor * collarAlpha;

        const softSpec = ctx.createRadialGradient(glowX, glowY, 0, glowX, glowY, glowR);
        softSpec.addColorStop(0, `rgba(${glossRgb}, ${peakAlpha.toFixed(3)})`);
        softSpec.addColorStop(0.45, `rgba(${glossRgb}, ${(peakAlpha * 0.42).toFixed(3)})`);
        softSpec.addColorStop(1, `rgba(${glossRgb}, 0)`);
        ctx.globalAlpha = 1;
        ctx.fillStyle = softSpec;
        ctx.beginPath();
        ctx.ellipse(glowX, glowY, glowR * 0.82, glowR * 1.05, -0.22, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.restore();
      ctx.globalAlpha = 1;
    }

    // 2. 顶部厚实光泽奶油淋面（从中心漫开至边缘，无缝盖住淋面顶部接缝）
    const rx = rimRx * (0.24 + easedTop * 0.76);
    const ry = rimRy * (0.3 + easedTop * 0.7);
    const topGrad = ctx.createRadialGradient(r.cx - rx * 0.24, r.topY - ry * 0.28, 2, r.cx, r.topY, rx * 1.06);
    topGrad.addColorStop(0, cream.topLight);
    topGrad.addColorStop(0.64, cream.topMid);
    topGrad.addColorStop(1, cream.topEdge);

    ctx.fillStyle = topGrad;
    ctx.beginPath();
    ctx.ellipse(r.cx, r.topY, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // 顶部柔和镜面高光弧（模拟棚拍柔光灯反射）
    ctx.fillStyle = cream.gloss;
    ctx.globalAlpha = 0.38 * glossStrength * easedTop;
    ctx.beginPath();
    ctx.ellipse(r.cx - rx * 0.26, r.topY - ry * 0.22, rx * 0.42, ry * 0.25, -0.08, 0, Math.PI * 2);
    ctx.fill();

    // 顶部边缘轻微奶油厚度卷边感
    ctx.strokeStyle = cream.gloss;
    ctx.globalAlpha = 0.24 * glossStrength * easedTop;
    ctx.lineWidth = 1.4 * scale;
    ctx.beginPath();
    ctx.ellipse(r.cx, r.topY, rx * 0.96, ry * 0.92, 0, Math.PI * 0.12, Math.PI * 0.88, false);
    ctx.stroke();

    ctx.restore();
  }

  // 完整绘制写实法式高定蛋糕（含可 360° 旋转的滚珠雕花转盘 + 分层 3D 遮挡）
  function drawRealisticCake(ctx, cakeState, sparkPool, cx, plateY, scale = 1, dt = 0.016, timeMs = 0, dustFallPool = null) {
    const rotation = cakeState.rotation || 0;
    ctx.save();

    // 1. 底部台面柔和接触投影
    const standShadow = ctx.createRadialGradient(cx, plateY + 28 * scale, 10, cx, plateY + 28 * scale, 118 * scale);
    standShadow.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
    standShadow.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
    standShadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = standShadow;
    ctx.beginPath();
    ctx.ellipse(cx, plateY + 28 * scale, 118 * scale, 22 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. 写实拉丝香槟金可旋转高脚蛋糕转台 + 骨瓷托盘
    const plateW = 282 * scale;
    const plateRx = plateW / 2;
    const plateRy = 17 * scale;

    const footGrad = ctx.createLinearGradient(cx - 56 * scale, plateY, cx + 56 * scale, plateY);
    footGrad.addColorStop(0, '#7c5b19');
    footGrad.addColorStop(0.35, '#e8ca7a');
    footGrad.addColorStop(0.55, '#fff3cd');
    footGrad.addColorStop(0.85, '#b68a2b');
    footGrad.addColorStop(1, '#6c4d14');

    ctx.fillStyle = footGrad;
    ctx.beginPath();
    ctx.ellipse(cx, plateY + 27 * scale, 54 * scale, 10 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - 10 * scale, plateY + 4 * scale, 20 * scale, 23 * scale);

    // 旋转底座立柱上的转动刻度细环（强化旋转机械阻尼感）
    const footBeads = 12;
    for (let i = 0; i < footBeads; i++) {
      const a = normalizeAngle((Math.PI * 2 * i) / footBeads + rotation);
      const cosA = Math.cos(a);
      if (cosA <= 0) continue;
      const bx = cx + Math.sin(a) * 51 * scale;
      const by = plateY + 27 * scale + cosA * 9.2 * scale;
      ctx.fillStyle = `rgba(255, 245, 208, ${(0.25 + cosA * 0.55).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(bx, by, Math.max(0.8, 2.2 * cosA * scale), 1.4 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 转盘厚实香槟金侧缘（带立体下垂厚度）
    const rimSideGrad = ctx.createLinearGradient(cx - plateRx, plateY, cx + plateRx, plateY);
    rimSideGrad.addColorStop(0, '#6a4d13');
    rimSideGrad.addColorStop(0.25, '#c99f3f');
    rimSideGrad.addColorStop(0.5, '#f6df9d');
    rimSideGrad.addColorStop(0.78, '#a87f24');
    rimSideGrad.addColorStop(1, '#5d420f');
    ctx.fillStyle = rimSideGrad;
    ctx.beginPath();
    ctx.ellipse(cx, plateY + 8 * scale, plateRx, plateRy, 0, 0, Math.PI);
    ctx.lineTo(cx - plateRx, plateY + 4 * scale);
    ctx.ellipse(cx, plateY + 4 * scale, plateRx, plateRy, 0, Math.PI, 0, true);
    ctx.closePath();
    ctx.fill();

    const rimGrad = ctx.createLinearGradient(cx - plateRx, plateY, cx + plateRx, plateY);
    rimGrad.addColorStop(0, '#89661e');
    rimGrad.addColorStop(0.28, '#edd189');
    rimGrad.addColorStop(0.5, '#fff7dc');
    rimGrad.addColorStop(0.75, '#cca03c');
    rimGrad.addColorStop(1, '#7a5916');
    ctx.fillStyle = rimGrad;
    ctx.beginPath();
    ctx.ellipse(cx, plateY + 4 * scale, plateRx, plateRy, 0, 0, Math.PI * 2);
    ctx.fill();

    // 随 rotation 绕盘边 360° 移动的法式浮雕滚珠纹（一眼看出转盘在真实旋转！）
    const beadCount = 28;
    for (let i = 0; i < beadCount; i++) {
      const a = normalizeAngle((Math.PI * 2 * i) / beadCount + rotation);
      const cosA = Math.cos(a);
      if (cosA <= -0.05) continue;
      const sinA = Math.sin(a);
      const bx = cx + sinA * (plateRx - 2.2 * scale);
      const by = plateY + 6.4 * scale + cosA * (plateRy - 0.6 * scale);
      const brx = Math.max(0.8 * scale, 2.7 * cosA * scale);
      const bry = 2.0 * scale;
      const alpha = Math.min(1, Math.max(0, (cosA + 0.05) / 0.25));

      ctx.save();
      ctx.globalAlpha = alpha;
      // 滚珠底影
      ctx.fillStyle = 'rgba(72, 48, 8, 0.55)';
      ctx.beginPath();
      ctx.ellipse(bx, by + 0.9 * scale, brx * 1.05, bry, 0, 0, Math.PI * 2);
      ctx.fill();
      // 滚珠高光珠面
      const beadLight = 0.45 + Math.max(0, 1 - Math.abs(sinA + 0.18)) * 0.55;
      ctx.fillStyle = `rgba(255, 246, 212, ${beadLight.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(bx, by, brx, bry * 0.86, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const porcelain = ctx.createRadialGradient(cx - 24 * scale, plateY - 3 * scale, 8, cx, plateY, plateW * 0.46);
    porcelain.addColorStop(0, '#ffffff');
    porcelain.addColorStop(0.75, '#f4efe4');
    porcelain.addColorStop(1, '#d8ceb9');
    ctx.fillStyle = porcelain;
    ctx.beginPath();
    ctx.ellipse(cx, plateY, plateW * 0.46, 12.5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // 骨瓷托盘边缘 4 枚旋转香槟金菱星印记（随转盘转动）
    const pMarkRx = plateW * 0.435;
    const pMarkRy = 11.4 * scale;
    for (let i = 0; i < 4; i++) {
      const a = normalizeAngle((Math.PI * i) / 2 + rotation);
      const mx = cx + Math.sin(a) * pMarkRx;
      const my = plateY + Math.cos(a) * pMarkRy;
      ctx.fillStyle = 'rgba(184, 144, 52, 0.58)';
      ctx.beginPath();
      ctx.ellipse(mx, my, 2.8 * scale, 1.3 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const rects = getCakeLayerGeometry(cakeState.layers, cx, plateY, scale);
    const settledSprinkles = cakeState.sprinkles || cakeState.goldDust || [];

    // 3. 按从底层到顶层顺序渲染：蛋糕胚 → 360° 淋面 → 该层撒粉 → 该层水果（实现真实 3D 层间前后遮挡！）
    rects.forEach((r) => {
      // 该层与下方表面的接触阴影（Contact Shadow）
      ctx.fillStyle = 'rgba(18, 10, 6, 0.32)';
      ctx.beginPath();
      ctx.ellipse(r.cx, r.bottomY + 3 * scale, r.rx * 1.01, r.ry * 0.96, 0, 0, Math.PI * 2);
      ctx.fill();

      // 真实圆柱体积光影渐变（5 段光照）
      const sideGrad = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y);
      sideGrad.addColorStop(0, r.layer.dark);
      sideGrad.addColorStop(0.18, r.layer.mid);
      sideGrad.addColorStop(0.42, r.layer.light);
      sideGrad.addColorStop(0.78, r.layer.mid);
      sideGrad.addColorStop(0.94, r.layer.dark);
      sideGrad.addColorStop(1, r.layer.rim);

      ctx.fillStyle = sideGrad;
      ctx.beginPath();
      ctx.moveTo(r.x, r.topY);
      ctx.lineTo(r.x, r.bottomY);
      ctx.ellipse(r.cx, r.bottomY, r.rx, r.ry, 0, Math.PI, 0, true);
      ctx.lineTo(r.x + r.w, r.topY);
      ctx.closePath();
      ctx.fill();

      // 极其细腻真实的烘焙海绵微孔肌理（绑定 360° 圆柱角度，随转盘立体旋转）
      ctx.fillStyle = r.layer.crumb;
      for (let i = 0; i < 48; i++) {
        const baseAngle = ((i * 2.39996 + r.idx * 1.13) % (Math.PI * 2)) - Math.PI;
        const a = normalizeAngle(baseAngle + rotation);
        const cosA = Math.cos(a);
        if (cosA <= 0.1) continue;
        const px = r.cx + Math.sin(a) * (r.rx - 5 * scale);
        const yFrac = ((i * 37 + r.idx * 19) % 100) / 100;
        const py = r.topY + cosA * r.ry + (8 * scale) + yFrac * Math.max(8, r.h - 14 * scale);
        const pr = (0.8 + (i % 2) * 0.5) * scale;
        ctx.beginPath();
        ctx.ellipse(px, py, pr * cosA, pr, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // 顶面烤色渐变
      const topGrad = ctx.createRadialGradient(r.cx - r.rx * 0.2, r.topY - r.ry * 0.2, 4, r.cx, r.topY, r.rx);
      topGrad.addColorStop(0, r.layer.topCenter);
      topGrad.addColorStop(0.8, r.layer.mid);
      topGrad.addColorStop(1, r.layer.topEdge);
      ctx.fillStyle = topGrad;
      ctx.beginPath();
      ctx.ellipse(r.cx, r.topY, r.rx, r.ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // 叠加该层的 360° 写实流淌淋面奶油
      if (cakeState.cream) {
        drawFlowingGlazeOnLayer(ctx, r, cakeState.cream, cakeState.creamFlow, scale, cakeState.dripVariant || 0, rotation);
      }

      // 绘制附着在该层的撒粉/糖豆（顶面与可见前侧壁）
      drawLayerSprinkles(ctx, settledSprinkles, r.idx, rects, scale, timeMs, rotation);

      // 绘制附着在该层的写实水果（按从后到前 depth 排序，侧壁转到背面自动隐去）
      const layerFruits = [];
      for (let i = 0; i < cakeState.fruits.length; i++) {
        const f = cakeState.fruits[i];
        const fLayer = typeof f.layerIdx === 'number' ? f.layerIdx : 0;
        if (fLayer !== r.idx) continue;
        const proj = projectSurfaceItem(f, rects, scale, rotation);
        if (!proj || !proj.visible) continue;
        layerFruits.push({ f, proj });
      }
      layerFruits.sort((a, b) => a.proj.depth - b.proj.depth);
      layerFruits.forEach(({ f, proj }) => {
        drawRealisticFruit(ctx, f.id, proj.x, proj.y, scale, f.rot || 0, f.surface, proj.curve, proj.alpha);
      });
    });

    // 4. 正在飘落过程中的撒粉 / 糖豆粒子
    updateAndDrawFallingSprinkles(ctx, settledSprinkles, dustFallPool, rects, scale, dt, timeMs, rotation);

    // 5. 写实物理仙女棒与飞溅火星（随蛋糕顶面 3D 旋转）
    updateAndDrawSparklers(ctx, cakeState.sparklers, sparkPool, rects, cx, plateY, scale, dt, timeMs, rotation);

    ctx.restore();
  }

  /* =========================================================
     7. Day 07 玩法：写实法式 DIY 跨年蛋糕工坊 (cake)
     ========================================================= */
  function renderCakeWorkshop(container, box, helpers) {
    const W = 540;
    const H = 310;
    const CX = W / 2;
    const PLATE_Y = 250;

    const cakeState = {
      step: 1,
      layers: [],
      cream: null,
      creamFlow: 0, // 0 -> 1 丝滑流淌动画进度
      dripVariant: 0,
      fruits: [],
      sprinkles: [],
      sparklers: [],
      rotation: 0,
      rotVelocity: 0
    };

    const sparkPool = [];
    const dustFallPool = [];
    let selectedFruit = CAKE_FRUITS[0];
    let isDustBrushing = false;
    let lastDustBrushPos = null;
    let isPointerDownCanvas = false;
    let isTurntableRotating = false;
    let canvasDownStartX = 0;
    let canvasDownStartY = 0;
    let canvasLastClientX = 0;
    let canvasDownPos = null;
    let hasRotatedOnce = false;
    let rafId = null;
    let lastTs = 0;
    let dragGhost = null;

    const wrap = document.createElement('div');
    wrap.className = 'cake-studio';
    wrap.innerHTML = `
      <div class="cake-stepper" id="cake-stepper">
        <div class="cake-step-pill is-active" data-step="1">① 蛋糕胚</div>
        <div class="cake-step-pill" data-step="2">② 淋面奶油</div>
        <div class="cake-step-pill" data-step="3">③ 水果点缀</div>
        <div class="cake-step-pill" data-step="4">④ 插仙女棒</div>
      </div>
      <div class="cake-tip-bar" id="cake-tip-bar">把喜欢的蛋糕胚拖到蛋糕盘上（最多可叠 2 层）</div>
      <div class="cake-stage-box" id="cake-stage-box">
        <canvas id="cake-canvas"></canvas>
        <div class="cake-turntable-hint" id="cake-turntable-hint">⇄ 左右拖拽转盘可 360° 旋转蛋糕</div>
      </div>
      <div class="cake-tray" id="cake-tray"></div>
      <div class="cake-actions-row">
        <button type="button" class="flip-hint-btn" id="cake-prev-btn">← 上一步</button>
        <button type="button" class="flip-hint-btn" id="cake-reset-btn">重做蛋糕</button>
        <button type="button" class="gold-action-btn" id="cake-next-btn" disabled>下一步：淋面奶油 →</button>
      </div>
    `;

    container.appendChild(wrap);

    const canvas = wrap.querySelector('#cake-canvas');
    const ctx = canvas.getContext('2d');
    const tipBar = wrap.querySelector('#cake-tip-bar');
    const turntableHint = wrap.querySelector('#cake-turntable-hint');
    const trayEl = wrap.querySelector('#cake-tray');
    const prevBtn = wrap.querySelector('#cake-prev-btn');
    const nextBtn = wrap.querySelector('#cake-next-btn');
    const resetBtn = wrap.querySelector('#cake-reset-btn');
    const stepperEl = wrap.querySelector('#cake-stepper');

    canvas.width = W;
    canvas.height = H;

    function clientToCanvas(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((clientX - rect.left) / rect.width) * W,
        y: ((clientY - rect.top) / rect.height) * H,
        inside:
          clientX >= rect.left &&
          clientX <= rect.right &&
          clientY >= rect.top &&
          clientY <= rect.bottom
      };
    }

    function addBaseLayer(base) {
      if (cakeState.layers.length >= 2) {
        helpers && helpers.toast && helpers.toast('已叠好双层蛋糕胚，可以进入下一步浇淋奶油啦');
        return;
      }
      cakeState.layers.push({ ...base });
      global.SoundFX && global.SoundFX.playCatch('star');
      burstGoldConfetti(window.innerWidth / 2, window.innerHeight * 0.45, 18);
      updateStepUI();
    }

    function selectCream(cr) {
      // 每次重新淋面轮换一组自然粗细分布，保留真实手工浇淋的随机美感
      cakeState.dripVariant = cakeState.cream ? (cakeState.dripVariant + 1) % DRIP_VARIANTS.length : 0;
      cakeState.cream = { ...cr };
      cakeState.creamFlow = 0.02; // 触发丝滑垂流动画
      global.SoundFX && global.SoundFX.playSparkle();
      updateStepUI();
    }

    const MAX_SPRINKLES = 900;

    function flushFallingDust() {
      while (dustFallPool.length) {
        const p = dustFallPool.pop();
        if (cakeState.sprinkles.length < MAX_SPRINKLES) {
          cakeState.sprinkles.push(p.grain);
        }
      }
    }

    // 在指定落点轻盈洒下金粉 / 白色糖粉 / 彩色糖豆
    function sprinkleAt(x, y, typeId, opts = {}) {
      const rects = getCakeLayerGeometry(cakeState.layers, CX, PLATE_Y, 1);
      if (!rects.length) return false;

      const isSugar = typeId === 'sugardust';
      const isPearl = typeId === 'sprinkles';
      const kind = isSugar ? 'sugar' : isPearl ? 'pearl' : 'gold';

      const spreadX = opts.spreadX || (isPearl ? 48 : 44);
      const spreadY = opts.spreadY || (isPearl ? 22 : 20);
      const count = opts.count || (isPearl ? 22 : isSugar ? 56 : 42);
      let added = 0;

      const room = MAX_SPRINKLES - (cakeState.sprinkles.length + dustFallPool.length);
      if (room < count && cakeState.sprinkles.length > count) {
        cakeState.sprinkles.splice(0, count - Math.max(0, room));
      }

      for (let i = 0; i < count * 2.2 && added < count; i++) {
        const rNorm = Math.pow(Math.random(), isPearl ? 0.62 : 0.72);
        const angle = Math.random() * Math.PI * 2;
        const gx = x + Math.cos(angle) * spreadX * rNorm;
        const gy = y + Math.sin(angle) * spreadY * rNorm;

        const hit = resolveGoldDustPoint(gx, gy, rects, cakeState.rotation);
        if (!hit) continue;

        let grain;
        if (isSugar) {
          const isMist = Math.random() < 0.24;
          const isFlake = !isMist && Math.random() < 0.25;
          grain = {
            kind: 'sugar',
            surface: hit.surface,
            layerIdx: hit.layerIdx,
            localAngle: hit.localAngle,
            rad: hit.rad,
            hOffset: hit.hOffset,
            curve: hit.curve,
            r: isMist ? 3.2 + Math.random() * 3.8 : 0.6 + Math.random() * 1.15,
            color: SUGAR_DUST_PALETTE[Math.floor(Math.random() * SUGAR_DUST_PALETTE.length)],
            alpha: isMist ? 0.55 + Math.random() * 0.35 : 0.62 + Math.random() * 0.36,
            rot: Math.random() * Math.PI,
            isMist,
            isFlake
          };
        } else if (isPearl) {
          const pColor = PEARL_SPRINKLE_PALETTE[Math.floor(Math.random() * PEARL_SPRINKLE_PALETTE.length)];
          grain = {
            kind: 'pearl',
            surface: hit.surface,
            layerIdx: hit.layerIdx,
            localAngle: hit.localAngle,
            rad: hit.rad,
            hOffset: hit.hOffset,
            curve: hit.curve,
            r: 1.85 + Math.random() * 1.25,
            light: pColor.light,
            mid: pColor.mid,
            dark: pColor.dark,
            alpha: 0.96
          };
        } else {
          const isFlake = Math.random() < 0.18;
          grain = {
            kind: 'gold',
            surface: hit.surface,
            layerIdx: hit.layerIdx,
            localAngle: hit.localAngle,
            rad: hit.rad,
            hOffset: hit.hOffset,
            curve: hit.curve,
            r: isFlake ? 1.45 + Math.random() * 1.05 : 0.8 + Math.random() * 1.1,
            color: GOLD_DUST_PALETTE[Math.floor(Math.random() * GOLD_DUST_PALETTE.length)],
            alpha: 0.62 + Math.random() * 0.36,
            phase: Math.random() * Math.PI * 2,
            rot: Math.random() * Math.PI,
            isFlake,
            twinkle: Math.random() < 0.18
          };
        }

        const dropH = (opts.dropHeight || (isPearl ? 42 : 34)) + Math.random() * 24;
        dustFallPool.push({
          grain,
          startOffsetX: (Math.random() - 0.5) * (isPearl ? 10 : 16),
          dropHeight: dropH,
          swayAmp: isPearl ? 0.8 + Math.random() * 1.4 : isSugar ? 3.2 + Math.random() * 5.2 : 2 + Math.random() * 4.5,
          swayPhase: Math.random() * Math.PI * 2,
          progress: 0,
          duration: isPearl ? 0.2 + Math.random() * 0.18 : isSugar ? 0.38 + Math.random() * 0.42 : 0.28 + Math.random() * 0.34
        });
        added++;
      }

      if (added > 0) {
        if (!opts.silent) {
          global.SoundFX && (isPearl ? global.SoundFX.playCatch('bonus') : global.SoundFX.playSparkle());
          updateStepUI();
        }
        return true;
      }

      if (!opts.silent) {
        const label = isSugar ? '糖粉' : isPearl ? '糖豆' : '金粉';
        helpers && helpers.toast && helpers.toast(`请在蛋糕顶部或侧边撒${label}哦 ✨`);
      }
      return false;
    }

    // 直接点击「撒金粉 / 撒糖粉 / 撒糖豆」按钮时，均匀洒向蛋糕顶面与上缘
    function sprinkleQuick(typeId) {
      const rects = getCakeLayerGeometry(cakeState.layers, CX, PLATE_Y, 1);
      if (!rects.length) return;
      const topR = rects[rects.length - 1];
      const isPearl = typeId === 'sprinkles';
      const isSugar = typeId === 'sugardust';

      let any = sprinkleAt(topR.cx, topR.topY + 4, typeId, {
        spreadX: topR.rx * 0.88,
        spreadY: topR.ry * 1.65,
        count: isPearl ? 28 : isSugar ? 76 : 62,
        dropHeight: isPearl ? 48 : 42,
        silent: true
      });
      if (rects.length > 1) {
        const baseR = rects[0];
        const lowerAny = sprinkleAt(baseR.cx, baseR.topY + 12, typeId, {
          spreadX: baseR.rx * 0.9,
          spreadY: 22,
          count: isPearl ? 16 : isSugar ? 42 : 34,
          dropHeight: 38,
          silent: true
        });
        any = any || lowerAny;
      }
      if (any) {
        global.SoundFX && (isPearl ? global.SoundFX.playCatch('bonus') : global.SoundFX.playSparkle());
        updateStepUI();
      }
    }

    function placeFruitAt(x, y, fruit) {
      if (SPRINKLE_TYPES.has(fruit.id)) {
        sprinkleAt(x, y, fruit.id);
        return;
      }
      const placement = resolveFruitPlacement(x, y, cakeState.layers, CX, PLATE_Y, cakeState.rotation);
      if (!placement) {
        helpers && helpers.toast && helpers.toast('水果只能放在蛋糕的顶部或侧边哦');
        return;
      }
      cakeState.fruits.push({
        id: fruit.id,
        surface: placement.surface,
        layerIdx: placement.layerIdx,
        localAngle: placement.localAngle,
        rad: placement.rad,
        hOffset: placement.hOffset,
        curve: placement.curve,
        rot: (Math.random() - 0.5) * 0.25
      });
      global.SoundFX && global.SoundFX.playCatch('bonus');
      updateStepUI();
    }

    // 快捷点击水果时，自动精准摆放在蛋糕顶面或侧边的合理位置
    function placeFruitQuick(fruit) {
      if (SPRINKLE_TYPES.has(fruit.id)) {
        sprinkleQuick(fruit.id);
        return;
      }
      const rects = getCakeLayerGeometry(cakeState.layers, CX, PLATE_Y, 1);
      if (!rects.length) return;
      const topR = rects[rects.length - 1];
      const count = cakeState.fruits.length;
      const onTop = count % 3 !== 2;
      if (onTop) {
        const angle = count * 1.15;
        const rx = Math.cos(angle) * (topR.rx * 0.62);
        const ry = Math.sin(angle) * (topR.ry * 0.52);
        placeFruitAt(topR.cx + rx, topR.topY + ry, fruit);
      } else {
        const targetR = rects[0];
        const rx = (Math.random() - 0.5) * (targetR.w - 36);
        const ry = targetR.topY + 26 + Math.random() * (targetR.h - 42);
        placeFruitAt(targetR.cx + rx, ry, fruit);
      }
    }

    function addSparklerAt(x, y) {
      if (cakeState.sparklers.length >= 3) {
        helpers && helpers.toast && helpers.toast('3 根仙女棒已点燃，快去仰望四尺玉烟花吧 🎆');
        return;
      }
      const rects = getCakeLayerGeometry(cakeState.layers, CX, PLATE_Y, 1);
      const topRect = rects[rects.length - 1];
      const layerIdx = Math.max(0, rects.length - 1);
      const halfSpan = topRect ? topRect.rx * 0.64 : 52;
      const targetX =
        typeof x === 'number'
          ? Math.max(CX - halfSpan, Math.min(CX + halfSpan, x))
          : CX + (cakeState.sparklers.length === 0 ? 0 : cakeState.sparklers.length === 1 ? -34 : 34);
      const targetY =
        topRect && typeof y === 'number'
          ? Math.max(topRect.topY - topRect.ry * 0.55, Math.min(topRect.topY + topRect.ry * 0.55, y))
          : topRect
            ? topRect.topY + (cakeState.sparklers.length === 0 ? 0 : 2)
            : PLATE_Y - 80;

      const dxNorm = topRect ? (targetX - topRect.cx) / topRect.rx : 0;
      const dyNorm = topRect ? (targetY - topRect.topY) / topRect.ry : 0;
      const rad = Math.min(0.68, Math.hypot(dxNorm, dyNorm));
      const screenAngle = rad < 0.02 ? 0 : Math.atan2(dxNorm, dyNorm);

      cakeState.sparklers.push({
        layerIdx,
        localAngle: normalizeAngle(screenAngle - cakeState.rotation),
        rad,
        lit: true
      });
      global.SoundFX && global.SoundFX.playSparklerFizz();
      updateStepUI();
    }

    // 生成真实的拖拽随行装饰视觉元素（直接呈现装饰本体，不显示文字胶囊）
    function createDragGhostVisual(payload) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (payload.kind === 'fruit' && payload.item) {
        if (!SPRINKLE_TYPES.has(payload.item.id)) {
          // 实心水果：直接用写实 Canvas 绘制器渲染 1:1 本体
          const size = 56;
          const c = document.createElement('canvas');
          c.width = size * dpr;
          c.height = size * dpr;
          c.style.width = `${size}px`;
          c.style.height = `${size}px`;
          const gctx = c.getContext('2d');
          gctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          drawRealisticFruit(gctx, payload.item.id, size / 2, size / 2, 1.38, 0, 'top', 0);
          return c;
        }
        // 撒金粉 / 撒糖粉 / 撒糖豆：渲染放大版真实撒粉视觉图标
        const wrapSvg = document.createElement('div');
        wrapSvg.innerHTML = payload.item.svg.replace(/width="22"\s+height="22"/, 'width="46" height="46"');
        return wrapSvg.firstElementChild || wrapSvg;
      }

      if (payload.kind === 'base' && payload.item) {
        // 蛋糕胚：渲染迷你 3D 圆柱蛋糕胚本体
        const w = 84;
        const h = 54;
        const c = document.createElement('canvas');
        c.width = w * dpr;
        c.height = h * dpr;
        c.style.width = `${w}px`;
        c.style.height = `${h}px`;
        const gctx = c.getContext('2d');
        gctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const base = payload.item;
        const cx = w / 2;
        const rx = 34;
        const ry = 8.5;
        const topY = 14;
        const bottomY = 39;

        const sideGrad = gctx.createLinearGradient(cx - rx, topY, cx + rx, topY);
        sideGrad.addColorStop(0, base.dark);
        sideGrad.addColorStop(0.22, base.mid);
        sideGrad.addColorStop(0.45, base.light);
        sideGrad.addColorStop(0.8, base.mid);
        sideGrad.addColorStop(1, base.dark);

        gctx.fillStyle = sideGrad;
        gctx.beginPath();
        gctx.moveTo(cx - rx, topY);
        gctx.lineTo(cx - rx, bottomY);
        gctx.ellipse(cx, bottomY, rx, ry, 0, Math.PI, 0, true);
        gctx.lineTo(cx + rx, topY);
        gctx.closePath();
        gctx.fill();

        const topGrad = gctx.createRadialGradient(cx - 6, topY - 2, 2, cx, topY, rx);
        topGrad.addColorStop(0, base.topCenter);
        topGrad.addColorStop(0.8, base.mid);
        topGrad.addColorStop(1, base.topEdge);
        gctx.fillStyle = topGrad;
        gctx.beginPath();
        gctx.ellipse(cx, topY, rx, ry, 0, 0, Math.PI * 2);
        gctx.fill();
        return c;
      }

      // 仙女棒：渲染放大版真实仙女棒本体
      const sparkHolder = document.createElement('div');
      sparkHolder.innerHTML = `<svg viewBox="0 0 40 40" width="52" height="52"><line x1="10" y1="35" x2="26" y2="12" stroke="#9aa1ad" stroke-width="2.2" stroke-linecap="round"/><line x1="19" y1="22" x2="26" y2="12" stroke="#6c645c" stroke-width="4.4" stroke-linecap="round"/><circle cx="27" cy="11" r="7.5" fill="#ffd978" opacity="0.28"/><circle cx="27" cy="11" r="3.2" fill="#fff9df"/><path d="M27 3 L27 19 M19 11 L35 11 M21.5 5.5 L32.5 16.5 M32.5 5.5 L21.5 16.5" stroke="#f7ca59" stroke-width="1.5" stroke-linecap="round"/></svg>`;
      return sparkHolder.firstElementChild;
    }

    function startChipDrag(e, payload, onClickFallback) {
      e.preventDefault();
      const startX = e.clientX;
      const startY = e.clientY;
      let moved = false;

      const ghost = document.createElement('div');
      ghost.className = 'cake-drag-ghost';
      const visualEl = createDragGhostVisual(payload);
      if (visualEl) ghost.appendChild(visualEl);
      ghost.style.left = `${startX}px`;
      ghost.style.top = `${startY}px`;
      ghost.style.display = 'none';
      document.body.appendChild(ghost);
      dragGhost = ghost;

      const onMove = (mv) => {
        if (Math.hypot(mv.clientX - startX, mv.clientY - startY) > 6) {
          moved = true;
          ghost.style.display = 'flex';
          ghost.style.left = `${mv.clientX}px`;
          ghost.style.top = `${mv.clientY}px`;
        }
      };

      const onUp = (up) => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        if (ghost.parentNode) ghost.parentNode.removeChild(ghost);
        dragGhost = null;

        if (!moved) {
          onClickFallback && onClickFallback();
          return;
        }

        const pos = clientToCanvas(up.clientX, up.clientY);
        if (!pos.inside) return;

        if (payload.kind === 'base') addBaseLayer(payload.item);
        else if (payload.kind === 'fruit') placeFruitAt(pos.x, pos.y, payload.item);
        else if (payload.kind === 'sparkler') addSparklerAt(pos.x, pos.y);
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    }

    function renderTray() {
      trayEl.innerHTML = '';

      if (cakeState.step === 1) {
        CAKE_BASES.forEach((base) => {
          const chip = document.createElement('div');
          chip.className = 'cake-item-chip';
          chip.innerHTML = `<span class="chip-swatch" style="background:${base.mid}"></span><span>${base.name}</span>`;
          chip.addEventListener('pointerdown', (e) =>
            startChipDrag(e, { kind: 'base', item: base }, () => addBaseLayer(base))
          );
          trayEl.appendChild(chip);
        });
      } else if (cakeState.step === 2) {
        CAKE_CREAMS.forEach((cr) => {
          const chip = document.createElement('div');
          chip.className = `cake-item-chip ${cakeState.cream && cakeState.cream.id === cr.id ? 'is-selected' : ''}`;
          chip.innerHTML = `<span class="chip-swatch" style="background:${cr.topMid}"></span><span>${cr.name}</span>`;
          chip.addEventListener('click', () => selectCream(cr));
          trayEl.appendChild(chip);
        });
      } else if (cakeState.step === 3) {
        CAKE_FRUITS.forEach((fr) => {
          const chip = document.createElement('div');
          chip.className = `cake-item-chip ${selectedFruit.id === fr.id ? 'is-selected' : ''}`;
          chip.innerHTML = `<span class="chip-svg-icon">${fr.svg}</span><span>${fr.name}</span>`;
          chip.addEventListener('pointerdown', (e) => {
            selectedFruit = fr;
            updateStepUI();
            startChipDrag(e, { kind: 'fruit', item: fr }, () => placeFruitQuick(fr));
          });
          trayEl.appendChild(chip);
        });
      } else if (cakeState.step === 4) {
        const sparkSvg = `<svg viewBox="0 0 28 28" width="22" height="22"><line x1="7" y1="24" x2="18" y2="8" stroke="#9aa1ad" stroke-width="1.8" stroke-linecap="round"/><line x1="13" y1="15" x2="18" y2="8" stroke="#6c645c" stroke-width="3.4" stroke-linecap="round"/><circle cx="18.5" cy="7.5" r="2.8" fill="#fff5cc"/><path d="M18.5 2 L18.5 13 M13 7.5 L24 7.5 M14.5 3.5 L22.5 11.5 M22.5 3.5 L14.5 11.5" stroke="#f7ca59" stroke-width="1.2"/></svg>`;
        const chip = document.createElement('div');
        chip.className = 'cake-item-chip is-selected';
        chip.innerHTML = `<span class="chip-svg-icon">${sparkSvg}</span><span>仙女棒（已插 ${cakeState.sparklers.length}/3 根）</span>`;
        chip.addEventListener('pointerdown', (e) =>
          startChipDrag(e, { kind: 'sparkler' }, () => addSparklerAt())
        );
        trayEl.appendChild(chip);
      }
    }

    function updateStepUI() {
      const pills = stepperEl.querySelectorAll('.cake-step-pill');
      pills.forEach((p) => {
        const s = Number(p.dataset.step);
        p.classList.toggle('is-active', s === cakeState.step);
        p.classList.toggle('is-done', s < cakeState.step);
      });

      prevBtn.style.visibility = cakeState.step > 1 ? 'visible' : 'hidden';

      if (cakeState.step === 1) {
        tipBar.textContent =
          cakeState.layers.length === 0
            ? '第一步：把喜欢的蛋糕胚拖到蛋糕盘上（或直接点击）'
            : cakeState.layers.length === 1
              ? '已放好 1 层蛋糕胚，可再叠加 1 层或直接进入下一步'
              : '双层蛋糕胚已就位，点击下一步选择淋面奶油 →';
        nextBtn.textContent = '下一步：淋面奶油 →';
        nextBtn.disabled = cakeState.layers.length === 0;
      } else if (cakeState.step === 2) {
        tipBar.textContent = !cakeState.cream
          ? '第二步：点击选择一种奶油口味，看它从顶部丝滑流淌而下'
          : `已浇淋「${cakeState.cream.name}」，可随时点击切换其他口味或进入下一步`;
        nextBtn.textContent = '下一步：点缀水果 →';
        nextBtn.disabled = !cakeState.cream;
      } else if (cakeState.step === 3) {
        const allSprinkles = cakeState.sprinkles.concat(dustFallPool.map((p) => p.grain));
        const hasGold = allSprinkles.some((g) => g.kind === 'gold');
        const hasSugar = allSprinkles.some((g) => g.kind === 'sugar');
        const hasPearl = allSprinkles.some((g) => g.kind === 'pearl');

        if (SPRINKLE_TYPES.has(selectedFruit.id)) {
          const hintMap = {
            golddust: '已选中「撒金粉」：点击按钮，或在蛋糕顶部/侧边轻扫、轻点洒下细闪金粉 ✨',
            sugardust: '已选中「撒糖粉」：点击按钮，或在蛋糕顶部/侧边轻扫、轻点筛下细腻白糖粉 ❄️',
            sprinkles: '已选中「撒糖豆」：点击按钮，或在蛋糕顶部/侧边轻扫、轻点洒下晶莹彩珠 ✨'
          };
          tipBar.textContent = hintMap[selectedFruit.id];
        } else if (cakeState.fruits.length === 0 && allSprinkles.length === 0) {
          tipBar.textContent = '第三步：将水果拖到蛋糕的顶部或侧边，也可以撒金粉、白糖粉或彩色糖豆';
        } else {
          const parts = [];
          if (cakeState.fruits.length > 0) parts.push(`${cakeState.fruits.length} 个水果`);
          if (hasGold) parts.push('金粉');
          if (hasSugar) parts.push('糖粉');
          if (hasPearl) parts.push('彩珠糖豆');
          tipBar.textContent = `已点缀 ${parts.join(' + ')}，满意后去插仙女棒 →`;
        }
        nextBtn.textContent = '下一步：插仙女棒 →';
        nextBtn.disabled = false;
      } else {
        tipBar.textContent =
          cakeState.sparklers.length === 0
            ? '最后一步：拖动或点击「仙女棒」插到蛋糕顶上点亮它'
            : '仙女棒已点燃！许个新年愿望，准备仰望盛大的四尺玉烟花 ✨';
        nextBtn.textContent = '🎆 做好啦！仰望四尺玉跨年烟花 🎆';
        nextBtn.disabled = cakeState.sparklers.length === 0;
      }

      renderTray();
    }

    function isTurntableZone(pos) {
      // 转盘盘面、高脚座区域及蛋糕左右外侧区域均优先触发转盘拖拽旋转
      if (pos.y >= PLATE_Y - 22) return true;
      const rects = getCakeLayerGeometry(cakeState.layers, CX, PLATE_Y, 1);
      if (!rects.length) return true;
      return !resolveGoldDustPoint(pos.x, pos.y, rects, cakeState.rotation);
    }

    const onCanvasHover = (e) => {
      if (isTurntableRotating) return;
      const pos = clientToCanvas(e.clientX, e.clientY);
      const canGrab =
        pos.inside &&
        (cakeState.step === 1 ||
          cakeState.step === 2 ||
          isTurntableZone(pos) ||
          (cakeState.step === 3 && !SPRINKLE_TYPES.has(selectedFruit.id)) ||
          cakeState.step === 4);
      canvas.classList.toggle('is-turntable-hover', canGrab);
    };

    const onCanvasDown = (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      const pos = clientToCanvas(e.clientX, e.clientY);
      if (!pos.inside) return;

      // 在 Step 3 且选中「撒粉/糖豆」并点在蛋糕表面时，直接进入流畅涂抹撒粉模式
      if (cakeState.step === 3 && SPRINKLE_TYPES.has(selectedFruit.id) && !isTurntableZone(pos)) {
        isDustBrushing = true;
        lastDustBrushPos = { x: pos.x, y: pos.y };
        const isPearl = selectedFruit.id === 'sprinkles';
        const isSugar = selectedFruit.id === 'sugardust';
        sprinkleAt(pos.x, pos.y, selectedFruit.id, {
          spreadX: isPearl ? 36 : 34,
          spreadY: 16,
          count: isPearl ? 14 : isSugar ? 42 : 32,
          dropHeight: 28
        });
        return;
      }

      // 其余情况（拖转盘、或画布左右滑动）均支持拖拽 360° 旋转转盘，轻点则照常摆放装饰
      isPointerDownCanvas = true;
      isTurntableRotating = false;
      canvasDownStartX = e.clientX;
      canvasDownStartY = e.clientY;
      canvasLastClientX = e.clientX;
      canvasDownPos = pos;
      cakeState.rotVelocity = 0;
    };

    const onCanvasMove = (e) => {
      if (isDustBrushing && cakeState.step === 3 && SPRINKLE_TYPES.has(selectedFruit.id)) {
        const pos = clientToCanvas(e.clientX, e.clientY);
        if (!pos.inside) return;
        const isPearl = selectedFruit.id === 'sprinkles';
        const isSugar = selectedFruit.id === 'sugardust';
        const minStep = isPearl ? 18 : 12;
        if (lastDustBrushPos && Math.hypot(pos.x - lastDustBrushPos.x, pos.y - lastDustBrushPos.y) < minStep) return;
        lastDustBrushPos = { x: pos.x, y: pos.y };
        sprinkleAt(pos.x, pos.y, selectedFruit.id, {
          spreadX: isPearl ? 28 : 26,
          spreadY: 13,
          count: isPearl ? 6 : isSugar ? 18 : 14,
          dropHeight: 22,
          silent: true
        });
        return;
      }

      if (!isPointerDownCanvas) return;

      const totalDx = e.clientX - canvasDownStartX;
      const totalDy = e.clientY - canvasDownStartY;
      if (!isTurntableRotating && Math.hypot(totalDx, totalDy) > 5) {
        isTurntableRotating = true;
        canvas.classList.add('is-turntable-dragging');
        if (!hasRotatedOnce) {
          hasRotatedOnce = true;
          turntableHint && turntableHint.classList.add('is-faded');
        }
      }

      if (isTurntableRotating) {
        const dx = e.clientX - canvasLastClientX;
        canvasLastClientX = e.clientX;
        const deltaRad = dx * 0.0115;
        cakeState.rotation = normalizeAngle(cakeState.rotation + deltaRad);
        cakeState.rotVelocity = deltaRad;
      }
    };

    const onCanvasUp = () => {
      if (isDustBrushing) {
        isDustBrushing = false;
        lastDustBrushPos = null;
        updateStepUI();
      }

      if (isPointerDownCanvas) {
        const wasRotating = isTurntableRotating;
        const clickPos = canvasDownPos;
        isPointerDownCanvas = false;
        isTurntableRotating = false;
        canvasDownPos = null;
        canvas.classList.remove('is-turntable-dragging');

        // 未触发拖拽旋转时，按原本的点击交互在蛋糕上放置水果或仙女棒
        if (!wasRotating && clickPos) {
          if (cakeState.step === 3 && !SPRINKLE_TYPES.has(selectedFruit.id)) {
            placeFruitAt(clickPos.x, clickPos.y, selectedFruit);
          } else if (cakeState.step === 4) {
            addSparklerAt(clickPos.x, clickPos.y);
          }
        }
      }
    };

    canvas.addEventListener('pointerdown', onCanvasDown);
    canvas.addEventListener('pointermove', onCanvasHover);
    window.addEventListener('pointermove', onCanvasMove);
    window.addEventListener('pointerup', onCanvasUp);
    window.addEventListener('pointercancel', onCanvasUp);

    prevBtn.addEventListener('click', () => {
      if (cakeState.step > 1) {
        cakeState.step--;
        updateStepUI();
      }
    });

    resetBtn.addEventListener('click', () => {
      cakeState.step = 1;
      cakeState.layers = [];
      cakeState.cream = null;
      cakeState.creamFlow = 0;
      cakeState.dripVariant = 0;
      cakeState.fruits = [];
      cakeState.sprinkles = [];
      cakeState.sparklers = [];
      cakeState.rotation = 0;
      cakeState.rotVelocity = 0;
      sparkPool.length = 0;
      dustFallPool.length = 0;
      updateStepUI();
    });

    nextBtn.addEventListener('click', () => {
      if (cakeState.step < 4) {
        flushFallingDust();
        cakeState.step++;
        global.SoundFX && global.SoundFX.playSparkle();
        updateStepUI();
      } else {
        flushFallingDust();
        const snapshot = {
          layers: cakeState.layers.map((l) => ({ ...l })),
          cream: cakeState.cream ? { ...cakeState.cream } : null,
          creamFlow: 1,
          dripVariant: cakeState.dripVariant,
          fruits: cakeState.fruits.map((f) => ({ ...f })),
          sprinkles: cakeState.sprinkles.map((g) => ({ ...g })),
          sparklers: cakeState.sparklers.map((s) => ({ ...s })),
          rotation: cakeState.rotation
        };
        helpers && helpers.closeModal && helpers.closeModal();
        openCakeToFireworksFinale(box, snapshot);
      }
    });

    // 写实法式高定摄影棚工作台背景
    function drawPatisserieBackdrop() {
      const bg = ctx.createRadialGradient(CX, 72, 24, CX, 155, 310);
      bg.addColorStop(0, '#223d75');
      bg.addColorStop(0.55, '#0e1d40');
      bg.addColorStop(1, '#060d1f');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // 大理石烘培台面
      const tableTopY = PLATE_Y - 6;
      const tableGrad = ctx.createLinearGradient(0, tableTopY, 0, H);
      tableGrad.addColorStop(0, '#203258');
      tableGrad.addColorStop(0.2, '#142240');
      tableGrad.addColorStop(1, '#081022');
      ctx.fillStyle = tableGrad;
      ctx.fillRect(0, tableTopY, W, H - tableTopY);

      // 台面柔和光线分界线
      ctx.strokeStyle = 'rgba(236, 209, 142, 0.24)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, tableTopY);
      ctx.lineTo(W, tableTopY);
      ctx.stroke();

      // 背景柔焦星夜光斑（Bokeh）
      ctx.save();
      [
        [88, 66, 22], [142, 118, 12], [438, 72, 26], [392, 126, 14], [478, 154, 16], [62, 148, 15]
      ].forEach(([bx, by, br]) => {
        const bk = ctx.createRadialGradient(bx, by, 1, bx, by, br);
        bk.addColorStop(0, 'rgba(248, 224, 162, 0.16)');
        bk.addColorStop(1, 'rgba(248, 224, 162, 0)');
        ctx.fillStyle = bk;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    function drawStudioLoop(ts) {
      if (!lastTs) lastTs = ts;
      const dt = Math.min((ts - lastTs) / 1000, 0.05);
      lastTs = ts;

      // 推进奶油淋面流淌动画（1.65 秒柔和重力垂流，细看粗细各异的淋面流下）
      if (cakeState.cream && cakeState.creamFlow < 1) {
        cakeState.creamFlow = Math.min(1, cakeState.creamFlow + dt * 0.6);
      }

      // 松手后的转盘轴承惯性阻尼旋转
      if (!isTurntableRotating && Math.abs(cakeState.rotVelocity) > 0.0004) {
        cakeState.rotation = normalizeAngle(cakeState.rotation + cakeState.rotVelocity);
        cakeState.rotVelocity *= 0.92;
      } else if (!isTurntableRotating) {
        cakeState.rotVelocity = 0;
      }

      drawPatisserieBackdrop();

      if (cakeState.layers.length === 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(245, 220, 152, 0.38)';
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 1.4;
        ctx.strokeRect(CX - 108, PLATE_Y - 86, 216, 80);
        ctx.fillStyle = 'rgba(250, 236, 198, 0.8)';
        ctx.font = '14px "Noto Serif SC", serif';
        ctx.textAlign = 'center';
        ctx.fillText('将蛋糕胚拖放至此 ✦', CX, PLATE_Y - 42);
        ctx.restore();
      }

      drawRealisticCake(ctx, cakeState, sparkPool, CX, PLATE_Y, 1, dt, ts, dustFallPool);
      rafId = requestAnimationFrame(drawStudioLoop);
    }

    updateStepUI();
    rafId = requestAnimationFrame(drawStudioLoop);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (dragGhost && dragGhost.parentNode) dragGhost.parentNode.removeChild(dragGhost);
      canvas.removeEventListener('pointerdown', onCanvasDown);
      canvas.removeEventListener('pointermove', onCanvasHover);
      window.removeEventListener('pointermove', onCanvasMove);
      window.removeEventListener('pointerup', onCanvasUp);
      window.removeEventListener('pointercancel', onCanvasUp);
    };
  }

  /* =========================================================
     8. 视角从写实蛋糕抬升到星夜高空 → 日本「四尺玉」盛大跨年烟花秀
     ========================================================= */
  let finaleCleanup = null;

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function openCakeToFireworksFinale(box, cakeSnapshot) {
    const overlay = document.getElementById('finale-overlay');
    const canvas = document.getElementById('fireworks-canvas');
    const contentEl = document.getElementById('finale-content');
    const closeBtn = document.getElementById('finale-close-btn');
    const replayPanBtn = document.getElementById('finale-replay-pan-btn');
    if (!overlay || !canvas || !contentEl) return;

    if (finaleCleanup) finaleCleanup();

    const c = box.content;
    const blessingsHtml = (c.blessings || []).map((line) => `<p>${escapeHtml(line)}</p>`).join('');
    const tagsHtml = (c.wishTags || []).map((tag) => `<span class="finale-tag">✦ ${escapeHtml(tag)}</span>`).join('');

    contentEl.innerHTML = `
      <h2 class="finale-year">${escapeHtml(c.headline || 'HAPPY NEW YEAR 2027')}</h2>
      <p class="finale-sub">${escapeHtml(c.subheadline || '')}</p>
      <div class="finale-blessings">${blessingsHtml}</div>
      <div class="finale-tags">${tagsHtml}</div>
      <p class="finale-tip">${escapeHtml(c.tip || '点击夜空任意位置，放飞更多四尺玉烟花 ✨')}</p>
    `;
    contentEl.classList.add('is-waiting');

    overlay.classList.remove('is-hidden');
    overlay.setAttribute('aria-hidden', 'false');

    const ctx = canvas.getContext('2d');
    let rafId = null;
    let autoTimer = null;
    let startTime = performance.now();
    let lastFrameTime = startTime;
    let fireworksStarted = false;
    let skyFlashAlpha = 0;

    const cakeSparkPool = [];
    const rockets = [];
    const particles = [];
    const crackleStars = [];

    const skyStars = Array.from({ length: 130 }, () => ({
      x: Math.random(),
      y: Math.random() * 1.9 - 0.9,
      r: 0.7 + Math.random() * 1.6,
      phase: Math.random() * Math.PI * 2
    }));

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();
    window.addEventListener('resize', resize);

    const yonshakudamaThemes = [
      {
        outer: ['#fff6d2', '#f7d26c', '#d8a12e'],
        middle: ['#ffe0e8', '#ff99b8', '#fff0c2'],
        inner: ['#ffffff', '#fff4cc']
      },
      {
        outer: ['#fff3c4', '#f4c85b', '#e5a732'],
        middle: ['#bfe2ff', '#7bb9ff', '#eef6ff'],
        inner: ['#ffd7e4', '#ffffff']
      },
      {
        outer: ['#fff9df', '#f9d876', '#d49d28'],
        middle: ['#ffe6b8', '#ffb36b', '#fff5d6'],
        inner: ['#cde5ff', '#ffffff']
      }
    ];

    function explodeYonshakudama(x, y, isGiant = true) {
      const theme = yonshakudamaThemes[Math.floor(Math.random() * yonshakudamaThemes.length)];
      const scaleFactor = Math.min(1.25, Math.max(0.75, Math.min(window.innerWidth, window.innerHeight) / 680));
      const power = (isGiant ? 1.0 : 0.68) * scaleFactor;

      skyFlashAlpha = Math.max(skyFlashAlpha, isGiant ? 0.34 : 0.18);
      global.SoundFX && global.SoundFX.playFirework(isGiant);

      const outerCount = isGiant ? 132 : 76;
      for (let i = 0; i < outerCount; i++) {
        const ang = (Math.PI * 2 * i) / outerCount + (Math.random() - 0.5) * 0.08;
        const spd = (5.8 + Math.random() * 4.4) * power;
        particles.push({
          x,
          y,
          px: x,
          py: y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          drag: 0.968,
          gravity: 0.056,
          size: isGiant ? 2.4 : 1.9,
          color: theme.outer[i % theme.outer.length],
          alpha: 1,
          decay: isGiant ? 0.0056 + Math.random() * 0.003 : 0.009 + Math.random() * 0.004,
          kamuro: true,
          crackle: isGiant && Math.random() > 0.68
        });
      }

      const midCount = isGiant ? 68 : 42;
      for (let i = 0; i < midCount; i++) {
        const ang = (Math.PI * 2 * i) / midCount + (Math.random() - 0.5) * 0.06;
        const spd = (3.4 + Math.random() * 1.9) * power;
        particles.push({
          x,
          y,
          px: x,
          py: y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          drag: 0.958,
          gravity: 0.036,
          size: isGiant ? 2.6 : 2.0,
          color: theme.middle[i % theme.middle.length],
          alpha: 1,
          decay: 0.0085 + Math.random() * 0.004,
          kamuro: false,
          crackle: false
        });
      }

      const innerCount = isGiant ? 34 : 20;
      for (let i = 0; i < innerCount; i++) {
        const ang = (Math.PI * 2 * i) / innerCount;
        const spd = (1.6 + Math.random() * 1.1) * power;
        particles.push({
          x,
          y,
          px: x,
          py: y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          drag: 0.95,
          gravity: 0.025,
          size: 2.1,
          color: theme.inner[i % theme.inner.length],
          alpha: 1,
          decay: 0.012 + Math.random() * 0.005,
          kamuro: false,
          crackle: false
        });
      }
    }

    function launchRocket(targetX, targetY, isGiant = false) {
      const startX = targetX || window.innerWidth * (0.18 + Math.random() * 0.64);
      const destY = targetY || window.innerHeight * (isGiant ? 0.2 + Math.random() * 0.14 : 0.16 + Math.random() * 0.26);
      global.SoundFX && global.SoundFX.playRocketLaunch();
      rockets.push({
        x: startX,
        y: window.innerHeight + 14,
        px: startX,
        py: window.innerHeight + 14,
        targetY: destY,
        vy: isGiant ? -(12.5 + Math.random() * 2.2) : -(10.2 + Math.random() * 2.8),
        isGiant,
        color: isGiant ? '#fff2c2' : '#f4d37d'
      });
    }

    function triggerYonshakudamaSalvo() {
      launchRocket(window.innerWidth * 0.26, window.innerHeight * 0.28, false);
      setTimeout(() => launchRocket(window.innerWidth * 0.74, window.innerHeight * 0.27, false), 360);
      setTimeout(() => launchRocket(window.innerWidth * 0.5, window.innerHeight * 0.23, true), 920);
    }

    function resetCameraPan() {
      startTime = performance.now();
      fireworksStarted = false;
      skyFlashAlpha = 0;
      contentEl.classList.add('is-waiting');
      if (autoTimer) {
        clearInterval(autoTimer);
        autoTimer = null;
      }
    }

    const onCanvasClick = (e) => {
      explodeYonshakudama(e.clientX, e.clientY, true);
    };

    canvas.addEventListener('click', onCanvasClick);

    let salvoCounter = 0;
    function animate(now) {
      const dt = Math.min((now - lastFrameTime) / 1000, 0.05);
      lastFrameTime = now;

      const elapsed = (now - startTime) / 1000;
      const w = window.innerWidth;
      const h = window.innerHeight;

      const panProgress = elapsed < 1.5 ? 0 : Math.min(1, (elapsed - 1.5) / 2.6);
      const easedPan = easeInOutCubic(panProgress);
      const cameraShiftY = easedPan * (h * 0.98);

      if (!fireworksStarted && panProgress >= 0.52) {
        fireworksStarted = true;
        triggerYonshakudamaSalvo();
        autoTimer = setInterval(() => {
          salvoCounter++;
          launchRocket(undefined, undefined, salvoCounter % 2 === 0);
        }, 1900);
      }

      if (panProgress >= 0.96 && contentEl.classList.contains('is-waiting')) {
        contentEl.classList.remove('is-waiting');
      }

      if (panProgress < 0.95) {
        const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
        skyGrad.addColorStop(0, '#040917');
        skyGrad.addColorStop(0.55, '#0b1b42');
        skyGrad.addColorStop(1, '#152e63');
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, w, h);
      } else {
        ctx.fillStyle = 'rgba(4, 9, 22, 0.16)';
        ctx.fillRect(0, 0, w, h);
      }

      if (skyFlashAlpha > 0.005) {
        ctx.fillStyle = `rgba(248, 222, 152, ${skyFlashAlpha.toFixed(3)})`;
        ctx.fillRect(0, 0, w, h);
        skyFlashAlpha *= 0.89;
      }

      for (const s of skyStars) {
        const sy = s.y * h + cameraShiftY * 0.45;
        if (sy < -10 || sy > h + 10) continue;
        const alpha = 0.35 + (Math.sin(now * 0.003 + s.phase) * 0.5 + 0.5) * 0.6;
        ctx.fillStyle = `rgba(249, 231, 178, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x * w, sy, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (cakeSnapshot && panProgress < 0.98) {
        const cakeScale = Math.min(1.22, Math.max(0.84, w / 520));
        const cakePlateY = h * 0.69 + cameraShiftY;

        const tableGrad = ctx.createLinearGradient(0, cakePlateY - 12, 0, cakePlateY + 260);
        tableGrad.addColorStop(0, 'rgba(22, 46, 94, 0.78)');
        tableGrad.addColorStop(1, 'rgba(6, 13, 32, 0.98)');
        ctx.fillStyle = tableGrad;
        ctx.fillRect(0, cakePlateY - 6, w, h);

        cakeSnapshot.rotation = normalizeAngle((cakeSnapshot.rotation || 0) + dt * 0.36);
        drawRealisticCake(ctx, cakeSnapshot, cakeSparkPool, w / 2, cakePlateY, cakeScale, dt, now);

        if (elapsed < 1.75) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - Math.max(0, elapsed - 1.15) * 1.8);
          ctx.fillStyle = '#fae7b4';
          ctx.font = '600 18px "Noto Serif SC", serif';
          ctx.textAlign = 'center';
          ctx.fillText('✨ 闭眼许个愿，抬头迎接为你绽放的四尺玉跨年烟花 ✨', w / 2, h * 0.21);
          ctx.restore();
        }
      }

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.px = r.x;
        r.py = r.y;
        r.y += r.vy;
        r.vy *= 0.992;

        ctx.save();
        ctx.strokeStyle = r.color;
        ctx.lineWidth = r.isGiant ? 3.8 : 2.4;
        ctx.shadowColor = '#ffd978';
        ctx.shadowBlur = r.isGiant ? 16 : 8;
        ctx.beginPath();
        ctx.moveTo(r.px, r.py + 12);
        ctx.lineTo(r.x, r.y);
        ctx.stroke();
        ctx.restore();

        if (r.y <= r.targetY) {
          explodeYonshakudama(r.x, r.y, r.isGiant);
          rockets.splice(i, 1);
        }
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.px = p.x;
        p.py = p.y;
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.alpha -= p.decay;

        if (p.crackle && p.alpha < 0.28) {
          p.crackle = false;
          for (let k = 0; k < 4; k++) {
            const ca = Math.random() * Math.PI * 2;
            const cs = 0.8 + Math.random() * 1.9;
            crackleStars.push({
              x: p.x,
              y: p.y,
              vx: Math.cos(ca) * cs,
              vy: Math.sin(ca) * cs,
              alpha: 1
            });
          }
        }

        if (p.alpha <= 0.02) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.kamuro ? p.size * 0.95 : p.size;
        ctx.lineCap = 'round';
        ctx.shadowColor = p.color;
        ctx.shadowBlur = p.kamuro ? 10 : 7;
        ctx.beginPath();
        ctx.moveTo(p.px, p.py);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.restore();
      }

      for (let i = crackleStars.length - 1; i >= 0; i--) {
        const cs = crackleStars[i];
        cs.x += cs.vx;
        cs.y += cs.vy;
        cs.vy += 0.03;
        cs.alpha -= 0.045;
        if (cs.alpha <= 0.02) {
          crackleStars.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = cs.alpha;
        ctx.fillStyle = '#fffbe8';
        ctx.shadowColor = '#ffe49c';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(cs.x, cs.y, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafId = requestAnimationFrame(animate);
    }

    rafId = requestAnimationFrame(animate);

    const closeHandler = () => {
      if (finaleCleanup) finaleCleanup();
    };
    const replayHandler = () => resetCameraPan();

    closeBtn.addEventListener('click', closeHandler);
    replayPanBtn && replayPanBtn.addEventListener('click', replayHandler);

    finaleCleanup = () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (autoTimer) clearInterval(autoTimer);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('click', onCanvasClick);
      closeBtn.removeEventListener('click', closeHandler);
      replayPanBtn && replayPanBtn.removeEventListener('click', replayHandler);
      overlay.classList.add('is-hidden');
      overlay.setAttribute('aria-hidden', 'true');
      finaleCleanup = null;
    };
  }

  /* =========================================================
     工具函数
     ========================================================= */
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escapeAttr(str) {
    return escapeHtml(str);
  }

  global.GiftExperiences = {
    burstGoldConfetti,
    render(container, box, helpers) {
      container.innerHTML = '';
      switch (box.type) {
        case 'letter':
          return renderLetter(container, box, helpers);
        case 'polaroid':
          return renderPolaroid(container, box, helpers);
        case 'scratch':
          return renderScratch(container, box, helpers);
        case 'quiz':
          return renderQuiz(container, box, helpers);
        case 'catcher':
          return renderCatcher(container, box, helpers);
        case 'cake':
          return renderCakeWorkshop(container, box, helpers);
        default:
          return renderLetter(container, box, helpers);
      }
    },
    openCakeToFireworksFinale
  };
})(window);
