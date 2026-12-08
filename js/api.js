// =========================================================================
// PYTHON LAB v7.1 — GOOGLE OAUTH, GAS v6.1 API & ANTI-CHEAT AUDIT
// =========================================================================

const _silentAudit = {
  itemId: '',
  loadedAt: Date.now(),
  baselineLen: 0,
  lastLen: 0,
  keystrokes: 0,
  pasteAttempts: 0,
  programmaticInject: false,
  _ignoreInputUntil: 0
};

function resetSilentAudit(itemId, baselineText) {
  const len = String(baselineText || '').length;
  _silentAudit.itemId = String(itemId || '');
  _silentAudit.loadedAt = Date.now();
  _silentAudit.baselineLen = len;
  _silentAudit.lastLen = len;
  _silentAudit.keystrokes = 0;
  _silentAudit.pasteAttempts = 0;
  _silentAudit.programmaticInject = false;
  _silentAudit._ignoreInputUntil = Date.now() + 250;
}

function markAuditSystemFill(newText, updateBaseline = false) {
  const len = String(newText || '').length;
  _silentAudit.lastLen = len;
  if (updateBaseline) _silentAudit.baselineLen = len;
  _silentAudit._ignoreInputUntil = Date.now() + 250;
}

function captureSilentAuditSnapshot(submittedText) {
  const now = Date.now();
  const solveSec = Math.max(0, Math.round(((now - _silentAudit.loadedAt) / 1000) * 10) / 10);
  const subStr = String(submittedText || '');
  const charDelta = Math.max(0, subStr.length - _silentAudit.baselineLen);
  const isInject = _silentAudit.programmaticInject || (charDelta >= 20 && _silentAudit.keystrokes === 0);
  return {
    solveSec,
    keystrokes: _silentAudit.keystrokes,
    pasteAttempts: _silentAudit.pasteAttempts,
    programmaticInject: Boolean(isInject),
    charDelta
  };
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && typeof maybeRefreshAppConfig === 'function') maybeRefreshAppConfig();
  if (document.hidden) {
    state.hiddenAt = Date.now();
  } else if (state.hiddenAt) {
    const secs = Math.max(1, Math.round((Date.now() - state.hiddenAt) / 1000));
    state.hiddenAt = null;
    state.tabSwitches += 1;
    state.awaySeconds += secs;
  }
});

function decodeJwtPayload(token) {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64).split('').map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join('')
    );
    return JSON.parse(jsonPayload);
  } catch (e) { return null; }
}

function isIdTokenExpiredLocally(tok) {
  if (!tok) return true;
  const info = decodeJwtPayload(tok);
  if (!info || !info.exp) return true;
  const durMs = (typeof SESSION_DURATION_MS !== 'undefined') ? SESSION_DURATION_MS : (2 * 60 * 60 * 1000);
  try {
    const loginAt = Number(sessionStorage.getItem(typeof SESSION_LOGIN_AT_KEY !== 'undefined' ? SESSION_LOGIN_AT_KEY : 'hkdse_py_t1_login_at') || 0);
    if (loginAt > 0 && Date.now() >= (loginAt + durMs)) return true;
  } catch (e) {}
  const sessionExpMs = info.iat ? (Number(info.iat) * 1000 + durMs) : ((Number(info.exp) + 3600) * 1000);
  return sessionExpMs <= (Date.now() + 15000);
}

