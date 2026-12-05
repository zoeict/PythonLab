
// --- Clean, Short Chinese-Only Catalog Titles (Zero English Supplements) ---
function shortenCatalogTitle(raw) {
  // v9.13：只刪括號內的補充說明，保留 for、while、//、% 等關鍵字（原本會被刪走，例如「整除 與餘數 ：」）
  let s = String(raw || '').trim();
  if (!s) return '';
  s = s.replace(/\s*[（(][^）)]*[）)]\s*/g, ' ').replace(/\s{2,}/g, ' ').trim();
  s = s.replace(/^[：:·\-—\s]+|[：:\s]+$/g, '');
  if (s.length > 20) s = s.slice(0, 20) + '…';
  return s || String(raw || '').trim();
}

// =========================================================================
// PYTHON LAB v7.1 — UI APPLICATION CONTROLLER
// =========================================================================

let _toastTimer = null;

function cleanTopicLabel(raw) {
  let s = String(raw || '').trim();
  if (!s) return '';
  s = s.replace(/\b(D1|D2|CP|XC|WB)\b/gi, '');
  s = s.replace(/Ch\.\s*\d+/gi, '');
  s = s.replace(/p\.\s*\d+(\s*[-–]\s*\d+)?/gi, '');
  s = s.replace(/(測試站|作業|課本原題|課本|單元[一二三四五六七八九十\d]+)/g, '');
  s = shortenCatalogTitle(s);
  return s;
}

function showToast(msg, isErr = false) {
  const box = document.getElementById('toastBox');
  const dot = document.getElementById('toastDot');
  const txt = document.getElementById('toastText');
  if (!box || !txt) return;
  txt.textContent = msg;
  box.style.borderColor = isErr ? 'var(--accent-err)' : 'var(--accent-mint)';
  if (dot) dot.style.background = isErr ? 'var(--accent-err)' : 'var(--accent-mint)';
  box.classList.add('is-visible');
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => box.classList.remove('is-visible'), 2800);
}

function setSyncIndicator(text, tone = 'ok') {
  const wrap = document.getElementById('syncPill');
  const dot = document.getElementById('syncDot');
  const lbl = document.getElementById('syncLabel');
  if (!wrap || !lbl) return;
  // v9.18：未登入時一律顯示「未登入」，避免誤會進度已儲存
  const loggedIn = Boolean(typeof state !== 'undefined' && state && state.student);
  if (!loggedIn && tone !== 'warn') {
    lbl.textContent = '未登入';
    wrap.style.background = 'var(--bg-well)';
    wrap.style.color = 'var(--ink-secondary)';
    if (dot) dot.style.background = 'var(--ink-muted)';
    return;
  }
  lbl.textContent = text;
  if (tone === 'syncing') {
    wrap.style.background = 'var(--accent-cyan-soft)';
    wrap.style.color = 'var(--accent-cyan-ink)';
    if (dot) dot.style.background = 'var(--accent-cyan)';
  } else if (tone === 'warn') {
    wrap.style.background = 'var(--accent-err-soft)';
    wrap.style.color = 'var(--accent-err)';
    if (dot) dot.style.background = 'var(--accent-err)';
  } else {
    wrap.style.background = 'var(--accent-mint-soft)';
    wrap.style.color = 'var(--accent-mint-ink)';
    if (dot) dot.style.background = 'var(--accent-mint)';
  }
}

// --- Theme System ---
function renderThemeUI() {
  document.documentElement.setAttribute('data-theme', state.theme);
  try { localStorage.setItem(THEME_KEY, state.theme); } catch (e) {}
  const label = document.getElementById('themeLabel');
  const icon = document.getElementById('themeIcon');
  if (!label || !icon) return;
  if (state.theme === 'light') {
    label.textContent = '深色模式';
    icon.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  } else {
    label.textContent = '淺色模式';
    icon.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>';
  }
}

function syncVersionMetaUI() {
  const verEl = document.getElementById('homeVersionLabel');
  const updEl = document.getElementById('homeUpdatedAt');
  if (verEl && typeof APP_VERSION_LABEL !== 'undefined') verEl.textContent = APP_VERSION_LABEL;
  if (updEl && typeof APP_UPDATED_AT !== 'undefined') updEl.textContent = APP_UPDATED_AT;
}

function toggleTheme() {
  state.theme = state.theme === 'light' ? 'dark' : 'light';
  renderThemeUI();
}

// --- Persistent Desktop Sidebar vs Mobile Slide-Out Drawer ---
function syncDesktopSidebarUI() {
  const aside = document.getElementById('desktopCatalogSidebar');
  if (!aside) return;
  const isWide = window.innerWidth >= 1280;
  if (isWide && state.desktopSidebarOpen) {
    aside.classList.remove('hidden');
    aside.classList.add('flex');
    aside.classList.toggle('is-rail', isCatalogRail());
  } else {
    aside.classList.add('hidden');
    aside.classList.remove('flex');
  }
  const btn = document.getElementById('catalogToggleBtn');
  if (btn) {
    btn.classList.toggle('is-active', isWide && state.desktopSidebarOpen);
  }
}

function handleCatalogButton() {
  if (window.innerWidth >= 1280) {
    state.desktopSidebarOpen = !state.desktopSidebarOpen;
    try { localStorage.setItem(SIDEBAR_KEY, state.desktopSidebarOpen ? '1' : '0'); } catch (e) {}
    syncDesktopSidebarUI();
    if (state.desktopSidebarOpen) renderCatalogIntoTargets();
  } else {
    openDrawer('catalog');
  }
}

window.addEventListener('resize', syncDesktopSidebarUI);

// --- Google OAuth Login / Logout ---
function openLoginModal(msg = '') {
  const modal = document.getElementById('loginModal');
  const errEl = document.getElementById('loginErrorMsg');
  const signedBox = document.getElementById('gmailSignedInBox');
  const signInSec = document.getElementById('gmailSignInSection');
  if (!modal) return;
  if (errEl) {
    errEl.textContent = msg;
    errEl.classList.toggle('hidden', !msg);
  }
  const hasValid = state.student && state.student.email && !isIdTokenExpiredLocally(getIdToken());
  if (hasValid) {
    signedBox.classList.remove('hidden');
    signInSec.classList.add('hidden');
    document.getElementById('gmailNameText').textContent = state.student.name || state.student.email;
    document.getElementById('gmailEmailText').textContent = state.student.email;
  } else {
    signedBox.classList.add('hidden');
    signInSec.classList.remove('hidden');
    renderGoogleSignInBtn();
  }
  modal.classList.remove('hidden');
}

function promptReloginModal(msg) {
  openLoginModal(msg || 'Google 登入憑證已過期，請重新登入。');
}

function closeLoginModal() {
  document.getElementById('loginModal')?.classList.add('hidden');
}

function renderGoogleSignInBtn() {
  const wrap = document.getElementById('googleBtnWrap');
  if (!wrap) return;
  const cid = getGoogleClientId();
  if (cid && typeof google !== 'undefined' && google.accounts && google.accounts.id) {
    wrap.innerHTML = '';
    google.accounts.id.initialize({
      client_id: cid,
      callback: handleGoogleCredentialResponse
    });
    google.accounts.id.renderButton(wrap, {
      theme: state.theme === 'dark' ? 'filled_black' : 'outline',
      size: 'large',
      width: 300,
      text: 'signin_with',
      locale: 'zh_HK'
    });
  } else {
    wrap.innerHTML = '<div class="t-mono py-2" style="color: var(--ink-muted);">正在載入 Google 登入按鈕...</div>';
    setTimeout(() => {
      if (!document.getElementById('loginModal')?.classList.contains('hidden')) renderGoogleSignInBtn();
    }, 400);
  }
}

async function handleGoogleCredentialResponse(response) {
  const errEl = document.getElementById('loginErrorMsg');
  const info = decodeJwtPayload(response.credential);
  const expectedCid = getGoogleClientId();
  const isVerified = info && (info.email_verified === true || String(info.email_verified || '').toLowerCase() === 'true');
  if (!info || !info.email || !isVerified || (expectedCid && info.aud !== expectedCid) || isIdTokenExpiredLocally(response.credential)) {
    if (errEl) { errEl.textContent = 'Google 驗證失敗或憑證已過期，請重試。'; errEl.classList.remove('hidden'); }
    return;
  }
  const email = String(info.email).trim().toLowerCase();
  const dom = (getAllowedDomain() || 'frcss.edu.hk').trim().toLowerCase();
  const whitelistName = ALLOWED_STUDENT_WHITELIST[email] || '';
  if (dom && !email.endsWith('@' + dom) && !whitelistName) {
    if (errEl) { errEl.textContent = `請使用學校帳戶（@${dom}）登入。`; errEl.classList.remove('hidden'); }
    return;
  }
  const isTeacher = TEACHER_EMAILS.includes(email);
  try { sessionStorage.setItem('hkdse_py_id_token', response.credential || ''); } catch (e) {}

  const rawName = whitelistName || info.name || email.split('@')[0];
  const cleanName = /^COT(.+老師)$/.test(rawName) ? rawName.replace(/^COT/, '') : rawName;

  const profile = {
    id: email,
    email,
    cls: isTeacher ? 'TEACHER' : '',
    no: isTeacher ? '00' : '',
    name: cleanName,
    picture: info.picture || '',
    verifiedGoogle: true,
    teacherMode: isTeacher,
    idToken: response.credential || ''
  };
  applyLoggedInUser(profile);
  startSessionTimer(true);
  closeLoginModal();
  showToast(`歡迎回來，${cleanName}`);
  if (window.MascotOEI) window.MascotOEI.react('welcome', `哈囉 ${cleanName}！一齊開始寫 Python！`);

  await Promise.all([
    loadCloudProgressByEmail(email),
    fetchAppConfig()
  ]);
  fetchHomeStudentProfile();
  fetchHomeLeaderboard();
  ensureModuleQuestionsLoaded('quest', false, true);
  prefetchAllModulesInBackground();
}

function applyLoggedInUser(stu) {
  state.student = stu;
  try { localStorage.setItem(ACTIVE_USER_KEY, JSON.stringify({ ...stu, idToken: '' })); } catch (e) {}
  const homeName = document.getElementById('homeUserName');
  if (homeName) homeName.textContent = stu ? (stu.name || stu.email) : '未登入（請登入）';

  const acctBtn = document.getElementById('accountBtnLabel');
  if (acctBtn) acctBtn.textContent = stu ? '帳戶' : '登入';

  const isT = isTeacherUser();
  const tWrap = document.getElementById('teacherMenuWrap');
  if (tWrap) tWrap.classList.toggle('hidden', !isT);
  const tProfBar = document.getElementById('homeTeacherProfileBar');
  if (tProfBar) tProfBar.classList.toggle('hidden', !isT);
  document.getElementById('sw-unlockTerm2')?.classList.toggle('is-on', Boolean(state.term2OpenByTeacher));
  setSyncIndicator(stu ? '已登入' : '未登入', 'ok');
  if (!stu && typeof renderLeaderboardState === 'function') renderLeaderboardState('login');
  if (typeof renderHomeRouteMap === 'function') renderHomeRouteMap();
}

function signOutUser() {
  state.student = null;
  state.xp = 0;
  state.penalty = 0;
  state.tabSwitches = 0;
  state.awaySeconds = 0;
  state.completed = {};
  state.passedCode = {};
  state.attempts = {};
  tbState.done = {};
  practiceState.done = {};
  practiceState.attempts = {};
  state.teacherShowAnswer = false;
  state.lastPasteBlocked = false;
  state.teacherAnsCache = {};
  state.teacherProfilesMap = null;
  state.selectedTargetEmail = '';
  state.userPicked = { graded: false, textbook: false, extra: false };
  state.activeId = { graded: '', textbook: '', extra: '' };
  state.activeSubCode = (PRACTICE_TAXONOMY[0] && PRACTICE_TAXONOMY[0].subs[0]) ? PRACTICE_TAXONOMY[0].subs[0][0] : '';
  state.bookFilter = '全部';
  state.drawerSearch = '';
  _lastProfileObj = null;
  _lastProgScores = [0, 0, 0, 0, 0, 0];
  Object.keys(_teacherStudentProgCache).forEach((k) => { delete _teacherStudentProgCache[k]; });
  Object.keys(_memDrafts).forEach((k) => { delete _memDrafts[k]; });

  if (typeof LEVELS !== 'undefined') LEVELS = [];
  if (typeof TEXTBOOK_EXAMPLES !== 'undefined') TEXTBOOK_EXAMPLES = [];
  if (typeof PRACTICE_BANK !== 'undefined') PRACTICE_BANK = [];
  if (typeof resetLoadedModulesCache === 'function') resetLoadedModulesCache();

  try {
    localStorage.removeItem(ACTIVE_USER_KEY);
    sessionStorage.removeItem('hkdse_py_id_token');
    sessionStorage.removeItem(typeof SESSION_LOGIN_AT_KEY !== 'undefined' ? SESSION_LOGIN_AT_KEY : 'hkdse_py_t1_login_at');
    stopSessionTimer();
  } catch (e) {}

  const tSel = document.getElementById('homeTeacherStudentSelect');
  if (tSel) tSel.innerHTML = '<option value="">檢視本人</option>';
  try {
    if (typeof google !== 'undefined' && google.accounts && google.accounts.id && typeof google.accounts.id.disableAutoSelect === 'function') {
      google.accounts.id.disableAutoSelect();
    }
  } catch (e) {}
  document.getElementById('sw-showAnswer')?.classList.remove('is-on');
  applyLoggedInUser(null);
  renderHomeProfile({ hasGrades: false, grades: {} });
  updateProgrammingRadar({}, {}, {});
  syncHomeProgress();
  closeLoginModal();
  showToast('已登出學校帳戶');
  openLoginModal();
}

// --- Teacher Tools ---
function toggleTeacherMenu(e) {
  e.stopPropagation();
  if (!isTeacherUser()) return;
  document.getElementById('teacherDropdown')?.classList.toggle('hidden');
}

document.addEventListener('click', (e) => {
  const wrap = document.getElementById('teacherMenuWrap');
  const dd = document.getElementById('teacherDropdown');
  if (wrap && dd && !wrap.contains(e.target)) dd.classList.add('hidden');
});

async function toggleTeacherOption(key) {
  if (!isTeacherUser()) return;
  if (key === 'showAnswer') {
    state.teacherShowAnswer = !state.teacherShowAnswer;
    document.getElementById('sw-showAnswer')?.classList.toggle('is-on', state.teacherShowAnswer);
    showToast(state.teacherShowAnswer ? '已開啟老師答案並自動載入' : '已關閉老師答案');
    if (state.tab !== 'home' && state.tab !== 'sandbox') renderPractice();
  } else if (key === 'unlockTerm2') {
    const nextOpen = !state.term2OpenByTeacher;
    const res = await callCloudGrader({ action: 'setTerm2Access', unlocked: nextOpen, idToken: getIdToken() });
    if (res && res.status === 'ok') {
      state.term2OpenByTeacher = Boolean(res.term2Unlocked);
      document.getElementById('sw-unlockTerm2')?.classList.toggle('is-on', state.term2OpenByTeacher);
      showToast(state.term2OpenByTeacher ? '已開放下學期課題' : '已鎖定下學期課題');
      ensureModuleQuestionsLoaded('quest', true, true);
    } else {
      showToast((res && res.message) || '未能更新下學期設定', true);
    }
  }
}

// --- Home Page ---
let _heroRingStats = {
  total: { label: '總進度', pct: 0, num: '0/754' },
  graded: { label: '計分練習', pct: 0, num: '0/70' },
  textbook: { label: '課本例題', pct: 0, num: '0/51' },
  extra: { label: '額外操練', pct: 0, num: '0/247' }
};

function hlHeroRing(mod) {
  const keys = ['graded', 'textbook', 'extra'];
  keys.forEach((k) => {
    const arc = document.getElementById('hero-ring-' + k);
    const leg = document.getElementById('hero-legend-' + k);
    if (arc) {
      arc.classList.toggle('is-hl', k === mod);
      arc.classList.toggle('is-dim', Boolean(mod && k !== mod));
    }
    if (leg) leg.classList.toggle('is-hl', k === mod);
  });
  const info = (mod && _heroRingStats[mod]) ? _heroRingStats[mod] : _heroRingStats.total;
  const tEl = document.getElementById('hero-ring-title');
  const pEl = document.getElementById('hero-total-pct');
  const nEl = document.getElementById('hero-total-num');
  if (tEl) tEl.textContent = info.label;
  if (pEl) pEl.textContent = info.pct + '%';
  if (nEl) nEl.textContent = info.num;
}

function syncHomeProgress() {
  const g = Object.keys(state.completed || {}).length;
  const t = Object.keys(tbState.done || {}).length;
  const e = Object.keys(practiceState.done || {}).length;
  const gTot = (typeof LEVELS !== 'undefined' && LEVELS.length) ? LEVELS.length : 70;
  const tTot = (typeof TEXTBOOK_EXAMPLES !== 'undefined' && TEXTBOOK_EXAMPLES.length) ? TEXTBOOK_EXAMPLES.length : 51;
  const eTot = getVisiblePracticeBank().length || 247;
  const total = g + t + e;
  const grandTotal = gTot + tTot + eTot;

  const gPct = Math.round((g / gTot) * 100);
  const tPct = Math.round((t / tTot) * 100);
  const ePct = Math.round((e / eTot) * 100);
  const totalPct = Math.round((total / grandTotal) * 100);

  _heroRingStats = {
    total: { label: '總進度', pct: totalPct, num: `${total}/${grandTotal}` },
    graded: { label: '計分練習', pct: gPct, num: `${g}/${gTot}` },
    textbook: { label: '課本例題', pct: tPct, num: `${t}/${tTot}` },
    extra: { label: '額外操練', pct: ePct, num: `${e}/${eTot}` }
  };

  const setEl = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  const rg = document.getElementById('hero-ring-graded');
  const rt = document.getElementById('hero-ring-textbook');
  const re = document.getElementById('hero-ring-extra');
  if (rg) rg.style.strokeDashoffset = (515.22 * (1 - g / gTot)).toFixed(1);
  if (rt) rt.style.strokeDashoffset = (383.27 * (1 - t / tTot)).toFixed(1);
  if (re) re.style.strokeDashoffset = (251.33 * (1 - e / eTot)).toFixed(1);

  setEl('hero-ring-title', '總進度');
  setEl('hero-total-pct', totalPct + '%');
  setEl('hero-total-num', `${total}/${grandTotal}`);
  setEl('hero-row-graded-num', `${g}/${gTot}`);
  setEl('hero-row-textbook-num', `${t}/${tTot}`);
  setEl('hero-row-extra-num', `${e}/${eTot}`);

  if (typeof updateProgrammingRadar === 'function' && !state.selectedTargetEmail) {
    updateProgrammingRadar();
  }
  if (typeof renderHomeRouteMap === 'function') renderHomeRouteMap();
}

// =========================================================================
// CONFIDENCE-WEIGHTED & DIFFICULTY-WEIGHTED ABILITY ENGINE
// (Prevents 3/3 = 100% > 43/50 = 86%; uses visual radial boost for clarity)
// =========================================================================

// Visual radial curve: ensures 15%-35% scores render as a clear crystal polygon instead of a tiny dot
function toVisualRadius(score, maxR) {
  const s = Math.max(0, Math.min(100, Number(score) || 0));
  if (s <= 0) return maxR * 0.14;
  return maxR * (0.20 + 0.80 * Math.pow(s / 100, 0.62));
}

// 6 Programming Dimensions (Unit D + Elective C):
// 0: 問題分析與拆解 | 1: 演算法設計 | 2: 程式邏輯與控制結構
// 3: 資料結構與演算法 | 4: 程式測試與除錯 | 5: 程式實作與應用
function getItemWeight(item, kind) {
  const diffStr = String((item && item.diff) || '').toLowerCase();
  const wDiff = (diffStr === 'hard' || diffStr.includes('★★★')) ? 1.5 : ((diffStr === 'medium' || diffStr.includes('★★')) ? 1.2 : 1.0);
  let wType = 1.0;
  if (kind === 'quest') {
    if (item.type === 'py') wType = 1.4;
    else if (item.type === 'debug_quiz') wType = 1.35;
    else if (item.type === 'dryrun') wType = 1.25;
  } else if (kind === 'textbook') {
    wType = 1.15;
  } else if (kind === 'practice') {
    wType = (item.mode === 'mcq') ? 1.0 : 1.2;
  }
  return wDiff * wType;
}

