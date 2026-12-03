// Python Lab v6.0 — Practice Bank Loaded Dynamically After Google Login
var PRACTICE_BANK = [];

window.validatePracticeBankIntegrity = function validatePracticeBankIntegrity() {
  if (typeof PRACTICE_BANK === 'undefined' || !Array.isArray(PRACTICE_BANK)) return [];
  const refPattern = /(這個算法|此算法|此流程圖|以上算法|這個偽代碼|以下偽代碼|此偽代碼|承上題|承\s*Q\d+)/;
  const warnings = [];
  PRACTICE_BANK.forEach((q) => {
    if (q.hidden) return;
    const stem = String(q.stem || '');
    const hasCodeBlock = stem.includes('```');
    const hasTable = /\|\s*:?---/.test(stem);
    if (refPattern.test(stem) && !hasCodeBlock && !hasTable) {
      warnings.push(`${q.id} (${q.code || ''}): ${stem.slice(0, 60).replace(/\s+/g, ' ')}`);
    }
  });
  return warnings;
};