async function callCloudGrader(payload) {
  const url = getGasUrl();
  if (!url) return { status: 'no_gas', message: '尚未設定雲端服務網址。' };

  const isGradeReq = payload && (payload.action === 'grade' || payload.action === 'submit_and_grade');
  const idToken = payload.idToken || getIdToken();
  // v9.12 fix: 每次提交帶一個 reqId；網絡逾時自動重試時，後端唔會重複記錄／重複扣分
  const reqId = isGradeReq ? (Date.now().toString(36) + Math.random().toString(36).slice(2, 10)) : undefined;

  const graderPayload = {
    ...payload,
    ...(reqId ? { reqId } : {}),
    email: payload.email || (state.student ? state.student.email : ''),
    idToken,
    ...(isGradeReq ? {
      cls: state.student ? (state.student.cls || '') : '',
      no: state.student ? (state.student.no || '') : '',
      name: state.student ? (state.student.name || '') : '',
      tabSwitches: state.tabSwitches || 0,
      awaySeconds: state.awaySeconds || 0,
      silentAudit: captureSilentAuditSnapshot(
        payload.code || payload.userAns || payload.selected ||
        (payload.selectedMcqA !== undefined && payload.selectedMcqA !== null
          ? `A:${payload.selectedMcqA}${payload.selectedMcqB !== undefined && payload.selectedMcqB !== null ? ',B:' + payload.selectedMcqB : ''}`
          : (payload.selectedMcq !== undefined && payload.selectedMcq !== null ? String(payload.selectedMcq) : ''))
      )
    } : {})
  };

  const maxAttempts = isGradeReq ? 2 : 1;
  let lastErr = { status: 'error', message: '未能連線至雲端伺服器，請檢查網絡。' };

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 35000) : null;
    try {
      const resp = await fetch(url, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(graderPayload),
        ...(ctrl ? { signal: ctrl.signal } : {})
      });
      if (!resp.ok) {
        lastErr = { status: 'error', message: `雲端連線失敗（HTTP ${resp.status}）` };
        if (attempt < maxAttempts && resp.status >= 500) {
          await new Promise((r) => setTimeout(r, 1500));
          continue;
        }
        return lastErr;
      }
      const data = await resp.json();
      if (data && data.expired) {
        if (typeof promptReloginModal === 'function') promptReloginModal(data.message || '登入憑證已過期，請重新登入。');
        return data;
      }
      const isBusy = Boolean(data && (data.busy || (data.status === 'error' && String(data.message || '').includes('系統繁忙'))));
      if (isBusy && attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 1500));
        continue;
      }
      return data || { status: 'error', message: '雲端回應格式異常。' };
    } catch (e) {
      const isTimeout = e && e.name === 'AbortError';
      lastErr = { status: 'error', message: isTimeout ? '雲端回應逾時，請稍後再試。' : '未能連線至雲端伺服器，請檢查網絡。' };
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 1500));
        continue;
      }
      return lastErr;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  return lastErr;
}

async function logBlockedPasteInstant(contextLabel, itemId) {
  state.lastPasteBlocked = true;
  if (typeof playError === 'function') playError();
  if (!state.student) return;
  const idToken = getIdToken();
  if (!idToken || isIdTokenExpiredLocally(idToken)) return;
  await callCloudGrader({
    action: 'log_security_event',
    cls: state.student.cls || '',
    no: state.student.no || '',
    name: state.student.name || '',
    lesson: contextLabel,
    levelId: itemId || contextLabel,
    tier: '防貼上警告',
    tabSwitches: state.tabSwitches || 0,
    awaySeconds: state.awaySeconds || 0,
    aiFlags: ['嘗試複製貼上(已攔截並即時紀錄)'],
    code: '[BLOCKED_PASTE_ATTEMPT]',
    idToken
  });
}

// --- Dynamic Cloud Question Bank Loader ---

function resetLoadedModulesCache() {
  _v7LoadedModules.quest = false;
  _v7LoadedModules.textbook = false;
  _v7LoadedModules.practice = false;
  try {
    const toDel = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith('pl_qcache_')) toDel.push(k);
    }
    toDel.forEach((k) => sessionStorage.removeItem(k));
  } catch (e) {}
}

const _v7LoadedModules = { quest: false, textbook: false, practice: false };
const _v7LoadingPromises = {};

function _getSessionQCacheKey(mod) {
  const em = (state.student && state.student.email) ? String(state.student.email).toLowerCase() : 'anon';
  const t2 = state.term2OpenByTeacher ? '1' : '0';
  const ver = (typeof APP_VERSION !== 'undefined' ? APP_VERSION : 'v9');
  return `pl_qcache_${ver}_${mod}_${em}`;
}

function _hydrateLoadedModule(mod, items) {
  if (mod === 'quest') {
    LEVELS = items;
    _v7LoadedModules.quest = true;
    if (!state.userPicked.graded || !LEVELS.some((x) => x.id === state.activeId.graded)) {
      state.activeId.graded = pickFirstTodoId('quest');
    }
  } else if (mod === 'textbook') {
    TEXTBOOK_EXAMPLES = items;
    _v7LoadedModules.textbook = true;
    if (!state.userPicked.textbook || !TEXTBOOK_EXAMPLES.some((x) => x.id === state.activeId.textbook)) {
      state.activeId.textbook = pickFirstTodoId('textbook');
    }
  } else if (mod === 'practice') {
    PRACTICE_BANK = items;
    _v7LoadedModules.practice = true;
    const vis = getVisiblePracticeBank();
    if (!state.userPicked.extra || !vis.some((x) => x.id === state.activeId.extra)) {
      state.activeId.extra = pickFirstTodoId('practice');
    }
  }
  if (typeof syncHomeProgress === 'function') syncHomeProgress();
  if (state.tab !== 'home') { if (typeof renderCatalogIntoTargets === 'function') renderCatalogIntoTargets(); if (typeof renderPractice === 'function') renderPractice(); }
}

