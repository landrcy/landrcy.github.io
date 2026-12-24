/* ==========================================================================
   llc-leaderboard.js — Unified Live + Offline Global Leaderboard Engine
   Works across all 20 Offline Arcade games AND every game opened inside LLC.
   - Offline-first: persists personal bests, run history & cached global rows
     in localStorage; queues scores offline and auto-syncs when back online.
   - Live Global Board: instant serverless sync via ntfy.sh (same proven
     architecture as Test Your Luck).
   ========================================================================== */

(() => {
  if (window.LLCLeaderboard) return;

  const TOPIC = 'https://ntfy.sh/llc-global-leaderboard-v1-landry';
  const LIVE_READ = TOPIC + '/json?poll=1&since=72h';

  const PID_KEY = 'llc-lb-pid-v1';
  const NAME_KEY = 'llc-lb-name-v1';
  const CACHE_KEY = 'llc-lb-cache-v1';
  const LOCAL_RUNS_KEY = 'llc-lb-runs-v1';
  const QUEUE_KEY = 'llc-lb-queue-v1';

  const debounceTimers = new Map();
  let styleInjected = false;

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeJSON(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {}
  }

  function getPlayerId() {
    let id = '';
    try { id = localStorage.getItem(PID_KEY) || ''; } catch (_) {}
    if (!id) {
      const raw = (crypto && crypto.randomUUID)
        ? crypto.randomUUID().replace(/-/g, '')
        : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
      id = raw.slice(0, 24);
      try { localStorage.setItem(PID_KEY, id); } catch (_) {}
    }
    return id;
  }

  function cleanName(raw) {
    return String(raw || '')
      .replace(/[^\w\s\-'.!]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 16);
  }

  function getPlayerName() {
    try {
      const saved = cleanName(localStorage.getItem(NAME_KEY) || '');
      if (saved) return saved;
    } catch (_) {}
    const def = 'Player ' + getPlayerId().slice(-4).toUpperCase();
    return def;
  }

  function setPlayerName(raw) {
    const cleaned = cleanName(raw);
    if (!cleaned) return getPlayerName();
    try { localStorage.setItem(NAME_KEY, cleaned); } catch (_) {}
    return cleaned;
  }

  function formatScore(val) {
    const n = Number(val);
    if (!Number.isFinite(n)) return '0';
    return Math.round(n).toLocaleString('en-US');
  }

  function recordLocalRun(gameId, score) {
    const num = Math.floor(Number(score));
    if (!gameId || !Number.isFinite(num) || num <= 0) return;
    const all = readJSON(LOCAL_RUNS_KEY, {});
    const list = Array.isArray(all[gameId]) ? all[gameId] : [];
    const name = getPlayerName();
    const top = list[0] ? Number(list[0].score) : 0;
    if (list.length === 0 || num > top || Date.now() - (list[0].ts || 0) > 60000) {
      list.push({ score: num, name, ts: Date.now() });
      list.sort((a, b) => b.score - a.score || b.ts - a.ts);
      all[gameId] = list.slice(0, 12);
      writeJSON(LOCAL_RUNS_KEY, all);
    }
  }

  function getLocalRuns(gameId) {
    const all = readJSON(LOCAL_RUNS_KEY, {});
    return Array.isArray(all[gameId]) ? all[gameId] : [];
  }

  function mergeIntoCache(gameId, entry) {
    const cache = readJSON(CACHE_KEY, {});
    const map = (cache[gameId] && typeof cache[gameId] === 'object') ? cache[gameId] : {};
    const prev = map[entry.p];
    if (!prev || entry.s >= prev.s) {
      map[entry.p] = { n: entry.n, s: entry.s, t: entry.t || Date.now() };
      cache[gameId] = map;
      writeJSON(CACHE_KEY, cache);
    }
  }

  function getCachedGlobalRows(gameId) {
    const cache = readJSON(CACHE_KEY, {});
    const map = (cache[gameId] && typeof cache[gameId] === 'object') ? cache[gameId] : {};
    return Object.entries(map)
      .map(([pid, e]) => ({ pid, name: e.n, score: Number(e.s) || 0, ts: e.t || 0 }))
      .filter((r) => r.name && r.score > 0)
      .sort((a, b) => b.score - a.score || a.ts - b.ts);
  }

  async function postPayload(payload) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 7000);
    try {
      const res = await fetch(TOPIC, {
        method: 'POST',
        body: JSON.stringify(payload),
        signal: ctrl.signal,
      });
      return !!(res && res.ok);
    } catch (_) {
      return false;
    } finally {
      clearTimeout(timer);
    }
  }

  async function flushQueue() {
    if (!navigator.onLine) return;
    const queue = readJSON(QUEUE_KEY, {});
    const entries = Object.entries(queue);
    if (!entries.length) return;
    const nextQueue = {};
    for (const [gid, payload] of entries) {
      const ok = await postPayload(payload);
      if (!ok) nextQueue[gid] = payload;
    }
    writeJSON(QUEUE_KEY, nextQueue);
  }

  function submitScore(gameId, score, immediate = false) {
    const num = Math.floor(Number(score));
    if (!gameId || !Number.isFinite(num) || num <= 0) return;

    recordLocalRun(gameId, num);
    const payload = {
      v: 1,
      g: String(gameId).slice(0, 48),
      p: getPlayerId(),
      n: getPlayerName(),
      s: num,
      t: Date.now(),
    };
    mergeIntoCache(gameId, payload);

    const doSend = async () => {
      if (!navigator.onLine) {
        const q = readJSON(QUEUE_KEY, {});
        if (!q[gameId] || num > (q[gameId].s || 0)) {
          q[gameId] = payload;
          writeJSON(QUEUE_KEY, q);
        }
        return;
      }
      const ok = await postPayload(payload);
      if (!ok) {
        const q = readJSON(QUEUE_KEY, {});
        if (!q[gameId] || num > (q[gameId].s || 0)) {
          q[gameId] = payload;
          writeJSON(QUEUE_KEY, q);
        }
      }
    };

    if (immediate) {
      clearTimeout(debounceTimers.get(gameId));
      doSend();
      return;
    }
    clearTimeout(debounceTimers.get(gameId));
    debounceTimers.set(gameId, setTimeout(doSend, 1600));
  }

  async function fetchGlobalBoard(gameId) {
    if (navigator.onLine) {
      flushQueue().catch(() => {});
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 7000);
      try {
        const res = await fetch(LIVE_READ, { signal: ctrl.signal });
        if (res && res.ok) {
          const text = await res.text();
          const lines = text.split('\n').filter(Boolean);
          const cache = readJSON(CACHE_KEY, {});
          for (const line of lines) {
            let ev;
            try { ev = JSON.parse(line); } catch (_) { continue; }
            if (!ev || ev.event !== 'message' || !ev.message) continue;
            let msg;
            try { msg = JSON.parse(ev.message); } catch (_) { continue; }
            if (!msg || msg.v !== 1 || !msg.g || !msg.p || typeof msg.s !== 'number') continue;
            const g = String(msg.g).slice(0, 48);
            const name = cleanName(msg.n);
            const sc = Math.floor(msg.s);
            if (!name || !Number.isFinite(sc) || sc <= 0 || sc > 1e12) continue;
            if (!cache[g] || typeof cache[g] !== 'object') cache[g] = {};
            const prev = cache[g][msg.p];
            if (!prev || sc >= prev.s) {
              cache[g][msg.p] = { n: name, s: sc, t: msg.t || (ev.time ? ev.time * 1000 : Date.now()) };
            }
          }
          writeJSON(CACHE_KEY, cache);
        }
      } catch (_) {} finally {
        clearTimeout(timer);
      }
    }
    return getCachedGlobalRows(gameId);
  }

  window.addEventListener('online', () => { flushQueue().catch(() => {}); });

  /* ---------------- Shared Mobile-Friendly Leaderboard Sheet UI ---------------- */

  function ensureStyles() {
    if (styleInjected) return;
    styleInjected = true;
    const st = document.createElement('style');
    st.id = 'llc-lb-styles';
    st.textContent = `
      .llc-lb-bg {
        position: fixed; inset: 0; z-index: 2147482000;
        background: rgba(5, 7, 14, 0.72);
        backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
        display: flex; align-items: flex-end; justify-content: center;
        padding: 12px 10px max(12px, env(safe-area-inset-bottom, 12px));
        font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif;
      }
      @media (min-width: 640px) {
        .llc-lb-bg { align-items: center; }
      }
      .llc-lb-sheet {
        width: min(460px, 100%);
        max-height: min(82dvh, 620px);
        background: #121520;
        color: #f4f3ef;
        border: 1px solid rgba(255,255,255,0.14);
        border-radius: 22px;
        box-shadow: 0 24px 60px rgba(0,0,0,0.55);
        display: flex; flex-direction: column; overflow: hidden;
      }
      .llc-lb-head {
        display: flex; align-items: center; justify-content: space-between; gap: 10px;
        padding: 16px 18px 12px;
        border-bottom: 1px solid rgba(255,255,255,0.09);
      }
      .llc-lb-title {
        margin: 0; font-size: 17px; font-weight: 800; letter-spacing: -0.01em;
        display: flex; align-items: center; gap: 7px;
      }
      .llc-lb-sub {
        margin: 2px 0 0; font-size: 11.5px; color: rgba(244,243,239,0.58);
      }
      .llc-lb-close {
        appearance: none; width: 32px; height: 32px; border-radius: 999px;
        border: 1px solid rgba(255,255,255,0.14); background: rgba(255,255,255,0.08);
        color: #f4f3ef; font-size: 20px; line-height: 1; cursor: pointer;
      }
      .llc-lb-profile {
        display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
        padding: 10px 18px;
        background: rgba(255,255,255,0.04);
        border-bottom: 1px solid rgba(255,255,255,0.08);
      }
      .llc-lb-input {
        flex: 1 1 130px; min-width: 0;
        padding: 8px 11px; border-radius: 10px;
        border: 1px solid rgba(255,255,255,0.16);
        background: rgba(0,0,0,0.34); color: #ffffff;
        font-size: 14px; font-weight: 600; outline: none;
      }
      .llc-lb-input:focus { border-color: #38bdf8; }
      .llc-lb-btn {
        appearance: none; padding: 8px 13px; border-radius: 10px;
        border: 1px solid rgba(56,189,248,0.45);
        background: rgba(56,189,248,0.2); color: #e0f2fe;
        font-size: 12.5px; font-weight: 700; cursor: pointer; white-space: nowrap;
      }
      .llc-lb-btn:active { transform: scale(0.95); }
      .llc-lb-manual {
        display: flex; align-items: center; gap: 8px;
        padding: 8px 18px;
        border-bottom: 1px solid rgba(255,255,255,0.07);
        background: rgba(56,189,248,0.06);
      }
      .llc-lb-tabs {
        display: grid; grid-template-columns: 1fr 1fr; gap: 6px;
        padding: 10px 18px 8px;
      }
      .llc-lb-tab {
        appearance: none; padding: 7px 10px; border-radius: 10px;
        border: 1px solid rgba(255,255,255,0.1);
        background: rgba(255,255,255,0.05); color: rgba(244,243,239,0.68);
        font-size: 12.5px; font-weight: 700; cursor: pointer;
      }
      .llc-lb-tab.is-active {
        background: #f4f3ef; color: #11131a; border-color: #f4f3ef;
      }
      .llc-lb-list {
        flex: 1 1 auto; overflow-y: auto; -webkit-overflow-scrolling: touch;
        padding: 4px 18px 16px; display: flex; flex-direction: column; gap: 6px;
      }
      .llc-lb-row {
        display: flex; align-items: center; gap: 10px;
        padding: 9px 12px; border-radius: 12px;
        background: rgba(255,255,255,0.05);
        border: 1px solid rgba(255,255,255,0.07);
      }
      .llc-lb-row.is-me {
        background: rgba(56,189,248,0.14);
        border-color: rgba(56,189,248,0.42);
      }
      .llc-lb-rank {
        width: 26px; text-align: center; font-weight: 800; font-size: 13px;
        color: rgba(244,243,239,0.6); flex-shrink: 0;
      }
      .llc-lb-row:nth-child(1) .llc-lb-rank { color: #facc15; font-size: 15px; }
      .llc-lb-row:nth-child(2) .llc-lb-rank { color: #e2e8f0; font-size: 14.5px; }
      .llc-lb-row:nth-child(3) .llc-lb-rank { color: #fb923c; font-size: 14px; }
      .llc-lb-name {
        flex: 1 1 auto; min-width: 0; font-size: 14px; font-weight: 600;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      .llc-lb-score {
        font-size: 14.5px; font-weight: 800; font-variant-numeric: tabular-nums;
        color: #fde047; flex-shrink: 0;
      }
      .llc-lb-empty {
        text-align: center; padding: 26px 12px;
        font-size: 13px; color: rgba(244,243,239,0.58);
      }
    `;
    document.head.appendChild(st);
  }

  function openModal(gameId, gameTitle, currentBest = 0, opts = {}) {
    ensureStyles();
    const existing = document.getElementById('llc-lb-modal');
    if (existing) existing.remove();

    const pid = getPlayerId();
    const allowManual = !!opts.allowManual;
    let tab = 'global';
    let globalRows = getCachedGlobalRows(gameId);
    let loading = navigator.onLine;

    const bg = document.createElement('div');
    bg.id = 'llc-lb-modal';
    bg.className = 'llc-lb-bg';
    bg.setAttribute('role', 'dialog');
    bg.setAttribute('aria-modal', 'true');
    bg.innerHTML = `
      <div class="llc-lb-sheet">
        <div class="llc-lb-head">
          <div>
            <h2 class="llc-lb-title">🏆 <span id="llc-lb-gname"></span></h2>
            <p class="llc-lb-sub" id="llc-lb-sub"></p>
          </div>
          <button type="button" class="llc-lb-close" id="llc-lb-close" aria-label="Close">&times;</button>
        </div>
        <div class="llc-lb-profile">
          <input type="text" class="llc-lb-input" id="llc-lb-name" maxlength="16" placeholder="Your player tag" aria-label="Player name" />
          <button type="button" class="llc-lb-btn" id="llc-lb-save-name">Save Tag</button>
        </div>
        ${
          allowManual
            ? `<div class="llc-lb-manual">
                 <input type="number" class="llc-lb-input" id="llc-lb-manual-score" min="1" inputmode="numeric" placeholder="Post your score…" aria-label="Post score" />
                 <button type="button" class="llc-lb-btn" id="llc-lb-post-score">Post Score</button>
               </div>`
            : ''
        }
        <div class="llc-lb-tabs">
          <button type="button" class="llc-lb-tab is-active" data-lb-tab="global">Global Top</button>
          <button type="button" class="llc-lb-tab" data-lb-tab="local">My Runs</button>
        </div>
        <div class="llc-lb-list" id="llc-lb-list"></div>
      </div>
    `;

    bg.querySelector('#llc-lb-gname').textContent = gameTitle || gameId;
    const subEl = bg.querySelector('#llc-lb-sub');
    const nameInput = bg.querySelector('#llc-lb-name');
    const listEl = bg.querySelector('#llc-lb-list');
    nameInput.value = getPlayerName();

    function syncSub() {
      const bestTxt = currentBest > 0 ? `Your Best: ${formatScore(currentBest)} · ` : '';
      subEl.textContent = bestTxt + (navigator.onLine ? (loading ? 'Syncing live board…' : 'Live Global Board') : 'Offline Mode (auto-syncs online)');
    }

    function renderRows() {
      syncSub();
      listEl.innerHTML = '';
      if (tab === 'global') {
        const rows = globalRows.slice(0, 20);
        if (!rows.length) {
          listEl.innerHTML = `<div class="llc-lb-empty">${loading ? 'Loading live scores…' : 'No scores posted yet — be #1 on the board!'}</div>`;
          return;
        }
        rows.forEach((r, idx) => {
          const isMe = r.pid === pid;
          const row = document.createElement('div');
          row.className = 'llc-lb-row' + (isMe ? ' is-me' : '');
          const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
          row.innerHTML = `
            <span class="llc-lb-rank">${medal}</span>
            <span class="llc-lb-name"></span>
            <span class="llc-lb-score">${formatScore(r.score)}</span>
          `;
          row.querySelector('.llc-lb-name').textContent = r.name + (isMe ? ' (You)' : '');
          listEl.appendChild(row);
        });
      } else {
        const runs = getLocalRuns(gameId);
        if (!runs.length) {
          listEl.innerHTML = `<div class="llc-lb-empty">Play a round to record your personal bests on this device.</div>`;
          return;
        }
        runs.forEach((r, idx) => {
          const row = document.createElement('div');
          row.className = 'llc-lb-row' + (idx === 0 ? ' is-me' : '');
          const d = r.ts ? new Date(r.ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '';
          row.innerHTML = `
            <span class="llc-lb-rank">#${idx + 1}</span>
            <span class="llc-lb-name"></span>
            <span class="llc-lb-score">${formatScore(r.score)}</span>
          `;
          row.querySelector('.llc-lb-name').textContent = `${r.name || getPlayerName()}${d ? ' · ' + d : ''}`;
          listEl.appendChild(row);
        });
      }
    }

    bg.querySelector('#llc-lb-close').addEventListener('click', () => bg.remove());
    bg.addEventListener('click', (e) => { if (e.target === bg) bg.remove(); });

    bg.querySelector('#llc-lb-save-name').addEventListener('click', () => {
      const nextName = setPlayerName(nameInput.value);
      nameInput.value = nextName;
      if (currentBest > 0) {
        submitScore(gameId, currentBest, true);
        globalRows = getCachedGlobalRows(gameId);
      }
      renderRows();
    });

    if (allowManual) {
      const mInput = bg.querySelector('#llc-lb-manual-score');
      const mBtn = bg.querySelector('#llc-lb-post-score');
      if (currentBest > 0) mInput.value = String(Math.floor(currentBest));
      mBtn.addEventListener('click', () => {
        const val = Math.floor(Number(mInput.value));
        if (!Number.isFinite(val) || val <= 0) return;
        setPlayerName(nameInput.value);
        currentBest = Math.max(currentBest, val);
        submitScore(gameId, val, true);
        globalRows = getCachedGlobalRows(gameId);
        mInput.value = '';
        renderRows();
      });
    }

    bg.querySelectorAll('[data-lb-tab]').forEach((b) => {
      b.addEventListener('click', () => {
        tab = b.dataset.lbTab;
        bg.querySelectorAll('[data-lb-tab]').forEach((x) => x.classList.toggle('is-active', x === b));
        renderRows();
      });
    });

    document.body.appendChild(bg);
    renderRows();

    // Auto-submit currentBest if higher than what's cached for this player
    if (currentBest > 0) {
      const me = globalRows.find((r) => r.pid === pid);
      if (!me || currentBest > me.score) submitScore(gameId, currentBest, true);
    }

    fetchGlobalBoard(gameId).then((rows) => {
      loading = false;
      globalRows = rows;
      if (document.body.contains(bg)) renderRows();
    });
  }

  window.LLCLeaderboard = {
    getPlayerId,
    getPlayerName,
    setPlayerName,
    submitScore,
    fetchGlobalBoard,
    getCachedGlobalRows,
    getLocalRuns,
    openModal,
    flushQueue,
  };
})();