function mapItemToProgAxes(item, kind) {
  const axes = new Set();
  if (kind === 'quest') {
    const ch = Number(item.ch || 1);
    if (ch === 1 || ch === 10 || ch === 14) axes.add(0);
    if (ch === 2 || ch === 2.5 || ch === 12 || ch === 15 || ch === 22) axes.add(1);
    if (ch === 1 || ch === 2 || ch === 2.5 || ch === 3 || ch === 4 || ch === 12) axes.add(2);
    if ([5, 6, 7, 8, 9, 13, 17, 18, 19, 20, 21, 22].includes(ch)) axes.add(3);
    if (ch === 11 || item.type === 'debug_quiz' || item.type === 'dryrun') axes.add(4);
    if (item.type === 'py' || ch === 15 || ch === 16 || ch === 23) axes.add(5);
  } else if (kind === 'textbook') {
    const id = String(item.id || '');
    if (/^D1-0[1-3]/.test(id)) axes.add(0);
    if (/^D1-0[4-9]|^D1-10|^CP-4/.test(id)) { axes.add(1); axes.add(2); }
    if (/^D2|^XC|^CP-5|^CP-6/.test(id)) axes.add(3);
    axes.add(5);
  } else if (kind === 'practice') {
    const sc = String(item.subCode || '');
    if (sc === '1.1' || sc === '1.3') axes.add(0);
    if (sc === '1.2' || sc === '2.1' || sc === '4.1') axes.add(1);
    if (sc === '1.2' || sc === '2.1' || sc === '3.3') axes.add(2);
    if (['2.2', '3.1', '3.2', '5.1', '5.2', '5.3', '6.1', '6.2'].includes(sc)) axes.add(3);
    if (['2.3', '3.3', '4.3', '5.3'].includes(sc)) axes.add(4);
    if (['1.3', '2.3', '3.2', '4.2', '5.2', '6.2', '6.3'].includes(sc)) axes.add(5);
  }
  return Array.from(axes);
}

let _lastProgScores = [0, 0, 0, 0, 0, 0];
let _lastProfileObj = null;

function hlProgRadar(idx) {
  for (let i = 0; i < 6; i++) {
    const isOn = i === idx;
    document.getElementById('paxis-' + i)?.classList.toggle('is-hl', isOn);
    const dot = document.getElementById('pdot-' + i);
    if (dot) { dot.classList.toggle('is-hl', isOn); dot.setAttribute('r', isOn ? '6.6' : '4.8'); }
    document.getElementById('pcorner-' + i)?.classList.toggle('is-hl', isOn);
  }
}

function hlIctRadar(idx) {
  for (let i = 0; i < 7; i++) {
    const isOn = i === idx;
    document.getElementById('iaxis-' + i)?.classList.toggle('is-hl', isOn);
    const dot = document.getElementById('idot-' + i);
    if (dot) { dot.classList.toggle('is-hl', isOn); dot.setAttribute('r', isOn ? '6.6' : '4.8'); }
    document.getElementById('icorner-' + i)?.classList.toggle('is-hl', isOn);
  }
}

function updateProgrammingRadar(customCompleted, customTbDone, customPracticeDone) {
  const compMap = customCompleted || state.completed || {};
  const tbMap = customTbDone || tbState.done || {};
  const prMap = customPracticeDone || practiceState.done || {};

  const levels = (typeof LEVELS !== 'undefined' && Array.isArray(LEVELS)) ? LEVELS : [];
  const tbs = (typeof TEXTBOOK_EXAMPLES !== 'undefined' && Array.isArray(TEXTBOOK_EXAMPLES)) ? TEXTBOOK_EXAMPLES : [];
  const prBank = getVisiblePracticeBank();

  const wDone = [0, 0, 0, 0, 0, 0];
  const wPool = [0, 0, 0, 0, 0, 0];
  const cntDone = [0, 0, 0, 0, 0, 0];

  const accumulate = (list, doneMap, kind) => {
    list.forEach((item) => {
      const w = getItemWeight(item, kind);
      const axes = mapItemToProgAxes(item, kind);
      const isDone = Boolean(doneMap[item.id]);
      axes.forEach((ax) => {
        wPool[ax] += w;
        if (isDone) {
          wDone[ax] += w;
          cntDone[ax] += 1;
        }
      });
    });
  };

  if (levels.length || tbs.length || prBank.length) {
    accumulate(levels, compMap, 'quest');
    accumulate(tbs, tbMap, 'textbook');
    accumulate(prBank, prMap, 'practice');
  } else {
    // Fallback before banks load: estimate from completed IDs directly
    Object.keys(compMap).forEach((id) => {
      const m = id.match(/^L(\d+)-(\d+)/);
      if (!m) return;
      const tier = Number(m[2]);
      const fakeItem = { id, ch: Math.min(23, Math.ceil(Number(m[1]) / 3)), type: tier === 5 ? 'debug_quiz' : (tier === 6 ? 'dryrun' : 'py'), diff: tier >= 3 ? 'hard' : 'medium' };
      const w = getItemWeight(fakeItem, 'quest');
      mapItemToProgAxes(fakeItem, 'quest').forEach((ax) => { wDone[ax] += w; cntDone[ax] += 1; });
    });
  }

  // Bayesian Confidence-Weighted Mastery:
  // Combines volume saturation (prevents 3/3 = 100%) with weighted coverage against realistic term target (K=18)
  const K_SMOOTH = 18.0;
  const scores = wDone.map((wd, ax) => {
    if (wd <= 0) return 0;
    const confidence = wd / (wd + K_SMOOTH); // 3 easy Qs -> ~0.14; 18 Qs -> ~0.55; 45+ Qs -> ~0.78+
    const targetPool = Math.max(24, wPool[ax] * 0.45); // Realistic high-achievement benchmark
    const coverage = Math.min(1, wd / targetPool);
    const raw = (confidence * 0.62 + coverage * 0.38) * 100;
    return Math.min(100, Math.round(raw));
  });

  _lastProgScores = scores;
  const hasSheetProgScore = _lastProfileObj && _lastProfileObj.progScore !== null && _lastProfileObj.progScore !== undefined && !isNaN(Number(_lastProfileObj.progScore));
  if (!hasSheetProgScore) {
    const qDoneCnt = Object.keys(compMap).filter((k) => compMap[k]).length;
    const tbDoneCnt = Object.keys(tbMap).filter((k) => tbMap[k]).length;
    const prDoneCnt = Object.keys(prMap).filter((k) => prMap[k]).length;
    const qTotCnt = (typeof LEVELS !== 'undefined' && LEVELS.length) ? LEVELS.length : 70;
    const tbTotCnt = (typeof TEXTBOOK_EXAMPLES !== 'undefined' && TEXTBOOK_EXAMPLES.length) ? TEXTBOOK_EXAMPLES.length : 51;
    const prTotCnt = prBank.length || 247;
    const qPct = Math.min(100, (qDoneCnt / qTotCnt) * 100);
    const tbPct = Math.min(100, (tbDoneCnt / tbTotCnt) * 100);
    const prPct = Math.min(100, (prDoneCnt / prTotCnt) * 100);
    const progIdx = Math.round(qPct * 0.70 + tbPct * 0.15 + prPct * 0.15);
    const scEl = document.getElementById('progMasteryScore');
    if (scEl) scEl.textContent = String(progIdx);
  }

  const cx = 190, cy = 168, maxR = 92;
  const pts = [];
  for (let i = 0; i < 6; i++) {
    const rad = (-90 + i * 60) * (Math.PI / 180);
    const r = toVisualRadius(scores[i], maxR);
    const x = cx + r * Math.cos(rad);
    const y = cy + r * Math.sin(rad);
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);

    const dot = document.getElementById('pdot-' + i);
    if (dot) { dot.setAttribute('cx', x.toFixed(1)); dot.setAttribute('cy', y.toFixed(1)); }
    const rTxt = document.getElementById('pradar-txt-' + i);
    if (rTxt) rTxt.textContent = `${scores[i]}%`;
  }
  const poly = document.getElementById('progRadarPoly');
  if (poly) poly.setAttribute('points', pts.join(' '));

  // Keep ICT 7-axis radar's Unit D axes (05 & 06) synced
  if (_lastProfileObj) renderIct7Radar(_lastProfileObj);
}

function renderIct7Radar(p) {
  const gr = (p && p.grades) ? p.grades : {};
  const raw7 = (Array.isArray(gr.ict7) && gr.ict7.length === 7)
    ? gr.ict7
    : [null, null, null, null, null, null, null];

  const cx = 190, cy = 168, maxR = 92;
  const pts = [];
  let taughtCount = 0;

  for (let i = 0; i < 7; i++) {
    const val = raw7[i];
    const hasScore = val !== null && val !== undefined && !isNaN(Number(val));
    const num = hasScore ? Math.max(0, Math.min(100, Math.round(Number(val)))) : null;
    if (hasScore) taughtCount++;

    const rad = (-90 + i * (360 / 7)) * (Math.PI / 180);
    // Untaught axis stays near center (0) so polygon NEVER invents fake scores
    const r = hasScore ? toVisualRadius(num, maxR) : 4;
    const x = cx + r * Math.cos(rad);
    const y = cy + r * Math.sin(rad);
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);

    const dot = document.getElementById('idot-' + i);
    if (dot) {
      dot.setAttribute('cx', x.toFixed(1));
      dot.setAttribute('cy', y.toFixed(1));
      dot.style.opacity = hasScore ? '1' : '0';
    }
    const corner = document.getElementById('icorner-' + i);
    if (corner) corner.classList.toggle('is-untaught', !hasScore);

    const txt = document.getElementById('iradar-txt-' + i);
    if (txt) txt.textContent = hasScore ? `${num}%` : '未教';
  }

  const poly = document.getElementById('ictRadarPoly');
  if (poly) {
    poly.setAttribute('points', pts.join(' '));
    poly.style.opacity = taughtCount > 0 ? '1' : '0.18';
  }
}

function renderHomeProfile(p) {
  _lastProfileObj = p;
  const gr = (p && p.grades) ? p.grades : {};
  const hasVal = (v) => v !== null && v !== undefined && !isNaN(Number(v));

  const a2El = document.getElementById('homeA2Score');
  const hwEl = document.getElementById('homeHwPill');
  const testEl = document.getElementById('homeTestPill');
  if (a2El) a2El.textContent = hasVal(gr.a2Score) ? String(Math.round(Number(gr.a2Score))) : '--';
  if (hwEl) hwEl.textContent = hasVal(gr.hwScore) ? String(Math.round(Number(gr.hwScore))) : '--';
  if (testEl) testEl.textContent = hasVal(gr.testScore) ? String(Math.round(Number(gr.testScore))) : '--';
  const progEl = document.getElementById('progMasteryScore');
  if (progEl && p && hasVal(p.progScore)) {
    progEl.textContent = String(Math.round(Number(p.progScore)));
  }

  renderIct7Radar(p);
}


async function refreshHomeProfileNow() {
  const btn = document.getElementById('refreshProfileBtn');
  if (btn) { btn.disabled = true; btn.textContent = '刷新中...'; }
  state.teacherProfilesMap = null;
  try {
    await fetchHomeStudentProfile(state.selectedTargetEmail || '');
    await fetchHomeLeaderboard();
    showToast('已更新最新成績');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '↻ 刷新'; }
  }
}

function populateTeacherStudentSelect(list) {
  const sel = document.getElementById('homeTeacherStudentSelect');
  if (!sel || !Array.isArray(list)) return;
  const prev = sel.value;
  sel.innerHTML = '<option value="">檢視本人</option>' + list.map((s) =>
    `<option value="${escapeHtml(s.email)}">${escapeHtml(s.label)}</option>`
  ).join('');
  if (prev) sel.value = prev;
}

const _teacherStudentProgCache = {};
async function onTeacherSelectStudent(email) {
  state.selectedTargetEmail = (email || '').trim().toLowerCase();
  const selfEm = state.student ? state.student.email.toLowerCase() : '';
  const key = state.selectedTargetEmail || selfEm;
  if (state.teacherProfilesMap && key && state.teacherProfilesMap[key]) {
    renderHomeProfile(state.teacherProfilesMap[key]);
  } else {
    fetchHomeStudentProfile(state.selectedTargetEmail);
  }

  // Also sync 6-Axis Programming Radar for the selected student!
  if (!state.selectedTargetEmail || state.selectedTargetEmail === selfEm) {
    updateProgrammingRadar(state.completed, tbState.done, practiceState.done);
    return;
  }
  if (_teacherStudentProgCache[state.selectedTargetEmail]) {
    const c = _teacherStudentProgCache[state.selectedTargetEmail];
    updateProgrammingRadar(c.completed, c.tbDone, c.practiceDone);
    return;
  }
  const idToken = getIdToken();
  if (!idToken) return;
  const res = await callCloudGrader({ action: 'load_progress', idToken, targetEmail: key });
  if (res && (res.status === 'success' || res.status === 'ok' || res.ok) && res.progress) {
    _teacherStudentProgCache[key] = {
      completed: res.progress.completed || {},
      tbDone: res.progress.tbDone || {},
      practiceDone: res.progress.practiceDone || {}
    };
    if (state.selectedTargetEmail === key) {
      updateProgrammingRadar(res.progress.completed || {}, res.progress.tbDone || {}, res.progress.practiceDone || {});
    }
  }
}

function renderHomeLeaderboards(lbs, myRank) {
  const parseNum = (scoreStr) => {
    const m = String(scoreStr || '').match(/(\d+(?:\.\d+)?)/);
    return m ? Number(m[1]) : 0;
  };
  const splitScore = (scoreStr) => {
    const m = String(scoreStr || '').trim().match(/^(\d+(?:\.\d+)?)\s*(.*)$/);
    if (!m) return { num: String(scoreStr || ''), unit: '' };
    return { num: m[1], unit: m[2] };
  };

  const renderRows = (containerId, myId, rows, myInfo, accentBarColor) => {
    const box = document.getElementById(containerId);
    const myEl = document.getElementById(myId);
    if (!box) return;
    const valid = (rows || []).slice(0, 8);
    if (!valid.length) {
      box.innerHTML = lbStateHtml('empty');
    } else {
      const maxVal = Math.max(1, ...valid.map((x) => parseNum(x.score)));
      box.innerHTML = '<div class="lb-list">' + valid.map((item, idx) => {
        const rank = idx + 1;
        const val = parseNum(item.score);
        const pct = Math.max(10, Math.round((val / maxVal) * 100));
        const sc = splitScore(item.score);
        const barColor = idx === 0 ? '#E6FF00' : (idx === 1 ? '#94A3B8' : (idx === 2 ? '#FB923C' : accentBarColor));
        const crown = '';
        return `
          <div class="lb-row is-rank-${rank}">
            <span class="lb-badge">${rank}</span>
            <div class="lb-mid">
              <div class="lb-name-line">
                <span class="lb-name">${crown}${escapeHtml(item.name)}</span>
                <span class="lb-score"><span>${escapeHtml(sc.num)}</span><span class="lb-score-unit">${escapeHtml(sc.unit)}</span></span>
              </div>
              <div class="lb-bar-track">
                <div class="lb-bar-fill" style="width:${pct}%; background:${barColor};"></div>
              </div>
            </div>
          </div>
        `;
      }).join('') + '</div>';
    }
    if (myEl) {
      const hasMy = Boolean(myInfo && myInfo.rank);
      myEl.textContent = hasMy ? `你的排名：第 ${myInfo.rank} 名（${myInfo.score}）` : '';
      myEl.classList.toggle('hidden', !hasMy);
    }
  };

  renderRows('lbOverallBody', 'lbOverallMy', lbs.overall || [], myRank.overall, 'var(--accent-cyan)');
  renderRows('lbSelfBody', 'lbSelfMy', lbs.self || lbs.textbook || [], myRank.self || myRank.textbook, 'var(--accent-mint)');
}

// --- Tab Navigation (No Blank Page + Auto-Jump to First Uncompleted Question) ---
async function switchTab(tabName) {
  state.tab = tabName;
  document.body.dataset.tab = tabName; // v9.12 fix: 原本喺改 tab 之前設定，會落後一個分頁
  state.filter = 'all';
  state.drawerSearch = ''; // v9.12 fix: 避免上一個分頁的搜尋字眼殘留
  if (typeof maybeRefreshAppConfig === 'function') maybeRefreshAppConfig();

  document.querySelectorAll('.nav-tab').forEach((btn) => {
    const key = btn.dataset.nav || btn.dataset.mnav;
    btn.classList.toggle('is-active', key === tabName);
  });

  const homeEl = document.getElementById('view-home');
  const pracEl = document.getElementById('view-practice');
  const sandEl = document.getElementById('view-sandbox');
  closeDrawers();
  if (tabName !== 'sandbox') stopSandboxDryRunAuto();
  try { window.scrollTo(0, 0); } catch (e) {}

  if (tabName === 'home') {
    homeEl.classList.remove('hidden');
    pracEl.classList.add('hidden');
    if (sandEl) sandEl.classList.add('hidden');
    syncHomeProgress();
    fetchHomeLeaderboard();
    fetchHomeStudentProfile(state.selectedTargetEmail || '');
    return;
  }

  if (tabName === 'sandbox') {
    homeEl.classList.add('hidden');
    pracEl.classList.add('hidden');
    if (sandEl) sandEl.classList.remove('hidden');
    initSandboxView();
    return;
  }

  homeEl.classList.add('hidden');
  if (sandEl) sandEl.classList.add('hidden');
  pracEl.classList.remove('hidden');
  syncDesktopSidebarUI();
  renderCatalogIntoTargets();

  const modMap = { graded: 'quest', textbook: 'textbook', extra: 'practice' };
  const mod = modMap[tabName];

  if (!_v7LoadedModules[mod]) {
    showPracticeLoadingState();
    await ensureModuleQuestionsLoaded(mod, false, false);
    if (state.tab !== tabName) return;
  }

  // Always jump to first uncompleted question if user hasn't manually picked one yet
  if (!state.userPicked[tabName]) {
    const todoId = pickFirstTodoId(mod);
    if (todoId) state.activeId[tabName] = todoId;
  }

  renderPractice();
}

function showPracticeLoadingState() {
  ['lockedPanel', 'coding-workbench', 'debug-quiz-workbench', 'dryrun-findout-workbench', 'mcq-workbench'].forEach((id) => {
    document.getElementById(id)?.classList.add('hidden');
  });
  document.getElementById('loadingPanel')?.classList.remove('hidden');
}

// --- Practice List Helpers (Clean Scoped Pill Bar + Seamless Stepping) ---
function getFullTabList() {
  if (state.tab === 'graded') return (typeof LEVELS !== 'undefined' ? LEVELS : []);
  if (state.tab === 'textbook') {
    const all = (typeof TEXTBOOK_EXAMPLES !== 'undefined' ? TEXTBOOK_EXAMPLES : []);
    // v9.12 fix: bookFilter 存的是「程式結構分類」，唔係 book 欄位
    return state.bookFilter === '全部' ? all : all.filter((x) => getTextbookStructCat(x) === state.bookFilter);
  }
  if (state.tab === 'extra') return getVisiblePracticeBank().filter((q) => !state.activeSubCode || q.subCode === state.activeSubCode);
  return [];
}

function getActiveQuestion() {
  const full = getFullTabList();
  if (!full.length) return null;
  let found = full.find((q) => q.id === state.activeId[state.tab]);
  if (!found && state.tab === 'graded') {
    found = (typeof LEVELS !== 'undefined' ? LEVELS : []).find((q) => q.id === state.activeId.graded);
  }
  if (!found && state.tab === 'textbook') {
    found = (typeof TEXTBOOK_EXAMPLES !== 'undefined' ? TEXTBOOK_EXAMPLES : []).find((q) => q.id === state.activeId.textbook);
  }
  if (found) return found;
  const localTodo = full.find((q) => !isItemPassed(q)) || full[0];
  state.activeId[state.tab] = localTodo.id;
  return localTodo;
}

// Scoped list shown in the top pill bar:
// - graded: ONLY active lesson's 6 questions (so all 6 fit clearly without overflow!)
// - textbook: current book filter's questions (auto-scrolls active pill into center)
// - extra: current sub-unit's questions (auto-scrolls active pill into center)
function getPillBarQuestions() {
  const activeQ = getActiveQuestion();
  let list = [];
  if (state.tab === 'graded') {
    const ch = activeQ ? activeQ.ch : 1;
    list = (typeof LEVELS !== 'undefined' ? LEVELS : []).filter((q) => Number(q.ch) === Number(ch));
  } else {
    list = getFullTabList();
  }
  if (state.filter === 'todo') return list.filter((q) => !isItemPassed(q));
  if (state.filter === 'passed') return list.filter((q) => isItemPassed(q));
  return list;
}

function isItemPassed(item) {
  if (!item) return false;
  if (state.tab === 'graded') return Boolean(state.completed[item.id]);
  if (state.tab === 'textbook') return Boolean(tbState.done[item.id]);
  if (state.tab === 'extra') return Boolean(practiceState.done[item.id]);
  return false;
}

function setFilter(f) {
  state.filter = f;
  renderPractice();
}

function selectQuestion(id, manual = true) {
  _editorErrLine = 0;
  if (manual) state.userPicked[state.tab] = true;
  state.activeId[state.tab] = id;
  state.lastPasteBlocked = false;
  stopDryRunAuto();
  liveTrace.steps = [];
  liveTrace.idx = 0;
  liveTrace.error = '';
  renderPractice();
}

function stepQuestion(dir) {
  // Step across the full accessible list (in graded, crosses chapter boundaries seamlessly!)
  let pool = [];
  if (state.tab === 'graded') {
    pool = (typeof LEVELS !== 'undefined' ? LEVELS : []).filter((q) => isChapterUnlocked(q.ch));
  } else {
    pool = getFullTabList();
  }
  if (state.filter === 'todo') {
    const todoPool = pool.filter((q) => !isItemPassed(q));
    if (todoPool.length) pool = todoPool;
  } else if (state.filter === 'passed') {
    const passPool = pool.filter((q) => isItemPassed(q));
    if (passPool.length) pool = passPool;
  }
  if (!pool.length) return;
  const idx = pool.findIndex((q) => q.id === state.activeId[state.tab]);
  const nextIdx = idx === -1 ? 0 : (idx + dir + pool.length) % pool.length;
  selectQuestion(pool[nextIdx].id, true);
}