async function ensureModuleQuestionsLoaded(mod, forceReload = false, silent = false) {
  if (!forceReload && _v7LoadedModules[mod]) return true;
  const token = getIdToken();
  if (!token || isIdTokenExpiredLocally(token)) return false;

  if (!forceReload) {
    try {
      const cachedRaw = sessionStorage.getItem(_getSessionQCacheKey(mod));
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          _hydrateLoadedModule(mod, parsed);
          return true;
        }
      }
    } catch (e) {}
  }

  if (_v7LoadingPromises[mod]) return _v7LoadingPromises[mod];
  _v7LoadingPromises[mod] = (async () => {
    if (!silent && typeof setSyncIndicator === 'function') setSyncIndicator('載入中', 'syncing');
    try {
      const res = await callCloudGrader({ action: 'get_questions', module: mod, idToken: token });
      if (!res || res.status !== 'ok' || !Array.isArray(res.items)) {
        if (!silent && typeof setSyncIndicator === 'function') setSyncIndicator('未同步', 'warn');
        return false;
      }
      try { sessionStorage.setItem(_getSessionQCacheKey(mod), JSON.stringify(res.items)); } catch (e) {}
      _hydrateLoadedModule(mod, res.items);
      if (!silent && typeof setSyncIndicator === 'function') setSyncIndicator('已同步', 'ok');
      return true;
    } catch (e) {
      if (!silent && typeof setSyncIndicator === 'function') setSyncIndicator('未同步', 'warn');
      return false;
    } finally {
      if (typeof setSyncIndicator === 'function') {
        const lbl = document.getElementById('syncLabel');
        if (lbl && lbl.textContent === '載入中') setSyncIndicator('已同步', 'ok');
      }
    }
  })();

  try { return await _v7LoadingPromises[mod]; } finally { delete _v7LoadingPromises[mod]; }
}

function prefetchAllModulesInBackground() {
  if (!getIdToken()) return;
  setTimeout(() => {
    ['quest', 'textbook', 'practice'].forEach((m) => {
      if (!_v7LoadedModules[m]) ensureModuleQuestionsLoaded(m, false, true);
    });
  }, 200);
}

async function loadCloudProgressByEmail(email) {
  const idToken = getIdToken();
  if (!idToken || isIdTokenExpiredLocally(idToken)) return null;
  if (typeof setSyncIndicator === 'function') setSyncIndicator('同步中', 'syncing');
  try {
    const res = await callCloudGrader({ action: 'load_progress', idToken, targetEmail: email });
    if (res && (res.status === 'success' || res.status === 'ok' || res.ok) && res.progress) {
      // v9.13：改用後端簽發的 2 小時登入憑證（Google 憑證只有 1 小時效期）
      if (res.sessionToken) {
        try { sessionStorage.setItem('hkdse_py_id_token', res.sessionToken); } catch (e) {}
        if (state.student) state.student.idToken = res.sessionToken;
      }
      const p = res.progress;
      state.xp = Number(p.xp || 0);
      state.penalty = Number(p.penalty || 0);
      state.completed = { ...(p.completed || {}) };
      tbState.done = { ...(p.tbDone || {}) };
      practiceState.done = { ...(p.practiceDone || {}) };
      practiceState.revealed = { ...(p.practiceRevealed || {}) };
      const codes = p.latestPassedCode || p.latestCode || {};
      state.passedCode = { ...state.passedCode, ...codes };
      if (state.student) {
        if (!state.student.cls && p.cls) state.student.cls = p.cls;
        if (!state.student.no && p.no) state.student.no = p.no;
        if (!state.student.name && p.name) state.student.name = p.name;
      }
      // Refresh first-todo targets once real progress arrives
      if (!state.userPicked.graded && _v7LoadedModules.quest) state.activeId.graded = pickFirstTodoId('quest');
      if (!state.userPicked.textbook && _v7LoadedModules.textbook) state.activeId.textbook = pickFirstTodoId('textbook');
      if (!state.userPicked.extra && _v7LoadedModules.practice) state.activeId.extra = pickFirstTodoId('practice');

      if (typeof syncHomeProgress === 'function') syncHomeProgress();
      if (state.tab !== 'home') { if (typeof renderCatalogIntoTargets === 'function') renderCatalogIntoTargets(); if (typeof renderPractice === 'function') renderPractice(); }
      return p;
    }
    return null;
  } finally {
    if (typeof setSyncIndicator === 'function') setSyncIndicator('已同步', 'ok');
  }
}

