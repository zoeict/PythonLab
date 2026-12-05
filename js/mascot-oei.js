// =========================================================================
// PYTHON LAB v9.17 — 吉祥物 oei 互動引擎
// - 13 個 GIF 反應（每個情境唔重複）＋ 9 個靜態姿勢（首頁點擊互動）
// - v9.17：自動避開狀態提示框、輸出區、提交按鈕、彈出視窗（唔再遮擋內容）
// - v9.17：彈出／收起動畫、地面影子、逐字顯示對白、滑鼠靠近可點擊元件時自動變透明
// - v9.17：閒置提示減少打擾（40 秒探頭、90 秒瞓覺、每 3 分鐘最多一次）
// - 支援「減少動態效果」系統設定
// =========================================================================
(function () {
  'use strict';

  const STORAGE_KEY = 'pl_v7_oei_enabled';
  const QUIET_KEY = 'pl_' + ((typeof APP_TERM !== 'undefined' && APP_TERM === 't2') ? 't2' : 't1') + '_oei_quiet';
  // 少講嘢模式下仍然會出現嘅反應
  const QUIET_ALLOWED = { pass: 1, cool: 1, lesson_clear: 1, wrong: 1, ast_warn: 1, paste_block: 1, alert: 1 };
  const GIF_BASE_URL = './assets/img/oei';
  const IDLE_PEEK_MS = 40000;      // 40 秒閒置：探頭提示
  const IDLE_SLEEP_MS = 90000;     // 90 秒閒置：瞓覺
  const IDLE_COOLDOWN_MS = 180000; // 閒置提示最少相隔 3 分鐘
  const EDGE_GAP = 18;
  const SAFE_PAD = 10;

  const OEI_GIFS = {
    welcome: `${GIF_BASE_URL}/welcome.gif`,
    eureka: `${GIF_BASE_URL}/eureka.gif`,
    cool: `${GIF_BASE_URL}/cool.gif`,
    love: `${GIF_BASE_URL}/love.gif`,
    thumbsUp: `${GIF_BASE_URL}/thumbs_up.gif`,
    run: `${GIF_BASE_URL}/run.gif`,
    research: `${GIF_BASE_URL}/research.gif`,
    peek: `${GIF_BASE_URL}/peek.gif`,
    sleep: `${GIF_BASE_URL}/sleep.gif`,
    cheer: `${GIF_BASE_URL}/cheer.gif`,
    dizzy: `${GIF_BASE_URL}/dizzy.gif`,
    angry: `${GIF_BASE_URL}/angry.gif`,
    alert: `${GIF_BASE_URL}/alert.gif`
  };

  // 首頁吉祥物點擊時輪流使用的 9 個靜態姿勢
  const OEI_POSES = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => `${GIF_BASE_URL}/oei-${i}.webp`);

  const OEI_REACTIONS = {
    welcome: {
      gif: OEI_GIFS.welcome, alt: 'oei 揮手歡迎', anim: 'oei-anim-bob', tone: 'lemon', duration: 4200,
      lines: [
        '我係 oei，今日一齊寫 Python！',
        '歡迎返嚟！準備好挑戰新題目未？',
        '卡關記得用「提示」或者「空運行」睇下！'
      ]
    },
    pass: {
      gif: OEI_GIFS.eureka, alt: 'oei 靈光一閃答對過關', anim: 'oei-anim-jump', tone: 'mint', sparkles: true, duration: 4200,
      lines: [
        '過關！邏輯好清晰，做得好！',
        '勁呀！你完全掌握呢個概念，已同步雲端進度！',
        '完全正確！你越寫越熟手啦！',
        '好犀利！呢題難唔到你！'
      ]
    },
    cool: {
      gif: OEI_GIFS.cool, alt: 'oei 戴起太陽眼鏡慶祝連勝', anim: 'oei-anim-jump', tone: 'lemon', sparkles: true, duration: 4400,
      lines: [
        '連續過關！戴返副黑超先，你真係超型！',
        '連勝達成！呢啲題目對你嚟講小菜一碟！',
        '手感火熱！繼續保持連勝紀錄！'
      ]
    },
    lesson_clear: {
      gif: OEI_GIFS.love, alt: 'oei 心心眼慶祝全課通關', anim: 'oei-anim-jump', tone: 'lemon', sparkles: true, duration: 5000,
      lines: [
        '全課清晒！心心眼模式啟動，正式解鎖新課題！',
        '完美通關！oei 超級佩服你！'
      ]
    },
    run_ok: {
      gif: OEI_GIFS.thumbsUp, alt: 'oei 豎起大拇指讚好', anim: 'oei-anim-bob', tone: 'mint', duration: 3400,
      lines: [
        '程式跑得通！睇下輸出啱唔啱，準備好就提交批改！',
        '順利執行！再核對一下格式就可以交卷啦！',
        '冇語法錯誤，好開始！'
      ]
    },
    run: {
      gif: OEI_GIFS.run, alt: 'oei 全速衝刺批改中', anim: 'oei-anim-bob', tone: 'cyan', duration: 10000,
      lines: [
        '全速衝刺緊去跑測試同雲端批改，請稍候...',
        'oei 奔跑傳送答案中，好快有結果！'
      ]
    },
    research: {
      gif: OEI_GIFS.research, alt: 'oei 翻書研究題目與追蹤變量', anim: 'oei-anim-bob', tone: 'cyan', duration: 4400,
      lines: [
        '一齊用 空運行 逐行追蹤變量變化！',
        '慢慢拆解題目條件，睇清楚每一步點行！'
      ]
    },
    hint: {
      gif: OEI_GIFS.peek, alt: 'oei 探頭提供小提示', anim: 'oei-anim-bob', tone: 'cyan', duration: 4400,
      lines: [
        '偷偷畀個提示你，睇完好快就諗通！',
        '卡關了嗎？睇下提示同輸入輸出例子！',
        '善用提示同 空運行，寫程式事半功倍！'
      ]
    },
    sleep: {
      gif: OEI_GIFS.sleep, alt: 'oei 抱住枕頭打瞌睡', anim: 'oei-anim-breathe', tone: 'lemon', duration: 5400,
      lines: [
        'Zzz... 我等到快瞓著啦，返嚟寫多兩行程式啦！',
        '呼呼大睡中... 郁下鍵盤叫醒我繼續挑戰！'
      ]
    },
    wrong: {
      gif: OEI_GIFS.cheer, alt: 'oei 握拳加油打氣', anim: 'oei-anim-bob', tone: 'amber', duration: 4000,
      lines: [
        '差少少！試下用 空運行 逐行睇下變量變化，加油！',
        '唔緊要，檢查下縮排、大小寫同空格再試一次！',
        '未完全符合預期，細心對照一下題目要求，你可以嘅！',
        '再試多次，你一定搵到錯處喺邊！'
      ]
    },
    ast_warn: {
      gif: OEI_GIFS.dizzy, alt: 'oei 暈頭轉向提醒語法', anim: 'oei-anim-shake', tone: 'err', duration: 4400,
      lines: [
        '睇到頭都暈！記得用標準寫法，例如 x = x + 1，唔好用 +=！',
        '語法有啲亂呀！檢查下係咪漏咗冒號 : 或者括號未配對？',
        '每行寫一句，唔好用簡寫運算符！'
      ]
    },
    paste_block: {
      gif: OEI_GIFS.angry, alt: 'oei 叉腰攔截貼上', anim: 'oei-anim-shake', tone: 'err', duration: 4400,
      lines: [
        '捉到你！呢度唔准複製貼上，親手打先學到嘢！',
        '已攔截貼上，自己逐隻字打先係真功夫！'
      ]
    },
    alert: {
      gif: OEI_GIFS.alert, alt: 'oei 提醒執行或連線錯誤', anim: 'oei-anim-shake', tone: 'err', duration: 4200,
      lines: [
        '執行或者連線出咗少少問題，睇下錯誤訊息再試多次！',
        '留意錯誤訊息提示嘅行數，好快就修正到！'
      ]
    }
  };

  const ALIASES = {
    eureka: 'pass', streak: 'cool', love: 'lesson_clear', thumbs_up: 'run_ok', grading: 'run',
    dry_run: 'research', peek: 'hint', cheer: 'wrong', dizzy: 'ast_warn', angry: 'paste_block'
  };

  // 每個分頁第一次進入時（每次開網頁只講一次）嘅小提示
  const TAB_TIPS = {
    graded: { key: 'hint', text: '計分練習可以複製貼上；程度三、四可以揀 ★ 或者 ★★ 難度！' },
    textbook: { key: 'research', text: '課本例題要親手輸入，唔可以複製貼上，一齊逐行打！' },
    extra: { key: 'research', text: '額外操練唔可以複製貼上，慢慢諗清楚先答！' },
    sandbox: { key: 'hint', text: '自由編程唔計分，但都要親手打，唔可以複製貼上！' }
  };

  // 唔可以被吉祥物遮住嘅元件（狀態提示、輸出、提交按鈕、彈出視窗等）
  const PROTECTED_SELECTORS = [
    '#toastBox.is-visible',
    '#runStatusBadge', '#stdoutOutput', '#diffWrap',
    '#sandboxStatusBadge', '#sandboxOutput', '#sandboxRunBtn',
    '#submitCodeBtn', '#dqSubmitBtn', '#drSubmitBtn',
    '[onclick="runCode(false)"]', '[onclick="submitExtraAnswer()"]',
    '#tierDiffBar', '#codeHintBox',
    'textarea', '.editor-shell', '.mcq-opt',
    // v9.17：一般內容卡片都唔遮（過大嘅外框會喺 getProtectedRects 略過）
    '.surface-card', '.surface-well', '.surface-glass', '.hero-mod-row',
    '.algo-intro-card', '.algo-intro-canvas-box', '.algo-intro-code-box',
    '.drawer-panel.is-open',
    '#loginModal:not(.hidden) > *', '#sessionWarnModal:not(.hidden) > *',
    '[aria-live]:not(#oeiMascotStage):not(#oeiLiveText):not(.home-oei-bubble)',
    '[role="status"]:not(#oeiMascotStage)'
  ].join(',');

  const reduceMotion = (() => {
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
  })();

  let enabled = (() => { try { return localStorage.getItem(STORAGE_KEY) !== '0'; } catch (e) { return true; } })();
  let hideTimer = null;
  let leaveTimer = null;
  let typeTimer = null;
  let peekTimer = null;
  let sleepTimer = null;
  let lastIdleShownAt = 0;
  let passStreak = 0;
  let quiet = (() => { try { return localStorage.getItem(QUIET_KEY) === '1'; } catch (e) { return false; } })();
  let placeRaf = 0;
  const lastLineIdx = {};
  const tabTipShown = {};

  function $(id) { return document.getElementById(id); }

  function preloadSprites() {
    Object.values(OEI_GIFS).forEach((url) => { const g = new Image(); g.src = url; });
  }

  function isModalGifVisible() {
    const cb = $('crystalBadgeOverlay');
    return Boolean(cb && !cb.classList.contains('hidden'));
  }

  function pickLine(key, lines) {
    if (!Array.isArray(lines) || !lines.length) return '';
    if (lines.length === 1) return lines[0];
    let idx = Math.floor(Math.random() * lines.length);
    if (idx === lastLineIdx[key]) idx = (idx + 1) % lines.length;
    lastLineIdx[key] = idx;
    return lines[idx];
  }

  function timeGreeting() {
    const h = new Date().getHours();
    if (h < 12) return '早晨';
    if (h < 18) return '午安';
    return '晚上好';
  }

  // ---------- 位置計算：避開重要元件 ----------
  function rectsOverlap(a, b, pad) {
    return !(a.right + pad <= b.left || a.left - pad >= b.right || a.bottom + pad <= b.top || a.top - pad >= b.bottom);
  }

  function visibleRect(el) {
    if (!el || !el.getClientRects || !el.getClientRects().length) return null;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return null;
    if (r.bottom < 0 || r.top > window.innerHeight || r.right < 0 || r.left > window.innerWidth) return null;
    const cs = window.getComputedStyle(el);
    if (cs.visibility === 'hidden' || Number(cs.opacity) === 0) return null;
    return r;
  }

  function getProtectedRects() {
    const out = [];
    let nodes = [];
    try { nodes = document.querySelectorAll(PROTECTED_SELECTORS); } catch (e) { nodes = []; }
    const vpArea = window.innerWidth * window.innerHeight;
    nodes.forEach((el) => {
      if (el.closest && el.closest('#oeiMascotStage')) return;
      const r = visibleRect(el);
      if (!r) return;
      // 包住成頁嘅大外框唔計，只保護入面嘅內容卡片
      if (!el.matches('textarea, .editor-shell') && (r.width * r.height) > vpArea * 0.45) return;
      out.push(r);
    });
    const ae = document.activeElement;
    if (ae && (ae.tagName === 'TEXTAREA' || ae.tagName === 'INPUT')) {
      const r = visibleRect(ae);
      if (r) out.push(r);
    }
    return out;
  }

  function bottomInset() {
    const nav = document.querySelector('nav[aria-label="手機導覽"]');
    const r = nav ? visibleRect(nav) : null;
    return r ? Math.max(EDGE_GAP, window.innerHeight - r.top + 10) : EDGE_GAP;
  }

  function topInset() {
    const hd = document.querySelector('header');
    const r = hd ? hd.getBoundingClientRect() : null;
    return r && r.bottom > 0 ? r.bottom + 12 : EDGE_GAP;
  }

  // v9.17：喺候選位置抽樣檢查，下面有任何內容（文字、卡片、圖表）就當有阻擋
  function areaHasContent(c) {
    const stage = $('oeiMascotStage');
    const vpArea = window.innerWidth * window.innerHeight;
    const cols = 5;
    const rows = 4;
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        const x = c.left + ((i + 0.5) * (c.right - c.left)) / cols;
        const y = c.top + ((j + 0.5) * (c.bottom - c.top)) / rows;
        if (x < 0 || y < 0 || x >= window.innerWidth || y >= window.innerHeight) continue;
        let list = [];
        try { list = document.elementsFromPoint(x, y) || []; } catch (e) { list = []; }
        const top = list.find((n) => !(stage && (stage === n || stage.contains(n))));
        if (!top || top === document.body || top === document.documentElement) continue;
        const r = top.getBoundingClientRect();
        if (r.width * r.height > vpArea * 0.6) continue; // 成頁嘅外框／背景
        return true;
      }
    }
    return false;
  }

  function candidateRect(pos, w, h) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const b = bottomInset();
    if (pos === 'br') return { left: vw - EDGE_GAP - w, right: vw - EDGE_GAP, top: vh - b - h, bottom: vh - b };
    if (pos === 'mr') { const t = Math.round(vh * 0.42); return { left: vw - EDGE_GAP - w, right: vw - EDGE_GAP, top: t, bottom: t + h }; }
    if (pos === 'tr') { const t = topInset(); return { left: vw - EDGE_GAP - w, right: vw - EDGE_GAP, top: t, bottom: t + h }; }
    if (pos === 'bl') return { left: EDGE_GAP, right: EDGE_GAP + w, top: vh - b - h, bottom: vh - b };
    return null;
  }

  function applyPlacement() {
    placeRaf = 0;
    const stage = $('oeiMascotStage');
    if (!stage || !stage.classList.contains('is-visible')) return;
    stage.style.setProperty('--oei-bottom', `${bottomInset()}px`);
    stage.style.setProperty('--oei-top', `${topInset()}px`);
    stage.classList.remove('is-peek');
    const prot = getProtectedRects();
    const w = stage.offsetWidth;
    const h = stage.offsetHeight;
    const order = ['br', 'mr', 'tr', 'bl'];
    let chosen = '';
    for (let i = 0; i < order.length; i++) {
      const c = candidateRect(order[i], w, h);
      if (c && !prot.some((p) => rectsOverlap(c, p, SAFE_PAD)) && !areaHasContent(c)) { chosen = order[i]; break; }
    }
    if (!chosen) {
      // 所有位置都會遮到嘢：縮埋喺右邊邊緣，只露出半個身，對白只供螢幕閱讀器讀出
      chosen = 'mr';
      stage.classList.add('is-peek');
    }
    if (stage.dataset.pos !== chosen) stage.dataset.pos = chosen;
  }

  function schedulePlacement() {
    if (placeRaf) return;
    placeRaf = window.requestAnimationFrame(applyPlacement);
  }

  // ---------- 顯示／收起 ----------
  function finishHide() {
    const stage = $('oeiMascotStage');
    if (!stage) return;
    stage.classList.remove('is-visible', 'is-leaving', 'is-ghost', 'is-peek', 'is-entering');
  }

  function hide(immediate) {
    clearTimeout(hideTimer);
    clearTimeout(typeTimer);
    clearTimeout(leaveTimer);
    const stage = $('oeiMascotStage');
    if (!stage || !stage.classList.contains('is-visible')) return;
    if (immediate === true || reduceMotion) { finishHide(); return; }
    stage.classList.add('is-leaving');
    leaveTimer = setTimeout(finishHide, 260);
  }

  function spawnSparkles(container) {
    if (!container) return;
    container.innerHTML = '';
    if (reduceMotion) return;
    const colors = ['#E4FA28', '#2CD889', '#00C2E0', '#FFFFFF'];
    for (let i = 0; i < 10; i++) {
      const sp = document.createElement('span');
      sp.className = 'oei-sparkle';
      const angle = (Math.PI * 2 * i) / 10 + (Math.random() * 0.4 - 0.2);
      const dist = 44 + Math.random() * 30;
      sp.style.setProperty('--tx', `${Math.round(Math.cos(angle) * dist)}px`);
      sp.style.setProperty('--ty', `${Math.round(Math.sin(angle) * dist - 16)}px`);
      sp.style.background = colors[i % colors.length];
      sp.style.animationDelay = `${Math.round(Math.random() * 120)}ms`;
      container.appendChild(sp);
    }
  }

  function typeText(el, text) {
    clearTimeout(typeTimer);
    const chars = Array.from(String(text || ''));
    if (reduceMotion || chars.length === 0) { el.textContent = text || ''; return; }
    let i = 0;
    el.textContent = '';
    const step = () => {
      i = Math.min(chars.length, i + 2);
      el.textContent = chars.slice(0, i).join('');
      if (i < chars.length) typeTimer = setTimeout(step, 22);
    };
    step();
  }

  function show(cfg, customText, overrideDuration) {
    if (isModalGifVisible()) return;
    const stage = $('oeiMascotStage');
    const imgEl = $('oeiMascotImg');
    const bubbleEl = $('oeiSpeechBubble');
    const textEl = $('oeiSpeechText');
    const liveEl = $('oeiLiveText');
    const sparkEl = $('oeiSparkles');
    if (!stage || !imgEl || !bubbleEl || !textEl) return;

    clearTimeout(hideTimer);
    clearTimeout(leaveTimer);
    stage.classList.remove('is-leaving', 'is-ghost');

    const wasVisible = stage.classList.contains('is-visible');
    imgEl.className = 'oei-sprite';
    void imgEl.offsetWidth;
    if (cfg.anim && !reduceMotion) imgEl.classList.add(cfg.anim);
    stage.dataset.anim = cfg.anim || '';

    if (imgEl.getAttribute('src') !== cfg.gif) imgEl.src = cfg.gif || OEI_GIFS.peek;
    imgEl.alt = cfg.alt || 'oei 學習夥伴';

    bubbleEl.dataset.tone = cfg.tone || 'lemon';
    const msg = customText || '';
    if (liveEl) liveEl.textContent = msg;
    typeText(textEl, msg);

    if (sparkEl) {
      if (cfg.sparkles) spawnSparkles(sparkEl);
      else sparkEl.innerHTML = '';
    }

    stage.classList.add('is-visible');
    applyPlacement();
    if (!wasVisible && !reduceMotion) {
      stage.classList.remove('is-entering');
      void stage.offsetWidth;
      stage.classList.add('is-entering');
      setTimeout(() => stage.classList.remove('is-entering'), 620);
    }

    // v9.18：停留時間按字數計（每字約 0.12 秒，2.6 至 6 秒）
    const autoDur = Math.max(2600, Math.min(6000, 1400 + msg.length * 120));
    let dur = (typeof overrideDuration === 'number' && overrideDuration >= 0) ? overrideDuration : autoDur;
    if (window.innerWidth < 768 && (dur === 0 || dur > 3000)) dur = 3000; // 手機上較快收起
    if (dur > 0) hideTimer = setTimeout(() => hide(false), dur);
  }

  function react(type, customText, overrideDuration) {
    if (!enabled) return;
    const rawKey = String(type || 'welcome');
    let key = ALIASES[rawKey] || rawKey;
    if (quiet && !QUIET_ALLOWED[key]) return;
    if (!customText && (key === 'wrong' || key === 'alert') && typeof window.getOeiErrorHint === 'function') {
      try { const h = window.getOeiErrorHint(); if (h) { customText = h; key = 'alert'; } } catch (e) {}
    }

    if (key === 'pass') {
      passStreak += 1;
      if (passStreak >= 2 && !customText) {
        key = 'cool';
        customText = `連勝 ${passStreak} 題！戴返副黑超先，勢不可擋！`;
      }
    } else if (key === 'wrong' || key === 'ast_warn' || key === 'alert') {
      passStreak = 0;
    }

    const cfg = OEI_REACTIONS[key] || OEI_REACTIONS.welcome;
    let msg = customText || pickLine(key, cfg.lines);
    if (key === 'welcome' && !customText) msg = `${timeGreeting()}！${msg}`;
    show(cfg, msg, overrideDuration);
  }

  function setState(stateKey, message = '', autoHideMs) {
    react(stateKey, message, autoHideMs);
  }

  // ---------- 滑鼠靠近可點擊元件時變透明，唔阻住操作 ----------
  function isInteractive(el) {
    if (!el || !el.closest) return false;
    return Boolean(el.closest('button, a, input, textarea, select, label, [onclick], [role="button"], .key-chip, .nav-tab'));
  }

  function onPointerMove(e) {
    const stage = $('oeiMascotStage');
    if (!stage || !stage.classList.contains('is-visible')) return;
    const r = stage.getBoundingClientRect();
    const near = e.clientX > r.left - 24 && e.clientX < r.right + 24 && e.clientY > r.top - 24 && e.clientY < r.bottom + 24;
    if (!near) { stage.classList.remove('is-ghost'); return; }
    let under = null;
    try {
      const list = document.elementsFromPoint(e.clientX, e.clientY) || [];
      under = list.find((n) => !stage.contains(n) && n !== stage) || null;
    } catch (err) { under = null; }
    stage.classList.toggle('is-ghost', isInteractive(under));
  }

  // ---------- 閒置提示 ----------
  function currentTab() {
    return (document.body && document.body.dataset.tab) || '';
  }

  function canShowIdleMascot() {
    if (!enabled || isModalGifVisible() || document.hidden) return false;
    const tab = currentTab();
    const onPracticeTab = Boolean(tab && tab !== 'home');
    const lm = $('loginModal');
    const loginOpen = Boolean(lm && !lm.classList.contains('hidden'));
    const ae = document.activeElement;
    const typingOnPhone = window.innerWidth < 768 && ae && (ae.tagName === 'TEXTAREA' || ae.tagName === 'INPUT');
    return onPracticeTab && !loginOpen && !typingOnPhone && (Date.now() - lastIdleShownAt > IDLE_COOLDOWN_MS);
  }

  function startIdleWatch() {
    const resetTimers = () => {
      clearTimeout(peekTimer);
      clearTimeout(sleepTimer);
      peekTimer = setTimeout(() => {
        if (!canShowIdleMascot()) return;
        const stage = $('oeiMascotStage');
        if (stage && stage.classList.contains('is-visible')) return;
        lastIdleShownAt = Date.now();
        react('hint', '卡關了嗎？試下開「提示」或者「空運行」睇下線索！', 5000);
      }, IDLE_PEEK_MS);
      sleepTimer = setTimeout(() => {
        if (!enabled || isModalGifVisible() || document.hidden) return;
        const tab = currentTab();
        if (!tab || tab === 'home') return;
        lastIdleShownAt = Date.now();
        react('sleep');
      }, IDLE_SLEEP_MS);
    };
    ['mousemove', 'keydown', 'click', 'touchstart', 'input', 'scroll'].forEach((evt) => {
      document.addEventListener(evt, resetTimers, { passive: true });
    });
    resetTimers();
  }

  // ---------- 分頁小提示（每次開網頁每個分頁講一次） ----------
  function watchTabChanges() {
    if (!document.body || typeof MutationObserver === 'undefined') return;
    let lastTab = currentTab();
    const mo = new MutationObserver(() => {
      const tab = currentTab();
      if (tab === lastTab) return;
      lastTab = tab;
      const stage = $('oeiMascotStage');
      if (stage && stage.classList.contains('is-visible')) hide(true);
      const tip = TAB_TIPS[tab];
      if (!tip || tabTipShown[tab]) return;
      const loggedIn = (typeof state !== 'undefined' && state && state.student);
      if (!loggedIn) return;
      tabTipShown[tab] = true;
      setTimeout(() => {
        if (currentTab() !== tab) return;
        react(tip.key, tip.text, 4200);
      }, 900);
    });
    mo.observe(document.body, { attributes: true, attributeFilter: ['data-tab'] });
  }

  // ---------- 首頁吉祥物：點擊互動 ----------
  const HOME_LINES = [
    '你好呀！我係 oei！', '今日都要加油寫程式！', '撳「開始學習」一齊出發！',
    '記得用 空運行 逐行追蹤！', '錯咗唔緊要，再試一次就得！', '你今日做咗幾多題呀？'
  ];
  let homePoseIdx = -1;
  let homeRevertTimer = null;

  function bindHomeMascot() {
    const img = document.querySelector('.home-welcome-mascot');
    if (!img || img.dataset.oeiBound) return;
    img.dataset.oeiBound = '1';
    const origSrc = img.getAttribute('src');
    img.setAttribute('role', 'button');
    img.setAttribute('tabindex', '0');
    img.setAttribute('title', '點擊同 oei 打招呼');
    const bubble = document.createElement('span');
    bubble.className = 'home-oei-bubble';
    bubble.setAttribute('aria-live', 'polite');
    if (img.parentNode) {
      const wrap = document.createElement('span');
      wrap.className = 'home-oei-wrap';
      img.parentNode.insertBefore(wrap, img);
      wrap.appendChild(img);
      wrap.appendChild(bubble);
    }
    const poke = () => {
      homePoseIdx = (homePoseIdx + 1) % OEI_POSES.length;
      img.src = OEI_POSES[homePoseIdx];
      img.classList.remove('is-poked');
      void img.offsetWidth;
      if (!reduceMotion) img.classList.add('is-poked');
      bubble.textContent = HOME_LINES[homePoseIdx % HOME_LINES.length];
      bubble.classList.add('is-on');
      clearTimeout(homeRevertTimer);
      homeRevertTimer = setTimeout(() => {
        img.src = origSrc;
        bubble.classList.remove('is-on');
      }, 2600);
    };
    img.addEventListener('click', poke);
    img.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); poke(); }
    });
    setTimeout(() => OEI_POSES.forEach((u) => { const g = new Image(); g.src = u; }), 2500);
  }

  function setQuiet(val) {
    quiet = Boolean(val);
    try { localStorage.setItem(QUIET_KEY, quiet ? '1' : '0'); } catch (e) {}
    if (quiet) hide(true);
  }

  function setEnabled(val) {
    enabled = Boolean(val);
    try { localStorage.setItem(STORAGE_KEY, enabled ? '1' : '0'); } catch (e) {}
    if (!enabled) hide(true);
  }

  function toggleEnabled() {
    setEnabled(!enabled);
    if (enabled) react('welcome', 'oei 吉祥物反應已開啟！');
  }

  window.addEventListener('DOMContentLoaded', () => {
    preloadSprites();
    startIdleWatch();
    watchTabChanges();
    bindHomeMascot();
    const stage = $('oeiMascotStage');
    if (stage) stage.addEventListener('click', () => hide(false));
    window.addEventListener('resize', schedulePlacement, { passive: true });
    window.addEventListener('scroll', schedulePlacement, { passive: true, capture: true });
    document.addEventListener('focusin', schedulePlacement);
    document.addEventListener('pointermove', onPointerMove, { passive: true });
    // 狀態框、輸出區、提示框出現或者改變時重新計位置
    if (typeof MutationObserver !== 'undefined') {
      const mo = new MutationObserver(() => {
        const st = $('oeiMascotStage');
        if (st && st.classList.contains('is-visible')) schedulePlacement();
      });
      ['toastBox', 'runStatusBadge', 'stdoutOutput', 'sandboxStatusBadge', 'sandboxOutput', 'codeHintBox', 'diffWrap', 'loginModal', 'sessionWarnModal']
        .forEach((id) => {
          const el = $(id);
          if (el) mo.observe(el, { attributes: true, attributeFilter: ['class', 'style'], childList: true, characterData: true, subtree: true });
        });
    }
  });

  window.MascotOEI = {
    GIFS: OEI_GIFS,
    react,
    setState,
    hide: () => hide(true),
    setEnabled,
    toggleEnabled,
    isEnabled: () => enabled,
    setQuiet,
    isQuiet: () => quiet,
    reposition: schedulePlacement
  };
})();