// Refresh ONLY top pills, catalog counts, and home progress (NEVER wipes current workbench feedback/output)
function refreshPracticeBadgesOnly() {
  if (typeof syncHomeProgress === 'function') syncHomeProgress();
  if (window.innerWidth >= 1280 && state.desktopSidebarOpen) {
    renderCatalogIntoTargets();
  }
  const activeQ = getActiveQuestion();
  const activeId = activeQ ? activeQ.id : '';
  const pillList = getPillBarQuestions();
  renderSegmentedQuestionNav(pillList, activeId, false);

  if (state.tab === 'graded' && activeQ) {
    const les = getLessonByCh(activeQ.ch);
    const st = getChapterStats(activeQ.ch);
    const metaEl = document.getElementById('codeChapterMeta');
    if (metaEl && les) {
      metaEl.textContent = `${les.lcode} ${(typeof LESSON_SHORT_TITLES !== 'undefined' && LESSON_SHORT_TITLES[les.ch]) || shortenCatalogTitle(les.title)} · ${st.done}/${st.total}`;
    }
  } else if (state.tab === 'extra' && activeQ) {
    const subItems = getVisiblePracticeBank().filter((x) => x.subCode === activeQ.subCode);
    const subDone = subItems.filter((x) => practiceState.done[x.id]).length;
    const metaEl = document.getElementById('mcqSubMeta');
    if (metaEl) metaEl.textContent = `${activeQ.subTitle ? shortenCatalogTitle(activeQ.subTitle) : (activeQ.subCode || '')} · ${subDone}/${subItems.length}`;
    document.getElementById('mcqPassedBadge')?.classList.toggle('hidden', !practiceState.done[activeQ.id]);
  }
}

function handleGradedLessonClearCheck(q, beforeCleared) {
  const afterCleared = getChapterStats(q.ch).cleared;
  if (!beforeCleared && afterCleared) {
    if (state.term2OpenByTeacher && isTerm1AllCleared() && !(typeof LEVELS !== 'undefined' && LEVELS.some((x) => Number(x.ch) >= 12))) {
      ensureModuleQuestionsLoaded('quest', true, true);
    }
    if (window.MascotOEI) window.MascotOEI.react('lesson_clear');
    const les = getLessonByCh(q.ch);
    const lesName = les ? `${les.lcode} ${(typeof LESSON_SHORT_TITLES !== 'undefined' && LESSON_SHORT_TITLES[les.ch]) || ''}` : `第 ${q.ch} 課`;
    if (window.CrystalBadgeEngine) {
      setTimeout(() => window.CrystalBadgeEngine.trigger({
        kind: 'graded',
        lv: Math.max(1, (typeof LESSONS !== 'undefined' ? LESSONS.findIndex((l) => l.ch === q.ch) + 1 : Number(q.ch) || 1)),
        title: `完成 ${lesName} 全部題目`,
        subtitle: '正式解鎖下一課，繼續衝刺！',
        enableAudio: state.soundOn
      }), 350);
    }
  } else if (window.MascotOEI) {
    window.MascotOEI.react('pass');
  }
}


// --- Segmented Paginated Number-Chip Navigator (No Dropdown, No Scrollbar, No Arrows, No ✓) ---
const PAGE_SIZE_TB = 10;
const PAGE_SIZE_EX = 12;
const _qNavPage = { textbook: 0, extra: 0 };

function setQuestionNavPage(pageIdx) {
  if (state.tab === 'textbook' || state.tab === 'extra') {
    _qNavPage[state.tab] = Math.max(0, Number(pageIdx) || 0);
    renderSegmentedQuestionNav(getPillBarQuestions(), state.activeId[state.tab], false);
  }
}

function renderSegmentedQuestionNav(list, activeId, autoSyncPage = true) {
  const rangeEl = document.getElementById('questionRangeTabs');
  const inlineEl = document.getElementById('questionInlineChips');
  const row2El = document.getElementById('questionChipRow');
  if (!row2El || !inlineEl) return;

  if (!list.length) {
    rangeEl?.classList.add('hidden');
    row2El.classList.add('hidden');
    inlineEl.classList.remove('hidden');
    inlineEl.innerHTML = `<span class="t-mono px-2" style="color: var(--ink-muted);">${state.student ? '此篩選下暫無題目' : '請先登入學校帳戶'}</span>`;
    return;
  }

  // Graded Practice: strictly 1 single row (chips sit inline in Row 1)
  if (state.tab === 'graded') {
    rangeEl?.classList.add('hidden');
    row2El.classList.add('hidden');
    inlineEl.classList.remove('hidden');
    inlineEl.innerHTML = list.map((q, idx) => {
      const isAct = q.id === activeId;
      const passed = isItemPassed(q);
      const locked = !isChapterUnlocked(q.ch);
      const cls = ['q-num-chip'];
      if (locked) cls.push('is-locked');
      if (isAct) cls.push('is-active');
      else if (passed) cls.push('is-passed');
      const numLabel = String(idx + 1);
      return `<button type="button" title="${escapeHtml(q.id)}" class="${cls.join(' ')}" data-qid="${escapeHtml(q.id)}" onclick="selectQuestion(this.dataset.qid, true)">${numLabel}${locked ? ' 🔒' : ''}</button>`;
    }).join('');
    return;
  }

  // Textbook & Extra Practice:
  // Row 1 middle = horizontal range tabs (1-10, 11-20...)
  // Row 2 = clean single-line chip row (NEVER breaks into 4 staggered lines!)
  inlineEl.classList.add('hidden');
  const pageSize = state.tab === 'extra' ? PAGE_SIZE_EX : PAGE_SIZE_TB;
  const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
  const actIdx = list.findIndex((q) => q.id === activeId);

  if (autoSyncPage && actIdx >= 0) {
    _qNavPage[state.tab] = Math.floor(actIdx / pageSize);
  }
  const curPage = Math.max(0, Math.min(totalPages - 1, _qNavPage[state.tab] || 0));
  _qNavPage[state.tab] = curPage;

  if (rangeEl) {
    if (totalPages > 1) {
      rangeEl.classList.remove('hidden');
      rangeEl.innerHTML = Array.from({ length: totalPages }, (_, p) => {
        const s = p * pageSize + 1;
        const e = Math.min(list.length, (p + 1) * pageSize);
        return `<button type="button" class="q-range-btn ${p === curPage ? 'is-active' : ''}" onclick="setQuestionNavPage(${p})">${s}–${e}</button>`;
      }).join('');
    } else {
      rangeEl.classList.add('hidden');
    }
  }

  const start = curPage * pageSize;
  const slice = list.slice(start, start + pageSize);
  const chipsHtml = slice.map((q, offset) => {
    const absIdx = start + offset;
    const isAct = q.id === activeId;
    const passed = isItemPassed(q);
    const cls = ['q-num-chip'];
    if (isAct) cls.push('is-active');
    else if (passed) cls.push('is-passed');
    const label = String(absIdx + 1);
    const tip = state.tab === 'textbook' ? shortenCatalogTitle(q.title) : `第 ${absIdx + 1} 題`;
    return `<button type="button" title="${escapeHtml(tip)}" class="${cls.join(' ')}" data-qid="${escapeHtml(q.id)}" onclick="selectQuestion(this.dataset.qid, true)">${escapeHtml(label)}</button>`;
  }).join('');

  if (totalPages > 1) {
    row2El.classList.remove('hidden');
    row2El.innerHTML = chipsHtml;
  } else {
    row2El.classList.add('hidden');
    inlineEl.classList.remove('hidden');
    inlineEl.innerHTML = chipsHtml;
  }
}

function renderPractice() {
  document.getElementById('loadingPanel')?.classList.add('hidden');
  document.querySelectorAll('.filter-btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.filter === state.filter);
  });

  // Update persistent desktop sidebar if visible
  if (window.innerWidth >= 1280 && state.desktopSidebarOpen) {
    renderCatalogIntoTargets();
  }

  const pillList = getPillBarQuestions();
  const activeQ = getActiveQuestion();
  const activeId = activeQ ? activeQ.id : '';
  renderSegmentedQuestionNav(pillList, activeId, true);

  const lockedPanel = document.getElementById('lockedPanel');
  const codingEl = document.getElementById('coding-workbench');
  const dqEl = document.getElementById('debug-quiz-workbench');
  const drEl = document.getElementById('dryrun-findout-workbench');
  const mcqEl = document.getElementById('mcq-workbench');

  [lockedPanel, codingEl, dqEl, drEl, mcqEl].forEach((el) => el?.classList.add('hidden'));

  if (!activeQ) {
    if (window.AlgoIntroEngine) window.AlgoIntroEngine.hide();
    lockedPanel.classList.remove('hidden');
    document.getElementById('lockedTitle').textContent = state.student ? '暫無題目' : '請先登入學校 Google 帳戶';
    document.getElementById('lockedDesc').textContent = state.student ? '請於左側目錄選擇課題。' : '點擊右上角「登入」即可開始練習並同步進度。';
    return;
  }

  if (state.tab === 'graded' && !isChapterUnlocked(activeQ.ch)) {
    if (window.AlgoIntroEngine) window.AlgoIntroEngine.hide();
    lockedPanel.classList.remove('hidden');
    document.getElementById('lockedTitle').textContent = '課題尚未解鎖';
    document.getElementById('lockedDesc').textContent = getLockReasonText(activeQ.ch);
    return;
  }

  if (window.AlgoIntroEngine) {
    window.AlgoIntroEngine.mountForChapter(activeQ.ch);
  }

  if (state.tab === 'extra') {
    mcqEl.classList.remove('hidden');
    renderExtraQuestion(activeQ);
  } else if (state.tab === 'graded' && activeQ.type === 'debug_quiz') {
    dqEl.classList.remove('hidden');
    renderDebugQuiz(activeQ);
  } else if (state.tab === 'graded' && activeQ.type === 'dryrun') {
    drEl.classList.remove('hidden');
    renderDryRunFindOut(activeQ);
  } else {
    codingEl.classList.remove('hidden');
    renderCodingWorkbench(activeQ);
  }
}

// --- Coding Workbench ---
async function renderCodingWorkbench(q) {
  const isTb = state.tab === 'textbook';
  const passed = isItemPassed(q);
  state.lastPasteBlocked = false;
  resetSilentAudit(q.id, q.starter || '');

  const tbPool = isTb ? getFullTabList() : [];
  const tbIdx = isTb ? tbPool.findIndex((x) => x.id === q.id) : -1;
  const chList = !isTb ? (typeof LEVELS !== 'undefined' ? LEVELS : []).filter((x) => Number(x.ch) === Number(q.ch)) : [];
  const chIdx = !isTb ? chList.findIndex((x) => x.id === q.id) : -1;
  const cleanTitle = isTb
    ? `第 ${tbIdx >= 0 ? tbIdx + 1 : 1} 題 · ${shortenCatalogTitle(q.title)}`
    : `${chIdx >= 0 ? chIdx + 1 : (q.tier || 1)}. ${String(q.title || '').replace(/^程度[一二三四五六1-6][：:]\s*/, '')}`;
  document.getElementById('codeTitle').textContent = cleanTitle;
  document.getElementById('codePrompt').innerHTML = renderPromptHtml(isTb ? (q.taskPrompt || q.concept || '') : (q.prompt || ''));
  syncTierDiffUI(q);
  document.getElementById('codeFilename').textContent = isTb ? 'solution.py' : `${q.lcode || q.id}_${q.tier || 1}.py`;
  document.getElementById('codePassedBadge').classList.toggle('hidden', !passed);
  document.getElementById('codeNextBtn')?.classList.toggle('hidden', !passed);

  const b1 = document.getElementById('codeBadge1');
  const b2 = document.getElementById('codeBadge2');
  const isHard = !isTb && q.diff === 'hard';
  if (isTb) {
    const topicBadge = (typeof getTextbookStructCat === 'function') ? getTextbookStructCat(q) : cleanTopicLabel(q.chapter || '');
    b1.textContent = topicBadge || '程式練習';
    b1.style.background = 'transparent';
    b1.style.color = 'var(--ink-secondary)';
    b2.classList.add('hidden');
    const tbDoneInPool = tbPool.filter((x) => tbState.done[x.id]).length;
    document.getElementById('codeChapterMeta').textContent = `${tbDoneInPool}/${tbPool.length}`;
  } else {
    const les = getLessonByCh(q.ch);
    const st = getChapterStats(q.ch);
    b1.textContent = `+${q.xp || 20} 分`;
    b1.style.background = 'transparent';
    b1.style.color = 'var(--ink-secondary)';
    b2.classList.remove('hidden');
    b2.textContent = isHard ? '進階' : '基礎';
    b2.style.background = 'var(--bg-well)';
    b2.style.color = 'var(--ink-secondary)';
    document.getElementById('codeChapterMeta').textContent = les ? `${les.lcode} ${(typeof LESSON_SHORT_TITLES !== 'undefined' && LESSON_SHORT_TITLES[les.ch]) || shortenCatalogTitle(les.title)} · ${st.done}/${st.total}` : '';
  }

  // Hint button (lock cleanly for hard graded levels)
  const hintBox = document.getElementById('codeHintBox');
  const hintBtn = document.getElementById('hintToggleBtn');
  hintBox.classList.add('hidden');
  hintBtn.classList.remove('is-active');
  if (isHard) {
    hintBtn.disabled = true;
    hintBtn.textContent = '🔒 進階無提示';
  } else {
    hintBtn.disabled = false;
    hintBtn.textContent = '提示';
    document.getElementById('codeHintText').textContent = isTb ? (q.concept || '請參考筆記與預期輸出。') : (q.hint || '暫無提示');
  }

  // Chinese helper chips (index-based safe lookup, immune to single/double quotes)
  const chips = q.zhChips || [];
  document.getElementById('chineseHelperSlot').innerHTML = chips.map((txt, idx) => {
    const label = escapeHtml('"' + txt + '"');
    return `<button type="button" onclick="insertZhChip(${idx})" class="key-chip key-chip-cn">${label}</button>`;
  }).join('');
  syncTierDiffUI(q);

  // Editor value
  const editor = document.getElementById('codeEditor');
  const ansBadge = document.getElementById('editorTeacherBadge');
  if (isTeacherUser() && state.teacherShowAnswer) {
    ansBadge.classList.remove('hidden');
    editor.value = '# 載入老師答案中...';
    updateLineNumbers();
    const res = await fetchTeacherAnswer(isTb ? 'textbook' : 'level', q.id);
    const curQ = getActiveQuestion();
    if (!curQ || curQ.id !== q.id) return;
    if (res && res.status === 'ok' && res.data && res.data.solution) {
      editor.value = res.data.solution;
      markAuditSystemFill(editor.value);
    } else {
      editor.value = q.starter || '';
    }
  } else {
    ansBadge.classList.add('hidden');
    const effStarter = getEffectiveStarter(q);
    const draftId = editorDraftId(q); // v9.17：★ 同 ★★ 各自獨立草稿
    let draft = loadDraft(state.tab, draftId);
    if (draft === null) draft = loadLocalDraft(draftId); // v9.12 fix: 還原本機草稿
    const hasRealDraft = (draft !== null && draft !== undefined && (String(draft).trim().length > 0 || !effStarter));
    const passedCode = (passed && state.passedCode[q.id]) ? state.passedCode[q.id] : null;
    editor.value = hasRealDraft ? draft : (passedCode !== null ? passedCode : effStarter);
    markAuditSystemFill(editor.value, true);
  }
  updateLineNumbers();

  const defaultStdin = isTb ? (q.stdin || '') : ((q.tests && q.tests[0] && q.tests[0].stdin) ? q.tests[0].stdin.trim() : '');
  document.getElementById('stdinInput').value = defaultStdin;
  document.getElementById('stdoutOutput').textContent = '點擊「執行」或「提交批改」檢視結果。';
  document.getElementById('runStatusBadge').classList.add('hidden');

  const diffWrap = document.getElementById('diffWrap');
  if (isTb) {
    diffWrap.classList.remove('hidden');
    document.getElementById('diffActual').textContent = '—';
    document.getElementById('diffExpected').textContent = q.expected || '—';
  } else {
    diffWrap.classList.add('hidden');
  }

  document.getElementById('dryRunCard').classList.toggle('hidden', !state.dryRunVisible);
  document.getElementById('dryRunToggleBtn').classList.toggle('is-cyan', state.dryRunVisible);
  if (state.dryRunVisible) {
    refreshDryRunTrace();
  } else {
    renderDryRunTable();
  }
}

// v9.12 fix: 本機草稿按帳戶分開儲存，並喺重新整理／重新登入後還原
function lsDraftKey(qid) {
  const em = (state.student && state.student.email) ? String(state.student.email).toLowerCase() : '';
  return em ? ('pl_t1_draft_' + em + '_' + qid) : '';
}

function loadLocalDraft(qid) {
  const k = lsDraftKey(qid);
  if (!k) return null;
  try { return localStorage.getItem(k); } catch (e) { return null; }
}

function updateLineNumbers() {
  try {
    const _q = getActiveQuestion();
    const _ed = document.getElementById('codeEditor');
    if (_q && _ed) {
      pushEditorHistory(editorDraftId(_q), _ed.value);
      const _k = lsDraftKey(editorDraftId(_q));
      if (_k && _ed.value && _ed.value.trim() && !(isTeacherUser() && state.teacherShowAnswer)) localStorage.setItem(_k, _ed.value);
    }
  } catch (e) {}
  const editor = document.getElementById('codeEditor');
  const gutter = document.getElementById('lineNumbers');
  if (!editor || !gutter) return;
  const q = getActiveQuestion();
  if (q && !(isTeacherUser() && state.teacherShowAnswer)) {
    saveDraft(state.tab, editorDraftId(q), editor.value);
  }
  const lines = Math.max(1, editor.value.split('\n').length);
  gutter.innerHTML = Array.from({ length: lines }, (_, i) => (i + 1 === _editorErrLine ? `<span class="ln-err">${i + 1}</span>` : String(i + 1))).join('<br>');
}

// v9.13：出錯時喺行號欄用紅色標示出錯行；同學一改程式就會自動清除
let _editorErrLine = 0;
function markEditorErrorLine(text) {
  const m = String(text || '').match(/第\s*(\d+)\s*行/);
  _editorErrLine = m ? Number(m[1]) : 0;
  _lastPyErrorText = String(text || '');
  updateLineNumbers();
}