function applyAuthoritativeGradeResult(res) {
  if (!res || res.status !== 'ok') return;
  if (typeof res.xp === 'number') state.xp = res.xp;
  if (typeof res.penalty === 'number') state.penalty = res.penalty;
  if (res.completed && typeof res.completed === 'object') state.completed = { ...res.completed };
  if (res.tbDone && typeof res.tbDone === 'object') tbState.done = { ...res.tbDone };
  if (res.practiceDone && typeof res.practiceDone === 'object') practiceState.done = { ...res.practiceDone };
  if (typeof syncHomeProgress === 'function') syncHomeProgress();
}

async function fetchTeacherAnswer(kind, id) {
  const cacheKey = `${kind}:${id}`;
  if (state.teacherAnsCache[cacheKey]) return { status: 'ok', data: state.teacherAnsCache[cacheKey] };
  const idToken = getIdToken();
  if (!idToken) return { status: 'error', message: '請重新以老師帳戶登入。' };
  const res = await callCloudGrader({ action: 'teacher_answer', kind, id, idToken });
  if (res && res.status === 'ok' && res.data) {
    state.teacherAnsCache[cacheKey] = res.data;
  }
  return res;
}

let _lastAppConfigAt = 0;
function maybeRefreshAppConfig() {
  if (Date.now() - _lastAppConfigAt > 5 * 60 * 1000) fetchAppConfig();
}

async function fetchAppConfig() {
  _lastAppConfigAt = Date.now();
  const prevOpen = Boolean(state.term2OpenByTeacher);
  const res = await callCloudGrader({ action: 'getAppConfig' });
  if (res && res.status === 'ok') {
    // v9.13：老師按「清除題庫快取」後題庫版本會改變，已開住網頁的學生自動重新載入題目
    if (res.bankVersion) {
      const verKey = 'pl_t1_bank_ver';
      let prevVer = '';
      try { prevVer = localStorage.getItem(verKey) || ''; } catch (e) {}
      if (prevVer !== res.bankVersion) {
        try { localStorage.setItem(verKey, res.bankVersion); } catch (e) {}
        if (prevVer) {
          const loadedMods = ['quest', 'textbook', 'practice'].filter((m) => _v7LoadedModules[m]);
          resetLoadedModulesCache();
          if (state.student) loadedMods.forEach((m) => ensureModuleQuestionsLoaded(m, true, true));
        }
      }
    }
    const nextOpen = Boolean(res.term2Unlocked);
    state.term2OpenByTeacher = nextOpen;
    const sw = document.getElementById('sw-unlockTerm2');
    if (sw) sw.classList.toggle('is-on', nextOpen);
    if (prevOpen !== nextOpen) {
      if (typeof syncHomeProgress === 'function') syncHomeProgress();
      if (state.tab === 'graded') {
        if (typeof renderCatalogIntoTargets === 'function') renderCatalogIntoTargets();
        if (typeof renderPractice === 'function') renderPractice();
      }
      if (state.student && _v7LoadedModules.quest) {
        ensureModuleQuestionsLoaded('quest', true, true);
      }
    }
  }
}

// v9.16.8：排行榜有同學姓名，要登入先顯示（後端亦會拒絕未登入嘅請求）
function renderLeaderboardsLocked() {
  ['lbOverallBody', 'lbSelfBody'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = '<div class="py-5 text-center t-ctrl" style="color: var(--ink-muted);">🔒 登入後先會顯示</div>';
  });
  ['lbOverallMy', 'lbSelfMy'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) { el.textContent = ''; el.classList.add('hidden'); }
  });
}

async function fetchHomeLeaderboard() {
  const email = state.student ? state.student.email : '';
  const idToken = getIdToken();
  if (!email || !idToken) { renderLeaderboardsLocked(); return; }
  const res = await callCloudGrader({ action: 'getLeaderboard', email, idToken });
  if (!state.student) { renderLeaderboardsLocked(); return; }
  if (res && res.needLogin) { renderLeaderboardsLocked(); return; }
  if (res && res.ok && res.leaderboards && typeof renderHomeLeaderboards === 'function') {
    renderHomeLeaderboards(res.leaderboards, res.myRank || {});
  }
}

