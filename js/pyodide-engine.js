// =========================================================================
// PYTHON LAB v7.1 — PYODIDE WASM, AST CHECKER, LIVE DRY-RUN & AUDIO
// (Fixed escaped newlines + try/catch guards + rich Dry-Run steps)
// =========================================================================

let _audioCtx = null;
function playTone(freq, dur = 0.06, type = 'sine', vol = 0.04) {
  if (!state.soundOn) return;
  try {
    if (!_audioCtx) _audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (_audioCtx.state === 'suspended') _audioCtx.resume();
    const osc = _audioCtx.createOscillator();
    const gain = _audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, _audioCtx.currentTime);
    gain.gain.setValueAtTime(vol, _audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, _audioCtx.currentTime + dur);
    osc.connect(gain);
    gain.connect(_audioCtx.destination);
    osc.start();
    osc.stop(_audioCtx.currentTime + dur);
  } catch (e) {}
}
function playSuccess() {
  playTone(523, 0.08, 'triangle', 0.06);
  setTimeout(() => playTone(659, 0.08, 'triangle', 0.06), 80);
  setTimeout(() => playTone(784, 0.14, 'triangle', 0.07), 160);
}
function playError() {
  playTone(180, 0.12, 'sawtooth', 0.045);
  setTimeout(() => playTone(140, 0.14, 'sawtooth', 0.045), 100);
}

const PY_AST_CHECKER = `
import ast, json, io, tokenize

def _hkdse_check_code(code_str, forbidden_calls):
    issues = []
    ai_flags = []
    try:
        tree = ast.parse(code_str)
    except SyntaxError as e:
        return json.dumps({"syntax_error": f"第 {e.lineno} 行語法錯誤：{e.msg}", "issues": [], "ai_flags": []})

    try:
        for tok in tokenize.generate_tokens(io.StringIO(code_str).readline):
            if tok.type == tokenize.OP and tok.string == ";":
                issues.append(f"第 {tok.start[0]} 行不可使用分號 ; 合併語句，請拆成獨立行。")
    except tokenize.TokenError:
        pass

    for node in ast.walk(tree):
        ln = getattr(node, "lineno", "?")
        if isinstance(node, ast.AugAssign):
            issues.append(f"第 {ln} 行不可使用簡寫運算符（如 +=、-=），請改用標準寫法（例如 x = x + 1）。")
        elif isinstance(node, ast.Assign):
            for t in node.targets:
                if isinstance(t, (ast.Tuple, ast.List)):
                    issues.append(f"第 {ln} 行不可使用單行多重賦值或元組交換，請拆成獨立行或使用 temp 變量。")
        elif isinstance(node, (ast.ListComp, ast.DictComp, ast.SetComp)):
            ai_flags.append(f"超綱語法(ListComp L{ln})")
        elif isinstance(node, ast.Lambda):
            ai_flags.append(f"超綱語法(lambda L{ln})")
        elif isinstance(node, ast.JoinedStr):
            ai_flags.append(f"超綱語法(f-string L{ln})")
        elif isinstance(node, ast.Call):
            fn = ""
            if isinstance(node.func, ast.Name): fn = node.func.id
            elif isinstance(node.func, ast.Attribute): fn = node.func.attr
            if fn in ("enumerate", "zip", "map", "filter"):
                ai_flags.append(f"超綱函數({fn} L{ln})")
            if fn in forbidden_calls:
                issues.append(f"第 {ln} 行本題禁止使用內置函數 {fn}()，請自行以循環編寫算法。")

    return json.dumps({"syntax_error": "", "issues": issues, "ai_flags": ai_flags})
`;

function resetVirtualFiles(extraCheckFile = '') {
  if (!state.pyodide) return;
  try {
    state.pyodide.FS.writeFile('data.txt', '10/06#Rainy\n11/06#Cloudy\n12/06#Sunny\n');
    state.pyodide.FS.writeFile('out.txt', 'Today is Monday.\n');
    const cf = String(extraCheckFile || '').trim();
    if (cf && cf !== 'data.txt' && cf !== 'out.txt') {
      try { state.pyodide.FS.unlink(cf); } catch (e2) {}
    }
  } catch (e) {}
}