// v9.13：搵出仲未填寫的「填答案」空位（避免交咗未完成的程式而被扣分）
function findBlankPlaceholderLine(code) {
  const lines = String(code || '').split('\n');
  for (let i = 0; i < lines.length; i++) {
    // 只攔截「程式碼後面仲跟住 #___填答案___」的行（例如 total =  #___填答案___）；
    // 整行都係註解的提示行唔會攔截，同學可以喺下一行自行補寫
    if (/^\s*[^#\s][^#]*#.*填答案/.test(lines[i])) return i + 1;
  }
  return 0;
}


function insertZhChip(idx) {
  const q = getActiveQuestion();
  const chips = (q && Array.isArray(q.zhChips)) ? q.zhChips : [];
  if (idx >= 0 && idx < chips.length) {
    insertCode('"' + String(chips[idx]) + '"');
  }
}

// v9.13：用瀏覽器原生插入，令 Ctrl+Z／Cmd+Z 可以復原 Tab、Enter 縮排及中文字快捷鍵
function editorInsertText(el, text) {
  const s = el.selectionStart || 0;
  const e = el.selectionEnd || 0;
  let ok = false;
  try {
    if (typeof _silentAudit !== 'undefined') _silentAudit._ignoreInputUntil = Date.now() + 250;
    ok = document.queryCommandSupported && document.queryCommandSupported('insertText') && document.execCommand('insertText', false, text);
  } catch (err) { ok = false; }
  if (!ok) {
    el.value = el.value.slice(0, s) + text + el.value.slice(e);
    el.selectionStart = el.selectionEnd = s + text.length;
  }
}

// Shift+Tab：將所選各行（或目前一行）向左移 4 格
function editorOutdent(el) {
  const v = el.value;
  const s = el.selectionStart || 0;
  const e = el.selectionEnd || s;
  const lineStart = v.lastIndexOf('\n', s - 1) + 1;
  let lineEnd = v.indexOf('\n', e > s && v[e - 1] === '\n' ? e - 1 : e);
  if (lineEnd === -1) lineEnd = v.length;
  const block = v.slice(lineStart, lineEnd);
  const out = block.split('\n').map((ln) => ln.replace(/^( {1,4}|\t)/, '')).join('\n');
  if (out === block) return;
  el.setSelectionRange(lineStart, lineEnd);
  editorInsertText(el, out);
  el.setSelectionRange(lineStart, lineStart + out.length);
  markAuditSystemFill(el.value);
  updateLineNumbers();
}

// Backspace：游標前全是空格時，一次刪除一級縮排（4 格）
function editorSmartBackspace(el) {
  const s = el.selectionStart || 0;
  if (s !== el.selectionEnd || s === 0) return false;
  const v = el.value;
  const lineStart = v.lastIndexOf('\n', s - 1) + 1;
  const before = v.slice(lineStart, s);
  if (!before.length || /[^ ]/.test(before)) return false;
  const cut = before.length % 4 === 0 ? 4 : before.length % 4;
  el.setSelectionRange(s - cut, s);
  editorInsertText(el, '');
  markAuditSystemFill(el.value);
  return true;
}

function insertCode(str) {
  const editor = document.getElementById('codeEditor');
  if (!editor) return;
  editor.focus();
  editorInsertText(editor, str);
  _silentAudit.keystrokes += Math.max(1, String(str || '').length);
  markAuditSystemFill(editor.value);
  updateLineNumbers();
}

function toggleHint() {
  const box = document.getElementById('codeHintBox');
  const btn = document.getElementById('hintToggleBtn');
  if (btn.disabled) return;
  const hidden = box.classList.toggle('hidden');
  btn.classList.toggle('is-active', !hidden);
  if (!hidden && window.MascotOEI) window.MascotOEI.react('hint');
}

const _editorUndoMap = {};

function pushEditorHistory(qid, val) {
  if (!qid) return;
  if (!_editorUndoMap[qid]) _editorUndoMap[qid] = [];
  const stack = _editorUndoMap[qid];
  if (stack.length && stack[stack.length - 1] === val) return;
  stack.push(val);
  if (stack.length > 40) stack.shift();
}

function undoCode() {
  const q = getActiveQuestion();
  const editor = document.getElementById('codeEditor');
  if (!q || !editor) return;
  const stack = _editorUndoMap[editorDraftId(q)] || [];
  while (stack.length > 1 && stack[stack.length - 1] === editor.value) {
    stack.pop();
  }
  if (stack.length > 0 && stack[stack.length - 1] !== editor.value) {
    const prev = stack.pop();
    editor.value = prev;
    markAuditSystemFill(editor.value);
    updateLineNumbers();
    saveDraft(state.tab, editorDraftId(q), prev); // v9.12 fix: scope 要同 loadDraft 一致
    showToast('已復原上一步程式碼');
  } else {
    showToast('目前沒有可復原的紀錄', true);
  }
}

function resetCode() {
  const q = getActiveQuestion();
  if (!q) return;
  const editor = document.getElementById('codeEditor');
  const curVal = editor ? (editor.value || '') : '';
  const starterVal = getEffectiveStarter(q);
  if (curVal.trim() && curVal.trim() !== starterVal.trim()) {
    if (!window.confirm('確定要重設成初始程式碼嗎？\n（如不小心按錯，重設後仍可按「↶ 復原」救回）')) {
      return;
    }
    pushEditorHistory(editorDraftId(q), curVal);
  }
  clearDraft(state.tab, editorDraftId(q));
  try { const _k = lsDraftKey(editorDraftId(q)); if (_k) localStorage.removeItem(_k); } catch (e) {}
  if (editor) {
    editor.value = starterVal;
    markAuditSystemFill(editor.value);
    updateLineNumbers();
  }
  showToast('已重設程式碼（按「↶ 復原」可救回）');
}

// --- Upgraded Interactive Dry-Run ---
function stopDryRunAuto() {
  if (liveTrace.timer) {
    clearInterval(liveTrace.timer);
    liveTrace.timer = null;
  }
  const btn = document.getElementById('dryRunAutoBtn');
  if (btn) btn.textContent = '▶ 自動';
}

async function refreshDryRunTrace() {
  stopDryRunAuto();
  const code = document.getElementById('codeEditor')?.value || '';
  const stdin = document.getElementById('stdinInput')?.value || '';
  const tbody = document.getElementById('dryRunRows');
  const lineBox = document.getElementById('dryRunLinePreview');
  if (tbody) tbody.innerHTML = '<tr><td colspan="2" class="py-2 text-center" style="color: var(--ink-muted);">正在追蹤變量變化...</td></tr>';
  if (lineBox) lineBox.textContent = '載入追蹤中...';

  const res = await runLiveTrace(code, stdin);
  liveTrace.codeLines = code.split('\n');
  liveTrace.steps = res.steps || [];
  liveTrace.idx = 0;
  liveTrace.error = res.error || '';
  renderDryRunTable();
}

async function toggleDryRun() {
  state.dryRunVisible = !state.dryRunVisible;
  document.getElementById('dryRunCard').classList.toggle('hidden', !state.dryRunVisible);
  document.getElementById('dryRunToggleBtn').classList.toggle('is-cyan', state.dryRunVisible);
  if (state.dryRunVisible) {
    if (window.MascotOEI) window.MascotOEI.react('dry_run');
    await refreshDryRunTrace();
  } else {
    stopDryRunAuto();
  }
}

function stepDryRun(dir) {
  stopDryRunAuto();
  if (!liveTrace.steps.length) return;
  liveTrace.idx = Math.max(0, Math.min(liveTrace.steps.length - 1, liveTrace.idx + dir));
  renderDryRunTable();
}

function toggleDryRunAuto() {
  const btn = document.getElementById('dryRunAutoBtn');
  if (liveTrace.timer) {
    stopDryRunAuto();
    return;
  }
  if (!liveTrace.steps.length) return;
  if (liveTrace.idx >= liveTrace.steps.length - 1) liveTrace.idx = 0;
  if (btn) btn.textContent = '⏸ 暫停';
  renderDryRunTable();
  liveTrace.timer = setInterval(() => {
    if (liveTrace.idx >= liveTrace.steps.length - 1) {
      stopDryRunAuto();
      return;
    }
    liveTrace.idx += 1;
    renderDryRunTable();
  }, 750);
}

function renderDryRunTable() {
  const tbody = document.getElementById('dryRunRows');
  const stepBadge = document.getElementById('dryRunStepCounter');
  const lineBox = document.getElementById('dryRunLinePreview');
  const outNote = document.getElementById('dryRunOutNote');
  if (!tbody) return;

  if (liveTrace.error && !liveTrace.steps.length) {
    if (stepBadge) stepBadge.textContent = '錯誤';
    if (lineBox) lineBox.textContent = liveTrace.error;
    tbody.innerHTML = '';
    if (outNote) outNote.textContent = '';
    return;
  }

  if (!liveTrace.steps.length) {
    if (stepBadge) stepBadge.textContent = '0 / 0';
    if (lineBox) lineBox.textContent = '點擊「空運行」或「重跑」開始追蹤';
    tbody.innerHTML = '<tr><td colspan="2" class="py-2 text-center" style="color: var(--ink-muted);">尚無追蹤步驟</td></tr>';
    if (outNote) outNote.textContent = '';
    return;
  }

  const st = liveTrace.steps[liveTrace.idx] || liveTrace.steps[0];
  const codeText = (liveTrace.codeLines[st.line - 1] || '').trim();
  if (stepBadge) stepBadge.textContent = `步驟 ${liveTrace.idx + 1} / ${liveTrace.steps.length}`;
  if (lineBox) {
    const tag = st.event === 'return' ? '結束' : `第 ${st.line} 行`;
    lineBox.textContent = `${tag} ▶ ${codeText || '（程式結束）'}`;
  }
  if (outNote) {
    outNote.textContent = st.out ? `目前輸出：${st.out.replace(/\n/g, ' | ')}` : '目前輸出：（未輸出）';
  }

  const entries = Object.entries(st.vars || {});
  if (!entries.length) {
    tbody.innerHTML = '<tr><td colspan="2" class="py-2 text-center" style="color: var(--ink-muted);">此行尚未建立變量（按「下一步」查看賦值結果）</td></tr>';
    return;
  }

  tbody.innerHTML = entries.map(([k, v]) => `
    <tr class="hairline-b">
      <td class="py-1.5 pr-3 font-semibold" style="color: var(--ink-primary);">${escapeHtml(k)}</td>
      <td class="py-1.5 font-semibold" style="color: var(--accent-cyan-ink);">${escapeHtml(typeof v === 'object' ? JSON.stringify(v) : String(v))}</td>
    </tr>
  `).join('');
}

// --- Run & Submit ---
// v9.13：手機／iPad 直向時，執行後自動捲動到「執行輸出」
function revealOutputOnMobile(el) {
  try {
    if (!el || window.innerWidth >= 1024) return;
    const r = el.getBoundingClientRect();
    if (r.top < 60 || r.bottom > window.innerHeight - 80) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  } catch (e) {}
}

async function runCode(isSubmit) {
  const q = getActiveQuestion();
  if (!q) return;
  const isTb = state.tab === 'textbook';
  const code = document.getElementById('codeEditor').value;
  const stdinVal = document.getElementById('stdinInput').value;
  const outEl = document.getElementById('stdoutOutput');
  const badge = document.getElementById('runStatusBadge');

  const setBadge = (text, tone) => {
    badge.textContent = text;
    badge.classList.remove('hidden');
    if (tone === 'ok') { badge.style.background = 'var(--accent-mint-soft)'; badge.style.color = 'var(--accent-mint-ink)'; }
    else if (tone === 'err') { badge.style.background = 'var(--accent-err-soft)'; badge.style.color = 'var(--accent-err)'; }
    else { badge.style.background = 'var(--accent-cyan-soft)'; badge.style.color = 'var(--accent-cyan-ink)'; }
  };

  if (!code.trim()) {
    outEl.textContent = '請先輸入 Python 程式碼。';
    setBadge('空白', 'err');
    playError();
    return;
  }

  const blankLn = findBlankPlaceholderLine(code);
  if (blankLn) {
    outEl.textContent = `第 ${blankLn} 行仲有「填答案」空位未完成。\n請先把該行的 #_____填答案_____ 換成你的程式碼，再${isSubmit ? '提交' : '執行'}。`;
    setBadge('未完成', 'err');
    markEditorErrorLine(`第 ${blankLn} 行`);
    playError();
    if (window.MascotOEI) window.MascotOEI.react('alert', `第 ${blankLn} 行仲未填好呀！`);
    revealOutputOnMobile(outEl);
    return;
  }

  // Ensure Pyodide is initialized before AST & execution
  if (!state.pyodide) {
    outEl.textContent = '首次載入 Python 3 引擎中，請稍候數秒...';
    setBadge('載入引擎', 'info');
    await initPyodideEngine();
  }

  const astRes = checkCodeAst(code, isTb ? [] : (q.forbiddenCalls || []));
  if (astRes.syntax_error) {
    outEl.textContent = formatBilingualPyError(astRes.syntax_error);
    setBadge('語法錯誤', 'err');
    markEditorErrorLine(astRes.syntax_error);
    playError();
    if (window.MascotOEI) window.MascotOEI.react('alert', '有語法錯誤！睇下紅色標示嗰一行。');
    revealOutputOnMobile(outEl);
    return;
  }
  if (astRes.issues.length > 0) {
    outEl.textContent = 'AST 標準語法攔截：\n' + astRes.issues.join('\n');
    setBadge('語法攔截', 'err');
    playError();
    if (window.MascotOEI) window.MascotOEI.react('ast_warn');
    return;
  }

  if (!isSubmit) {
    outEl.textContent = '執行中...';
    setBadge('執行中', 'info');
    if (window.MascotOEI) window.MascotOEI.react('run', '全速執行你嘅 Python 程式中，請稍候...', 8000);
    const res = await runPythonCode(code, stdinVal, isTb ? '' : (q.checkFile || ''));
    outEl.textContent = res.ok ? (res.output || '（執行成功，無輸出）') : `執行錯誤：\n${formatBilingualPyError(res.error)}`;
    setBadge(res.ok ? '執行完成' : '執行錯誤', res.ok ? 'info' : 'err');
    markEditorErrorLine(res.ok ? '' : res.error);
    revealOutputOnMobile(outEl);
    if (isTb) {
      document.getElementById('diffActual').textContent = res.ok ? res.output : res.error;
    }
    if (state.dryRunVisible) refreshDryRunTrace();
    if (res.ok) {
      playTone(520, 0.05);
      if (window.MascotOEI) window.MascotOEI.react('run_ok');
    } else {
      playError();
      if (window.MascotOEI) window.MascotOEI.react('alert', '程式執行出錯，睇下錯誤訊息再改改！');
    }
    return;
  }

  state.attempts[q.id] = (state.attempts[q.id] || 0) + 1;
  outEl.textContent = '正在執行測試並連線雲端批改...';
  setBadge('批改中', 'info');
  if (window.MascotOEI) window.MascotOEI.react('run', '全速跑測試同連線雲端批改中，請稍候...', 12000);

  const submitBtn = document.getElementById('submitCodeBtn');
  if (submitBtn) submitBtn.disabled = true;
  try {
  if (isTb) {
    const res = await runPythonCode(code, q.stdin || '');
    outEl.textContent = res.ok ? (res.output || '（無輸出）') : `執行錯誤：\n${formatBilingualPyError(res.error)}`;
    document.getElementById('diffActual').textContent = res.ok ? res.output : res.error;

    const tbFlags = [...(astRes.ai_flags || [])];
    if (state.lastPasteBlocked) tbFlags.push('曾嘗試貼上');
    const tbAll = (typeof TEXTBOOK_EXAMPLES !== 'undefined' && Array.isArray(TEXTBOOK_EXAMPLES)) ? TEXTBOOK_EXAMPLES : [];
    const tbDoneNow = Object.keys(tbState.done || {}).length;
    const cloudRes = await callCloudGrader({
      action: 'grade',
      kind: 'textbook',
      id: q.id,
      lesson: q.chapter || '',
      tier: '課本例題',
      attempts: state.attempts[q.id] || 1,
      aiFlags: tbFlags,
      practiceMeta: {
        sourceTab: '課本例題',
        unit: q.chapter || '',
        hierCode: q.book || '',
        qType: q.sourceTag || '課本例題',
        difficulty: '',
        ability: q.concept || '',
        progressPct: tbAll.length ? Math.round((tbDoneNow / tbAll.length) * 100) + '%' : ''
      },
      code: code.slice(0, 20000), // v9.14：伺服器會重新執行完整程式碼
      output: res.ok ? res.output : '',
      hasError: !res.ok
    });
    state.lastPasteBlocked = false;
    applyAuthoritativeGradeResult(cloudRes);
    if (cloudRes && cloudRes.status === 'ok' && cloudRes.passed) {
      tbState.done[q.id] = true;
      state.passedCode[q.id] = code;
    }
    if (getActiveQuestion()?.id !== q.id) {
      refreshPracticeBadgesOnly();
      return;
    }
    markEditorErrorLine(res.ok ? '' : res.error);
    revealOutputOnMobile(outEl);
    if (!cloudRes || cloudRes.status !== 'ok') {
      setBadge('連線異常', 'err');
      outEl.textContent = (cloudRes && cloudRes.message) || '雲端批改失敗，請稍後再試。';
      if (cloudRes && cloudRes.message) showToast(cloudRes.message, true);
      playError();
      if (window.MascotOEI) window.MascotOEI.react('alert', (cloudRes && cloudRes.message) || '雲端連線異常，請稍後再試。');
      return;
    }
    if (cloudRes.passed) {
      tbState.done[q.id] = true;
      state.passedCode[q.id] = code;
      setBadge('✓ 已過關', 'ok');
      document.getElementById('codePassedBadge').classList.remove('hidden');
      playSuccess();
      document.getElementById('codeNextBtn')?.classList.remove('hidden');
      if (window.MascotOEI) window.MascotOEI.react('pass');
      refreshPracticeBadgesOnly();
    } else {
      setBadge(cloudRes.hardcoded ? '直接輸出答案' : '輸出未符合', 'err');
      if (cloudRes.hardcoded) outEl.textContent = cloudRes.message;
      else if (cloudRes.actual !== undefined && cloudRes.actual !== '' && cloudRes.actual !== (res.ok ? res.output : res.error)) {
        document.getElementById('diffActual').textContent = cloudRes.actual;
      }
      if (cloudRes.message) showToast(cloudRes.message, true);
      playError();
      if (window.MascotOEI) window.MascotOEI.react('wrong');
    }
  } else {
    const tests = q.tests || [];
    const batch = (typeof runPythonBatchTests === 'function')
      ? await runPythonBatchTests(code, tests, q.checkFile || '')
      : { outputs: [], errors: [] };
    const outputs = batch.outputs || [];
    const errors = batch.errors || [];
    const flags = [...(astRes.ai_flags || [])];
    if (state.lastPasteBlocked) flags.push('曾嘗試貼上');

    const beforeCleared = getChapterStats(q.ch).cleared;
    const cloudRes = await callCloudGrader({
      action: 'grade',
      kind: 'level_py',
      id: q.id,
      lesson: q.lcode || '',
      tier: q.typeLabel || '',
      attempts: state.attempts[q.id] || 1,
      aiFlags: flags,
      code: code.slice(0, 20000), // v9.14：伺服器會重新執行完整程式碼
      outputs,
      errors
    });
    state.lastPasteBlocked = false;
    applyAuthoritativeGradeResult(cloudRes);
    if (cloudRes && cloudRes.status === 'ok' && cloudRes.passed) {
      state.completed[q.id] = true;
      state.passedCode[q.id] = code;
    }
    if (getActiveQuestion()?.id !== q.id) {
      refreshPracticeBadgesOnly();
      if (cloudRes && cloudRes.status === 'ok' && cloudRes.passed) handleGradedLessonClearCheck(q, beforeCleared);
      return;
    }
    const srvErr = (cloudRes && Array.isArray(cloudRes.details)) ? (cloudRes.details.find((x) => x.err) || {}).actual : '';
    markEditorErrorLine(srvErr || errors.find(Boolean) || '');
    if (cloudRes && cloudRes.hardcoded) {
      outEl.textContent = cloudRes.message || '請用程式計算出結果，唔好直接 print 答案。';
      setBadge('直接輸出答案', 'err');
      playError();
      if (window.MascotOEI) window.MascotOEI.react('alert', '要用程式計出答案呀，唔好直接 print！');
      return;
    }
    revealOutputOnMobile(outEl);
    if (!cloudRes || cloudRes.status !== 'ok') {
      setBadge('連線異常', 'err');
      outEl.textContent = (cloudRes && cloudRes.message) || '雲端批改失敗';
      playError();
      if (window.MascotOEI) window.MascotOEI.react('alert', (cloudRes && cloudRes.message) || '雲端連線異常，請稍後再試。');
      return;
    }
    outEl.textContent = (cloudRes.details || []).map((d) => {
      const tObj = tests[(d.idx || 1) - 1] || {};
      const rawIn = String(tObj.stdin || '').trim();
      const inDisp = rawIn ? rawIn.split('\n').join(' , ') : '（無輸入）';
      const hasErr = d.err !== undefined ? Boolean(d.err) : Boolean(errors[(d.idx || 1) - 1]);
      const actDisp = hasErr ? formatBilingualPyError(d.actual) : (d.actual || '（無輸出）');
      return `測試 #${d.idx}: ${d.ok ? 'PASS ✓' : 'FAIL ✗'}\n  測試輸入: ${inDisp}\n  實際輸出: ${actDisp}`;
    }).join('\n\n');

    if (cloudRes.passed) {
      state.completed[q.id] = true;
      state.passedCode[q.id] = code;
      setBadge('✓ 已過關', 'ok');
      document.getElementById('codePassedBadge').classList.remove('hidden');
      playSuccess();
      document.getElementById('codeNextBtn')?.classList.remove('hidden');
      refreshPracticeBadgesOnly();
      handleGradedLessonClearCheck(q, beforeCleared);
    } else {
      setBadge('輸出未符合', 'err');
      playError();
      if (window.MascotOEI) window.MascotOEI.react('wrong');
    }
  }
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
}

// --- Tier 5 Debug Quiz (Unified Single View — No A/B Tabs) ---
let _dqBusy = false;
let _dqHasPartB = false;

async function renderDebugQuiz(q) {
  _dqBusy = false;
  state.selectedMcq = null;
  state.selectedMcqB = null;
  _dqHasPartB = Boolean(Array.isArray(q.compareMcqOptions) && q.compareMcqOptions.length > 0);

  const dqChIdx = (typeof LEVELS !== 'undefined' ? LEVELS : []).filter((x) => Number(x.ch) === Number(q.ch)).findIndex((x) => x.id === q.id);
  document.getElementById('dqTitle').textContent = `${dqChIdx >= 0 ? dqChIdx + 1 : (q.tier || 5)}. ${q.title || '空運行與算法分析'}`;
  document.getElementById('dqPassedBadge').classList.toggle('hidden', !state.completed[q.id]);
  document.getElementById('dqNextBtn')?.classList.toggle('hidden', !state.completed[q.id]);

  // Clean prompt text (strip any legacy "【甲部】"/"【乙部】" markers if desired, keep readable)
  document.getElementById('dqPromptA').textContent = q.debugPrompt || '';
  document.getElementById('dqStemA').textContent = q.mcqQuestion || '請選出最準確的答案：';

  const secB = document.getElementById('dqSecB');
  if (secB) secB.classList.toggle('hidden', !_dqHasPartB);
  if (_dqHasPartB) {
    document.getElementById('dqPromptB').textContent = q.comparePrompt || '';
    document.getElementById('dqStemB').textContent = q.compareMcqStem || '請選出最準確的算法比較答案：';
  }

  let teachAns = null;
  if (isTeacherUser() && state.teacherShowAnswer) {
    const res = await fetchTeacherAnswer('level', q.id);
    const curQ = getActiveQuestion();
    if (!curQ || curQ.id !== q.id) return;
    if (res && res.status === 'ok') teachAns = res.data;
  }

  const letters = ['A', 'B', 'C', 'D'];
  document.getElementById('dqOptsA').innerHTML = (q.mcqOptions || []).map((opt, idx) => {
    const isCorr = teachAns && Number(teachAns.mcqCorrect) === idx;
    return `<button type="button" class="mcq-opt ${isCorr ? 'is-correct' : ''}" onclick="chooseDqOpt('A', ${idx}, this)">
      <span class="w-7 h-7 rounded-full t-mono font-bold inline-flex items-center justify-center shrink-0" style="background: var(--bg-well);">${letters[idx]}</span>
      <span>${escapeHtml(opt)}</span>
    </button>`;
  }).join('');

  if (_dqHasPartB) {
    document.getElementById('dqOptsB').innerHTML = (q.compareMcqOptions || []).map((opt, idx) => {
      const isCorr = teachAns && Number(teachAns.compareMcqCorrect) === idx;
      return `<button type="button" class="mcq-opt ${isCorr ? 'is-correct' : ''}" onclick="chooseDqOpt('B', ${idx}, this)">
        <span class="w-7 h-7 rounded-full t-mono font-bold inline-flex items-center justify-center shrink-0" style="background: var(--bg-well);">${letters[idx]}</span>
        <span>${escapeHtml(opt)}</span>
      </button>`;
    }).join('');
  }

  const btn = document.getElementById('dqSubmitBtn');
  if (btn) { btn.disabled = false; const sp = btn.querySelector('span'); if (sp) sp.textContent = '提交批改'; }
  document.getElementById('dqFeedback').classList.add('hidden');
}

function chooseDqOpt(part, idx, btn) {
  if (part === 'A') state.selectedMcq = idx;
  else state.selectedMcqB = idx;
  const wrap = document.getElementById(part === 'A' ? 'dqOptsA' : 'dqOptsB');
  wrap.querySelectorAll('.mcq-opt').forEach((b) => b.classList.remove('is-selected'));
  btn.classList.add('is-selected');
}

async function submitDqUnified() {
  if (_dqBusy) return;
  const q = getActiveQuestion();
  if (!q) return;

  if (state.selectedMcq === null) { showToast('請先選擇答案', true); return; }
  if (_dqHasPartB && state.selectedMcqB === null) { showToast('請完成下方第二題選項再提交', true); return; }

  const btn = document.getElementById('dqSubmitBtn');
  const fb = document.getElementById('dqFeedback');
  _dqBusy = true;
  if (btn) { btn.disabled = true; const sp = btn.querySelector('span'); if (sp) sp.textContent = '核對中...'; }
  fb.classList.remove('hidden');
  fb.style.background = 'var(--accent-cyan-soft)';
  fb.style.color = 'var(--accent-cyan-ink)';
  fb.textContent = '正在雲端核對答案...';
  if (window.MascotOEI) window.MascotOEI.react('run', '奔跑傳送答案去雲端核對中...', 10000);

  state.attempts[q.id] = (state.attempts[q.id] || 0) + 1;
  const beforeCleared = getChapterStats(q.ch).cleared;

  try {
    // Try unified GAS v8 'BOTH' endpoint first; seamlessly fall back to GAS v6 A->B if needed
    let res = await callCloudGrader({
      action: 'grade',
      kind: 'level_debug_quiz',
      part: 'BOTH',
      id: q.id,
      lesson: q.lcode || '',
      tier: q.typeLabel || '',
      attempts: state.attempts[q.id] || 1,
      selectedMcq: state.selectedMcq,
      selectedMcqA: state.selectedMcq,
      selectedMcqB: state.selectedMcqB
    });

    // Backward-compatibility: if older GAS v6 handled 'BOTH' as 'A' only, submit B automatically when A passes
    if (res && res.status === 'ok' && res.part === 'A' && res.passed && _dqHasPartB) {
      const resB = await callCloudGrader({
        action: 'grade',
        kind: 'level_debug_quiz',
        part: 'B',
        id: q.id,
        lesson: q.lcode || '',
        tier: q.typeLabel || '',
        selectedMcq: state.selectedMcqB
      });
      res = { ...resB, debugAns: res.debugAns, okA: true, okB: Boolean(resB && resB.passed) };
    }

    applyAuthoritativeGradeResult(res);
    if (res && res.status === 'ok' && res.passed) {
      state.completed[q.id] = true;
    }
    if (getActiveQuestion()?.id !== q.id) {
      refreshPracticeBadgesOnly();
      if (res && res.status === 'ok' && res.passed) handleGradedLessonClearCheck(q, beforeCleared);
      return;
    }

    if (res && res.status === 'ok' && res.passed) {
      document.getElementById('dqPassedBadge').classList.remove('hidden');
      document.getElementById('dqNextBtn')?.classList.remove('hidden');
      const notes = [res.debugAns, res.compareAns].filter(Boolean).join('\n');
      fb.style.background = 'var(--accent-mint-soft)';
      fb.style.color = 'var(--accent-mint-ink)';
      fb.textContent = '✓ 完全答對！已過關並同步進度。' + (notes ? `\n\n參考解析：\n${notes}` : '');
      playSuccess();
      refreshPracticeBadgesOnly();
      handleGradedLessonClearCheck(q, beforeCleared);
    } else {
      playError();
      if (window.MascotOEI) window.MascotOEI.react('wrong');
      fb.style.background = 'var(--accent-err-soft)';
      fb.style.color = 'var(--accent-err)';
      let hintMsg = (res && res.message) || '答案未完全正確，請再追蹤程式碼。';
      if (res && res.part === 'BOTH') {
        if (res.okA && !res.okB) hintMsg = '第一部分答對，但第二部分選項未正確，請再比較算法差異！';
        else if (!res.okA && res.okB) hintMsg = '第二部分答對，但第一部分選項未正確，請再追蹤程式碼！';
      }
      fb.textContent = hintMsg;
    }
  } finally {
    _dqBusy = false;
    if (btn) { btn.disabled = false; const sp = btn.querySelector('span'); if (sp) sp.textContent = '提交批改'; }
  }
}

// --- Tier 6 Dry-Run Find-Output ---
let _drBusy = false;

async function renderDryRunFindOut(q) {
  _drBusy = false;
  resetSilentAudit(q.id, '');
  const drChIdx = (typeof LEVELS !== 'undefined' ? LEVELS : []).filter((x) => Number(x.ch) === Number(q.ch)).findIndex((x) => x.id === q.id);
  document.getElementById('drTitle').textContent = `${drChIdx >= 0 ? drChIdx + 1 : (q.tier || 6)}. ${q.title || '空運行找輸出'}`;
  document.getElementById('drPassedBadge').classList.toggle('hidden', !state.completed[q.id]);
  document.getElementById('drNextBtn')?.classList.toggle('hidden', !state.completed[q.id]);
  document.getElementById('drPrompt').textContent = q.prompt || '請追蹤以下程式碼並輸入準確輸出：';
  document.getElementById('drCodeView').textContent = q.code || '';
  document.getElementById('drFeedback').classList.add('hidden');
  const btn = document.getElementById('drSubmitBtn');
  if (btn) { btn.disabled = false; const sp = btn.querySelector('span'); if (sp) sp.textContent = '提交核對'; }
  const inp = document.getElementById('drAnsInput');
  if (isTeacherUser() && state.teacherShowAnswer) {
    const res = await fetchTeacherAnswer('level', q.id);
    const curQ = getActiveQuestion();
    if (!curQ || curQ.id !== q.id) return;
    inp.value = (res && res.status === 'ok' && res.data && res.data.answer) ? res.data.answer : '';
    markAuditSystemFill(inp.value);
  } else {
    inp.value = loadDraft('dr', q.id) || '';
    markAuditSystemFill(inp.value, true);
  }
}

async function submitDryRunFindOut() {
  if (_drBusy) return;
  const q = getActiveQuestion();
  if (!q) return;
  const val = (document.getElementById('drAnsInput').value || '').trim();
  if (!val) { showToast('請先輸入預期輸出', true); return; }

  const btn = document.getElementById('drSubmitBtn');
  const fb = document.getElementById('drFeedback');
  _drBusy = true;
  if (btn) { btn.disabled = true; const sp = btn.querySelector('span'); if (sp) sp.textContent = '核對中...'; }
  fb.classList.remove('hidden');
  fb.style.background = 'var(--accent-cyan-soft)';
  fb.style.color = 'var(--accent-cyan-ink)';
  fb.textContent = '正在雲端核對輸出...';
  if (window.MascotOEI) window.MascotOEI.react('run', '全速核對你嘅空運行輸出中...', 10000);

  state.attempts[q.id] = (state.attempts[q.id] || 0) + 1;
  const beforeCleared = getChapterStats(q.ch).cleared;

  try {
    const res = await callCloudGrader({
      action: 'grade',
      kind: 'level_dryrun',
      id: q.id,
      lesson: q.lcode || '',
      tier: q.typeLabel || '',
      attempts: state.attempts[q.id] || 1,
      userAns: val
    });
    applyAuthoritativeGradeResult(res);
    if (res && res.status === 'ok' && res.passed) {
      state.completed[q.id] = true;
    }
    if (getActiveQuestion()?.id !== q.id) {
      refreshPracticeBadgesOnly();
      if (res && res.status === 'ok' && res.passed) handleGradedLessonClearCheck(q, beforeCleared);
      return;
    }
    if (res && res.status === 'ok' && res.passed) {
      document.getElementById('drPassedBadge').classList.remove('hidden');
      document.getElementById('drNextBtn')?.classList.remove('hidden');
      fb.style.background = 'var(--accent-mint-soft)';
      fb.style.color = 'var(--accent-mint-ink)';
      fb.textContent = '✓ 空運行輸出完全正確！' + (res.explain ? ' ' + res.explain : '');
      playSuccess();
      refreshPracticeBadgesOnly();
      handleGradedLessonClearCheck(q, beforeCleared);
    } else {
      fb.style.background = 'var(--accent-err-soft)';
      fb.style.color = 'var(--accent-err)';
      fb.textContent = (res && res.message) || '輸出未完全相符，請再逐行檢查。';
      playError();
      if (window.MascotOEI) window.MascotOEI.react('wrong');
    }
  } finally {
    _drBusy = false;
    if (btn) { btn.disabled = false; const sp = btn.querySelector('span'); if (sp) sp.textContent = '提交核對'; }
  }
}

// --- Extra Practice Workbench ---
async function renderExtraQuestion(q) {
  resetSilentAudit(q.id, '');
  state.selectedExtraOpt = '';
  const passed = Boolean(practiceState.done[q.id]);
  const showTeach = isTeacherUser() && state.teacherShowAnswer;

  const subItems = getVisiblePracticeBank().filter((x) => x.subCode === q.subCode);
  const subIdx = subItems.findIndex((x) => x.id === q.id);
  const subDone = subItems.filter((x) => practiceState.done[x.id]).length;
  document.getElementById('mcqCode').textContent = `第 ${subIdx >= 0 ? subIdx + 1 : 1} 題`;
  document.getElementById('mcqPassedBadge').classList.toggle('hidden', !passed);
  document.getElementById('mcqSubMeta').textContent = `${q.subTitle ? shortenCatalogTitle(q.subTitle) : (q.subCode || '')} · ${subDone}/${subItems.length}`;

  document.getElementById('mcqStemWrap').innerHTML = renderPracticeMd(q.stem || '');

  let teachAns = null;
  const expBox = document.getElementById('mcqExplanationBox');
  if (showTeach) {
    const res = await fetchTeacherAnswer('practice', q.id);
    const curQ = getActiveQuestion();
    if (!curQ || curQ.id !== q.id) return;
    if (res && res.status === 'ok' && res.data) {
      teachAns = res.data;
      document.getElementById('mcqExplanationText').innerHTML = renderPracticeMd(teachAns.explain || teachAns.expected || '');
      expBox.classList.remove('hidden');
    } else {
      expBox.classList.add('hidden');
    }
  } else {
    expBox.classList.add('hidden');
  }

  const grid = document.getElementById('mcqOptionsGrid');
  const shortWrap = document.getElementById('extraShortWrap');
  const shortInp = document.getElementById('extraShortInput');
  document.getElementById('mcqFeedback').classList.add('hidden');

  if (q.mode === 'mcq') {
    shortWrap.classList.add('hidden');
    grid.classList.remove('hidden');
    const isShort = Array.isArray(q.options) && q.options.every((o) => String(o || '').length <= 32 && !String(o || '').includes('\n'));
    grid.className = isShort ? 'grid grid-cols-1 sm:grid-cols-2 gap-3' : 'grid grid-cols-1 gap-2.5';
    const letters = ['A', 'B', 'C', 'D'];
    grid.innerHTML = (q.options || []).map((opt, idx) => {
      const L = letters[idx];
      const isCorr = teachAns && String(teachAns.ans || '').toUpperCase() === L;
      const badgeHtml = isCorr ? '<span class="ml-auto t-mono px-2.5 py-0.5 rounded-full font-bold shrink-0" style="background: var(--accent-mint); color: #111111;">✓ 正確答案</span>' : '';
      return `
        <button type="button" data-eopt="${L}" class="mcq-opt ${isCorr ? 'is-correct' : ''}" onclick="chooseExtraMcq('${L}', this)">
          <span class="w-7 h-7 rounded-full t-mono font-bold inline-flex items-center justify-center shrink-0" style="background: var(--bg-well); color: var(--ink-primary);">${L}</span>
          <div class="flex-1 min-w-0">${renderPracticeMd(opt)}</div>
          ${badgeHtml}
        </button>
      `;
    }).join('');
  } else {
    grid.classList.add('hidden');
    shortWrap.classList.remove('hidden');
    shortInp.value = (showTeach && teachAns) ? (teachAns.expected || teachAns.ans || '') : '';
    markAuditSystemFill(shortInp.value);
  }
}

function chooseExtraMcq(letter, btn) {
  state.selectedExtraOpt = letter;
  document.querySelectorAll('#mcqOptionsGrid .mcq-opt').forEach((b) => b.classList.remove('is-selected'));
  btn.classList.add('is-selected');
}

async function submitExtraAnswer() {
  if (state.extraBusy) return;
  const q = getActiveQuestion();
  if (!q) return;
  const fb = document.getElementById('mcqFeedback');
  let payload = null;

  if (q.mode === 'mcq') {
    if (!state.selectedExtraOpt) { showToast('請先選擇一個答案', true); return; }
    payload = { action: 'grade', kind: 'practice_mcq', id: q.id, selected: state.selectedExtraOpt };
  } else {
    const val = (document.getElementById('extraShortInput').value || '').trim();
    if (!val) { showToast('請先輸入答案', true); return; }
    payload = { action: 'grade', kind: q.mode === 'output' ? 'practice_output' : 'practice_short', id: q.id, userAns: val };
  }

  state.extraBusy = true;
  fb.classList.remove('hidden');
  fb.style.background = 'var(--accent-cyan-soft)';
  fb.style.color = 'var(--accent-cyan-ink)';
  fb.textContent = '雲端批改中...';
  if (window.MascotOEI) window.MascotOEI.react('run', '全速批改你嘅答案中，請稍候...', 10000);

  practiceState.attempts[q.id] = (practiceState.attempts[q.id] || 0) + 1;
  const prVisAll = getVisiblePracticeBank();
  const prDoneNow = Object.keys(practiceState.done || {}).length;
  try {
    const res = await callCloudGrader({
      ...payload,
      lesson: `${q.subCode || ''} ${q.subTitle || ''}`,
      tier: '額外操練',
      attempts: practiceState.attempts[q.id] || 1,
      practiceMeta: {
        sourceTab: '額外操練',
        unit: q.catTitle || q.catLabel || '',
        hierCode: q.subCode || '',
        qType: q.mode || 'mcq',
        difficulty: q.diff || '',
        ability: q.skill || '',
        progressPct: prVisAll.length ? Math.round((prDoneNow / prVisAll.length) * 100) + '%' : ''
      }
    });
    applyAuthoritativeGradeResult(res);
    if (res && res.status === 'ok' && res.passed) {
      practiceState.done[q.id] = true;
    }
    if (getActiveQuestion()?.id !== q.id) {
      refreshPracticeBadgesOnly();
      return;
    }
    if (!res || res.status !== 'ok') {
      fb.style.background = 'var(--accent-err-soft)';
      fb.style.color = 'var(--accent-err)';
      fb.textContent = (res && res.message) || '雲端批改失敗';
      playError();
      if (window.MascotOEI) window.MascotOEI.react('alert', (res && res.message) || '連線出咗少少問題，請再試一次。');
      return;
    }
    if (res.passed) {
      fb.style.background = 'var(--accent-mint-soft)';
      fb.style.color = 'var(--accent-mint-ink)';
      fb.innerHTML = `<div>✓ 答對！已同步過關紀錄。</div>` + (res.explain ? `<div class="mt-2 pt-2 hairline-t font-normal" style="color: var(--ink-primary);">${renderPracticeMd(res.explain)}</div>` : '');
      playSuccess();
      if (window.MascotOEI) window.MascotOEI.react('pass');
      refreshPracticeBadgesOnly();
    } else {
      fb.style.background = 'var(--accent-err-soft)';
      fb.style.color = 'var(--accent-err)';
      const errTitle = escapeHtml((res && res.message) || '✗ 答案未正確，請再試一次。');
      fb.innerHTML = `<div>${errTitle}</div>` + (res.explain ? `<div class="mt-2 pt-2 hairline-t font-normal" style="color: var(--ink-primary);">${renderPracticeMd(res.explain)}</div>` : '');
      playError();
      if (window.MascotOEI) window.MascotOEI.react('wrong');
    }
  } finally {
    state.extraBusy = false;
  }
}

// --- Shared Catalog Renderer (Syncs Both Persistent Desktop Sidebar & Mobile Drawer) ---
function buildCatalogHtml() {
  const activeQ = getActiveQuestion();
  if (state.tab === 'graded') {
    const activeCh = activeQ ? activeQ.ch : 1;
    const lessonsArr = (typeof LESSONS !== 'undefined' && Array.isArray(LESSONS) && LESSONS.length)
      ? LESSONS
      : Object.keys(LESSON_SHORT_TITLES).map((k) => ({ ch: Number(k), term: Number(k) <= 11 ? 1 : 2, lcode: 'L' + String(k).padStart(2, '0'), title: LESSON_SHORT_TITLES[k] }));
    const t1 = lessonsArr.filter((l) => l.term === 1);
    const t2 = lessonsArr.filter((l) => l.term === 2);
    const renderSec = (arr) => `
      <div class="space-y-1.5">
        ${arr.map((les) => {
          const st = getChapterStats(les.ch);
          const unl = isChapterUnlocked(les.ch);
          const isAct = Number(les.ch) === Number(activeCh);
          const totDisp = st.total > 0 ? st.total : (les.ch === 2.5 ? 4 : 6);
          const lesName = (typeof LESSON_SHORT_TITLES !== "undefined" && LESSON_SHORT_TITLES[les.ch]) || shortenCatalogTitle(les.title);
          const tipTxt = unl ? `${les.lcode} ${lesName}` : `${les.lcode} ${lesName}：${getLockReasonText(les.ch)}`;
          return `<button type="button" onclick="jumpToGradedLesson(${les.ch})" class="drawer-item ${isAct ? 'is-active' : ''} ${unl ? '' : 'is-locked'} ${st.cleared ? 'is-cleared' : ''}" title="${escapeHtml(tipTxt)}" style="opacity: ${unl ? '1' : '0.52'};">
            <span class="t-ctrl font-semibold truncate"><span class="drawer-lcode">${les.lcode}</span> <span class="drawer-ltitle">${escapeHtml(lesName)}</span></span>
            <span class="drawer-lstat t-mono shrink-0" style="color: ${st.cleared ? 'var(--accent-mint-ink)' : 'var(--ink-muted)'};">${unl ? `${st.done}/${totDisp}` : '🔒'}</span>
          </button>`;
        }).join('')}
      </div>`;
    return { title: '計分練習目錄', html: renderSec(t1) };
  }

  if (state.tab === 'textbook') {
    const structCats = (typeof TEXTBOOK_STRUCT_CATS !== 'undefined' && Array.isArray(TEXTBOOK_STRUCT_CATS))
      ? TEXTBOOK_STRUCT_CATS
      : ['全部'];
    const allTb = (typeof TEXTBOOK_EXAMPLES !== 'undefined' ? TEXTBOOK_EXAMPLES : []);
    const qStr = state.drawerSearch;
    const items = allTb.filter((ex) => {
      const cat = typeof getTextbookStructCat === 'function' ? getTextbookStructCat(ex) : '';
      return (state.bookFilter === '全部' || cat === state.bookFilter) &&
        (`${ex.id} ${cat} ${ex.title} ${ex.concept || ''}`).toLowerCase().includes(qStr);
    });
    const listHtml = items.length ? items.map((ex, idx) => {
      return `<button type="button" data-qid="${escapeHtml(ex.id)}" onclick="jumpFromDrawer(this.dataset.qid)" class="drawer-item ${state.activeId.textbook === ex.id ? 'is-active' : ''}">
        <span class="t-ctrl truncate">${idx + 1}. ${escapeHtml(shortenCatalogTitle(ex.title))}</span>
        <span class="t-mono shrink-0" style="color: ${tbState.done[ex.id] ? 'var(--accent-mint-ink)' : 'var(--ink-muted)'};">${tbState.done[ex.id] ? '✓' : '›'}</span>
      </button>`;
    }).join('') : '<p class="t-ctrl text-center py-4" style="color: var(--ink-muted);">找不到符合例題</p>';

    return {
      title: '課本例題（按程式結構分類）',
      html: `
        <div class="flex flex-wrap gap-1.5 pb-1">
          ${structCats.map((c) => {
            const cnt = c === '全部' ? allTb.length : allTb.filter((ex) => (typeof getTextbookStructCat === 'function' ? getTextbookStructCat(ex) : '') === c).length;
            return `<button type="button" data-book="${escapeHtml(c)}" onclick="setBookFilter(this.dataset.book)" class="btn-glass py-1 px-2.5 t-mono ${state.bookFilter === c ? 'is-active' : ''}">${escapeHtml(c)} (${cnt})</button>`;
          }).join('')}
        </div>
        <input type="text" data-cat-search="1" value="${escapeHtml(state.drawerSearch)}" oninput="onCatalogSearch(this)" placeholder="搜尋結構、關鍵字或題目..." class="w-full surface-well px-3 py-2 t-ctrl outline-none" style="color: var(--ink-primary);" />
        <div data-cat-list="1" class="space-y-1.5">${listHtml}</div>
      `,
      listHtml
    };
  }

  // Extra Practice
  const vis = getVisiblePracticeBank();
  const qStr = state.drawerSearch;
  const listHtml = PRACTICE_TAXONOMY.filter((c) => !qStr || c.catTitle.toLowerCase().includes(qStr) || c.subs.some((s) => s[1].toLowerCase().includes(qStr))).map((c) => `
    <details ${c.subs.some((s) => s[0] === state.activeSubCode) ? 'open' : ''} class="surface-well overflow-hidden">
      <summary class="px-3 py-2.5 t-ctrl font-semibold cursor-pointer list-none flex items-center justify-between gap-2" style="color: var(--ink-primary);">
        <span class="truncate">${c.catNum}. ${escapeHtml(c.catTitle)}</span>
        <span class="t-mono shrink-0" style="color: var(--ink-muted);">▾</span>
      </summary>
      <div class="px-2 pb-2 space-y-1">
        ${c.subs.map(([sc, stitle]) => {
          const subAll = vis.filter((x) => x.subCode === sc);
          const subDone = subAll.filter((x) => practiceState.done[x.id]).length;
          return `<button type="button" data-sub="${escapeHtml(sc)}" onclick="jumpToExtraSub(this.dataset.sub)" class="drawer-item drawer-item-card ${state.activeSubCode === sc ? 'is-active' : ''}">
            <span class="t-ctrl truncate">${escapeHtml(stitle)}</span>
            <span class="t-mono shrink-0" style="color: var(--ink-muted);">${subDone}/${subAll.length}</span>
          </button>`;
        }).join('')}
      </div>
    </details>
  `).join('');

  return {
    title: '額外操練課題',
    listHtml,
    html: `
      <input type="text" data-cat-search="1" value="${escapeHtml(state.drawerSearch)}" oninput="onCatalogSearch(this)" placeholder="搜尋課題..." class="w-full surface-well px-3 py-2 t-ctrl outline-none" style="color: var(--ink-primary);" />
      <div data-cat-list="1" class="space-y-2">${listHtml}</div>
    `
  };
}

function renderCatalogIntoTargets() {
  const { title, html } = buildCatalogHtml();
  const t1 = document.getElementById('catalogTitle');
  const b1 = document.getElementById('catalogBody');
  const t2 = document.getElementById('desktopCatalogTitle');
  const b2 = document.getElementById('desktopCatalogBody');
  if (t1) t1.textContent = title;
  if (b1) b1.innerHTML = html;
  if (t2) t2.textContent = title;
  if (b2) b2.innerHTML = html;
}

function onCatalogSearch(inp) {
  const isEl = inp && typeof inp === 'object' && 'value' in inp;
  const val = isEl ? inp.value : inp;
  state.drawerSearch = String(val || '').trim().toLowerCase();
  const { listHtml } = buildCatalogHtml();
  if (typeof listHtml === 'string') {
    const list1 = document.querySelector('#catalogBody [data-cat-list="1"]');
    const list2 = document.querySelector('#desktopCatalogBody [data-cat-list="1"]');
    if (list1) list1.innerHTML = listHtml;
    if (list2) list2.innerHTML = listHtml;
    // Sync the paired search input (mobile <-> desktop) without touching the active input (preserves IME composition)
    document.querySelectorAll('#catalogBody [data-cat-search], #desktopCatalogBody [data-cat-search]').forEach((el) => {
      if (el !== inp && el.value !== String(val || '')) el.value = String(val || '');
    });
  } else {
    renderCatalogIntoTargets();
  }
}

// v9.12 fix: 課本例題目錄的分類按鈕及搜尋框原本呼叫咗未定義的 setBookFilter / setDrawerSearch
function setBookFilter(cat) {
  setTextbookBookFilter(cat || '全部');
  renderCatalogIntoTargets();
}

function setDrawerSearch(val) {
  onCatalogSearch(val);
}

function setTextbookBookFilter(book) {
  state.bookFilter = book;
  const list = getFullTabList();
  if (list.length && !list.some((x) => x.id === state.activeId.textbook)) {
    const firstTodo = list.find((x) => !tbState.done[x.id]) || list[0];
    state.activeId.textbook = firstTodo.id;
  }
  renderPractice();
}

function openDrawer(type) {
  closeDrawers();
  document.getElementById('drawerBackdrop')?.classList.add('is-open');
  if (type === 'catalog') {
    renderCatalogIntoTargets();
    document.getElementById('catalogDrawer')?.classList.add('is-open');
  } else if (type === 'notes') {
    const q = getActiveQuestion();
    const body = document.getElementById('notesBody');
    if (state.tab === 'textbook' && q) {
      body.innerHTML = `
        <div class="space-y-3">
          <span class="t-mono px-2.5 py-1 rounded-full font-semibold" style="background: var(--accent-cyan-soft); color: var(--accent-cyan-ink);">${escapeHtml(q.id)}</span>
          <h3 class="t-body font-bold m-0">${escapeHtml(q.title || '')}</h3>
          <div class="surface-well p-3.5 space-y-2 t-ctrl">
            <div class="font-bold">重點概念</div>
            <div>${escapeHtml(q.concept || '無')}</div>
          </div>
          <div class="surface-well p-3.5 space-y-2 t-ctrl">
            <div class="font-bold">偽代碼對照</div>
            <div class="whitespace-pre-wrap">${escapeHtml(q.pseudoNote || '無')}</div>
          </div>
        </div>
      `;
    } else if (q && typeof LESSONS !== 'undefined') {
      const les = getLessonByCh(q.ch);
      if (les) {
        body.innerHTML = `
          <div class="space-y-3">
            <span class="t-mono px-2.5 py-1 rounded-full font-semibold" style="background: var(--accent-lemon-soft); color: var(--ink-primary);">${escapeHtml(les.lcode)}</span>
            <h3 class="t-body font-bold m-0">${escapeHtml(les.title)}</h3>
            <ul class="pl-4 space-y-1.5 t-ctrl" style="color: var(--ink-secondary);">
              ${(les.notes || []).map((n) => `<li>${escapeHtml(n)}</li>`).join('')}
            </ul>
            <div class="space-y-2 pt-2">
              <div class="t-mono font-bold" style="color: var(--ink-muted);">Python × 偽代碼對照</div>
              ${(les.pseudoTable || []).map((row) => `
                <div class="surface-well p-3 space-y-1.5 t-mono">
                  <div class="font-bold" style="color: var(--accent-cyan-ink);">${escapeHtml(row.item)}</div>
                  <pre class="m-0 whitespace-pre-wrap">${escapeHtml(row.py)}</pre>
                  <div class="pt-1 hairline-t" style="color: var(--ink-secondary); white-space: pre-wrap;">${escapeHtml(row.pseudo)}</div>
                </div>
              `).join('')}
            </div>
          </div>
        `;
      }
    }
    document.getElementById('notesDrawer')?.classList.add('is-open');
  }
}

function closeDrawers() {
  document.getElementById('drawerBackdrop')?.classList.remove('is-open');
  document.getElementById('catalogDrawer')?.classList.remove('is-open');
  document.getElementById('notesDrawer')?.classList.remove('is-open');
}


async function jumpToGradedLesson(ch) {
  if (!isChapterUnlocked(ch)) {
    showToast(getLockReasonText(ch), true);
    return;
  }
  if (!_v7LoadedModules.quest) {
    await ensureModuleQuestionsLoaded('quest', false, false);
  }
  let chItems = (typeof LEVELS !== 'undefined' ? LEVELS : []).filter((x) => Number(x.ch) === Number(ch));
  if (!chItems.length) {
    await ensureModuleQuestionsLoaded('quest', true, false);
    chItems = (typeof LEVELS !== 'undefined' ? LEVELS : []).filter((x) => Number(x.ch) === Number(ch));
  }
  const target = chItems.find((x) => !state.completed[x.id]) || chItems[0];
  if (target) {
    selectQuestion(target.id, true);
  } else {
    showToast('此課次題目尚未載入，請確認 Google Sheet 已匯入最新題庫並按「清除題庫快取」', true);
  }
  closeDrawers();
}

function jumpFromDrawer(targetId) {
  if (!targetId) return;
  selectQuestion(targetId, true);
  closeDrawers();
}

function jumpToExtraSub(subCode) {
  state.activeSubCode = subCode;
  const subList = getVisiblePracticeBank().filter((x) => x.subCode === subCode);
  const firstTodo = subList.find((x) => !practiceState.done[x.id]) || subList[0];
  if (firstTodo) state.activeId.extra = firstTodo.id;
  state.userPicked.extra = true;
  renderPractice();
  closeDrawers();
}

// --- Security, Editor Ergonomics & Horizontal Wheel Scroll ---
function bindSecurityAndErgonomics() {


  const codeEd = document.getElementById('codeEditor');
  const gutter = document.getElementById('lineNumbers');
  if (codeEd && gutter) {
    codeEd.addEventListener('scroll', () => { gutter.scrollTop = codeEd.scrollTop; });
  }

  ['codeEditor', 'drAnsInput', 'extraShortInput'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el || el.dataset.secBound) return;
    el.dataset.secBound = '1';

    el.addEventListener('keydown', (e) => {
      if (e.isComposing || e.keyCode === 229) return;
      if (id === 'codeEditor') {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
          e.preventDefault();
          runCode(Boolean(e.shiftKey));
          return;
        }
        if (e.key === 'Tab') {
          e.preventDefault();
          if (e.shiftKey) { editorOutdent(el); } else { insertCode('    '); }
          return;
        }
        if (e.key === 'Backspace' && editorSmartBackspace(el)) {
          e.preventDefault();
          _silentAudit.keystrokes += 1;
          updateLineNumbers();
          return;
        }
        if (e.key === 'Enter') {
          const s = el.selectionStart || 0;
          const lineStart = el.value.lastIndexOf('\n', s - 1) + 1;
          const curLine = el.value.slice(lineStart, s);
          const indent = (curLine.match(/^[ \t]*/) || [''])[0];
          const extra = curLine.trimEnd().endsWith(':') ? '    ' : '';
          e.preventDefault();
          editorInsertText(el, '\n' + indent + extra);
          _silentAudit.keystrokes += 1;
          markAuditSystemFill(el.value);
          updateLineNumbers();
          return;
        }
      }
      if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key && (e.key.length === 1 || e.key === 'Enter' || e.key === 'Backspace')) {
        _silentAudit.keystrokes += 1;
      }
      // v9.17：貼上改由 bindClipboardGuard() 統一攔截（只有計分練習可以複製貼上）
    });

    el.addEventListener('compositionend', (e) => {
      const txt = String((e && e.data) || '');
      if (txt.length > 0) _silentAudit.keystrokes += txt.length;
    });

    el.addEventListener('input', (e) => {
      if (id === 'codeEditor' && _editorErrLine) { _editorErrLine = 0; updateLineNumbers(); }
      const curLen = (el.value || '').length;
      const delta = curLen - _silentAudit.lastLen;
      if (Date.now() > _silentAudit._ignoreInputUntil) {
        if (delta >= 25) {
          _silentAudit.programmaticInject = true;
        } else if (delta > 0 && e && e.inputType === 'insertText' && _silentAudit.keystrokes < curLen - _silentAudit.baselineLen) {
          _silentAudit.keystrokes += delta;
        }
      }
      _silentAudit.lastLen = curLen;
      if (id === 'drAnsInput' && !(isTeacherUser() && state.teacherShowAnswer)) {
        const q = getActiveQuestion();
        if (q) saveDraft('dr', q.id, el.value);
      }
    });
  });

  document.querySelectorAll('.no-select-stem').forEach((el) => {
    ['copy', 'cut', 'contextmenu'].forEach((ev) => {
      el.addEventListener(ev, (e) => { if (!isTeacherUser() && state.tab !== 'graded') e.preventDefault(); });
    });
  });
  bindClipboardGuard();
}

