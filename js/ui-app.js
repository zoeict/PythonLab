
// --- Clean, Short Chinese-Only Catalog Titles (Zero English Supplements) ---
function shortenCatalogTitle(raw) {
  let s = String(raw || '').trim();
  if (!s) return '';
  // Remove parentheticals containing English letters (e.g. （temp 暫存原則）, (Parallel Lists), (In-place Reverse))
  s = s.replace(/[（(][^）)]*[A-Za-z][^）)]*[）)]/g, '');
  // Remove standalone English/operator tokens and leftover colons/slashes
  s = s.replace(/\b[A-Za-z][A-Za-z0-9_.+-]*\b/g, '');
  s = s.replace(/\/\/|%|==|!=|<=|>=|\.\.\./g, '');
  s = s.replace(/[：:]\s*$/g, '').replace(/^\s*[：:·\-—]+/g, '');
  s = s.replace(/\s*[（(]\s*[）)]\s*/g, '');
  s = s.replace(/\s{2,}/g, ' ').replace(/\s*與\s*$/g, '').replace(/^與\s*/g, '').trim();
  // Trim overly long titles concisely
  if (s.length > 15) s = s.slice(0, 15);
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
    label.textContent = '深色';
    icon.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  } else {
    label.textContent = '日光';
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
  state.activeSubCode = '1.1';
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
      box.innerHTML = '<div class="py-5 text-center t-mono" style="color: var(--ink-muted);">暫未有上榜紀錄</div>';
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
  document.body.dataset.tab = state.tab;
  state.tab = tabName;
  state.filter = 'all';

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
        <input type="text" value="${escapeHtml(state.drawerSearch)}" oninput="setDrawerSearch(this.value)" placeholder="搜尋結構、關鍵字或題目..." class="w-full surface-well px-3 py-2 t-ctrl outline-none" style="color: var(--ink-primary);" />
        <div class="space-y-1.5">${listHtml}</div>
      `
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
    showToast('請先完成上一課全部題目', true);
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
          runCode(false);
          return;
        }
        if (e.key === 'Tab') {
          e.preventDefault();
          insertCode('    ');
          return;
        }
        if (e.key === 'Enter') {
          const s = el.selectionStart || 0;
          const lineStart = el.value.lastIndexOf('\n', s - 1) + 1;
          const curLine = el.value.slice(lineStart, s);
          const indent = (curLine.match(/^\s*/) || [''])[0];
          const extra = curLine.trimEnd().endsWith(':') ? '    ' : '';
          e.preventDefault();
          el.value = el.value.slice(0, s) + '\n' + indent + extra + el.value.slice(el.selectionEnd || s);
          el.selectionStart = el.selectionEnd = s + 1 + indent.length + extra.length;
          _silentAudit.keystrokes += 1;
          markAuditSystemFill(el.value);
          updateLineNumbers();
          return;
        }
      }
      if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key && (e.key.length === 1 || e.key === 'Enter' || e.key === 'Backspace')) {
        _silentAudit.keystrokes += 1;
      }
      if ((e.ctrlKey || e.metaKey) && String(e.key || '').toLowerCase() === 'v' && !isTeacherUser() && state.tab !== 'graded') {
        e.preventDefault();
        if (e.repeat) return;
        _silentAudit.pasteAttempts += 1;
        const q = getActiveQuestion();
        logBlockedPasteInstant(state.tab, q ? q.id : state.tab);
        showToast('已攔截貼上操作，請親手輸入程式碼', true);
        if (window.MascotOEI) window.MascotOEI.react('paste_block');
      }
    });

    ['paste', 'drop'].forEach((ev) => {
      el.addEventListener(ev, (e) => {
        if (isTeacherUser() || state.tab === 'graded') return;
        e.preventDefault();
        _silentAudit.pasteAttempts += 1;
        const q = getActiveQuestion();
        logBlockedPasteInstant(state.tab, q ? q.id : state.tab);
        showToast('已攔截貼上操作，請親手輸入', true);
        if (window.MascotOEI) window.MascotOEI.react('paste_block');
      });
    });

    el.addEventListener('compositionend', (e) => {
      const txt = String((e && e.data) || '');
      if (txt.length > 0) _silentAudit.keystrokes += txt.length;
    });

    el.addEventListener('input', (e) => {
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
}

// --- Boot Application ---
window.addEventListener('DOMContentLoaded', () => {
  renderThemeUI();
  syncVersionMetaUI();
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
        insertSandboxCode('    ');
        return;
      }
      if (e.key === 'Enter') {
        const s = ed.selectionStart || 0;
        const lineStart = ed.value.lastIndexOf('\n', s - 1) + 1;
        const curLine = ed.value.slice(lineStart, s);
        const indent = (curLine.match(/^\s*/) || [''])[0];
        const extra = curLine.trimEnd().endsWith(':') ? '    ' : '';
        e.preventDefault();
        ed.value = ed.value.slice(0, s) + '\n' + indent + extra + ed.value.slice(ed.selectionEnd || s);
        ed.selectionStart = ed.selectionEnd = s + 1 + indent.length + extra.length;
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
  if (tbody) tbody.innerHTML = '<tr><td colspan="2" class="py-2 text-center" style="color: var(--ink-muted);">正在追蹤變數變化...</td></tr>';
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
    if (lineBox) lineBox.textContent = '點擊「Dry-Run」或「重跑」開始追蹤';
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
    tbody.innerHTML = '<tr><td colspan="2" class="py-2 text-center" style="color: var(--ink-muted);">此行尚未建立變數（按「下一步」查看賦值結果）</td></tr>';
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
      saveDraft(state.tab === 'textbook' ? 'tb' : 'code', q.id, ed.value || '');
      localStorage.setItem('pl_t1_draft_' + q.id, ed.value || '');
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

function isTierSelectable(q) {
  return Boolean(q && state.tab === 'graded' && q.type === 'py' && (Number(q.tier) === 3 || Number(q.tier) === 4));
}

function getTierDiffMode(q) {
  if (!isTierSelectable(q)) return 1;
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
  if (btn) btn.setAttribute('aria-pressed', isTwoStar ? 'true' : 'false');
  if (lbl) lbl.textContent = isTwoStar ? '★★ 難度二星（空白挑戰）' : '★ 難度一星（引導填空）';
  if (badge) {
    badge.textContent = isTwoStar ? 'ON' : 'OFF';
    badge.style.background = isTwoStar ? 'var(--accent-lemon-soft)' : 'var(--bg-well)';
    badge.style.color = isTwoStar ? 'var(--ink-primary)' : 'var(--ink-secondary)';
  }
  if (synGrp) synGrp.classList.toggle('hidden', isTwoStar);
  if (helperRow) {
    const hasZh = Boolean(zhSlot && zhSlot.children && zhSlot.children.length > 0);
    helperRow.classList.toggle('hidden', isTwoStar && !hasZh);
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
  if (editor) {
    try { localStorage.setItem('pl_t1_draft_' + q.id + '_d' + curMode, editor.value || ''); } catch (e) {}
  }
  _tierDiffPref[q.id] = targetMode;
  syncTierDiffUI(q);
  if (editor) {
    let savedModeDraft = null;
    try { savedModeDraft = localStorage.getItem('pl_t1_draft_' + q.id + '_d' + targetMode); } catch (e) {}
    editor.value = (savedModeDraft !== null) ? savedModeDraft : getEffectiveStarter(q);
    markAuditSystemFill(editor.value);
    updateLineNumbers();
  }
  showToast(targetMode === 2 ? '已切換至 ★★ 難度二星（空白挑戰，僅保留中文字快捷按鈕）' : '已切換至 ★ 難度一星（引導填空）');
}