let _pyodideInitPromise = null;
async function initPyodideEngine() {
  if (state.pyodide) return state.pyodide;
  if (_pyodideInitPromise) return _pyodideInitPromise;
  _pyodideInitPromise = (async () => {
    try {
      // Wait up to 8s if defer script is still loading
      let tries = 0;
      while (typeof loadPyodide !== 'function' && tries < 40) {
        await new Promise((r) => setTimeout(r, 200));
        tries++;
      }
      // v9.17.3：網絡唔穩時自動重試（最多 3 次，每次等耐啲），全部失敗先記錄錯誤
      const PYO_URL = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';
      let lastErr = null;
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          if (typeof loadPyodide !== 'function') {
            await new Promise((resolve) => {
              const sc = document.createElement('script');
              sc.src = PYO_URL + 'pyodide.js?retry=' + attempt + '_' + Date.now();
              sc.onload = resolve; sc.onerror = resolve;
              document.head.appendChild(sc);
            });
          }
          if (typeof loadPyodide !== 'function') throw new Error('pyodide.js 未能載入');
          state.pyodide = await loadPyodide({ indexURL: PYO_URL });
          state.pyodide.runPython(PY_AST_CHECKER);
          resetVirtualFiles();
          state.pyodideReady = true;
          return state.pyodide;
        } catch (e) {
          lastErr = e;
          state.pyodide = null;
          console.warn('Pyodide init attempt ' + attempt + ' failed:', e);
          if (attempt < 3) await new Promise((r) => setTimeout(r, 1500 * attempt));
        }
      }
      throw lastErr || new Error('unknown');
    } catch (err) {
      console.warn('Pyodide init error:', err);
      if (typeof window.reportClientError === 'function') window.reportClientError('pyodide', 'Python 引擎載入失敗（已重試 3 次）：' + String((err && err.message) || err), 'initPyodideEngine', err && err.stack);
      _pyodideInitPromise = null;
      return null;
    }
  })();
  return _pyodideInitPromise;
}

function checkCodeAst(code, forbiddenCalls) {
  if (!state.pyodide) {
    const issues = [];
    if (/;/.test(code)) issues.push('不可使用分號 ; 合併語句，請拆成獨立行。');
    if (/(\+=|-=|\*=|\/=)/.test(code)) issues.push('不可使用 +=／-= 簡寫，請改用標準寫法（如 x = x + 1）。');
    return { syntax_error: '', issues, ai_flags: [] };
  }
  try {
    state.pyodide.globals.set('_chk_code', code);
    state.pyodide.globals.set('_chk_forb', forbiddenCalls || []);
    const raw = state.pyodide.runPython('_hkdse_check_code(_chk_code, list(_chk_forb))');
    return JSON.parse(raw);
  } catch (e) {
    return { syntax_error: '語法檢查錯誤：' + String(e.message || e), issues: [], ai_flags: [] };
  }
}