// v9.17：複製貼上只開放於「計分練習」；課本例題、額外操練、自由編程一律攔截（老師帳戶不受限制）
const CLIPBOARD_GUARD_IDS = ['codeEditor', 'drAnsInput', 'extraShortInput', 'stdinInput', 'sandboxEditor', 'sandboxStdin'];
let _lastPasteLogAt = 0;

function isClipboardAllowedHere() {
  return isTeacherUser() || state.tab === 'graded';
}

function onBlockedPaste(isDrop) {
  _silentAudit.pasteAttempts += 1;
  const now = Date.now();
  if (now - _lastPasteLogAt > 3000) {
    _lastPasteLogAt = now;
    const q = (state.tab === 'sandbox') ? null : getActiveQuestion();
    logBlockedPasteInstant(state.tab, q ? q.id : state.tab);
  }
  showToast(isDrop ? '已攔截拖放內容，請親手輸入' : '只有計分練習可以複製貼上，請親手輸入', true);
  if (window.MascotOEI) window.MascotOEI.react('paste_block');
}

function bindClipboardGuard() {
  CLIPBOARD_GUARD_IDS.forEach((id) => {
    const el = document.getElementById(id);
    if (!el || el.dataset.clipGuard) return;
    el.dataset.clipGuard = '1';
    el.addEventListener('paste', (e) => {
      if (isClipboardAllowedHere()) return;
      e.preventDefault();
      onBlockedPaste(false);
    });
    el.addEventListener('drop', (e) => {
      if (isClipboardAllowedHere()) return;
      e.preventDefault();
      onBlockedPaste(true);
    });
    // iPad／手機鍵盤嘅「貼上」建議列會經 beforeinput 插入文字
    el.addEventListener('beforeinput', (e) => {
      if (isClipboardAllowedHere()) return;
      const t = String(e.inputType || '');
      if (t === 'insertFromPaste' || t === 'insertFromPasteAsQuotation' || t === 'insertFromDrop') {
        e.preventDefault();
        onBlockedPaste(t === 'insertFromDrop');
      }
    });
    ['copy', 'cut'].forEach((ev) => {
      el.addEventListener(ev, (e) => {
        if (isClipboardAllowedHere()) return;
        e.preventDefault();
        showToast('只有計分練習可以複製', true);
      });
    });
  });
}

