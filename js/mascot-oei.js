// =========================================================================
// PYTHON LAB v8.11 — OEI MASCOT 13-GIF ZERO-DUPLICATE INTERACTION ENGINE
// Every trigger has its own unique transparent GIF + streak & 2-stage idle
// =========================================================================
(function () {
  'use strict';

  const STORAGE_KEY = 'pl_v7_oei_enabled';
  const GIF_BASE_URL = './assets/img/oei';
  const IDLE_PEEK_MS = 15000;   // 15 秒閒置：探頭提示 (peek.gif)
  const IDLE_SLEEP_MS = 35000;  // 35 秒閒置：抱枕頭瞓覺 (sleep.gif)

  // 13 distinct transparent GIFs — zero duplicates across scenarios
  const OEI_GIFS = {
    welcome: `${GIF_BASE_URL}/welcome.gif`,     // 登入歡迎
    eureka: `${GIF_BASE_URL}/eureka.gif`,       // 單題答對、靈光一閃
    cool: `${GIF_BASE_URL}/cool.gif`,           // 連勝 / 一 Take 過黑超
    love: `${GIF_BASE_URL}/love.gif`,           // 全課通關、心心眼大獎賞
    thumbsUp: `${GIF_BASE_URL}/thumbs_up.gif`,  // 程式跑通、讚好
    run: `${GIF_BASE_URL}/run.gif`,             // 執行測試、雲端批改衝刺中
    research: `${GIF_BASE_URL}/research.gif`,   // Dry-Run 逐行追蹤、研究題目
    peek: `${GIF_BASE_URL}/peek.gif`,           // 打開小提示、15 秒閒置探頭
    sleep: `${GIF_BASE_URL}/sleep.gif`,         // 35 秒深度閒置打瞌睡
    cheer: `${GIF_BASE_URL}/cheer.gif`,         // 答錯鼓勵打氣
    dizzy: `${GIF_BASE_URL}/dizzy.gif`,         // AST / 語法違規（頭上龍捲風＋頭暈）
    angry: `${GIF_BASE_URL}/angry.gif`,         // 防貼上攔截（生氣叉腰警告）
    alert: `${GIF_BASE_URL}/alert.gif`          // 執行報錯、系統或連線異常（雙驚嘆號）
  };

  const OEI_REACTIONS = {
    welcome: {
      gif: OEI_GIFS.welcome,
      alt: '吉祥物 OEI：揮手歡迎登入',
      anim: 'oei-anim-bob',
      tone: 'lemon',
      duration: 3800,
      lines: [
        '哈囉！我係 OEI，今日一齊寫 Python！',
        '歡迎返嚟！準備好挑戰新題目未？',
        '加油！卡關記得用「提示」或者「Dry-Run」睇下！'
      ]
    },
    pass: {
      gif: OEI_GIFS.eureka,
      alt: '吉祥物 OEI：靈光一閃答對過關',
      anim: 'oei-anim-jump',
      tone: 'mint',
      sparkles: true,
      duration: 4200,
      lines: [
        '過關！邏輯好清晰，做得好！',
        '勁呀！你完全掌握呢個概念，已同步雲端進度！',
        '完全正確！你越寫越熟手啦！',
        '好犀利！呢題難唔到你！'
      ]
    },
    cool: {
      gif: OEI_GIFS.cool,
      alt: '吉祥物 OEI：戴起太陽眼鏡慶祝連勝',
      anim: 'oei-anim-jump',
      tone: 'lemon',
      sparkles: true,
      duration: 4400,
      lines: [
        '連續過關！戴返副黑超先，你真係超型！',
        '連勝達成！呢啲題目對你嚟講小菜一碟！',
        '手感火熱！繼續保持連勝紀錄！'
      ]
    },
    lesson_clear: {
      gif: OEI_GIFS.love,
      alt: '吉祥物 OEI：心心眼慶祝全課通關',
      anim: 'oei-anim-jump',
      tone: 'lemon',
      sparkles: true,
      duration: 4800,
      lines: [
        '全課清晒！心心眼模式啟動，正式解鎖新課題！',
        '完美通關！OEI 超級佩服你！'
      ]
    },
    run_ok: {
      gif: OEI_GIFS.thumbsUp,
      alt: '吉祥物 OEI：豎起大拇指讚好',
      anim: 'oei-anim-bob',
      tone: 'mint',
      duration: 3400,
      lines: [
        '程式跑得通！睇下輸出啱唔啱，準備好就提交批改！',
        '順利執行！再核對一下格式就可以交卷啦！',
        '冇語法錯誤，好開始！'
      ]
    },
    run: {
      gif: OEI_GIFS.run,
      alt: '吉祥物 OEI：全速衝刺批改中',
      anim: 'oei-anim-bob',
      tone: 'cyan',
      duration: 10000,
      lines: [
        '全速衝刺緊去跑測試同雲端批改，請稍候...',
        'OEI 奔跑傳送答案中，好快有結果！'
      ]
    },
    research: {
      gif: OEI_GIFS.research,
      alt: '吉祥物 OEI：翻書認真研究題目與追蹤變數',
      anim: 'oei-anim-bob',
      tone: 'cyan',
      duration: 4400,
      lines: [
        '一齊用 Dry-Run 逐行追蹤變數變化！',
        '慢慢拆解題目條件，睇清楚每一步點行！'
      ]
    },
    hint: {
      gif: OEI_GIFS.peek,
      alt: '吉祥物 OEI：偷偷探頭提供小提示',
      anim: 'oei-anim-bob',
      tone: 'cyan',
      duration: 4400,
      lines: [
        '偷偷畀個提示你，睇完好快就諗通！',
        '卡關了嗎？睇下提示同輸入輸出例子！',
        '善用提示同 Dry-Run，寫碼事半功倍！'
      ]
    },
    sleep: {
      gif: OEI_GIFS.sleep,
      alt: '吉祥物 OEI：抱住枕頭瞓著打瞌睡',
      anim: 'oei-anim-bob',
      tone: 'lemon',
      duration: 5400,
      lines: [
        'Zzz... 我等到快瞓著啦，快啲返嚟寫多兩行 Code 啦！',
        '呼呼大睡中... 郁下鍵盤叫醒我繼續挑戰！'
      ]
    },
    wrong: {
      gif: OEI_GIFS.cheer,
      alt: '吉祥物 OEI：雙手握拳加油打氣',
      anim: 'oei-anim-bob',
      tone: 'amber',
      duration: 4000,
      lines: [
        '差少少！試下用 Dry-Run 逐行睇下變數變化，加油！',
        '唔緊要，檢查下縮排、大小寫同空格再試一次！',
        '未完全符合預期，細心對照一下題目要求，你可以嘅！',
        '再試多次，你一定搵到個 Bug 喺邊！'
      ]
    },
    ast_warn: {
      gif: OEI_GIFS.dizzy,
      alt: '吉祥物 OEI：頭上冒龍捲風暈頭轉向提醒語法',
      anim: 'oei-anim-shake',
      tone: 'err',
      duration: 4400,
      lines: [
        '睇到頭都暈！記得用標準 Python 寫法（例如 x = x + 1，唔好用 +=）！',
        '語法有啲亂呀！檢查下係咪漏咗冒號 : 或者括號未配對？',
        'AST 檢查提提你：每行一句，唔好寫簡寫運算符！'
      ]
    },
    paste_block: {
      gif: OEI_GIFS.angry,
      alt: '吉祥物 OEI：生氣叉腰攔截複製貼上',
      anim: 'oei-anim-shake',
      tone: 'err',
      duration: 4400,
      lines: [
        '捉到你！唔准複製貼上，親手打先學到嘢！',
        '系統已攔截貼上，自己逐隻字打先係真功夫！'
      ]
    },
    alert: {
      gif: OEI_GIFS.alert,
      alt: '吉祥物 OEI：雙驚嘆號提醒執行或連線錯誤',
      anim: 'oei-anim-shake',
      tone: 'err',
      duration: 4200,
      lines: [
        '執行或者連線出咗少少問題，睇下錯誤訊息再試多次！',
        '注意錯誤訊息提示嘅行數，好快就修正到！'
      ]
    }
  };

  // Convenient aliases (never duplicating primary triggers)
  const ALIASES = {
    eureka: 'pass',
    streak: 'cool',
    love: 'lesson_clear',
    thumbs_up: 'run_ok',
    grading: 'run',
    dry_run: 'research',
    peek: 'hint',
    cheer: 'wrong',
    dizzy: 'ast_warn',
    angry: 'paste_block'
  };

  let enabled = (() => { try { return localStorage.getItem(STORAGE_KEY) !== '0'; } catch (e) { return true; } })();
  let hideTimer = null;
  let peekTimer = null;
  let sleepTimer = null;
  let passStreak = 0;
  const lastLineIdx = {};

  function preloadSprites() {
    Object.values(OEI_GIFS).forEach((url) => {
      const g = new Image();
      g.src = url;
    });
  }

  function isModalGifVisible() {
    const cb = document.getElementById('crystalBadgeOverlay');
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

  function hide() {
    clearTimeout(hideTimer);
    const stage = document.getElementById('oeiMascotStage');
    if (stage) stage.classList.remove('is-visible');
  }

  function spawnSparkles(container) {
    if (!container) return;
    container.innerHTML = '';
    const colors = ['#E4FA28', '#2CD889', '#00C2E0', '#FFFFFF'];
    for (let i = 0; i < 8; i++) {
      const sp = document.createElement('span');
      sp.className = 'oei-sparkle';
      const angle = (Math.PI * 2 * i) / 8 + (Math.random() * 0.4 - 0.2);
      const dist = 42 + Math.random() * 28;
      sp.style.setProperty('--tx', `${Math.round(Math.cos(angle) * dist)}px`);
      sp.style.setProperty('--ty', `${Math.round(Math.sin(angle) * dist - 14)}px`);
      sp.style.background = colors[i % colors.length];
      container.appendChild(sp);
    }
  }

  function show(cfg, customText, overrideDuration) {
    if (isModalGifVisible()) return;

    const stage = document.getElementById('oeiMascotStage');
    const imgEl = document.getElementById('oeiMascotImg');
    const bubbleEl = document.getElementById('oeiSpeechBubble');
    const textEl = document.getElementById('oeiSpeechText');
    const sparkEl = document.getElementById('oeiSparkles');
    if (!stage || !imgEl || !bubbleEl || !textEl) return;

    clearTimeout(hideTimer);

    imgEl.className = 'oei-sprite';
    void imgEl.offsetWidth;
    if (cfg.anim) imgEl.classList.add(cfg.anim);

    imgEl.src = cfg.gif || OEI_GIFS.peek;
    imgEl.alt = cfg.alt || '吉祥物 OEI 學習夥伴';

    bubbleEl.dataset.tone = cfg.tone || 'lemon';
    textEl.textContent = customText || '';

    if (sparkEl) {
      if (cfg.sparkles) spawnSparkles(sparkEl);
      else sparkEl.innerHTML = '';
    }

    stage.classList.add('is-visible');
    let dur = (typeof overrideDuration === 'number' && overrideDuration >= 0)
      ? overrideDuration
      : (cfg.duration || 3800);
    if (window.innerWidth < 768 && (dur === 0 || dur > 3000)) dur = 3000; // v9.13：手機上較快收起，避免遮住按鈕
    if (dur > 0) {
      hideTimer = setTimeout(hide, dur);
    }
  }

  function react(type, customText, overrideDuration) {
    if (!enabled) return;
    const rawKey = String(type || 'welcome');
    let key = ALIASES[rawKey] || rawKey;

    // Auto-upgrade consecutive passes (streak >= 2) to cool.gif sunglasses celebration!
    if (rawKey === 'pass') {
      passStreak += 1;
      if (passStreak >= 2 && !customText) {
        key = 'cool';
        customText = `連勝 ${passStreak} 題！戴返副黑超先，勢不可擋！`;
      }
    } else if (key === 'wrong' || key === 'ast_warn' || key === 'alert') {
      passStreak = 0;
    }

    const cfg = OEI_REACTIONS[key] || OEI_REACTIONS.welcome;
    const msg = customText || pickLine(key, cfg.lines);
    show(cfg, msg, overrideDuration);
  }

  function setState(stateKey, message = '', autoHideMs) {
    react(stateKey, message, autoHideMs);
  }

  function canShowIdleMascot() {
    if (!enabled || isModalGifVisible()) return false;
    const onPracticeTab = (typeof state !== 'undefined' && state && state.tab && state.tab !== 'home');
    const loginOpen = !document.getElementById('loginModal')?.classList.contains('hidden');
    // v9.13：手機上同學正在打字（鍵盤彈出）時唔好彈出吉祥物遮住編程框
    const ae = document.activeElement;
    const typingOnPhone = window.innerWidth < 768 && ae && (ae.tagName === 'TEXTAREA' || ae.tagName === 'INPUT');
    return onPracticeTab && !loginOpen && !typingOnPhone;
  }

  function startIdleWatch() {
    const resetTimers = () => {
      clearTimeout(peekTimer);
      clearTimeout(sleepTimer);

      // Stage 1 (15s): Peek out gently with a hint prompt
      peekTimer = setTimeout(() => {
        if (!canShowIdleMascot()) return;
        const stage = document.getElementById('oeiMascotStage');
        if (stage && stage.classList.contains('is-visible')) return;
        react('hint', '卡關了嗎？試下開「提示」或者「Dry-Run」睇下線索！', 5000);
      }, IDLE_PEEK_MS);

      // Stage 2 (35s): Fall asleep hugging pillow (sleep.gif)
      sleepTimer = setTimeout(() => {
        if (!canShowIdleMascot()) return;
        react('sleep');
      }, IDLE_SLEEP_MS);
    };

    ['mousemove', 'keydown', 'click', 'touchstart', 'input'].forEach((evt) => {
      document.addEventListener(evt, resetTimers, { passive: true });
    });
    resetTimers();
  }

  function setEnabled(val) {
    enabled = Boolean(val);
    try { localStorage.setItem(STORAGE_KEY, enabled ? '1' : '0'); } catch (e) {}
    if (!enabled) hide();
  }

  function toggleEnabled() {
    setEnabled(!enabled);
    if (enabled) react('welcome', 'OEI 吉祥物反應已開啟！');
  }

  window.addEventListener('DOMContentLoaded', () => {
    preloadSprites();
    startIdleWatch();
    const stage = document.getElementById('oeiMascotStage');
    if (stage) {
      stage.addEventListener('click', hide);
    }
  });

  window.MascotOEI = {
    GIFS: OEI_GIFS,
    react,
    setState,
    hide,
    setEnabled,
    toggleEnabled,
    isEnabled: () => enabled
  };
})();
