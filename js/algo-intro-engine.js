// =========================================================================
// PYTHON LAB — SOFT-ROUNDED 3D ISOMETRIC CONCEPT VISUALIZER ENGINE
// Pure SVG + requestAnimationFrame spring interpolation, zero dependencies
// =========================================================================
(function () {
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const COS30 = Math.cos(Math.PI / 6);
  const SIN30 = 0.5;

  function svgEl(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        el.setAttribute(k, String(v));
      }
    }
    return el;
  }

  // Convert polygon points into a soft-rounded SVG path using quadratic corner bevels
  function roundedPolyPath(points, radius) {
    const n = points.length;
    if (n < 3) return '';
    let d = '';
    for (let i = 0; i < n; i++) {
      const prev = points[(i - 1 + n) % n];
      const curr = points[i];
      const next = points[(i + 1) % n];
      const v1x = prev.x - curr.x, v1y = prev.y - curr.y;
      const v2x = next.x - curr.x, v2y = next.y - curr.y;
      const l1 = Math.hypot(v1x, v1y) || 1;
      const l2 = Math.hypot(v2x, v2y) || 1;
      const r = Math.min(radius, l1 * 0.32, l2 * 0.32);
      const p1x = curr.x + (v1x / l1) * r;
      const p1y = curr.y + (v1y / l1) * r;
      const p2x = curr.x + (v2x / l2) * r;
      const p2y = curr.y + (v2y / l2) * r;
      if (i === 0) {
        d += `M ${p1x.toFixed(1)} ${p1y.toFixed(1)} `;
      } else {
        d += `L ${p1x.toFixed(1)} ${p1y.toFixed(1)} `;
      }
      d += `Q ${curr.x.toFixed(1)} ${curr.y.toFixed(1)} ${p2x.toFixed(1)} ${p2y.toFixed(1)} `;
    }
    return d + 'Z';
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function highlightPython(raw) {
    // Separate comment first
    let code = raw;
    let comment = '';
    let inStr = null;
    for (let i = 0; i < raw.length; i++) {
      const c = raw[i];
      if (!inStr && (c === '"' || c === "'")) inStr = c;
      else if (inStr && c === inStr && raw[i - 1] !== '\\') inStr = null;
      else if (!inStr && c === '#') {
        code = raw.slice(0, i);
        comment = raw.slice(i);
        break;
      }
    }
    let out = escapeHtml(code);
    // Strings
    out = out.replace(/(&quot;[^&]*?&quot;|"[^"]*?"|'[^']*?')/g, '<span class="ai-str">$1</span>');
    // Keywords
    out = out.replace(/\b(def|return|if|elif|else|while|for|in|and|or|not|True|False|None|global|with|open|as)\b/g, '<span class="ai-kw">$1</span>');
    // Builtins / methods
    out = out.replace(/\b(print|input|int|float|str|len|range|append|pop|insert|ord|chr|read|write|readline)\b/g, '<span class="ai-fn">$1</span>');
    // Numbers
    out = out.replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="ai-num">$1</span>');
    if (comment) {
      out += `<span class="ai-cm">${escapeHtml(comment)}</span>`;
    }
    return out;
  }

  // Projection helper parameterized by lesson view config
  function makeProjector(cfg) {
    const unit = (cfg && cfg.unit) || 64;
    const ox = (cfg && cfg.ox) || 210;
    const oy = (cfg && cfg.oy) || 150;
    return function iso(x, y, z) {
      const zz = z || 0;
      return {
        x: ox + (x - y) * COS30 * unit,
        y: oy + (x + y) * SIN30 * unit - zz * unit
      };
    };
  }

  function getPaletteForState(blockState) {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (blockState === 'active') {
      return {
        top: '#E6FF00',
        left: '#C7DC00',
        right: '#A8BA00',
        stroke: '#111111',
        text: '#111111'
      };
    }
    if (blockState === 'shifted' || blockState === 'cyan') {
      return {
        top: 'var(--ai-block-shifted-top)',
        left: 'var(--ai-block-shifted-left)',
        right: 'var(--ai-block-shifted-right)',
        stroke: isDark ? '#38BDF8' : '#0284C7',
        text: 'var(--ai-block-text)'
      };
    }
    if (blockState === 'done' || blockState === 'mint') {
      return {
        top: 'var(--ai-block-done-top)',
        left: 'var(--ai-block-done-left)',
        right: 'var(--ai-block-done-right)',
        stroke: isDark ? '#34D399' : '#059669',
        text: 'var(--ai-block-text)'
      };
    }
    if (blockState === 'error' || blockState === 'limit') {
      return {
        top: isDark ? '#5C2024' : '#FEE2E2',
        left: isDark ? '#45161A' : '#FECACA',
        right: isDark ? '#341013' : '#FCA5A5',
        stroke: isDark ? '#F87171' : '#DC2626',
        text: isDark ? '#FCA5A5' : '#991B1B'
      };
    }
    if (blockState === 'ghost') {
      return {
        top: isDark ? 'rgba(230,255,0,0.14)' : 'rgba(230,255,0,0.28)',
        left: isDark ? 'rgba(230,255,0,0.08)' : 'rgba(230,255,0,0.16)',
        right: isDark ? 'rgba(230,255,0,0.05)' : 'rgba(230,255,0,0.10)',
        stroke: isDark ? '#E6FF00' : '#4B5563',
        text: isDark ? '#E6FF00' : '#111111',
        dashed: true
      };
    }
    if (blockState === 'dimmed') {
      return {
        top: 'var(--ai-block-top)',
        left: 'var(--ai-block-left)',
        right: 'var(--ai-block-right)',
        stroke: 'var(--hairline-strong)',
        text: 'var(--ink-muted)',
        dim: 0.36
      };
    }
    return {
      top: 'var(--ai-block-top)',
      left: 'var(--ai-block-left)',
      right: 'var(--ai-block-right)',
      stroke: 'var(--ai-block-stroke)',
      text: 'var(--ai-block-text)'
    };
  }

  function createEngine() {
    let mountEl = null;
    let currentChapter = null;
    let currentLesson = null;
    let currentStepIdx = 0;
    let isCollapsed = false;
    let visitedChapters = new Set();
    let autoPlayTimer = null;
    let rafId = null;
    let pulsePhase = 0;

    // Live animated entity map keyed by block id
    let liveBlocks = [];
    let currentSpec = null;

    function getLessonsMap() {
      return window.ALGO_INTRO_LESSONS || {};
    }

    function stopAutoPlay() {
      if (autoPlayTimer) {
        clearInterval(autoPlayTimer);
        autoPlayTimer = null;
      }
      if (!mountEl) return;
      const btn = mountEl.querySelector('[data-ai-autoplay]');
      if (btn) {
        btn.classList.remove('is-active');
        btn.querySelector('span').textContent = '自動演示';
      }
    }

    function stopRaf() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    function buildShell() {
      mountEl.innerHTML = `
        <div class="algo-intro-wrap" id="algoIntroWrap">
          <div class="algo-intro-bar">
            <div class="algo-intro-bar-left">
              <span class="algo-intro-badge">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
                3D 流程動畫
              </span>
              <div class="algo-intro-title-group">
                <h2 class="algo-intro-title" data-ai-title></h2>
                <span class="algo-intro-subtitle" data-ai-subtitle></span>
              </div>
            </div>
            <div class="algo-intro-bar-actions">
              <button type="button" class="algo-intro-btn" data-ai-replay title="重播本步動畫">重播</button>
              <button type="button" class="algo-intro-btn" data-ai-autoplay title="自動播放本課步驟"><span>自動演示</span></button>
              <button type="button" class="algo-intro-btn" data-ai-toggle>收合動畫</button>
            </div>
          </div>

          <div class="algo-intro-body">
            <div class="algo-intro-stage-col">
              <div class="algo-intro-canvas-box">
                <svg class="algo-intro-svg" viewBox="0 0 800 450" role="img" aria-label="課題 3D 等距動畫">
                  <defs>
                    <pattern id="aiCapHatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-38)">
                      <rect width="8" height="8" fill="#DC2626" fill-opacity="0.16" />
                      <line x1="0" y1="0" x2="0" y2="8" stroke="#DC2626" stroke-width="2.4" stroke-linecap="round" />
                    </pattern>
                    <filter id="aiSoftShadow" x="-20%" y="-20%" width="140%" height="140%">
                      <feDropShadow dx="0" dy="6" stdDeviation="5" flood-color="#000000" flood-opacity="0.12" />
                    </filter>
                  </defs>
                  <g data-layer="base"></g>
                  <g data-layer="links"></g>
                  <g data-layer="blocks"></g>
                  <g data-layer="overlay"></g>
                </svg>
                <div class="algo-intro-canvas-pill" data-ai-stage-pill></div>
                <div class="algo-intro-legend">
                  <span><i class="algo-intro-legend-dot" style="background:#E6FF00;border:1px solid #111;"></i>目前執行</span>
                  <span><i class="algo-intro-legend-dot" style="background:var(--ai-cyan);"></i>追蹤／搬移</span>
                  <span><i class="algo-intro-legend-dot" style="background:var(--ai-mint);"></i>完成／符合</span>
                </div>
              </div>

              <div class="algo-intro-timeline">
                <div class="algo-intro-tl-head">
                  <span class="algo-intro-tl-eyebrow">IN THIS LESSON · 本課步驟</span>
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

      // Bind controls
      mountEl.querySelector('[data-ai-prev]').addEventListener('click', () => {
        stopAutoPlay();
        if (currentStepIdx > 0) goToStep(currentStepIdx - 1);
      });
      mountEl.querySelector('[data-ai-next]').addEventListener('click', () => {
        stopAutoPlay();
        if (!currentLesson) return;
        if (currentStepIdx < currentLesson.steps.length - 1) {
          goToStep(currentStepIdx + 1);
        } else {
          goToStep(0);
        }
      });
      mountEl.querySelector('[data-ai-replay]').addEventListener('click', () => {
        stopAutoPlay();
        applyStepBlocks(currentLesson.steps[currentStepIdx], true);
      });
      mountEl.querySelector('[data-ai-autoplay]').addEventListener('click', () => {
        if (autoPlayTimer) {
          stopAutoPlay();
          return;
        }
        const btn = mountEl.querySelector('[data-ai-autoplay]');
        btn.classList.add('is-active');
        btn.querySelector('span').textContent = '暫停';
        if (isCollapsed) setCollapsed(false);
        autoPlayTimer = setInterval(() => {
          if (!currentLesson) return stopAutoPlay();
          if (currentStepIdx >= currentLesson.steps.length - 1) {
            stopAutoPlay();
          } else {
            goToStep(currentStepIdx + 1);
          }
        }, 2500);
      });
      mountEl.querySelector('[data-ai-toggle]').addEventListener('click', () => {
        stopAutoPlay();
        setCollapsed(!isCollapsed);
      });
      mountEl.querySelector('[data-ai-timeline]').addEventListener('click', (e) => {
        const node = e.target.closest('[data-step-idx]');
        if (!node) return;
        stopAutoPlay();
        goToStep(Number(node.dataset.stepIdx));
      });
    }

    function setCollapsed(flag) {
      isCollapsed = flag;
      const wrap = mountEl && mountEl.querySelector('#algoIntroWrap');
      const btn = mountEl && mountEl.querySelector('[data-ai-toggle]');
      if (wrap) wrap.classList.toggle('is-collapsed', isCollapsed);
      if (btn) btn.textContent = isCollapsed ? '展開動畫' : '收合動畫';
      if (!isCollapsed && currentLesson) {
        renderScene();
      }
    }

    function applyStepBlocks(step, forceDrop) {
      const targetBlocks = (step.blocks || []).map((b) => ({
        id: b.id,
        val: b.val,
        sub: b.sub || '',
        x: b.x,
        y: b.y || 0,
        z: b.z || 0,
        w: b.w || 0.78,
        d: b.d || 0.78,
        h: b.h || 0.56,
        state: b.state || 'idle',
        dualNext: b.dualNext || null
      }));

      const prevById = new Map(liveBlocks.map((b) => [b.id, b]));
      liveBlocks = targetBlocks.map((tb) => {
        const prev = !forceDrop && prevById.get(tb.id);
        if (prev) {
          return {
            ...tb,
            cx: prev.cx,
            cy: prev.cy,
            cz: prev.cz,
            tx: tb.x,
            ty: tb.y,
            tz: tb.z,
            op: prev.op,
            tOp: tb.state === 'dimmed' ? 0.36 : 1
          };
        }
        return {
          ...tb,
          cx: tb.x,
          cy: tb.y,
          cz: tb.z + 0.9,
          tx: tb.x,
          ty: tb.y,
          tz: tb.z,
          op: 0.05,
          tOp: tb.state === 'dimmed' ? 0.36 : 1
        };
      });

      currentSpec = step;
      startAnimationLoop();
    }

    function renderScene() {
      if (!mountEl || !currentLesson || !currentSpec) return;
      const svg = mountEl.querySelector('.algo-intro-svg');
      if (!svg) return;

      const layerBase = svg.querySelector('[data-layer="base"]');
      const layerLinks = svg.querySelector('[data-layer="links"]');
      const layerBlocks = svg.querySelector('[data-layer="blocks"]');
      const layerOverlay = svg.querySelector('[data-layer="overlay"]');

      layerBase.innerHTML = '';
      layerLinks.innerHTML = '';
      layerBlocks.innerHTML = '';
      layerOverlay.innerHTML = '';

      const iso = makeProjector(currentLesson.view || {});

      // 1. Optional Contiguous Rounded 3D Tray (for arrays, sorting, searching, queues)
      if (currentLesson.tray) {
        const tr = currentLesson.tray;
        const count = tr.count || 6;
        const x0 = -0.14, x1 = count + 0.14, y0 = -0.14, y1 = 1.14, zT = 0, zB = -0.26;
        // Soft ground shadow
        layerBase.appendChild(svgEl('path', {
          d: roundedPolyPath([iso(x0 - 0.06, y0 - 0.06, -0.34), iso(x1 + 0.08, y0 - 0.06, -0.34), iso(x1 + 0.08, y1 + 0.1, -0.34), iso(x0 - 0.06, y1 + 0.1, -0.34)], 14),
          fill: 'rgba(0,0,0,0.07)'
        }));
        // Top tray
        layerBase.appendChild(svgEl('path', {
          d: roundedPolyPath([iso(x0, y0, zT), iso(x1, y0, zT), iso(x1, y1, zT), iso(x0, y1, zT)], 12),
          fill: 'var(--ai-tray-top)',
          stroke: 'var(--ai-tray-stroke)',
          'stroke-width': '1.4',
          'stroke-linejoin': 'round'
        }));
        // Front-left dark wall
        layerBase.appendChild(svgEl('path', {
          d: roundedPolyPath([iso(x0, y1, zT), iso(x1, y1, zT), iso(x1, y1, zB), iso(x0, y1, zB)], 6),
          fill: 'var(--ai-tray-left)',
          stroke: 'var(--ai-tray-stroke)',
          'stroke-width': '1.4',
          'stroke-linejoin': 'round'
        }));
        // Right side wall
        layerBase.appendChild(svgEl('path', {
          d: roundedPolyPath([iso(x1, y0, zT), iso(x1, y1, zT), iso(x1, y1, zB), iso(x1, y0, zB)], 6),
          fill: 'var(--ai-tray-right)',
          stroke: 'var(--ai-tray-stroke)',
          'stroke-width': '1.4',
          'stroke-linejoin': 'round'
        }));

        const startIdx = tr.startIdx || 0;
        for (let i = 0; i < count; i++) {
          const sx0 = i + 0.1, sx1 = i + 0.9, sy0 = 0.1, sy1 = 0.9;
          layerBase.appendChild(svgEl('path', {
            d: roundedPolyPath([iso(sx0, sy0, 0.005), iso(sx1, sy0, 0.005), iso(sx1, sy1, 0.005), iso(sx0, sy1, 0.005)], 7),
            fill: 'none',
            stroke: 'var(--hairline-strong)',
            'stroke-width': '1.2',
            'stroke-dasharray': '4 3',
            'stroke-linecap': 'round'
          }));
          const lbl = iso(i + 0.5, y1, -0.14);
          const t = svgEl('text', {
            x: lbl.x,
            y: lbl.y + 4,
            fill: 'var(--ai-idx-text)',
            'font-family': 'var(--font-code)',
            'font-size': '11.5',
            'font-weight': '700',
            'text-anchor': 'middle'
          });
          t.textContent = tr.labels ? tr.labels[i] : String(i + startIdx);
          layerBase.appendChild(t);
        }

        // Optional hatched capacity cap
        if (tr.cap) {
          const cx0 = count + 0.02, cx1 = count + 0.16, cy0 = -0.04, cy1 = 1.04, cz1 = 0.65;
          layerOverlay.appendChild(svgEl('path', {
            d: roundedPolyPath([iso(cx0, cy0, cz1), iso(cx1, cy0, cz1), iso(cx1, cy1, cz1), iso(cx0, cy1, cz1)], 4),
            fill: 'var(--ai-err)',
            'fill-opacity': '0.85',
            stroke: 'var(--ai-err)',
            'stroke-width': '1.3',
            'stroke-linejoin': 'round'
          }));
          layerOverlay.appendChild(svgEl('path', {
            d: roundedPolyPath([iso(cx0, cy1, cz1), iso(cx1, cy1, cz1), iso(cx1, cy1, 0), iso(cx0, cy1, 0)], 4),
            fill: 'url(#aiCapHatch)',
            stroke: 'var(--ai-err)',
            'stroke-width': '1.3',
            'stroke-linejoin': 'round'
          }));
          layerOverlay.appendChild(svgEl('path', {
            d: roundedPolyPath([iso(cx1, cy0, cz1), iso(cx1, cy1, cz1), iso(cx1, cy1, 0), iso(cx1, cy0, 0)], 4),
            fill: 'url(#aiCapHatch)',
            stroke: 'var(--ai-err)',
            'stroke-width': '1.3',
            'stroke-linejoin': 'round'
          }));
        }
      }

      // 2. Optional 2D Matrix Base Platform
      if (currentLesson.matrixBase) {
        const mb = currentLesson.matrixBase;
        const rows = mb.rows || 3, cols = mb.cols || 3;
        const x0 = -0.18, x1 = cols + 0.18, y0 = -0.18, y1 = rows + 0.18;
        layerBase.appendChild(svgEl('path', {
          d: roundedPolyPath([iso(x0, y0, -0.04), iso(x1, y0, -0.04), iso(x1, y1, -0.04), iso(x0, y1, -0.04)], 14),
          fill: 'var(--ai-tray-top)',
          stroke: 'var(--ai-tray-stroke)',
          'stroke-width': '1.4'
        }));
        for (let r = 0; r < rows; r++) {
          const p = iso(-0.42, r + 0.5, 0);
          const t = svgEl('text', {
            x: p.x, y: p.y + 4, fill: 'var(--ink-muted)',
            'font-family': 'var(--font-code)', 'font-size': '11.5', 'font-weight': '700', 'text-anchor': 'middle'
          });
          t.textContent = `r=${r}`;
          layerBase.appendChild(t);
        }
        for (let c = 0; c < cols; c++) {
          const p = iso(c + 0.5, -0.42, 0);
          const t = svgEl('text', {
            x: p.x, y: p.y + 4, fill: 'var(--ink-muted)',
            'font-family': 'var(--font-code)', 'font-size': '11.5', 'font-weight': '700', 'text-anchor': 'middle'
          });
          t.textContent = `c=${c}`;
          layerBase.appendChild(t);
        }
      }

      // 3. Optional Stack / Call Stack Vertical Column Frame
      if (currentLesson.stackBase) {
        const sb = currentLesson.stackBase;
        const x0 = sb.x - 0.25, x1 = sb.x + 1.25, y0 = -0.25, y1 = 1.25;
        layerBase.appendChild(svgEl('path', {
          d: roundedPolyPath([iso(x0, y0, -0.05), iso(x1, y0, -0.05), iso(x1, y1, -0.05), iso(x0, y1, -0.05)], 14),
          fill: 'var(--ai-tray-top)',
          stroke: 'var(--ai-tray-stroke)',
          'stroke-width': '1.5'
        }));
        const lbl = iso(sb.x + 0.5, 1.48, -0.05);
        const t = svgEl('text', {
          x: lbl.x, y: lbl.y + 4, fill: 'var(--ink-muted)',
          'font-family': 'var(--font-code)', 'font-size': '11.5', 'font-weight': '700', 'text-anchor': 'middle'
        });
        t.textContent = sb.label || 'STACK (LIFO)';
        layerBase.appendChild(t);
      }

      // 4. Curved Flow Links / Arrows (for Branching, Linked Lists, Loops, Swaps)
      const links = currentSpec.links || [];
      for (const lk of links) {
        const p1 = iso(lk.from[0], lk.from[1], lk.from[2] || 0.28);
        const p2 = iso(lk.to[0], lk.to[1], lk.to[2] || 0.28);
        const mx = (p1.x + p2.x) / 2;
        const my = (p1.y + p2.y) / 2 - (lk.arc || 18);
        const stroke = lk.active ? '#E6FF00' : (lk.color || 'var(--hairline-strong)');
        const strokeW = lk.active ? 3.2 : 2;
        const pathD = `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
        if (lk.active) {
          layerLinks.appendChild(svgEl('path', {
            d: pathD, fill: 'none', stroke: '#111111', 'stroke-width': '5.2', 'stroke-linecap': 'round', opacity: '0.28'
          }));
        }
        layerLinks.appendChild(svgEl('path', {
          d: pathD,
          fill: 'none',
          stroke: stroke,
          'stroke-width': String(strokeW),
          'stroke-linecap': 'round',
          'stroke-dasharray': lk.dashed ? '6 5' : 'none',
          opacity: lk.dimmed ? '0.3' : '1'
        }));
        // Animated traveling dot along active curve
        if (lk.active) {
          const t = (pulsePhase % 1);
          const inv = 1 - t;
          const dotX = inv * inv * p1.x + 2 * inv * t * mx + t * t * p2.x;
          const dotY = inv * inv * p1.y + 2 * inv * t * my + t * t * p2.y;
          layerOverlay.appendChild(svgEl('circle', {
            cx: dotX.toFixed(1),
            cy: dotY.toFixed(1),
            r: '5',
            fill: '#E6FF00',
            stroke: '#111111',
            'stroke-width': '1.6'
          }));
        }
      }

      // 5. Soft-Rounded 3D Isometric Blocks (Painter's algorithm back-to-front)
      const sorted = [...liveBlocks].sort((a, b) => (a.cx + a.cy) - (b.cx + b.cy) || a.cz - b.cz);
      for (const b of sorted) {
        if (b.op <= 0.03) continue;
        const pal = getPaletteForState(b.state);
        const g = svgEl('g', { opacity: b.op.toFixed(3) });
        const padX = (1 - b.w) / 2;
        const padY = (1 - b.d) / 2;
        const x0 = b.cx + padX, x1 = b.cx + 1 - padX;
        const y0 = b.cy + padY, y1 = b.cy + 1 - padY;
        const z0 = b.cz, z1 = b.cz + b.h;

        // Soft ground shadow if lifted
        if (b.cz > 0.04) {
          g.appendChild(svgEl('path', {
            d: roundedPolyPath([iso(x0 + 0.06, y0 + 0.06, 0.01), iso(x1 - 0.06, y0 + 0.06, 0.01), iso(x1 - 0.06, y1 - 0.06, 0.01), iso(x0 + 0.06, y1 - 0.06, 0.01)], 7),
            fill: 'rgba(0,0,0,0.12)'
          }));
        }

        const dashAttr = pal.dashed ? '5 3.5' : 'none';
        const rCorner = 7.5;

        // Top rounded face
        g.appendChild(svgEl('path', {
          d: roundedPolyPath([iso(x0, y0, z1), iso(x1, y0, z1), iso(x1, y1, z1), iso(x0, y1, z1)], rCorner),
          fill: pal.top,
          stroke: pal.stroke,
          'stroke-width': '1.5',
          'stroke-linejoin': 'round',
          'stroke-dasharray': dashAttr
        }));

        // Left-front rounded face
        g.appendChild(svgEl('path', {
          d: roundedPolyPath([iso(x0, y1, z1), iso(x1, y1, z1), iso(x1, y1, z0), iso(x0, y1, z0)], 5.5),
          fill: pal.left,
          stroke: pal.stroke,
          'stroke-width': '1.5',
          'stroke-linejoin': 'round',
          'stroke-dasharray': dashAttr
        }));

        // Right-front rounded face
        g.appendChild(svgEl('path', {
          d: roundedPolyPath([iso(x1, y0, z1), iso(x1, y1, z1), iso(x1, y1, z0), iso(x1, y0, z0)], 5.5),
          fill: pal.right,
          stroke: pal.stroke,
          'stroke-width': '1.5',
          'stroke-linejoin': 'round',
          'stroke-dasharray': dashAttr
        }));

        // Optional dual-cell divider dot for Linked List nodes
        if (b.dualNext) {
          const midDot = iso(x1 - 0.14, (y0 + y1) / 2, z1);
          g.appendChild(svgEl('circle', {
            cx: midDot.x, cy: midDot.y, r: '3.6',
            fill: pal.stroke
          }));
        }

        // Value text centered on top face
        const topC = iso(b.cx + 0.5, b.cy + 0.5, z1);
        const valStr = String(b.val);
        const fontSize = valStr.length > 6 ? '11.5' : (valStr.length > 3 ? '13.5' : '15.5');
        const txt = svgEl('text', {
          x: topC.x,
          y: topC.y + 5,
          fill: pal.text,
          'font-family': 'var(--font-code)',
          'font-size': fontSize,
          'font-weight': '700',
          'text-anchor': 'middle'
        });
        txt.textContent = valStr;
        g.appendChild(txt);

        // Optional sub-label (e.g. variable name on front-left face)
        if (b.sub) {
          const subC = iso(b.cx + 0.5, y1, (z0 + z1) / 2);
          const st = svgEl('text', {
            x: subC.x,
            y: subC.y + 4,
            fill: pal.text,
            'font-family': 'var(--font-code)',
            'font-size': '10.5',
            'font-weight': '700',
            'text-anchor': 'middle',
            opacity: '0.88'
          });
          st.textContent = b.sub;
          g.appendChild(st);
        }

        layerBlocks.appendChild(g);
      }

      // 6. Floating Soft Pill Annotations & Pointers
      const pills = currentSpec.pills || [];
      for (const pl of pills) {
        const anchor = iso(pl.x, pl.y || 0.5, pl.z || 0.7);
        const px = anchor.x + (pl.dx || 0);
        const py = anchor.y - (pl.dy || 48);
        const g = svgEl('g', { filter: 'url(#aiSoftShadow)' });

        let bg = '#111111', fg = '#E6FF00', lineCol = '#111111';
        if (pl.tone === 'primary') { bg = '#E6FF00'; fg = '#111111'; lineCol = '#111111'; }
        else if (pl.tone === 'mint') { bg = '#047857'; fg = '#FFFFFF'; lineCol = '#047857'; }
        else if (pl.tone === 'cyan') { bg = '#027A94'; fg = '#FFFFFF'; lineCol = '#027A94'; }
        else if (pl.tone === 'err') { bg = '#DC2626'; fg = '#FFFFFF'; lineCol = '#DC2626'; }

        g.appendChild(svgEl('line', {
          x1: anchor.x, y1: anchor.y, x2: px, y2: py + 13,
          stroke: lineCol, 'stroke-width': '1.8', 'stroke-linecap': 'round',
          'stroke-dasharray': pl.dashed ? '4 3' : 'none'
        }));
        g.appendChild(svgEl('circle', { cx: anchor.x, cy: anchor.y, r: '3.5', fill: lineCol }));

        const textLen = [...pl.text].reduce((acc, ch) => acc + (ch.charCodeAt(0) > 255 ? 12.5 : 7.8), 0);
        const w = Math.max(76, textLen + 24);
        g.appendChild(svgEl('rect', {
          x: px - w / 2, y: py - 14, width: w, height: 28, rx: 14,
          fill: bg, stroke: bg === '#E6FF00' ? '#111111' : 'none', 'stroke-width': bg === '#E6FF00' ? '1.3' : '0'
        }));

        const t = svgEl('text', {
          x: px, y: py + 4.5, fill: fg,
          'font-family': 'var(--font-code), var(--font-ui)',
          'font-size': '11.5', 'font-weight': '700', 'text-anchor': 'middle'
        });
        t.textContent = pl.text;
        g.appendChild(t);
        layerOverlay.appendChild(g);
      }
    }

    function startAnimationLoop() {
      stopRaf();
      const hasActiveLink = currentSpec && (currentSpec.links || []).some((l) => l.active);
      const tick = () => {
        let moving = false;
        const ease = 0.17;
        for (const b of liveBlocks) {
          const dx = b.tx - b.cx, dy = b.ty - b.cy, dz = b.tz - b.cz, dop = b.tOp - b.op;
          if (Math.abs(dx) > 0.004 || Math.abs(dy) > 0.004 || Math.abs(dz) > 0.004 || Math.abs(dop) > 0.006) {
            b.cx += dx * ease;
            b.cy += dy * ease;
            b.cz += dz * ease;
            b.op += dop * ease;
            moving = true;
          } else {
            b.cx = b.tx; b.cy = b.ty; b.cz = b.tz; b.op = b.tOp;
          }
        }
        if (hasActiveLink) {
          pulsePhase = (pulsePhase + 0.015) % 1;
        }
        renderScene();
        if ((moving || hasActiveLink) && !isCollapsed) {
          rafId = requestAnimationFrame(tick);
        } else {
          rafId = null;
        }
      };
      rafId = requestAnimationFrame(tick);
    }

    function goToStep(idx) {
      if (!currentLesson) return;
      const steps = currentLesson.steps;
      currentStepIdx = Math.max(0, Math.min(idx, steps.length - 1));
      const s = steps[currentStepIdx];

      mountEl.querySelector('[data-ai-stage-pill]').textContent = s.stagePill || `STEP ${currentStepIdx + 1} / ${steps.length}`;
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
      if (currentStepIdx < steps.length - 1) {
        nextBtn.textContent = `下一步：${steps[currentStepIdx + 1].short} →`;
      } else {
        nextBtn.textContent = '重看第 1 步 ↺';
      }

      // Timeline
      mountEl.querySelector('[data-ai-timeline]').innerHTML = steps.map((st, i) => `
        <button type="button" class="algo-intro-step-node ${i === currentStepIdx ? 'is-active' : ''} ${i < currentStepIdx ? 'is-visited' : ''}" data-step-idx="${i}">
          <span class="algo-intro-step-circle">${i + 1}</span>
          <span class="algo-intro-step-label">${escapeHtml(st.short)}</span>
        </button>
      `).join('');

      // Synced Code Block
      const hl = new Set(s.lines || []);
      mountEl.querySelector('[data-ai-code]').innerHTML = (currentLesson.code || []).map((line, i) => {
        const ln = i + 1;
        return `<div class="algo-intro-code-line ${hl.has(ln) ? 'is-active' : ''}"><span class="algo-intro-code-ln">${ln}</span><span>${highlightPython(line)}</span></div>`;
      }).join('');

      // Dynamic Context Card
      const ctx = s.ctx || { title: '狀態追蹤', pill: '', rows: [], note: '' };
      mountEl.querySelector('[data-ai-ctx-title]').textContent = ctx.title;
      mountEl.querySelector('[data-ai-ctx-pill]').textContent = ctx.pill || '';
      mountEl.querySelector('[data-ai-ctx-list]').innerHTML = (ctx.rows || []).map((r) => `
        <div class="algo-intro-ctx-row ${r.active ? 'is-active' : ''}">
          <span class="algo-intro-ctx-key">${escapeHtml(r.k)}</span>
          <span class="algo-intro-ctx-val">${escapeHtml(r.v)}</span>
        </div>
      `).join('');
      mountEl.querySelector('[data-ai-ctx-note]').textContent = ctx.note || '';

      applyStepBlocks(s, false);
    }

    function mountForChapter(ch) {
      mountEl = document.getElementById('algoIntroContainer');
      if (!mountEl) return;
      const key = String(ch);
      const lessons = getLessonsMap();
      const lesson = lessons[key];
      if (!lesson) {
        hide();
        return;
      }

      mountEl.classList.remove('hidden');

      if (!mountEl.querySelector('#algoIntroWrap')) {
        buildShell();
      }

      if (currentChapter !== key) {
        stopAutoPlay();
        currentChapter = key;
        currentLesson = lesson;
        liveBlocks = [];
        mountEl.querySelector('[data-ai-title]').textContent = lesson.title;
        mountEl.querySelector('[data-ai-subtitle]').textContent = lesson.subtitle || '';

        // Auto-expand when entering a new chapter for the first time
        if (!visitedChapters.has(key)) {
          visitedChapters.add(key);
          setCollapsed(false);
        }
        goToStep(0);
      }
    }

    function hide() {
      stopAutoPlay();
      stopRaf();
      mountEl = document.getElementById('algoIntroContainer');
      if (mountEl) mountEl.classList.add('hidden');
    }

    // Re-render SVG colors immediately when user toggles Dark / Light mode
    const themeObs = new MutationObserver(() => {
      if (currentLesson && !isCollapsed) renderScene();
    });
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    // Safe keyboard navigation (ignored when typing in editor/inputs)
    window.addEventListener('keydown', (e) => {
      if (!currentLesson || isCollapsed || !mountEl || mountEl.classList.contains('hidden')) return;
      const tag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || (document.activeElement && document.activeElement.isContentEditable)) return;
      if (e.key === 'ArrowRight' && currentStepIdx < currentLesson.steps.length - 1) {
        stopAutoPlay();
        goToStep(currentStepIdx + 1);
      } else if (e.key === 'ArrowLeft' && currentStepIdx > 0) {
        stopAutoPlay();
        goToStep(currentStepIdx - 1);
      }
    });

    return { mountForChapter, hide };
  }

  window.AlgoIntroEngine = createEngine();
})();