// --- Boot Application ---
window.addEventListener('DOMContentLoaded', () => {
  renderThemeUI();
  syncVersionMetaUI();
  if (typeof initV918UI === 'function') initV918UI();
  bindSecurityAndErgonomics();
  fetchAppConfig();
  initPyodideEngine();

  if ('serviceWorker' in navigator && /^https?:$/.test(window.location.protocol)) {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let swReloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || swReloading) return;
      swReloading = true;
      window.location.reload();
    });
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((reg) => {
      reg.update().catch(() => {});
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) reg.update().catch(() => {});
      });
    }).catch(() => {});
  }

  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(ACTIVE_USER_KEY) || 'null'); } catch (e) {}
  const bootTok = getIdToken();
  if (saved && saved.email && bootTok && !isIdTokenExpiredLocally(bootTok)) {
    applyLoggedInUser(saved);
    startSessionTimer(false);
    loadCloudProgressByEmail(saved.email);
    ensureModuleQuestionsLoaded('quest', false, true);
    prefetchAllModulesInBackground();
  } else {
    try {
      localStorage.removeItem(ACTIVE_USER_KEY);
      sessionStorage.removeItem('hkdse_py_id_token');
    } catch (e) {}
    applyLoggedInUser(null);
    openLoginModal(saved && saved.email ? '登入憑證已過期，請重新驗證學校 Google 帳戶。' : '');
  }

  switchTab('home');
});


// =========================================================================
// FREE CODING SANDBOX (NO GRADING, NO XP DEDUCTION, NO SERVER LOGGING)
// =========================================================================
const SANDBOX_CODE_KEY = 'pl_t1_sandbox_code';
const SANDBOX_STDIN_KEY = 'pl_t1_sandbox_stdin';
const sandboxState = {
  inited: false,
  running: false,
  dryRunVisible: false,
  trace: { codeLines: [], steps: [], idx: 0, timer: null, error: '' }
};

function initSandboxView() {
  const ed = document.getElementById('sandboxEditor');
  const gutter = document.getElementById('sandboxLineNumbers');
  const stdinEl = document.getElementById('sandboxStdin');
  if (!ed) return;

  if (!sandboxState.inited) {
    sandboxState.inited = true;
    try {
      const savedCode = localStorage.getItem(SANDBOX_CODE_KEY);
      if (savedCode !== null) ed.value = savedCode;
      const savedStdin = localStorage.getItem(SANDBOX_STDIN_KEY);
      if (stdinEl && savedStdin !== null) stdinEl.value = savedStdin;
    } catch (e) {}

    if (gutter) {
      ed.addEventListener('scroll', () => { gutter.scrollTop = ed.scrollTop; });
    }

    ed.addEventListener('keydown', (e) => {
      if (e.isComposing || e.keyCode === 229) return;
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        runSandboxCode();
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        if (e.shiftKey) { editorOutdent(ed); onSandboxEditorInput(); } else { insertSandboxCode('    '); }
        return;
      }
      if (e.key === 'Backspace' && editorSmartBackspace(ed)) {
        e.preventDefault();
        onSandboxEditorInput();
        return;
      }
      if (e.key === 'Enter') {
        const s = ed.selectionStart || 0;
        const lineStart = ed.value.lastIndexOf('\n', s - 1) + 1;
        const curLine = ed.value.slice(lineStart, s);
        const indent = (curLine.match(/^[ \t]*/) || [''])[0];
        const extra = curLine.trimEnd().endsWith(':') ? '    ' : '';
        e.preventDefault();
        editorInsertText(ed, '\n' + indent + extra);
        onSandboxEditorInput();
      }
    });
  }

  updateSandboxLineNumbers();
}

function updateSandboxLineNumbers() {
  const ed = document.getElementById('sandboxEditor');
  const gutter = document.getElementById('sandboxLineNumbers');
  if (!ed || !gutter) return;
  const lines = Math.max(15, (ed.value || '').split('\n').length);
  gutter.innerHTML = Array.from({ length: lines }, (_, i) => i + 1).join('<br>');
  gutter.scrollTop = ed.scrollTop;
}

function onSandboxEditorInput() {
  const ed = document.getElementById('sandboxEditor');
  updateSandboxLineNumbers();
  if (!ed) return;
  try { localStorage.setItem(SANDBOX_CODE_KEY, ed.value); } catch (e) {}
  const badge = document.getElementById('sandboxSaveStatus');
  if (badge) badge.textContent = '已自動暫存於本機';
}

function onSandboxStdinInput() {
  const stdinEl = document.getElementById('sandboxStdin');
  if (!stdinEl) return;
  try { localStorage.setItem(SANDBOX_STDIN_KEY, stdinEl.value); } catch (e) {}
}

function insertSandboxCode(snippet) {
  const ed = document.getElementById('sandboxEditor');
  if (!ed) return;
  const s = ed.selectionStart || 0;
  const e = ed.selectionEnd || 0;
  ed.value = ed.value.slice(0, s) + snippet + ed.value.slice(e);
  let cursor = s + snippet.length;
  if (snippet === '()' || snippet === '""' || snippet === 'print()' || snippet === 'input()') {
    cursor = s + snippet.length - 1;
  } else if (snippet === 'for i in range():\n    ') {
    cursor = s + 'for i in range('.length;
  } else if (snippet === 'if :\n    ') {
    cursor = s + 'if '.length;
  }
  ed.focus();
  ed.selectionStart = ed.selectionEnd = cursor;
  onSandboxEditorInput();
}