async function fetchHomeStudentProfile(targetEmail = '') {
  const idToken = getIdToken();
  if (!idToken || isIdTokenExpiredLocally(idToken)) return;
  const payload = { action: 'getStudentProfile', idToken };
  if (targetEmail) payload.targetEmail = targetEmail;
  const res = await callCloudGrader(payload);
  if (res && res.ok && res.profile) {
    if (res.isTeacher && res.allProfiles) {
      state.teacherProfilesMap = res.allProfiles;
      if (typeof populateTeacherStudentSelect === 'function') {
        populateTeacherStudentSelect(res.studentList || []);
      }
    }
    const activeProf = (targetEmail && state.teacherProfilesMap && state.teacherProfilesMap[targetEmail])
      ? state.teacherProfilesMap[targetEmail]
      : res.profile;
    if (typeof renderHomeProfile === 'function') renderHomeProfile(activeProf);
  }
}

// =========================================================================
// v9.16.5：自動錯誤記錄 —— 網頁出現程式錯誤時，自動送去後端「Errors」工作表
// （每次開網頁最多送 8 條；同一個錯誤只送一次；送唔到都唔會影響同學使用）
// =========================================================================
(function () {
  const MAX_PER_PAGE = 8;
  const seen = {};
  let sent = 0;

  function currentContext() {
    let tab = '';
    let qid = '';
    try {
      tab = (typeof state !== 'undefined' && state && state.tab) ? state.tab : '';
      if (tab && tab !== 'home' && tab !== 'sandbox' && typeof getActiveQuestion === 'function') {
        const q = getActiveQuestion();
        qid = q ? q.id : '';
      }
    } catch (e) {}
    return { tab, qid };
  }

  function reportClientError(kind, message, source, stack) {
    try {
      const msg = String(message || '').slice(0, 500);
      if (!msg || msg === 'Script error.') return; // 跨網域腳本（例如瀏覽器擴充功能）冇詳細資料，唔記錄
      const key = kind + '|' + msg + '|' + String(source || '');
      if (seen[key] || sent >= MAX_PER_PAGE) return;
      seen[key] = true;
      sent += 1;
      const url = (typeof getGasUrl === 'function') ? getGasUrl() : '';
      if (!url) return;
      const ctx = currentContext();
      let idToken = '';
      try { idToken = (typeof getIdToken === 'function') ? getIdToken() : ''; } catch (e) {}
      const payload = {
        action: 'log_client_error',
        idToken,
        kind,
        message: msg,
        source: String(source || '').slice(0, 300),
        stack: String(stack || '').slice(0, 1500),
        tab: ctx.tab,
        qid: ctx.qid,
        version: (typeof APP_VERSION !== 'undefined') ? APP_VERSION : '',
        page: String(location.pathname || '').slice(0, 200),
        ua: String(navigator.userAgent || '').slice(0, 200)
      };
      fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
        keepalive: true
      }).catch(() => {});
    } catch (e) {}
  }

  window.addEventListener('error', (ev) => {
    // 圖片／檔案載入失敗（ev.target 唔係 window）都記錄低
    if (ev && ev.target && ev.target !== window && (ev.target.src || ev.target.href)) {
      const el = ev.target;
      // v9.17.3：第一次失敗由 index.html <head> 嘅處理器自動重試，唔記錄；重試都失敗先記錄
      if (ev.plRetry) return;
      // 離開／重新整理頁面時被瀏覽器中斷嘅載入唔算錯誤
      if (document.visibilityState === 'hidden') return;
      reportClientError('resource', '載入失敗：' + (el.src || el.href), el.tagName || '', '');
      return;
    }
    const err = ev && ev.error;
    const where = ev ? `${ev.filename || ''}:${ev.lineno || 0}:${ev.colno || 0}` : '';
    reportClientError('error', (ev && ev.message) || (err && err.message) || '', where, err && err.stack);
  }, true);

  window.addEventListener('unhandledrejection', (ev) => {
    const r = ev ? ev.reason : null;
    const msg = (r && r.message) ? r.message : String(r);
    // v9.17.3：「Load failed」／「Failed to fetch」係網絡中斷（例如 Wi-Fi 唔穩、關閉分頁），分類為 network，唔當程式錯誤
    const isNet = /^(Load failed|Failed to fetch|NetworkError when attempting to fetch resource\.?)$/i.test(String(msg).trim());
    if (isNet && (document.visibilityState === 'hidden' || navigator.onLine === false)) return;
    reportClientError(isNet ? 'network' : 'promise', isNet ? ('網絡中斷：' + msg) : msg, '', r && r.stack);
  });

  window.reportClientError = reportClientError;
})();