async function runPythonCode(code, stdinStr, checkFile = '') {
  if (!state.pyodide) {
    await initPyodideEngine();
  }
  if (!state.pyodide) {
    return { ok: false, error: 'Python 3 引擎正在載入中，請稍候數秒再試。', output: '' };
  }
  try {
    resetVirtualFiles(checkFile);
    state.pyodide.globals.set('_user_code', String(code || ''));
    state.pyodide.globals.set('_user_stdin', String(stdinStr || ''));
    state.pyodide.globals.set('_check_file', String(checkFile || ''));
    const runner = `
import io, os as _os, sys as _sys, time as _time, contextlib
_lines = _user_stdin.splitlines()
_it = iter(_lines)
_eof_cnt = 0
def _fake_input(prompt=""):
    global _eof_cnt
    try:
        return next(_it)
    except StopIteration:
        _eof_cnt += 1
        if _eof_cnt > 3:
            raise EOFError("測試輸入已用盡（請檢查 input() 次數或 while 終止條件）。")
        return ""
_buf = io.StringIO()
_err = ""
_steps = 0
_MAX_STEPS = 25000
_t0 = _time.monotonic()
def _loop_guard(frame, event, arg):
    global _steps
    if event == "line":
        _steps += 1
        if _steps > _MAX_STEPS or (_steps % 500 == 0 and (_time.monotonic() - _t0) > 2.0):
            raise RuntimeError("程式執行步數超過安全上限（疑似無限循環），已自動中止！")
    return _loop_guard
try:
    _ns = {"__name__": "__main__", "input": _fake_input}
    _sys.settrace(_loop_guard)
    with contextlib.redirect_stdout(_buf):
        exec(compile(_user_code, "<student.py>", "exec"), _ns)
except Exception as e:
    import traceback as _tbm
    _lns = [f.lineno for f in _tbm.extract_tb(e.__traceback__) if f.filename == "<student.py>"]
    if isinstance(e, SyntaxError) and getattr(e, "lineno", None): _lns = [e.lineno]
    _err = (f"第 {_lns[-1]} 行出錯 → " if _lns else "") + f"{type(e).__name__}: {e}"
finally:
    _sys.settrace(None)
_final_out = _buf.getvalue()
if len(_final_out) > 20000:
    _final_out = _final_out[:20000] + chr(10) + "...（輸出過長已截斷）"
if _check_file and not _err:
    if _os.path.exists(_check_file):
        with open(_check_file, "r", encoding="utf-8") as _cf:
            _final_out = _cf.read()
    else:
        _err = "找不到指定輸出檔案：" + _check_file
(_final_out, _err)
`;
    const pyRes = state.pyodide.runPython(runner);
    const res = pyRes.toJs();
    if (typeof pyRes.destroy === 'function') pyRes.destroy();
    return { ok: !res[1], output: String(res[0] || '').trim(), error: String(res[1] || '') };
  } catch (e) {
    return { ok: false, output: '', error: '執行引擎異常：' + String(e.message || e) };
  }
}

// --- Live Dry-Run Tracer (sys.settrace) ---
const liveTrace = { codeLines: [], steps: [], idx: 0, timer: null, error: '' };

async function runLiveTrace(code, stdinStr) {
  if (!state.pyodide) {
    await initPyodideEngine();
  }
  if (!state.pyodide) {
    return { ok: false, error: 'Python 3 引擎載入中，請稍候數秒再試。', steps: [] };
  }
  try {
    resetVirtualFiles();
    state.pyodide.globals.set('_tr_code', String(code || ''));
    state.pyodide.globals.set('_tr_stdin', String(stdinStr || ''));
    const pyTracer = `
import sys, io, json, contextlib
_lines = _tr_stdin.splitlines()
_it = iter(_lines)
def _tr_input(prompt=""):
    try: return next(_it)
    except StopIteration: return ""
_steps = []
_buf = io.StringIO()
_err = ""
def _safe_val(v):
    if isinstance(v, (int, float, bool, str)): return v
    if isinstance(v, list): return [_safe_val(x) for x in v[:16]]
    return str(v)[:30]
def _tracer(frame, event, arg):
    if frame.f_code.co_filename != "<trace.py>": return None
    if event in ("line", "return"):
        if len(_steps) >= 85: raise RuntimeError("追蹤步數已達上限 85 步")
        snap = {}
        for k, v in frame.f_locals.items():
            if k.startswith("_") or callable(v) or type(v).__name__ == "module": continue
            snap[k] = _safe_val(v)
        _steps.append({"line": frame.f_lineno, "event": event, "vars": snap, "out": _buf.getvalue().strip()})
    return _tracer
try:
    _ns = {"__name__": "__main__", "input": _tr_input}
    sys.settrace(_tracer)
    with contextlib.redirect_stdout(_buf):
        exec(compile(_tr_code, "<trace.py>", "exec"), _ns)
except Exception as e:
    _err = f"{type(e).__name__}: {e}"
finally:
    sys.settrace(None)
json.dumps({"steps": _steps, "error": _err}, ensure_ascii=False)
`;
    const raw = state.pyodide.runPython(pyTracer);
    const parsed = JSON.parse(raw);
    return { ok: !parsed.error, steps: parsed.steps || [], error: parsed.error || '' };
  } catch (e) {
    return { ok: false, steps: [], error: 'Dry-Run 追蹤錯誤：' + String(e.message || e) };
  }
}

