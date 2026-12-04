// =========================================================================
// PYTHON LAB TERM 1 (Compulsory D) — 12 LESSONS 3D ISOMETRIC STORYBOARDS
// Chapters: 1, 2, 2.5, 3, 4, 5, 6, 7, 8, 9, 10, 11
// 100% HKDSE Standard Non-Shorthand Python
// =========================================================================
window.ALGO_INTRO_LESSONS = {
  "1": {
    title: "L01 順序結構與變量交換（Swap）",
    subtitle: "Ch.1 · 記憶體槽位與 temp 暫存方塊",
    view: { unit: 76, ox: 265, oy: 195 },
    code: [
      "a = 5",
      "b = 9",
      "temp = a",
      "a = b",
      "b = temp"
    ],
    steps: [
      {
        short: "設定 a, b",
        badge: "INIT",
        stagePill: "a = 5, b = 9",
        title: "配置兩個記憶體槽位放入初始值",
        desc: "程式順序執行第 1–2 行，分別將整數 5 放入變量槽 a，將整數 9 放入變量槽 b；暫存槽 temp 暫時未有數值。",
        calloutLabel: "核心概念",
        calloutText: "如果直接寫 a = b，a 原本的 5 會立即被覆蓋而永久消失！",
        lines: [1, 2],
        blocks: [
          { id: "a", val: 5, sub: "a", x: 0, y: 0, z: 0, state: "active" },
          { id: "b", val: 9, sub: "b", x: 2, y: 0, z: 0, state: "active" },
          { id: "t", val: "空", sub: "temp", x: 4, y: 0, z: 0, state: "ghost" }
        ],
        pills: [{ x: 0.5, z: 0.7, text: "a ← 5", tone: "primary" }, { x: 2.5, z: 0.7, text: "b ← 9", tone: "cyan" }],
        ctx: {
          title: "記憶體追蹤表（Trace Table）",
          pill: "Step 1",
          rows: [
            { k: "變量 a", v: "5", active: true },
            { k: "變量 b", v: "9", active: true },
            { k: "變量 temp", v: "未定義", active: false }
          ],
          note: "順序結構由上而下逐句執行，每句只改變指定槽位的值。"
        }
      },
      {
        short: "備份到 temp",
        badge: "BACKUP",
        stagePill: "temp = a (5)",
        title: "先把 a 的數值備份到 temp",
        desc: "執行 temp = a，把 5 複製一份送到暫存槽 temp 保護起來，現在 a 已經可以安全改寫。",
        calloutLabel: "三步交換口訣",
        calloutText: "先備份（temp = a）→ 再覆蓋（a = b）→ 最後還原（b = temp）。",
        lines: [3],
        blocks: [
          { id: "a", val: 5, sub: "a", x: 0, y: 0, z: 0.12, state: "cyan" },
          { id: "b", val: 9, sub: "b", x: 2, y: 0, z: 0, state: "idle" },
          { id: "t", val: 5, sub: "temp", x: 4, y: 0, z: 0.25, state: "active" }
        ],
        links: [{ from: [0.5, 0.5, 0.6], to: [4.5, 0.5, 0.7], arc: 55, active: true }],
        pills: [{ x: 4.5, z: 0.9, text: "備份 5 到 temp", tone: "primary" }],
        ctx: {
          title: "記憶體追蹤表（Trace Table）",
          pill: "Step 2",
          rows: [
            { k: "變量 a", v: "5", active: false },
            { k: "變量 b", v: "9", active: false },
            { k: "變量 temp", v: "5", active: true }
          ],
          note: "a 的舊值 5 已安全存放在 temp 槽位內。"
        }
      },
      {
        short: "覆寫 a",
        badge: "ASSIGN",
        stagePill: "a = b (9)",
        title: "將 b 的數值 9 放入 a",
        desc: "執行 a = b，9 從 b 沿弧線複製並覆寫進 a；此時 a 和 b 暫時都是 9，但 5 仍安穩留在 temp。",
        calloutLabel: "注意方向",
        calloutText: "賦值符號 = 是把「右邊的值」放入「左邊的變量」。",
        lines: [4],
        blocks: [
          { id: "a", val: 9, sub: "a", x: 0, y: 0, z: 0.25, state: "active" },
          { id: "b", val: 9, sub: "b", x: 2, y: 0, z: 0.1, state: "cyan" },
          { id: "t", val: 5, sub: "temp", x: 4, y: 0, z: 0, state: "done" }
        ],
        links: [{ from: [2.5, 0.5, 0.6], to: [0.5, 0.5, 0.7], arc: 44, active: true }],
        pills: [{ x: 0.5, z: 0.9, text: "a 變成 9", tone: "primary" }],
        ctx: {
          title: "記憶體追蹤表（Trace Table）",
          pill: "Step 3",
          rows: [
            { k: "變量 a", v: "9", active: true },
            { k: "變量 b", v: "9", active: false },
            { k: "變量 temp", v: "5", active: false }
          ],
          note: "a 已成功取得 b 的數值 9。"
        }
      },
      {
        short: "還原到 b",
        badge: "SWAP DONE",
        stagePill: "a = 9, b = 5",
        title: "把 temp 備份的 5 放回 b 完成交換",
        desc: "最後執行 b = temp，將 temp 中的 5 放回 b。現在 a = 9、b = 5，兩者數值完美對調！",
        calloutLabel: "DSE 常考",
        calloutText: "追蹤表（Trace Table）題常把這三句順序調亂，記緊緊跟箭頭流向就不會出錯。",
        lines: [5],
        blocks: [
          { id: "a", val: 9, sub: "a", x: 0, y: 0, z: 0, state: "done" },
          { id: "b", val: 5, sub: "b", x: 2, y: 0, z: 0.25, state: "active" },
          { id: "t", val: 5, sub: "temp", x: 4, y: 0, z: 0, state: "dimmed" }
        ],
        links: [{ from: [4.5, 0.5, 0.55], to: [2.5, 0.5, 0.75], arc: 44, active: true }],
        pills: [{ x: 2.5, z: 0.9, text: "交換完成：b ← 5", tone: "mint" }],
        ctx: {
          title: "記憶體追蹤表（Trace Table）",
          pill: "完成",
          rows: [
            { k: "變量 a", v: "9", active: false },
            { k: "變量 b", v: "5", active: true },
            { k: "變量 temp", v: "5", active: false }
          ],
          note: "最終結果：a = 9，b = 5。"
        }
      }
    ]
  },

  "2": {
    title: "L02 選擇結構：if ... elif ... else 分岔路徑",
    subtitle: "Ch.2 · 條件閘門與互斥分支",
    view: { unit: 68, ox: 280, oy: 120 },
    code: [
      "score = 72",
      "if score >= 80:",
      "    grade = 'A'",
      "elif score >= 60:",
      "    grade = 'B'",
      "else:",
      "    grade = 'C'"
    ],
    steps: [
      {
        short: "輸入分數",
        badge: "INIT",
        stagePill: "score = 72",
        title: "準備判斷數值 score = 72",
        desc: "程式讀入 score = 72，準備進入多向選擇結構，由上而下逐一測試條件閘門。",
        calloutLabel: "執行規則",
        calloutText: "if...elif...else 屬於互斥分支：只要命中第一個 True，就會跳過其餘所有分支。",
        lines: [1],
        blocks: [
          { id: "in", val: "72", sub: "score", x: 0, y: 0, z: 0.2, state: "active" },
          { id: "g1", val: ">=80?", sub: "if", x: 2, y: 0, z: 0, state: "idle" },
          { id: "g2", val: ">=60?", sub: "elif", x: 2, y: 2, z: 0, state: "idle" },
          { id: "g3", val: "else", sub: "其他", x: 2, y: 4, z: 0, state: "idle" }
        ],
        pills: [{ x: 0.5, y: 0.5, z: 0.85, text: "起點：score = 72", tone: "primary" }],
        ctx: {
          title: "條件求值紀錄（Condition Trace）",
          pill: "score = 72",
          rows: [
            { k: "score >= 80", v: "待檢查", active: false },
            { k: "score >= 60", v: "待檢查", active: false },
            { k: "grade", v: "未設定", active: false }
          ],
          note: "由最頂端的 if 條件開始順序檢查。"
        }
      },
      {
        short: "檢查 if",
        badge: "COMPARE",
        stagePill: "72 >= 80 → False",
        title: "第一道閘門不成立：跳過 grade = 'A'",
        desc: "測試 72 >= 80 結果為 False，因此不執行第 3 行，程式流向下一道 elif 條件閘門。",
        calloutLabel: "分支判斷",
        calloutText: "當條件為 False，縮排內的程式碼會被完全略過。",
        lines: [2],
        blocks: [
          { id: "in", val: "72", sub: "score", x: 0, y: 0, z: 0, state: "cyan" },
          { id: "g1", val: "False", sub: ">=80?", x: 2, y: 0, z: 0.12, state: "error" },
          { id: "a", val: "'A'", sub: "略過", x: 4, y: 0, z: 0, state: "dimmed" },
          { id: "g2", val: ">=60?", sub: "elif", x: 2, y: 2, z: 0, state: "idle" },
          { id: "g3", val: "else", sub: "其他", x: 2, y: 4, z: 0, state: "idle" }
        ],
        links: [{ from: [0.8, 0.5, 0.3], to: [2.2, 0.5, 0.35], arc: 16, active: true }],
        pills: [{ x: 2.5, y: 0.5, z: 0.78, text: "72 >= 80 → False", tone: "err" }],
        ctx: {
          title: "條件求值紀錄（Condition Trace）",
          pill: "分支 1 失敗",
          rows: [
            { k: "score >= 80", v: "False", active: true },
            { k: "score >= 60", v: "下一步", active: false },
            { k: "grade", v: "未設定", active: false }
          ],
          note: "第 3 行 grade = 'A' 不會執行。"
        }
      },
      {
        short: "命中 elif",
        badge: "BRANCH",
        stagePill: "72 >= 60 → True",
        title: "第二道閘門成立！進入 grade = 'B'",
        desc: "測試 72 >= 60 結果為 True，流程立即轉向右側執行 grade = 'B'。",
        calloutLabel: "核心重點",
        calloutText: "只需滿足第一個成立條件，後面的 else 不會再被檢查。",
        lines: [4, 5],
        blocks: [
          { id: "in", val: "72", sub: "score", x: 0, y: 0, z: 0, state: "idle" },
          { id: "g1", val: "False", sub: ">=80?", x: 2, y: 0, z: 0, state: "dimmed" },
          { id: "g2", val: "True", sub: ">=60?", x: 2, y: 2, z: 0.15, state: "mint" },
          { id: "b", val: "'B'", sub: "grade", x: 4, y: 2, z: 0.25, state: "active" },
          { id: "g3", val: "else", sub: "跳過", x: 2, y: 4, z: 0, state: "dimmed" }
        ],
        links: [
          { from: [2.5, 0.8, 0.3], to: [2.5, 2.2, 0.4], arc: 12, active: true },
          { from: [2.8, 2.5, 0.4], to: [4.2, 2.5, 0.55], arc: 18, active: true }
        ],
        pills: [{ x: 4.5, y: 2.5, z: 0.9, text: "輸出 grade = 'B'", tone: "primary" }],
        ctx: {
          title: "條件求值紀錄（Condition Trace）",
          pill: "命中 elif",
          rows: [
            { k: "score >= 80", v: "False", active: false },
            { k: "score >= 60", v: "True", active: true },
            { k: "grade", v: "'B'", active: true }
          ],
          note: "else 分支已完全變暗跳過，選擇結構結束。"
        }
      },
      {
        short: "離開結構",
        badge: "DONE",
        stagePill: "grade = 'B'",
        title: "完成選擇並繼續執行後續程式",
        desc: "整組 if...elif...else 只會走通一條路徑，最終保留唯一結果 grade = 'B'。",
        calloutLabel: "防錯提示",
        calloutText: "若誤把 elif 寫成獨立 if，兩個條件都會各自檢查，可能造成重複覆寫！",
        lines: [5],
        blocks: [
          { id: "in", val: "72", sub: "score", x: 0, y: 0, z: 0, state: "idle" },
          { id: "b", val: "'B'", sub: "grade", x: 4, y: 2, z: 0.15, state: "done" },
          { id: "g1", val: "A", sub: "未選", x: 4, y: 0, z: 0, state: "dimmed" },
          { id: "g3", val: "C", sub: "未選", x: 4, y: 4, z: 0, state: "dimmed" }
        ],
        pills: [{ x: 4.5, y: 2.5, z: 0.8, text: "唯一路徑：'B'", tone: "mint" }],
        ctx: {
          title: "條件求值紀錄（Condition Trace）",
          pill: "完成",
          rows: [
            { k: "最終 grade", v: "'B'", active: true },
            { k: "執行分支數", v: "1 / 3", active: false }
          ],
          note: "互斥多向選擇保證只執行其中一個分支。"
        }
      }
    ]
  },

  "2.5": {
    title: "L02.5 進階嵌套 if 與縮排層級",
    subtitle: "Ch.2.5 · 外層閘門包住內層閘門",
    view: { unit: 68, ox: 270, oy: 125 },
    code: [
      "age = 16",
      "is_member = True",
      "if age >= 12:",
      "    if is_member == True:",
      "        fee = 40",
      "    else:",
      "        fee = 60",
      "else:",
      "    fee = 20"
    ],
    steps: [
      {
        short: "讀入輸入",
        badge: "INIT",
        stagePill: "age=16, member=True",
        title: "準備兩項條件數據",
        desc: "輸入 age = 16 與 is_member = True，準備先過外層閘門，再進內層閘門。",
        calloutLabel: "縮排決定歸屬",
        calloutText: "每縮排 4 格代表深一層：內層 if 只有在「外層 if 成立」時才會被檢查。",
        lines: [1, 2],
        blocks: [
          { id: "a", val: "16", sub: "age", x: 0, y: 0, z: 0.15, state: "active" },
          { id: "m", val: "True", sub: "member", x: 0, y: 2, z: 0.15, state: "active" },
          { id: "o", val: ">=12?", sub: "外層", x: 2, y: 1, z: 0, state: "idle" }
        ],
        pills: [{ x: 0.5, y: 0.5, z: 0.8, text: "age = 16", tone: "primary" }],
        ctx: {
          title: "嵌套層級追蹤",
          pill: "外層待檢",
          rows: [
            { k: "外層 age >= 12", v: "待檢查", active: false },
            { k: "內層 is_member", v: "未進入", active: false },
            { k: "fee", v: "未定", active: false }
          ],
          note: "先檢查外層（0 格縮排）的 if。"
        }
      },
      {
        short: "通過外層",
        badge: "OUTER IF",
        stagePill: "16 >= 12 → True",
        title: "通過外層閘門，進入內層縮排區",
        desc: "age >= 12 為 True，程式進入第 4 行檢查內層條件；外層的 else（fee = 20）直接變暗略過。",
        calloutLabel: "層級對齊",
        calloutText: "第 8 行的 else 與第 3 行對齊，所以它屬於外層，不會與內層混淆。",
        lines: [3],
        blocks: [
          { id: "o", val: "True", sub: ">=12?", x: 2, y: 1, z: 0.2, state: "mint" },
          { id: "i", val: "member?", sub: "內層", x: 4, y: 0.5, z: 0.1, state: "active" },
          { id: "e", val: "20", sub: "外層else", x: 4, y: 3, z: 0, state: "dimmed" }
        ],
        links: [{ from: [2.8, 1.5, 0.45], to: [4.2, 1.0, 0.35], arc: 18, active: true }],
        pills: [{ x: 2.5, y: 1.5, z: 0.85, text: "外層成立 → 進內層", tone: "mint" }],
        ctx: {
          title: "嵌套層級追蹤",
          pill: "進入內層",
          rows: [
            { k: "外層 age >= 12", v: "True", active: true },
            { k: "內層 is_member", v: "檢查中", active: false },
            { k: "fee", v: "未定", active: false }
          ],
          note: "只有通過外層，內層的 if 才會執行。"
        }
      },
      {
        short: "通過內層",
        badge: "INNER IF",
        stagePill: "fee = 40",
        title: "內層條件成立：設定會員優惠價 fee = 40",
        desc: "檢查 is_member == True 成立，執行 8 格縮排的 fee = 40，並跳過內層 else（fee = 60）。",
        calloutLabel: "縮排檢查法",
        calloutText: "在 Python 中，若錯把 fee = 40 少縮排 4 格，會直接引發 IndentationError 或邏輯錯誤。",
        lines: [4, 5],
        blocks: [
          { id: "o", val: "True", sub: "外層", x: 1.5, y: 1, z: 0, state: "done" },
          { id: "i", val: "True", sub: "內層", x: 3.5, y: 0.5, z: 0.1, state: "done" },
          { id: "f", val: "40", sub: "fee", x: 5.5, y: 0.5, z: 0.28, state: "active" },
          { id: "f2", val: "60", sub: "內層else", x: 5.5, y: 2.2, z: 0, state: "dimmed" }
        ],
        links: [{ from: [4.2, 1.0, 0.35], to: [5.6, 1.0, 0.55], arc: 18, active: true }],
        pills: [{ x: 6.0, y: 1.0, z: 0.95, text: "最終 fee = 40", tone: "primary" }],
        ctx: {
          title: "嵌套層級追蹤",
          pill: "完成",
          rows: [
            { k: "外層 age >= 12", v: "True", active: false },
            { k: "內層 is_member", v: "True", active: true },
            { k: "最終 fee", v: "40", active: true }
          ],
          note: "雙層條件同時成立，成功鎖定 fee = 40。"
        }
      }
    ]
  },

  "3": {
    title: "L03 while 條件循環與結束值（Sentinel）",
    subtitle: "Ch.3 · 前測循環軌道與累加器",
    view: { unit: 70, ox: 250, oy: 170 },
    code: [
      "total = 0",
      "num = int(input())",
      "while num != -1:",
      "    total = total + num",
      "    num = int(input())",
      "print(total)"
    ],
    steps: [
      {
        short: "初始化",
        badge: "INIT",
        stagePill: "total = 0, num = 10",
        title: "累加器歸零並讀入第一個數值",
        desc: "先把 total 設為 0，再在循環外預先讀入第一個數 num = 10（預讀輸入），準備進入 while 判斷。",
        calloutLabel: "前測循環要訣",
        calloutText: "while 先檢查條件再執行，因此進循環前必須先讀入第一次 num。",
        lines: [1, 2],
        blocks: [
          { id: "tot", val: 0, sub: "total", x: 0, y: 0, z: 0.1, state: "active" },
          { id: "num", val: 10, sub: "num", x: 2.2, y: 0, z: 0.2, state: "active" },
          { id: "gate", val: "!=-1?", sub: "while", x: 4.4, y: 0, z: 0, state: "idle" }
        ],
        pills: [{ x: 2.7, z: 0.85, text: "輸入流：[10, 20, -1]", tone: "cyan" }],
        ctx: {
          title: "循環追蹤表（Trace Table）",
          pill: "循環前",
          rows: [
            { k: "total", v: "0", active: true },
            { k: "num", v: "10", active: true },
            { k: "num != -1", v: "待檢", active: false }
          ],
          note: "結束值（Sentinel）-1 不應計入總和。"
        }
      },
      {
        short: "第 1 輪",
        badge: "LOOP #1",
        stagePill: "total = 10",
        title: "10 != -1 成立：累加 10 並讀入下一個數 20",
        desc: "條件成立，執行 total = 0 + 10 變成 10，接著在循環尾再讀入下一個輸入 num = 20。",
        calloutLabel: "累加步驟",
        calloutText: "先處理有效數值，最後才讀下一個輸入，避免把 -1 也加進 total！",
        lines: [3, 4, 5],
        blocks: [
          { id: "tot", val: 10, sub: "total", x: 0, y: 0, z: 0.24, state: "active" },
          { id: "num", val: 20, sub: "num", x: 2.2, y: 0, z: 0.12, state: "cyan" },
          { id: "gate", val: "True", sub: "繼續", x: 4.4, y: 0, z: 0, state: "mint" }
        ],
        links: [{ from: [2.7, 0.5, 0.55], to: [0.5, 0.5, 0.7], arc: 42, active: true }],
        pills: [{ x: 0.5, z: 0.9, text: "total = 0 + 10", tone: "primary" }],
        ctx: {
          title: "循環追蹤表（Trace Table）",
          pill: "第 1 輪",
          rows: [
            { k: "total", v: "10", active: true },
            { k: "下一個 num", v: "20", active: true },
            { k: "num != -1", v: "True", active: false }
          ],
          note: "準備回到第 3 行檢查 num = 20。"
        }
      },
      {
        short: "第 2 輪",
        badge: "LOOP #2",
        stagePill: "total = 30",
        title: "20 != -1 成立：累加 20，再讀入結束值 -1",
        desc: "條件再次成立，total 更新為 10 + 20 = 30；循環尾讀入最後一個輸入 num = -1。",
        calloutLabel: "循環控制",
        calloutText: "循環體內一定要有更新條件變量（num）的語句，否則會變成無限循環！",
        lines: [3, 4, 5],
        blocks: [
          { id: "tot", val: 30, sub: "total", x: 0, y: 0, z: 0.24, state: "active" },
          { id: "num", val: -1, sub: "num", x: 2.2, y: 0, z: 0.15, state: "error" },
          { id: "gate", val: "檢查", sub: "回頂部", x: 4.4, y: 0, z: 0, state: "cyan" }
        ],
        links: [{ from: [2.7, 0.5, 0.55], to: [0.5, 0.5, 0.7], arc: 42, active: true }],
        pills: [{ x: 2.7, z: 0.85, text: "讀到結束值 -1！", tone: "err" }],
        ctx: {
          title: "循環追蹤表（Trace Table）",
          pill: "第 2 輪",
          rows: [
            { k: "total", v: "30", active: true },
            { k: "下一個 num", v: "-1", active: true },
            { k: "num != -1", v: "即將為 False", active: false }
          ],
          note: "即將回到第 3 行測試結束值。"
        }
      },
      {
        short: "跳出輸出",
        badge: "EXIT",
        stagePill: "輸出 30",
        title: "-1 != -1 為 False：立即離開循環並輸出 30",
        desc: "條件不成立，while 循環終止，程式跳至第 6 行印出 total = 30，成功避開把 -1 計入總和。",
        calloutLabel: "DSE 必記",
        calloutText: "結束值（Sentinel Value）只用來通知循環停止，絕對不能計入總和或平均數。",
        lines: [3, 6],
        blocks: [
          { id: "tot", val: 30, sub: "輸出", x: 0, y: 0, z: 0.2, state: "done" },
          { id: "num", val: -1, sub: "停止", x: 2.2, y: 0, z: 0, state: "dimmed" },
          { id: "gate", val: "False", sub: "跳出", x: 4.4, y: 0, z: 0, state: "error" }
        ],
        pills: [{ x: 0.5, z: 0.85, text: "print(30)", tone: "mint" }],
        ctx: {
          title: "循環追蹤表（Trace Table）",
          pill: "已結束",
          rows: [
            { k: "num != -1", v: "False（離開）", active: true },
            { k: "最終輸出", v: "30", active: true }
          ],
          note: "共執行了 2 輪有效累加，第 3 次判斷跳出。"
        }
      }
    ]
  },

  "4": {
    title: "L04 for 計數循環、range() 與累加器",
    subtitle: "Ch.4 · 固定次數計數列與總和累計",
    view: { unit: 68, ox: 225, oy: 165 },
    tray: { count: 4, startIdx: 1, labels: ["i=1", "i=2", "i=3", "i=4"] },
    code: [
      "total = 0",
      "for i in range(1, 5):",
      "    total = total + i",
      "print(total)"
    ],
    steps: [
      {
        short: "range(1,5)",
        badge: "INIT",
        stagePill: "i ∈ [1, 2, 3, 4]",
        title: "range(1, 5) 產生 1 至 4（不包含 5！）",
        desc: "先將累加器 total 設為 0；range(1, 5) 會依序產生 4 個計數方塊：1、2、3、4，留意終止值 5 不會被包含。",
        calloutLabel: "range() 黃金法則",
        calloutText: "range(start, stop) 永遠「包頭不包尾」，實際停在 stop - 1。",
        lines: [1, 2],
        blocks: [
          { id: "i1", val: 1, x: 0, z: 0, state: "idle" },
          { id: "i2", val: 2, x: 1, z: 0, state: "idle" },
          { id: "i3", val: 3, x: 2, z: 0, state: "idle" },
          { id: "i4", val: 4, x: 3, z: 0, state: "idle" },
          { id: "sum", val: 0, sub: "total", x: 5, z: 0, state: "cyan" }
        ],
        pills: [{ x: 5.5, z: 0.72, text: "total = 0", tone: "cyan" }],
        ctx: {
          title: "計數追蹤表（For Loop）",
          pill: "4 輪",
          rows: [
            { k: "range(1, 5)", v: "1, 2, 3, 4", active: true },
            { k: "total", v: "0", active: true }
          ],
          note: "準備由 i = 1 開始逐輪累加。"
        }
      },
      {
        short: "i = 1",
        badge: "ITER 1",
        stagePill: "total = 0 + 1 = 1",
        title: "第 1 輪：i = 1，total 累加為 1",
        desc: "指標停在 i = 1，將 1 加入 total，累加器升至 1。",
        calloutLabel: "無簡寫寫法",
        calloutText: "HKDSE 標準寫法為 total = total + i（避免使用 +=）。",
        lines: [2, 3],
        blocks: [
          { id: "i1", val: 1, x: 0, z: 0.22, state: "active" },
          { id: "i2", val: 2, x: 1, z: 0, state: "idle" },
          { id: "i3", val: 3, x: 2, z: 0, state: "idle" },
          { id: "i4", val: 4, x: 3, z: 0, state: "idle" },
          { id: "sum", val: 1, sub: "total", x: 5, z: 0.16, state: "active" }
        ],
        links: [{ from: [0.5, 0.5, 0.75], to: [5.5, 0.5, 0.7], arc: 55, active: true }],
        pills: [{ x: 5.5, z: 0.85, text: "total → 1", tone: "primary" }],
        ctx: {
          title: "計數追蹤表（For Loop）",
          pill: "第 1 / 4 輪",
          rows: [
            { k: "目前 i", v: "1", active: true },
            { k: "total", v: "1", active: true }
          ],
          note: "第 1 輪完成，自動遞增至 i = 2。"
        }
      },
      {
        short: "i = 2, 3",
        badge: "ITER 2-3",
        stagePill: "total = 1 + 2 + 3 = 6",
        title: "第 2–3 輪：依次加上 2 與 3，total 變為 6",
        desc: "循環自動推進 i = 2（total = 3）再到 i = 3（total = 6），已走訪方塊轉為薄荷綠完成狀態。",
        calloutLabel: "自動遞增",
        calloutText: "for 循環不需手動寫 i = i + 1，Python 會自動交出下一個值。",
        lines: [2, 3],
        blocks: [
          { id: "i1", val: 1, x: 0, z: 0, state: "done" },
          { id: "i2", val: 2, x: 1, z: 0, state: "done" },
          { id: "i3", val: 3, x: 2, z: 0.22, state: "active" },
          { id: "i4", val: 4, x: 3, z: 0, state: "idle" },
          { id: "sum", val: 6, sub: "total", x: 5, z: 0.2, state: "active" }
        ],
        links: [{ from: [2.5, 0.5, 0.75], to: [5.5, 0.5, 0.7], arc: 48, active: true }],
        pills: [{ x: 5.5, z: 0.88, text: "total = 3 + 3 = 6", tone: "primary" }],
        ctx: {
          title: "計數追蹤表（For Loop）",
          pill: "第 3 / 4 輪",
          rows: [
            { k: "目前 i", v: "3", active: true },
            { k: "total", v: "6", active: true }
          ],
          note: "尚餘最後一輪 i = 4。"
        }
      },
      {
        short: "i = 4 輸出",
        badge: "DONE",
        stagePill: "輸出 10",
        title: "最後一輪 i = 4：total 達 10 並結束輸出",
        desc: "加上最後一個數 4 後 total = 10；range(1, 5) 已取盡，離開循環執行 print(10)。",
        calloutLabel: "總結",
        calloutText: "1 + 2 + 3 + 4 = 10；要算到 5 就要寫 range(1, 6)。",
        lines: [3, 4],
        blocks: [
          { id: "i1", val: 1, x: 0, z: 0, state: "done" },
          { id: "i2", val: 2, x: 1, z: 0, state: "done" },
          { id: "i3", val: 3, x: 2, z: 0, state: "done" },
          { id: "i4", val: 4, x: 3, z: 0, state: "done" },
          { id: "sum", val: 10, sub: "輸出", x: 5, z: 0.22, state: "done" }
        ],
        pills: [{ x: 5.5, z: 0.9, text: "print(10)", tone: "mint" }],
        ctx: {
          title: "計數追蹤表（For Loop）",
          pill: "完成",
          rows: [
            { k: "執行總輪數", v: "4 輪", active: false },
            { k: "最終輸出", v: "10", active: true }
          ],
          note: "已完整走完 range(1, 5) 並印出結果。"
        }
      }
    ]
  },

  "5": {
    title: "L05 一維陣列（列表）索引、遍歷與逆序",
    subtitle: "Ch.5 · 0-based 連續記憶體與首尾互換",
    view: { unit: 66, ox: 225, oy: 150 },
    tray: { count: 5, startIdx: 0 },
    code: [
      "a = [10, 20, 30, 40, 50]",
      "n = len(a)",
      "for i in range(0, n // 2):",
      "    temp = a[i]",
      "    a[i] = a[n - 1 - i]",
      "    a[n - 1 - i] = temp"
    ],
    steps: [
      {
        short: "建立列表",
        badge: "INIT",
        stagePill: "0-based 索引 0..4",
        title: "5 個元素排入索引 0 至 4",
        desc: "Python 列表採用 0-based 索引：第一個元素是 a[0] = 10，最後一個是 a[n - 1] = a[4] = 50。",
        calloutLabel: "核心重點",
        calloutText: "逆序交換只需走到中間 n // 2（即 i = 0 與 i = 1），走全程會交換兩次變回原樣！",
        lines: [1, 2],
        blocks: [
          { id: "b0", val: 10, x: 0, z: 0, state: "idle" },
          { id: "b1", val: 20, x: 1, z: 0, state: "idle" },
          { id: "b2", val: 30, x: 2, z: 0, state: "idle" },
          { id: "b3", val: 40, x: 3, z: 0, state: "idle" },
          { id: "b4", val: 50, x: 4, z: 0, state: "idle" }
        ],
        pills: [{ x: 0.5, z: 0.72, text: "a[0]", tone: "cyan" }, { x: 4.5, z: 0.72, text: "a[4]", tone: "cyan" }],
        ctx: {
          title: "逆序交換狀態",
          pill: "n = 5",
          rows: [
            { k: "陣列長度 n", v: "5", active: true },
            { k: "交換輪數 n // 2", v: "2 輪", active: true }
          ],
          note: "準備對調首尾對稱位置的元素。"
        }
      },
      {
        short: "交換首尾",
        badge: "SWAP i=0",
        stagePill: "a[0] ↔ a[4]",
        title: "i = 0：對調 a[0]（10）與 a[4]（50）",
        desc: "透過 temp 互換首尾兩個圓角方塊，50 移至索引 0，10 移至索引 4。",
        calloutLabel: "對稱索引公式",
        calloutText: "索引 i 的對稱位置是 n - 1 - i（5 - 1 - 0 = 4）。",
        lines: [3, 4, 5, 6],
        blocks: [
          { id: "b4", val: 50, x: 0, z: 0.22, state: "active" },
          { id: "b1", val: 20, x: 1, z: 0, state: "idle" },
          { id: "b2", val: 30, x: 2, z: 0, state: "idle" },
          { id: "b3", val: 40, x: 3, z: 0, state: "idle" },
          { id: "b0", val: 10, x: 4, z: 0.22, state: "active" }
        ],
        links: [{ from: [0.5, 0.5, 0.8], to: [4.5, 0.5, 0.8], arc: 55, active: true }],
        pills: [{ x: 2.5, z: 1.0, text: "a[0] ↔ a[4]", tone: "primary" }],
        ctx: {
          title: "逆序交換狀態",
          pill: "i = 0",
          rows: [
            { k: "交換索引", v: "0 ↔ 4", active: true },
            { k: "目前列表", v: "[50, 20, 30, 40, 10]", active: true }
          ],
          note: "首尾兩格已就位！"
        }
      },
      {
        short: "交換內側",
        badge: "SWAP i=1",
        stagePill: "a[1] ↔ a[3]",
        title: "i = 1：對調 a[1]（20）與 a[3]（40）",
        desc: "第二輪對調索引 1 與索引 3，中間的 a[2]（30）保持不動，整條陣列完成原地逆序！",
        calloutLabel: "時間與空間",
        calloutText: "原地逆序不需額外開新陣列，只需一個 temp 變量即可完成。",
        lines: [3, 4, 5, 6],
        blocks: [
          { id: "b4", val: 50, x: 0, z: 0, state: "done" },
          { id: "b3", val: 40, x: 1, z: 0.2, state: "active" },
          { id: "b2", val: 30, x: 2, z: 0, state: "done" },
          { id: "b1", val: 20, x: 3, z: 0.2, state: "active" },
          { id: "b0", val: 10, x: 4, z: 0, state: "done" }
        ],
        links: [{ from: [1.5, 0.5, 0.78], to: [3.5, 0.5, 0.78], arc: 45, active: true }],
        pills: [{ x: 2.5, z: 0.95, text: "原地逆序完成！", tone: "mint" }],
        ctx: {
          title: "逆序交換狀態",
          pill: "完成",
          rows: [
            { k: "交換索引", v: "1 ↔ 3", active: true },
            { k: "最終列表", v: "[50, 40, 30, 20, 10]", active: true }
          ],
          note: "共交換 2 次，a[2] 居於正中不需移動。"
        }
      }
    ]
  },

  "6": {
    title: "L06 平行列表配對與頻數陣列",
    subtitle: "Ch.6 · 用數值本身當作計數索引",
    view: { unit: 66, ox: 225, oy: 155 },
    tray: { count: 4, startIdx: 0, labels: ["freq[0]", "freq[1]", "freq[2]", "freq[3]"] },
    code: [
      "votes = [2, 1, 2, 3, 2]",
      "freq = [0, 0, 0, 0]",
      "for i in range(0, len(votes)):",
      "    v = votes[i]",
      "    freq[v] = freq[v] + 1"
    ],
    steps: [
      {
        short: "歸零計數桶",
        badge: "INIT",
        stagePill: "freq = [0, 0, 0, 0]",
        title: "先建立全部歸零的頻數陣列 freq",
        desc: "有 1–3 號候選項目，先把 freq[0..3] 全部設為 0，每個槽位就像一個立體點票箱。",
        calloutLabel: "頻數陣列技巧",
        calloutText: "把讀到的數值 v 直接當作 freq[v] 的索引，省卻寫一堆 if v == 1 / elif v == 2！",
        lines: [1, 2],
        blocks: [
          { id: "f0", val: 0, x: 0, z: 0, state: "dimmed" },
          { id: "f1", val: 0, x: 1, z: 0, state: "idle" },
          { id: "f2", val: 0, x: 2, z: 0, state: "idle" },
          { id: "f3", val: 0, x: 3, z: 0, state: "idle" }
        ],
        pills: [{ x: 2.5, z: 0.72, text: "votes = [2, 1, 2, 3, 2]", tone: "cyan" }],
        ctx: {
          title: "頻數統計表",
          pill: "已點票 0 / 5",
          rows: [
            { k: "freq[1]", v: "0", active: false },
            { k: "freq[2]", v: "0", active: false },
            { k: "freq[3]", v: "0", active: false }
          ],
          note: "所有點票箱初始化為 0。"
        }
      },
      {
        short: "讀 v = 2",
        badge: "COUNT",
        stagePill: "freq[2] → 1",
        title: "第 1 票 v = 2：直接把 freq[2] 加 1",
        desc: "取出 votes[0] = 2，直接跳到索引 2 執行 freq[2] = freq[2] + 1。",
        calloutLabel: "一步到位",
        calloutText: "索引對應是 O(1) 操作，不需逐格搜尋。",
        lines: [3, 4, 5],
        blocks: [
          { id: "f0", val: 0, x: 0, z: 0, state: "dimmed" },
          { id: "f1", val: 0, x: 1, z: 0, state: "idle" },
          { id: "f2", val: 1, x: 2, z: 0.25, state: "active" },
          { id: "f3", val: 0, x: 3, z: 0, state: "idle" }
        ],
        pills: [{ x: 2.5, z: 0.92, text: "freq[2] = 0 + 1", tone: "primary" }],
        ctx: {
          title: "頻數統計表",
          pill: "已點票 1 / 5",
          rows: [
            { k: "freq[1]", v: "0", active: false },
            { k: "freq[2]", v: "1", active: true },
            { k: "freq[3]", v: "0", active: false }
          ],
          note: "2 號箱獲得第 1 票。"
        }
      },
      {
        short: "讀 v = 1, 2, 3",
        badge: "COUNT",
        stagePill: "freq = [0, 1, 2, 1]",
        title: "繼續點算 1、2、3 號選票",
        desc: "依次將 freq[1] 加 1、freq[2] 加 1（升至 2）、freq[3] 加 1。",
        calloutLabel: "即時統計",
        calloutText: "每個槽位永遠記錄對應編號的累計出現次數。",
        lines: [3, 4, 5],
        blocks: [
          { id: "f0", val: 0, x: 0, z: 0, state: "dimmed" },
          { id: "f1", val: 1, x: 1, z: 0.1, state: "cyan" },
          { id: "f2", val: 2, x: 2, z: 0.18, state: "cyan" },
          { id: "f3", val: 1, x: 3, z: 0.22, state: "active" }
        ],
        pills: [{ x: 3.5, z: 0.9, text: "freq[3] = 1", tone: "primary" }],
        ctx: {
          title: "頻數統計表",
          pill: "已點票 4 / 5",
          rows: [
            { k: "freq[1]", v: "1", active: false },
            { k: "freq[2]", v: "2", active: false },
            { k: "freq[3]", v: "1", active: true }
          ],
          note: "尚餘最後 1 票 votes[4] = 2。"
        }
      },
      {
        short: "統計完成",
        badge: "DONE",
        stagePill: "freq[2] = 3 最高",
        title: "最後一票 v = 2：2 號累積 3 票完成統計",
        desc: "freq[2] 增至 3，5 票全部點算完畢：1 號 1 票、2 號 3 票、3 號 1 票。",
        calloutLabel: "延伸應用",
        calloutText: "配搭「尋找最大值」算法，就能馬上找出得票最多的冠軍編號！",
        lines: [5],
        blocks: [
          { id: "f0", val: 0, x: 0, z: 0, state: "dimmed" },
          { id: "f1", val: 1, x: 1, z: 0, state: "done" },
          { id: "f2", val: 3, x: 2, z: 0.28, state: "done" },
          { id: "f3", val: 1, x: 3, z: 0, state: "done" }
        ],
        pills: [{ x: 2.5, z: 0.95, text: "最高頻數：2 號（3 票）", tone: "mint" }],
        ctx: {
          title: "頻數統計表",
          pill: "完成 5 / 5",
          rows: [
            { k: "freq[1]", v: "1", active: false },
            { k: "freq[2]", v: "3（最高）", active: true },
            { k: "freq[3]", v: "1", active: false }
          ],
          note: "頻數陣列只需掃描輸入一次（O(n)）。"
        }
      }
    ]
  },

  "7": {
    title: "L07 線性檢索（while 旗標提早停止）",
    subtitle: "Ch.7 · 逐格掃描與 found 旗標機制",
    view: { unit: 66, ox: 225, oy: 150 },
    tray: { count: 5, startIdx: 0 },
    code: [
      "a = [14, 28, 35, 42, 59]",
      "target = 35",
      "i = 0",
      "found = False",
      "while i < len(a) and found == False:",
      "    if a[i] == target:",
      "        found = True",
      "    else:",
      "        i = i + 1"
    ],
    steps: [
      {
        short: "設定目標",
        badge: "INIT",
        stagePill: "target = 35, found = False",
        title: "設定搜尋目標 35，旗標 found 設為 False",
        desc: "從索引 i = 0 出發，只要未超界且尚未搵到（found == False），就繼續向右掃描。",
        calloutLabel: "為何用 while？",
        calloutText: "配搭 found 旗標一搵到即停，唔使無謂行晒後面所有元素！",
        lines: [1, 2, 3, 4],
        blocks: [
          { id: "b0", val: 14, x: 0, z: 0, state: "idle" },
          { id: "b1", val: 28, x: 1, z: 0, state: "idle" },
          { id: "b2", val: 35, x: 2, z: 0, state: "idle" },
          { id: "b3", val: 42, x: 3, z: 0, state: "idle" },
          { id: "b4", val: 59, x: 4, z: 0, state: "idle" }
        ],
        pills: [{ x: 0.5, z: 0.72, text: "i = 0 出發", tone: "cyan" }],
        ctx: {
          title: "線性檢索狀態",
          pill: "比較：0 次",
          rows: [
            { k: "target", v: "35", active: true },
            { k: "目前 i", v: "0", active: false },
            { k: "found", v: "False", active: false }
          ],
          note: "準備由最左邊索引 0 開始逐格比較。"
        }
      },
      {
        short: "檢查 i=0",
        badge: "COMPARE",
        stagePill: "14 != 35 → i 變 1",
        title: "比較 a[0]（14）：不吻合，i 遞增至 1",
        desc: "14 不等於 35，執行 else 分支 i = i + 1，指標移往下一格。",
        calloutLabel: "順序掃描",
        calloutText: "線性檢索不要求陣列已排序，但每次只能檢查一格。",
        lines: [5, 6, 8, 9],
        blocks: [
          { id: "b0", val: 14, x: 0, z: 0.15, state: "dimmed" },
          { id: "b1", val: 28, x: 1, z: 0, state: "idle" },
          { id: "b2", val: 35, x: 2, z: 0, state: "idle" },
          { id: "b3", val: 42, x: 3, z: 0, state: "idle" },
          { id: "b4", val: 59, x: 4, z: 0, state: "idle" }
        ],
        pills: [{ x: 0.5, z: 0.85, text: "14 ≠ 35", tone: "err" }],
        ctx: {
          title: "線性檢索狀態",
          pill: "比較：1 次",
          rows: [
            { k: "檢查 a[0]", v: "14 ≠ 35", active: true },
            { k: "更新 i", v: "1", active: false },
            { k: "found", v: "False", active: false }
          ],
          note: "繼續檢查下一格 a[1]。"
        }
      },
      {
        short: "檢查 i=1",
        badge: "COMPARE",
        stagePill: "28 != 35 → i 變 2",
        title: "比較 a[1]（28）：仍不吻合，i 遞增至 2",
        desc: "28 不等於 35，同樣走 else 分支將 i 推至 2。",
        calloutLabel: "安全條件",
        calloutText: "while 條件同時檢查 i < len(a)，確保目標不存在時也不會超出索引範圍。",
        lines: [5, 6, 8, 9],
        blocks: [
          { id: "b0", val: 14, x: 0, z: 0, state: "dimmed" },
          { id: "b1", val: 28, x: 1, z: 0.15, state: "dimmed" },
          { id: "b2", val: 35, x: 2, z: 0, state: "idle" },
          { id: "b3", val: 42, x: 3, z: 0, state: "idle" },
          { id: "b4", val: 59, x: 4, z: 0, state: "idle" }
        ],
        pills: [{ x: 1.5, z: 0.85, text: "28 ≠ 35", tone: "err" }],
        ctx: {
          title: "線性檢索狀態",
          pill: "比較：2 次",
          rows: [
            { k: "檢查 a[1]", v: "28 ≠ 35", active: true },
            { k: "更新 i", v: "2", active: false },
            { k: "found", v: "False", active: false }
          ],
          note: "指標滑動至索引 2。"
        }
      },
      {
        short: "命中提早停",
        badge: "FOUND",
        stagePill: "a[2] == 35 → 立即停止",
        title: "搵到目標！found 變 True，跳過後面兩格",
        desc: "a[2] == 35 成立，立即將 found 設為 True；下輪 while 判斷 found == False 不成立即停，a[3]、a[4] 完全不用檢查！",
        calloutLabel: "效率比較",
        calloutText: "最壞情況仍為 O(n)，但配搭旗標平均可省去一半比較次數。",
        lines: [6, 7],
        blocks: [
          { id: "b0", val: 14, x: 0, z: 0, state: "dimmed" },
          { id: "b1", val: 28, x: 1, z: 0, state: "dimmed" },
          { id: "b2", val: 35, x: 2, z: 0.28, state: "done" },
          { id: "b3", val: 42, x: 3, z: 0, state: "idle" },
          { id: "b4", val: 59, x: 4, z: 0, state: "idle" }
        ],
        pills: [{ x: 2.5, z: 0.96, text: "命中！i = 2 提早停止", tone: "mint" }],
        ctx: {
          title: "線性檢索狀態",
          pill: "比較：3 次",
          rows: [
            { k: "檢查 a[2]", v: "35 == 35", active: true },
            { k: "found", v: "True（停止）", active: true },
            { k: "省去比較", v: "2 格未掃描", active: false }
          ],
          note: "成功於索引 2 找到目標，即時退出循環。"
        }
      }
    ]
  },

  "8": {
    title: "L08 尋找最大值（擂台挑戰法）",
    subtitle: "Ch.8 · 設首元素為擂主再逐格挑戰",
    view: { unit: 66, ox: 225, oy: 150 },
    tray: { count: 5, startIdx: 0 },
    code: [
      "a = [18, 42, 27, 65, 31]",
      "max_val = a[0]",
      "for i in range(1, len(a)):",
      "    if a[i] > max_val:",
      "        max_val = a[i]",
      "print(max_val)"
    ],
    steps: [
      {
        short: "設初始擂主",
        badge: "INIT",
        stagePill: "max_val = a[0] (18)",
        title: "先將第一個元素 a[0] 設為初始最大值",
        desc: "執行 max_val = a[0]（18）。留意切勿把 max_val 寫死為 0，否則遇到全負數陣列就會出錯！",
        calloutLabel: "DSE 經典陷阱",
        calloutText: "永遠用第一個元素 a[0] 做初始值，再從索引 1 開始比較。",
        lines: [1, 2],
        blocks: [
          { id: "b0", val: 18, x: 0, z: 0.22, state: "active" },
          { id: "b1", val: 42, x: 1, z: 0, state: "idle" },
          { id: "b2", val: 27, x: 2, z: 0, state: "idle" },
          { id: "b3", val: 65, x: 3, z: 0, state: "idle" },
          { id: "b4", val: 31, x: 4, z: 0, state: "idle" }
        ],
        pills: [{ x: 0.5, z: 0.9, text: "擂主 max_val = 18", tone: "primary" }],
        ctx: {
          title: "擂台最大值追蹤",
          pill: "初始化",
          rows: [
            { k: "max_val", v: "18", active: true },
            { k: "挑戰者", v: "待上場", active: false }
          ],
          note: "循環由 range(1, len(a)) 開始，不必自己跟自己比。"
        }
      },
      {
        short: "i=1 刷新",
        badge: "UPDATE",
        stagePill: "42 > 18 → 換擂主",
        title: "挑戰者 42 勝出！max_val 更新為 42",
        desc: "檢查 a[1] = 42 > 18 成立，立即刷新 max_val = 42。",
        calloutLabel: "狀態更新",
        calloutText: "只有嚴格大於目前 max_val 才更新。",
        lines: [3, 4, 5],
        blocks: [
          { id: "b0", val: 18, x: 0, z: 0, state: "dimmed" },
          { id: "b1", val: 42, x: 1, z: 0.26, state: "active" },
          { id: "b2", val: 27, x: 2, z: 0, state: "idle" },
          { id: "b3", val: 65, x: 3, z: 0, state: "idle" },
          { id: "b4", val: 31, x: 4, z: 0, state: "idle" }
        ],
        pills: [{ x: 1.5, z: 0.94, text: "新擂主：42", tone: "primary" }],
        ctx: {
          title: "擂台最大值追蹤",
          pill: "i = 1",
          rows: [
            { k: "比較 42 > 18", v: "True（更新）", active: true },
            { k: "max_val", v: "42", active: true }
          ],
          note: "42 取代 18 成為新擂主。"
        }
      },
      {
        short: "i=2 維持",
        badge: "KEEP",
        stagePill: "27 > 42 → False",
        title: "挑戰者 27 落敗，max_val 維持 42",
        desc: "a[2] = 27 沒有大於 42，略過更新，擂主地位不變。",
        calloutLabel: "保持不變",
        calloutText: "條件不成立時，max_val 保留舊值。",
        lines: [3, 4],
        blocks: [
          { id: "b0", val: 18, x: 0, z: 0, state: "dimmed" },
          { id: "b1", val: 42, x: 1, z: 0.18, state: "cyan" },
          { id: "b2", val: 27, x: 2, z: 0.12, state: "dimmed" },
          { id: "b3", val: 65, x: 3, z: 0, state: "idle" },
          { id: "b4", val: 31, x: 4, z: 0, state: "idle" }
        ],
        pills: [{ x: 2.5, z: 0.82, text: "27 ≤ 42（不換）", tone: "cyan" }],
        ctx: {
          title: "擂台最大值追蹤",
          pill: "i = 2",
          rows: [
            { k: "比較 27 > 42", v: "False", active: true },
            { k: "max_val", v: "42", active: false }
          ],
          note: "繼續檢查下一位挑戰者 a[3] = 65。"
        }
      },
      {
        short: "i=3,4 定勝負",
        badge: "DONE",
        stagePill: "最終 max_val = 65",
        title: "65 刷新紀錄並衛冕到最後，輸出 65",
        desc: "i = 3 時 65 > 42 刷新擂主；i = 4 時 31 不敵 65，循環結束印出最大值 65。",
        calloutLabel: "總結",
        calloutText: "找最小值只需把 > 改成 <，並將變量改名為 min_val。",
        lines: [4, 5, 6],
        blocks: [
          { id: "b0", val: 18, x: 0, z: 0, state: "dimmed" },
          { id: "b1", val: 42, x: 1, z: 0, state: "dimmed" },
          { id: "b2", val: 27, x: 2, z: 0, state: "dimmed" },
          { id: "b3", val: 65, x: 3, z: 0.3, state: "done" },
          { id: "b4", val: 31, x: 4, z: 0, state: "dimmed" }
        ],
        pills: [{ x: 3.5, z: 0.98, text: "最終最大值：65", tone: "mint" }],
        ctx: {
          title: "擂台最大值追蹤",
          pill: "完成",
          rows: [
            { k: "比較總次數", v: "4 次 (n - 1)", active: false },
            { k: "最終輸出", v: "65", active: true }
          ],
          note: "完整掃描所有元素一次（O(n)）。"
        }
      }
    ]
  },

  "9": {
    title: "L09 陣列插入（逆序後移）與容量邊界",
    subtitle: "Ch.9 · 懸浮新塊、連鎖讓位與邊界封口",
    view: { unit: 62, ox: 205, oy: 145 },
    tray: { count: 6, startIdx: 0, cap: true },
    code: [
      "a = [7, 15, 19, 25, 31, None]",
      "pos = 2",
      "for i in range(5, pos, -1):",
      "    a[i] = a[i - 1]",
      "a[pos] = 12"
    ],
    steps: [
      {
        short: "準備插入",
        badge: "INIT",
        stagePill: "pos = 2, val = 12",
        title: "在索引 2 插入 12：尾端尚有 1 個空位",
        desc: "陣列容量 6 格（右側紅斜線封口代表上限），目前索引 5 為空（None）。新方塊 12 懸浮在索引 2 上方等待讓位。",
        calloutLabel: "為何要逆序後移？",
        calloutText: "若從左往右搬，a[3] 會先被 a[2] 覆寫而遺失！必須由尾端往回搬（5 → 4 → 3）。",
        lines: [1, 2],
        blocks: [
          { id: "b0", val: 7, x: 0, z: 0, state: "idle" },
          { id: "b1", val: 15, x: 1, z: 0, state: "idle" },
          { id: "b2", val: 19, x: 2, z: 0, state: "idle" },
          { id: "b3", val: 25, x: 3, z: 0, state: "idle" },
          { id: "b4", val: 31, x: 4, z: 0, state: "idle" },
          { id: "n12", val: 12, x: 2, z: 1.15, state: "active" }
        ],
        pills: [{ x: 2.5, z: 1.8, text: "準備插入 12 到 a[2]", tone: "primary" }],
        ctx: {
          title: "What it costs（操作成本）",
          pill: "搬移：0 次",
          rows: [
            { k: "中間插入（逆序後移）", v: "O(n)", active: true },
            { k: "需搬移元素", v: "31, 25, 19", active: false }
          ],
          note: "從尾端索引 5 開始逆序後移。"
        }
      },
      {
        short: "後移 31",
        badge: "SHIFT #1",
        stagePill: "i = 5: a[5] = a[4]",
        title: "逆序第 1 步：把 31 從索引 4 移至索引 5",
        desc: "執行 a[5] = a[4]，最尾端的 31 率先向右移入空位，清出索引 4。",
        calloutLabel: "逆序步長 -1",
        calloutText: "range(5, 2, -1) 依序產生 i = 5, 4, 3。",
        lines: [3, 4],
        blocks: [
          { id: "b0", val: 7, x: 0, z: 0, state: "idle" },
          { id: "b1", val: 15, x: 1, z: 0, state: "idle" },
          { id: "b2", val: 19, x: 2, z: 0, state: "idle" },
          { id: "b3", val: 25, x: 3, z: 0, state: "idle" },
          { id: "b4", val: 31, x: 5, z: 0.14, state: "cyan" },
          { id: "n12", val: 12, x: 2, z: 1.15, state: "active" }
        ],
        pills: [{ x: 5.5, z: 0.82, text: "31 右移 → a[5]", tone: "cyan" }],
        ctx: {
          title: "What it costs（操作成本）",
          pill: "搬移：1 次",
          rows: [
            { k: "目前動作", v: "a[5] ← a[4]", active: true },
            { k: "剩餘需移", v: "25, 19", active: false }
          ],
          note: "安全騰出索引 4，沒有覆寫任何資料。"
        }
      },
      {
        short: "後移 25, 19",
        badge: "SHIFT #2-3",
        stagePill: "25→a[4], 19→a[3]",
        title: "繼續逆序後移 25 與 19，成功騰出索引 2",
        desc: "i = 4 把 25 移至索引 4，i = 3 把 19 移至索引 3，索引 2 終於空出來！",
        calloutLabel: "對比刪除",
        calloutText: "插入要「逆序後移」；刪除則相反，要「正序前移」填補空洞。",
        lines: [3, 4],
        blocks: [
          { id: "b0", val: 7, x: 0, z: 0, state: "idle" },
          { id: "b1", val: 15, x: 1, z: 0, state: "idle" },
          { id: "b2", val: 19, x: 3, z: 0.14, state: "cyan" },
          { id: "b3", val: 25, x: 4, z: 0.1, state: "cyan" },
          { id: "b4", val: 31, x: 5, z: 0, state: "cyan" },
          { id: "n12", val: 12, x: 2, z: 1.0, state: "active" }
        ],
        pills: [{ x: 2.5, z: 0.25, text: "a[2] 已騰空", tone: "mint" }],
        ctx: {
          title: "What it costs（操作成本）",
          pill: "搬移：3 次",
          rows: [
            { k: "累計搬移", v: "3 個元素", active: true },
            { k: "目標空位", v: "a[2] 就緒", active: true }
          ],
          note: "後方 3 個元素已全部平滑右移。"
        }
      },
      {
        short: "落格完成",
        badge: "INSERTED",
        stagePill: "a[2] = 12（已滿 6/6）",
        title: "新方塊 12 落入 a[2]！陣列現已滿載",
        desc: "執行 a[2] = 12，方塊穩妥落入目標槽位；此時 6 格全滿，再插入便會撞上右側斜線容量上限。",
        calloutLabel: "複雜度總結",
        calloutText: "中間插入因要搬移後方元素，最壞時間複雜度為 O(n)。",
        lines: [5],
        blocks: [
          { id: "b0", val: 7, x: 0, z: 0, state: "idle" },
          { id: "b1", val: 15, x: 1, z: 0, state: "idle" },
          { id: "n12", val: 12, x: 2, z: 0, state: "done" },
          { id: "b2", val: 19, x: 3, z: 0, state: "cyan" },
          { id: "b3", val: 25, x: 4, z: 0, state: "cyan" },
          { id: "b4", val: 31, x: 5, z: 0, state: "cyan" }
        ],
        pills: [{ x: 2.5, z: 0.75, text: "a[2] = 12 完成", tone: "mint" }],
        ctx: {
          title: "What it costs（操作成本）",
          pill: "完成 · 搬移 3 次",
          rows: [
            { k: "最終列表", v: "[7, 15, 12, 19, 25, 31]", active: true },
            { k: "容量狀態", v: "6 / 6（已滿）", active: false }
          ],
          note: "完整呈現「先逆序後移、後寫入新值」的標準流程。"
        }
      }
    ]
  },

  "10": {
    title: "L10 一維陣列綜合解難：篩選合格分數",
    subtitle: "Ch.10 · 遍歷＋條件判斷＋新列表收集",
    view: { unit: 66, ox: 225, oy: 150 },
    tray: { count: 4, startIdx: 0 },
    code: [
      "marks = [45, 78, 32, 90]",
      "passed = []",
      "for i in range(0, len(marks)):",
      "    if marks[i] >= 50:",
      "        passed.append(marks[i])"
    ],
    steps: [
      {
        short: "準備資料",
        badge: "INIT",
        stagePill: "passed = []",
        title: "載入 4 個分數並建立空白結果列表",
        desc: "我們將掃描 marks 的每一格，只有分數 >= 50 的方塊才會被複製到 passed 列表。",
        calloutLabel: "組合算法",
        calloutText: "綜合解難常把「遍歷 + 選擇判斷 + 累加/收集」三者串連起來。",
        lines: [1, 2],
        blocks: [
          { id: "m0", val: 45, x: 0, z: 0, state: "idle" },
          { id: "m1", val: 78, x: 1, z: 0, state: "idle" },
          { id: "m2", val: 32, x: 2, z: 0, state: "idle" },
          { id: "m3", val: 90, x: 3, z: 0, state: "idle" }
        ],
        pills: [{ x: 1.5, z: 0.72, text: "篩選門檻：>= 50", tone: "cyan" }],
        ctx: {
          title: "篩選結果追蹤",
          pill: "passed = []",
          rows: [
            { k: "已檢查", v: "0 / 4", active: false },
            { k: "passed 內容", v: "[]", active: true }
          ],
          note: "準備從索引 0 開始逐格篩選。"
        }
      },
      {
        short: "篩選 45, 78",
        badge: "FILTER",
        stagePill: "78 合格收入",
        title: "45 不合格略過；78 合格加入 passed",
        desc: "i = 0 時 45 < 50 變暗略過；i = 1 時 78 >= 50 亮燈並 append 至 passed。",
        calloutLabel: "條件過濾",
        calloutText: "原列表 marks 不會被修改，合格項目會另外收集在 passed。",
        lines: [3, 4, 5],
        blocks: [
          { id: "m0", val: 45, x: 0, z: 0, state: "dimmed" },
          { id: "m1", val: 78, x: 1, z: 0.25, state: "active" },
          { id: "m2", val: 32, x: 2, z: 0, state: "idle" },
          { id: "m3", val: 90, x: 3, z: 0, state: "idle" }
        ],
        pills: [{ x: 1.5, z: 0.92, text: "78 >= 50 → 加入", tone: "primary" }],
        ctx: {
          title: "篩選結果追蹤",
          pill: "1 人合格",
          rows: [
            { k: "marks[0] = 45", v: "略過", active: false },
            { k: "marks[1] = 78", v: "加入 passed", active: true },
            { k: "passed", v: "[78]", active: true }
          ],
          note: "繼續檢查餘下兩個分數。"
        }
      },
      {
        short: "篩選 32, 90",
        badge: "DONE",
        stagePill: "passed = [78, 90]",
        title: "32 略過、90 加入，完成篩選 [78, 90]",
        desc: "i = 2 的 32 淘汰，i = 3 的 90 通過，最終 passed 保留兩個合格分數 [78, 90]。",
        calloutLabel: "延伸運算",
        calloutText: "完成篩選後可即時用 len(passed) 計算合格人數與合格率。",
        lines: [4, 5],
        blocks: [
          { id: "m0", val: 45, x: 0, z: 0, state: "dimmed" },
          { id: "m1", val: 78, x: 1, z: 0.16, state: "done" },
          { id: "m2", val: 32, x: 2, z: 0, state: "dimmed" },
          { id: "m3", val: 90, x: 3, z: 0.25, state: "done" }
        ],
        pills: [{ x: 3.5, z: 0.92, text: "passed = [78, 90]", tone: "mint" }],
        ctx: {
          title: "篩選結果追蹤",
          pill: "完成",
          rows: [
            { k: "合格名單", v: "[78, 90]", active: true },
            { k: "合格人數", v: "2 / 4 (50%)", active: true }
          ],
          note: "多算法組合完成。"
        }
      }
    ]
  },

  "11": {
    title: "L11 邊界測試數據與邏輯除錯（Debugging）",
    subtitle: "Ch.11 · 正常值、邊界值與無效值三類測試",
    view: { unit: 72, ox: 255, oy: 175 },
    code: [
      "score = int(input())",
      "if score >= 0 and score <= 100:",
      "    if score >= 50:",
      "        print('Pass')",
      "    else:",
      "        print('Fail')",
      "else:",
      "    print('Invalid')"
    ],
    steps: [
      {
        short: "正常測試",
        badge: "NORMAL",
        stagePill: "測試值：75 → Pass",
        title: "正常數據（Normal Data）：輸入 75",
        desc: "75 落在 0–100 範圍內且 >= 50，順利輸出 Pass，驗證主流程正常。",
        calloutLabel: "測試策略",
        calloutText: "只測正常數據不夠！程式最常出錯的位置是「剛好踩在分界線上」的數值。",
        lines: [1, 2, 3, 4],
        blocks: [
          { id: "t1", val: 75, sub: "正常", x: 0, z: 0.22, state: "done" },
          { id: "t2", val: 50, sub: "邊界", x: 2, z: 0, state: "idle" },
          { id: "t3", val: 101, sub: "無效", x: 4, z: 0, state: "idle" }
        ],
        pills: [{ x: 0.5, z: 0.9, text: "75 → Pass ✓", tone: "mint" }],
        ctx: {
          title: "測試數據覆蓋表",
          pill: "1 / 3 通過",
          rows: [
            { k: "正常數據 (75)", v: "Pass ✓", active: true },
            { k: "邊界數據 (50)", v: "待測", active: false },
            { k: "無效數據 (101)", v: "待測", active: false }
          ],
          note: "正常路徑運作正常。"
        }
      },
      {
        short: "邊界測試",
        badge: "BOUNDARY",
        stagePill: "測試值：50 → 捉出 > 與 >= 錯誤",
        title: "邊界數據（Boundary Data）：輸入 50",
        desc: "剛好輸入 50，測試條件是否正確寫成 >= 50（若誤寫成 > 50，50 分會被錯判 Fail！）。",
        calloutLabel: "DSE 必考",
        calloutText: "邊界數據專用來揭發「差一錯誤（Off-by-one Error）」，例如 < 與 <= 混淆。",
        lines: [2, 3, 4],
        blocks: [
          { id: "t1", val: 75, sub: "正常", x: 0, z: 0, state: "done" },
          { id: "t2", val: 50, sub: "邊界", x: 2, z: 0.28, state: "active" },
          { id: "t3", val: 101, sub: "無效", x: 4, z: 0, state: "idle" }
        ],
        pills: [{ x: 2.5, z: 0.95, text: "50 >= 50 → Pass ✓", tone: "primary" }],
        ctx: {
          title: "測試數據覆蓋表",
          pill: "2 / 3 通過",
          rows: [
            { k: "正常數據 (75)", v: "Pass ✓", active: false },
            { k: "邊界數據 (50)", v: "Pass ✓", active: true },
            { k: "無效數據 (101)", v: "待測", active: false }
          ],
          note: "確認沒有出現 > 與 >= 的邊界邏輯錯誤。"
        }
      },
      {
        short: "無效測試",
        badge: "INVALID",
        stagePill: "測試值：101 → Invalid",
        title: "無效數據（Invalid Data）：輸入 101",
        desc: "輸入超界分數 101，確認第 2 行範圍檢驗能擋住異常輸入，並進入第 8 行輸出 Invalid。",
        calloutLabel: "完整覆蓋",
        calloutText: "三類測試數據齊全，才能保證程式所有分支都經過驗證。",
        lines: [2, 7, 8],
        blocks: [
          { id: "t1", val: 75, sub: "正常", x: 0, z: 0, state: "done" },
          { id: "t2", val: 50, sub: "邊界", x: 2, z: 0, state: "done" },
          { id: "t3", val: 101, sub: "無效", x: 4, z: 0.25, state: "error" }
        ],
        pills: [{ x: 4.5, z: 0.92, text: "101 → Invalid ✓", tone: "err" }],
        ctx: {
          title: "測試數據覆蓋表",
          pill: "3 / 3 全覆蓋",
          rows: [
            { k: "正常數據 (75)", v: "Pass ✓", active: false },
            { k: "邊界數據 (50)", v: "Pass ✓", active: false },
            { k: "無效數據 (101)", v: "Invalid ✓", active: true }
          ],
          note: "全部 3 類測試數據皆通過驗證！"
        }
      }
    ]
  }
};