function clearSandboxCode() {
  const ed = document.getElementById('sandboxEditor');
  if (!ed) return;
  if (ed.value.trim() && !window.confirm('確定清空自由編程區的程式碼？')) return;
  ed.value = '';
  onSandboxEditorInput();
  clearSandboxOutput();
  ed.focus();
}

function clearSandboxOutput() {
  const outEl = document.getElementById('sandboxOutput');
  const badge = document.getElementById('sandboxStatusBadge');
  if (outEl) {
    outEl.textContent = '點擊「執行」（或按 Ctrl + Enter）檢視結果。';
    outEl.style.color = 'var(--ink-primary)';
  }
  if (badge) badge.classList.add('hidden');
}

async function copySandboxCode() {
  if (!isClipboardAllowedHere()) { showToast('只有計分練習可以複製', true); return; }
  const ed = document.getElementById('sandboxEditor');
  const txt = ed ? ed.value : '';
  if (!txt.trim()) {
    showToast('目前沒有可複製的程式碼', true);
    return;
  }
  try {
    await navigator.clipboard.writeText(txt);
    showToast('已複製程式碼到剪貼簿');
  } catch (e) {
    ed.select();
    try { document.execCommand('copy'); showToast('已複製程式碼到剪貼簿'); }
    catch (e2) { showToast('複製失敗，請手動全選複製', true); }
  }
}

