/* leaderboard.js — API-backed leaderboard with LocalStorage fallback */

window.Leaderboard = (function () {
  const LOCAL_KEY = 'cricket_arcade_lb';
  // 💡 CHANGE THIS to your deployed backend URL (e.g. 'https://your-backend.onrender.com')
  const PROD_BACKEND_URL = ''; 

  const API_BASE = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? (window.location.port === '3001' ? '' : 'http://localhost:3001')
    : (PROD_BACKEND_URL || window.location.origin);

  let useAPI = false;
  let socket = null;

  // ── Check if backend is available ──────────────────────────
  async function checkBackend() {
    try {
      const res = await fetch(`${API_BASE}/api/health`, { signal: AbortSignal.timeout(2000) });
      if (res.ok) {
        useAPI = true;
        console.log('🌐 Online leaderboard active');
        initSocket();
      }
    } catch {
      useAPI = false;
      console.log('📦 Offline mode — using LocalStorage');
      updateOnlineStatus(false);
    }
  }
  checkBackend();

  function initSocket() {
    if (typeof io === 'undefined') return;
    socket = io(API_BASE);

    socket.on('connect', () => updateOnlineStatus(true));
    socket.on('disconnect', () => updateOnlineStatus(false));

    socket.on('players:online', (count) => {
      const el = document.getElementById('onlineCount');
      if (el) el.textContent = `🟢 ${count} Players Online`;
    });

    socket.on('leaderboard:update', (top10) => {
      // Re-render splash and gameover if they are visible
      renderInto('splashLeaderboard');
      renderInto('goLeaderboard');
    });
  }

  function updateOnlineStatus(online) {
    const el = document.getElementById('onlineCount');
    if (el) {
      el.textContent = online ? '🟢 Online' : '🔴 Offline';
      el.style.color = online ? '#44ff88' : '#ff4444';
    }
  }

  // ── LocalStorage helpers ───────────────────────────────────
  function localLoad() {
    try { return JSON.parse(localStorage.getItem(LOCAL_KEY)) || []; } catch { return []; }
  }
  function localSave(entries) {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(entries));
  }

  // ── Submit score ───────────────────────────────────────────
  async function submit(name, score, balls = 0, wickets = 0) {
    // Always save locally
    const local = localLoad();
    const existing = local.findIndex(e => e.name === name);
    if (existing >= 0) {
      if (score > local[existing].score) local[existing].score = score;
    } else {
      local.push({ name: name.trim() || 'Anonymous', score });
    }
    local.sort((a, b) => b.score - a.score);
    localSave(local.slice(0, 20));

    // Try API
    if (useAPI) {
      try {
        const res = await fetch(`${API_BASE}/api/scores`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: name.trim(), score, balls, wickets })
        });
        if (res.ok) {
          const data = await res.json();
          return { rank: data.rank, top10: data.top10, source: 'api' };
        }
      } catch (err) { console.warn('API submit failed, using local:', err.message); }
    }

    const r = local.findIndex(e => e.name === name && e.score === score) + 1;
    return { rank: r || local.length, top10: local.slice(0, 10), source: 'local' };
  }

  // ── Get rank ───────────────────────────────────────────────
  function rank(name, score) {
    const entries = localLoad();
    const idx = entries.findIndex(e => e.name === name && e.score === score);
    return idx >= 0 ? idx + 1 : entries.length + 1;
  }

  // ── Render leaderboard into a container ────────────────────
  async function renderInto(containerId, highlightName = '') {
    const el = document.getElementById(containerId);
    if (!el) return;

    let entries = [];

    // Try API first
    if (useAPI) {
      try {
        const res = await fetch(`${API_BASE}/api/leaderboard/top`, { signal: AbortSignal.timeout(2000) });
        if (res.ok) entries = await res.json();
      } catch { /* fall through to local */ }
    }

    // Fallback to local
    if (!entries.length) entries = localLoad().slice(0, 10);

    if (!entries.length) {
      el.innerHTML = '<div style="color:rgba(255,255,255,0.4);font-size:13px">No scores yet — be first!</div>';
      return;
    }

    el.innerHTML = entries.map((e, i) => {
      const medals = ['🥇', '🥈', '🥉'];
      const medal  = medals[i] || `${i + 1}.`;
      const isYou  = e.name === highlightName;
      return `<div class="lb-entry" style="${isYou ? 'background:rgba(255,224,58,0.12);border-radius:8px;' : ''}">
        <span class="rank">${medal}</span>
        <span class="name">${e.name}${isYou ? ' 👈' : ''}</span>
        <span class="score">${e.score}</span>
      </div>`;
    }).join('');
  }

  return { submit, rank, renderInto, load: localLoad, checkBackend };
})();
