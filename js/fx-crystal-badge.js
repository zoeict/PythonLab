// =========================================================================
// PYTHON LAB v8.5 — COMPACT OEI LEVEL-UP CELEBRATION MODAL
// =========================================================================
(function () {
  'use strict';

  function playCrystalChime(enableAudio) {
    if (!enableAudio) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i % 2 === 0 ? 'triangle' : 'sine';
        const t0 = now + i * 0.055;
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(0.001, t0);
        gain.gain.linearRampToValueAtTime(0.075, t0 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.95);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 1.0);
      });
      setTimeout(() => { try { ctx.close(); } catch (e) {} }, 1500);
    } catch (e) {}
  }

  // 彈出後 3 秒自動關閉（亦可按畫面或 Esc 提早關閉）
  const AUTO_CLOSE_MS = 3000;
  let autoCloseTimer = null;
  let hideTimer = null;

  function closeCrystalBadge() {
    const modal = document.getElementById('crystalBadgeOverlay');
    if (!modal) return;
    clearTimeout(autoCloseTimer);
    autoCloseTimer = null;
    modal.classList.remove('is-open');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => modal.classList.add('hidden'), 240);
  }

  function showCrystalBadgeCelebration(opts = {}) {
    const modal = document.getElementById('crystalBadgeOverlay');
    if (!modal) return;

    const lv = Math.max(1, Number(opts.lv) || 1);
    const isSelf = opts.kind === 'self';
    const badgeTag = isSelf ? `自學 LV.${lv}` : `LV.${String(lv).padStart(2, '0')} 達成`;
    const title = opts.title || (isSelf ? `自學等級提升至 LV.${lv}` : `完成第 ${lv} 課全部題目`);
    const subtitle = opts.subtitle || '做得好！繼續挑戰下一關！';

    const tagEl = document.getElementById('cbTag');
    const titleEl = document.getElementById('cbTitle');
    const subEl = document.getElementById('cbSubtitle');
    const oeiImg = document.getElementById('cbOeiGif');

    if (tagEl) tagEl.textContent = badgeTag;
    if (titleEl) titleEl.textContent = title;
    if (subEl) subEl.textContent = subtitle;

    // Single-GIF-per-screen guard: hide floating mascot before showing modal GIF
    if (window.MascotOEI && typeof window.MascotOEI.hide === 'function') {
      window.MascotOEI.hide();
    }
    if (oeiImg) {
      oeiImg.src = './assets/img/oei/eureka.gif';
      oeiImg.alt = '吉祥物 OEI：靈光一閃慶祝過關';
    }

    const spHost = document.getElementById('cbSparkles');
    if (spHost) {
      spHost.innerHTML = '';
      const colors = ['#E6FF00', '#00F5A0', '#00E5FF', '#FFFFFF'];
      for (let i = 0; i < 12; i++) {
        const s = document.createElement('span');
        s.className = 'cb-spark';
        const ang = (Math.PI * 2 * i) / 12 + (Math.random() * 0.25 - 0.12);
        const dist = 56 + Math.random() * 36;
        s.style.setProperty('--tx', `${Math.round(Math.cos(ang) * dist)}px`);
        s.style.setProperty('--ty', `${Math.round(Math.sin(ang) * dist)}px`);
        s.style.background = colors[i % colors.length];
        s.style.width = '7px';
        s.style.height = '7px';
        spHost.appendChild(s);
      }
    }

    clearTimeout(hideTimer);
    modal.classList.remove('hidden');
    requestAnimationFrame(() => modal.classList.add('is-open'));
    playCrystalChime(opts.enableAudio !== false);
    clearTimeout(autoCloseTimer);
    autoCloseTimer = setTimeout(closeCrystalBadge, AUTO_CLOSE_MS);
  }

  function triggerRewardCelebration(opts = {}) {
    showCrystalBadgeCelebration(opts);
  }

  window.addEventListener('DOMContentLoaded', () => {
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeCrystalBadge();
    });
  });

  window.CrystalBadgeEngine = {
    show: showCrystalBadgeCelebration,
    close: closeCrystalBadge,
    trigger: triggerRewardCelebration
  };
})();