function downloadSandboxCode() {
  const ed = document.getElementById('sandboxEditor');
  const txt = ed ? ed.value : '';
  if (!txt.trim()) {
    showToast('目前沒有可下載的程式碼', true);
    return;
  }
  try {
    const blob = new Blob([txt], { type: 'text/x-python;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sandbox.py';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('已下載 sandbox.py');
  } catch (e) {
    showToast('下載失敗，請改用「複製」功能', true);
  }
}

function setSandboxBadge(text, kind) {
  const badge = document.getElementById('sandboxStatusBadge');
  if (!badge) return;
  badge.textContent = text;
  badge.classList.remove('hidden');
  if (kind === 'ok') {
    badge.style.background = 'var(--accent-mint-soft)';
    badge.style.color = 'var(--accent-mint-ink)';
  } else if (kind === 'err') {
    badge.style.background = 'rgba(239, 68, 68, 0.14)';
    badge.style.color = '#EF4444';
  } else {
    badge.style.background = 'var(--accent-cyan-soft)';
    badge.style.color = 'var(--accent-cyan-ink)';
  }
}

async function runSandboxCode() {
  if (sandboxState.running) return;
  const ed = document.getElementById('sandboxEditor');
  const stdinEl = document.getElementById('sandboxStdin');
  const outEl = document.getElementById('sandboxOutput');
  const runBtn = document.getElementById('sandboxRunBtn');
  const code = ed ? ed.value : '';
  const stdin = stdinEl ? stdinEl.value : '';

  if (!code.trim()) {
    setSandboxBadge('未輸入程式碼', 'err');
    if (outEl) {
      outEl.textContent = '請先在左側編輯器輸入 Python 程式碼。';
      outEl.style.color = 'var(--ink-muted)';
    }
    return;
  }

  sandboxState.running = true;
  if (runBtn) runBtn.disabled = true;
  setSandboxBadge('執行中...', 'info');
  if (outEl) {
    outEl.textContent = '正在執行 Python 3 程式...';
    outEl.style.color = 'var(--ink-muted)';
  }

  try {
    const res = await runPythonCode(code, stdin, '');
    if (res.ok) {
      setSandboxBadge('執行完成', 'ok');
      if (outEl) {
        outEl.textContent = res.output !== '' ? res.output : '（程式已執行完成，沒有任何輸出）';
        outEl.style.color = 'var(--ink-primary)';
      }
      playTone(620, 0.06, 'triangle', 0.04);
    } else {
      setSandboxBadge('執行錯誤', 'err');
      if (outEl) {
        outEl.textContent = res.error || '執行時發生未知錯誤。';
        outEl.style.color = '#EF4444';
      }
      playError();
    }
    if (sandboxState.dryRunVisible) {
      await refreshSandboxDryRun();
    }
  } finally {
    sandboxState.running = false;
    if (runBtn) runBtn.disabled = false;
  }
}

function stopSandboxDryRunAuto() {
  if (sandboxState.trace.timer) {
    clearInterval(sandboxState.trace.timer);
    sandboxState.trace.timer = null;
  }
  const btn = document.getElementById('sandboxDryRunAutoBtn');
  if (btn) btn.textContent = '▶ 自動';
}

async function toggleSandboxDryRun() {
  sandboxState.dryRunVisible = !sandboxState.dryRunVisible;
  document.getElementById('sandboxDryRunCard')?.classList.toggle('hidden', !sandboxState.dryRunVisible);
  document.getElementById('sandboxDryRunToggleBtn')?.classList.toggle('is-cyan', sandboxState.dryRunVisible);
  if (sandboxState.dryRunVisible) {
    await refreshSandboxDryRun();
  } else {
    stopSandboxDryRunAuto();
  }
}

async function refreshSandboxDryRun() {
  stopSandboxDryRunAuto();
  const code = document.getElementById('sandboxEditor')?.value || '';
  const stdin = document.getElementById('sandboxStdin')?.value || '';
  const tbody = document.getElementById('sandboxDryRunRows');
  const lineBox = document.getElementById('sandboxDryRunLinePreview');
  if (tbody) tbody.innerHTML = '<tr><td colspan="2" class="py-2 text-center" style="color: var(--ink-muted);">正在追蹤變量變化...</td></tr>';
  if (lineBox) lineBox.textContent = '載入追蹤中...';

  const res = await runLiveTrace(code, stdin);
  sandboxState.trace.codeLines = code.split('\n');
  sandboxState.trace.steps = res.steps || [];
  sandboxState.trace.idx = 0;
  sandboxState.trace.error = res.error || '';
  renderSandboxDryRunTable();
}

function stepSandboxDryRun(dir) {
  stopSandboxDryRunAuto();
  if (!sandboxState.trace.steps.length) return;
  sandboxState.trace.idx = Math.max(0, Math.min(sandboxState.trace.steps.length - 1, sandboxState.trace.idx + dir));
  renderSandboxDryRunTable();
}

function toggleSandboxDryRunAuto() {
  const btn = document.getElementById('sandboxDryRunAutoBtn');
  if (sandboxState.trace.timer) {
    stopSandboxDryRunAuto();
    return;
  }
  if (!sandboxState.trace.steps.length) return;
  if (sandboxState.trace.idx >= sandboxState.trace.steps.length - 1) sandboxState.trace.idx = 0;
  if (btn) btn.textContent = '⏸ 暫停';
  renderSandboxDryRunTable();
  sandboxState.trace.timer = setInterval(() => {
    if (sandboxState.trace.idx >= sandboxState.trace.steps.length - 1) {
      stopSandboxDryRunAuto();
      return;
    }
    sandboxState.trace.idx += 1;
    renderSandboxDryRunTable();
  }, 750);
}

function renderSandboxDryRunTable() {
  const tbody = document.getElementById('sandboxDryRunRows');
  const stepBadge = document.getElementById('sandboxDryRunStepCounter');
  const lineBox = document.getElementById('sandboxDryRunLinePreview');
  const outNote = document.getElementById('sandboxDryRunOutNote');
  if (!tbody) return;

  const tr = sandboxState.trace;
  if (tr.error && !tr.steps.length) {
    if (stepBadge) stepBadge.textContent = '錯誤';
    if (lineBox) lineBox.textContent = tr.error;
    tbody.innerHTML = '';
    if (outNote) outNote.textContent = '';
    return;
  }
  if (!tr.steps.length) {
    if (stepBadge) stepBadge.textContent = '0 / 0';
    if (lineBox) lineBox.textContent = '點擊「空運行」或「重跑」開始追蹤';
    tbody.innerHTML = '<tr><td colspan="2" class="py-2 text-center" style="color: var(--ink-muted);">尚無追蹤步驟</td></tr>';
    if (outNote) outNote.textContent = '';
    return;
  }
  const st = tr.steps[tr.idx] || tr.steps[0];
  const codeText = (tr.codeLines[st.line - 1] || '').trim();
  if (stepBadge) stepBadge.textContent = `步驟 ${tr.idx + 1} / ${tr.steps.length}`;
  if (lineBox) {
    const tag = st.event === 'return' ? '結束' : `第 ${st.line} 行`;
    lineBox.textContent = `${tag} ▶ ${codeText || '（程式結束）'}`;
  }
  if (outNote) {
    outNote.textContent = st.out ? `目前輸出：${st.out.replace(/\n/g, ' | ')}` : '目前輸出：（未輸出）';
  }
  const entries = Object.entries(st.vars || {});
  if (!entries.length) {
    tbody.innerHTML = '<tr><td colspan="2" class="py-2 text-center" style="color: var(--ink-muted);">此行尚未建立變量（按「下一步」查看賦值結果）</td></tr>';
    return;
  }
  tbody.innerHTML = entries.map(([k, v]) => {
    const valStr = typeof v === 'string' ? `"${v}"` : JSON.stringify(v);
    return `<tr class="hairline-b"><td class="py-1.5 pr-2 font-semibold" style="color: var(--ink-primary);">${escapeHtml(k)}</td><td class="py-1.5" style="color: var(--accent-cyan-ink);">${escapeHtml(valStr)}</td></tr>`;
  }).join('');
}

function renderPromptHtml(raw) {
  const txt = String(raw || '').replace(/\r\n/g, '\n').trim();
  if (!txt) return '';
  const fmtInline = (s) => {
    let out = escapeHtml(s);
    out = out.replace(/&lt;br\s*\/?&gt;/gi, '<br>');
    out = out.replace(/`([^`]+)`/g, '<code class="t-mono px-1 py-0.5 rounded text-[12px]" style="background: var(--bg-well); color: var(--ink-primary);">$1</code>');
    out = out.replace(/\*\*([^*]+)\*\*/g, '<strong class="font-semibold">$1</strong>');
    return out;
  };
  const lines = txt.split('\n');
  const blocks = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) { i++; continue; }
    if (line.startsWith('|') && i + 1 < lines.length && /^\|[\s:\-|]+\|$/.test(lines[i + 1].trim())) {
      const parseCells = (ln) => ln.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
      const headers = parseCells(lines[i]);
      i += 2;
      const bodyRows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        bodyRows.push(parseCells(lines[i]));
        i++;
      }
      const thHtml = headers.map((h) => `<th class="px-2.5 py-1.5 text-left font-semibold whitespace-nowrap" style="background: var(--bg-well); border: 1px solid var(--hairline-strong); color: var(--ink-primary);">${fmtInline(h)}</th>`).join('');
      const trHtml = bodyRows.map((row) => `<tr>${row.map((c) => `<td class="px-2.5 py-1.5 align-top" style="border: 1px solid var(--hairline-strong); color: var(--ink-primary);">${fmtInline(c)}</td>`).join('')}</tr>`).join('');
      blocks.push(`<div class="overflow-x-auto my-1.5"><table class="w-full border-collapse text-[13px] leading-snug rounded-lg overflow-hidden" style="border: 1px solid var(--hairline-strong);"><thead><tr>${thHtml}</tr></thead><tbody>${trHtml}</tbody></table></div>`);
      continue;
    }
    if (/^[•\-–]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^[•\-–]\s+/.test(lines[i].trim())) {
        items.push(`<li>${fmtInline(lines[i].trim().replace(/^[•\-–]\s+/, ''))}</li>`);
        i++;
      }
      blocks.push(`<ul class="list-disc pl-5 m-0 space-y-1">${items.join('')}</ul>`);
      continue;
    }
    blocks.push(`<p class="m-0 leading-relaxed">${fmtInline(line)}</p>`);
    i++;
  }
  return blocks.join('');
}

function formatBilingualPyError(rawErr) {
  const err = String(rawErr || '').trim();
  if (!err) return '';
  let zh = '';
  const nameMatch = err.match(/NameError:\s*name\s+'([^']+)'\s+is not defined/i);
  if (/IndentationError/i.test(err)) {
    if (/expected an indented block/i.test(err)) {
      zh = '【中文提示：縮排錯誤】if / elif / else / while / for 冒號 (:) 的下一行必須按 Tab（4 個空格）向內縮排。';
    } else if (/unindent does not match/i.test(err)) {
      zh = '【中文提示：縮排對齊錯誤】此行縮排格數與外層 if / else 未對齊，請檢查空格數量（每層 4 格）。';
    } else {
      zh = '【中文提示：縮排錯誤】請檢查每一層縮排是否整齊（每層 4 個空格，避免混用空格與 Tab）。';
    }
  } else if (/TabError/i.test(err)) {
    zh = '【中文提示：縮排符號混用】混用了 Tab 與空白鍵縮排，請統一使用 4 個空格。';
  } else if (/SyntaxError/i.test(err)) {
    if (/expected ':'/i.test(err)) {
      zh = '【中文提示：語法錯誤】if / elif / else / while / for 行尾漏了冒號「:」。';
    } else if (/unterminated string|EOL while scanning/i.test(err)) {
      zh = '【中文提示：字串引號未閉合】請檢查雙引號 "..." 或單引號是否成對出現。';
    } else if (/was never closed|unmatched/i.test(err)) {
      zh = '【中文提示：括號未成對】請檢查圓括號 ( ) 或方括號 [ ] 是否有漏寫右括號。';
    } else {
      zh = '【中文提示：語法錯誤】常見原因：漏了冒號「:」、比較相等誤寫成「=」（應為「==」）、引號或括號未成對，或 elif / else 縮排錯位。';
    }
  } else if (nameMatch) {
    zh = `【中文提示：變量名稱未定義】找不到變量或函式「${nameMatch[1]}」，請檢查串字、大小寫，或是否在該條件分支內尚未設定此變量。`;
  } else if (/UnboundLocalError/i.test(err)) {
    zh = '【中文提示：變量尚未賦值】程式嘗試讀取某變量前未有先給它數值，請檢查所有分支是否都有為該變量賦值。';
  } else if (/TypeError/i.test(err)) {
    zh = '【中文提示：數據類型錯誤】不能將文字 (str) 與數字 (int/float) 直接運算或比較，請檢查是否漏了 int() / float() / str() 轉換。';
  } else if (/ValueError/i.test(err)) {
    zh = '【中文提示：數值轉換錯誤】無法將輸入文字轉成數字，請檢查 int(input()) / float(input()) 與測試輸入順序是否一致。';
  } else if (/EOFError/i.test(err)) {
    zh = '【中文提示：輸入次數過多】程式呼叫 input() 的次數多於測試輸入行數，請檢查是否多寫了 input()（或在無效分支不應讀取額外輸入）。';
  } else if (/ZeroDivisionError/i.test(err)) {
    zh = '【中文提示：除以零錯誤】除數不可為 0，請先用 if 檢查分母不為 0。';
  } else if (/IndexError/i.test(err)) {
    zh = '【中文提示：索引超出範圍】存取列表或字串的位置超出了現有長度（記住 Python 索引由 0 開始）。';
  } else if (/KeyError/i.test(err)) {
    zh = '【中文提示：找不到鍵值】字典中不存在指定的鍵，請檢查拼寫。';
  } else if (/AttributeError/i.test(err)) {
    zh = '【中文提示：屬性或方法錯誤】該數據類型不支援此方法，請檢查方法名稱是否拼寫正確。';
  } else {
    zh = '【中文提示：程式執行錯誤】請對照上方英文錯誤行號檢查語法、縮排及變量類型。';
  }
  return `${err}\n${zh}`;
}

// --- 2-Hour Auto-Logout & 5-Minute Save Warning ---
let _sessionTickTimer = null;
let _sessionWarnShown = false;

function saveSessionDraftNow(silent = false) {
  try {
    const q = getActiveQuestion();
    const ed = document.getElementById('codeEditor');
    if (q && ed && (state.tab === 'graded' || state.tab === 'textbook')) {
      saveDraft(state.tab, editorDraftId(q), ed.value || ''); // v9.12 fix: scope 要同 loadDraft 一致
      const _k = lsDraftKey(editorDraftId(q));
      if (_k && ed.value && ed.value.trim()) localStorage.setItem(_k, ed.value);
    }
    const dr = document.getElementById('drAnsInput');
    if (q && dr && state.tab === 'graded' && q.type === 'dryrun') {
      saveDraft('dr', q.id, dr.value || '');
    }
    const sb = document.getElementById('sandboxEditor');
    if (sb) localStorage.setItem('pl_t1_sandbox_code', sb.value || '');
    const sbIn = document.getElementById('sandboxStdin');
    if (sbIn) localStorage.setItem('pl_t1_sandbox_stdin', sbIn.value || '');
    if (!silent) {
      showToast('已儲存目前程式碼草稿！請記得按「提交評分」同步至雲端。');
      closeSessionWarnModal();
    }
  } catch (e) {}
}

function closeSessionWarnModal() {
  document.getElementById('sessionWarnModal')?.classList.add('hidden');
}

function reloginFromSessionWarn() {
  saveSessionDraftNow(true);
  closeSessionWarnModal();
  openLoginModal();
}

function stopSessionTimer() {
  if (_sessionTickTimer) {
    clearInterval(_sessionTickTimer);
    _sessionTickTimer = null;
  }
  _sessionWarnShown = false;
  closeSessionWarnModal();
}

function startSessionTimer(resetLoginTime = false) {
  stopSessionTimer();
  const key = (typeof SESSION_LOGIN_AT_KEY !== 'undefined') ? SESSION_LOGIN_AT_KEY : 'hkdse_py_t1_login_at';
  const durMs = (typeof SESSION_DURATION_MS !== 'undefined') ? SESSION_DURATION_MS : (2 * 60 * 60 * 1000);
  const warnMs = (typeof SESSION_WARN_BEFORE_MS !== 'undefined') ? SESSION_WARN_BEFORE_MS : (5 * 60 * 1000);

  let loginAt = 0;
  try {
    if (resetLoginTime) {
      loginAt = Date.now();
      sessionStorage.setItem(key, String(loginAt));
    } else {
      loginAt = Number(sessionStorage.getItem(key) || 0);
      if (!loginAt) {
        loginAt = Date.now();
        sessionStorage.setItem(key, String(loginAt));
      }
    }
  } catch (e) {
    loginAt = Date.now();
  }

  const tick = () => {
    if (!state.student || !state.student.email) {
      stopSessionTimer();
      return;
    }
    const remaining = (loginAt + durMs) - Date.now();
    if (remaining <= 0) {
      saveSessionDraftNow(true);
      stopSessionTimer();
      signOutUser();
      showToast('已登入滿 2 小時，系統已自動儲存草稿並登出，請重新登入。', true);
      return;
    }
    if (remaining <= warnMs) {
      const totalSec = Math.max(0, Math.ceil(remaining / 1000));
      const mm = String(Math.floor(totalSec / 60)).padStart(2, '0');
      const ss = String(totalSec % 60).padStart(2, '0');
      const cdEl = document.getElementById('sessionWarnCountdown');
      if (cdEl) cdEl.textContent = `${mm}:${ss}`;
      if (!_sessionWarnShown) {
        _sessionWarnShown = true;
        document.getElementById('sessionWarnModal')?.classList.remove('hidden');
        if (window.MascotOEI) window.MascotOEI.react('alert', '仲有 5 分鐘自動登出，記得 Save 程式碼呀！');
      }
    }
  };

  tick();
  _sessionTickTimer = setInterval(tick, 1000);
}

// --- Tier 3 & 4 Self-Selected Difficulty (1: Guided Fill-in-the-Blank, 2: Blank + Chinese Chips Only) ---
const _tierDiffPref = {};
let _tierDiffPrefLoadedFor = null;

// v9.17：記住每題揀咗 ★ 定 ★★（按帳戶分開，重新整理後保持）
function tierDiffStoreKey() {
  const em = (state.student && state.student.email) ? String(state.student.email).toLowerCase() : '';
  return em ? ('pl_t1_tierdiff_' + em) : '';
}
function ensureTierDiffPrefLoaded() {
  const k = tierDiffStoreKey();
  if (!k || _tierDiffPrefLoadedFor === k) return;
  _tierDiffPrefLoadedFor = k;
  Object.keys(_tierDiffPref).forEach((x) => { delete _tierDiffPref[x]; });
  try {
    const saved = JSON.parse(localStorage.getItem(k) || '{}');
    Object.keys(saved || {}).forEach((x) => { if (saved[x] === 2) _tierDiffPref[x] = 2; });
  } catch (e) {}
}
function persistTierDiffPref() {
  const k = tierDiffStoreKey();
  if (!k) return;
  try { localStorage.setItem(k, JSON.stringify(_tierDiffPref)); } catch (e) {}
}
// v9.17：★★ 模式用獨立草稿，唔會再覆蓋 ★ 模式嘅填充版本
function editorDraftId(q) {
  if (!q) return '';
  return (isTierSelectable(q) && getTierDiffMode(q) === 2) ? (q.id + '__d2') : q.id;
}

function isTierSelectable(q) {
  return Boolean(q && state.tab === 'graded' && q.type === 'py' && (Number(q.tier) === 3 || Number(q.tier) === 4));
}

function getTierDiffMode(q) {
  if (!isTierSelectable(q)) return 1;
  ensureTierDiffPrefLoaded();
  return _tierDiffPref[q.id] === 2 ? 2 : 1;
}

function getEffectiveStarter(q) {
  if (!q) return '';
  if (isTierSelectable(q) && getTierDiffMode(q) === 2) return '';
  return q.starter || '';
}

function syncTierDiffUI(q) {
  document.body.dataset.tab = state.tab;
  const bar = document.getElementById('tierDiffBar');
  const lbl = document.getElementById('tierDiffLabel');
  const sw = document.getElementById('sw-tierDiff');
  const badge = document.getElementById('tierDiffStateBadge');
  const btn = document.getElementById('tierDiffToggleBtn');
  const synGrp = document.getElementById('syntaxHelperGroup');
  const helperRow = document.getElementById('editorHelperRow');
  const zhSlot = document.getElementById('chineseHelperSlot');
  const selectable = isTierSelectable(q);
  if (bar) bar.classList.toggle('hidden', !selectable);
  const isTwoStar = selectable && getTierDiffMode(q) === 2;
  if (sw) sw.classList.toggle('is-on', isTwoStar);
  const tb1 = document.getElementById('tierBtn1');
  const tb2 = document.getElementById('tierBtn2');
  if (tb1) { tb1.classList.toggle('is-on', !isTwoStar); tb1.setAttribute('aria-pressed', isTwoStar ? 'false' : 'true'); }
  if (tb2) { tb2.classList.toggle('is-on', isTwoStar); tb2.setAttribute('aria-pressed', isTwoStar ? 'true' : 'false'); }
  if (btn) btn.setAttribute('aria-pressed', isTwoStar ? 'true' : 'false');
  if (lbl) lbl.textContent = isTwoStar ? '★★ 難度二星' : '★ 難度一星';
  if (badge) {
    badge.textContent = isTwoStar ? 'ON' : 'OFF';
    badge.style.background = isTwoStar ? 'var(--accent-lemon-soft)' : 'var(--bg-well)';
    badge.style.color = isTwoStar ? 'var(--ink-primary)' : 'var(--ink-secondary)';
  }
  if (synGrp) synGrp.classList.remove('hidden');
  if (helperRow) {
    const hasZh = Boolean(zhSlot && zhSlot.children && zhSlot.children.length > 0);
    helperRow.classList.remove('hidden');
  }
}

function toggleTierDiffMode() {
  const q = getActiveQuestion();
  if (!isTierSelectable(q)) return;
  const nextMode = getTierDiffMode(q) === 2 ? 1 : 2;
  setTierDiffMode(nextMode);
}

function setTierDiffMode(mode) {
  const q = getActiveQuestion();
  if (!isTierSelectable(q)) return;
  const targetMode = mode === 2 ? 2 : 1;
  const curMode = getTierDiffMode(q);
  if (targetMode === curMode) return;
  const editor = document.getElementById('codeEditor');
  const teacherView = isTeacherUser() && state.teacherShowAnswer;
  if (editor && !teacherView) {
    // 先儲存目前模式嘅草稿
    const curId = editorDraftId(q);
    saveDraft(state.tab, curId, editor.value || '');
    try { const _k = lsDraftKey(curId); if (_k && editor.value && editor.value.trim()) localStorage.setItem(_k, editor.value); } catch (e) {}
  }
  if (targetMode === 2) _tierDiffPref[q.id] = 2; else delete _tierDiffPref[q.id];
  persistTierDiffPref();
  syncTierDiffUI(q);
  if (editor && !teacherView) {
    const newId = editorDraftId(q);
    let savedModeDraft = loadDraft(state.tab, newId);
    if (savedModeDraft === null) savedModeDraft = loadLocalDraft(newId);
    const effS = getEffectiveStarter(q);
    editor.value = (savedModeDraft !== null && (String(savedModeDraft).trim().length > 0 || !effS)) ? savedModeDraft : effS;
    markAuditSystemFill(editor.value);
    _editorErrLine = 0;
    updateLineNumbers();
  }
  showToast(targetMode === 2 ? '已切換至 ★★ 難度二星（空白編程框）' : '已切換至 ★ 難度一星');
}

// =========================================================================
// v9.18 介面改版：學習路線圖、排行榜狀態、鎖定原因、目錄窄欄、
// 過關蓋印、輸出對比、oei 錯誤提示、快捷鍵提示、平板符號列
// =========================================================================
const V918_PREFIX = (typeof SIDEBAR_KEY === 'string' && SIDEBAR_KEY.indexOf('pl_t2_') === 0) ? 'pl_t2_' : 'pl_t1_';
const CATALOG_RAIL_KEY = V918_PREFIX + 'catalog_rail';
const HOME_RADAR_KEY = V918_PREFIX + 'home_radar_open';
let _lastPyErrorText = '';
let _lastSubmitAt = 0;

function v918El(id) { return document.getElementById(id); }

// ---------- 鎖定原因 ----------
function getLockReasonText(ch) {
  const list = (typeof LESSONS !== 'undefined' && Array.isArray(LESSONS)) ? LESSONS : [];
  const idx = list.findIndex((l) => Number(l.ch) === Number(ch));
  if (idx <= 0) return '';
  const prev = list[idx - 1];
  const st = getChapterStats(prev.ch);
  const left = st.total > 0 ? (st.total - st.done) : 0;
  if (left > 0) return `完成 ${prev.lcode} 餘下 ${left} 題後解鎖`;
  return `完成 ${prev.lcode} 全部題目後解鎖`;
}

// ---------- 計分練習目錄窄欄 ----------
function isCatalogRail() {
  if (typeof state === 'undefined' || state.tab !== 'graded') return false;
  let v = null;
  try { v = localStorage.getItem(CATALOG_RAIL_KEY); } catch (e) {}
  if (v === null) return window.innerWidth < 1440;
  return v === '1';
}

function syncCatalogRailButton() {
  const aside = v918El('desktopCatalogSidebar');
  if (!aside) return;
  const btn = aside.querySelector('[data-rail-btn]');
  if (!btn) return;
  if (state.tab === 'graded') {
    const rail = isCatalogRail();
    btn.textContent = rail ? '展開' : '收窄';
    btn.title = rail ? '展開目錄，顯示課題名稱' : '收窄目錄，騰出更多編程空間';
  } else {
    btn.textContent = '收合';
    btn.title = '收合目錄';
  }
}

function setCatalogRail(flag) {
  try { localStorage.setItem(CATALOG_RAIL_KEY, flag ? '1' : '0'); } catch (e) {}
  syncDesktopSidebarUI();
  syncCatalogRailButton();
}

function onCatalogAsideButton() {
  if (state.tab === 'graded' && window.innerWidth >= 1280) {
    setCatalogRail(!isCatalogRail());
    return;
  }
  handleCatalogButton();
}

// ---------- 排行榜狀態 ----------
function lbStateHtml(kind) {
  if (kind === 'empty') {
    return '<div class="lb-state"><img src="./assets/img/oei/oei-6.webp" alt="" width="64" height="57" /><span>暫時未有人上榜，完成第一題就有機會上榜！</span></div>';
  }
  if (kind === 'login') {
    return '<div class="lb-state"><img src="./assets/img/oei/oei-0.webp" alt="" width="64" height="57" /><span>登入後可以睇到排行榜</span></div>';
  }
  if (kind === 'error') {
    return '<div class="lb-state"><img src="./assets/img/oei/oei-5.webp" alt="" width="64" height="57" /><span>暫時未能載入排行榜</span><button type="button" class="btn-glass px-3 py-1 t-mono" onclick="retryLeaderboard()">重試</button></div>';
  }
  return '<div class="lb-skeleton" aria-label="排行榜載入中"><span></span><span></span><span></span><span></span></div>';
}

function renderLeaderboardState(kind) {
  ['lbOverallBody', 'lbSelfBody'].forEach((id) => {
    const box = v918El(id);
    if (box) box.innerHTML = lbStateHtml(kind);
  });
  ['lbOverallMy', 'lbSelfMy'].forEach((id) => {
    const el = v918El(id);
    if (el) el.classList.add('hidden');
  });
}

function retryLeaderboard() {
  renderLeaderboardState('loading');
  if (typeof fetchHomeLeaderboard === 'function') fetchHomeLeaderboard();
}

// ---------- 首頁學習路線圖 ----------
function getRouteLessons() {
  const all = (typeof LESSONS !== 'undefined' && Array.isArray(LESSONS)) ? LESSONS : [];
  const term = (typeof APP_TERM !== 'undefined' && APP_TERM === 't2') ? 2 : 1;
  const arr = all.filter((l) => l.term === term);
  return arr.length ? arr : all;
}

function renderHomeRouteMap() {
  const box = v918El('homeRouteMap');
  if (!box) return;
  const lessons = getRouteLessons();
  const loaded = (typeof LEVELS !== 'undefined' && Array.isArray(LEVELS) && LEVELS.length > 0);
  const loggedIn = Boolean(state && state.student);
  let currentIdx = -1;
  const rows = lessons.map((les, i) => {
    const st = getChapterStats(les.ch);
    const unl = isChapterUnlocked(les.ch);
    return { les, st, unl, i };
  });
  for (let i = 0; i < rows.length; i++) {
    if (rows[i].unl && !rows[i].st.cleared) { currentIdx = i; break; }
  }
  if (currentIdx < 0) currentIdx = rows.length - 1;
  let clearedCount = 0;
  rows.forEach((r) => { if (r.st.cleared) clearedCount = clearedCount + 1; });

  box.innerHTML = rows.map((r) => {
    const name = (typeof LESSON_SHORT_TITLES !== 'undefined' && LESSON_SHORT_TITLES[r.les.ch]) || shortenCatalogTitle(r.les.title);
    const isCur = r.i === currentIdx;
    let cls = 'route-stop';
    if (r.st.cleared) cls = cls + ' is-cleared';
    if (isCur) cls = cls + ' is-current';
    if (!r.unl) cls = cls + ' is-locked';
    const countTxt = (loaded && r.st.total > 0) ? `${r.st.done}/${r.st.total}` : '';
    const tip = r.unl ? `${r.les.lcode} ${name}` : `${r.les.lcode} ${name}：${getLockReasonText(r.les.ch)}`;
    const node = r.st.cleared ? '✓' : (r.unl ? String(r.i + 1) : '');
    return `<button type="button" role="listitem" class="${cls}" data-ch="${r.les.ch}" onclick="routeJump(this.dataset.ch)" title="${escapeHtml(tip)}">
      ${isCur ? '<img class="route-oei" src="./assets/img/oei/oei-1.webp" alt="oei 喺呢一課" width="46" height="41" />' : ''}
      <span class="route-node" aria-hidden="true">${node}</span>
      <span class="route-code">${escapeHtml(r.les.lcode)}</span>
      <span class="route-name">${escapeHtml(name)}</span>
      <span class="route-count">${countTxt}</span>
    </button>`;
  }).join('');

  const sum = v918El('routeSummary');
  if (sum) {
    if (!loggedIn) sum.textContent = '登入後顯示你的進度';
    else if (!loaded) sum.textContent = '正在讀取進度...';
    else sum.textContent = `已完成 ${clearedCount} / ${rows.length} 課`;
  }
  // 自動捲到目前課題
  const cur = box.querySelector('.is-current');
  if (cur && box.scrollWidth > box.clientWidth) {
    const target = cur.offsetLeft - box.clientWidth / 2 + cur.offsetWidth / 2;
    box.scrollLeft = Math.max(0, target);
  }
}

async function routeJump(ch) {
  const n = Number(ch);
  if (!isChapterUnlocked(n)) {
    showToast(getLockReasonText(n) || '課題尚未解鎖', true);
    return;
  }
  await switchTab('graded');
  await jumpToGradedLesson(n);
}

// ---------- 首頁能力雷達圖（預設收起） ----------
function applyHomeRadarState(open) {
  const wrap = v918El('homeRadarWrap');
  const btn = v918El('radarToggleBtn');
  if (wrap) wrap.classList.toggle('hidden', !open);
  if (btn) {
    btn.textContent = open ? '收起雷達圖' : '顯示能力雷達圖';
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
}

function toggleHomeRadar() {
  const wrap = v918El('homeRadarWrap');
  const open = Boolean(wrap && wrap.classList.contains('hidden'));
  try { localStorage.setItem(HOME_RADAR_KEY, open ? '1' : '0'); } catch (e) {}
  applyHomeRadarState(open);
}

// ---------- oei 少啲講嘢 ----------
function syncOeiQuietUI() {
  const quiet = Boolean(window.MascotOEI && window.MascotOEI.isQuiet && window.MascotOEI.isQuiet());
  const sw = v918El('sw-oeiQuiet');
  const btn = v918El('oeiQuietBtn');
  if (sw) sw.classList.toggle('is-on', quiet);
  if (btn) btn.setAttribute('aria-pressed', quiet ? 'true' : 'false');
}

function toggleOeiQuiet() {
  if (!window.MascotOEI || !window.MascotOEI.setQuiet) return;
  const next = !window.MascotOEI.isQuiet();
  window.MascotOEI.setQuiet(next);
  syncOeiQuietUI();
  showToast(next ? 'oei 會少啲講嘢，只會喺過關或者出錯時出現' : 'oei 會繼續陪你一齊練習');
}

// ---------- oei 錯誤提示 ----------
const OEI_ERROR_TIPS = [
  [/IndentationError|TabError/, '縮排唔啱，檢查下每層係咪 4 個空格'],
  [/SyntaxError/, '語法有問題，睇下有冇漏咗冒號 : 或者括號未配對'],
  [/NameError/, '有個變量名未定義，或者串錯咗'],
  [/TypeError/, '數據類型唔夾，例如字串同整數直接相加'],
  [/ZeroDivisionError/, '除咗零，檢查下除數'],
  [/IndexError/, '索引超出咗列表範圍'],
  [/ValueError/, '數值轉換出錯，例如 int() 收到唔係數字嘅字串'],
  [/KeyError/, '字典搵唔到呢個鍵'],
  [/AttributeError/, '呢個數據類型冇呢個方法']
];

function getOeiErrorHint() {
  if (!_editorErrLine) return '';
  const txt = String(_lastPyErrorText || '');
  let tip = '睇下錯誤訊息，改好再試';
  for (let i = 0; i < OEI_ERROR_TIPS.length; i++) {
    if (OEI_ERROR_TIPS[i][0].test(txt)) { tip = OEI_ERROR_TIPS[i][1]; break; }
  }
  return `第 ${_editorErrLine} 行有問題：${tip}。`;
}

// ---------- 過關蓋印 ----------
function initPassStamps() {
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  ['codePassedBadge', 'dqPassedBadge', 'drPassedBadge', 'mcqPassedBadge'].forEach((id) => {
    const badge = v918El(id);
    if (!badge || badge.dataset.stampBound) return;
    const card = badge.closest('.surface-card');
    if (!card) return;
    badge.dataset.stampBound = '1';
    card.classList.add('has-stamp');
    const stamp = document.createElement('div');
    stamp.className = 'pass-stamp';
    stamp.setAttribute('aria-hidden', 'true');
    stamp.innerHTML = '<span>過關</span>';
    card.appendChild(stamp);
    const sync = () => {
      const on = !badge.classList.contains('hidden');
      const was = stamp.classList.contains('is-on');
      stamp.classList.toggle('is-on', on);
      if (on && !was && !reduce && (Date.now() - _lastSubmitAt) < 20000) {
        stamp.classList.remove('is-stamping');
        void stamp.offsetWidth;
        stamp.classList.add('is-stamping');
      }
      if (!on) stamp.classList.remove('is-stamping');
    };
    if (typeof MutationObserver !== 'undefined') {
      new MutationObserver(sync).observe(badge, { attributes: true, attributeFilter: ['class'] });
    }
    sync();
  });
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (t && t.closest && t.closest('#submitCodeBtn, #dqSubmitBtn, #drSubmitBtn, #mcqSubmitBtn, [onclick*="submit"]')) _lastSubmitAt = Date.now();
  }, true);
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'Enter') _lastSubmitAt = Date.now();
  }, true);
}

// ---------- 課本例題：實際輸出與預期輸出逐行對比 ----------
function v918NormLine(x) {
  return String(x || '').replace(/\s+$/, '').replace(/：/g, ':');
}

function paintOutputDiff() {
  const a = v918El('diffActual');
  const e = v918El('diffExpected');
  if (!a || !e) return;
  const at = a.textContent || '';
  const et = e.textContent || '';
  const sig = at + '\u0000' + et;
  if (a.dataset.painted === sig) return;
  if (!at || at === '—' || !et || et === '—') { a.dataset.painted = sig; return; }
  const al = at.replace(/\s+$/, '').split('\n');
  const el = et.replace(/\s+$/, '').split('\n');
  const paint = (lines, other, cls) => lines.map((ln, i) => {
    const same = i < other.length && v918NormLine(ln) === v918NormLine(other[i]);
    return same ? escapeHtml(ln) : `<span class="${cls}">${escapeHtml(ln) || ' '}</span>`;
  }).join('\n');
  a.innerHTML = paint(al, el, 'diff-bad');
  e.innerHTML = paint(el, al, 'diff-want');
  a.dataset.painted = (a.textContent || '') + '\u0000' + (e.textContent || '');
}

function initOutputDiffPainter() {
  const a = v918El('diffActual');
  const e = v918El('diffExpected');
  if (!a || !e || typeof MutationObserver === 'undefined') return;
  let queued = false;
  const mo = new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; paintOutputDiff(); });
  });
  mo.observe(a, { childList: true, characterData: true, subtree: true });
  mo.observe(e, { childList: true, characterData: true, subtree: true });
}

// ---------- 快捷鍵提示（Mac 顯示 ⌘） ----------
function initKbdHints() {
  const isMac = /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent || '');
  if (!isMac) return;
  document.querySelectorAll('[data-kbd-hint] [data-mod]').forEach((k) => { k.textContent = '⌘'; });
  const run = document.querySelector('#coding-workbench button[onclick="runCode(false)"]');
  if (run) run.title = '執行（⌘ + Enter）';
  const sub = v918El('submitCodeBtn');
  if (sub) sub.title = '提交（⌘ + Shift + Enter）';
}

// ---------- 平板：螢幕鍵盤彈出時，符號列貼住鍵盤上方 ----------
function initHelperRowDock() {
  if (!window.visualViewport || !window.matchMedia || !window.matchMedia('(pointer: coarse)').matches) return;
  const row = v918El('editorHelperRow');
  const ed = v918El('codeEditor');
  if (!row || !ed) return;
  const spacer = document.createElement('div');
  spacer.className = 'helper-dock-spacer hidden';
  row.parentNode.insertBefore(spacer, row.nextSibling);
  const upd = () => {
    const vv = window.visualViewport;
    const kb = window.innerHeight - vv.height - vv.offsetTop;
    const focused = document.activeElement === ed;
    if (focused && kb > 120) {
      if (!row.classList.contains('is-docked')) {
        spacer.style.height = row.offsetHeight + 'px';
        spacer.classList.remove('hidden');
      }
      row.classList.add('is-docked');
      row.style.bottom = Math.max(0, kb) + 'px';
    } else {
      row.classList.remove('is-docked');
      row.style.bottom = '';
      spacer.classList.add('hidden');
    }
  };
  window.visualViewport.addEventListener('resize', upd);
  window.visualViewport.addEventListener('scroll', upd);
  ed.addEventListener('focus', () => setTimeout(upd, 60));
  ed.addEventListener('blur', () => setTimeout(upd, 120));
  // 撳符號鍵時唔好令編程框失去焦點（避免鍵盤收埋）
  row.addEventListener('mousedown', (e) => {
    if (row.classList.contains('is-docked') && e.target.closest('.key-chip')) e.preventDefault();
  });
}

function initV918UI() {
  // 目錄窄欄按鈕
  const aside = v918El('desktopCatalogSidebar');
  if (aside) {
    const btn = aside.querySelector('button[onclick="handleCatalogButton()"]');
    if (btn) {
      btn.setAttribute('onclick', 'onCatalogAsideButton()');
      btn.setAttribute('data-rail-btn', '1');
    }
  }
  if (document.body && typeof MutationObserver !== 'undefined') {
    new MutationObserver(() => {
      syncCatalogRailButton();
      if (document.body.dataset.tab === 'home') renderHomeRouteMap();
    }).observe(document.body, { attributes: true, attributeFilter: ['data-tab'] });
  }
  // 題庫載入後更新路線圖
  if (typeof window._hydrateLoadedModule === 'function' && !window._hydrateLoadedModule.v918) {
    const orig = window._hydrateLoadedModule;
    const wrapped = function () {
      const r = orig.apply(this, arguments);
      try { renderHomeRouteMap(); } catch (e) {}
      return r;
    };
    wrapped.v918 = true;
    window._hydrateLoadedModule = wrapped;
  }
  let radarOpen = false;
  try { radarOpen = localStorage.getItem(HOME_RADAR_KEY) === '1'; } catch (e) {}
  applyHomeRadarState(radarOpen);
  syncOeiQuietUI();
  initPassStamps();
  initOutputDiffPainter();
  initKbdHints();
  initHelperRowDock();
  renderHomeRouteMap();
}
