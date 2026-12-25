/**
 * 星夜欧式倒数官邸 · 主控制器
 * 负责：Axios 加载配置与网络时间校准、每天中午 12:00 解锁、
 * 3D 欧式建筑 360° 拖动旋转（无点击冲突）、7 扇立体双开窗与礼物弹出动效
 */
(function () {
  const STORAGE_OPENED_KEY = 'starlight_opened_days_v3';
  const STORAGE_SOUND_KEY = 'starlight_sound_enabled_v1';

  const state = {
    meta: null,
    boxes: [],
    openedDays: new Set(),
    previewMode: false,
    simulatedDate: null,
    simStartMs: 0,
    timeOffsetMs: 0,
    activeModalCleanup: null,
    toastTimer: null,
    isOpeningWindow: false,
    lastUnlockedCount: -1
  };

  const els = {
    brandName: document.getElementById('brand-name'),
    mainTitle: document.getElementById('main-title'),
    mainSubtitle: document.getElementById('main-subtitle'),
    backIntroQuote: document.getElementById('back-intro-quote'),

    countdownLabel: document.getElementById('countdown-label'),
    countdownDigits: document.getElementById('countdown-digits'),
    cdDays: document.getElementById('cd-days'),
    cdHours: document.getElementById('cd-hours'),
    cdMins: document.getElementById('cd-mins'),
    cdSecs: document.getElementById('cd-secs'),

    progressCount: document.getElementById('progress-count'),
    progressStars: document.getElementById('progress-stars'),
    previewBanner: document.getElementById('preview-banner'),
    exitPreviewBtn: document.getElementById('exit-preview-btn'),

    mansionStage: document.getElementById('mansion-stage'),
    mansion3d: document.getElementById('mansion-3d'),
    facadeFloors: document.getElementById('facade-floors'),

    resetViewBtn: document.getElementById('reset-view-btn'),
    soundToggleBtn: document.getElementById('sound-toggle-btn'),
    soundLabel: document.getElementById('sound-label'),
    previewToggleBtn: document.getElementById('preview-toggle-btn'),
    previewLabel: document.getElementById('preview-label'),
    resetBtn: document.getElementById('reset-btn'),
    timeSourceNote: document.getElementById('time-source-note'),

    giftModal: document.getElementById('gift-modal'),
    modalCard: document.getElementById('modal-card'),
    modalBackdrop: document.getElementById('modal-backdrop'),
    modalCloseBtn: document.getElementById('modal-close-btn'),
    modalDayBadge: document.getElementById('modal-day-badge'),
    modalTitle: document.getElementById('modal-title'),
    modalBody: document.getElementById('modal-body'),

    toast: document.getElementById('toast')
  };

  /* =========================================================
     1. 星夜背景 Canvas（繁星闪烁 + 流星）
     ========================================================= */
  function initStarfield() {
    const canvas = document.getElementById('starfield-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    let stars = [];
    let shootingStar = null;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.min(130, Math.floor((width * height) / 9500));
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 0.6 + Math.random() * 1.5,
        phase: Math.random() * Math.PI * 2,
        speed: 0.008 + Math.random() * 0.02,
        gold: Math.random() > 0.32
      }));
    }

    function maybeSpawnMeteor() {
      if (shootingStar || Math.random() > 0.004) return;
      shootingStar = {
        x: width * (0.2 + Math.random() * 0.7),
        y: height * (0.04 + Math.random() * 0.25),
        vx: -(7 + Math.random() * 4),
        vy: 3.2 + Math.random() * 2,
        life: 1
      };
    }

    function draw() {
      ctx.clearRect(0, 0, width, height);

      for (const s of stars) {
        s.phase += s.speed;
        const alpha = 0.22 + (Math.sin(s.phase) * 0.5 + 0.5) * 0.72;
        ctx.fillStyle = s.gold
          ? `rgba(247, 227, 174, ${alpha.toFixed(2)})`
          : `rgba(196, 219, 255, ${(alpha * 0.85).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      maybeSpawnMeteor();
      if (shootingStar) {
        const m = shootingStar;
        const grad = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * 8, m.y - m.vy * 8);
        grad.addColorStop(0, `rgba(255, 245, 210, ${m.life})`);
        grad.addColorStop(1, 'rgba(255, 245, 210, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(m.x - m.vx * 8, m.y - m.vy * 8);
        ctx.stroke();

        m.x += m.vx;
        m.y += m.vy;
        m.life -= 0.024;
        if (m.life <= 0) shootingStar = null;
      }

      requestAnimationFrame(draw);
    }

    resize();
    window.addEventListener('resize', resize);
    requestAnimationFrame(draw);
  }

  /* =========================================================
     2. 3D 欧式建筑 360° 拖动旋转控制器（严格区分拖动与点击）
     ========================================================= */
  const mansionCtrl = {
    rotX: -7,
    rotY: -16,
    velX: 0,
    velY: 0,
    pointerDown: false,
    isDragging: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    totalDist: 0,
    lastDragEndTime: 0
  };

  const mansionFaceNormals = [
    { selector: '.facade-front, .roof-front, .plinth-front', n: [0, 0, 1] },
    { selector: '.facade-back, .roof-back, .plinth-back', n: [0, 0, -1] },
    { selector: '.facade-right, .roof-right, .plinth-right', n: [1, 0, 0] },
    { selector: '.facade-left, .roof-left, .plinth-left', n: [-1, 0, 0] },
    { selector: '.facade-top, .roof-cap, .plinth-top', n: [0, -1, 0] },
    { selector: '.facade-bottom, .plinth-bottom', n: [0, 1, 0] }
  ];
  let cachedFaceGroups = null;
  let resetSmoothTimer = null;

  function getFaceGroups() {
    if (!cachedFaceGroups && els.mansion3d) {
      cachedFaceGroups = mansionFaceNormals.map((item) => ({
        nodes: Array.from(els.mansion3d.querySelectorAll(item.selector)),
        n: item.n
      }));
    }
    return cachedFaceGroups || [];
  }

  function updateFaceOcclusion(clearAll = false) {
    const groups = getFaceGroups();
    if (!groups.length) return;
    if (clearAll) {
      groups.forEach((g) => {
        g.nodes.forEach((node) => {
          node.style.visibility = '';
          node.style.pointerEvents = '';
        });
      });
      return;
    }

    const rx = (mansionCtrl.rotX * Math.PI) / 180;
    const ry = (mansionCtrl.rotY * Math.PI) / 180;
    const cosX = Math.cos(rx);
    const sinX = Math.sin(rx);
    const cosY = Math.cos(ry);
    const sinY = Math.sin(ry);

    groups.forEach(({ nodes, n }) => {
      const [nx, ny, nz] = n;
      const z1 = -nx * sinY + nz * cosY;
      const zFinal = ny * sinX + z1 * cosX;
      // 超过透视边缘（约 14°）即彻底隐藏背面墙体，杜绝 Safari/Chrome 任何穿透透明感
      const hide = zFinal < -0.24;
      nodes.forEach((node) => {
        node.style.visibility = hide ? 'hidden' : 'visible';
        if (node.classList.contains('facade-front')) {
          node.style.pointerEvents = hide ? 'none' : '';
        }
      });
    });
  }

  function applyMansionTransform(skipOcclusion = false) {
    if (!els.mansion3d) return;
    els.mansion3d.style.transform = `rotateX(${mansionCtrl.rotX.toFixed(2)}deg) rotateY(${mansionCtrl.rotY.toFixed(2)}deg)`;
    if (!skipOcclusion) {
      updateFaceOcclusion(false);
    }
  }

  function resetMansionView(targetX = -7, targetYOffset = -16) {
    if (!els.mansion3d) return;
    const nearestCycle = Math.round(mansionCtrl.rotY / 360) * 360;
    mansionCtrl.rotX = targetX;
    mansionCtrl.rotY = nearestCycle + targetYOffset;
    mansionCtrl.velX = 0;
    mansionCtrl.velY = 0;
    if (resetSmoothTimer) clearTimeout(resetSmoothTimer);
    updateFaceOcclusion(true);
    els.mansion3d.classList.add('is-smooth');
    applyMansionTransform(true);
    resetSmoothTimer = setTimeout(() => {
      if (els.mansion3d) els.mansion3d.classList.remove('is-smooth');
      updateFaceOcclusion(false);
      resetSmoothTimer = null;
    }, 740);
  }

  function initMansionRotation() {
    if (!els.mansionStage || !els.mansion3d) return;

    function tick() {
      if (!mansionCtrl.isDragging) {
        if (Math.abs(mansionCtrl.velX) > 0.02 || Math.abs(mansionCtrl.velY) > 0.02) {
          mansionCtrl.rotY += mansionCtrl.velY;
          mansionCtrl.rotX = Math.max(-52, Math.min(48, mansionCtrl.rotX + mansionCtrl.velX));
          mansionCtrl.velX *= 0.91;
          mansionCtrl.velY *= 0.91;
          applyMansionTransform();
        }
      }
      requestAnimationFrame(tick);
    }

    const onPointerDown = (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      mansionCtrl.pointerDown = true;
      mansionCtrl.isDragging = false;
      mansionCtrl.pointerId = e.pointerId;
      mansionCtrl.startX = e.clientX;
      mansionCtrl.startY = e.clientY;
      mansionCtrl.lastX = e.clientX;
      mansionCtrl.lastY = e.clientY;
      mansionCtrl.totalDist = 0;
      mansionCtrl.velX = 0;
      mansionCtrl.velY = 0;
      if (resetSmoothTimer) {
        clearTimeout(resetSmoothTimer);
        resetSmoothTimer = null;
      }
      els.mansion3d.classList.remove('is-smooth');
    };

    const onPointerMove = (e) => {
      if (!mansionCtrl.pointerDown) return;
      const dx = e.clientX - mansionCtrl.lastX;
      const dy = e.clientY - mansionCtrl.lastY;
      mansionCtrl.lastX = e.clientX;
      mansionCtrl.lastY = e.clientY;
      mansionCtrl.totalDist += Math.hypot(dx, dy);

      // 只有真正移动超过 6px 才进入拖动旋转，确保单击窗户 100% 灵敏触发！
      if (!mansionCtrl.isDragging && mansionCtrl.totalDist > 6) {
        mansionCtrl.isDragging = true;
        els.mansionStage.classList.add('is-dragging');
        if (els.mansionStage.setPointerCapture && mansionCtrl.pointerId !== null) {
          try {
            els.mansionStage.setPointerCapture(mansionCtrl.pointerId);
          } catch (_err) {
            // ignore
          }
        }
      }

      if (mansionCtrl.isDragging) {
        const deltaY = dx * 0.42;
        const deltaX = -dy * 0.3;
        mansionCtrl.rotY += deltaY;
        mansionCtrl.rotX = Math.max(-52, Math.min(48, mansionCtrl.rotX + deltaX));
        mansionCtrl.velY = deltaY;
        mansionCtrl.velX = deltaX;
        applyMansionTransform();
      }
    };

    const onPointerUp = () => {
      if (!mansionCtrl.pointerDown) return;
      if (mansionCtrl.isDragging) {
        mansionCtrl.lastDragEndTime = Date.now();
      }
      mansionCtrl.pointerDown = false;
      mansionCtrl.isDragging = false;
      mansionCtrl.pointerId = null;
      els.mansionStage.classList.remove('is-dragging');
    };

    els.mansionStage.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    applyMansionTransform();
    requestAnimationFrame(tick);
  }

  /* =========================================================
     3. 时间解锁判断（每天中午 12:00 准时解锁）
     ========================================================= */
  function getUnlockHour() {
    return state.meta && typeof state.meta.unlockHour === 'number' ? state.meta.unlockHour : 12;
  }

  function parseUnlockDateTime(dateStr) {
    const [y, m, d] = dateStr.split('-').map(Number);
    return new Date(y, m - 1, d, getUnlockHour(), 0, 0, 0);
  }

  function parseSimulatedParam(raw) {
    // 支持 ?date=2026-12-28（默认模拟当天 12:05）或 ?date=2026-12-28T11:59:50
    const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(raw);
    if (!match) return null;
    const y = Number(match[1]);
    const m = Number(match[2]);
    const d = Number(match[3]);
    const hh = match[4] !== undefined ? Number(match[4]) : 12;
    const mm = match[5] !== undefined ? Number(match[5]) : 5;
    const ss = match[6] !== undefined ? Number(match[6]) : 0;
    return new Date(y, m - 1, d, hh, mm, ss, 0);
  }

  function getCurrentTime() {
    if (state.simulatedDate) {
      return new Date(state.simulatedDate.getTime() + (Date.now() - state.simStartMs));
    }
    return new Date(Date.now() + state.timeOffsetMs);
  }

  function isBoxUnlocked(box) {
    if (state.previewMode) return true;
    return getCurrentTime().getTime() >= parseUnlockDateTime(box.unlockDate).getTime();
  }

  function formatRemaining(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const days = Math.floor(totalSec / 86400);
    const hours = Math.floor((totalSec % 86400) / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    return {
      days,
      hours,
      mins,
      secs,
      text:
        days > 0
          ? `${days} 天 ${hours} 小时 ${mins} 分`
          : `${hours} 小时 ${mins} 分 ${secs} 秒`
    };
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  async function syncNetworkTimeIfNeeded() {
    if (state.simulatedDate) {
      const y = state.simulatedDate.getFullYear();
      const m = pad2(state.simulatedDate.getMonth() + 1);
      const d = pad2(state.simulatedDate.getDate());
      const hh = pad2(state.simulatedDate.getHours());
      const mm = pad2(state.simulatedDate.getMinutes());
      els.timeSourceNote.textContent = `当前正在模拟时间：${y}-${m}-${d} ${hh}:${mm}（URL ?date= 参数）`;
      return;
    }

    if (!state.meta || !state.meta.useNetworkTime || typeof window.axios === 'undefined') {
      els.timeSourceNote.textContent = '每天中午 12:00 准时解锁 · 当前使用设备本地时间';
      return;
    }

    try {
      const resp = await window.axios.get('https://worldtimeapi.org/api/ip', { timeout: 2500 });
      if (resp.data && resp.data.unixtime) {
        const serverMs = resp.data.unixtime * 1000;
        state.timeOffsetMs = serverMs - Date.now();
        els.timeSourceNote.textContent = '✦ 已通过 Axios 同步标准网络时间 · 每天中午 12:00 准时解锁';
        renderMansionWindows();
        updateCountdown();
        return;
      }
    } catch (_err) {
      // 网络受限时优雅降级为本地设备时间
    }
    els.timeSourceNote.textContent = '每天中午 12:00 准时解锁 · 当前使用设备本地时间';
  }

  /* =========================================================
     4. Toast & 本地状态存储
     ========================================================= */
  function showToast(msg, duration = 2800) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.classList.add('is-visible');
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      els.toast.classList.remove('is-visible');
    }, duration);
  }

  function loadStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_OPENED_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) state.openedDays = new Set(arr.map(Number));
      }
      const soundRaw = localStorage.getItem(STORAGE_SOUND_KEY);
      if (soundRaw !== null) {
        window.SoundFX && window.SoundFX.setEnabled(soundRaw === '1');
      }
    } catch (_e) {
      // ignore
    }
  }

  function saveOpenedDays() {
    try {
      localStorage.setItem(STORAGE_OPENED_KEY, JSON.stringify([...state.openedDays]));
    } catch (_e) {
      // ignore
    }
  }

  /* =========================================================
     5. 渲染 3-3-1 欧式建筑七扇立体窗户与倒计时
     ========================================================= */
  function updateProgress() {
    const total = state.boxes.length || 7;
    const count = state.openedDays.size;
    els.progressCount.textContent = `${count} / ${total}`;

    els.progressStars.innerHTML = state.boxes
      .map((b) => {
        const lit = state.openedDays.has(b.day);
        return `<span class="progress-star-dot ${lit ? 'lit' : ''}" title="Day ${b.day}">${lit ? '★' : '☆'}</span>`;
      })
      .join('');
  }

  function updateCountdown() {
    if (!state.boxes.length) return;
    const now = getCurrentTime().getTime();

    // 检查是否刚刚跨过某个中午 12:00 解锁点，若跨过则自动刷新窗户状态
    const unlockedNow = state.boxes.filter((b) => now >= parseUnlockDateTime(b.unlockDate).getTime()).length;
    if (state.lastUnlockedCount !== -1 && unlockedNow !== state.lastUnlockedCount && !state.previewMode) {
      renderMansionWindows();
      showToast('✨ 中午 12:00 到啦！一扇新的星夜之窗已为你点亮 ✨', 4000);
    }
    state.lastUnlockedCount = unlockedNow;

    const nextLocked = state.boxes.find((box) => parseUnlockDateTime(box.unlockDate).getTime() > now);
    if (!nextLocked) {
      els.countdownLabel.textContent = '✨ 7 扇星夜之窗已全部解锁 · 新年快乐';
      els.countdownDigits.classList.add('is-hidden');
      return;
    }

    els.countdownDigits.classList.remove('is-hidden');
    const diff = parseUnlockDateTime(nextLocked.unlockDate).getTime() - now;
    const rem = formatRemaining(diff);

    els.countdownLabel.textContent =
      nextLocked.day === state.boxes.length
        ? '距离 DIY 跨年蛋糕大门解锁（12:00）'
        : `距离 Day ${pad2(nextLocked.day)} 窗户解锁（12:00）`;

    els.cdDays.textContent = pad2(rem.days);
    els.cdHours.textContent = pad2(rem.hours);
    els.cdMins.textContent = pad2(rem.mins);
    els.cdSecs.textContent = pad2(rem.secs);
  }

  function createWindowElement(box) {
    const unlocked = isBoxUnlocked(box);
    const opened = state.openedDays.has(box.day);
    const isGrandDoor = box.day === 7 || box.floor === 1;
    const stateClass = !unlocked ? 'state-locked' : opened ? 'state-opened' : 'state-available';
    const miniTag = !unlocked ? '12:00 锁' : opened ? '已点亮' : box.tag;

    const win = document.createElement('div');
    win.className = `arch-window ${isGrandDoor ? 'is-grand-door' : ''} ${stateClass}`;
    win.setAttribute('role', 'button');
    win.setAttribute('tabindex', '0');
    win.setAttribute('aria-label', `第 ${box.day} 天：${box.title}`);
    win.dataset.day = String(box.day);

    win.innerHTML = `
      <div class="win-frame">
        <div class="win-room">
          <div class="win-room-glow"></div>
        </div>
        <div class="win-popup-gift" aria-hidden="true">
          <div class="popup-orb">${box.symbol || '✦'}</div>
          <span class="popup-tag">${box.tag || '惊喜'}</span>
        </div>
        <div class="win-shutters">
          <div class="win-shutter win-shutter-left"></div>
          <div class="win-shutter win-shutter-right"></div>
        </div>
        <div class="win-overlay-label">
          <span class="win-day-num">${pad2(box.day)}</span>
          <span class="win-mini-date">${box.dateLabel}</span>
          <span class="win-mini-tag">${miniTag}</span>
        </div>
        <div class="win-sill"></div>
      </div>
    `;

    const activate = (e) => {
      e.stopPropagation();
      // 刚刚结束旋转拖动时不误触窗户
      if (Date.now() - mansionCtrl.lastDragEndTime < 180) return;
      onWindowClick(box, win);
    };

    win.addEventListener('click', activate);
    win.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onWindowClick(box, win);
      }
    });

    return win;
  }

  function renderMansionWindows() {
    els.facadeFloors.innerHTML = '';

    const floor3 = state.boxes.filter((b) => b.floor === 3);
    const floor2 = state.boxes.filter((b) => b.floor === 2);
    const floor1 = state.boxes.filter((b) => b.floor === 1);

    // 三楼（3 扇拱窗）
    const row3 = document.createElement('div');
    row3.className = 'floor-row floor-3';
    floor3.forEach((b) => row3.appendChild(createWindowElement(b)));

    // 二楼（3 扇拱窗）
    const row2 = document.createElement('div');
    row2.className = 'floor-row floor-2';
    floor2.forEach((b) => row2.appendChild(createWindowElement(b)));

    // 一楼（左右欧式暖光壁灯 + 中央 C 位大拱门）
    const row1 = document.createElement('div');
    row1.className = 'floor-row floor-1';
    const lampL = document.createElement('div');
    lampL.className = 'wall-lamp';
    lampL.innerHTML = '<div class="lamp-bulb"></div><div class="lamp-bracket"></div>';
    const lampR = lampL.cloneNode(true);

    row1.appendChild(lampL);
    floor1.forEach((b) => row1.appendChild(createWindowElement(b)));
    row1.appendChild(lampR);

    els.facadeFloors.appendChild(row3);
    els.facadeFloors.appendChild(row2);
    els.facadeFloors.appendChild(row1);

    updateProgress();
  }

  /* =========================================================
     6. 点击窗户：双开窗扇推开 + 礼物立体弹出 + 打开内容弹窗
     ========================================================= */
  function onWindowClick(box, winEl) {
    if (state.isOpeningWindow) return;

    if (!isBoxUnlocked(box)) {
      window.SoundFX && window.SoundFX.playLocked();
      winEl.classList.remove('is-shaking');
      void winEl.offsetWidth;
      winEl.classList.add('is-shaking');

      const diff = parseUnlockDateTime(box.unlockDate).getTime() - getCurrentTime().getTime();
      const rem = formatRemaining(diff);
      showToast(`Day ${pad2(box.day)} 将于 ${box.unlockDate} 中午 12:00 解锁，还差 ${rem.text} ✨`);
      return;
    }

    state.isOpeningWindow = true;
    window.SoundFX && window.SoundFX.playBoxOpen();

    // 如果当前视角偏大，顺滑稍微回正让立体开窗弹出效果更直观
    const normY = ((mansionCtrl.rotY % 360) + 360) % 360;
    if (normY > 42 && normY < 318) {
      resetMansionView(-6, -10);
    }

    // 推开左右 3D 窗扉，礼物从窗内沿 Z 轴弹出！
    winEl.classList.add('is-opening');
    const rect = winEl.getBoundingClientRect();
    window.GiftExperiences &&
      window.GiftExperiences.burstGoldConfetti(
        rect.left + rect.width / 2,
        rect.top + rect.height / 2,
        box.type === 'cake' ? 68 : 42
      );

    if (!state.openedDays.has(box.day)) {
      state.openedDays.add(box.day);
      saveOpenedDays();
    }

    setTimeout(() => {
      state.isOpeningWindow = false;
      openGiftModal(box);

      setTimeout(() => {
        winEl.classList.remove('is-opening');
        renderMansionWindows();
      }, 360);
    }, 680);
  }

  function openGiftModal(box) {
    if (state.activeModalCleanup) {
      state.activeModalCleanup();
      state.activeModalCleanup = null;
    }

    els.modalCard.classList.toggle('is-wide-modal', box.type === 'cake');
    els.modalDayBadge.textContent = `DAY ${pad2(box.day)} · ${box.dateLabel} · 12:00 PM · ${box.tag}`;
    els.modalTitle.textContent = box.title;

    els.giftModal.classList.add('is-open');
    els.giftModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    if (window.GiftExperiences) {
      state.activeModalCleanup = window.GiftExperiences.render(els.modalBody, box, {
        toast: showToast,
        closeModal: closeGiftModal
      });
    }
  }

  function closeGiftModal() {
    if (state.activeModalCleanup) {
      state.activeModalCleanup();
      state.activeModalCleanup = null;
    }
    els.giftModal.classList.remove('is-open');
    els.giftModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  /* =========================================================
     7. 控制栏事件绑定
     ========================================================= */
  function updateSoundUI() {
    const enabled = window.SoundFX ? window.SoundFX.enabled : false;
    els.soundLabel.textContent = enabled ? '音效：开' : '音效：关';
    els.soundToggleBtn.classList.toggle('is-active', enabled);
  }

  function updatePreviewUI() {
    els.previewBanner.classList.toggle('is-hidden', !state.previewMode);
    els.previewToggleBtn.classList.toggle('is-active', state.previewMode);
    els.previewLabel.textContent = state.previewMode ? '预览：开' : '预览模式';
  }

  function bindEvents() {
    els.modalCloseBtn.addEventListener('click', closeGiftModal);
    els.modalBackdrop.addEventListener('click', closeGiftModal);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && els.giftModal.classList.contains('is-open')) {
        closeGiftModal();
      }
    });

    els.resetViewBtn.addEventListener('click', () => {
      resetMansionView(-7, -16);
      showToast('已回正到欧式官邸最佳视角 ⌖');
    });

    els.soundToggleBtn.addEventListener('click', () => {
      if (!window.SoundFX) return;
      const next = !window.SoundFX.enabled;
      window.SoundFX.setEnabled(next);
      localStorage.setItem(STORAGE_SOUND_KEY, next ? '1' : '0');
      updateSoundUI();
      if (next) window.SoundFX.playSparkle();
      showToast(next ? '已开启星夜轻音效 ♪' : '已切换为静音模式');
    });

    const togglePreview = (forceVal) => {
      state.previewMode = typeof forceVal === 'boolean' ? forceVal : !state.previewMode;
      updatePreviewUI();
      renderMansionWindows();
      showToast(
        state.previewMode
          ? '预览模式已开启：7 扇星夜之窗都可以直接推开啦 ✦'
          : '已恢复每天中午 12:00 定时解锁模式'
      );
    };

    els.previewToggleBtn.addEventListener('click', () => togglePreview());
    els.exitPreviewBtn.addEventListener('click', () => togglePreview(false));

    els.resetBtn.addEventListener('click', () => {
      state.openedDays.clear();
      saveOpenedDays();
      state.boxes.forEach((b) => {
        localStorage.removeItem(`starlight_scratch_day_${b.day}`);
        localStorage.removeItem(`starlight_catcher_best_day_${b.day}`);
      });
      renderMansionWindows();
      showToast('已重置开窗与游戏记录，可以重新点亮整座建筑啦 ✨');
    });
  }

  /* =========================================================
     8. 启动入口：通过 Axios 加载 gifts.json
     ========================================================= */
  async function bootstrap() {
    initStarfield();
    initMansionRotation();
    loadStorage();
    bindEvents();
    updateSoundUI();

    const params = new URLSearchParams(window.location.search);
    if (params.get('preview') === 'true' || params.get('preview') === '1') {
      state.previewMode = true;
    }
    const dateParam = params.get('date');
    if (dateParam) {
      const parsed = parseSimulatedParam(dateParam);
      if (parsed) {
        state.simulatedDate = parsed;
        state.simStartMs = Date.now();
      }
    }

    try {
      if (typeof window.axios === 'undefined') {
        throw new Error('Axios 未加载成功');
      }

      const response = await window.axios.get(`./data/gifts.json?t=${Date.now()}`, { timeout: 6000 });
      const payload = response.data;
      state.meta = payload.meta || {};
      state.boxes = Array.isArray(payload.boxes) ? payload.boxes : [];

      if (state.meta.brand) els.brandName.textContent = state.meta.brand;
      if (state.meta.title) {
        els.mainTitle.textContent = state.meta.title;
        document.title = `${state.meta.title} · ${state.meta.brand || ''}`;
      }
      if (state.meta.subtitle) els.mainSubtitle.textContent = state.meta.subtitle;
      if (state.meta.introQuote && els.backIntroQuote) {
        els.backIntroQuote.textContent = state.meta.introQuote;
      }

      if (state.meta.allowPreviewToggle === false) {
        els.previewToggleBtn.classList.add('is-hidden');
      }

      updatePreviewUI();
      renderMansionWindows();
      updateCountdown();

      setInterval(updateCountdown, 1000);
      syncNetworkTimeIfNeeded();
    } catch (err) {
      console.error('加载礼盒配置失败:', err);
      els.facadeFloors.innerHTML = `
        <div class="loading-state">
          <div class="loading-star">✦</div>
          <p>未能通过 Axios 读取 data/gifts.json</p>
          <p style="font-size:12px;opacity:0.75;">请使用本地静态服务器打开（如 python3 -m http.server 8080）。</p>
        </div>
      `;
      showToast('读取礼盒配置失败，请通过本地服务器或网址打开', 5000);
    }
  }

  document.addEventListener('DOMContentLoaded', bootstrap);
})();
