// =========================================================================
// PYTHON LAB v9.17 — TACTILE 2.5D ROUNDED KEYCAP ANIMATION ENGINE
// Clean Rounded Keycap Tiles (Zero Ugly Isometric Seams!) + Wheel Zoom / Drag Pan
// + Speed Control (0.5x-2x) + Parabolic Hop Physics + Traveling Light Orbs
// =========================================================================
(function () {
  const SVG_NS = 'http://www.w3.org/2000/svg';

  function svgEl(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    }
    return el;
  }

  function escapeHtml(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // Single-pass safe Python syntax highlighter
  function highlightPython(line) {
    const re = /(#.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|\b(def|return|if|elif|else|while|for|in|and|or|not|True|False|None|global|with|open|as|break)\b|\b(print|input|int|float|str|len|range|append|pop|insert|ord|chr|read|write|readline)\b|\b(\d+(?:\.\d+)?)\b/g;
    let out = '', last = 0, m;
    while ((m = re.exec(line)) !== null) {
      if (m.index > last) out += escapeHtml(line.slice(last, m.index));
      if (m[1]) out += `<span class="ai-cm">${escapeHtml(m[1])}</span>`;
      else if (m[2]) out += `<span class="ai-str">${escapeHtml(m[2])}</span>`;
      else if (m[3]) out += `<span class="ai-kw">${escapeHtml(m[3])}</span>`;
      else if (m[4]) out += `<span class="ai-fn">${escapeHtml(m[4])}</span>`;
      else if (m[5]) out += `<span class="ai-num">${escapeHtml(m[5])}</span>`;
      last = re.lastIndex;
    }
    if (last < line.length) out += escapeHtml(line.slice(last));
    return out;
  }

  // Clean 2.5D Orthogonal-Elevation Coordinate Mapper (no distorted diamonds!)
  // x -> horizontal slot, y -> row (for 2D matrix/branch), z -> vertical elevation/stack height
  function makeMapper(lesson) {
    const isStack = Boolean(lesson.stackBase);
    const isMatrix = Boolean(lesson.matrixBase);
    const cellW = isMatrix ? 96 : (isStack ? 130 : 104);
    const cellH = isMatrix ? 86 : 92;
    const zUnit = isStack ? 76 : 64;
    return function map(x, y, z) {
      return {
        x: 110 + x * cellW,
        y: (isStack ? 300 : 210) + (y || 0) * cellH - (z || 0) * zUnit
      };
    };
  }

  function getKeycapPalette(blockState) {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (blockState === 'active') {
      return { top: '#E6FF00', top2: '#D9F200', lip: '#A9BE00', stroke: '#111111', text: '#111111', subBg: '#111111', subText: '#E6FF00', glow: 'rgba(230,255,0,0.45)' };
    }
    if (blockState === 'shifted' || blockState === 'cyan') {
      return {
        top: isDark ? '#163A46' : '#E0F9FD',
        top2: isDark ? '#122F3A' : '#CCF4FB',
        lip: isDark ? '#0B2028' : '#7ADDF0',
        stroke: isDark ? '#3BE1F8' : '#08788C',
        text: isDark ? '#F0FDFF' : '#032A33',
        subBg: isDark ? '#0E2630' : '#08788C',
        subText: '#FFFFFF'
      };
    }
    if (blockState === 'done' || blockState === 'mint') {
      return {
        top: isDark ? '#133B2E' : '#DCFCE7',
        top2: isDark ? '#0E2E24' : '#BBF7D0',
        lip: isDark ? '#092018' : '#6EE7B7',
        stroke: isDark ? '#34D399' : '#047857',
        text: isDark ? '#ECFDF5' : '#064E3B',
        subBg: isDark ? '#0B261D' : '#047857',
        subText: '#FFFFFF'
      };
    }
    if (blockState === 'error' || blockState === 'limit') {
      return {
        top: isDark ? '#4C1D24' : '#FEE2E2',
        top2: isDark ? '#3D151B' : '#FECACA',
        lip: isDark ? '#2B0D12' : '#F87171',
        stroke: isDark ? '#F87171' : '#DC2626',
        text: isDark ? '#FECACA' : '#991B1B',
        subBg: '#DC2626',
        subText: '#FFFFFF'
      };
    }
    if (blockState === 'ghost') {
      return {
        top: isDark ? 'rgba(230,255,0,0.10)' : 'rgba(230,255,0,0.22)',
        top2: isDark ? 'rgba(230,255,0,0.06)' : 'rgba(230,255,0,0.14)',
        lip: 'none',
        stroke: isDark ? '#E6FF00' : '#4B5563',
        text: isDark ? '#E6FF00' : '#111111',
        subBg: 'rgba(17,17,17,0.75)',
        subText: '#FFFFFF',
        dashed: true
      };
    }
    return {
      top: 'var(--ai-tile-top)',
      top2: 'var(--ai-tile-top2)',
      lip: 'var(--ai-tile-lip)',
      stroke: 'var(--ai-tile-border)',
      text: 'var(--ai-tile-text)',
      subBg: 'var(--ai-idx-bg)',
      subText: 'var(--ai-idx-text)'
    };
  }

  function createEngine() {
    let mountEl = null;
    let backdropEl = null;
    let currentChapter = null;
    let currentLesson = null;
    let currentStepIdx = 0;
    let speed = 1;
    let isFullscreen = false;
    let autoPlayTimer = null;
    let rafId = null;
    let pulsePhase = 0;
    let stepStartTime = 0;

    // Camera Pan & Zoom state (in SVG user units)
    let baseVB = { x: 0, y: 0, w: 800, h: 480 };
    let camZoom = 1;
    let camPanX = 0;
    let camPanY = 0;
    let isDragging = false;
    let dragSX = 0, dragSY = 0, dragOX = 0, dragOY = 0;

    let liveBlocks = [];
    let currentSpec = null;

    function getLessonsMap() { return window.ALGO_INTRO_LESSONS || {}; }
    function T(ms) { return Math.max(80, Math.round(ms / speed)); }

    function stopAutoPlay() {
      if (autoPlayTimer) { clearInterval(autoPlayTimer); autoPlayTimer = null; }
      const btn = mountEl && mountEl.querySelector('[data-ai-autoplay]');
      if (btn) { btn.classList.remove('is-active'); btn.querySelector('span').textContent = '自動演示'; }
    }

    function stopRaf() {
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    }

    function applyCamera() {
      const svg = mountEl && mountEl.querySelector('.algo-intro-svg');
      const zVal = mountEl && mountEl.querySelector('[data-ai-zval]');
      if (!svg) return;
      const w = baseVB.w / camZoom;
      const h = baseVB.h / camZoom;
      const cx = baseVB.x + baseVB.w / 2 - camPanX;
      const cy = baseVB.y + baseVB.h / 2 - camPanY;
      svg.setAttribute('viewBox', `${(cx - w / 2).toFixed(1)} ${(cy - h / 2).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`);
      if (zVal) zVal.textContent = `${Math.round(camZoom * 100)}%`;
    }

    function resetCamera() {
      camZoom = 1;
      camPanX = 0;
      camPanY = 0;
      applyCamera();
    }

    function setFullscreen(flag) {
      isFullscreen = flag;
      const wrap = mountEl && mountEl.querySelector('#algoIntroWrap');
      const fsBtn = mountEl && mountEl.querySelector('[data-ai-fullscreen]');
      if (wrap) wrap.classList.toggle('is-fullscreen', isFullscreen);
      if (fsBtn) {
        fsBtn.classList.toggle('is-active', isFullscreen);
        fsBtn.textContent = isFullscreen ? '退出全螢幕' : '全螢幕';
      }
      if (isFullscreen) {
        if (!backdropEl) {
          backdropEl = document.createElement('div');
          backdropEl.className = 'algo-intro-backdrop';
          backdropEl.addEventListener('click', () => setFullscreen(false));
          document.body.appendChild(backdropEl);
        }
      } else if (backdropEl) {
        backdropEl.remove();
        backdropEl = null;
      }
    }

    function buildShell() {
      mountEl.innerHTML = `
        <div class="algo-intro-wrap" id="algoIntroWrap">
          <div class="algo-intro-bar">
            <div class="algo-intro-bar-left">
              <span class="algo-intro-badge">動畫教學</span>
              <div class="algo-intro-title-group">
                <h2 class="algo-intro-title" data-ai-title></h2>
                <span class="algo-intro-subtitle" data-ai-subtitle></span>
              </div>
            </div>
            <div class="algo-intro-bar-actions">
              <div class="algo-speed-grp" data-ai-speed>
                <button type="button" class="algo-speed-btn" data-spd="0.5">0.5x</button>
                <button type="button" class="algo-speed-btn is-active" data-spd="1">1x</button>
                <button type="button" class="algo-speed-btn" data-spd="1.5">1.5x</button>
                <button type="button" class="algo-speed-btn" data-spd="2">2x</button>
              </div>
              <button type="button" class="algo-intro-btn" data-ai-replay>重播</button>
              <button type="button" class="algo-intro-btn" data-ai-autoplay><span>自動演示</span></button>
              <button type="button" class="algo-intro-btn" data-ai-fullscreen>全螢幕</button>
              <button type="button" class="algo-intro-btn is-cta" data-ai-back-practice>返回練習題 →</button>
            </div>
          </div>

          <div class="algo-intro-body">
            <div class="algo-intro-stage-col">
              <div class="algo-intro-canvas-box" data-ai-box>
                <svg class="algo-intro-svg" viewBox="0 0 800 480" preserveAspectRatio="xMidYMid meet" role="img" aria-label="課題互動教學動畫">
                  <defs>
                    <pattern id="aiCapHatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-40)">
                      <rect width="8" height="8" fill="#DC2626" fill-opacity="0.14" />
                      <line x1="0" y1="0" x2="0" y2="8" stroke="#DC2626" stroke-width="2.4" stroke-linecap="round" />
                    </pattern>
                    <filter id="aiKeyShadow" x="-25%" y="-25%" width="150%" height="160%">
                      <feDropShadow dx="0" dy="8" stdDeviation="6" flood-color="#000000" flood-opacity="0.11" />
                    </filter>
                    <filter id="aiActiveGlow" x="-30%" y="-30%" width="160%" height="170%">
                      <feDropShadow dx="0" dy="8" stdDeviation="8" flood-color="#B8CC00" flood-opacity="0.38" />
                    </filter>
                  </defs>
                  <g data-layer="sceneRoot">
                    <g data-layer="base"></g>
                    <g data-layer="links"></g>
                    <g data-layer="blocks"></g>
                    <g data-layer="overlay"></g>
                  </g>
                </svg>

                <div class="algo-intro-hud-card" data-ai-hud>
                  <div class="algo-intro-hud-top">
                    <span class="algo-intro-hud-badge" data-ai-hud-badge></span>
                    <span class="algo-intro-hud-formula" data-ai-hud-formula></span>
                  </div>
                  <div class="algo-intro-hud-msg" data-ai-hud-msg></div>
                </div>

                <div class="algo-intro-pan-hint">滾輪縮放 · 拖曳平移 · 雙擊適配</div>
                <div class="algo-intro-zoom-bar">
                  <button type="button" class="algo-z-btn" data-ai-zout title="縮小">−</button>
                  <span class="algo-z-val" data-ai-zval>100%</span>
                  <button type="button" class="algo-z-btn" data-ai-zin title="放大">+</button>
                  <button type="button" class="algo-z-btn" data-ai-zfit title="重設視角">⊡</button>
                </div>
              </div>

              <div class="algo-intro-timeline">
                <div class="algo-intro-tl-head">
                  <span class="algo-intro-tl-eyebrow">IN THIS LESSON · 本課動畫步驟</span>
                  <span class="algo-intro-tl-eyebrow" data-ai-tl-counter></span>
                </div>
                <div class="algo-intro-tl-track" data-ai-timeline></div>
              </div>
            </div>

            <div class="algo-intro-side-col">
              <article class="algo-intro-card">
                <div class="algo-intro-meta">
                  <span class="algo-intro-step-num" data-ai-step-num></span>
                  <span class="algo-intro-action-pill" data-ai-action-badge></span>
                </div>
                <h3 class="algo-intro-step-title" data-ai-step-title></h3>
                <p class="algo-intro-step-desc" data-ai-step-desc></p>
                <div class="algo-intro-callout">
                  <div class="algo-intro-callout-label" data-ai-callout-label></div>
                  <div class="algo-intro-callout-text" data-ai-callout-text></div>
                </div>
                <div class="algo-intro-nav">
                  <button type="button" class="algo-intro-nav-prev" data-ai-prev>← 上一步</button>
                  <button type="button" class="algo-intro-nav-next" data-ai-next>下一步 →</button>
                </div>
              </article>

              <article class="algo-intro-card">
                <div class="algo-intro-card-head">
                  <span class="algo-intro-card-title">逐句同步程式碼（Python）</span>
                  <span class="algo-intro-pill-muted">逐行聯動</span>
                </div>
                <div class="algo-intro-code-box" data-ai-code></div>
              </article>

              <article class="algo-intro-card">
                <div class="algo-intro-card-head">
                  <span class="algo-intro-card-title" data-ai-ctx-title></span>
                  <span class="algo-intro-pill-muted" data-ai-ctx-pill></span>
                </div>
                <div class="algo-intro-ctx-list" data-ai-ctx-list></div>
                <div class="algo-intro-ctx-note">
                  <span class="algo-intro-ctx-dot"></span>
                  <span data-ai-ctx-note></span>
                </div>
              </article>
            </div>
          </div>
        </div>
      `;

      // Wheel Zoom + Drag Pan + Double-Click Fit
      const box = mountEl.querySelector('[data-ai-box]');
      box.addEventListener('wheel', (e) => {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.12 : 0.89;
        camZoom = Math.max(0.55, Math.min(2.2, camZoom * factor));
        applyCamera();
      }, { passive: false });

      box.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button')) return;
        isDragging = true;
        box.classList.add('is-dragging');
        dragSX = e.clientX; dragSY = e.clientY;
        dragOX = camPanX; dragOY = camPanY;
        box.setPointerCapture(e.pointerId);
      });
      box.addEventListener('pointermove', (e) => {
        if (!isDragging) return;
        const scale = (baseVB.w / camZoom) / (box.clientWidth || 800);
        camPanX = dragOX + (e.clientX - dragSX) * scale;
        camPanY = dragOY + (e.clientY - dragSY) * scale;
        applyCamera();
      });
      box.addEventListener('pointerup', () => { isDragging = false; box.classList.remove('is-dragging'); });
      box.addEventListener('dblclick', () => resetCamera());

      mountEl.querySelector('[data-ai-zin]').addEventListener('click', () => { camZoom = Math.min(2.2, camZoom * 1.16); applyCamera(); });
      mountEl.querySelector('[data-ai-zout]').addEventListener('click', () => { camZoom = Math.max(0.55, camZoom * 0.86); applyCamera(); });
      mountEl.querySelector('[data-ai-zfit]').addEventListener('click', () => resetCamera());

      mountEl.querySelector('[data-ai-speed]').addEventListener('click', (e) => {
        const b = e.target.closest('[data-spd]');
        if (!b) return;
        speed = Number(b.dataset.spd);
        mountEl.querySelectorAll('[data-spd]').forEach(x => x.classList.toggle('is-active', Number(x.dataset.spd) === speed));
      });

      mountEl.querySelector('[data-ai-prev]').addEventListener('click', () => { stopAutoPlay(); if (currentStepIdx > 0) goToStep(currentStepIdx - 1); });
      mountEl.querySelector('[data-ai-next]').addEventListener('click', () => {
        stopAutoPlay();
        if (!currentLesson) return;
        goToStep(currentStepIdx < currentLesson.steps.length - 1 ? currentStepIdx + 1 : 0);
      });
      mountEl.querySelector('[data-ai-replay]').addEventListener('click', () => { stopAutoPlay(); if (currentLesson) applyStepBlocks(currentLesson.steps[currentStepIdx], true); });
      mountEl.querySelector('[data-ai-autoplay]').addEventListener('click', () => {
        if (autoPlayTimer) { stopAutoPlay(); return; }
        const btn = mountEl.querySelector('[data-ai-autoplay]');
        btn.classList.add('is-active'); btn.querySelector('span').textContent = '暫停';
        autoPlayTimer = setInterval(() => {
          if (!currentLesson) return stopAutoPlay();
          if (currentStepIdx >= currentLesson.steps.length - 1) stopAutoPlay();
          else goToStep(currentStepIdx + 1);
        }, T(2900));
      });
      mountEl.querySelector('[data-ai-fullscreen]').addEventListener('click', () => setFullscreen(!isFullscreen));
      mountEl.querySelector('[data-ai-back-practice]').addEventListener('click', () => {
        stopAutoPlay();
        if (isFullscreen) setFullscreen(false);
        if (typeof window.closeLessonAnimTab === 'function') window.closeLessonAnimTab();
      });
      mountEl.querySelector('[data-ai-timeline]').addEventListener('click', (e) => {
        const node = e.target.closest('[data-step-idx]');
        if (!node) return;
        stopAutoPlay();
        goToStep(Number(node.dataset.stepIdx));
      });
    }

    function applyStepBlocks(step, forceDrop) {
      stepStartTime = performance.now();
      const targetBlocks = (step.blocks || []).map((b) => ({
        id: b.id, val: b.val, sub: b.sub || '',
        x: b.x, y: b.y || 0, z: b.z || 0,
        w: b.w || 1, state: b.state || 'idle', dualNext: b.dualNext || null
      }));

      const prevById = new Map(liveBlocks.map((b) => [b.id, b]));
      let stagger = 0;

      liveBlocks = targetBlocks.map((tb, idx) => {
        const prev = !forceDrop && prevById.get(tb.id);
        const targetOp = tb.state === 'dimmed' ? 0.34 : 1;

        if (prev) {
          const moved = Math.hypot(tb.x - prev.cx, tb.y - prev.cy) > 0.08;
          const changed = prev.state !== tb.state || prev.val !== tb.val;
          return {
            ...tb,
            sx: prev.cx, sy: prev.cy, sz: prev.cz,
            cx: prev.cx, cy: prev.cy, cz: prev.cz,
            tx: tb.x, ty: tb.y, tz: tb.z,
            op: prev.op, sOp: prev.op, tOp: targetOp,
            delayMs: T(moved ? (stagger++) * 125 : (changed ? 60 : 0)),
            durMs: T(moved ? 540 : 400),
            hopZ: moved ? 0.65 : (tb.state === 'active' ? 0.25 : 0),
            bobActive: tb.state === 'active'
          };
        }

        return {
          ...tb,
          sx: tb.x, sy: tb.y, sz: tb.z + 1.1,
          cx: tb.x, cy: tb.y, cz: tb.z + 1.1,
          tx: tb.x, ty: tb.y, tz: tb.z,
          op: 0.02, sOp: 0.02, tOp: targetOp,
          delayMs: T(idx * 75),
          durMs: T(480),
          hopZ: 0.12,
          bobActive: tb.state === 'active'
        };
      });

      currentSpec = step;
      const hud = mountEl && mountEl.querySelector('[data-ai-hud]');
      if (hud) { hud.classList.add('is-pop'); setTimeout(() => hud.classList.remove('is-pop'), 220); }
      startAnimationLoop();
    }

    function computeBaseViewBox(sceneRoot) {
      try {
        const bb = sceneRoot.getBBox();
        if (!bb || bb.width < 10 || bb.height < 10) return;
        const padX = 56, padTop = 104, padBot = 60;
        const vw = Math.max(700, bb.width + padX * 2);
        const vh = Math.max(430, bb.height + padTop + padBot);
        const cx = bb.x + bb.width / 2;
        const cy = bb.y + bb.height / 2 - (padTop - padBot) / 2;
        baseVB = { x: cx - vw / 2, y: cy - vh / 2, w: vw, h: vh };
        applyCamera();
      } catch (e) {}
    }

    function renderScene(shouldRefit) {
      if (!mountEl || !currentLesson || !currentSpec) return;
      const svg = mountEl.querySelector('.algo-intro-svg');
      if (!svg) return;

      const sceneRoot = svg.querySelector('[data-layer="sceneRoot"]');
      const layerBase = svg.querySelector('[data-layer="base"]');
      const layerLinks = svg.querySelector('[data-layer="links"]');
      const layerBlocks = svg.querySelector('[data-layer="blocks"]');
      const layerOverlay = svg.querySelector('[data-layer="overlay"]');
      layerBase.innerHTML = ''; layerLinks.innerHTML = ''; layerBlocks.innerHTML = ''; layerOverlay.innerHTML = '';

      const map = makeMapper(currentLesson);
      const isStack = Boolean(currentLesson.stackBase);
      const isMatrix = Boolean(currentLesson.matrixBase);
      const tileW = isStack ? 128 : (isMatrix ? 80 : 86);
      const tileH = isStack ? 54 : (isMatrix ? 68 : 74);

      // 1. Sleek Rounded Contiguous Array Tray Base
      if (currentLesson.tray) {
        const tr = currentLesson.tray;
        const count = tr.count || 6;
        const p0 = map(0, 0, 0);
        const pEnd = map(count - 1, 0, 0);
        const trayX = p0.x - tileW / 2 - 14;
        const trayY = p0.y - tileH / 2 - 14;
        const trayW = (pEnd.x - p0.x) + tileW + 28 + (tr.cap ? 26 : 0);
        const trayH = tileH + 54;

        // Tray 3D bottom lip
        layerBase.appendChild(svgEl('rect', {
          x: trayX, y: trayY + 7, width: trayW, height: trayH, rx: 22,
          fill: 'var(--ai-tray-lip)'
        }));
        // Tray surface
        layerBase.appendChild(svgEl('rect', {
          x: trayX, y: trayY, width: trayW, height: trayH, rx: 22,
          fill: 'var(--ai-tray-bg)', stroke: 'var(--ai-tray-border)', 'stroke-width': '1.5'
        }));

        const startIdx = tr.startIdx || 0;
        for (let i = 0; i < count; i++) {
          const pc = map(i, 0, 0);
          // Dashed recessed slot guide
          layerBase.appendChild(svgEl('rect', {
            x: pc.x - tileW / 2, y: pc.y - tileH / 2, width: tileW, height: tileH, rx: 16,
            fill: 'none', stroke: 'var(--hairline-strong)', 'stroke-width': '1.4', 'stroke-dasharray': '5 4'
          }));
          // Crisp rounded index pill below each slot
          const idxLabel = tr.labels ? tr.labels[i] : String(i + startIdx);
          const pillW = Math.max(28, idxLabel.length * 8 + 14);
          layerBase.appendChild(svgEl('rect', {
            x: pc.x - pillW / 2, y: pc.y + tileH / 2 + 10, width: pillW, height: 22, rx: 11,
            fill: 'var(--ai-idx-bg)'
          }));
          const t = svgEl('text', {
            x: pc.x, y: pc.y + tileH / 2 + 25, fill: 'var(--ai-idx-text)',
            'font-family': 'var(--font-code)', 'font-size': '11', 'font-weight': '700', 'text-anchor': 'middle'
          });
          t.textContent = idxLabel;
          layerBase.appendChild(t);
        }

        // Sleek Rounded Hatched Capacity Wall
        if (tr.cap) {
          const capX = pEnd.x + tileW / 2 + 12;
          layerOverlay.appendChild(svgEl('rect', {
            x: capX, y: p0.y - tileH / 2, width: 16, height: tileH + 6, rx: 8,
            fill: 'url(#aiCapHatch)', stroke: '#DC2626', 'stroke-width': '1.8'
          }));
        }
      }

      // 2. Clean 2D Rounded Matrix Base
      if (isMatrix) {
        const mb = currentLesson.matrixBase;
        const rows = mb.rows || 3, cols = mb.cols || 3;
        const tl = map(0, 0, 0), br = map(cols - 1, rows - 1, 0);
        const mx = tl.x - tileW / 2 - 18, my = tl.y - tileH / 2 - 18;
        const mw = (br.x - tl.x) + tileW + 36, mh = (br.y - tl.y) + tileH + 36;
        layerBase.appendChild(svgEl('rect', { x: mx, y: my + 6, width: mw, height: mh, rx: 22, fill: 'var(--ai-tray-lip)' }));
        layerBase.appendChild(svgEl('rect', { x: mx, y: my, width: mw, height: mh, rx: 22, fill: 'var(--ai-tray-bg)', stroke: 'var(--ai-tray-border)', 'stroke-width': '1.5' }));

        for (let r = 0; r < rows; r++) {
          const pr = map(0, r, 0);
          const t = svgEl('text', { x: mx - 18, y: pr.y + 4, fill: 'var(--ink-muted)', 'font-family': 'var(--font-code)', 'font-size': '12', 'font-weight': '700', 'text-anchor': 'end' });
          t.textContent = `r=${r}`;
          layerBase.appendChild(t);
        }
        for (let c = 0; c < cols; c++) {
          const pc = map(c, 0, 0);
          const t = svgEl('text', { x: pc.x, y: my - 12, fill: 'var(--ink-muted)', 'font-family': 'var(--font-code)', 'font-size': '12', 'font-weight': '700', 'text-anchor': 'middle' });
          t.textContent = `c=${c}`;
          layerBase.appendChild(t);
        }
      }

      // 3. Sleek Vertical Stack / Call Stack Base
      if (isStack) {
        const sb = currentLesson.stackBase;
        const p = map(sb.x || 0, 0, 0);
        layerBase.appendChild(svgEl('rect', {
          x: p.x - tileW / 2 - 20, y: p.y + tileH / 2 + 8, width: tileW + 40, height: 18, rx: 9,
          fill: 'var(--ai-idx-bg)'
        }));
        const t = svgEl('text', {
          x: p.x, y: p.y + tileH / 2 + 44, fill: 'var(--ink-muted)',
          'font-family': 'var(--font-code)', 'font-size': '12', 'font-weight': '700', 'text-anchor': 'middle'
        });
        t.textContent = sb.label || 'STACK (LIFO)';
        layerBase.appendChild(t);
      }

      // 4. Smooth Curved Links with Glowing Traveling Orbs
      for (const lk of (currentSpec.links || [])) {
        const p1 = map(lk.from[0] - 0.5, (lk.from[1] || 0.5) - 0.5, (lk.from[2] || 0.3) - 0.3);
        const p2 = map(lk.to[0] - 0.5, (lk.to[1] || 0.5) - 0.5, (lk.to[2] || 0.3) - 0.3);
        const mx = (p1.x + p2.x) / 2;
        const my = (p1.y + p2.y) / 2 - (lk.arc || 36);
        const col = lk.active ? '#08788C' : 'var(--hairline-strong)';
        const d = `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;

        layerLinks.appendChild(svgEl('path', {
          d, fill: 'none', stroke: col, 'stroke-width': lk.active ? '3' : '2',
          'stroke-linecap': 'round', 'stroke-dasharray': lk.dashed ? '6 5' : 'none', opacity: lk.dimmed ? '0.28' : '0.9'
        }));

        if (lk.active) {
          const t = pulsePhase % 1;
          const inv = 1 - t;
          const dx = inv * inv * p1.x + 2 * inv * t * mx + t * t * p2.x;
          const dy = inv * inv * p1.y + 2 * inv * t * my + t * t * p2.y;
          layerOverlay.appendChild(svgEl('circle', {
            cx: dx.toFixed(1), cy: dy.toFixed(1), r: '5.5', fill: '#E6FF00', stroke: '#111111', 'stroke-width': '2'
          }));
        }
      }

      // 5. Sleek Tactile 2.5D Rounded Keycap Tiles (ZERO ugly isometric polygon seams!)
      const sorted = [...liveBlocks].sort((a, b) => (a.cy - b.cy) || (a.cz - b.cz));
      for (const b of sorted) {
        if (b.op <= 0.03) continue;
        const pal = getKeycapPalette(b.state);
        const pc = map(b.cx, b.cy, b.cz);
        const w = tileW * (b.w > 1.05 ? 1.12 : 1);
        const h = tileH;
        const x = pc.x - w / 2;
        const y = pc.y - h / 2;

        const g = svgEl('g', {
          opacity: b.op.toFixed(3),
          filter: b.state === 'active' ? 'url(#aiActiveGlow)' : (pal.dashed ? 'none' : 'url(#aiKeyShadow)')
        });

        // 3D Extruded Bottom Lip (gives crisp keycap depth without polygon clutter!)
        if (pal.lip !== 'none') {
          g.appendChild(svgEl('rect', {
            x, y: y + 6, width: w, height: h, rx: 16,
            fill: pal.lip, stroke: pal.stroke, 'stroke-width': '1.4'
          }));
        }

        // Main Tactile Rounded Top Surface
        g.appendChild(svgEl('rect', {
          x, y, width: w, height: h, rx: 16,
          fill: pal.top, stroke: pal.stroke, 'stroke-width': b.state === 'active' ? '2' : '1.6',
          'stroke-dasharray': pal.dashed ? '6 4' : 'none'
        }));

        // Subtle Glossy Inner Top Rim Highlight
        if (!pal.dashed) {
          g.appendChild(svgEl('line', {
            x1: x + 16, y1: y + 3, x2: x + w - 16, y2: y + 3,
            stroke: '#FFFFFF', 'stroke-opacity': '0.45', 'stroke-width': '2', 'stroke-linecap': 'round'
          }));
        }

        // Optional Linked List dual-cell pointer dot
        if (b.dualNext) {
          g.appendChild(svgEl('line', { x1: x + w - 22, y1: y + 8, x2: x + w - 22, y2: y + h - 8, stroke: pal.stroke, 'stroke-opacity': '0.3', 'stroke-width': '1.2' }));
          g.appendChild(svgEl('circle', { cx: x + w - 11, cy: pc.y, r: '4', fill: pal.stroke }));
        }

        // Crisp Value Typography
        const valStr = String(b.val);
        const fs = valStr.length > 6 ? '13' : (valStr.length > 3 ? '15.5' : '19');
        const txt = svgEl('text', {
          x: b.dualNext ? pc.x - 10 : pc.x,
          y: b.sub ? pc.y - 1 : pc.y + 6.5,
          fill: pal.text,
          'font-family': 'var(--font-code)', 'font-size': fs, 'font-weight': '800', 'text-anchor': 'middle'
        });
        txt.textContent = valStr;
        g.appendChild(txt);

        // Clean Sub-Label Pill (variable name / memory address)
        if (b.sub) {
          const sw = Math.max(38, b.sub.length * 7.2 + 14);
          g.appendChild(svgEl('rect', {
            x: pc.x - sw / 2, y: pc.y + 8, width: sw, height: 18, rx: 9,
            fill: pal.subBg
          }));
          const st = svgEl('text', {
            x: pc.x, y: pc.y + 20.5, fill: pal.subText,
            'font-family': 'var(--font-code)', 'font-size': '10', 'font-weight': '700', 'text-anchor': 'middle'
          });
          st.textContent = b.sub;
          g.appendChild(st);
        }

        layerBlocks.appendChild(g);
      }

      // 6. Clean Non-Overlapping Floating Pointer Pills
      for (const pl of (currentSpec.pills || [])) {
        const anchor = map(pl.x - 0.5, (pl.y || 0.5) - 0.5, pl.z || 0.5);
        const ax = anchor.x;
        const ay = anchor.y - tileH / 2 - 12;
        const px = ax + (pl.dx || 0);
        const py = ay - 26;

        let bg = '#111111', fg = '#E6FF00';
        if (pl.tone === 'primary') { bg = '#E6FF00'; fg = '#111111'; }
        else if (pl.tone === 'mint') { bg = '#047857'; fg = '#FFFFFF'; }
        else if (pl.tone === 'cyan') { bg = '#08788C'; fg = '#FFFFFF'; }
        else if (pl.tone === 'err') { bg = '#DC2626'; fg = '#FFFFFF'; }

        const g = svgEl('g', { filter: 'url(#aiKeyShadow)' });
        g.appendChild(svgEl('line', { x1: ax, y1: ay + 6, x2: px, y2: py + 13, stroke: bg === '#E6FF00' ? '#111111' : bg, 'stroke-width': '2', 'stroke-linecap': 'round' }));
        const tw = Math.max(76, [...pl.text].reduce((a, c) => a + (c.charCodeAt(0) > 255 ? 12.5 : 7.8), 0) + 24);
        g.appendChild(svgEl('rect', { x: px - tw / 2, y: py - 14, width: tw, height: 28, rx: 14, fill: bg, stroke: bg === '#E6FF00' ? '#111111' : 'none', 'stroke-width': '1.4' }));
        const t = svgEl('text', { x: px, y: py + 4.5, fill: fg, 'font-family': 'var(--font-code), var(--font-ui)', 'font-size': '11.5', 'font-weight': '700', 'text-anchor': 'middle' });
        t.textContent = pl.text;
        g.appendChild(t);
        layerOverlay.appendChild(g);
      }

      if (shouldRefit) computeBaseViewBox(sceneRoot);
    }

    function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }

    function startAnimationLoop() {
      stopRaf();
      const hasLink = currentSpec && (currentSpec.links || []).some(l => l.active);
      const hasBob = liveBlocks.some(b => b.bobActive);
      let fitted = false;

      const tick = (now) => {
        const elapsed = now - stepStartTime;
        let moving = false;
        for (const b of liveBlocks) {
          const lt = (elapsed - b.delayMs) / b.durMs;
          if (lt < 0) { moving = true; continue; }
          if (lt < 1) {
            const e = easeOutCubic(lt);
            const arc = Math.sin(Math.PI * lt) * b.hopZ;
            b.cx = b.sx + (b.tx - b.sx) * e;
            b.cy = b.sy + (b.ty - b.sy) * e;
            b.cz = b.sz + (b.tz - b.sz) * e + arc;
            b.op = b.sOp + (b.tOp - b.sOp) * e;
            moving = true;
          } else {
            b.cx = b.tx; b.cy = b.ty;
            b.cz = b.tz + (b.bobActive ? Math.sin((elapsed - b.delayMs - b.durMs) / 460) * 0.05 : 0);
            b.op = b.tOp;
          }
        }
        if (hasLink) pulsePhase = (pulsePhase + 0.016 * speed) % 1;

        const needRefit = !fitted || (!moving && fitted !== 'settled');
        renderScene(needRefit);
        if (!fitted) fitted = true;
        if (!moving) fitted = 'settled';

        if (moving || hasLink || hasBob) rafId = requestAnimationFrame(tick);
        else rafId = null;
      };
      rafId = requestAnimationFrame(tick);
    }

    function goToStep(idx) {
      if (!currentLesson) return;
      const steps = currentLesson.steps;
      currentStepIdx = Math.max(0, Math.min(idx, steps.length - 1));
      const s = steps[currentStepIdx];

      mountEl.querySelector('[data-ai-hud-badge]').textContent = s.badge || `STEP ${currentStepIdx + 1}`;
      mountEl.querySelector('[data-ai-hud-formula]').textContent = s.stagePill || s.short;
      mountEl.querySelector('[data-ai-hud-msg]').textContent = s.title;

      mountEl.querySelector('[data-ai-tl-counter]').textContent = `Step ${currentStepIdx + 1} of ${steps.length}`;
      mountEl.querySelector('[data-ai-step-num]').textContent = `STEP ${currentStepIdx + 1} / ${steps.length}`;
      mountEl.querySelector('[data-ai-action-badge]').textContent = s.badge || 'STEP';
      mountEl.querySelector('[data-ai-step-title]').textContent = s.title;
      mountEl.querySelector('[data-ai-step-desc]').textContent = s.desc;
      mountEl.querySelector('[data-ai-callout-label]').textContent = s.calloutLabel || '核心概念';
      mountEl.querySelector('[data-ai-callout-text]').textContent = s.calloutText || '';

      const prevBtn = mountEl.querySelector('[data-ai-prev]');
      const nextBtn = mountEl.querySelector('[data-ai-next]');
      prevBtn.disabled = currentStepIdx === 0;
      nextBtn.textContent = currentStepIdx < steps.length - 1 ? `下一步：${steps[currentStepIdx + 1].short} →` : '重看第 1 步 ↺';

      mountEl.querySelector('[data-ai-timeline]').innerHTML = steps.map((st, i) => `
        <button type="button" class="algo-intro-step-node ${i === currentStepIdx ? 'is-active' : ''} ${i < currentStepIdx ? 'is-visited' : ''}" data-step-idx="${i}">
          <span class="algo-intro-step-circle">${i + 1}</span>
          <span class="algo-intro-step-label">${escapeHtml(st.short)}</span>
        </button>`).join('');

      const hl = new Set(s.lines || []);
      mountEl.querySelector('[data-ai-code]').innerHTML = (currentLesson.code || []).map((line, i) => `
        <div class="algo-intro-code-line ${hl.has(i + 1) ? 'is-active' : ''}">
          <span class="algo-intro-code-ln">${i + 1}</span><span>${highlightPython(line)}</span>
        </div>`).join('');

      const ctx = s.ctx || { title: '狀態追蹤', pill: '', rows: [], note: '' };
      mountEl.querySelector('[data-ai-ctx-title]').textContent = ctx.title;
      mountEl.querySelector('[data-ai-ctx-pill]').textContent = ctx.pill || '';
      mountEl.querySelector('[data-ai-ctx-list]').innerHTML = (ctx.rows || []).map((r) => `
        <div class="algo-intro-ctx-row ${r.active ? 'is-active' : ''}">
          <span>${escapeHtml(r.k)}</span><span class="algo-intro-ctx-val">${escapeHtml(r.v)}</span>
        </div>`).join('');
      mountEl.querySelector('[data-ai-ctx-note]').textContent = ctx.note || '';

      applyStepBlocks(s, false);
    }

    function mountForChapter(ch) {
      mountEl = document.getElementById('algoIntroContainer');
      if (!mountEl) return;
      const key = String(ch);
      const lesson = getLessonsMap()[key];
      if (!lesson) { hide(); return; }

      mountEl.classList.remove('hidden');
      if (!mountEl.querySelector('#algoIntroWrap')) buildShell();

      if (currentChapter !== key) {
        stopAutoPlay();
        currentChapter = key;
        currentLesson = lesson;
        liveBlocks = [];
        camZoom = 1; camPanX = 0; camPanY = 0;
        mountEl.querySelector('[data-ai-title]').textContent = lesson.title;
        mountEl.querySelector('[data-ai-subtitle]').textContent = lesson.subtitle || '';
        goToStep(0);
      } else {
        applyStepBlocks(currentLesson.steps[currentStepIdx], false);
      }
    }

    function hide() {
      stopAutoPlay();
      stopRaf();
      if (isFullscreen) setFullscreen(false);
      mountEl = document.getElementById('algoIntroContainer');
      if (mountEl) mountEl.classList.add('hidden');
    }

    new MutationObserver(() => {
      if (currentLesson && mountEl && !mountEl.classList.contains('hidden')) renderScene(false);
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isFullscreen) { setFullscreen(false); return; }
      if (!currentLesson || !mountEl || mountEl.classList.contains('hidden')) return;
      const tag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || (document.activeElement && document.activeElement.isContentEditable)) return;
      if (e.key === 'ArrowRight' && currentStepIdx < currentLesson.steps.length - 1) { stopAutoPlay(); goToStep(currentStepIdx + 1); }
      else if (e.key === 'ArrowLeft' && currentStepIdx > 0) { stopAutoPlay(); goToStep(currentStepIdx - 1); }
    });

    return { mountForChapter, hide };
  }

  window.AlgoIntroEngine = createEngine();
})();