// --- Markdown Renderer for Extra Practice ---
function renderPracticeMd(md) {
  if (!md) return '';
  const codeBlocks = [];
  let text = String(md).replace(/\r\n/g, '\n').replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g, (_, lang, code) => {
    const idx = codeBlocks.length;
    codeBlocks.push(`<pre class="surface-well p-3.5 t-mono text-[13px] leading-6 overflow-x-auto my-2" style="color: var(--ink-primary);">${escapeHtml(code.replace(/\n$/, ''))}</pre>`);
    return `@@CODEBLOCK_${idx}@@`;
  });

  function fmtInline(s) {
    let out = escapeHtml(s);
    out = out.replace(/\$([^$\n]+)\$/g, (full, expr) => {
      if (/[\u4e00-\u9fff|`|「」『』，。；：]/.test(expr)) return full;
      return expr.trim()
        .replace(/\\rightarrow/g, '→').replace(/\\leftarrow/g, '←')
        .replace(/\\ge/g, '≥').replace(/\\le/g, '≤').replace(/\\neq/g, '≠')
        .replace(/\\times/g, '×').replace(/\\div/g, '÷').replace(/\\dots/g, '…')
        .replace(/\\log/g, 'log').replace(/\^2/g, '²').replace(/\^3/g, '³');
    });
    out = out.replace(/`([^`]+)`/g, '<code class="t-mono px-1.5 py-0.5 rounded-md" style="background: var(--bg-well); border: 1px solid var(--hairline);">$1</code>');
    out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    return out;
  }

  const lines = text.split('\n');
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (!trimmed) { i++; continue; }
    if (/^@@CODEBLOCK_(\d+)@@$/.test(trimmed)) {
      out.push(codeBlocks[Number(trimmed.match(/^@@CODEBLOCK_(\d+)@@$/)[1])]);
      i++; continue;
    }
    const imgMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
    if (imgMatch) {
      const alt = escapeHtml(imgMatch[1] || '流程圖');
      const src = escapeHtml(imgMatch[2]);
      out.push(`<div class="flowchart-figure my-2.5"><img src="${src}" alt="${alt}" class="flowchart-img" loading="lazy" /></div>`);
      i++; continue;
    }
    if (trimmed.startsWith('|') && i + 1 < lines.length && /^\|[\s:\-|]+\|$/.test(lines[i + 1].trim())) {
      const tblLines = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) { tblLines.push(lines[i].trim()); i++; }
      const parseRow = (r) => r.replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
      const headers = parseRow(tblLines[0]);
      const bodyRows = tblLines.slice(2).map(parseRow);
      let thtml = '<div class="my-2 overflow-x-auto"><table class="w-full t-mono border-collapse" style="border: 1px solid var(--hairline);"><thead><tr style="background: var(--bg-well);">';
      headers.forEach((h) => { thtml += `<th class="px-2.5 py-1.5 text-left font-bold" style="border: 1px solid var(--hairline);">${fmtInline(h)}</th>`; });
      thtml += '</tr></thead><tbody>';
      bodyRows.forEach((row) => {
        thtml += '<tr>';
        row.forEach((cell) => { thtml += `<td class="px-2.5 py-1.5" style="border: 1px solid var(--hairline);">${fmtInline(cell)}</td>`; });
        thtml += '</tr>';
      });
      thtml += '</tbody></table></div>';
      out.push(thtml);
      continue;
    }
    let pHtml = fmtInline(lines[i]).replace(/@@CODEBLOCK_(\d+)@@/g, (_, idx) => codeBlocks[Number(idx)]);
    out.push(`<p class="m-0">${pHtml}</p>`);
    i++;
  }
  return out.join('');
}


// --- Fast Batch Test Runner (Runs all test cases in ONE Pyodide call) ---
async function runPythonBatchTests(code, tests, checkFile = '') {
  if (!state.pyodide) await initPyodideEngine();
  if (!state.pyodide) {
    const err = 'Python 3 引擎載入中，請稍候再試。';
    return { outputs: tests.map(() => ''), errors: tests.map(() => err) };
  }
  try {
    state.pyodide.globals.set('_batch_code', String(code || ''));
    state.pyodide.globals.set('_batch_stdins_json', JSON.stringify((tests || []).map((t) => String((t && t.stdin) || ''))));
    state.pyodide.globals.set('_batch_check_file', String(checkFile || ''));
    state.pyodide.globals.set('_batch_init_data', '10/06#Rainy\n11/06#Cloudy\n12/06#Sunny\n');
    state.pyodide.globals.set('_batch_init_out', 'Today is Monday.\n');
    const batchPy = `
import io, os as _os, sys as _sys, time as _time, json as _json, contextlib
_stdins = _json.loads(_batch_stdins_json)
_outs = []
_errs = []
_compiled = None
_compile_err = ""
try:
    _compiled = compile(_batch_code, "<student.py>", "exec")
except Exception as _ce:
    _compile_err = (f"第 {_ce.lineno} 行出錯 → " if getattr(_ce, "lineno", None) else "") + f"{type(_ce).__name__}: {_ce}"
if _compile_err:
    _outs = ["" for _ in _stdins]
    _errs = [_compile_err for _ in _stdins]
for _sin in ([] if _compile_err else _stdins):
    with open("data.txt", "w", encoding="utf-8") as _df:
        _df.write(_batch_init_data)
    with open("out.txt", "w", encoding="utf-8") as _of:
        _of.write(_batch_init_out)
    if _batch_check_file and _batch_check_file not in ("data.txt", "out.txt") and _os.path.exists(_batch_check_file):
        try: _os.remove(_batch_check_file)
        except Exception: pass
    _it = iter(_sin.splitlines())
    _eof_cnt = 0
    def _fake_input(prompt=""):
        global _eof_cnt
        try:
            return next(_it)
        except StopIteration:
            _eof_cnt += 1
            if _eof_cnt > 3:
                raise EOFError("測試輸入已用盡（請檢查 input() 次數或循環條件）。")
            return ""
    _buf = io.StringIO()
    _err = ""
    _steps = 0
    _t0 = _time.monotonic()
    def _guard(frame, event, arg):
        global _steps
        if event == "line":
            _steps += 1
            if _steps > 25000 or (_steps % 500 == 0 and (_time.monotonic() - _t0) > 2.0):
                raise RuntimeError("程式執行步數超過安全上限（疑似無限循環），已自動中止！")
        return _guard
    try:
        _ns = {"__name__": "__main__", "input": _fake_input}
        _sys.settrace(_guard)
        with contextlib.redirect_stdout(_buf):
            exec(_compiled, _ns)
    except Exception as _e:
        import traceback as _tbm
        _lns = [f.lineno for f in _tbm.extract_tb(_e.__traceback__) if f.filename == "<student.py>"]
        _err = (f"第 {_lns[-1]} 行出錯 → " if _lns else "") + f"{type(_e).__name__}: {_e}"
    finally:
        _sys.settrace(None)
    _o = _buf.getvalue()
    if len(_o) > 20000:
        _o = _o[:20000] + chr(10) + "...（輸出過長已截斷）"
    if _batch_check_file and not _err:
        if _os.path.exists(_batch_check_file):
            with open(_batch_check_file, "r", encoding="utf-8") as _cf:
                _o = _cf.read()
        else:
            _err = "找不到指定輸出檔案：" + _batch_check_file
    _outs.append(_o.strip() if not _err else "")
    _errs.append(_err)
_json.dumps({"outputs": _outs, "errors": _errs}, ensure_ascii=False)
`;
    const raw = state.pyodide.runPython(batchPy);
    return JSON.parse(raw);
  } catch (e) {
    const err = '批次執行異常：' + String(e.message || e);
    return { outputs: (tests || []).map(() => ''), errors: (tests || []).map(() => err) };
  }
}
