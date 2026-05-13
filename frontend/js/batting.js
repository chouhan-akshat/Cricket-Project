/* batting.js — Input handling, timing, hit detection, comic effects */

window.Batting = (function () {

  let hitCallback = null;
  let active = false;

  // Register callback for when player hits
  function onHit(fn) { hitCallback = fn; }

  function enable()  { active = true; }
  function disable() { active = false; }

  // Listen for space / tap / click
  function init() {
    document.addEventListener('keydown', e => {
      if ((e.code === 'Space' || e.code === 'Enter') && active) {
        e.preventDefault();
        triggerHit();
      }
    });
    document.getElementById('gameCanvas').addEventListener('pointerdown', () => {
      if (active) triggerHit();
    });
  }

  function triggerHit() {
    if (hitCallback) hitCallback();
  }

  /* ── Timing evaluation ───────────────────────────────── */
  // progress: 0→1 along the reaction bar fill
  // perfectStart/End: fraction of bar that is the "perfect" zone
  function evaluateTiming(progress, perfectStart, perfectEnd) {
    if (progress >= perfectStart && progress <= perfectEnd) return 'PERFECT';
    const margin = (perfectEnd - perfectStart);
    if (progress >= perfectStart - margin && progress <= perfectEnd + margin) return 'GREAT';
    if (progress >= perfectStart - margin*2 && progress <= perfectEnd + margin*2) return 'GOOD';
    if (progress >= perfectStart - margin*3 && progress <= perfectEnd + margin*3) return 'LATE';
    return 'MISS';
  }

  /* ── Runs from timing ─────────────────────────────────── */
  function runsFromTiming(timing) {
    switch (timing) {
      case 'PERFECT': return Math.random() < 0.7 ? 6 : 4;
      case 'GREAT':   return Math.random() < 0.5 ? 4 : 2;
      case 'GOOD':    return Math.random() < 0.6 ? 2 : 1;
      case 'LATE':    return 1;
      case 'MISS':    return 0;
    }
    return 0;
  }

  /* ── Comic word effects ──────────────────────────────── */
  const WORDS = {
    PERFECT: { text: '💥 BOOM!',   color: '#FFE03A', stroke: '#FF6B2B' },
    GREAT:   { text: '⚡ CRACK!',  color: '#FF6B2B', stroke: '#cc3300' },
    GOOD:    { text: '🏏 SMASH!',  color: '#2ECC71', stroke: '#1a8c4e' },
    LATE:    { text: '✅ NUDGE',   color: '#3498DB', stroke: '#1a6aa0' },
    MISS:    { text: '❌ OUT!',    color: '#E74C3C', stroke: '#8b0000' },
    SIX:     { text: '🌟 SIX!',    color: '#FFE03A', stroke: '#FF6B2B' },
    FOUR:    { text: '💨 FOUR!',   color: '#2ECC71', stroke: '#1a8c4e' },
  }

  function spawnComicWord(key, x, y) {
    const overlay = document.getElementById('comicOverlay');
    const w = WORDS[key] || WORDS.GOOD;
    const el = document.createElement('div');
    el.className = 'comic-word';
    el.textContent = w.text;
    el.style.cssText = `
      left:${x}px; top:${y}px;
      color:${w.color};
      -webkit-text-stroke: 4px ${w.stroke};
      text-shadow: 6px 6px 0 rgba(0,0,0,0.4);
    `;
    overlay.appendChild(el);
    setTimeout(() => el.remove(), 750);
  }

  function spawnParticles(x, y, color) {
    const overlay = document.getElementById('comicOverlay');
    const count = 14;
    for (let i = 0; i < count; i++) {
      const el = document.createElement('div');
      el.className = 'particle';
      const angle = (i / count) * Math.PI * 2;
      const dist  = 60 + Math.random() * 80;
      el.style.cssText = `
        left:${x}px; top:${y}px;
        background:${color};
        --tx: ${Math.cos(angle)*dist}px;
        --ty: ${Math.sin(angle)*dist}px;
        --dur: ${0.5 + Math.random()*0.4}s;
      `;
      overlay.appendChild(el);
      setTimeout(() => el.remove(), 900);
    }
  }

  function spawnBurstRing(x, y, color) {
    const overlay = document.getElementById('comicOverlay');
    const el = document.createElement('div');
    el.className = 'burst-ring';
    el.style.cssText = `
      left:${x}px; top:${y}px;
      width:160px; height:160px;
      border: 6px solid ${color};
    `;
    overlay.appendChild(el);
    setTimeout(() => el.remove(), 600);
  }

  function flashScreen(color) {
    const overlay = document.getElementById('comicOverlay');
    const el = document.createElement('div');
    el.className = 'flash';
    el.style.background = color;
    overlay.appendChild(el);
    setTimeout(() => el.remove(), 350);
  }

  function screenShake(intensity = 10) {
    const gs = document.getElementById('gameScreen');
    const start = Date.now();
    const duration = 400;
    function shake() {
      const elapsed = Date.now() - start;
      if (elapsed > duration) { gs.style.transform = ''; return; }
      const power = (1 - elapsed / duration) * intensity;
      gs.style.transform = `translate(${(Math.random()-0.5)*power*2}px,${(Math.random()-0.5)*power*2}px)`;
      requestAnimationFrame(shake);
    }
    shake();
  }

  function showTimingFeedback(timing, runs) {
    const el = document.getElementById('timingFeedback');
    const colors = { PERFECT:'#FFE03A', GREAT:'#FF6B2B', GOOD:'#2ECC71', LATE:'#3498DB', MISS:'#E74C3C' };
    const msgs   = {
      PERFECT:`✨ PERFECT! +${runs}`, GREAT:`⚡ GREAT! +${runs}`, GOOD:`✅ GOOD! +${runs}`,
      LATE:`⚠️ LATE! +${runs}`, MISS:'❌ WICKET!'
    };
    el.textContent  = msgs[timing] || '';
    el.style.color  = colors[timing] || '#fff';
    el.style.transform = 'scale(1.3)';
    setTimeout(() => { el.style.transform = 'scale(1)'; }, 200);
    setTimeout(() => { el.textContent = ''; }, 1200);
  }

  /* ── Pop score HUD ───────────────────────────────────── */
  function popScore() {
    const el = document.getElementById('hudScore');
    el.classList.add('pop');
    setTimeout(() => el.classList.remove('pop'), 200);
  }

  return {
    init, onHit, enable, disable,
    evaluateTiming, runsFromTiming,
    spawnComicWord, spawnParticles, spawnBurstRing, flashScreen, screenShake,
    showTimingFeedback, popScore
  };
})();
