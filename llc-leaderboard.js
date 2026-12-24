/* ==========================================================================
   llc-leaderboard.js — Unified Live + Permanent Global Leaderboard Engine
   Works across all 20 Offline Arcade games AND every game opened inside LLC.
   - Instant optimistic local display + personal run history in localStorage
   - Live Global Sync via ntfy.sh (instant <1s) + permanent GitHub archive
     (llc-board.json on rng-board branch) so high scores never expire
   - Offline queue: queues scores with no Wi-Fi & flushes automatically online
   ========================================================================== */

(() => {
  if (window.LLCLeaderboard) return;

  const TOPIC = 'https://ntfy.sh/llc-global-leaderboard-v1-landry';
  const ARCHIVE_READ = 'https://raw.githubusercontent.com/landrcy/landrcy.github.io/rng-board/llc-board.json';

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
    return 'Player ' + getPlayerId().slice(-4).toUpperCase();
  }

  function setPlayerName(raw) {
    const cleaned = cleanName(raw);
    if (!cleaned) return getPlayerName();
    try { localStorage.setItem(NAME_KEY, cleaned); } catch (_) {}
    // Also update cached player name across all games for this player immediately
    const pid = getPlayerId();
    const cache = readJSON(CACHE_KEY, {});
    let touched = false;
    for (const gid of Object.keys(cache)) {
      if (cache[gid] && cache[gid][pid]) {
        cache[gid][pid].n = cleaned;
        touched = true;
      }
    }
    if (touched) writeJSON(CACHE_KEY, cache);
    return cleaned;
  }

  function formatScore(val) {
    const n = Number(val);
    if (!Number.isFinite(n)) return '0';
    return Math.round(n).toLocaleString('en-US');
  }

  function recordLocalRun(gameId, score, force = false) {
    const num = Math.floor(Number(score));
    if (!gameId || !Number.isFinite(num) || num <= 0) return;
    const all = readJSON(LOCAL_RUNS_KEY, {});
    const list = Array.isArray(all[gameId]) ? all[gameId] : [];
    const name = getPlayerName();
    const top = list[0] ? Number(list[0].score) : 0;
    const recentDup = list.some((r) => r.score === num && Date.now() - (r.ts || 0) < 12000);
    if (force ? !recentDup : (list.length === 0 || num > top || Date.now() - (list[0].ts || 0) > 45000)) {
      list.push({ score: num, name, ts: Date.now() });
      list.sort((a, b) => b.score - a.score || b.ts - a.ts);
      all[gameId] = list.slice(0, 15);
      writeJSON(LOCAL_RUNS_KEY, all);
    }
  }

  function getLocalRuns(gameId) {
    const all = readJSON(LOCAL_RUNS_KEY, {});
    return Array.isArray(all[gameId]) ? all[gameId] : [];
  }

  function mergeIntoCache(gameId, entry) {
    if (!gameId || !entry || !entry.p) return;
    const cache = readJSON(CACHE_KEY, {});
    const map = (cache[gameId] && typeof cache[gameId] === 'object') ? cache[gameId] : {};
    const prev = map[entry.p];
    const nextScore = Math.floor(Number(entry.s) || 0);
    if (nextScore <= 0) return;
    if (!prev || nextScore > prev.s || (nextScore === prev.s && entry.n && entry.n !== prev.n)) {
      map[entry.p] = { n: entry.n, s: nextScore, t: entry.t || Date.now() };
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

  async function fetchWithTimeout(url, options, ms = 8000) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), ms);
    try {
      return await fetch(url, { ...(options || {}), signal: ctrl.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  async function postPayload(payload) {
    try {
      const res = await fetchWithTimeout(TOPIC, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        body: JSON.stringify(payload),
      }, 8000);
      return !!(res && res.ok);
    } catch (_) {
      return false;
    }
  }

  function queuePayload(gameId, payload) {
    const q = readJSON(QUEUE_KEY, {});
    if (!q[gameId] || payload.s >= (q[gameId].s || 0)) {
      q[gameId] = payload;
      writeJSON(QUEUE_KEY, q);
    }
  }

  async function flushQueue() {
    if (!navigator.onLine) return false;
    const queue = readJSON(QUEUE_KEY, {});
    const entries = Object.entries(queue);
    if (!entries.length) return true;
    const nextQueue = {};
    let allOk = true;
    for (const [gid, payload] of entries) {
      const ok = await postPayload(payload);
      if (!ok) {
        nextQueue[gid] = payload;
        allOk = false;
      }
    }
    writeJSON(QUEUE_KEY, nextQueue);
    return allOk;
  }

  function submitScore(gameId, score, immediate = false) {
    const num = Math.floor(Number(score));
    if (!gameId || !Number.isFinite(num) || num <= 0) return Promise.resolve(false);

    recordLocalRun(gameId, num, immediate);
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
        queuePayload(gameId, payload);
        return false;
      }
      const ok = await postPayload(payload);
      if (!ok) queuePayload(gameId, payload);
      return ok;
    };

    if (immediate) {
      clearTimeout(debounceTimers.get(gameId));
      debounceTimers.delete(gameId);
      return doSend();
    }
    clearTimeout(debounceTimers.get(gameId));
    return new Promise((resolve) => {
      debounceTimers.set(
        gameId,
        setTimeout(() => {
          debounceTimers.delete(gameId);
          doSend().then(resolve);
        }, 900)
      );
    });
  }

  async function fetchGlobalBoard(gameId) {
    let liveOk = false;
    if (navigator.onLine) {
      await flushQueue().catch(() => {});
      const bust = Math.floor(Date.now() / 5000);
      const liveUrl = `${TOPIC}/json?poll=1&since=all&_t=${Date.now()}`;
      const archUrl = `${ARCHIVE_READ}?t=${bust}`;

      const [archRes, liveRes] = await Promise.allSettled([
        fetchWithTimeout(archUrl, { cache: 'no-store' }, 7000).then((r) => (r.ok ? r.json() : null)),
        fetchWithTimeout(liveUrl, { cache: 'no-store' }, 7000).then((r) => (r.ok ? r.text() : null)),
      ]);

      const cache = readJSON(CACHE_KEY, {});
      let changed = false;

      // 1. Merge permanent archived board.json first
      const arch = archRes.status === 'fulfilled' ? archRes.value : null;
      if (arch && arch.games && typeof arch.games === 'object') {
        liveOk = true;
        for (const [g, players] of Object.entries(arch.games)) {
          if (!players || typeof players !== 'object') continue;
          if (!cache[g] || typeof cache[g] !== 'object') cache[g] = {};
          for (const [p, entry] of Object.entries(players)) {
            if (!entry) continue;
            const name = cleanName(entry.n);
            const sc = Math.floor(Number(entry.s) || 0);
            if (!name || sc <= 0 || sc > 1e12) continue;
            const prev = cache[g][p];
            if (!prev || sc > prev.s || (sc === prev.s && (entry.t || 0) >= (prev.t || 0))) {
              cache[g][p] = { n: name, s: sc, t: entry.t || Date.now() };
              changed = true;
            }
          }
        }
      }

      // 2. Merge live ntfy.sh events on top
      const text = liveRes.status === 'fulfilled' ? liveRes.value : null;
      if (typeof text === 'string') {
        liveOk = true;
        const lines = text.split('\n').filter(Boolean);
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
          const ts = msg.t || (ev.time ? ev.time * 1000 : Date.now());
          if (!prev || sc > prev.s || (sc === prev.s && ts >= (prev.t || 0))) {
            cache[g][msg.p] = { n: name, s: sc, t: ts };
            changed = true;
          }
        }
      }

      if (changed) writeJSON(CACHE_KEY, cache);
    }
    return { rows: getCachedGlobalRows(gameId), liveOk };
  }

  window.addEventListener('online', () => { flushQueue().catch(() => {}); });

  // Allow embedded same-origin/external games to post scores to parent viewer cleanly
  window.addEventListener('message', (ev) => {
    const d = ev && ev.data;
    if (!d || d.type !== 'LLC_SCORE' || !d.gameId) return;
    const sc = Math.floor(Number(d.score));
    if (Number.isFinite(sc) && sc > 0) submitScore(d.gameId, sc, false);
  });

  /* ---------------- Shared Mobile-Friendly Leaderboard Sheet UI ---------------- */

  function ensureStyles() {
    if (styleInjected) return;
    styleInjected = true;
    const st = document.createElement('style');
    st.id = 'llc-lb-styles';
    st.textContent = `
      .llc-lb-bg {
        position: fixed; inset: 0; z-index: 2147482000;
        background: rgba(5, 7, 14, 0.74);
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
        max-height: min(84dvh, 640px);
        background: #121520;
        color: #f4f3ef;
        border: 1px solid rgba(255,255,255,0.14);
        border-radius: 22px;
        box-shadow: 0 24px 60px rgba(0,0,0,0.58);
        display: flex; flex-direction: column; overflow: hidden;
      }
      .llc-lb-head {
        display: flex; align-items: center; justify-content: space-between; gap: 10px;
        padding: 15px 16px 12px;
        border-bottom: 1px solid rgba(255,255,255,0.09);
      }
      .llc-lb-head-actions {
        display: flex; align-items: center; gap: 6px; flex-shrink: 0;
      }
      .llc-lb-title {
        margin: 0; font-size: 16.5px; font-weight: 800; letter-spacing: -0.01em;
        display: flex; align-items: center; gap: 7px;
      }
      .llc-lb-sub {
        margin: 2px 0 0; font-size: 11.5px; color: rgba(244,243,239,0.62);
      }
      .llc-lb-sub.is-ok { color: #86efac; }
      .llc-lb-sub.is-warn { color: #fde047; }
      .llc-lb-close, .llc-lb-refresh {
        appearance: none; width: 32px; height: 32px; border-radius: 999px;
        border: 1px solid rgba(255,255,255,0.14); background: rgba(255,255,255,0.08);
        color: #f4f3ef; font-size: 17px; line-height: 1; cursor: pointer;
        display: inline-flex; align-items: center; justify-content: center;
      }
      .llc-lb-close { font-size: 20px; }
      .llc-lb-profile {
        display: flex; align-items: center; gap: 8px; flex-wrap: nowrap;
        padding: 10px 16px;
        background: rgba(255,255,255,0.04);
        border-bottom: 1px solid rgba(255,255,255,0.08);
      }
      .llc-lb-input {
        flex: 1 1 120px; min-width: 0;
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
        transition: background 0.14s ease, transform 0.1s ease;
      }
      .llc-lb-btn.is-ok {
        border-color: rgba(74,222,128,0.55);
        background: rgba(34,197,94,0.24);
        color: #dcfce7;
      }
      .llc-lb-btn:active { transform: scale(0.95); }
      .llc-lb-manual {
        display: flex; align-items: center; gap: 8px;
        padding: 8px 16px;
        border-bottom: 1px solid rgba(255,255,255,0.07);
        background: rgba(56,189,248,0.06);
      }
      .llc-lb-tabs {
        display: grid; grid-template-columns: 1fr 1fr; gap: 6px;
        padding: 10px 16px 8px;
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
        padding: 4px 16px 16px; display: flex; flex-direction: column; gap: 6px;
      }
      .llc-lb-row {
        display: flex; align-items: center; gap: 10px;
        padding: 9px 12px; border-radius: 12px;
        background: rgba(255,255,255,0.05);
        border: 1px solid rgba(255,255,255,0.07);
      }
      .llc-lb-row.is-me {
        background: rgba(56,189,248,0.15);
        border-color: rgba(56,189,248,0.45);
      }
      .llc-lb-rank {
        width: 28px; text-align: center; font-weight: 800; font-size: 13px;
        color: rgba(244,243,239,0.62); flex-shrink: 0;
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
        text-align: center; padding: 24px 12px;
        font-size: 13px; color: rgba(244,243,239,0.62); line-height: 1.5;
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
    let bestNum = Math.floor(Number(currentBest) || 0);
    let loading = navigator.onLine;
    let statusMsg = '';
    let statusKind = '';

    // Optimistically ensure the player's existing best is immediately visible in cache BEFORE rendering!
    let needsSubmit = false;
    if (bestNum > 0) {
      recordLocalRun(gameId, bestNum, false);
      const cachedBefore = getCachedGlobalRows(gameId);
      const meBefore = cachedBefore.find((r) => r.pid === pid);
      if (!meBefore || bestNum > meBefore.score || meBefore.name !== getPlayerName()) {
        mergeIntoCache(gameId, { p: pid, n: getPlayerName(), s: bestNum, t: Date.now() });
        needsSubmit = true;
      }
    }

    let globalRows = getCachedGlobalRows(gameId);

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
          <div class="llc-lb-head-actions">
            <button type="button" class="llc-lb-refresh" id="llc-lb-refresh" aria-label="Refresh leaderboard" title="Refresh">↻</button>
            <button type="button" class="llc-lb-close" id="llc-lb-close" aria-label="Close">&times;</button>
          </div>
        </div>
        <div class="llc-lb-profile">
          <input type="text" class="llc-lb-input" id="llc-lb-name" maxlength="16" placeholder="Your player tag" aria-label="Player name" />
          <button type="button" class="llc-lb-btn" id="llc-lb-save-name">Save Tag</button>
        </div>
        ${
          allowManual
            ? `<div class="llc-lb-manual">
                 <input type="number" class="llc-lb-input" id="llc-lb-manual-score" min="1" inputmode="numeric" placeholder="Enter your score…" aria-label="Post score" />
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
    const saveNameBtn = bg.querySelector('#llc-lb-save-name');
    const refreshBtn = bg.querySelector('#llc-lb-refresh');
    const listEl = bg.querySelector('#llc-lb-list');
    nameInput.value = getPlayerName();

    function flashBtn(btn, okText, origText) {
      btn.textContent = okText;
      btn.classList.add('is-ok');
      setTimeout(() => {
        if (document.body.contains(btn)) {
          btn.textContent = origText;
          btn.classList.remove('is-ok');
        }
      }, 1500);
    }

    function syncSub() {
      const bestTxt = bestNum > 0 ? `Your Best: ${formatScore(bestNum)} · ` : '';
      subEl.className = 'llc-lb-sub' + (statusKind ? ` is-${statusKind}` : '');
      if (statusMsg) {
        subEl.textContent = bestTxt + statusMsg;
      } else {
        subEl.textContent =
          bestTxt +
          (navigator.onLine
            ? loading
              ? 'Syncing live board…'
              : 'Live Global Board'
            : 'Offline Mode (auto-syncs online)');
      }
    }

    function renderRows() {
      syncSub();
      listEl.innerHTML = '';
      if (tab === 'global') {
        const rows = globalRows.slice(0, 25);
        if (!rows.length) {
          listEl.innerHTML = `<div class="llc-lb-empty">${
            loading
              ? 'Syncing live scores…'
              : allowManual
                ? 'No scores posted yet — enter your score above to claim #1!'
                : 'No scores posted yet — play a round to claim #1 on the board!'
          }</div>`;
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
          listEl.innerHTML = `<div class="llc-lb-empty">${
            allowManual
              ? 'Post a score above to save your run history on this device.'
              : 'Play a round to record your personal runs on this device.'
          }</div>`;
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

    async function syncLive(pushBestFirst = false) {
      loading = navigator.onLine;
      statusMsg = '';
      statusKind = '';
      renderRows();

      if (pushBestFirst && bestNum > 0) {
        const posted = await submitScore(gameId, bestNum, true);
        if (posted) {
          await new Promise((r) => setTimeout(r, 350));
        }
      }

      const res = await fetchGlobalBoard(gameId);
      loading = false;
      globalRows = res.rows;
      if (navigator.onLine) {
        statusMsg = res.liveOk ? 'Live Global Board · Synced' : 'Showing saved board (retrying online)';
        statusKind = res.liveOk ? 'ok' : 'warn';
      }
      if (document.body.contains(bg)) renderRows();
    }

    bg.querySelector('#llc-lb-close').addEventListener('click', () => bg.remove());
    bg.addEventListener('click', (e) => { if (e.target === bg) bg.remove(); });
    refreshBtn.addEventListener('click', () => syncLive(bestNum > 0));

    const doSaveName = async () => {
      const nextName = setPlayerName(nameInput.value);
      nameInput.value = nextName;
      globalRows = getCachedGlobalRows(gameId);
      flashBtn(saveNameBtn, 'Saved ✓', 'Save Tag');
      renderRows();
      if (bestNum > 0) {
        const ok = await submitScore(gameId, bestNum, true);
        if (document.body.contains(bg)) {
          statusMsg = ok ? 'Tag synced live ✓' : 'Tag saved locally (will sync online)';
          statusKind = ok ? 'ok' : 'warn';
          globalRows = getCachedGlobalRows(gameId);
          renderRows();
        }
      }
    };
    saveNameBtn.addEventListener('click', doSaveName);
    nameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); doSaveName(); }
    });

    if (allowManual) {
      const mInput = bg.querySelector('#llc-lb-manual-score');
      const mBtn = bg.querySelector('#llc-lb-post-score');
      if (bestNum > 0) mInput.value = String(bestNum);
      const doPostManual = async () => {
        const val = Math.floor(Number(mInput.value));
        if (!Number.isFinite(val) || val <= 0) return;
        setPlayerName(nameInput.value);
        bestNum = Math.max(bestNum, val);
        const postPromise = submitScore(gameId, val, true);
        globalRows = getCachedGlobalRows(gameId);
        mInput.value = '';
        flashBtn(mBtn, 'Posted ✓', 'Post Score');
        statusMsg = navigator.onLine ? 'Posting live…' : 'Saved offline (auto-syncs online)';
        statusKind = navigator.onLine ? '' : 'warn';
        renderRows();
        const ok = await postPromise;
        if (document.body.contains(bg)) {
          statusMsg = ok ? 'Score posted live ✓' : 'Saved locally (auto-syncs online)';
          statusKind = ok ? 'ok' : 'warn';
          globalRows = getCachedGlobalRows(gameId);
          renderRows();
        }
      };
      mBtn.addEventListener('click', doPostManual);
      mInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); doPostManual(); }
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
    syncLive(needsSubmit);
  }

  window.LLCLeaderboard = {
    getPlayerId,
    getPlayerName,
    setPlayerName,
    recordLocalRun,
    submitScore,
    fetchGlobalBoard,
    getCachedGlobalRows,
    getLocalRuns,
    openModal,
    flushQueue,
  };
})();
