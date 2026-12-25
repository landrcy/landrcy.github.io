/* ==========================================================================
   offline/pack-arcade.js — 5 Deep Indie-Craft Arcade & LLC Original Games
   11. RNG Vault        12. TypeFall Strike    13. Viper Arena
   14. Prism Breaker    15. Rift Glider
   ========================================================================== */

(() => {
  const REG = (id, meta) => window.ArcEngine.register(id, meta);

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function hexToRgb(hex) {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function lerpHex(c1, c2, t) {
    const a = hexToRgb(c1);
    const b = hexToRgb(c2);
    const r = Math.round(lerp(a[0], b[0], t));
    const g = Math.round(lerp(a[1], b[1], t));
    const bl = Math.round(lerp(a[2], b[2], t));
    return `rgb(${r},${g},${bl})`;
  }

  function rgba(hex, a) {
    const [r, g, b] = hexToRgb(hex);
    return `rgba(${r},${g},${b},${a})`;
  }

  /* ========================================================================
     11. RNG VAULT — Live Animated Aura Showcase, 24 Auras, Mutations & Forge
     ======================================================================== */
  REG('offline-rng', {
    title: 'RNG Vault',
    sub: '56 auras up to 1/100M · Multi-Roll & Forge',
    group: 'arcade',
    accent: '#facc15',
    surface: 'dark',
    mount(api) {
      const AURAS = [
        { id: 'ember', name: 'Ember', odds: 2, col: '#f97316', col2: '#fde047', style: 'ember', tier: 'Common' },
        { id: 'dewdrop', name: 'Dewdrop', odds: 4, col: '#7dd3fc', col2: '#e0f2fe', style: 'tide', tier: 'Common' },
        { id: 'breeze', name: 'Breeze', odds: 6, col: '#6ee7b7', col2: '#a7f3d0', style: 'wind', tier: 'Common' },
        { id: 'pebble', name: 'Quartz Dust', odds: 8, col: '#cbd5e1', col2: '#f8fafc', style: 'amber', tier: 'Common' },
        { id: 'moss', name: 'Mosslight', odds: 12, col: '#4ade80', col2: '#bbf7d0', style: 'moss', tier: 'Uncommon' },
        { id: 'frost', name: 'Frostbite', odds: 18, col: '#38bdf8', col2: '#bae6fd', style: 'frost', tier: 'Uncommon' },
        { id: 'amber', name: 'Ambergris', odds: 26, col: '#fbbf24', col2: '#fef08a', style: 'amber', tier: 'Uncommon' },
        { id: 'petal', name: 'Lilac Mist', odds: 34, col: '#d8b4fe', col2: '#f3e8ff', style: 'sakura', tier: 'Uncommon' },
        { id: 'volt', name: 'Volt Spark', odds: 45, col: '#facc15', col2: '#38bdf8', style: 'volt', tier: 'Rare' },
        { id: 'sakura', name: 'Sakura Drift', odds: 62, col: '#f9a8d4', col2: '#fce7f3', style: 'sakura', tier: 'Rare' },
        { id: 'crimson', name: 'Crimson Shard', odds: 85, col: '#fb7185', col2: '#fecdd3', style: 'crimson', tier: 'Rare' },
        { id: 'cobalt', name: 'Cobalt Pulse', odds: 120, col: '#60a5fa', col2: '#93c5fd', style: 'cobalt', tier: 'Rare' },
        { id: 'jade', name: 'Jade Tempest', odds: 165, col: '#10b981', col2: '#6ee7b7', style: 'wind', tier: 'Epic' },
        { id: 'rune', name: 'Runestone', odds: 220, col: '#c084fc', col2: '#f3e8ff', style: 'rune', tier: 'Epic' },
        { id: 'tide', name: 'Tidebreaker', odds: 300, col: '#2dd4bf', col2: '#ccfbf1', style: 'tide', tier: 'Epic' },
        { id: 'plasma', name: 'Plasma Arc', odds: 420, col: '#22d3ee', col2: '#818cf8', style: 'volt', tier: 'Epic' },
        { id: 'solar', name: 'Solar Flare', odds: 600, col: '#fb923c', col2: '#fef08a', style: 'solar', tier: 'Mythic' },
        { id: 'eclipse', name: 'Lunar Eclipse', odds: 900, col: '#818cf8', col2: '#e0e7ff', style: 'eclipse', tier: 'Mythic' },
        { id: 'loom', name: 'Starlight Loom', odds: 1400, col: '#e879f9', col2: '#fae8ff', style: 'nebula', tier: 'Mythic' },
        { id: 'magma', name: 'Core Magma', odds: 2000, col: '#ea580c', col2: '#fde047', style: 'ember', tier: 'Mythic' },
        { id: 'phantom', name: 'Phantom Veil', odds: 2800, col: '#14b8a6', col2: '#99f6e4', style: 'phantom', tier: 'Legendary' },
        { id: 'aether', name: 'Aether Crown', odds: 4200, col: '#38bdf8', col2: '#fde047', style: 'rune', tier: 'Legendary' },
        { id: 'supernova', name: 'Supernova', odds: 6500, col: '#f43f5e', col2: '#fbbf24', style: 'supernova', tier: 'Legendary' },
        { id: 'valkyrie', name: 'Valkyrie Wing', odds: 9500, col: '#fde047', col2: '#f9a8d4', style: 'celestial', tier: 'Legendary' },
        { id: 'horizon', name: 'Event Horizon', odds: 14000, col: '#a855f7', col2: '#38bdf8', style: 'void', tier: 'Exotic' },
        { id: 'prism', name: 'Prismatic Godray', odds: 22000, col: '#f472b6', col2: '#22d3ee', style: 'prism', tier: 'Exotic' },
        { id: 'glacier', name: 'Absolute Zero', odds: 32000, col: '#67e8f9', col2: '#ffffff', style: 'frost', tier: 'Exotic' },
        { id: 'chronos', name: 'Chronos Weaver', odds: 48000, col: '#fbbf24', col2: '#60a5fa', style: 'celestial', tier: 'Divine' },
        { id: 'seraph', name: 'Astral Seraph', odds: 72000, col: '#fef08a', col2: '#ffffff', style: 'celestial', tier: 'Divine' },
        { id: 'singularity', name: 'LLC SINGULARITY', odds: 100000, col: '#ffffff', col2: '#38bdf8', style: 'singularity', tier: 'Transcendent' },
        { id: 'quasar', name: 'Quasar Crown', odds: 160000, col: '#38bdf8', col2: '#f472b6', style: 'supernova', tier: 'Transcendent' },
        { id: 'astral-void', name: 'Astral Void', odds: 250000, col: '#a855f7', col2: '#0f172a', style: 'void', tier: 'Transcendent' },
        { id: 'ethereal-sun', name: 'Ethereal Sun', odds: 400000, col: '#fde047', col2: '#fb7185', style: 'solar', tier: 'Cosmic' },
        { id: 'hypernova', name: 'Hypernova', odds: 650000, col: '#f43f5e', col2: '#38bdf8', style: 'prism', tier: 'Cosmic' },
        { id: 'omniverse', name: 'OMNIVERSE', odds: 1000000, col: '#ffffff', col2: '#fde047', style: 'singularity', tier: 'Absolute' },
        { id: 'leviathan', name: 'Void Leviathan', odds: 1600000, col: '#6366f1', col2: '#22d3ee', style: 'void', tier: 'Absolute' },
        { id: 'genesis', name: 'Genesis Core', odds: 2500000, col: '#34d399', col2: '#fef08a', style: 'supernova', tier: 'Absolute' },
        { id: 'oblivion', name: 'OBLIVION', odds: 4000000, col: '#c084fc', col2: '#f43f5e', style: 'void', tier: 'Primordial' },
        { id: 'hyperion', name: 'HYPERION', odds: 6500000, col: '#fb923c', col2: '#ffffff', style: 'solar', tier: 'Primordial' },
        { id: 'paradox', name: 'PARADOX', odds: 10000000, col: '#22d3ee', col2: '#f472b6', style: 'prism', tier: 'Primordial' },
        { id: 'architect', name: 'THE ARCHITECT', odds: 18000000, col: '#fde047', col2: '#38bdf8', style: 'rune', tier: 'Eternal' },
        { id: 'eternity', name: 'ETERNITY', odds: 30000000, col: '#f9a8d4', col2: '#ffffff', style: 'celestial', tier: 'Eternal' },
        { id: 'origin', name: 'ORIGIN POINT', odds: 55000000, col: '#a5f3fc', col2: '#fde047', style: 'singularity', tier: 'Infinite' },
        { id: 'zero-point', name: 'ZERO POINT', odds: 100000000, col: '#ffffff', col2: '#f472b6', style: 'singularity', tier: 'Infinite' },
      ];

      const MULTI_TIERS = [1, 2, 3, 5, 8, 10, 15, 20, 30, 50];

      const MUTATIONS = [
        { id: 'OMEGA', label: 'OMEGA', mult: 250, chance: 1 / 1200, col: '#ffffff' },
        { id: 'ETERNAL', label: 'ETERNAL', mult: 120, chance: 1 / 650, col: '#38bdf8' },
        { id: 'PRISMATIC', label: 'PRISMATIC', mult: 50, chance: 1 / 300, col: '#f472b6' },
        { id: 'CELESTIAL', label: 'CELESTIAL', mult: 25, chance: 1 / 135, col: '#fef08a' },
        { id: 'GLITCHED', label: 'GLITCHED', mult: 12, chance: 1 / 52, col: '#22d3ee' },
        { id: 'SHINY', label: 'SHINY', mult: 5, chance: 1 / 18, col: '#facc15' },
      ];

      const WEATHERS = [
        { id: 'clear', label: 'Clear Sky', mult: 1, mutMult: 1, col: '#94a3b8' },
        { id: 'starfall', label: '✦ Starfall 2x', mult: 2, mutMult: 1.25, col: '#7dd3fc' },
        { id: 'eclipse', label: '◐ Eclipse 3.5x', mult: 3.5, mutMult: 1.6, col: '#c084fc' },
        { id: 'void', label: '❖ Void Storm 5x', mult: 5, mutMult: 2.2, col: '#f472b6' },
        { id: 'singularity', label: '☀ Supernova Sky 9x', mult: 9, mutMult: 3.0, col: '#fde047' },
      ];

      const DEFAULT_SAVE = () => ({
        rolls: 0,
        stardust: 0,
        gauntletLv: 1,
        multiLv: 1,
        turboLv: 1,
        magnetLv: 1,
        mutLv: 1,
        pityLv: 1,
        alchLv: 1,
        ascensions: 0,
        potionCharges: 0,
        superCharges: 0,
        omegaCharges: 0,
        bestOdds: 0,
        equippedId: 'ember',
        equippedMut: null,
        found: {}, // id -> { count, bestMut }
      });

      let save = api.loadSave(DEFAULT_SAVE);
      if (!save.found || typeof save.found !== 'object') save.found = {};
      if (!save.multiLv) save.multiLv = 1;
      if (!save.magnetLv) save.magnetLv = 1;
      if (!save.mutLv) save.mutLv = 1;
      if (!save.pityLv) save.pityLv = 1;
      if (!save.alchLv) save.alchLv = 1;
      if (!save.ascensions) save.ascensions = 0;
      if (!save.superCharges) save.superCharges = 0;
      if (!save.omegaCharges) save.omegaCharges = 0;
      if (!AURAS.some((a) => a.id === save.equippedId)) save.equippedId = 'ember';

      let potionBulk = 1; // 1 | 5 | 10 | 'max'

      let cfg = api.setSettings([
        {
          key: 'cutsceneMinOdds',
          label: 'Cutscene Min Rarity',
          sub: 'Only play cutscenes for rolls at least 1 in X (Off disables all)',
          type: 'select',
          default: 500,
          options: [
            { value: 1, label: 'All' },
            { value: 50, label: '50+' },
            { value: 500, label: '500+' },
            { value: 5000, label: '5K+' },
            { value: 50000, label: '50K+' },
            { value: 500000, label: '500K+' },
            { value: 999999999, label: 'Off' },
          ],
        },
        {
          key: 'autoEquip',
          label: 'Auto-Equip Rolls',
          sub: 'Control when new rolls replace your displayed aura',
          type: 'select',
          default: 'rarer',
          options: [
            { value: 'always', label: 'Always' },
            { value: 'rarer', label: 'Only Rarer' },
            { value: 'off', label: 'Manual' },
          ],
        },
        {
          key: 'fastCutscene',
          label: 'Fast Cutscenes',
          sub: 'Snappier 0.65s reveal animations',
          type: 'toggle',
          default: false,
        },
        {
          key: 'showPopups',
          label: 'Floating Popups',
          sub: 'Show stardust & discovery popups on canvas',
          type: 'toggle',
          default: true,
        },
      ], (nextCfg) => {
        cfg = nextCfg;
        updateHUD();
      });

      function persist() {
        api.writeSave(save);
      }

      const cv = api.createCanvas();
      const { ctx } = cv;
      const juice = api.juice;

      // Ambient floating motes for live pedestal
      const motes = [];
      for (let i = 0; i < 64; i++) {
        motes.push({
          angle: Math.random() * Math.PI * 2,
          dist: 35 + Math.random() * 145,
          speed: (Math.random() < 0.5 ? 1 : -1) * (0.25 + Math.random() * 0.9),
          yOff: (Math.random() - 0.5) * 180,
          size: 1.5 + Math.random() * 3.5,
          phase: Math.random() * Math.PI * 2,
        });
      }

      // Overlay UI container
      const ui = document.createElement('div');
      ui.style.cssText = 'position:absolute;inset:0;display:flex;flex-direction:column;justify-content:space-between;pointer-events:none;padding:12px 14px 14px;';
      ui.innerHTML = `
        <div id="rng-top" style="display:flex;flex-direction:column;align-items:center;text-align:center;gap:3px;pointer-events:none;text-shadow:0 2px 14px rgba(0,0,0,0.85);">
          <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;justify-content:center;">
            <span id="rng-dust-pill" style="font-size:11px;font-weight:700;padding:4px 9px;border-radius:999px;background:rgba(12,14,22,0.72);border:1px solid rgba(250,204,21,0.38);color:#fde047;backdrop-filter:blur(6px);">✦ 0</span>
            <span id="rng-luck-pill" style="font-size:11px;font-weight:700;padding:4px 9px;border-radius:999px;background:rgba(12,14,22,0.72);border:1px solid rgba(56,189,248,0.35);color:#7dd3fc;backdrop-filter:blur(6px);">Luck x1.0</span>
            <span id="rng-weather-pill" style="font-size:11px;font-weight:700;padding:4px 9px;border-radius:999px;background:rgba(12,14,22,0.72);border:1px solid rgba(148,163,184,0.32);color:#cbd5e1;backdrop-filter:blur(6px);">Clear Sky</span>
            <span id="rng-pity-pill" style="font-size:11px;font-weight:700;padding:4px 9px;border-radius:999px;background:rgba(12,14,22,0.72);border:1px solid rgba(255,255,255,0.18);color:rgba(255,255,255,0.78);backdrop-filter:blur(6px);">Pity 0/50</span>
            <span id="rng-pot-pill" hidden style="font-size:11px;font-weight:800;padding:4px 9px;border-radius:999px;background:rgba(168,85,247,0.28);border:1px solid #c084fc;color:#f3e8ff;backdrop-filter:blur(6px);">⚗ 5x (10)</span>
          </div>
          <div id="rng-mut-badge" hidden style="margin-top:6px;font-size:11px;font-weight:900;letter-spacing:0.22em;padding:3px 10px;border-radius:999px;border:1px solid currentColor;background:rgba(0,0,0,0.55);">SHINY 5x</div>
          <div id="rng-name" style="margin-top:2px;font-family:Georgia,serif;font-size:30px;font-weight:700;letter-spacing:0.04em;color:#f4f3ef;transition:transform 0.16s cubic-bezier(.2,1.5,.4,1);">Ember</div>
          <div id="rng-odds" style="font-size:12px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:rgba(255,255,255,0.72);">1 IN 2 · COMMON</div>
        </div>

        <div id="rng-bottom" style="width:100%;max-width:420px;margin:0 auto;display:flex;flex-direction:column;gap:8px;pointer-events:auto;">
          <div id="rng-feed" style="text-align:center;font-size:12px;min-height:17px;color:rgba(255,255,255,0.76);text-shadow:0 1px 8px rgba(0,0,0,0.9);"></div>
          <div style="display:flex;gap:8px;">
            <button type="button" id="rng-roll-btn" class="arc-big-btn" style="flex:1.4;padding:14px 16px;font-size:16px;letter-spacing:0.08em;background:linear-gradient(135deg,#fde047,#f59e0b);color:#0b0c10;box-shadow:0 8px 28px rgba(245,158,11,0.38);">ROLL</button>
            <button type="button" id="rng-auto-btn" class="arc-big-btn" style="flex:0.85;padding:14px 12px;font-size:14px;background:rgba(255,255,255,0.12);color:#fff;border:1px solid rgba(255,255,255,0.18);backdrop-filter:blur(8px);">AUTO</button>
            <button type="button" id="rng-pot-btn" class="arc-big-btn" style="flex:0.65;padding:14px 10px;font-size:13px;background:rgba(168,85,247,0.22);color:#e9d5ff;border:1px solid rgba(192,132,252,0.45);backdrop-filter:blur(8px);" title="Open Potions & Forge">⚗ SHOP</button>
          </div>
        </div>

        <div id="rng-modal" hidden style="position:absolute;inset:0;background:rgba(7,9,15,0.9);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);display:flex;flex-direction:column;padding:14px;pointer-events:auto;z-index:10;">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;padding-bottom:8px;border-bottom:1px solid rgba(255,255,255,0.12);">
            <div id="rng-modal-title" style="font-size:16px;font-weight:800;letter-spacing:0.05em;">Vault Dex</div>
            <button type="button" id="rng-modal-close" class="arc-icon-btn" style="width:32px;height:32px;font-size:18px;">&times;</button>
          </div>
          <div id="rng-modal-body" style="flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;display:flex;flex-direction:column;gap:8px;padding-bottom:10px;"></div>
        </div>
      `;
      api.stage.appendChild(ui);

      const dustPill = ui.querySelector('#rng-dust-pill');
      const luckPill = ui.querySelector('#rng-luck-pill');
      const weatherPill = ui.querySelector('#rng-weather-pill');
      const pityPill = ui.querySelector('#rng-pity-pill');
      const potPill = ui.querySelector('#rng-pot-pill');
      const mutBadge = ui.querySelector('#rng-mut-badge');
      const nameEl = ui.querySelector('#rng-name');
      const oddsEl = ui.querySelector('#rng-odds');
      const feedEl = ui.querySelector('#rng-feed');
      const rollBtn = ui.querySelector('#rng-roll-btn');
      const autoBtn = ui.querySelector('#rng-auto-btn');
      const potBtn = ui.querySelector('#rng-pot-btn');
      const modal = ui.querySelector('#rng-modal');
      const modalTitle = ui.querySelector('#rng-modal-title');
      const modalBody = ui.querySelector('#rng-modal-body');
      const modalClose = ui.querySelector('#rng-modal-close');

      let activeAura = AURAS.find((a) => a.id === save.equippedId) || AURAS[0];
      let activeMut = save.equippedMut ? MUTATIONS.find((m) => m.id === save.equippedMut) || null : null;
      let autoTimer = null;
      let autoRunning = false;
      let cutscene = null;
      let modalMode = null; // 'dex' | 'forge' | null
      let rollAnim = 0;
      let wipeConfirm = false;
      let weather = WEATHERS[0];
      let weatherLeft = 28;
      let forgeRefresher = null;

      function getMultiRollCount() {
        return MULTI_TIERS[clamp((save.multiLv || 1) - 1, 0, MULTI_TIERS.length - 1)];
      }
      function getGauntletCost(lv) { return Math.floor(35 * Math.pow(1.48, lv - 1)); }
      function getMultiCost(lv) { return Math.floor(90 * Math.pow(2.55, lv - 1)); }
      function getTurboCost(lv) { return Math.floor(55 * Math.pow(1.65, lv - 1)); }
      function getMagnetCost(lv) { return Math.floor(50 * Math.pow(1.52, lv - 1)); }
      function getMutCost(lv) { return Math.floor(75 * Math.pow(1.58, lv - 1)); }
      function getPityCost(lv) { return Math.floor(110 * Math.pow(1.95, lv - 1)); }
      function getAlchCost(lv) { return Math.floor(140 * Math.pow(1.68, lv - 1)); }
      function getPotionCost() { return 100; }
      function getSuperCost() { return 650; }
      function getOmegaCost() { return 3200; }
      function getPityThreshold() { return Math.max(10, 50 - (save.pityLv - 1) * 6); }
      function getPityMult() { return 4 + (save.pityLv - 1) * 1.2; }
      function getAutoMs() { return Math.max(55, 580 - (save.turboLv - 1) * 48); }
      function getDustMult() { return (1 + (save.magnetLv - 1) * 0.35) * Math.pow(2, save.ascensions || 0); }
      function getAscensionMult() { return Math.pow(2.5, save.ascensions || 0); }
      function getPotionBonusMult() { return 1 + (save.alchLv - 1) * 0.18; }
      function getPotionChargesPerBottle() { return 10 + (save.alchLv - 1) * 2; }
      function getActivePotionInfo() {
        const b = getPotionBonusMult();
        if (save.omegaCharges > 0) return { label: `✦ ${Math.round(40 * b)}x (${save.omegaCharges})`, mult: 40 * b, mutBonus: 2.8, kind: 'omega' };
        if (save.superCharges > 0) return { label: `☀ ${Math.round(15 * b)}x (${save.superCharges})`, mult: 15 * b, mutBonus: 1.6, kind: 'super' };
        if (save.potionCharges > 0) return { label: `⚗ ${Math.round(5 * b)}x (${save.potionCharges})`, mult: 5 * b, mutBonus: 1.1, kind: 'hyper' };
        return null;
      }
      function getLuckMult(includePotion = true) {
        const base = (1 + (save.gauntletLv - 1) * 0.85) * getAscensionMult() * weather.mult;
        const pot = includePotion ? getActivePotionInfo() : null;
        return pot ? base * pot.mult : base;
      }

      function updateHUD() {
        const foundCount = Object.keys(save.found).length;
        const ascTag = save.ascensions > 0 ? ` · ★${save.ascensions}` : '';
        dustPill.textContent = `✦ ${save.stardust.toLocaleString()}${ascTag}`;
        const luck = getLuckMult(true);
        luckPill.textContent = `Luck x${luck >= 100 ? Math.round(luck).toLocaleString() : luck.toFixed(1)}`;
        weatherPill.textContent = weather.label;
        weatherPill.style.color = weather.col;
        weatherPill.style.borderColor = weather.id === 'clear' ? 'rgba(148,163,184,0.32)' : weather.col;
        const pityMax = getPityThreshold();
        const pityMod = save.rolls % pityMax;
        pityPill.textContent = pityMod === pityMax - 1 ? `PITY NEXT ${getPityMult().toFixed(0)}x!` : `Pity ${pityMod}/${pityMax}`;
        pityPill.style.color = pityMod >= pityMax - 3 ? '#fde047' : 'rgba(255,255,255,0.78)';
        const batchNow = getMultiRollCount();
        rollBtn.textContent = batchNow > 1 ? `ROLL ×${batchNow}` : 'ROLL';
        const pot = getActivePotionInfo();
        if (pot) {
          potPill.hidden = false;
          potPill.textContent = pot.label;
        } else {
          potPill.hidden = true;
        }
        const effOdds = activeAura.odds * (activeMut ? activeMut.mult : 1);
        nameEl.textContent = activeAura.name;
        nameEl.style.color = activeAura.col;
        oddsEl.textContent = `1 IN ${effOdds.toLocaleString()} · ${activeAura.tier.toUpperCase()}`;
        if (activeMut) {
          mutBadge.hidden = false;
          mutBadge.textContent = `${activeMut.label} ${activeMut.mult}x`;
          mutBadge.style.color = activeMut.col;
        } else {
          mutBadge.hidden = true;
        }
        api.setScore(save.bestOdds, save.bestOdds ? `1/${save.bestOdds.toLocaleString()}` : 'Vault');
        api.setStatus(
          save.bestOdds ? `1/${save.bestOdds.toLocaleString()}` : 'Ready',
          `${save.rolls.toLocaleString()} rolls · ${foundCount}/${AURAS.length}`
        );
        if (modalMode === 'forge' && forgeRefresher) forgeRefresher();
      }

      // Hold-to-upgrade helper: fires immediately on press, then accelerates while held!
      function attachHoldAction(btn, actionFn) {
        let holdTimer = null;
        let repeatTimer = null;
        let count = 0;
        const stop = () => {
          if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
          if (repeatTimer) { clearTimeout(repeatTimer); repeatTimer = null; }
          btn.style.transform = '';
        };
        const step = () => {
          const ok = actionFn();
          if (!ok) { stop(); return; }
          count++;
          const delay = count > 12 ? 55 : count > 5 ? 95 : 145;
          repeatTimer = setTimeout(step, delay);
        };
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          count = 0;
          btn.style.transform = 'scale(0.95)';
          const ok = actionFn();
          if (!ok) {
            api.sfx.fail();
            btn.style.transform = '';
            return;
          }
          holdTimer = setTimeout(step, 260);
        });
        btn.addEventListener('pointerup', stop);
        btn.addEventListener('pointerleave', stop);
        btn.addEventListener('pointercancel', stop);
      }

      function openDex() {
        modalMode = 'dex';
        forgeRefresher = null;
        modal.hidden = false;
        const foundCount = Object.keys(save.found).length;
        modalTitle.textContent = `Aura Dex (${foundCount}/${AURAS.length}) — Tap to Equip`;
        modalBody.innerHTML = '';
        const grid = document.createElement('div');
        grid.style.cssText = 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;';
        for (const a of AURAS) {
          const entry = save.found[a.id];
          const unlocked = !!entry;
          const isEq = save.equippedId === a.id;
          const card = document.createElement('button');
          card.type = 'button';
          card.style.cssText = `appearance:none;text-align:left;padding:10px 11px;border-radius:14px;border:1px solid ${
            isEq ? a.col : unlocked ? rgba(a.col, 0.45) : 'rgba(255,255,255,0.08)'
          };background:${isEq ? rgba(a.col, 0.2) : unlocked ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.02)'};color:#f4f3ef;cursor:${
            unlocked ? 'pointer' : 'default'
          };display:flex;flex-direction:column;gap:3px;opacity:${unlocked ? 1 : 0.45};`;
          const bestM = entry && entry.bestMut ? ` · ${entry.bestMut}` : '';
          card.innerHTML = `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <span style="font-size:13px;font-weight:700;color:${unlocked ? a.col : '#94a3b8'};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${unlocked ? a.name : '???'}</span>
              ${isEq ? '<span style="font-size:9px;font-weight:800;padding:2px 6px;border-radius:999px;background:#fff;color:#0b0c10;">EQ</span>' : ''}
            </div>
            <div style="font-size:10.5px;color:rgba(255,255,255,0.62);">1 in ${a.odds.toLocaleString()} · ${a.tier}</div>
            <div style="font-size:10px;color:${entry && entry.bestMut ? '#fde047' : 'rgba(255,255,255,0.45)'};">${unlocked ? `Pulled ×${entry.count}${bestM}` : 'Locked'}</div>
          `;
          if (unlocked) {
            card.addEventListener('click', () => {
              save.equippedId = a.id;
              save.equippedMut = entry.bestMut || null;
              activeAura = a;
              activeMut = save.equippedMut ? MUTATIONS.find((m) => m.id === save.equippedMut) || null : null;
              persist();
              api.sfx.playInstrument(74, { patch: 'celesta', dur: 0.35, vol: 0.16 });
              juice.burst(cv.w / 2, cv.h * 0.46, [a.col, a.col2, '#ffffff'], 24, { speed: 5, grav: 0.03 });
              updateHUD();
              modal.hidden = true;
              modalMode = null;
              feedEl.textContent = `Equipped ${a.name}${activeMut ? ` (${activeMut.label})` : ''} on pedestal!`;
            });
          }
          grid.appendChild(card);
        }
        modalBody.appendChild(grid);
      }

      function openForge() {
        modalMode = 'forge';
        modal.hidden = false;
        wipeConfirm = false;
        modalBody.innerHTML = '';

        const hintBar = document.createElement('div');
        hintBar.style.cssText = 'font-size:11px;color:rgba(255,255,255,0.58);text-align:center;margin-bottom:2px;';
        hintBar.textContent = 'Tip: Hold any upgrade or potion button to rapid-buy!';
        modalBody.appendChild(hintBar);

        const updaters = [];

        const addUpgradeRow = (def) => {
          const row = document.createElement('div');
          row.style.cssText = `display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 12px;border-radius:15px;border:1px solid ${rgba(def.col, 0.35)};background:rgba(255,255,255,0.05);`;
          row.innerHTML = `
            <div style="min-width:0;">
              <div class="rf-t" style="font-size:13.5px;font-weight:800;color:${def.col};"></div>
              <div class="rf-d" style="font-size:11px;color:rgba(255,255,255,0.68);margin-top:2px;"></div>
            </div>
            <button type="button" class="arc-big-btn rf-b" style="padding:9px 13px;font-size:12px;flex-shrink:0;touch-action:none;"></button>
          `;
          const tEl = row.querySelector('.rf-t');
          const dEl = row.querySelector('.rf-d');
          const bEl = row.querySelector('.rf-b');
          const refresh = () => {
            const st = def.state();
            tEl.textContent = st.title;
            dEl.textContent = st.desc;
            bEl.textContent = st.btnLabel;
            bEl.style.background = st.canBuy ? def.col : 'rgba(255,255,255,0.1)';
            bEl.style.color = st.canBuy ? '#0b0c10' : 'rgba(255,255,255,0.45)';
          };
          attachHoldAction(bEl, () => {
            const st = def.state();
            if (!st.canBuy) return false;
            def.buy();
            persist();
            api.sfx.score(Math.min(12, (save.gauntletLv + save.multiLv) % 12), 'marimba');
            updateHUD();
            return true;
          });
          updaters.push(refresh);
          modalBody.appendChild(row);
        };

        addUpgradeRow({
          col: '#facc15',
          state: () => {
            const max = save.gauntletLv >= 40;
            const cost = getGauntletCost(save.gauntletLv);
            return {
              title: `Luck Gauntlet (Lv.${save.gauntletLv}/40)`,
              desc: `Base luck: x${(1 + (save.gauntletLv - 1) * 0.85).toFixed(2)} → ${max ? 'MAX' : 'x' + (1 + save.gauntletLv * 0.85).toFixed(2)}`,
              btnLabel: max ? 'MAX' : `✦ ${cost.toLocaleString()}`,
              canBuy: !max && save.stardust >= cost,
            };
          },
          buy: () => { save.stardust -= getGauntletCost(save.gauntletLv); save.gauntletLv++; },
        });

        addUpgradeRow({
          col: '#f472b6',
          state: () => {
            const max = save.multiLv >= MULTI_TIERS.length;
            const cost = getMultiCost(save.multiLv);
            const cur = MULTI_TIERS[save.multiLv - 1];
            const nxt = max ? cur : MULTI_TIERS[save.multiLv];
            return {
              title: `Multi-Roll Matrix (Lv.${save.multiLv}/${MULTI_TIERS.length})`,
              desc: `Unlock simultaneous rolls: ${cur}x → ${max ? 'MAX 50x' : nxt + 'x per tap'}`,
              btnLabel: max ? 'MAX' : `✦ ${cost.toLocaleString()}`,
              canBuy: !max && save.stardust >= cost,
            };
          },
          buy: () => { save.stardust -= getMultiCost(save.multiLv); save.multiLv++; api.sfx.fanfare(1); },
        });

        addUpgradeRow({
          col: '#38bdf8',
          state: () => {
            const max = save.turboLv >= 12;
            const cost = getTurboCost(save.turboLv);
            return {
              title: `Turbo Roller (Lv.${save.turboLv}/12)`,
              desc: `Auto-roll speed: ${getAutoMs()}ms → ${max ? 'MAX 55ms' : Math.max(55, 580 - save.turboLv * 48) + 'ms'}`,
              btnLabel: max ? 'MAX' : `✦ ${cost.toLocaleString()}`,
              canBuy: !max && save.stardust >= cost,
            };
          },
          buy: () => { save.stardust -= getTurboCost(save.turboLv); save.turboLv++; if (autoRunning) restartAutoInterval(); },
        });

        addUpgradeRow({
          col: '#4ade80',
          state: () => {
            const max = save.magnetLv >= 25;
            const cost = getMagnetCost(save.magnetLv);
            return {
              title: `Stardust Magnet (Lv.${save.magnetLv}/25)`,
              desc: `Dust earned: x${getDustMult().toFixed(2)} (+35% per level)`,
              btnLabel: max ? 'MAX' : `✦ ${cost.toLocaleString()}`,
              canBuy: !max && save.stardust >= cost,
            };
          },
          buy: () => { save.stardust -= getMagnetCost(save.magnetLv); save.magnetLv++; },
        });

        addUpgradeRow({
          col: '#22d3ee',
          state: () => {
            const max = save.mutLv >= 20;
            const cost = getMutCost(save.mutLv);
            return {
              title: `Mutation Catalyst (Lv.${save.mutLv}/20)`,
              desc: `Mutation odds boost: +${(save.mutLv - 1) * 18}% (Shiny → Omega 250x)`,
              btnLabel: max ? 'MAX' : `✦ ${cost.toLocaleString()}`,
              canBuy: !max && save.stardust >= cost,
            };
          },
          buy: () => { save.stardust -= getMutCost(save.mutLv); save.mutLv++; },
        });

        addUpgradeRow({
          col: '#fb923c',
          state: () => {
            const max = save.pityLv >= 8;
            const cost = getPityCost(save.pityLv);
            return {
              title: `Pity Accelerator (Lv.${save.pityLv}/8)`,
              desc: `Pity Surge every ${getPityThreshold()} rolls (${getPityMult().toFixed(1)}x luck)`,
              btnLabel: max ? 'MAX' : `✦ ${cost.toLocaleString()}`,
              canBuy: !max && save.stardust >= cost,
            };
          },
          buy: () => { save.stardust -= getPityCost(save.pityLv); save.pityLv++; },
        });

        addUpgradeRow({
          col: '#c084fc',
          state: () => {
            const max = save.alchLv >= 15;
            const cost = getAlchCost(save.alchLv);
            return {
              title: `Potion Alchemist (Lv.${save.alchLv}/15)`,
              desc: `${getPotionChargesPerBottle()} rolls/bottle · +${Math.round((getPotionBonusMult() - 1) * 100)}% potion luck`,
              btnLabel: max ? 'MAX' : `✦ ${cost.toLocaleString()}`,
              canBuy: !max && save.stardust >= cost,
            };
          },
          buy: () => { save.stardust -= getAlchCost(save.alchLv); save.alchLv++; },
        });

        // Bulk Potion Shop Header
        const potHead = document.createElement('div');
        potHead.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:6px;padding:4px 2px;';
        potHead.innerHTML = `
          <span style="font-size:12px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#e9d5ff;">⚗ Potion Apothecary</span>
          <div id="rng-bulk-bar" style="display:flex;gap:4px;"></div>
        `;
        const bulkBar = potHead.querySelector('#rng-bulk-bar');
        const bulkBtns = [];
        for (const opt of [1, 5, 10, 'max']) {
          const bb = document.createElement('button');
          bb.type = 'button';
          bb.textContent = opt === 'max' ? 'MAX' : `×${opt}`;
          bb.dataset.bulk = String(opt);
          bb.style.cssText = 'appearance:none;border-radius:999px;padding:4px 9px;font-size:11px;font-weight:800;cursor:pointer;';
          bb.addEventListener('click', () => {
            potionBulk = opt;
            api.sfx.click();
            if (forgeRefresher) forgeRefresher();
          });
          bulkBar.appendChild(bb);
          bulkBtns.push(bb);
        }
        updaters.push(() => {
          for (const bb of bulkBtns) {
            const active = String(potionBulk) === bb.dataset.bulk;
            bb.style.border = active ? '1px solid #c084fc' : '1px solid rgba(255,255,255,0.16)';
            bb.style.background = active ? '#c084fc' : 'rgba(255,255,255,0.06)';
            bb.style.color = active ? '#0b0c10' : '#e2e8f0';
          }
        });
        modalBody.appendChild(potHead);

        const addPotionRow = (pdef) => {
          const row = document.createElement('div');
          row.style.cssText = `display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 12px;border-radius:15px;border:1px solid ${rgba(pdef.col, 0.4)};background:rgba(168,85,247,0.08);`;
          row.innerHTML = `
            <div style="min-width:0;">
              <div class="rf-t" style="font-size:13.5px;font-weight:800;color:${pdef.col};"></div>
              <div class="rf-d" style="font-size:11px;color:rgba(255,255,255,0.7);margin-top:2px;"></div>
            </div>
            <button type="button" class="arc-big-btn rf-b" style="padding:9px 13px;font-size:12px;flex-shrink:0;touch-action:none;"></button>
          `;
          const tEl = row.querySelector('.rf-t');
          const dEl = row.querySelector('.rf-d');
          const bEl = row.querySelector('.rf-b');
          const calcQty = () => {
            const maxAfford = Math.floor(save.stardust / pdef.unitCost);
            return potionBulk === 'max' ? Math.max(1, maxAfford) : potionBulk;
          };
          const refresh = () => {
            const qty = calcQty();
            const totalCost = qty * pdef.unitCost;
            const canBuy = save.stardust >= totalCost && qty > 0;
            const multNow = Math.round(pdef.baseMult * getPotionBonusMult());
            const perBottle = getPotionChargesPerBottle();
            tEl.textContent = `${pdef.name} (${multNow}x · ${save[pdef.field]} left)`;
            dEl.textContent = `+${(qty * perBottle).toLocaleString()} rolls (${qty}× bottle) · ${pdef.sub}`;
            bEl.textContent = `✦ ${totalCost.toLocaleString()}`;
            bEl.style.background = canBuy ? pdef.col : 'rgba(255,255,255,0.1)';
            bEl.style.color = canBuy ? '#0b0c10' : 'rgba(255,255,255,0.45)';
          };
          attachHoldAction(bEl, () => {
            const qty = calcQty();
            const totalCost = qty * pdef.unitCost;
            if (save.stardust < totalCost || qty <= 0) return false;
            save.stardust -= totalCost;
            save[pdef.field] += qty * getPotionChargesPerBottle();
            persist();
            api.sfx.playInstrument(76, { patch: 'celesta', dur: 0.3, vol: 0.16 });
            updateHUD();
            return true;
          });
          updaters.push(refresh);
          modalBody.appendChild(row);
        };

        addPotionRow({ name: 'Hyper Luck Potion', field: 'potionCharges', unitCost: getPotionCost(), baseMult: 5, col: '#c084fc', sub: 'Boosted luck & mutations' });
        addPotionRow({ name: 'Supernova Elixir', field: 'superCharges', unitCost: getSuperCost(), baseMult: 15, col: '#fb923c', sub: 'Massive 15x+ solar surge' });
        addPotionRow({ name: 'Omega Prism Brew', field: 'omegaCharges', unitCost: getOmegaCost(), baseMult: 40, col: '#f472b6', sub: '40x+ Luck & 2.8x Mutation odds' });

        // Ascension / Rebirth Row
        const ascRow = document.createElement('div');
        ascRow.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 13px;border-radius:16px;border:1px solid rgba(253,224,71,0.45);background:linear-gradient(135deg,rgba(250,204,21,0.12),rgba(168,85,247,0.12));margin-top:4px;';
        ascRow.innerHTML = `
          <div style="min-width:0;">
            <div class="rf-t" style="font-size:13.5px;font-weight:900;color:#fde047;"></div>
            <div class="rf-d" style="font-size:11px;color:rgba(255,255,255,0.75);margin-top:2px;"></div>
          </div>
          <button type="button" class="arc-big-btn rf-b" style="padding:9px 13px;font-size:12px;flex-shrink:0;"></button>
        `;
        const ascT = ascRow.querySelector('.rf-t');
        const ascD = ascRow.querySelector('.rf-d');
        const ascB = ascRow.querySelector('.rf-b');
        updaters.push(() => {
          const reqLv = 8 + save.ascensions * 4;
          const ready = save.gauntletLv >= reqLv;
          ascT.textContent = `★ Ascend Vault (Rank ${save.ascensions})`;
          ascD.textContent = ready
            ? `Reset dust & levels for permanent x${Math.pow(2.5, save.ascensions + 1).toFixed(1)} Luck & x${Math.pow(2, save.ascensions + 1)} Dust! (Keeps Dex & Multi-Roll)`
            : `Reach Luck Gauntlet Lv.${reqLv} to Ascend (keeps Aura Dex & Multi-Roll!)`;
          ascB.textContent = ready ? '★ ASCEND' : `Lv.${reqLv}`;
          ascB.style.background = ready ? 'linear-gradient(135deg,#fde047,#f472b6)' : 'rgba(255,255,255,0.1)';
          ascB.style.color = ready ? '#0b0c10' : 'rgba(255,255,255,0.45)';
        });
        ascB.addEventListener('click', () => {
          const reqLv = 8 + save.ascensions * 4;
          if (save.gauntletLv < reqLv) { api.sfx.fail(); return; }
          save.ascensions++;
          save.stardust = 0;
          save.gauntletLv = 1;
          save.magnetLv = 1;
          save.mutLv = 1;
          persist();
          api.sfx.fanfare(2);
          juice.flash('#fde047', 0.45);
          updateHUD();
          feedEl.textContent = `★ ASCENDED to Rank ${save.ascensions}! Permanent x${getAscensionMult().toFixed(1)} Luck!`;
        });
        modalBody.appendChild(ascRow);

        // Wipe footer
        const foot = document.createElement('div');
        foot.style.cssText = 'margin-top:6px;padding:10px 12px;border-radius:14px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);font-size:11.5px;color:rgba(255,255,255,0.6);display:flex;align-items:center;justify-content:space-between;gap:8px;';
        foot.innerHTML = `
          <span>Dupes salvage for 2x Dust · ${AURAS.length} Auras up to 1/100M</span>
          <button type="button" id="rng-wipe" style="appearance:none;border:1px solid rgba(244,63,94,0.4);background:rgba(244,63,94,0.12);color:#fda4af;border-radius:999px;padding:6px 10px;font-size:11px;font-weight:700;cursor:pointer;flex-shrink:0;">Reset Vault</button>
        `;
        const wipeBtn = foot.querySelector('#rng-wipe');
        wipeBtn.addEventListener('click', () => {
          if (!wipeConfirm) {
            wipeConfirm = true;
            wipeBtn.textContent = 'Tap to Confirm';
            wipeBtn.style.background = '#f43f5e';
            wipeBtn.style.color = '#fff';
            return;
          }
          stopAuto();
          save = DEFAULT_SAVE();
          activeAura = AURAS[0];
          activeMut = null;
          persist();
          updateHUD();
          openForge();
          feedEl.textContent = 'Fresh Vault created.';
        });
        modalBody.appendChild(foot);

        forgeRefresher = () => {
          modalTitle.textContent = `Starlight Forge · ✦ ${save.stardust.toLocaleString()}`;
          for (const fn of updaters) fn();
        };
        forgeRefresher();
      }

      modalClose.addEventListener('click', () => {
        api.sfx.click();
        modal.hidden = true;
        modalMode = null;
        forgeRefresher = null;
      });

      function triggerCutscene(aura, mut, effOdds) {
        const stars = [];
        for (let i = 0; i < 42; i++) {
          stars.push({
            a: (i / 42) * Math.PI * 2 + Math.random() * 0.2,
            dist: 20 + Math.random() * 240,
            sz: 2 + Math.random() * 4,
            spd: 1.5 + Math.random() * 3,
          });
        }
        cutscene = { aura, mut, effOdds, timer: 0, dur: cfg.fastCutscene ? 0.65 : 1.25, stars };
        juice.shake(effOdds >= 5000 ? 14 : 9, 0.88);
        juice.flash(aura.col, 0.55);
        const tier = effOdds >= 10000 ? 2 : effOdds >= 1500 ? 1 : 0;
        api.sfx.fanfare(tier);
        const now = api.sfx.now();
        [72, 76, 79, 84, 88].forEach((m, idx) => {
          api.sfx.playInstrument(m, { patch: 'celesta', when: now + idx * 0.055, dur: 0.5, vol: 0.14 });
        });
      }

      function doRoll() {
        if (cutscene && cutscene.timer < (cfg.fastCutscene ? 0.22 : 0.45)) return;
        cutscene = null;
        const batch = getMultiRollCount();
        const mutRank = { SHINY: 1, GLITCHED: 2, CELESTIAL: 3, PRISMATIC: 4, ETERNAL: 5, OMEGA: 6 };
        const pityMax = getPityThreshold();
        const pityMult = getPityMult();
        const dustMult = getDustMult();
        let bestPick = null;
        let totalDust = 0;
        let anyNew = false;
        let pityTriggered = false;

        for (let b = 0; b < batch; b++) {
          save.rolls++;
          const isPity = save.rolls % pityMax === 0;
          if (isPity) pityTriggered = true;
          const pot = getActivePotionInfo();
          const luck = getLuckMult(true) * (isPity ? pityMult : 1);
          if (pot) {
            if (pot.kind === 'omega') save.omegaCharges--;
            else if (pot.kind === 'super') save.superCharges--;
            else save.potionCharges--;
          }

          let picked = AURAS[0];
          for (let i = AURAS.length - 1; i >= 0; i--) {
            const p = Math.min(0.84, luck / AURAS[i].odds);
            if (Math.random() < p) {
              picked = AURAS[i];
              break;
            }
          }

          const mutBoost = (1 + (save.mutLv - 1) * 0.18 + (pot ? pot.mutBonus : 0)) * weather.mutMult;
          let mut = null;
          for (const m of MUTATIONS) {
            if (Math.random() < Math.min(0.38, m.chance * mutBoost)) {
              mut = m;
              break;
            }
          }

          const effOdds = picked.odds * (mut ? mut.mult : 1);
          const existing = save.found[picked.id];
          const isNew = !existing;
          if (isNew) anyNew = true;
          if (!existing) {
            save.found[picked.id] = { count: 1, bestMut: mut ? mut.id : null };
          } else {
            existing.count++;
            if (mut && (!existing.bestMut || mutRank[mut.id] > mutRank[existing.bestMut])) {
              existing.bestMut = mut.id;
            }
          }

          const baseDust = Math.max(3, Math.round(Math.pow(Math.log2(effOdds), 1.48) * 2.5 * dustMult));
          const dustEarned = isNew ? baseDust : baseDust * 2;
          save.stardust += dustEarned;
          totalDust += dustEarned;
          if (effOdds > save.bestOdds) save.bestOdds = effOdds;

          if (!bestPick || effOdds > bestPick.effOdds) {
            bestPick = { picked, mut, effOdds, isNew };
          }
        }

        const { picked, mut, effOdds, isNew } = bestPick;
        const curEquippedOdds = activeAura.odds * (activeMut ? activeMut.mult : 1);
        const shouldEquip =
          cfg.autoEquip === 'always' ||
          (cfg.autoEquip === 'rarer' && effOdds >= curEquippedOdds);
        if (shouldEquip) {
          activeAura = picked;
          activeMut = mut;
          save.equippedId = picked.id;
          save.equippedMut = mut ? mut.id : null;
        }
        persist();

        rollAnim = 1;
        nameEl.style.transform = 'scale(1.16)';
        setTimeout(() => { nameEl.style.transform = 'scale(1)'; }, 130);

        const cx = cv.w / 2;
        const cy = cv.h * 0.47;
        juice.burst(cx, cy, [picked.col, picked.col2, '#ffffff'], effOdds >= 100 ? 28 : 14, {
          speed: effOdds >= 100 ? 6.2 : 4.2,
          grav: 0.04,
          size: effOdds >= 100 ? 4.5 : 3.2,
        });
        if (cfg.showPopups) {
          juice.popup(
            cx,
            cy - 54,
            pityTriggered ? `PITY ${pityMult.toFixed(0)}x! +${totalDust.toLocaleString()}✦` : anyNew ? `NEW! +${totalDust.toLocaleString()}✦` : `+${totalDust.toLocaleString()}✦`,
            pityTriggered || anyNew ? '#fde047' : '#93c5fd',
            anyNew || pityTriggered ? 18 : 14
          );
        }

        const batchTag = batch > 1 ? ` (best of ${batch}x)` : '';
        feedEl.textContent = isNew
          ? `Discovered ${mut ? mut.label + ' ' : ''}${picked.name}${batchTag} · +${totalDust.toLocaleString()}✦`
          : `Rolled ${mut ? mut.label + ' ' : ''}${picked.name}${batchTag} → +${totalDust.toLocaleString()}✦`;

        const minCut = Number(cfg.cutsceneMinOdds);
        if (Number.isFinite(minCut) && effOdds >= minCut) {
          triggerCutscene(picked, mut, effOdds);
        } else if (effOdds >= 50) {
          api.sfx.score(Math.floor(Math.log2(effOdds)), 'celesta');
          juice.shake(4, 0.84);
        } else {
          api.sfx.pop(0.9 + Math.min(0.7, Math.log2(effOdds) * 0.09));
        }

        updateHUD();
        if (modalMode === 'dex') openDex();
      }

      function stopAuto() {
        autoRunning = false;
        if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
        autoBtn.textContent = 'AUTO';
        autoBtn.style.background = 'rgba(255,255,255,0.12)';
        autoBtn.style.color = '#fff';
      }

      function restartAutoInterval() {
        if (autoTimer) clearInterval(autoTimer);
        autoTimer = setInterval(() => {
          if (!cutscene) doRoll();
        }, getAutoMs());
      }

      function toggleAuto() {
        if (autoRunning) {
          stopAuto();
        } else {
          autoRunning = true;
          autoBtn.textContent = 'STOP';
          autoBtn.style.background = '#22c55e';
          autoBtn.style.color = '#071014';
          doRoll();
          restartAutoInterval();
        }
      }

      rollBtn.addEventListener('click', doRoll);
      autoBtn.addEventListener('click', toggleAuto);
      potBtn.addEventListener('click', () => {
        api.sfx.click();
        openForge();
      });

      api.setControls([
        {
          label: 'Showcase',
          active: true,
          radioGroup: 'rng-tab',
          onClick: () => { modal.hidden = true; modalMode = null; },
        },
        {
          label: 'Aura Dex',
          color: '#38bdf8',
          radioGroup: 'rng-tab',
          onClick: openDex,
        },
        {
          label: 'Forge & Gear',
          color: '#facc15',
          radioGroup: 'rng-tab',
          onClick: openForge,
        },
      ]);

      api.onReset(() => {
        stopAuto();
        cutscene = null;
        modal.hidden = true;
        modalMode = null;
        feedEl.textContent = 'Auto-roll paused · Visit Forge to reset Vault save.';
      });

      function onKey(e) {
        if (e.code === 'Space') { e.preventDefault(); doRoll(); }
      }
      window.addEventListener('keydown', onKey);

      function drawAuraShowcase(t, aura, mut) {
        const w = cv.w;
        const h = cv.h;
        const cx = w / 2;
        const cy = h * 0.48;
        const col = aura.col;
        const col2 = aura.col2;
        const intensity = clamp(Math.log2(aura.odds) / 16.6, 0.18, 1);

        // Deep vaulted cosmic backdrop
        ctx.fillStyle = '#07080f';
        ctx.fillRect(0, 0, w, h);
        const bg = ctx.createRadialGradient(cx, cy, 12, cx, cy, Math.max(w, h) * 0.72);
        bg.addColorStop(0, rgba(col, 0.26 + intensity * 0.16));
        bg.addColorStop(0.45, rgba(col2, 0.09));
        bg.addColorStop(1, 'rgba(7,8,15,0)');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Floor reflection ellipse beneath pedestal
        const floorY = cy + 92;
        const flg = ctx.createRadialGradient(cx, floorY, 6, cx, floorY, 120 + intensity * 60);
        flg.addColorStop(0, rgba(col, 0.34));
        flg.addColorStop(0.55, rgba(col2, 0.1));
        flg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = flg;
        ctx.beginPath();
        ctx.ellipse(cx, floorY, 130 + intensity * 55, 28, 0, 0, Math.PI * 2);
        ctx.fill();

        // Pedestal disc
        ctx.save();
        ctx.translate(cx, floorY);
        ctx.strokeStyle = rgba(col, 0.45);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(0, 0, 62, 14, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(18,22,34,0.88)';
        ctx.fill();
        ctx.strokeStyle = rgba(col2, 0.7);
        ctx.beginPath();
        ctx.ellipse(0, -4, 46, 10, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Style-specific bespoke animated aura layers
        const st = aura.style;
        ctx.save();
        ctx.translate(cx, cy);

        // Orbiting rune circles (rune, solar, celestial, singularity, eclipse)
        if (st === 'rune' || st === 'celestial' || st === 'singularity' || st === 'eclipse') {
          const rings = st === 'singularity' ? 3 : 2;
          for (let r = 0; r < rings; r++) {
            const rad = 74 + r * 30;
            const dir = r % 2 === 0 ? 1 : -1;
            ctx.save();
            ctx.rotate(t * (0.45 + r * 0.25) * dir);
            ctx.strokeStyle = rgba(r % 2 === 0 ? col : col2, 0.42);
            ctx.lineWidth = 1.5;
            ctx.setLineDash([8, 6]);
            ctx.beginPath();
            ctx.arc(0, 0, rad, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            // Rune tick glyphs around ring
            const glyphs = 8 + r * 4;
            for (let g = 0; g < glyphs; g++) {
              const a = (g / glyphs) * Math.PI * 2;
              const gx = Math.cos(a) * rad;
              const gy = Math.sin(a) * rad;
              ctx.save();
              ctx.translate(gx, gy);
              ctx.rotate(a + Math.PI / 2);
              ctx.strokeStyle = rgba(col2, 0.78);
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.moveTo(-4, -4);
              ctx.lineTo(0, 4);
              ctx.lineTo(4, -4);
              ctx.stroke();
              ctx.restore();
            }
            ctx.restore();
          }
        }

        // Solar flares / supernova / prism starburst rays
        if (st === 'solar' || st === 'supernova' || st === 'prism' || st === 'celestial' || st === 'singularity') {
          const rayCount = st === 'singularity' ? 16 : 12;
          for (let i = 0; i < rayCount; i++) {
            const a = (i / rayCount) * Math.PI * 2 + t * 0.35;
            const len = 85 + Math.sin(t * 3.2 + i * 1.4) * 32 + intensity * 45;
            const grad = ctx.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len);
            const rCol = st === 'prism' || st === 'singularity' ? `hsl(${(i * 32 + t * 65) % 360}, 92%, 68%)` : col;
            grad.addColorStop(0, st === 'prism' ? rCol : rgba(col, 0.52));
            grad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.strokeStyle = grad;
            ctx.lineWidth = st === 'solar' ? 8 : 5;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * 16, Math.sin(a) * 16);
            ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
            ctx.stroke();
          }
        }

        // Crackling plasma lightning arcs (volt, singularity)
        if (st === 'volt' || st === 'singularity') {
          const boltCount = st === 'singularity' ? 6 : 4;
          for (let b = 0; b < boltCount; b++) {
            const baseA = (b / boltCount) * Math.PI * 2 + Math.floor(t * 14) * 0.55;
            ctx.strokeStyle = b % 2 === 0 ? col : col2;
            ctx.lineWidth = 2;
            ctx.shadowColor = col;
            ctx.shadowBlur = 12;
            ctx.beginPath();
            let px = Math.cos(baseA) * 26;
            let py = Math.sin(baseA) * 26;
            ctx.moveTo(px, py);
            for (let s = 1; s <= 5; s++) {
              const r = 26 + s * 17;
              const jitter = (Math.sin(t * 48 + b * 9 + s * 7) * 0.28);
              px = Math.cos(baseA + jitter) * r;
              py = Math.sin(baseA + jitter) * r;
              ctx.lineTo(px, py);
            }
            ctx.stroke();
            ctx.shadowBlur = 0;
          }
        }

        // Black-hole gravitational lensing rings (void, eclipse, singularity)
        if (st === 'void' || st === 'eclipse' || st === 'singularity') {
          for (let k = 0; k < 3; k++) {
            ctx.save();
            ctx.rotate(t * (0.6 - k * 0.22) + k * 0.8);
            ctx.scale(1, 0.36 + k * 0.08);
            ctx.strokeStyle = rgba(k === 0 ? col2 : col, 0.65);
            ctx.lineWidth = 3 - k * 0.6;
            ctx.beginPath();
            ctx.arc(0, 0, 74 + k * 24, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
          if (st === 'void' || st === 'singularity') {
            ctx.fillStyle = '#04050a';
            ctx.beginPath();
            ctx.arc(0, 0, 34, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.stroke();
          }
        }

        // Sakura drifting petals
        if (st === 'sakura') {
          for (let i = 0; i < 18; i++) {
            const a = t * 0.85 + i * 1.1;
            const rx = Math.cos(a) * (50 + (i % 5) * 22);
            const ry = Math.sin(a * 1.3 + i) * 65;
            ctx.save();
            ctx.translate(rx, ry);
            ctx.rotate(t * 2 + i);
            ctx.fillStyle = i % 2 === 0 ? '#f9a8d4' : '#fbcfe8';
            ctx.beginPath();
            ctx.ellipse(0, 0, 7, 3.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }

        // Frost hexagonal crystal lattice
        if (st === 'frost') {
          ctx.save();
          ctx.rotate(t * 0.3);
          ctx.strokeStyle = rgba(col2, 0.55);
          ctx.lineWidth = 1.6;
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(a) * 95, Math.sin(a) * 95);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Wind / tide / nebula / phantom / crimson / cobalt / amber / moss / ember dynamic rings & motes
        if (st === 'wind' || st === 'tide' || st === 'nebula' || st === 'phantom') {
          for (let i = 0; i < 3; i++) {
            const p = ((t * 0.55 + i * 0.33) % 1);
            ctx.strokeStyle = rgba(i % 2 === 0 ? col : col2, (1 - p) * 0.55);
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(0, 0, 26 + p * 98, t + i, t + i + Math.PI * 1.35);
            ctx.stroke();
          }
        }

        // Orbiting motes scaled by rarity
        const moteCount = Math.floor(18 + intensity * 46);
        for (let i = 0; i < moteCount; i++) {
          const m = motes[i];
          const a = m.angle + t * m.speed;
          const r = m.dist * (0.58 + intensity * 0.45);
          const mx = Math.cos(a) * r;
          const my = (st === 'ember' || st === 'moss')
            ? ((m.yOff - t * 48) % 190 + 190) % 190 - 95
            : Math.sin(a) * r * 0.65 + Math.sin(t * 2 + m.phase) * 14;
          ctx.fillStyle = i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? col : col2;
          ctx.globalAlpha = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 4 + m.phase));
          ctx.beginPath();
          ctx.arc(mx, my, m.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Floating faceted crystal core
        const bob = Math.sin(t * 2.4) * 8;
        const pulse = 1 + rollAnim * 0.24 + Math.sin(t * 4) * 0.03;
        ctx.save();
        ctx.translate(0, bob);
        ctx.scale(pulse, pulse);

        // Outer aura halo
        const halo = ctx.createRadialGradient(0, 0, 6, 0, 0, 56);
        halo.addColorStop(0, rgba(col, 0.72));
        halo.addColorStop(0.5, rgba(col2, 0.22));
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, 56, 0, Math.PI * 2);
        ctx.fill();

        // Faceted diamond crystal
        const cg = ctx.createLinearGradient(-22, -38, 22, 38);
        cg.addColorStop(0, '#ffffff');
        cg.addColorStop(0.35, col2);
        cg.addColorStop(1, col);
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.moveTo(0, -40);
        ctx.lineTo(24, -4);
        ctx.lineTo(0, 42);
        ctx.lineTo(-24, -4);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Inner crystal facet sheen
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.beginPath();
        ctx.moveTo(0, -40);
        ctx.lineTo(10, -4);
        ctx.lineTo(0, 42);
        ctx.lineTo(-6, -4);
        ctx.closePath();
        ctx.fill();

        // Mutation visual overlays
        if (mut) {
          if (mut.id === 'SHINY') {
            for (let s = 0; s < 5; s++) {
              const sa = t * 1.4 + s * 1.25;
              const sx = Math.cos(sa) * 44;
              const sy = Math.sin(sa * 1.2) * 34;
              const sc = 4 + Math.sin(t * 7 + s) * 3;
              ctx.fillStyle = '#fef08a';
              ctx.beginPath();
              ctx.moveTo(sx, sy - sc);
              ctx.lineTo(sx + sc * 0.3, sy);
              ctx.lineTo(sx, sy + sc);
              ctx.lineTo(sx - sc * 0.3, sy);
              ctx.closePath();
              ctx.fill();
            }
          } else if (mut.id === 'GLITCHED') {
            if (Math.sin(t * 28) > 0.3) {
              ctx.strokeStyle = 'rgba(34,211,238,0.8)';
              ctx.lineWidth = 2;
              ctx.strokeRect(-32 + Math.sin(t * 50) * 6, -16, 64, 9);
              ctx.strokeStyle = 'rgba(244,63,94,0.8)';
              ctx.strokeRect(-28 - Math.sin(t * 42) * 6, 8, 56, 7);
            }
          } else if (mut.id === 'CELESTIAL') {
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.ellipse(0, -48, 28, 7, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
        ctx.restore();
        ctx.restore();

        // Cinematic Cutscene overlay for 1/500+ pulls
        if (cutscene) {
          const p = cutscene.timer / cutscene.dur;
          const alpha = p < 0.7 ? 0.86 : (1 - p) / 0.3 * 0.86;
          ctx.save();
          ctx.fillStyle = `rgba(4,5,12,${alpha})`;
          ctx.fillRect(0, 0, w, h);

          ctx.translate(cx, cy);
          const starScale = p < 0.35 ? p / 0.35 : 1 + (p - 0.35) * 0.6;
          for (const stp of cutscene.stars) {
            const d = stp.dist * starScale;
            ctx.fillStyle = cutscene.aura.col;
            ctx.globalAlpha = Math.max(0, 1 - p * 0.9);
            ctx.beginPath();
            ctx.arc(Math.cos(stp.a) * d, Math.sin(stp.a) * d, stp.sz, 0, Math.PI * 2);
            ctx.fill();
          }

          // Expanding starburst flash
          const rad = 25 + p * Math.max(w, h) * 0.55;
          ctx.strokeStyle = cutscene.aura.col;
          ctx.globalAlpha = Math.max(0, 1 - p);
          ctx.lineWidth = 6 * (1 - p);
          ctx.beginPath();
          ctx.arc(0, 0, rad, 0, Math.PI * 2);
          ctx.stroke();

          ctx.globalAlpha = Math.min(1, p * 3.5) * (p > 0.8 ? (1 - p) * 5 : 1);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = '900 13px sans-serif';
          ctx.fillStyle = cutscene.aura.col2;
          ctx.fillText(`★ ${cutscene.aura.tier.toUpperCase()} PULL · 1 IN ${cutscene.effOdds.toLocaleString()} ★`, 0, -28);
          ctx.font = '700 34px Georgia, serif';
          ctx.fillStyle = '#ffffff';
          ctx.shadowColor = cutscene.aura.col;
          ctx.shadowBlur = 24;
          ctx.fillText(cutscene.aura.name, 0, 8);
          if (cutscene.mut) {
            ctx.font = '800 15px sans-serif';
            ctx.fillStyle = cutscene.mut.col;
            ctx.fillText(`[ ${cutscene.mut.label} ${cutscene.mut.mult}x ]`, 0, 42);
          }
          ctx.restore();
        }
      }

      let alive = true;
      let raf = 0;
      let lastT = performance.now();

      function frame(now) {
        if (!alive) return;
        const dtMs = Math.min(50, now - lastT);
        const dt = dtMs / 1000;
        lastT = now;
        const t = now / 1000;

        if (rollAnim > 0) rollAnim = Math.max(0, rollAnim - dt * 4.5);
        weatherLeft -= dt;
        if (weatherLeft <= 0) {
          const r = Math.random();
          weather = r < 0.45 ? WEATHERS[0] : r < 0.75 ? WEATHERS[1] : r < 0.92 ? WEATHERS[2] : WEATHERS[3];
          weatherLeft = weather.id === 'clear' ? 24 : 20;
          if (weather.id !== 'clear') {
            feedEl.textContent = `Weather shifted: ${weather.label} active!`;
          }
          updateHUD();
        }
        if (cutscene) {
          cutscene.timer += dt;
          if (cutscene.timer >= cutscene.dur) cutscene = null;
        }
        juice.step(dtMs);

        ctx.save();
        juice.applyCamera(ctx);
        drawAuraShowcase(t, activeAura, activeMut);
        juice.drawFX(ctx, cv.w, cv.h);
        ctx.restore();

        raf = requestAnimationFrame(frame);
      }

      updateHUD();
      raf = requestAnimationFrame(frame);

      return () => {
        alive = false;
        cancelAnimationFrame(raf);
        if (autoTimer) clearInterval(autoTimer);
        window.removeEventListener('keydown', onKey);
        cv.destroy();
      };
    },
  });

  /* ========================================================================
     12. TYPEFALL STRIKE — Starlight City Defense, 4 Enemy Classes & EMP
     ======================================================================== */
  REG('offline-typefall', {
    title: 'TypeFall Strike',
    sub: 'Starlight city defense & boss waves',
    group: 'arcade',
    accent: '#38bdf8',
    surface: 'dark',
    mount(api) {
      const SCOUT_WORDS = [
        'ION', 'ARC', 'HEX', 'RAY', 'ORB', 'JET', 'ZAP', 'VEX', 'LUX', 'BIT',
        'RIFT', 'STAR', 'NEON', 'VOID', 'GLOW', 'WAVE', 'BOLT', 'FLUX', 'NOVA',
        'CORE', 'GRID', 'WARP', 'SYNC', 'BYTE', 'DATA', 'AERO', 'ECHO', 'HALO',
      ];
      const CRUISER_WORDS = [
        'PLASMA', 'VORTEX', 'NEBULA', 'PHOTON', 'VECTOR', 'CYBORG', 'PRISM',
        'QUASAR', 'STELLAR', 'ECLIPSE', 'HORIZON', 'REACTOR', 'CITADEL', 'ORBITAL',
        'QUANTUM', 'SOLARIS', 'SPECTRUM', 'GRAVITY', 'PULSAR', 'SYNAPSE',
      ];
      const SPLITTER_WORDS = [
        'SPLIT', 'CLONE', 'SHARD', 'TWINS', 'PHASE', 'PRISM', 'NEXUS', 'FRACT', 'SPARK', 'DRIFT',
      ];
      const MINI_WORDS = ['BIT', 'DOT', 'ARC', 'ZAP', 'ORB', 'ION', 'HEX', 'LUX', 'JET', 'RAY'];
      const BOSS_WORDS = [
        'DREADNOUGHT', 'SINGULARITY', 'ANNIHILATOR', 'OVERDRIVE', 'HYPERNOVA',
        'STARBREAKER', 'OMEGACORE', 'CATACLYSM', 'SOVEREIGN', 'LEVIATHAN',
      ];
      const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

      let save = api.loadSave({ bestWave: 1, bestWpm: 0 });
      const cfg = api.setSettings([
        { key: 'difficulty', label: 'Difficulty', sub: 'Word pace & wave scaling', type: 'select', default: 'classic', options: [
          { value: 'chill', label: 'Chill' },
          { value: 'classic', label: 'Classic' },
          { value: 'blitz', label: 'Blitz' },
        ]},
        { key: 'fallSpeed', label: 'Fall Speed', sub: 'Enemy descent speed', type: 'select', default: '1', options: [
          { value: '0.8', label: '0.8x' },
          { value: '1', label: '1.0x' },
          { value: '1.25', label: '1.25x' },
        ]},
        { key: 'shields', label: 'City Shields', sub: 'Starting dome HP', type: 'select', default: '5', options: [
          { value: '3', label: '3 Shields' },
          { value: '5', label: '5 Shields' },
          { value: '7', label: '7 Shields' },
        ]},
        { key: 'hintKey', label: 'Next-Key Highlight', sub: 'Glow the next letter key', type: 'toggle', default: true },
      ], (next, key) => {
        if (key === 'hintKey') rebuildDeck();
        if (key === 'shields') reset();
      });
      const getSpeedMult = () => (Number(cfg.fallSpeed) || 1) * (cfg.difficulty === 'chill' ? 0.78 : cfg.difficulty === 'blitz' ? 1.24 : 1);

      const wrap = document.createElement('div');
      wrap.style.cssText = 'width:100%;height:100%;display:flex;flex-direction:column;background:#070914;';

      const skyBox = document.createElement('div');
      skyBox.style.cssText = 'position:relative;flex:1;min-height:0;overflow:hidden;';

      const empBarWrap = document.createElement('div');
      empBarWrap.style.cssText = 'display:flex;align-items:center;gap:8px;padding:7px 12px;background:rgba(10,13,24,0.96);border-top:1px solid rgba(56,189,248,0.18);flex-shrink:0;';
      empBarWrap.innerHTML = `
        <div style="flex:1;display:flex;flex-direction:column;gap:3px;">
          <div style="display:flex;justify-content:space-between;font-size:10.5px;font-weight:700;letter-spacing:0.08em;color:rgba(255,255,255,0.68);">
            <span id="tf-wave-lbl">WAVE 1 · COMBO x1</span>
            <span id="tf-wpm-lbl">0 WPM</span>
          </div>
          <div style="height:6px;border-radius:999px;background:rgba(255,255,255,0.1);overflow:hidden;">
            <div id="tf-emp-fill" style="height:100%;width:0%;background:linear-gradient(90deg,#38bdf8,#a855f7);transition:width 0.14s ease;"></div>
          </div>
        </div>
        <button type="button" id="tf-emp-btn" style="appearance:none;border:1px solid rgba(168,85,247,0.4);background:rgba(168,85,247,0.14);color:rgba(255,255,255,0.45);border-radius:12px;padding:8px 13px;font-size:11.5px;font-weight:800;letter-spacing:0.08em;cursor:pointer;flex-shrink:0;transition:transform 0.12s,box-shadow 0.2s;">EMP 0%</button>
      `;

      const deck = document.createElement('div');
      deck.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:8px 12px 11px;background:rgba(9,11,20,0.98);flex-shrink:0;';

      wrap.appendChild(skyBox);
      wrap.appendChild(empBarWrap);
      wrap.appendChild(deck);
      api.stage.appendChild(wrap);

      const waveLbl = empBarWrap.querySelector('#tf-wave-lbl');
      const wpmLbl = empBarWrap.querySelector('#tf-wpm-lbl');
      const empFill = empBarWrap.querySelector('#tf-emp-fill');
      const empBtn = empBarWrap.querySelector('#tf-emp-btn');

      const canvas = document.createElement('canvas');
      canvas.className = 'arc-canvas';
      skyBox.appendChild(canvas);
      const ctx = canvas.getContext('2d');
      const juice = api.juice;

      let w = 320;
      let h = 360;
      function syncSkySize() {
        const r = skyBox.getBoundingClientRect();
        w = Math.max(120, Math.floor(r.width));
        h = Math.max(140, Math.floor(r.height));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      syncSkySize();
      const ro = new ResizeObserver(syncSkySize);
      ro.observe(skyBox);

      // Parallax stars & city buildings
      const stars = [];
      for (let i = 0; i < 65; i++) {
        stars.push({
          x: Math.random(),
          y: Math.random() * 0.85,
          layer: i % 3,
          sz: 0.9 + (i % 3) * 0.7,
          tw: Math.random() * Math.PI * 2,
        });
      }
      const skyline = [];
      for (let i = 0; i < 16; i++) {
        skyline.push({
          bw: 0.05 + Math.random() * 0.055,
          bh: 24 + Math.random() * 44,
          lit: Math.random() > 0.35,
          hue: i % 2 === 0 ? '#38bdf8' : '#a855f7',
        });
      }

      let enemies = [];
      let bolts = [];
      let shockwaves = [];
      let lockedEnemy = null;
      let score = 0;
      let wave = 1;
      let killsInWave = 0;
      let killsNeeded = 6;
      let combo = 0;
      let shieldHp = 4;
      let shieldHitFlash = 0;
      let empCharge = 0; // 0..100
      let over = false;
      let spawnT = 0;
      let turretAngle = -Math.PI / 2;
      let turretRecoil = 0;
      let waveBanner = { text: 'WAVE 1', sub: 'DEFEND STARLIGHT CITY', life: 1.6 };
      let startTime = performance.now();
      let charsTyped = 0;
      let keyButtons = [];

      function pickUniqueWord(list) {
        const used = new Set(enemies.map((e) => e.text));
        for (let t = 0; t < 20; t++) {
          const cand = list[Math.floor(Math.random() * list.length)];
          if (!used.has(cand)) return cand;
        }
        return list[Math.floor(Math.random() * list.length)];
      }

      function getTargetEnemy() {
        if (lockedEnemy && enemies.includes(lockedEnemy)) return lockedEnemy;
        lockedEnemy = null;
        if (!enemies.length) return null;
        // Prioritize lowest (closest to city) enemy
        let best = enemies[0];
        for (const e of enemies) {
          if (e.y > best.y) best = e;
        }
        return best;
      }

      function updateMetaHUD() {
        const elapsedMin = Math.max(0.08, (performance.now() - startTime) / 60000);
        const wpm = Math.round((charsTyped / 5) / elapsedMin);
        if (wpm > save.bestWpm && charsTyped >= 20) {
          save.bestWpm = wpm;
          api.writeSave(save);
        }
        const mult = 1 + Math.min(7, Math.floor(combo / 4));
        waveLbl.textContent = `WAVE ${wave} · COMBO x${mult}${combo >= 3 ? ` (${combo})` : ''}`;
        wpmLbl.textContent = `${wpm} WPM`;
        empFill.style.width = `${Math.min(100, empCharge)}%`;
        const ready = empCharge >= 100;
        empBtn.textContent = ready ? '⚡ EMP READY' : `EMP ${Math.floor(empCharge)}%`;
        empBtn.style.background = ready ? 'linear-gradient(135deg,#38bdf8,#a855f7)' : 'rgba(168,85,247,0.14)';
        empBtn.style.color = ready ? '#ffffff' : 'rgba(255,255,255,0.45)';
        empBtn.style.boxShadow = ready ? '0 0 18px rgba(56,189,248,0.65)' : 'none';
      }

      function rebuildDeck() {
        deck.innerHTML = '';
        keyButtons = [];
        const target = getTargetEnemy();
        const needed = target ? target.text[target.idx] : 'A';
        const choices = [needed];

        // Add next letter of target & first letters of other enemies for smart thumb flow
        if (target && target.idx + 1 < target.text.length) {
          const nxt = target.text[target.idx + 1];
          if (!choices.includes(nxt)) choices.push(nxt);
        }
        for (const e of enemies) {
          if (choices.length >= 4) break;
          const ch = e.text[e.idx];
          if (ch && !choices.includes(ch)) choices.push(ch);
        }
        while (choices.length < 6) {
          const ch = ALPHA[Math.floor(Math.random() * ALPHA.length)];
          if (!choices.includes(ch)) choices.push(ch);
        }
        // Fisher-Yates shuffle
        for (let i = choices.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [choices[i], choices[j]] = [choices[j], choices[i]];
        }

        for (const ch of choices) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.textContent = ch;
          btn.dataset.ch = ch;
          const isHint = cfg.hintKey && ch === needed;
          btn.style.cssText =
            `appearance:none;padding:13px 0;border-radius:14px;border:1px solid ${isHint ? 'rgba(56,189,248,0.68)' : 'rgba(56,189,248,0.22)'};background:${isHint ? 'linear-gradient(180deg,rgba(56,189,248,0.24),rgba(56,189,248,0.1))' : 'linear-gradient(180deg,rgba(255,255,255,0.11),rgba(255,255,255,0.05))'};color:#f4f3ef;font-size:20px;font-weight:800;cursor:pointer;box-shadow:${isHint ? '0 4px 0 rgba(0,0,0,0.45),0 0 14px rgba(56,189,248,0.28)' : '0 4px 0 rgba(0,0,0,0.45)'};transition:transform 0.08s ease,background-color 0.1s ease,border-color 0.1s ease;`;
          btn.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            btn.style.transform = 'scale(0.91)';
            setTimeout(() => { btn.style.transform = 'scale(1)'; }, 95);
            pressLetter(ch, btn);
          });
          deck.appendChild(btn);
          keyButtons.push(btn);
        }
      }

      function spawnBoss() {
        const phases = 3 + Math.min(2, Math.floor(wave / 10));
        const words = [];
        for (let i = 0; i < phases; i++) {
          words.push(BOSS_WORDS[(wave + i * 3 + Math.floor(Math.random() * 4)) % BOSS_WORDS.length]);
        }
        enemies.push({
          kind: 'boss',
          text: words[0],
          queue: words.slice(1),
          totalPhases: phases,
          phaseIdx: 0,
          idx: 0,
          x: w / 2,
          y: -38,
          vx: 26,
          spd: 14 + Math.min(10, wave * 0.4),
          col: '#f43f5e',
          hitFlash: 0,
        });
        waveBanner = { text: `BOSS WAVE ${wave}`, sub: 'DREADNOUGHT DETECTED!', life: 2.1 };
        api.sfx.playInstrument(43, { patch: 'bass', dur: 0.6, vol: 0.24 });
        api.sfx.playInstrument(40, { patch: 'bass', when: api.sfx.now() + 0.2, dur: 0.7, vol: 0.24 });
        rebuildDeck();
      }

      function spawnEnemy() {
        if (wave % 5 === 0) {
          if (!enemies.some((e) => e.kind === 'boss')) spawnBoss();
          return;
        }
        const roll = Math.random();
        let kind = 'scout';
        let list = SCOUT_WORDS;
        let col = '#38bdf8';
        let spd = 24 + wave * 1.9;

        if (wave >= 2 && enemies.length >= 2 && roll > 0.88 && !enemies.some((e) => e.kind === 'emp')) {
          kind = 'emp';
          list = SCOUT_WORDS;
          col = '#facc15';
          spd = 26 + wave * 1.6;
        } else if (wave >= 3 && roll < 0.22) {
          kind = 'splitter';
          list = SPLITTER_WORDS;
          col = '#c084fc';
          spd = 21 + wave * 1.6;
        } else if (wave >= 2 && roll < 0.50) {
          kind = 'cruiser';
          list = CRUISER_WORDS;
          col = '#fb923c';
          spd = 17 + wave * 1.4;
        }

        const text = pickUniqueWord(list);
        const margin = Math.min(w * 0.28, Math.max(58, text.length * 10 + 18));
        enemies.push({
          kind,
          text,
          idx: 0,
          x: margin + Math.random() * Math.max(20, w - margin * 2),
          y: -24,
          vx: (Math.random() - 0.5) * (kind === 'scout' ? 14 : 6),
          spd,
          col,
          hitFlash: 0,
        });
        rebuildDeck();
      }

      function advanceWave() {
        wave++;
        killsInWave = 0;
        killsNeeded = wave % 5 === 0 ? 1 : 5 + Math.min(8, Math.floor(wave * 1.1));
        if (wave > save.bestWave) {
          save.bestWave = wave;
          api.writeSave(save);
        }
        waveBanner = {
          text: wave % 5 === 0 ? `WARNING · WAVE ${wave}` : `WAVE ${wave}`,
          sub: wave % 5 === 0 ? 'DREADNOUGHT INBOUND' : 'HOSTILES ACCELERATING',
          life: 1.8,
        };
        api.sfx.fanfare(0);
      }

      function destroyEnemy(e, fromEmp = false) {
        const mult = 1 + Math.min(7, Math.floor(combo / 4));
        const pts = (e.kind === 'boss' ? 300 : e.kind === 'emp' ? 120 : e.kind === 'cruiser' ? 90 : e.kind === 'splitter' ? 70 : 40) * mult;
        score += pts;
        api.setScore(score, String(score));
        empCharge = Math.min(100, empCharge + (fromEmp ? 0 : 12));

        juice.burst(e.x, e.y, [e.col, '#ffffff', '#facc15'], e.kind === 'boss' ? 46 : 20, {
          speed: e.kind === 'boss' ? 8 : 5.4,
          grav: 0.08,
          shape: 'rect',
        });
        juice.popup(e.x, e.y - 12, e.kind === 'emp' ? `GOLDEN EMP! +${pts}` : `+${pts}`, e.col, e.kind === 'boss' ? 24 : 16);

        if (e.kind === 'boss') {
          if (shieldHp < 5) {
            shieldHp++;
            juice.popup(w / 2, h - 76, '+1 CITY SHIELD REPAIRED!', '#4ade80', 16);
          }
          juice.shake(14, 0.88);
          juice.hitstop(80);
          juice.flash('#f43f5e', 0.35);
          api.sfx.explosion(true);
          api.sfx.fanfare(2);
        } else {
          juice.shake(e.kind === 'cruiser' ? 6 : 3.5, 0.84);
          api.sfx.explosion(e.kind === 'cruiser');
        }

        enemies = enemies.filter((x) => x !== e);
        if (lockedEnemy === e) lockedEnemy = null;

        // ⚡ Chain Lightning Arc on 6+ combo kills: zaps 2 letters off the lowest remaining ship!
        if (!fromEmp && combo >= 6 && enemies.length > 0) {
          const arcTarget = [...enemies].sort((a, b) => b.y - a.y)[0];
          if (arcTarget && arcTarget.idx < arcTarget.text.length - 1) {
            const zapCount = Math.min(2, arcTarget.text.length - 1 - arcTarget.idx);
            arcTarget.idx += zapCount;
            arcTarget.hitFlash = 1;
            bolts.push({ x1: e.x, y1: e.y, x2: arcTarget.x, y2: arcTarget.y, col: '#fde047', life: 1.2 });
            juice.burst(arcTarget.x, arcTarget.y, ['#fde047', '#38bdf8', '#ffffff'], 12, { speed: 4.5 });
            juice.popup(arcTarget.x, arcTarget.y - 16, `⚡ CHAIN -${zapCount}!`, '#fde047', 14);
          }
        }

        if (e.kind === 'emp' && !fromEmp) {
          empCharge = 100;
          fireEMP();
          return;
        }

        // Splitter Drone splits into 2 short mini-drones (unless EMP vaporized it!)
        if (e.kind === 'splitter' && !fromEmp) {
          [-1, 1].forEach((dir) => {
            enemies.push({
              kind: 'mini',
              text: pickUniqueWord(MINI_WORDS),
              idx: 0,
              x: clamp(e.x + dir * 48, 42, w - 42),
              y: Math.max(20, e.y - 10),
              vx: dir * 20,
              spd: 30 + wave * 1.8,
              col: '#e879f9',
              hitFlash: 0,
            });
          });
          juice.popup(e.x, e.y + 14, 'SPLIT!', '#e879f9', 13);
        } else {
          killsInWave++;
          if (killsInWave >= killsNeeded && !enemies.some((x) => x.kind === 'boss')) {
            advanceWave();
          }
        }
      }

      function fireEMP() {
        if (over || empCharge < 100) return;
        empCharge = 0;
        juice.shake(15, 0.88);
        juice.hitstop(75);
        juice.flash('#38bdf8', 0.45);
        api.sfx.explosion(true);
        api.sfx.playInstrument(84, { patch: 'synth', dur: 0.55, vol: 0.22 });
        shockwaves.push({ x: w / 2, y: h - 38, r: 10, maxR: Math.max(w, h) * 1.15, life: 1 });

        const snapshot = [...enemies];
        for (const e of snapshot) {
          if (e.kind === 'boss') {
            // Chunk one full boss phase!
            if (e.queue.length > 0) {
              e.text = e.queue.shift();
              e.idx = 0;
              e.phaseIdx++;
              e.hitFlash = 1;
              juice.popup(e.x, e.y, 'ARMOR SHATTERED!', '#38bdf8', 18);
            } else {
              destroyEnemy(e, true);
            }
          } else {
            destroyEnemy(e, true);
          }
        }
        if (!enemies.length) spawnEnemy();
        rebuildDeck();
        updateMetaHUD();
      }
      empBtn.addEventListener('click', fireEMP);

      function pressLetter(ch, btnEl) {
        if (over) { reset(); return; }
        const upper = ch.toUpperCase();
        let target = lockedEnemy && enemies.includes(lockedEnemy) ? lockedEnemy : null;

        // If no locked enemy, allow keyboard to lock onto any enemy starting with this letter (preferring lowest)
        if (!target) {
          const matches = enemies.filter((e) => e.text[e.idx] === upper).sort((a, b) => b.y - a.y);
          if (matches.length) target = matches[0];
          else target = getTargetEnemy();
        }
        if (!target) return;

        if (target.text[target.idx] === upper) {
          lockedEnemy = target;
          target.idx++;
          target.hitFlash = 1;
          charsTyped++;
          combo++;
          empCharge = Math.min(100, empCharge + 3.5);
          turretRecoil = 1;
          const tx = w / 2;
          const ty = h - 38;
          turretAngle = Math.atan2(target.y - ty, target.x - tx);
          bolts.push({ x1: tx, y1: ty, x2: target.x, y2: target.y, col: target.col, life: 1 });
          juice.burst(target.x, target.y, [target.col, '#ffffff'], 6, { speed: 3.6, grav: 0.02, size: 2.8 });
          api.sfx.laserPew(0.95 + Math.min(0.6, combo * 0.04), clamp((target.x / w - 0.5) * 1.4, -0.8, 0.8));

          if (btnEl) {
            btnEl.style.borderColor = '#4ade80';
            btnEl.style.background = 'rgba(74,222,128,0.28)';
          }

          if (target.idx >= target.text.length) {
            if (target.kind === 'boss' && target.queue.length > 0) {
              target.text = target.queue.shift();
              target.idx = 0;
              target.phaseIdx++;
              score += 100;
              api.setScore(score, String(score));
              juice.shake(8, 0.86);
              juice.burst(target.x, target.y, ['#f43f5e', '#fde047', '#ffffff'], 24, { speed: 6 });
              juice.popup(target.x, target.y - 20, 'PHASE BREAK!', '#fde047', 17);
              api.sfx.explosion(false);
            } else {
              destroyEnemy(target, false);
              if (!enemies.length) spawnEnemy();
            }
          }
          rebuildDeck();
          updateMetaHUD();
        } else {
          combo = 0;
          api.sfx.fail();
          juice.shake(4, 0.8);
          if (btnEl) {
            btnEl.style.borderColor = '#f43f5e';
            btnEl.style.background = 'rgba(244,63,94,0.28)';
          }
          updateMetaHUD();
        }
      }

      function onKey(e) {
        if (e.code === 'Space' || e.key === 'Enter') {
          if (over) { reset(); return; }
          if (empCharge >= 100) { e.preventDefault(); fireEMP(); }
          return;
        }
        if (/^[a-zA-Z]$/.test(e.key)) {
          const ch = e.key.toUpperCase();
          const btn = keyButtons.find((b) => b.dataset.ch === ch);
          pressLetter(ch, btn);
        }
      }
      window.addEventListener('keydown', onKey);

      function reset() {
        enemies = [];
        bolts = [];
        shockwaves = [];
        lockedEnemy = null;
        score = 0;
        wave = 1;
        killsInWave = 0;
        killsNeeded = 6;
        combo = 0;
        shieldHp = Number(cfg.shields) || 5;
        shieldHitFlash = 0;
        empCharge = 0;
        over = false;
        spawnT = 0;
        charsTyped = 0;
        startTime = performance.now();
        waveBanner = { text: 'WAVE 1', sub: 'DEFEND STARLIGHT CITY', life: 1.6 };
        api.setScore(0, '0');
        spawnEnemy();
        updateMetaHUD();
      }
      api.onReset(reset);
      reset();

      let alive = true;
      let raf = 0;
      let lastT = performance.now();

      function drawShip(e, isTarget, t) {
        ctx.save();
        ctx.translate(e.x, e.y);
        const col = e.hitFlash > 0.1 ? '#ffffff' : e.col;

        if (e.kind === 'boss') {
          // Boss Dreadnought hull
          ctx.fillStyle = '#1f162a';
          ctx.strokeStyle = col;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(0, 26);
          ctx.lineTo(54, 6);
          ctx.lineTo(66, -18);
          ctx.lineTo(24, -26);
          ctx.lineTo(-24, -26);
          ctx.lineTo(-66, -18);
          ctx.lineTo(-54, 6);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Glowing reactor core
          ctx.fillStyle = '#f43f5e';
          ctx.shadowColor = '#f43f5e';
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.arc(0, -4, 10 + Math.sin(t * 8) * 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;

          // Boss multi-phase HP bar
          const remPhases = e.totalPhases - e.phaseIdx;
          const phaseFrac = 1 - e.idx / Math.max(1, e.text.length);
          const hpFrac = clamp((remPhases - 1 + phaseFrac) / e.totalPhases, 0, 1);
          ctx.fillStyle = 'rgba(0,0,0,0.65)';
          ctx.fillRect(-52, -38, 104, 7);
          ctx.fillStyle = '#f43f5e';
          ctx.fillRect(-52, -38, 104 * hpFrac, 7);
        } else if (e.kind === 'cruiser') {
          // Armored Cruiser
          ctx.fillStyle = '#1d1c2b';
          ctx.strokeStyle = col;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, 18);
          ctx.lineTo(28, 2);
          ctx.lineTo(22, -16);
          ctx.lineTo(-22, -16);
          ctx.lineTo(-28, 2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Glowing shield bar
          const frac = 1 - e.idx / Math.max(1, e.text.length);
          ctx.fillStyle = 'rgba(0,0,0,0.6)';
          ctx.fillRect(-24, -24, 48, 4.5);
          ctx.fillStyle = '#fbbf24';
          ctx.fillRect(-24, -24, 48 * frac, 4.5);
        } else if (e.kind === 'splitter') {
          // Hexagonal Splitter Drone
          ctx.rotate(t * 1.4);
          ctx.fillStyle = 'rgba(192,132,252,0.22)';
          ctx.strokeStyle = col;
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            const px = Math.cos(a) * 16;
            const py = Math.sin(a) * 16;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          // Scout / Mini / Golden EMP Dart
          const sz = e.kind === 'mini' ? 10 : e.kind === 'emp' ? 16 : 14;
          ctx.fillStyle = rgba(e.col, e.kind === 'emp' ? 0.36 : 0.28);
          ctx.strokeStyle = col;
          ctx.lineWidth = e.kind === 'emp' ? 2.4 : 1.8;
          ctx.beginPath();
          ctx.moveTo(0, sz);
          ctx.lineTo(sz * 0.85, -sz * 0.7);
          ctx.lineTo(0, -sz * 0.3);
          ctx.lineTo(-sz * 0.85, -sz * 0.7);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();

        // Word nameplate pill below ship
        const done = e.text.slice(0, e.idx);
        const next = e.text.slice(e.idx, e.idx + 1);
        const rest = e.text.slice(e.idx + 1);
        ctx.font = e.kind === 'boss' ? '900 17px ui-monospace, SFMono-Regular, monospace' : '800 15px ui-monospace, SFMono-Regular, monospace';
        const totalW = ctx.measureText(e.text).width;
        const bw = totalW + 22;
        const by = e.y + (e.kind === 'boss' ? 40 : 25);

        ctx.fillStyle = isTarget ? 'rgba(14,22,42,0.94)' : 'rgba(10,12,22,0.78)';
        ctx.strokeStyle = isTarget ? '#38bdf8' : rgba(e.col, 0.45);
        ctx.lineWidth = isTarget ? 2 : 1;
        ctx.beginPath();
        ctx.roundRect(e.x - bw / 2, by - 13, bw, 26, 9);
        ctx.fill();
        ctx.stroke();

        let cx = e.x - totalW / 2;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#4ade80';
        ctx.fillText(done, cx, by);
        cx += ctx.measureText(done).width;
        ctx.fillStyle = '#facc15';
        ctx.fillText(next, cx, by);
        cx += ctx.measureText(next).width;
        ctx.fillStyle = '#f4f3ef';
        ctx.fillText(rest, cx, by);
      }

      function frame(now) {
        if (!alive) return;
        const dtMs = Math.min(50, now - lastT);
        const dt = dtMs / 1000;
        lastT = now;
        const t = now / 1000;
        const frozen = juice.step(dtMs);

        if (!over && !frozen) {
          spawnT += dt;
          const isBossWave = wave % 5 === 0;
          const maxOnScreen = isBossWave ? 1 : Math.min(5, 2 + Math.floor(wave / 2));
          const spawnCd = Math.max(1.35, 2.9 - wave * 0.09);
          if (spawnT >= spawnCd && enemies.length < maxOnScreen) {
            spawnT = 0;
            spawnEnemy();
          }

          if (turretRecoil > 0) turretRecoil = Math.max(0, turretRecoil - dt * 8);
          if (shieldHitFlash > 0) shieldHitFlash = Math.max(0, shieldHitFlash - dt * 3);
          if (waveBanner.life > 0) waveBanner.life -= dt;

          const cityY = h - 54;
          const spdMult = getSpeedMult();
          for (let i = enemies.length - 1; i >= 0; i--) {
            const e = enemies[i];
            e.y += e.spd * spdMult * dt;
            e.x += e.vx * dt;
            if (e.x < 46 || e.x > w - 46) {
              e.vx *= -1;
              e.x = clamp(e.x, 46, w - 46);
            }
            if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt * 6);

            if (e.y >= cityY) {
              const dmg = e.kind === 'boss' ? 2 : 1;
              enemies.splice(i, 1);
              if (lockedEnemy === e) lockedEnemy = null;
              shieldHp -= dmg;
              combo = 0;
              shieldHitFlash = 1;
              juice.shake(11, 0.86);
              juice.flash('#f43f5e', 0.32);
              juice.burst(e.x, cityY, ['#f43f5e', '#fb923c', '#ffffff'], 24, { speed: 6 });
              api.sfx.explosion(true);
              if (shieldHp <= 0) {
                over = true;
                api.sfx.fail();
              } else if (!enemies.length) {
                spawnEnemy();
              }
              rebuildDeck();
              updateMetaHUD();
            }
          }
        }

        // Render Sky
        ctx.save();
        juice.applyCamera(ctx);

        const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
        skyGrad.addColorStop(0, '#050712');
        skyGrad.addColorStop(0.55, '#0d1026');
        skyGrad.addColorStop(1, '#191432');
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, w, h);

        // Drifting nebula clouds
        const neb1 = ctx.createRadialGradient(w * (0.28 + Math.sin(t * 0.12) * 0.08), h * 0.28, 10, w * 0.3, h * 0.3, w * 0.55);
        neb1.addColorStop(0, 'rgba(56,189,248,0.14)');
        neb1.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = neb1;
        ctx.fillRect(0, 0, w, h);

        const neb2 = ctx.createRadialGradient(w * (0.74 + Math.cos(t * 0.1) * 0.08), h * 0.42, 10, w * 0.72, h * 0.42, w * 0.5);
        neb2.addColorStop(0, 'rgba(168,85,247,0.14)');
        neb2.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = neb2;
        ctx.fillRect(0, 0, w, h);

        // Parallax starfield
        for (const s of stars) {
          const sy = ((s.y + t * (0.008 + s.layer * 0.007)) % 0.88) * h;
          const sx = s.x * w;
          ctx.fillStyle = `rgba(226,232,240,${0.3 + 0.55 * Math.sin(t * 2.5 + s.tw)})`;
          ctx.fillRect(sx, sy, s.sz, s.sz);
        }

        // Neon Skyline silhouette at bottom
        let bx = 0;
        for (let i = 0; i < skyline.length; i++) {
          const b = skyline[i];
          const bw = Math.max(18, b.bw * w);
          const by = h - b.bh;
          ctx.fillStyle = '#0d1122';
          ctx.fillRect(bx, by, bw - 2, b.bh);
          ctx.fillStyle = rgba(b.hue, 0.25);
          ctx.fillRect(bx, by, bw - 2, 2);
          if (b.lit) {
            ctx.fillStyle = rgba(b.hue, 0.45);
            for (let wy = by + 7; wy < h - 8; wy += 9) {
              ctx.fillRect(bx + 4, wy, Math.max(3, bw - 10), 3);
            }
          }
          bx += bw;
        }

        // Energy Dome Shield Arc
        ctx.strokeStyle = shieldHitFlash > 0.1 ? `rgba(244,63,94,${0.4 + shieldHitFlash * 0.6})` : 'rgba(56,189,248,0.28)';
        ctx.lineWidth = shieldHitFlash > 0.1 ? 3 : 1.5;
        ctx.beginPath();
        ctx.ellipse(w / 2, h + 18, w * 0.56, 76, 0, Math.PI, Math.PI * 2);
        ctx.stroke();

        // EMP Shockwaves
        for (let i = shockwaves.length - 1; i >= 0; i--) {
          const sw = shockwaves[i];
          sw.r += 24;
          sw.life -= 0.04;
          if (sw.life <= 0) { shockwaves.splice(i, 1); continue; }
          ctx.strokeStyle = `rgba(56,189,248,${sw.life})`;
          ctx.lineWidth = 6 * sw.life;
          ctx.beginPath();
          ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Plasma Bolts
        for (let i = bolts.length - 1; i >= 0; i--) {
          const b = bolts[i];
          b.life -= 0.11;
          if (b.life <= 0) { bolts.splice(i, 1); continue; }
          ctx.save();
          ctx.strokeStyle = b.col;
          ctx.globalAlpha = b.life;
          ctx.lineWidth = 4 * b.life;
          ctx.shadowColor = b.col;
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.moveTo(b.x1, b.y1);
          ctx.lineTo(b.x2, b.y2);
          ctx.stroke();
          ctx.restore();
        }

        // Plasma Turret at bottom center
        const target = getTargetEnemy();
        if (target) {
          const desired = Math.atan2(target.y - (h - 36), target.x - w / 2);
          turretAngle += (desired - turretAngle) * 0.22;
        }
        ctx.save();
        ctx.translate(w / 2, h - 32);
        // Base dome
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 6, 20, Math.PI, 0);
        ctx.fill();
        ctx.stroke();
        // Rotating barrel
        ctx.rotate(turretAngle);
        const rec = turretRecoil * 5;
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(-rec, -4, 24, 8);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(16 - rec, -3, 8, 6);
        ctx.restore();

        // Draw Enemies
        for (const e of enemies) {
          drawShip(e, e === target, t);
        }

        // Shield integrity pips top-left
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = i < shieldHp ? '#38bdf8' : 'rgba(255,255,255,0.14)';
          ctx.beginPath();
          ctx.roundRect(12 + i * 22, 12, 17, 7, 3);
          ctx.fill();
        }

        // Wave banner
        if (waveBanner.life > 0 && !over) {
          const a = Math.min(1, waveBanner.life * 1.4);
          ctx.save();
          ctx.globalAlpha = a;
          ctx.textAlign = 'center';
          ctx.font = '900 22px sans-serif';
          ctx.fillStyle = wave % 5 === 0 ? '#f43f5e' : '#38bdf8';
          ctx.fillText(waveBanner.text, w / 2, h * 0.38);
          ctx.font = '700 11.5px sans-serif';
          ctx.fillStyle = 'rgba(255,255,255,0.8)';
          ctx.fillText(waveBanner.sub, w / 2, h * 0.38 + 22);
          ctx.restore();
        }

        juice.drawFX(ctx, w, h);

        if (over) {
          ctx.fillStyle = 'rgba(6,8,16,0.82)';
          ctx.fillRect(0, 0, w, h);
          ctx.textAlign = 'center';
          ctx.fillStyle = '#f43f5e';
          ctx.font = '900 13px sans-serif';
          ctx.fillText('CITY SHIELDS BREACHED', w / 2, h / 2 - 42);
          ctx.fillStyle = '#ffffff';
          ctx.font = '800 32px sans-serif';
          ctx.fillText(`Score ${score}`, w / 2, h / 2 - 8);
          ctx.fillStyle = '#7dd3fc';
          ctx.font = '700 13.5px sans-serif';
          ctx.fillText(`Reached Wave ${wave} · Best Wave ${save.bestWave}`, w / 2, h / 2 + 22);
          ctx.fillStyle = 'rgba(255,255,255,0.65)';
          ctx.font = '500 13px sans-serif';
          ctx.fillText('Tap any letter below to deploy again', w / 2, h / 2 + 52);
        }

        ctx.restore();
        raf = requestAnimationFrame(frame);
      }

      raf = requestAnimationFrame(frame);

      return () => {
        alive = false;
        cancelAnimationFrame(raf);
        window.removeEventListener('keydown', onKey);
        ro.disconnect();
      };
    },
  });

  /* ========================================================================
     13. VIPER ARENA — 60fps Sub-Cell Interpolated Cyber-Botanical Snake
     ======================================================================== */
  REG('offline-snake', {
    title: 'Viper Arena',
    sub: 'Silky 60fps, portals, powerups & skins',
    group: 'arcade',
    accent: '#4ade80',
    surface: 'dark',
    mount(api) {
      const SKINS = [
        { id: 'emerald', name: 'Emerald', head: '#bbf7d0', body1: '#4ade80', body2: '#15803d', glow: '#4ade80', reqScore: 0, reqApples: 0 },
        { id: 'cyan', name: 'Cyber Cyan', head: '#e0f2fe', body1: '#22d3ee', body2: '#2563eb', glow: '#38bdf8', reqScore: 10, reqApples: 15 },
        { id: 'magma', name: 'Magma', head: '#fef08a', body1: '#fb923c', body2: '#dc2626', glow: '#f97316', reqScore: 22, reqApples: 40 },
        { id: 'sakura', name: 'Sakura', head: '#fff1f2', body1: '#f9a8d4', body2: '#db2777', glow: '#f472b6', reqScore: 36, reqApples: 75 },
        { id: 'voidgold', name: 'Void Gold', head: '#fef08a', body1: '#facc15', body2: '#6b21a8', glow: '#facc15', reqScore: 55, reqApples: 130 },
      ];

      let save = api.loadSave({ bestScore: 0, totalApples: 0, skin: 'emerald' });
      const cfg = api.setSettings([
        { key: 'speed', label: 'Snake Speed', sub: 'Movement pace', type: 'select', default: 'classic', options: [
          { value: 'chill', label: 'Chill' },
          { value: 'classic', label: 'Classic' },
          { value: 'turbo', label: 'Turbo' },
        ]},
        { key: 'walls', label: 'Arena Walls', sub: 'Wrap edges or solid walls', type: 'select', default: 'mode', options: [
          { value: 'mode', label: 'By Mode' },
          { value: 'wrap', label: 'Always Wrap' },
          { value: 'solid', label: 'Always Solid' },
        ]},
        { key: 'powerups', label: 'Power-Up Orbs', sub: 'Spawn gold, magnet & ghost orbs', type: 'toggle', default: true },
        { key: 'haptics', label: 'Eat Haptics', sub: 'Vibrate on apple & portal', type: 'toggle', default: true },
      ]);
      const getSpeedMult = () => (cfg.speed === 'chill' ? 1.24 : cfg.speed === 'turbo' ? 0.78 : 1);
      const cv = api.createCanvas();
      const { canvas, ctx } = cv;
      const juice = api.juice;

      const COLS = 17;
      const ROWS = 22;

      // Floating Boost button & Skin selector modal
      const boostBtn = document.createElement('button');
      boostBtn.type = 'button';
      boostBtn.textContent = '⚡ BOOST';
      boostBtn.style.cssText =
        'position:absolute;right:14px;bottom:14px;z-index:6;appearance:none;border:1px solid rgba(74,222,128,0.45);background:rgba(12,24,18,0.78);color:#86efac;padding:10px 14px;border-radius:999px;font-size:12px;font-weight:800;letter-spacing:0.08em;backdrop-filter:blur(6px);cursor:pointer;touch-action:none;';
      api.stage.appendChild(boostBtn);

      const skinModal = document.createElement('div');
      skinModal.hidden = true;
      skinModal.style.cssText =
        'position:absolute;inset:0;z-index:12;background:rgba(7,12,10,0.9);backdrop-filter:blur(8px);display:flex;flex-direction:column;padding:16px;';
      api.stage.appendChild(skinModal);

      let mode = 'classic'; // 'classic' | 'portal' | 'hazard'
      let snake = [];
      let prevSnake = [];
      let dir = { x: 1, y: 0 };
      let turnQueue = [];
      let apples = []; // { x, y, kind: 'normal'|'gold'|'magnet'|'shrink'|'gem'|'crown', ttl }
      let rivals = []; // AI Rival Snakes: { body:[{x,y}], dir:{x,y}, col, glow, tick:0 }
      let rivalTimer = 5.5;
      let nextCrownAt = 10;
      let portals = []; // [{ a:{x,y}, b:{x,y}, col }]
      let hazards = []; // { x, y, warn }
      let score = 0;
      let over = false;
      let boosting = false;
      let magnetTimer = 0;
      let ghostTimer = 0;
      let eatChain = 0;
      let chainTimer = 0;
      let floorPulse = 0;
      let stepAcc = 0;
      let hazardTimer = 0;
      let powerupTimer = 0;
      let boardMetrics = { ox: 0, oy: 0, cell: 16, bw: 272, bh: 352 };

      const fireflies = [];
      for (let i = 0; i < 24; i++) {
        fireflies.push({ x: Math.random(), y: Math.random(), vx: (Math.random() - 0.5) * 0.03, vy: (Math.random() - 0.5) * 0.03, p: Math.random() * Math.PI * 2 });
      }

      function isSkinUnlocked(sk) {
        return save.bestScore >= sk.reqScore || save.totalApples >= sk.reqApples;
      }
      function getSkin() {
        return SKINS.find((s) => s.id === save.skin && isSkinUnlocked(s)) || SKINS[0];
      }

      function openSkins() {
        skinModal.hidden = false;
        skinModal.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
            <div>
              <div style="font-size:17px;font-weight:800;">Viper Skins</div>
              <div style="font-size:11.5px;color:rgba(255,255,255,0.6);">Best Score: ${save.bestScore} · Total Apples: ${save.totalApples}</div>
            </div>
            <button type="button" id="snk-sk-close" class="arc-icon-btn">&times;</button>
          </div>
          <div id="snk-sk-list" style="display:flex;flex-direction:column;gap:8px;overflow-y:auto;"></div>
        `;
        skinModal.querySelector('#snk-sk-close').addEventListener('click', () => {
          api.sfx.click();
          skinModal.hidden = true;
        });
        const list = skinModal.querySelector('#snk-sk-list');
        for (const sk of SKINS) {
          const unlocked = isSkinUnlocked(sk);
          const active = save.skin === sk.id;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.style.cssText = `appearance:none;display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border-radius:14px;border:1px solid ${
            active ? sk.glow : unlocked ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.08)'
          };background:${active ? rgba(sk.glow, 0.18) : 'rgba(255,255,255,0.05)'};color:#fff;cursor:${unlocked ? 'pointer' : 'default'};opacity:${unlocked ? 1 : 0.52};`;
          btn.innerHTML = `
            <div style="display:flex;align-items:center;gap:12px;">
              <span style="width:28px;height:14px;border-radius:999px;background:linear-gradient(90deg,${sk.body2},${sk.body1},${sk.head});box-shadow:0 0 10px ${sk.glow};"></span>
              <div style="text-align:left;">
                <div style="font-size:14px;font-weight:700;">${sk.name}</div>
                <div style="font-size:11px;color:rgba(255,255,255,0.6);">${unlocked ? (active ? 'Equipped' : 'Tap to equip') : `Unlock at Best ${sk.reqScore} or ${sk.reqApples} Apples`}</div>
              </div>
            </div>
            <span style="font-size:12px;font-weight:800;color:${unlocked ? sk.glow : '#94a3b8'};">${active ? '✓' : unlocked ? 'EQUIP' : 'LOCKED'}</span>
          `;
          if (unlocked) {
            btn.addEventListener('click', () => {
              save.skin = sk.id;
              api.writeSave(save);
              api.sfx.score(6, 'celesta');
              skinModal.hidden = true;
            });
          }
          list.appendChild(btn);
        }
      }

      function isCellFree(x, y) {
        if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return false;
        if (snake.some((s) => s.x === x && s.y === y)) return false;
        if (apples.some((a) => a.x === x && a.y === y)) return false;
        if (hazards.some((hz) => hz.x === x && hz.y === y)) return false;
        if (portals.some((p) => (p.a.x === x && p.a.y === y) || (p.b.x === x && p.b.y === y))) return false;
        return true;
      }

      function randomFreeCell(margin = 0) {
        for (let tries = 0; tries < 240; tries++) {
          const x = margin + Math.floor(Math.random() * (COLS - margin * 2));
          const y = margin + Math.floor(Math.random() * (ROWS - margin * 2));
          if (isCellFree(x, y)) return { x, y };
        }
        return null;
      }

      function spawnApple(kind = 'normal') {
        const pos = randomFreeCell(kind === 'normal' ? 0 : 1);
        if (!pos) return;
        apples.push({
          x: pos.x,
          y: pos.y,
          kind,
          ttl: kind === 'normal' ? Infinity : 14,
          born: performance.now(),
        });
      }

      function setupPortals() {
        portals = [];
        if (mode !== 'portal') return;
        const colors = ['#22d3ee', '#e879f9'];
        for (let i = 0; i < 2; i++) {
          const a = randomFreeCell(2);
          if (!a) break;
          portals.push({ a, b: { x: -99, y: -99 }, col: colors[i] });
          const b = randomFreeCell(2);
          if (b && Math.hypot(a.x - b.x, a.y - b.y) >= 5) {
            portals[portals.length - 1].b = b;
          } else {
            portals.pop();
          }
        }
      }

      function cellToScreen(gx, gy) {
        return {
          x: boardMetrics.ox + (gx + 0.5) * boardMetrics.cell,
          y: boardMetrics.oy + (gy + 0.5) * boardMetrics.cell,
        };
      }

      function reset() {
        snake = [
          { x: 8, y: 11 },
          { x: 7, y: 11 },
          { x: 6, y: 11 },
          { x: 5, y: 11 },
        ];
        prevSnake = snake.map((s) => ({ ...s }));
        dir = { x: 1, y: 0 };
        turnQueue = [];
        apples = [];
        rivals = [];
        rivalTimer = 5.5;
        nextCrownAt = 10;
        hazards = [];
        score = 0;
        over = false;
        boosting = false;
        magnetTimer = 0;
        ghostTimer = 0;
        eatChain = 0;
        chainTimer = 0;
        floorPulse = 0;
        stepAcc = 0;
        hazardTimer = 2.5;
        powerupTimer = 5;
        setupPortals();
        spawnApple('normal');
        if (mode === 'hazard') spawnApple('gem');
        api.setScore(0, '0');
      }

      function queueDir(dx, dy) {
        if (over) { reset(); return; }
        const ref = turnQueue.length ? turnQueue[turnQueue.length - 1] : dir;
        if (dx === ref.x && dy === ref.y) return;
        if (dx === -ref.x && dy === -ref.y) return;
        if (turnQueue.length < 2) turnQueue.push({ x: dx, y: dy });
      }

      // Swipe controls anywhere on canvas
      let touchStart = null;
      function onDown(e) {
        if (!skinModal.hidden) return;
        if (over) { reset(); return; }
        touchStart = { x: e.clientX, y: e.clientY };
      }
      function onMove(e) {
        if (!touchStart || !skinModal.hidden) return;
        const dx = e.clientX - touchStart.x;
        const dy = e.clientY - touchStart.y;
        if (Math.hypot(dx, dy) > 18) {
          if (Math.abs(dx) > Math.abs(dy)) queueDir(dx > 0 ? 1 : -1, 0);
          else queueDir(0, dy > 0 ? 1 : -1);
          touchStart = { x: e.clientX, y: e.clientY };
        }
      }
      function onUp() {
        touchStart = null;
      }
      canvas.addEventListener('pointerdown', onDown);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);

      function setBoost(on) {
        boosting = on;
        boostBtn.style.background = on ? '#4ade80' : 'rgba(12,24,18,0.78)';
        boostBtn.style.color = on ? '#05150c' : '#86efac';
        boostBtn.style.boxShadow = on ? '0 0 18px rgba(74,222,128,0.7)' : 'none';
      }
      boostBtn.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); setBoost(true); });
      const endBoost = () => { if (boosting) setBoost(false); };
      window.addEventListener('pointerup', endBoost);
      window.addEventListener('pointercancel', endBoost);

      function onKeyDown(e) {
        if (!skinModal.hidden) return;
        if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); queueDir(0, -1); }
        else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); queueDir(0, 1); }
        else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); queueDir(-1, 0); }
        else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); queueDir(1, 0); }
        else if (e.key === 'Shift' || e.code === 'Space') { e.preventDefault(); setBoost(true); }
      }
      function onKeyUp(e) {
        if (e.key === 'Shift' || e.code === 'Space') setBoost(false);
      }
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);

      api.setControls([
        { label: 'Classic', active: true, radioGroup: 'snk-m', onClick: () => { mode = 'classic'; reset(); } },
        { label: 'Portal Warp', color: '#22d3ee', radioGroup: 'snk-m', onClick: () => { mode = 'portal'; reset(); } },
        { label: 'Hazard Rush', color: '#f97316', radioGroup: 'snk-m', onClick: () => { mode = 'hazard'; reset(); } },
        { sep: true },
        { label: 'Skins', color: '#facc15', onClick: openSkins },
      ]);
      api.onReset(reset);
      reset();

      function stepSimulation() {
        prevSnake = snake.map((s) => ({ ...s }));
        if (turnQueue.length) dir = turnQueue.shift();

        let nx = snake[0].x + dir.x;
        let ny = snake[0].y + dir.y;
        let warped = false;

        // Check walls (Settings Always Wrap, Portal Warp, or Phase Ghost wraps harmlessly!)
        if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) {
          const canWrap = cfg.walls === 'wrap' || ghostTimer > 0 || (cfg.walls === 'mode' && mode === 'portal');
          if (canWrap) {
            nx = (nx + COLS) % COLS;
            ny = (ny + ROWS) % ROWS;
            warped = true;
          } else {
            triggerDeath();
            return;
          }
        }

        // Check paired wormhole portals
        if (mode === 'portal') {
          for (const p of portals) {
            if (nx === p.a.x && ny === p.a.y) {
              nx = p.b.x;
              ny = p.b.y;
              warped = true;
              const sp = cellToScreen(nx, ny);
              juice.burst(sp.x, sp.y, [p.col, '#ffffff'], 16, { speed: 4.5, grav: 0 });
              api.sfx.playInstrument(79, { patch: 'celesta', dur: 0.25, vol: 0.16 });
              break;
            } else if (nx === p.b.x && ny === p.b.y) {
              nx = p.a.x;
              ny = p.a.y;
              warped = true;
              const sp = cellToScreen(nx, ny);
              juice.burst(sp.x, sp.y, [p.col, '#ffffff'], 16, { speed: 4.5, grav: 0 });
              api.sfx.playInstrument(83, { patch: 'celesta', dur: 0.25, vol: 0.16 });
              break;
            }
          }
        }

        // Solid hazard collision (ignored in Phase Ghost mode!)
        if (ghostTimer <= 0 && hazards.some((hz) => hz.warn <= 0 && hz.x === nx && hz.y === ny)) {
          triggerDeath();
          return;
        }

        // Self collision (tail tip is safe unless growing; ignored in Phase Ghost mode!)
        const eatingIdx = apples.findIndex((a) => a.x === nx && a.y === ny);
        const bodyCheck = eatingIdx >= 0 ? snake : snake.slice(0, -1);
        if (ghostTimer <= 0 && bodyCheck.some((s) => s.x === nx && s.y === ny)) {
          triggerDeath();
          return;
        }
        // Check collision into any AI rival body
        if (ghostTimer <= 0 && rivals.some((rv) => rv.body.some((s) => s.x === nx && s.y === ny))) {
          triggerDeath();
          return;
        }

        snake.unshift({ x: nx, y: ny, warped });

        // Step AI Rival Snakes — cut across their path to make them crash into loot!
        for (let ri = rivals.length - 1; ri >= 0; ri--) {
          const rv = rivals[ri];
          rv.tick++;
          if (rv.tick % 2 !== 0) continue; // Rivals move slightly slower than player so you can outplay them!
          const head = rv.body[0];
          const target = apples[0] || { x: Math.floor(COLS / 2), y: Math.floor(ROWS / 2) };
          const cands = [
            { x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 },
          ].filter((d) => !(d.x === -rv.dir.x && d.y === -rv.dir.y));
          cands.sort((a, b) => {
            const da = Math.abs(head.x + a.x - target.x) + Math.abs(head.y + a.y - target.y);
            const db = Math.abs(head.x + b.x - target.x) + Math.abs(head.y + b.y - target.y);
            return da - db;
          });
          let chosen = null;
          for (const c of cands) {
            const rx = head.x + c.x, ry = head.y + c.y;
            if (rx < 0 || rx >= COLS || ry < 0 || ry >= ROWS) continue;
            if (rv.body.some((s) => s.x === rx && s.y === ry)) continue;
            if (hazards.some((hz) => hz.x === rx && hz.y === ry)) continue;
            chosen = c;
            break;
          }
          if (!chosen) { rivals.splice(ri, 1); continue; }
          rv.dir = chosen;
          const rnx = head.x + chosen.x, rny = head.y + chosen.y;
          // Did rival slam into player's body? TAKEDOWN LOOT EXPLOSION!
          if (snake.some((s) => s.x === rnx && s.y === rny)) {
            const sp = cellToScreen(rnx, rny);
            score += 12;
            save.totalApples += 4;
            if (score > save.bestScore) save.bestScore = score;
            api.writeSave(save);
            api.setScore(score, String(score));
            juice.shake(9, 0.86);
            juice.flash('#facc15', 0.28);
            juice.burst(sp.x, sp.y, [rv.col, '#facc15', '#ffffff'], 28, { speed: 6 });
            juice.popup(sp.x, sp.y - 14, 'RIVAL KO! +12', '#fde047', 17);
            api.sfx.explosion(false);
            api.sfx.fanfare(1);
            // Drop golden loot apple where rival died
            if (apples.length < 5) apples.push({ x: head.x, y: head.y, kind: 'gold', ttl: 12, born: performance.now() });
            rivals.splice(ri, 1);
            continue;
          }
          rv.body.unshift({ x: rnx, y: rny });
          if (rv.body.length > 6) rv.body.pop();
        }

        // Magnet orb pulls nearby apples 1 step closer
        if (magnetTimer > 0) {
          for (const a of apples) {
            const dist = Math.abs(a.x - nx) + Math.abs(a.y - ny);
            if (dist > 0 && dist <= 5) {
              const mx = a.x + Math.sign(nx - a.x);
              const my = a.y + Math.sign(ny - a.y);
              if (!hazards.some((hz) => hz.x === mx && hz.y === my) && !apples.some((o) => o !== a && o.x === mx && o.y === my)) {
                a.x = mx;
                a.y = my;
              }
            }
          }
        }

        const eatenIdx = apples.findIndex((a) => a.x === nx && a.y === ny);
        if (eatenIdx >= 0) {
          const item = apples.splice(eatenIdx, 1)[0];
          const sp = cellToScreen(nx, ny);
          floorPulse = 1;
          eatChain = chainTimer > 0 ? Math.min(4, eatChain + 1) : 1;
          chainTimer = 4.6;

          if (item.kind === 'normal') {
            score += eatChain;
            save.totalApples++;
            api.sfx.score(score, 'marimba');
            juice.burst(sp.x, sp.y, ['#f43f5e', '#fb7185', '#fef08a'], 12, { speed: 4, grav: 0.04 });
            if (eatChain >= 2) juice.popup(sp.x, sp.y - 12, `CHAIN x${eatChain}! +${eatChain}`, '#fde047', 14);
            spawnApple('normal');
          } else if (item.kind === 'gold') {
            const gPts = 3 * eatChain;
            score += gPts;
            save.totalApples += 3;
            api.sfx.fanfare(0);
            juice.burst(sp.x, sp.y, ['#facc15', '#fef08a', '#ffffff'], 24, { speed: 5.5, grav: 0.03 });
            juice.popup(sp.x, sp.y - 12, `+${gPts} GOLD!`, '#fde047', 16);
          } else if (item.kind === 'gem') {
            const dPts = 5 * eatChain;
            score += dPts;
            save.totalApples += 2;
            api.sfx.fanfare(1);
            juice.burst(sp.x, sp.y, ['#22d3ee', '#38bdf8', '#ffffff'], 26, { speed: 6, grav: 0.02, shape: 'rect' });
            juice.popup(sp.x, sp.y - 12, `+${dPts} GEM!`, '#7dd3fc', 17);
          } else if (item.kind === 'magnet') {
            magnetTimer = 8.5;
            score += eatChain;
            snake.pop();
            api.sfx.playInstrument(76, { patch: 'celesta', dur: 0.38, vol: 0.18 });
            juice.burst(sp.x, sp.y, ['#38bdf8', '#818cf8', '#ffffff'], 22, { speed: 5, shape: 'ring' });
            juice.popup(sp.x, sp.y - 12, 'MAGNET!', '#38bdf8', 16);
          } else if (item.kind === 'ghost') {
            ghostTimer = 6.0;
            score += 2 * eatChain;
            snake.pop();
            api.sfx.playInstrument(83, { patch: 'celesta', dur: 0.45, vol: 0.19 });
            juice.burst(sp.x, sp.y, ['#a5f3fc', '#67e8f9', '#ffffff'], 22, { speed: 5, shape: 'ring' });
            juice.popup(sp.x, sp.y - 12, 'PHASE GHOST 6s!', '#67e8f9', 16);
          } else if (item.kind === 'crown') {
            const cPts = 15;
            score += cPts;
            save.totalApples += 5;
            ghostTimer = Math.max(ghostTimer, 5.0);
            api.sfx.fanfare(2);
            juice.shake(8, 0.85);
            juice.flash('#fde047', 0.3);
            juice.burst(sp.x, sp.y, ['#fde047', '#f472b6', '#ffffff'], 34, { speed: 6.5, grav: 0.02 });
            juice.popup(sp.x, sp.y - 14, '👑 CROWN +15 & GHOST!', '#fde047', 17);
          } else if (item.kind === 'shrink') {
            score += eatChain;
            const trim = Math.min(4, Math.max(0, snake.length - 4));
            for (let k = 0; k < trim + 1; k++) snake.pop();
            prevSnake = prevSnake.slice(0, snake.length);
            api.sfx.playInstrument(69, { patch: 'rhodes', dur: 0.32, vol: 0.18 });
            juice.burst(sp.x, sp.y, ['#f472b6', '#c084fc', '#ffffff'], 20, { speed: 4.5 });
            juice.popup(sp.x, sp.y - 12, `SHRINK -${trim}!`, '#f9a8d4', 15);
          }

          if (score > save.bestScore) save.bestScore = score;
          api.writeSave(save);
          api.setScore(score, String(score));
        } else {
          snake.pop();
        }
      }

      function triggerDeath() {
        over = true;
        setBoost(false);
        const sp = cellToScreen(snake[0].x, snake[0].y);
        juice.shake(10, 0.85);
        juice.hitstop(65);
        juice.flash('#f43f5e', 0.28);
        juice.burst(sp.x, sp.y, [getSkin().body1, '#f43f5e', '#ffffff'], 28, { speed: 6, grav: 0.08 });
        api.sfx.fail();
      }

      let alive = true;
      let raf = 0;
      let lastT = performance.now();

      function frame(now) {
        if (!alive) return;
        const dtMs = Math.min(50, now - lastT);
        const dt = dtMs / 1000;
        lastT = now;
        const t = now / 1000;
        const frozen = juice.step(dtMs);

        const baseInterval = Math.max(0.082, (0.168 - score * 0.0008) * getSpeedMult());
        const stepInterval = boosting ? baseInterval * 0.58 : baseInterval;

        if (!over && !frozen && skinModal.hidden) {
          stepAcc += dt;
          while (stepAcc >= stepInterval) {
            stepAcc -= stepInterval;
            stepSimulation();
            if (over) break;
          }

          if (magnetTimer > 0) magnetTimer = Math.max(0, magnetTimer - dt);
          if (ghostTimer > 0) ghostTimer = Math.max(0, ghostTimer - dt);
          if (chainTimer > 0) {
            chainTimer -= dt;
            if (chainTimer <= 0) eatChain = 0;
          }
          if (floorPulse > 0) floorPulse = Math.max(0, floorPulse - dt * 2.4);

          // Powerup & AI Rival spawning
          rivalTimer -= dt;
          if (rivalTimer <= 0 && rivals.length < 2) {
            rivalTimer = 11 + Math.random() * 5;
            const rp = randomFreeCell(2);
            if (rp && Math.hypot(rp.x - snake[0].x, rp.y - snake[0].y) > 5) {
              const isViolet = rivals.length % 2 === 1;
              rivals.push({
                body: [{ x: rp.x, y: rp.y }, { x: Math.max(0, rp.x - 1), y: rp.y }, { x: Math.max(0, rp.x - 2), y: rp.y }],
                dir: { x: 1, y: 0 },
                col: isViolet ? '#c084fc' : '#f43f5e',
                glow: isViolet ? '#a855f7' : '#fb7185',
                tick: 0,
              });
              const sp = cellToScreen(rp.x, rp.y);
              juice.popup(sp.x, sp.y - 12, 'RIVAL VIPER!', isViolet ? '#e9d5ff' : '#fda4af', 14);
            }
          }
          if (score >= nextCrownAt) {
            nextCrownAt += 12;
            spawnApple('crown');
          }
          if (cfg.powerups) {
            powerupTimer -= dt;
            if (powerupTimer <= 0) {
              powerupTimer = 6.5 + Math.random() * 4.5;
              if (apples.length < 3) {
                const r = Math.random();
                if (r < 0.34) spawnApple('gold');
                else if (r < 0.58) spawnApple('magnet');
                else if (r < 0.80) spawnApple('ghost');
                else if (snake.length >= 7) spawnApple('shrink');
                else spawnApple('gold');
              }
            }
          }

          // Special apple TTL expiry
          for (let i = apples.length - 1; i >= 0; i--) {
            if (Number.isFinite(apples[i].ttl)) {
              apples[i].ttl -= dt;
              if (apples[i].ttl <= 0) apples.splice(i, 1);
            }
          }

          // Hazard Rush mode updates
          if (mode === 'hazard') {
            for (const hz of hazards) {
              if (hz.warn > 0) hz.warn = Math.max(0, hz.warn - dt);
            }
            hazardTimer -= dt;
            if (hazardTimer <= 0 && hazards.length < 12) {
              hazardTimer = Math.max(3.2, 6.2 - score * 0.08);
              const pos = randomFreeCell(1);
              if (pos && Math.hypot(pos.x - snake[0].x, pos.y - snake[0].y) > 3.5) {
                hazards.push({ x: pos.x, y: pos.y, warn: 1.5 });
              }
              if (!apples.some((a) => a.kind === 'gem')) spawnApple('gem');
            }
          }
        }

        // Compute board layout
        const cell = Math.floor(Math.min((cv.w - 20) / COLS, (cv.h - 24) / ROWS));
        const bw = cell * COLS;
        const bh = cell * ROWS;
        const ox = Math.floor((cv.w - bw) / 2);
        const oy = Math.floor((cv.h - bh) / 2);
        boardMetrics = { ox, oy, cell, bw, bh };

        const skin = getSkin();

        ctx.save();
        juice.applyCamera(ctx);

        // Lush cyber-botanical outer backdrop
        const bg = ctx.createRadialGradient(cv.w / 2, cv.h / 2, 20, cv.w / 2, cv.h / 2, Math.max(cv.w, cv.h) * 0.7);
        bg.addColorStop(0, '#0a1914');
        bg.addColorStop(1, '#05090b');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, cv.w, cv.h);

        // Arena floor
        ctx.fillStyle = '#091213';
        ctx.beginPath();
        ctx.roundRect(ox - 3, oy - 3, bw + 6, bh + 6, 14);
        ctx.fill();

        // Subtle pulsing botanical grid floor
        const gridAlpha = 0.055 + floorPulse * 0.09 + Math.sin(t * 2) * 0.015;
        ctx.strokeStyle = rgba(skin.glow, gridAlpha);
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let c = 1; c < COLS; c++) {
          ctx.moveTo(ox + c * cell, oy);
          ctx.lineTo(ox + c * cell, oy + bh);
        }
        for (let r = 1; r < ROWS; r++) {
          ctx.moveTo(ox, oy + r * cell);
          ctx.lineTo(ox + bw, oy + r * cell);
        }
        ctx.stroke();

        // Arena border glow
        ctx.strokeStyle = mode === 'portal' ? 'rgba(34,211,238,0.55)' : mode === 'hazard' ? 'rgba(249,115,22,0.55)' : rgba(skin.glow, 0.48);
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.roundRect(ox - 2, oy - 2, bw + 4, bh + 4, 13);
        ctx.stroke();

        // Floating botanical fireflies
        for (const f of fireflies) {
          f.x = (f.x + f.vx * dt + 1) % 1;
          f.y = (f.y + f.vy * dt + 1) % 1;
          ctx.fillStyle = rgba(skin.glow, 0.16 + 0.18 * Math.sin(t * 3 + f.p));
          ctx.beginPath();
          ctx.arc(ox + f.x * bw, oy + f.y * bh, 2, 0, Math.PI * 2);
          ctx.fill();
        }

        // Draw Paired Wormhole Portals
        for (const p of portals) {
          for (const end of [p.a, p.b]) {
            const px = ox + (end.x + 0.5) * cell;
            const py = oy + (end.y + 0.5) * cell;
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(t * 2.8);
            const g = ctx.createRadialGradient(0, 0, 2, 0, 0, cell * 0.54);
            g.addColorStop(0, '#ffffff');
            g.addColorStop(0.45, p.col);
            g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(0, 0, cell * 0.54, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(0, 0, cell * 0.34, 0, Math.PI * 1.4);
            ctx.stroke();
            ctx.restore();
          }
        }

        // Draw Hazard Monoliths (with telegraph warning)
        for (const hz of hazards) {
          const hx = ox + hz.x * cell + 2;
          const hy = oy + hz.y * cell + 2;
          const hs = cell - 4;
          if (hz.warn > 0) {
            ctx.fillStyle = `rgba(244,63,94,${0.25 + 0.35 * Math.sin(t * 18)})`;
            ctx.strokeStyle = '#f43f5e';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.roundRect(hx, hy, hs, hs, 5);
            ctx.fill();
            ctx.stroke();
          } else {
            ctx.fillStyle = '#334155';
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.roundRect(hx, hy, hs, hs, 5);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(hx + 4, hy + 4, hs - 8, hs - 8);
          }
        }

        // Draw Apples & Powerups
        for (const a of apples) {
          const ax = ox + (a.x + 0.5) * cell;
          const ay = oy + (a.y + 0.5) * cell;
          const pulse = 1 + Math.sin(t * 6 + a.x) * 0.1;
          ctx.save();
          ctx.translate(ax, ay);
          ctx.scale(pulse, pulse);

          if (a.kind === 'normal') {
            ctx.fillStyle = '#f43f5e';
            ctx.shadowColor = '#f43f5e';
            ctx.shadowBlur = 12;
            ctx.beginPath();
            ctx.arc(0, 1, cell * 0.36, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
            // Botanical leaf
            ctx.fillStyle = '#4ade80';
            ctx.beginPath();
            ctx.ellipse(3, -cell * 0.34, cell * 0.18, cell * 0.09, -0.5, 0, Math.PI * 2);
            ctx.fill();
          } else if (a.kind === 'gold') {
            ctx.fillStyle = '#facc15';
            ctx.shadowColor = '#facc15';
            ctx.shadowBlur = 16;
            ctx.beginPath();
            ctx.arc(0, 0, cell * 0.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(-cell * 0.12, -cell * 0.12, cell * 0.1, 0, Math.PI * 2);
            ctx.fill();
          } else if (a.kind === 'gem') {
            ctx.rotate(Math.PI / 4);
            ctx.fillStyle = '#22d3ee';
            ctx.shadowColor = '#22d3ee';
            ctx.shadowBlur = 14;
            const s = cell * 0.54;
            ctx.fillRect(-s / 2, -s / 2, s, s);
            ctx.shadowBlur = 0;
          } else if (a.kind === 'magnet') {
            ctx.fillStyle = '#38bdf8';
            ctx.shadowColor = '#38bdf8';
            ctx.shadowBlur = 14;
            ctx.beginPath();
            ctx.arc(0, 0, cell * 0.38, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 0, cell * 0.22, 0.2, Math.PI * 1.4);
            ctx.stroke();
          } else if (a.kind === 'ghost') {
            ctx.fillStyle = 'rgba(103,232,249,0.88)';
            ctx.shadowColor = '#67e8f9';
            ctx.shadowBlur = 16;
            ctx.beginPath();
            ctx.arc(0, -1, cell * 0.36, Math.PI, 0);
            ctx.lineTo(cell * 0.36, cell * 0.32);
            ctx.lineTo(cell * 0.12, cell * 0.18);
            ctx.lineTo(-cell * 0.12, cell * 0.32);
            ctx.lineTo(-cell * 0.36, cell * 0.18);
            ctx.closePath();
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(-cell * 0.12, -cell * 0.06, cell * 0.07, 0, Math.PI * 2);
            ctx.arc(cell * 0.12, -cell * 0.06, cell * 0.07, 0, Math.PI * 2);
            ctx.fill();
          } else if (a.kind === 'crown') {
            ctx.fillStyle = '#fde047';
            ctx.shadowColor = '#facc15';
            ctx.shadowBlur = 18;
            ctx.beginPath();
            ctx.moveTo(-cell * 0.36, cell * 0.24);
            ctx.lineTo(-cell * 0.36, -cell * 0.16);
            ctx.lineTo(-cell * 0.14, 0);
            ctx.lineTo(0, -cell * 0.34);
            ctx.lineTo(cell * 0.14, 0);
            ctx.lineTo(cell * 0.36, -cell * 0.16);
            ctx.lineTo(cell * 0.36, cell * 0.24);
            ctx.closePath();
            ctx.fill();
            ctx.shadowBlur = 0;
          } else if (a.kind === 'shrink') {
            ctx.fillStyle = '#e879f9';
            ctx.shadowColor = '#e879f9';
            ctx.shadowBlur = 14;
            ctx.beginPath();
            ctx.arc(0, 0, cell * 0.36, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(-cell * 0.18, 0);
            ctx.lineTo(cell * 0.18, 0);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Draw AI Rival Snakes
        for (const rv of rivals) {
          for (let i = rv.body.length - 1; i >= 0; i--) {
            const seg = rv.body[i];
            const rx = ox + (seg.x + 0.5) * cell;
            const ry = oy + (seg.y + 0.5) * cell;
            const r = i === 0 ? cell * 0.44 : cell * (0.36 - (i / rv.body.length) * 0.12);
            ctx.fillStyle = i === 0 ? '#ffffff' : rv.col;
            ctx.shadowColor = rv.glow;
            ctx.shadowBlur = i === 0 ? 14 : 6;
            ctx.beginPath();
            ctx.arc(rx, ry, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
            if (i === 0) {
              ctx.fillStyle = '#09090b';
              ctx.beginPath();
              ctx.arc(rx + rv.dir.x * 3 - rv.dir.y * 2.5, ry + rv.dir.y * 3 + rv.dir.x * 2.5, 2, 0, Math.PI * 2);
              ctx.arc(rx + rv.dir.x * 3 + rv.dir.y * 2.5, ry + rv.dir.y * 3 - rv.dir.x * 2.5, 2, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }

        // Compute silky 60fps sub-cell interpolated points
        const prog = over ? 1 : clamp(stepAcc / stepInterval, 0, 1);
        const pts = [];
        for (let i = 0; i < snake.length; i++) {
          const curr = snake[i];
          const prev = prevSnake[i] || curr;
          const jump = Math.abs(curr.x - prev.x) > 1 || Math.abs(curr.y - prev.y) > 1;
          const ix = jump ? curr.x : lerp(prev.x, curr.x, prog);
          const iy = jump ? curr.y : lerp(prev.y, curr.y, prog);
          pts.push({
            x: ox + (ix + 0.5) * cell,
            y: oy + (iy + 0.5) * cell,
            jump,
          });
        }

        // Magnet aura around head
        if (magnetTimer > 0 && pts.length) {
          const hp = pts[0];
          ctx.strokeStyle = `rgba(56,189,248,${0.32 + 0.2 * Math.sin(t * 10)})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(hp.x, hp.y, cell * 3.4, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Render continuous tapered slithering body from tail to head
        ctx.save();
        if (ghostTimer > 0) ctx.globalAlpha = 0.56 + 0.18 * Math.sin(t * 14);
        for (let i = pts.length - 1; i >= 0; i--) {
          const p = pts[i];
          const frac = 1 - i / Math.max(1, pts.length);
          const rad = cell * (0.22 + frac * 0.24);
          const segCol = ghostTimer > 0 ? '#67e8f9' : lerpHex(skin.body2, skin.body1, frac);

          // Draw smooth capsule connector to next segment if not warped
          if (i > 0 && !pts[i - 1].jump && !p.jump) {
            const pNext = pts[i - 1];
            const dist = Math.hypot(pNext.x - p.x, pNext.y - p.y);
            if (dist < cell * 2.2) {
              ctx.strokeStyle = segCol;
              ctx.lineWidth = rad * 2;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(pNext.x, pNext.y);
              ctx.stroke();
            }
          }

          // Bioluminescent dorsal spine dot
          if (i > 0 && i % 2 === 0) {
            ctx.fillStyle = ghostTimer > 0 ? 'rgba(255,255,255,0.65)' : rgba(skin.head, 0.42);
            ctx.beginPath();
            ctx.arc(p.x, p.y, Math.max(1.4, rad * 0.34), 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();

        // Expressive Snake Head with apple-tracking eyes & tongue
        if (pts.length) {
          const hp = pts[0];
          const heading = Math.atan2(dir.y, dir.x);
          // Find nearest apple for eye tracking
          let nearest = apples[0];
          let bestD = Infinity;
          for (const a of apples) {
            const sp = cellToScreen(a.x, a.y);
            const d = Math.hypot(sp.x - hp.x, sp.y - hp.y);
            if (d < bestD) { bestD = d; nearest = a; }
          }
          const nearPos = nearest ? cellToScreen(nearest.x, nearest.y) : { x: hp.x + dir.x * 40, y: hp.y + dir.y * 40 };
          const lookAngle = Math.atan2(nearPos.y - hp.y, nearPos.x - hp.x);

          ctx.save();
          ctx.translate(hp.x, hp.y);
          ctx.rotate(heading);

          // Animated forked tongue when close to food
          if (bestD < cell * 4.5 && Math.sin(t * 16) > -0.2) {
            const tl = cell * 0.42;
            ctx.strokeStyle = '#fb7185';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(cell * 0.42, 0);
            ctx.lineTo(cell * 0.42 + tl, 0);
            ctx.lineTo(cell * 0.42 + tl + 4, -3);
            ctx.moveTo(cell * 0.42 + tl, 0);
            ctx.lineTo(cell * 0.42 + tl + 4, 3);
            ctx.stroke();
          }

          // Head silhouette
          ctx.fillStyle = skin.head;
          ctx.shadowColor = skin.glow;
          ctx.shadowBlur = boosting ? 18 : 10;
          ctx.beginPath();
          ctx.ellipse(cell * 0.06, 0, cell * 0.52, cell * 0.44, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.restore();

          // Eyes tracking nearest apple
          const perpX = -Math.sin(heading) * cell * 0.22;
          const perpY = Math.cos(heading) * cell * 0.22;
          const fwdX = Math.cos(heading) * cell * 0.16;
          const fwdY = Math.sin(heading) * cell * 0.16;
          for (const side of [-1, 1]) {
            const ex = hp.x + fwdX + perpX * side;
            const ey = hp.y + fwdY + perpY * side;
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(ex, ey, cell * 0.14, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#090d14';
            ctx.beginPath();
            ctx.arc(ex + Math.cos(lookAngle) * cell * 0.055, ey + Math.sin(lookAngle) * cell * 0.055, cell * 0.075, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Active Magnet HUD indicator
        if (magnetTimer > 0) {
          ctx.fillStyle = 'rgba(14,24,38,0.85)';
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.roundRect(ox + 8, oy + 8, 108, 22, 999);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#7dd3fc';
          ctx.font = '700 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`MAGNET ${magnetTimer.toFixed(1)}s`, ox + 62, oy + 19);
        }

        juice.drawFX(ctx, cv.w, cv.h);

        if (over) {
          ctx.fillStyle = 'rgba(5,9,11,0.8)';
          ctx.fillRect(0, 0, cv.w, cv.h);
          ctx.textAlign = 'center';
          ctx.fillStyle = skin.glow;
          ctx.font = '900 13px sans-serif';
          ctx.fillText(mode.toUpperCase() + ' ARENA', cv.w / 2, cv.h / 2 - 40);
          ctx.fillStyle = '#ffffff';
          ctx.font = '800 34px sans-serif';
          ctx.fillText(`Score ${score}`, cv.w / 2, cv.h / 2 - 6);
          ctx.fillStyle = 'rgba(255,255,255,0.72)';
          ctx.font = '600 13.5px sans-serif';
          ctx.fillText(`Length ${snake.length} · Best ${save.bestScore}`, cv.w / 2, cv.h / 2 + 24);
          ctx.fillStyle = 'rgba(255,255,255,0.58)';
          ctx.font = '500 13px sans-serif';
          ctx.fillText('Tap or swipe to slither again', cv.w / 2, cv.h / 2 + 52);
        }

        ctx.restore();
        raf = requestAnimationFrame(frame);
      }

      raf = requestAnimationFrame(frame);

      return () => {
        alive = false;
        cancelAnimationFrame(raf);
        canvas.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointerup', endBoost);
        window.removeEventListener('pointercancel', endBoost);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        cv.destroy();
      };
    },
  });

  /* ========================================================================
     14. PRISM BREAKER — 6 Handcrafted Stages, TNT Chains, 5 Powerups & Boss
     ======================================================================== */
  REG('offline-bricks', {
    title: 'Prism Breaker',
    sub: '6 stages, TNT chains, lasers & boss',
    group: 'arcade',
    accent: '#fb923c',
    surface: 'dark',
    mount(api) {
      const cv = api.createCanvas();
      const { canvas, ctx } = cv;
      const juice = api.juice;

      const ROW_COLS = ['#f43f5e', '#fb923c', '#facc15', '#4ade80', '#38bdf8', '#a855f7', '#f472b6'];
      // Legend: '.' empty, '1' normal, '2' armored 2hp, '3' armored 3hp, 'T' explosive TNT, 'X' indestructible bumper
      const STAGES = [
        {
          name: 'Fortress',
          rows: [
            '2211122',
            '11T1T11',
            '1112111',
            '1T111T1',
            '1111111',
            '2.111.2',
          ],
        },
        {
          name: 'Diamond Core',
          rows: [
            '...2...',
            '..212..',
            '.21T12.',
            '21T3T12',
            '.21T12.',
            '..212..',
            '...1...',
          ],
        },
        {
          name: 'Pixel Invader',
          rows: [
            '.1...1.',
            '..1.1..',
            '.22222.',
            '2T222T2',
            '2222222',
            '1.222.1',
            '1.1.1.1',
          ],
        },
        {
          name: 'Twin Vortex',
          rows: [
            '211X112',
            '1T1.1T1',
            '112X211',
            '12T.T21',
            'X11111X',
            '.11T11.',
          ],
        },
        {
          name: 'Honeycomb',
          rows: [
            '2.T.2.T',
            '.12121.',
            'T.232.T',
            '.1T1T1.',
            '2.121.2',
            '.11111.',
          ],
        },
        {
          name: 'Boss Citadel',
          boss: true,
          rows: [
            '.......',
            '.......',
            'X21.12X',
            '1T111T1',
            '.21112.',
          ],
        },
      ];

      const POWERUPS = [
        { kind: 'multi', label: 'x3', col: '#38bdf8' },
        { kind: 'fire', label: 'FIRE', col: '#f97316' },
        { kind: 'laser', label: 'LASER', col: '#f43f5e' },
        { kind: 'wide', label: 'WIDE', col: '#4ade80' },
        { kind: 'slow', label: 'SLOW', col: '#c084fc' },
      ];

      let stageNum = 1;
      let score = 0;
      let lives = 3;
      let combo = 0;
      let over = false;
      let launched = false;
      let paddle = { x: 160, targetX: 160, w: 92, baseW: 92, stun: 0 };
      let balls = [];
      let bricks = [];
      let capsules = [];
      let lasers = [];
      let boss = null;
      let bossBolts = [];
      let timers = { fire: 0, laser: 0, wide: 0, slow: 0 };
      let laserCd = 0;
      let banner = { text: 'STAGE 1', sub: 'FORTRESS', life: 1.6 };
      let keysHeld = { left: false, right: false };

      function buildStage() {
        bricks = [];
        capsules = [];
        lasers = [];
        bossBolts = [];
        boss = null;

        const loopBonus = Math.floor((stageNum - 1) / STAGES.length);
        const def = STAGES[(stageNum - 1) % STAGES.length];
        const cols = 7;
        const pad = 5;
        const margin = 12;
        const bw = (cv.w - margin * 2 - (cols - 1) * pad) / cols;
        const bh = clamp(Math.floor(cv.h * 0.042), 18, 24);
        const topY = 56;

        def.rows.forEach((rowStr, r) => {
          for (let c = 0; c < cols; c++) {
            const ch = rowStr[c];
            if (!ch || ch === '.') continue;
            const kind = ch === 'T' ? 'tnt' : ch === 'X' ? 'bumper' : (ch === '2' || ch === '3') ? 'armored' : 'normal';
            const hp = kind === 'bumper' ? 999 : kind === 'tnt' ? 1 : (Number(ch) || 1) + (kind === 'armored' ? loopBonus : 0);
            bricks.push({
              x: margin + c * (bw + pad),
              y: topY + r * (bh + pad),
              w: bw,
              h: bh,
              row: r,
              colIdx: c,
              kind,
              hp,
              maxHp: hp,
              color: kind === 'tnt' ? '#ef4444' : kind === 'bumper' ? '#64748b' : ROW_COLS[(r + c) % ROW_COLS.length],
              hitFlash: 0,
            });
          }
        });

        if (def.boss) {
          const maxHp = 18 + loopBonus * 8;
          boss = {
            x: cv.w / 2,
            y: 78,
            w: Math.min(118, cv.w * 0.32),
            h: 34,
            vx: 105 + loopBonus * 25,
            hp: maxHp,
            maxHp,
            fireCd: 2.2,
            warnT: 0,
            hitFlash: 0,
          };
        }

        banner = {
          text: `STAGE ${stageNum}`,
          sub: def.name.toUpperCase() + (loopBonus > 0 ? ` +${loopBonus}` : ''),
          life: 1.8,
        };
      }

      const cfg = api.setSettings([
        { key: 'ballSpeed', label: 'Ball Speed', sub: 'Base travel speed', type: 'select', default: '1', options: [
          { value: '0.82', label: '0.8x Chill' },
          { value: '1', label: '1.0x Classic' },
          { value: '1.22', label: '1.2x Fast' },
        ]},
        { key: 'paddleW', label: 'Paddle Width', sub: 'Catch zone size', type: 'select', default: '1', options: [
          { value: '1.25', label: 'Wide' },
          { value: '1', label: 'Classic' },
          { value: '0.82', label: 'Pro Narrow' },
        ]},
        { key: 'dropRate', label: 'Power-Up Drops', sub: 'Capsule drop chance', type: 'select', default: '0.30', options: [
          { value: '0.45', label: 'High (45%)' },
          { value: '0.30', label: 'Normal (30%)' },
          { value: '0', label: 'Off (Pure)' },
        ]},
        { key: 'lives', label: 'Starting Lives', sub: 'Balls per run', type: 'select', default: '4', options: [
          { value: '2', label: '2 Hardcore' },
          { value: '4', label: '4 Classic' },
          { value: '6', label: '6 Relaxed' },
        ]},
      ], (next, key) => {
        if (key === 'paddleW') paddle.baseW = clamp(cv.w * 0.28 * (Number(next.paddleW) || 1), 68, 148);
        if (key === 'lives') reset();
      });

      function attachBall() {
        launched = false;
        const spd = (4.65 + Math.min(2.2, stageNum * 0.24)) * (Number(cfg.ballSpeed) || 1);
        balls = [{ x: paddle.x, y: cv.h - 60, vx: spd * 0.42, vy: -spd, r: 7.5, speed: spd, trail: [] }];
      }

      function reset() {
        stageNum = 1;
        score = 0;
        lives = Number(cfg.lives) || 4;
        combo = 0;
        over = false;
        timers = { fire: 0, laser: 0, wide: 0, slow: 0 };
        paddle.baseW = clamp(cv.w * 0.28 * (Number(cfg.paddleW) || 1), 68, 148);
        paddle.w = paddle.baseW;
        paddle.x = cv.w / 2;
        paddle.targetX = cv.w / 2;
        paddle.stun = 0;
        buildStage();
        attachBall();
        api.setScore(0, '0');
      }

      function spawnCapsule(x, y) {
        const rate = Number(cfg.dropRate);
        if (Math.random() > (Number.isFinite(rate) ? rate : 0.30)) return;
        const p = POWERUPS[Math.floor(Math.random() * POWERUPS.length)];
        capsules.push({ x, y, vy: 2.15, ...p });
      }

      function destroyBrick(br, fromChain = false) {
        const idx = bricks.indexOf(br);
        if (idx === -1) return;
        bricks.splice(idx, 1);

        combo++;
        const pts = (br.kind === 'armored' ? 25 : br.kind === 'tnt' ? 35 : 10) * Math.min(5, 1 + Math.floor(combo / 6));
        score += pts;
        api.setScore(score, String(score));

        const cx = br.x + br.w / 2;
        const cy = br.y + br.h / 2;

        if (br.kind === 'tnt') {
          juice.shake(10, 0.85);
          juice.hitstop(52);
          juice.flash('#fb923c', 0.22);
          juice.burst(cx, cy, ['#ef4444', '#fb923c', '#fde047', '#ffffff'], 28, { speed: 6.8, shape: 'rect' });
          juice.burst(cx, cy, '#fde047', 1, { speed: 0.1, grav: 0, size: 22, shape: 'ring', decay: 0.045 });
          juice.popup(cx, cy, 'BOOM!', '#fde047', 18);
          api.sfx.explosion(true);

          // Chain-detonate 3x3 neighbors!
          const toExplode = bricks.filter(
            (o) => o.kind !== 'bumper' && Math.abs(o.row - br.row) <= 1 && Math.abs(o.colIdx - br.colIdx) <= 1
          );
          for (const nb of toExplode) {
            destroyBrick(nb, true);
          }
        } else {
          juice.burst(cx, cy, [br.color, '#ffffff'], fromChain ? 8 : 12, { speed: 4.5, grav: 0.12, shape: 'rect' });
          if (combo >= 4 && combo % 3 === 0) {
            juice.popup(cx, cy - 6, `+${pts} x${Math.min(5, 1 + Math.floor(combo / 6))}`, '#fde047', 14);
          } else if (!fromChain) {
            juice.popup(cx, cy, `+${pts}`, br.color, 13);
          }
          if (!fromChain) api.sfx.score(combo, 'marimba');
          spawnCapsule(cx, cy);
        }
      }

      function hitBrick(br, dmg = 1) {
        if (br.kind === 'bumper') {
          br.hitFlash = 1;
          api.sfx.woodClack(1.6, clamp((br.x / cv.w - 0.5) * 1.4, -0.8, 0.8));
          juice.burst(br.x + br.w / 2, br.y + br.h / 2, ['#e2e8f0', '#38bdf8'], 6, { speed: 3 });
          return;
        }
        br.hp -= dmg;
        br.hitFlash = 1;
        if (br.hp <= 0) {
          destroyBrick(br, false);
        } else {
          api.sfx.woodClack(1.15, clamp((br.x / cv.w - 0.5) * 1.4, -0.8, 0.8));
          juice.burst(br.x + br.w / 2, br.y + br.h / 2, [br.color, '#ffffff'], 6, { speed: 3.4 });
        }
      }

      function applyPowerup(cap) {
        api.sfx.fanfare(0);
        juice.burst(cap.x, cap.y, [cap.col, '#ffffff'], 18, { speed: 5 });
        juice.popup(cap.x, cap.y - 16, cap.label + '!', cap.col, 16);

        if (cap.kind === 'multi') {
          const base = balls[0];
          if (base) {
            const angles = [-0.42, 0.42];
            for (const da of angles) {
              if (balls.length >= 6) break;
              const spd = Math.hypot(base.vx, base.vy) || base.speed;
              const a = Math.atan2(base.vy, base.vx) + da;
              balls.push({
                x: base.x,
                y: base.y,
                vx: Math.cos(a) * spd,
                vy: Math.sin(a) * spd,
                r: base.r,
                speed: base.speed,
                trail: [],
              });
            }
          }
        } else if (cap.kind === 'fire') {
          timers.fire = 9;
        } else if (cap.kind === 'laser') {
          timers.laser = 10;
        } else if (cap.kind === 'wide') {
          timers.wide = 12;
        } else if (cap.kind === 'slow') {
          timers.slow = 10;
        }
      }

      function setPaddleTarget(clientX) {
        const r = canvas.getBoundingClientRect();
        const x = clientX - r.left;
        paddle.targetX = clamp(x, paddle.w / 2 + 6, cv.w - paddle.w / 2 - 6);
      }

      function onDown(e) {
        if (over) { reset(); return; }
        setPaddleTarget(e.clientX);
        if (!launched) {
          launched = true;
          api.sfx.pop(1.2);
        }
      }
      function onMove(e) {
        if (e.buttons > 0 || e.pointerType === 'touch') setPaddleTarget(e.clientX);
      }
      function onKeyDown(e) {
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysHeld.left = true;
        if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysHeld.right = true;
        if (e.code === 'Space') {
          e.preventDefault();
          if (over) reset();
          else if (!launched) { launched = true; api.sfx.pop(1.2); }
        }
      }
      function onKeyUp(e) {
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysHeld.left = false;
        if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysHeld.right = false;
      }

      canvas.addEventListener('pointerdown', onDown);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      api.onReset(reset);
      reset();

      let alive = true;
      let raf = 0;
      let lastT = performance.now();

      function frame(now) {
        if (!alive) return;
        const dtMs = Math.min(50, now - lastT);
        const dt = dtMs / 1000;
        const scale60 = dt * 60;
        lastT = now;
        const t = now / 1000;
        const frozen = juice.step(dtMs);

        const py = cv.h - 46;

        if (!over && !frozen) {
          // Timers
          if (timers.fire > 0) timers.fire = Math.max(0, timers.fire - dt);
          if (timers.laser > 0) timers.laser = Math.max(0, timers.laser - dt);
          if (timers.wide > 0) timers.wide = Math.max(0, timers.wide - dt);
          if (timers.slow > 0) timers.slow = Math.max(0, timers.slow - dt);
          if (paddle.stun > 0) paddle.stun = Math.max(0, paddle.stun - dt);
          if (banner.life > 0) banner.life -= dt;

          // Keyboard paddle movement
          if (keysHeld.left) paddle.targetX -= 9 * scale60;
          if (keysHeld.right) paddle.targetX += 9 * scale60;
          const desiredW = (timers.wide > 0 ? paddle.baseW * 1.48 : paddle.baseW) * (paddle.stun > 0 ? 0.72 : 1);
          paddle.w += (desiredW - paddle.w) * 0.16;
          paddle.targetX = clamp(paddle.targetX, paddle.w / 2 + 6, cv.w - paddle.w / 2 - 6);
          paddle.x += (paddle.targetX - paddle.x) * 0.42;

          // Laser paddle auto-fire
          if (timers.laser > 0 && launched && paddle.stun <= 0) {
            laserCd -= dt;
            if (laserCd <= 0) {
              laserCd = 0.34;
              lasers.push({ x: paddle.x - paddle.w / 2 + 8, y: py - 4, vy: -10.5 });
              lasers.push({ x: paddle.x + paddle.w / 2 - 8, y: py - 4, vy: -10.5 });
              api.sfx.laserPew(1.25, 0);
            }
          }

          // Update lasers
          for (let i = lasers.length - 1; i >= 0; i--) {
            const l = lasers[i];
            l.y += l.vy * scale60;
            if (l.y < -12) { lasers.splice(i, 1); continue; }
            let hit = false;
            if (boss && l.x > boss.x - boss.w / 2 && l.x < boss.x + boss.w / 2 && l.y < boss.y + boss.h / 2 && l.y > boss.y - boss.h / 2) {
              boss.hp -= 1;
              boss.hitFlash = 1;
              juice.burst(l.x, l.y, ['#f43f5e', '#fde047'], 6, { speed: 3 });
              api.sfx.woodClack(1.5, 0);
              hit = true;
            }
            if (!hit) {
              for (const br of bricks) {
                if (l.x >= br.x && l.x <= br.x + br.w && l.y <= br.y + br.h && l.y >= br.y) {
                  hitBrick(br, 1);
                  hit = true;
                  break;
                }
              }
            }
            if (hit) lasers.splice(i, 1);
          }

          // Boss Citadel AI & Warning Bolts
          if (boss) {
            boss.x += boss.vx * dt;
            if (boss.x - boss.w / 2 < 14) { boss.x = 14 + boss.w / 2; boss.vx = Math.abs(boss.vx); }
            if (boss.x + boss.w / 2 > cv.w - 14) { boss.x = cv.w - 14 - boss.w / 2; boss.vx = -Math.abs(boss.vx); }
            if (boss.hitFlash > 0) boss.hitFlash = Math.max(0, boss.hitFlash - dt * 6);

            if (launched) {
              boss.fireCd -= dt;
              if (boss.fireCd <= 0.65 && boss.warnT <= 0) boss.warnT = 0.65;
              if (boss.warnT > 0) boss.warnT = Math.max(0, boss.warnT - dt);
              if (boss.fireCd <= 0) {
                boss.fireCd = 2.4;
                bossBolts.push({ x: boss.x - 24, y: boss.y + boss.h / 2, vy: 4.1 });
                bossBolts.push({ x: boss.x + 24, y: boss.y + boss.h / 2, vy: 4.1 });
                api.sfx.laserPew(0.65, 0);
              }
            }

            if (boss.hp <= 0) {
              score += 500;
              api.setScore(score, String(score));
              juice.shake(16, 0.88);
              juice.hitstop(90);
              juice.flash('#fde047', 0.45);
              juice.burst(boss.x, boss.y, ['#f43f5e', '#fb923c', '#fde047', '#ffffff'], 55, { speed: 8, shape: 'rect' });
              juice.popup(boss.x, boss.y, 'CITADEL CORE DESTROYED!', '#fde047', 19);
              api.sfx.explosion(true);
              api.sfx.fanfare(2);
              boss = null;
              bossBolts = [];
            }
          }

          // Boss bolts
          for (let i = bossBolts.length - 1; i >= 0; i--) {
            const bl = bossBolts[i];
            bl.y += bl.vy * scale60;
            if (bl.y > cv.h + 16) { bossBolts.splice(i, 1); continue; }
            if (bl.y + 8 >= py && bl.y - 8 <= py + 14 && Math.abs(bl.x - paddle.x) <= paddle.w / 2 + 4) {
              bossBolts.splice(i, 1);
              paddle.stun = 2.2;
              timers.laser = 0;
              combo = 0;
              juice.shake(9, 0.85);
              juice.flash('#f43f5e', 0.3);
              juice.popup(paddle.x, py - 18, 'ZAPPED!', '#f43f5e', 16);
              api.sfx.fail();
            }
          }

          // Capsules
          for (let i = capsules.length - 1; i >= 0; i--) {
            const c = capsules[i];
            c.y += c.vy * scale60;
            if (c.y > cv.h + 24) { capsules.splice(i, 1); continue; }
            if (c.y + 10 >= py && c.y - 10 <= py + 14 && Math.abs(c.x - paddle.x) <= paddle.w / 2 + 14) {
              applyPowerup(c);
              capsules.splice(i, 1);
            }
          }

          // Balls physics
          const speedFactor = timers.slow > 0 ? 0.68 : 1;
          for (let bi = balls.length - 1; bi >= 0; bi--) {
            const b = balls[bi];
            if (!launched) {
              b.x = paddle.x;
              b.y = py - b.r - 2;
              continue;
            }

            b.trail.push({ x: b.x, y: b.y });
            if (b.trail.length > 9) b.trail.shift();

            b.x += b.vx * speedFactor * scale60;
            b.y += b.vy * speedFactor * scale60;

            if (b.x - b.r < 0) { b.x = b.r; b.vx = Math.abs(b.vx); api.sfx.click(); }
            if (b.x + b.r > cv.w) { b.x = cv.w - b.r; b.vx = -Math.abs(b.vx); api.sfx.click(); }
            if (b.y - b.r < 0) { b.y = b.r; b.vy = Math.abs(b.vy); api.sfx.click(); }

            // Paddle aim angle bounce
            if (b.vy > 0 && b.y + b.r >= py && b.y - b.r <= py + 15 && Math.abs(b.x - paddle.x) <= paddle.w / 2 + b.r) {
              const rel = clamp((b.x - paddle.x) / (paddle.w / 2), -1, 1);
              const angle = -Math.PI / 2 + rel * 1.12;
              const spd = Math.hypot(b.vx, b.vy);
              b.vx = Math.cos(angle) * spd;
              b.vy = Math.sin(angle) * spd;
              b.y = py - b.r - 1;
              combo = 0;
              juice.burst(b.x, py, ['#38bdf8', '#ffffff'], 6, { speed: 2.6, grav: 0.04 });
              api.sfx.pop(1.05 + Math.abs(rel) * 0.25);
            }

            // Boss collision
            if (boss) {
              const bx1 = boss.x - boss.w / 2;
              const by1 = boss.y - boss.h / 2;
              if (b.x + b.r > bx1 && b.x - b.r < bx1 + boss.w && b.y + b.r > by1 && b.y - b.r < by1 + boss.h) {
                const overlapX = Math.min(b.x + b.r - bx1, bx1 + boss.w - (b.x - b.r));
                const overlapY = Math.min(b.y + b.r - by1, by1 + boss.h - (b.y - b.r));
                if (overlapX < overlapY) b.vx *= -1;
                else b.vy *= -1;
                const dmg = timers.fire > 0 ? 2 : 1;
                boss.hp -= dmg;
                boss.hitFlash = 1;
                score += 30;
                api.setScore(score, String(score));
                juice.shake(5, 0.84);
                juice.burst(b.x, b.y, ['#f43f5e', '#fde047', '#ffffff'], 12, { speed: 4.5 });
                api.sfx.explosion(false);
              }
            }

            // Brick collision
            for (let i = bricks.length - 1; i >= 0; i--) {
              const br = bricks[i];
              if (b.x + b.r > br.x && b.x - b.r < br.x + br.w && b.y + b.r > br.y && b.y - b.r < br.y + br.h) {
                const isFire = timers.fire > 0 && br.kind !== 'bumper';
                if (!isFire) {
                  const overlapX = Math.min(b.x + b.r - br.x, br.x + br.w - (b.x - b.r));
                  const overlapY = Math.min(b.y + b.r - br.y, br.y + br.h - (b.y - b.r));
                  if (overlapX < overlapY) b.vx *= -1;
                  else b.vy *= -1;
                }
                hitBrick(br, isFire ? 3 : 1);
                if (!isFire) break;
              }
            }

            // Prevent ultra-flat loops
            if (Math.abs(b.vy) < 1.2) b.vy = (b.vy < 0 ? -1 : 1) * 1.4;

            if (b.y > cv.h + 24) balls.splice(bi, 1);
          }

          if (!balls.length) {
            lives--;
            combo = 0;
            api.sfx.fail();
            juice.shake(8, 0.85);
            if (lives <= 0) {
              over = true;
            } else {
              timers = { fire: 0, laser: 0, wide: 0, slow: 0 };
              attachBall();
            }
          }

          // Check stage cleared (ignore indestructible bumpers)
          const breakablesLeft = bricks.some((br) => br.kind !== 'bumper');
          if (!breakablesLeft && !boss) {
            stageNum++;
            score += 200;
            api.setScore(score, String(score));
            api.sfx.fanfare(1);
            juice.flash('#4ade80', 0.25);
            buildStage();
            attachBall();
            // Roguelite 3-card upgrade draft between stages!
            const perks = [
              { id: 'wide', title: '🛡 Titan Paddle', desc: '+18% permanent paddle width', col: '#4ade80', apply: () => { paddle.baseW = Math.min(cv.w * 0.48, paddle.baseW * 1.18); paddle.w = paddle.baseW; } },
              { id: 'laser', title: '⚡ Twin Laser Turrets', desc: '18s auto-firing laser cannons', col: '#f43f5e', apply: () => { timers.laser = Math.max(timers.laser, 18); } },
              { id: 'fire', title: '🔥 Piercing Plasma', desc: '15s fireballs burn through bricks', col: '#fb923c', apply: () => { timers.fire = Math.max(timers.fire, 15); } },
              { id: 'life', title: '♥ +1 Extra Life', desc: 'Gain +1 ball & +150 bonus pts', col: '#f472b6', apply: () => { lives++; score += 150; api.setScore(score, String(score)); } },
              { id: 'multi', title: '✦ Triple Launch', desc: 'Start next stage with 3 balls!', col: '#38bdf8', apply: () => {
                launched = true;
                const b0 = balls[0];
                if (b0) {
                  balls.push({ ...b0, vx: -Math.abs(b0.speed * 0.65), vy: -b0.speed * 0.85, trail: [] });
                  balls.push({ ...b0, vx: Math.abs(b0.speed * 0.65), vy: -b0.speed * 0.85, trail: [] });
                }
              }},
            ].sort(() => Math.random() - 0.5).slice(0, 3);
            const draft = document.createElement('div');
            draft.style.cssText = 'position:absolute;inset:0;z-index:15;background:rgba(7,9,18,0.88);backdrop-filter:blur(8px);display:flex;flex-direction:column;justify-content:center;gap:10px;padding:18px;';
            draft.innerHTML = `<div style="text-align:center;font-size:18px;font-weight:900;color:#fde047;letter-spacing:0.06em;">STAGE ${stageNum - 1} CLEARED!</div><div style="text-align:center;font-size:12px;color:rgba(255,255,255,0.68);margin-bottom:4px;">Pick 1 Upgrade for Stage ${stageNum}</div>`;
            for (const pk of perks) {
              const btn = document.createElement('button');
              btn.type = 'button';
              btn.style.cssText = `appearance:none;text-align:left;padding:13px 14px;border-radius:16px;border:1px solid ${pk.col};background:rgba(255,255,255,0.06);color:#fff;cursor:pointer;display:flex;flex-direction:column;gap:3px;`;
              btn.innerHTML = `<span style="font-size:15px;font-weight:800;color:${pk.col};">${pk.title}</span><span style="font-size:12px;color:rgba(255,255,255,0.74);">${pk.desc}</span>`;
              btn.addEventListener('click', () => {
                pk.apply();
                api.sfx.fanfare(0);
                juice.popup(cv.w / 2, cv.h * 0.45, pk.title, pk.col, 18);
                draft.remove();
              });
              draft.appendChild(btn);
            }
            api.stage.appendChild(draft);
          }
        }

        // Render deep arcade neon chamber
        ctx.save();
        juice.applyCamera(ctx);

        const bg = ctx.createLinearGradient(0, 0, 0, cv.h);
        bg.addColorStop(0, '#080a16');
        bg.addColorStop(1, '#120e22');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, cv.w, cv.h);

        // Subtle chamber grid lines
        ctx.strokeStyle = 'rgba(255,255,255,0.03)';
        ctx.lineWidth = 1;
        for (let x = 0; x < cv.w; x += 28) {
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, cv.h); ctx.stroke();
        }
        for (let y = 0; y < cv.h; y += 28) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(cv.w, y); ctx.stroke();
        }

        // Draw Bricks
        for (const br of bricks) {
          if (br.hitFlash > 0) br.hitFlash = Math.max(0, br.hitFlash - dt * 7);
          ctx.save();
          ctx.fillStyle = br.hitFlash > 0.2 ? '#ffffff' : br.color;
          ctx.beginPath();
          ctx.roundRect(br.x, br.y, br.w, br.h, 6);
          ctx.fill();

          // Gloss top highlight
          ctx.fillStyle = 'rgba(255,255,255,0.24)';
          ctx.fillRect(br.x + 3, br.y + 2, br.w - 6, 4);

          if (br.kind === 'armored') {
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(br.x + 1, br.y + 1, br.w - 2, br.h - 2, 5);
            ctx.stroke();
            // Procedural cracks when damaged
            if (br.hp < br.maxHp) {
              ctx.strokeStyle = 'rgba(15,23,42,0.85)';
              ctx.lineWidth = 1.8;
              ctx.beginPath();
              ctx.moveTo(br.x + br.w * 0.28, br.y);
              ctx.lineTo(br.x + br.w * 0.45, br.y + br.h * 0.52);
              ctx.lineTo(br.x + br.w * 0.36, br.y + br.h);
              if (br.maxHp - br.hp >= 2) {
                ctx.moveTo(br.x + br.w * 0.72, br.y);
                ctx.lineTo(br.x + br.w * 0.56, br.y + br.h * 0.6);
                ctx.lineTo(br.x + br.w * 0.78, br.y + br.h);
              }
              ctx.stroke();
            }
          } else if (br.kind === 'tnt') {
            const pulse = 0.5 + 0.5 * Math.sin(t * 9);
            ctx.strokeStyle = `rgba(253,224,71,${0.5 + pulse * 0.5})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(br.x + 1, br.y + 1, br.w - 2, br.h - 2, 5);
            ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.font = '900 10px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('TNT', br.x + br.w / 2, br.y + br.h / 2 + 0.5);
          } else if (br.kind === 'bumper') {
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.roundRect(br.x + 1, br.y + 1, br.w - 2, br.h - 2, 5);
            ctx.stroke();
            ctx.fillStyle = '#94a3b8';
            ctx.beginPath();
            ctx.arc(br.x + 7, br.y + br.h / 2, 2, 0, Math.PI * 2);
            ctx.arc(br.x + br.w - 7, br.y + br.h / 2, 2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // Draw Stage 6 Boss Citadel Core
        if (boss) {
          ctx.save();
          ctx.translate(boss.x, boss.y);
          ctx.fillStyle = boss.hitFlash > 0.2 ? '#ffffff' : '#1e1b34';
          ctx.strokeStyle = boss.warnT > 0 ? '#f43f5e' : '#fb923c';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.roundRect(-boss.w / 2, -boss.h / 2, boss.w, boss.h, 10);
          ctx.fill();
          ctx.stroke();

          // Glowing eye
          ctx.fillStyle = boss.warnT > 0 ? '#fef08a' : '#f43f5e';
          ctx.shadowColor = '#f43f5e';
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.arc(0, 0, 9 + Math.sin(t * 10) * 1.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;

          // Boss HP bar above
          const bw = boss.w;
          ctx.fillStyle = 'rgba(0,0,0,0.65)';
          ctx.fillRect(-bw / 2, -boss.h / 2 - 11, bw, 6);
          ctx.fillStyle = '#f43f5e';
          ctx.fillRect(-bw / 2, -boss.h / 2 - 11, bw * clamp(boss.hp / boss.maxHp, 0, 1), 6);
          ctx.restore();
        }

        // Draw Boss warning bolts
        for (const bl of bossBolts) {
          ctx.fillStyle = '#f43f5e';
          ctx.shadowColor = '#f43f5e';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.roundRect(bl.x - 3, bl.y - 9, 6, 18, 999);
          ctx.fill();
          ctx.shadowBlur = 0;
        }

        // Draw Lasers
        for (const l of lasers) {
          ctx.fillStyle = '#fb7185';
          ctx.shadowColor = '#f43f5e';
          ctx.shadowBlur = 8;
          ctx.fillRect(l.x - 2, l.y - 10, 4, 14);
          ctx.shadowBlur = 0;
        }

        // Draw Falling Capsules
        for (const c of capsules) {
          ctx.fillStyle = c.col;
          ctx.shadowColor = c.col;
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.roundRect(c.x - 22, c.y - 10, 44, 20, 999);
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.fillStyle = '#090b12';
          ctx.font = '900 10px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(c.label, c.x, c.y + 0.5);
        }

        // Draw Paddle
        ctx.save();
        const padCol = paddle.stun > 0 ? '#f43f5e' : timers.laser > 0 ? '#fb7185' : timers.wide > 0 ? '#4ade80' : '#f4f3ef';
        ctx.fillStyle = padCol;
        ctx.shadowColor = padCol;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.roundRect(paddle.x - paddle.w / 2, py, paddle.w, 13, 999);
        ctx.fill();
        ctx.shadowBlur = 0;
        // Twin laser barrels if laser active
        if (timers.laser > 0) {
          ctx.fillStyle = '#f43f5e';
          ctx.fillRect(paddle.x - paddle.w / 2 + 5, py - 6, 5, 7);
          ctx.fillRect(paddle.x + paddle.w / 2 - 10, py - 6, 5, 7);
        }
        ctx.restore();

        // Draw Balls & Trails
        const isFire = timers.fire > 0;
        for (const b of balls) {
          for (let i = 0; i < b.trail.length; i++) {
            const tp = b.trail[i];
            const a = (i + 1) / b.trail.length;
            ctx.fillStyle = isFire ? `rgba(249,115,22,${a * 0.55})` : `rgba(56,189,248,${a * 0.32})`;
            ctx.beginPath();
            ctx.arc(tp.x, tp.y, b.r * a * 0.85, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = isFire ? '#fde047' : '#ffffff';
          ctx.shadowColor = isFire ? '#f97316' : '#38bdf8';
          ctx.shadowBlur = isFire ? 18 : 12;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        }

        // Top HUD: Lives + Stage + Active Powerup timers
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = '800 12px sans-serif';
        ctx.fillStyle = '#fb923c';
        ctx.fillText(`STG ${stageNum}`, 12, 18);
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = i < lives ? '#f43f5e' : 'rgba(255,255,255,0.16)';
          ctx.beginPath();
          ctx.arc(74 + i * 14, 18, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }

        let px = cv.w - 12;
        ctx.textAlign = 'right';
        ctx.font = '800 10.5px sans-serif';
        for (const [key, col, lbl] of [['fire', '#f97316', 'FIRE'], ['laser', '#f43f5e', 'LASER'], ['wide', '#4ade80', 'WIDE'], ['slow', '#c084fc', 'SLOW']]) {
          if (timers[key] > 0) {
            const txt = `${lbl} ${Math.ceil(timers[key])}s`;
            ctx.fillStyle = col;
            ctx.fillText(txt, px, 18);
            px -= ctx.measureText(txt).width + 10;
          }
        }

        // Launch prompt or stage banner
        if (!launched && !over) {
          ctx.textAlign = 'center';
          ctx.font = '700 13px sans-serif';
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.fillText('Tap or drag to launch!', cv.w / 2, py - 32);
        }
        if (banner.life > 0 && !over) {
          ctx.save();
          ctx.globalAlpha = Math.min(1, banner.life * 1.4);
          ctx.textAlign = 'center';
          ctx.font = '900 24px sans-serif';
          ctx.fillStyle = '#fb923c';
          ctx.fillText(banner.text, cv.w / 2, cv.h * 0.56);
          ctx.font = '700 12px sans-serif';
          ctx.fillStyle = '#ffffff';
          ctx.fillText(banner.sub, cv.w / 2, cv.h * 0.56 + 22);
          ctx.restore();
        }

        juice.drawFX(ctx, cv.w, cv.h);

        if (over) {
          ctx.fillStyle = 'rgba(8,10,20,0.82)';
          ctx.fillRect(0, 0, cv.w, cv.h);
          ctx.textAlign = 'center';
          ctx.fillStyle = '#fb923c';
          ctx.font = '900 13px sans-serif';
          ctx.fillText(`GAME OVER · STAGE ${stageNum}`, cv.w / 2, cv.h / 2 - 40);
          ctx.fillStyle = '#ffffff';
          ctx.font = '800 34px sans-serif';
          ctx.fillText(`Score ${score}`, cv.w / 2, cv.h / 2 - 6);
          ctx.fillStyle = 'rgba(255,255,255,0.68)';
          ctx.font = '500 14px sans-serif';
          ctx.fillText('Tap anywhere to break again', cv.w / 2, cv.h / 2 + 28);
        }

        ctx.restore();
        raf = requestAnimationFrame(frame);
      }

      raf = requestAnimationFrame(frame);

      return () => {
        alive = false;
        cancelAnimationFrame(raf);
        canvas.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        cv.destroy();
      };
    },
  });

  /* ========================================================================
     15. RIFT GLIDER — 4 Parallax Biomes, 5 Custom Gliders, Rings & Shield
     ======================================================================== */
  REG('offline-flappy', {
    title: 'Rift Glider',
    sub: '4 biomes, shield meter & glider hangar',
    group: 'arcade',
    accent: '#818cf8',
    surface: 'dark',
    mount(api) {
      const BIOMES = [
        { name: 'Golden Dawn Peaks', top: '#2c1e4a', mid: '#8b3e5a', bot: '#f59e0b', hill1: '#4c2649', hill2: '#231331', gate: '#fbbf24', edge: '#fef08a' },
        { name: 'Neon Spire City', top: '#080b1f', mid: '#1e1b4b', bot: '#4c1d95', hill1: '#17153b', hill2: '#0b0a1f', gate: '#38bdf8', edge: '#e879f9' },
        { name: 'Thunderstorm Clouds', top: '#0c1524', mid: '#1e293b', bot: '#334155', hill1: '#142030', hill2: '#09101a', gate: '#60a5fa', edge: '#e0f2fe' },
        { name: 'Obsidian Rift Void', top: '#05040c', mid: '#170c2e', bot: '#2e1065', hill1: '#120824', hill2: '#070312', gate: '#c084fc', edge: '#f472b6' },
      ];

      const GLIDERS = [
        { id: 'paper', name: 'Paper Swift', cost: 0, col: '#f8fafc', accent: '#38bdf8', trail: '#bae6fd' },
        { id: 'falcon', name: 'Neon Falcon', cost: 15, col: '#22d3ee', accent: '#818cf8', trail: '#38bdf8' },
        { id: 'moth', name: 'Solar Moth', cost: 35, col: '#fbbf24', accent: '#fb7185', trail: '#fde047' },
        { id: 'bee', name: 'Pixel Bee', cost: 65, col: '#facc15', accent: '#1e293b', trail: '#fef08a' },
        { id: 'phoenix', name: 'Void Phoenix', cost: 110, col: '#a855f7', accent: '#fb923c', trail: '#f472b6' },
      ];

      let save = api.loadSave({ shards: 0, unlocked: ['paper'], glider: 'paper', best: 0 });
      if (!Array.isArray(save.unlocked)) save.unlocked = ['paper'];

      let cfg = api.setSettings([
        {
          key: 'difficulty',
          label: 'Difficulty',
          sub: 'Chill (slower scroll) · Classic · Hardcore (faster gates)',
          type: 'select',
          default: 'classic',
          options: [
            { value: 'chill', label: 'Chill' },
            { value: 'classic', label: 'Classic' },
            { value: 'hardcore', label: 'Hardcore' },
          ],
        },
        {
          key: 'gravity',
          label: 'Flight Feel',
          sub: 'Tune gravity & wing flap strength',
          type: 'select',
          default: 1.0,
          options: [
            { value: 0.84, label: 'Floaty' },
            { value: 1.0, label: 'Balanced' },
            { value: 1.2, label: 'Snappy' },
          ],
        },
        {
          key: 'gapSize',
          label: 'Gate Gap',
          sub: 'Vertical opening size between rift pillars',
          type: 'select',
          default: 'standard',
          options: [
            { value: 'wide', label: 'Wide' },
            { value: 'standard', label: 'Standard' },
            { value: 'tight', label: 'Tight' },
          ],
        },
        {
          key: 'shields',
          label: 'Aegis Shield',
          sub: 'Auto-charge shield every 4 gates to survive 1 hit',
          type: 'toggle',
          default: true,
        },
      ], (nextCfg, key) => {
        cfg = nextCfg;
        if (key === 'difficulty' || key === 'gapSize') reset();
      });

      const cv = api.createCanvas();
      const { canvas, ctx } = cv;
      const juice = api.juice;

      // Hangar Modal
      const hangar = document.createElement('div');
      hangar.hidden = true;
      hangar.style.cssText =
        'position:absolute;inset:0;z-index:12;background:rgba(7,8,18,0.92);backdrop-filter:blur(10px);display:flex;flex-direction:column;padding:16px;';
      api.stage.appendChild(hangar);

      function getGlider() {
        return GLIDERS.find((g) => g.id === save.glider) || GLIDERS[0];
      }

      function openHangar() {
        hangar.hidden = false;
        hangar.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
            <div>
              <div style="font-size:17px;font-weight:800;">Glider Hangar</div>
              <div style="font-size:12px;color:#fde047;">◆ ${save.shards} Rift Shards</div>
            </div>
            <button type="button" id="fg-close" class="arc-icon-btn">&times;</button>
          </div>
          <div id="fg-list" style="display:flex;flex-direction:column;gap:8px;overflow-y:auto;"></div>
        `;
        hangar.querySelector('#fg-close').addEventListener('click', () => {
          api.sfx.click();
          hangar.hidden = true;
        });
        const list = hangar.querySelector('#fg-list');
        for (const gl of GLIDERS) {
          const owned = save.unlocked.includes(gl.id);
          const active = save.glider === gl.id;
          const canBuy = !owned && save.shards >= gl.cost;
          const row = document.createElement('div');
          row.style.cssText = `display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border-radius:14px;border:1px solid ${
            active ? gl.col : owned ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.08)'
          };background:${active ? rgba(gl.accent, 0.2) : 'rgba(255,255,255,0.05)'};`;
          row.innerHTML = `
            <div style="display:flex;align-items:center;gap:12px;">
              <span style="width:18px;height:18px;border-radius:50%;background:linear-gradient(135deg,${gl.col},${gl.accent});box-shadow:0 0 10px ${gl.trail};"></span>
              <div>
                <div style="font-size:14px;font-weight:800;color:#fff;">${gl.name}</div>
                <div style="font-size:11px;color:rgba(255,255,255,0.6);">${owned ? (active ? 'Equipped' : 'Owned') : `Unlock for ◆ ${gl.cost} Shards`}</div>
              </div>
            </div>
            <button type="button" class="arc-big-btn" style="padding:8px 14px;font-size:12px;background:${
              active ? '#4ade80' : owned ? '#f4f3ef' : canBuy ? '#facc15' : 'rgba(255,255,255,0.1)'
            };color:${active || owned || canBuy ? '#0b0c10' : 'rgba(255,255,255,0.45)'};">${active ? 'ACTIVE' : owned ? 'EQUIP' : `◆ ${gl.cost}`}</button>
          `;
          row.querySelector('button').addEventListener('click', () => {
            if (owned) {
              save.glider = gl.id;
              api.writeSave(save);
              api.sfx.score(6, 'celesta');
              openHangar();
            } else if (canBuy) {
              save.shards -= gl.cost;
              save.unlocked.push(gl.id);
              save.glider = gl.id;
              api.writeSave(save);
              api.sfx.fanfare(1);
              openHangar();
            } else {
              api.sfx.fail();
            }
          });
          list.appendChild(row);
        }
      }

      // Rain & background stars
      const rain = [];
      for (let i = 0; i < 48; i++) {
        rain.push({ x: Math.random(), y: Math.random(), len: 12 + Math.random() * 14, spd: 520 + Math.random() * 240 });
      }
      const bgStars = [];
      for (let i = 0; i < 45; i++) {
        bgStars.push({ x: Math.random(), y: Math.random() * 0.72, sz: 1 + Math.random() * 1.8, tw: Math.random() * 6 });
      }

      let bird = { y: 200, vy: 0, invuln: 0 };
      let gates = [];
      let rings = [];
      let trail = [];
      let score = 0;
      let runShards = 0;
      let shieldCharge = 0; // 0..5, at 5 shield is active!
      let started = false;
      let over = false;
      let scrollX = 0;
      let distSinceGate = 0;
      let biomeBlend = 0; // smoothly approaches Math.floor(score / 8) % 4
      let lightningAlpha = 0;
      let biomeToast = { text: '', life: 0 };

      function getMedal(sc) {
        if (sc >= 50) return { label: 'PLATINUM', col: '#e0f2fe', edge: '#38bdf8' };
        if (sc >= 35) return { label: 'GOLD', col: '#fde047', edge: '#f59e0b' };
        if (sc >= 20) return { label: 'SILVER', col: '#e2e8f0', edge: '#94a3b8' };
        if (sc >= 10) return { label: 'BRONZE', col: '#fdba74', edge: '#c2410c' };
        return null;
      }

      function spawnGate() {
        const gapBonus = cfg.gapSize === 'wide' ? 24 : cfg.gapSize === 'tight' ? -18 : 0;
        const gap = Math.max(116, Math.min(196, cv.h * 0.31 - score * 0.28 + gapBonus));
        const margin = 74;
        const baseCy = margin + gap / 2 + Math.random() * Math.max(40, cv.h - margin * 2 - gap);
        const bobAmp = score >= 7 && Math.random() < 0.42 ? Math.min(30, 12 + (score - 7) * 0.35) : 0;
        const g = {
          x: cv.w + 48,
          baseCy,
          cy: baseCy,
          gap,
          bobAmp,
          bobSpd: (1.2 + Math.random() * 0.75) * (cfg.difficulty === 'chill' ? 0.78 : cfg.difficulty === 'hardcore' ? 1.28 : 1),
          bobPhase: Math.random() * Math.PI * 2,
          passed: false,
        };
        gates.push(g);

        // Chance for Golden Bonus Ring floating between gates (grants Shards + Shield Charge!)
        if (Math.random() < 0.52) {
          const offset = (Math.random() < 0.5 ? -1 : 1) * (gap * 0.34 + 12);
          const ry = clamp(baseCy + offset, 58, cv.h - 72);
          rings.push({ x: cv.w + 48 + 114, y: ry, r: 17, got: false });
        }
      }

      function reset() {
        bird = { y: cv.h * 0.46, vy: 0, invuln: 0 };
        gates = [];
        rings = [];
        trail = [];
        score = 0;
        runShards = 0;
        shieldCharge = 0;
        started = false;
        over = false;
        distSinceGate = 0;
        biomeBlend = 0;
        lightningAlpha = 0;
        biomeToast = { text: BIOMES[0].name, life: 1.5 };
        api.setScore(0, '0');
      }

      function flap() {
        if (!hangar.hidden) return;
        if (over) { reset(); return; }
        started = true;
        bird.vy = -6.85 * Math.sqrt(Number(cfg.gravity) || 1);
        const gl = getGlider();
        const bx = cv.w * 0.28;
        juice.burst(bx - 10, bird.y + 4, [gl.trail, '#ffffff'], 6, { speed: 2.6, grav: 0.04, angle: Math.PI, spread: 0.9 });
        api.sfx.pop(1.25);
      }

      function onDown(e) {
        if (!hangar.hidden) return;
        e.preventDefault();
        flap();
      }
      function onKey(e) {
        if (!hangar.hidden) return;
        if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
          e.preventDefault();
          flap();
        }
      }
      canvas.addEventListener('pointerdown', onDown);
      window.addEventListener('keydown', onKey);

      api.setControls([
        { label: `Hangar (◆ ${save.shards})`, id: 'fg-hangar-btn', color: '#facc15', onClick: openHangar },
      ]);
      api.onReset(reset);
      reset();

      function syncHangarPill() {
        const b = document.getElementById('fg-hangar-btn');
        if (b) {
          const sp = b.querySelector('span:last-child');
          if (sp) sp.textContent = `Hangar (◆ ${save.shards})`;
        }
      }

      function handleCollision() {
        const bx = cv.w * 0.28;
        if (cfg.shields && shieldCharge >= 4) {
          // Auto-save with Shield Shatter VFX!
          shieldCharge = 0;
          bird.invuln = 1.5;
          bird.vy = -5.8;
          bird.y = clamp(bird.y, 60, cv.h - 90);
          juice.shake(12, 0.86);
          juice.hitstop(65);
          juice.flash('#38bdf8', 0.4);
          juice.burst(bx, bird.y, ['#38bdf8', '#e0f2fe', '#ffffff'], 34, { speed: 6.5, shape: 'rect' });
          juice.popup(bx + 24, bird.y - 24, 'SHIELD SAVED!', '#7dd3fc', 17);
          api.sfx.explosion(false);
          api.sfx.playInstrument(81, { patch: 'celesta', dur: 0.45, vol: 0.2 });
          return;
        }
        over = true;
        if (score > save.best) {
          save.best = score;
          api.writeSave(save);
        }
        juice.shake(10, 0.85);
        juice.flash('#f43f5e', 0.3);
        juice.burst(bx, bird.y, [getGlider().col, '#f43f5e', '#ffffff'], 28, { speed: 6 });
        api.sfx.fail();
      }

      function drawGlider(x, y, vy, gl, t) {
        ctx.save();
        ctx.translate(x, y);
        const angle = clamp(vy * 0.068, -0.55, 0.9);
        ctx.rotate(angle);

        if (gl.id === 'paper') {
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.moveTo(18, 0);
          ctx.lineTo(-14, -11);
          ctx.lineTo(-9, 0);
          ctx.lineTo(-14, 11);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#bae6fd';
          ctx.beginPath();
          ctx.moveTo(18, 0);
          ctx.lineTo(-9, 0);
          ctx.lineTo(-14, 11);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(18, 0);
          ctx.lineTo(-9, 0);
          ctx.stroke();
        } else if (gl.id === 'falcon') {
          ctx.fillStyle = '#0f172a';
          ctx.strokeStyle = '#22d3ee';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(19, 0);
          ctx.lineTo(-8, -14);
          ctx.lineTo(-14, -4);
          ctx.lineTo(-14, 4);
          ctx.lineTo(-8, 14);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Thruster glow
          ctx.fillStyle = '#818cf8';
          ctx.beginPath();
          ctx.arc(-15, 0, 4 + Math.sin(t * 25) * 1.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (gl.id === 'moth') {
          const flapY = Math.sin(t * 18) * 7;
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.ellipse(-3, -6 + flapY * 0.4, 12, 7, -0.4, 0, Math.PI * 2);
          ctx.ellipse(-3, 6 - flapY * 0.4, 12, 7, 0.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fb7185';
          ctx.beginPath();
          ctx.ellipse(2, 0, 12, 5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(11, -1, 2.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (gl.id === 'bee') {
          // Crisp pixel bee
          const wingY = Math.sin(t * 32) * 3;
          ctx.fillStyle = 'rgba(224,242,254,0.85)';
          ctx.fillRect(-6, -15 + wingY, 10, 7);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(-12, -8, 24, 16);
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(-5, -8, 5, 16);
          ctx.fillRect(4, -8, 4, 16);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(8, -5, 4, 4);
          ctx.fillStyle = '#000';
          ctx.fillRect(10, -4, 2, 2);
        } else {
          // Void Phoenix
          const wing = Math.sin(t * 14) * 8;
          ctx.fillStyle = '#a855f7';
          ctx.shadowColor = '#f472b6';
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.moveTo(19, 0);
          ctx.lineTo(-4, -16 + wing * 0.5);
          ctx.lineTo(-15, -5);
          ctx.lineTo(-20, 0);
          ctx.lineTo(-15, 5);
          ctx.lineTo(-4, 16 - wing * 0.5);
          ctx.closePath();
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.fillStyle = '#fb923c';
          ctx.beginPath();
          ctx.moveTo(16, 0);
          ctx.lineTo(-8, -5);
          ctx.lineTo(-8, 5);
          ctx.closePath();
          ctx.fill();
        }

        // Shield bubble when full
        if (shieldCharge >= 4) {
          ctx.strokeStyle = `rgba(56,189,248,${0.65 + 0.3 * Math.sin(t * 8)})`;
          ctx.fillStyle = 'rgba(56,189,248,0.16)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(0, 0, 22, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      let alive = true;
      let raf = 0;
      let lastT = performance.now();

      function frame(now) {
        if (!alive) return;
        const dtMs = Math.min(50, now - lastT);
        const dt = dtMs / 1000;
        const scale60 = dt * 60;
        lastT = now;
        const t = now / 1000;
        const frozen = juice.step(dtMs);

        const bx = cv.w * 0.28;
        const speed = 2.45 + Math.min(1.4, score * 0.022);
        const targetBiomeFloat = Math.floor(score / 8);
        biomeBlend += (targetBiomeFloat - biomeBlend) * Math.min(1, dt * 1.8);
        const bIdx0 = Math.floor(biomeBlend) % BIOMES.length;
        const bIdx1 = (bIdx0 + 1) % BIOMES.length;
        const bf = biomeBlend - Math.floor(biomeBlend);
        const curBiomeIdx = targetBiomeFloat % BIOMES.length;

        const skyTop = lerpHex(BIOMES[bIdx0].top, BIOMES[bIdx1].top, bf);
        const skyMid = lerpHex(BIOMES[bIdx0].mid, BIOMES[bIdx1].mid, bf);
        const skyBot = lerpHex(BIOMES[bIdx0].bot, BIOMES[bIdx1].bot, bf);
        const hill1 = lerpHex(BIOMES[bIdx0].hill1, BIOMES[bIdx1].hill1, bf);
        const hill2 = lerpHex(BIOMES[bIdx0].hill2, BIOMES[bIdx1].hill2, bf);
        const gateCol = lerpHex(BIOMES[bIdx0].gate, BIOMES[bIdx1].gate, bf);
        const edgeCol = lerpHex(BIOMES[bIdx0].edge, BIOMES[bIdx1].edge, bf);

        if (!over && !frozen && hangar.hidden) {
          scrollX += speed * scale60;
          if (biomeToast.life > 0) biomeToast.life -= dt;
          if (bird.invuln > 0) bird.invuln = Math.max(0, bird.invuln - dt);

          // Thunderstorm subtle lightning
          if (curBiomeIdx === 2) {
            if (lightningAlpha > 0) lightningAlpha = Math.max(0, lightningAlpha - dt * 2.8);
            else if (Math.random() < 0.005) lightningAlpha = 0.42;
          } else {
            lightningAlpha = 0;
          }

          if (started) {
            bird.vy = Math.min(9.5, bird.vy + 0.31 * scale60);
            bird.y += bird.vy * scale60;
            trail.push({ x: bx, y: bird.y });
            if (trail.length > 18) trail.shift();
            for (const tp of trail) tp.x -= speed * scale60;

            distSinceGate += speed * scale60;
            const gateSpacing = Math.max(212, Math.min(248, cv.w * 0.65));
            if (distSinceGate >= gateSpacing || !gates.length) {
              distSinceGate = 0;
              spawnGate();
            }

            // Gates update & collision
            for (let i = gates.length - 1; i >= 0; i--) {
              const g = gates[i];
              g.x -= speed * scale60;
              g.cy = g.baseCy + (g.bobAmp > 0 ? Math.sin(t * g.bobSpd + g.bobPhase) * g.bobAmp : 0);

              if (!g.passed && g.x + 26 < bx) {
                g.passed = true;
                const prevBiome = Math.floor(score / 8) % BIOMES.length;
                score++;
                runShards++;
                save.shards++;
                if (score > save.best) save.best = score;
                api.writeSave(save);
                syncHangarPill();
                api.setScore(score, String(score));

                if (shieldCharge < 4) {
                  shieldCharge++;
                  if (shieldCharge === 4) {
                    api.sfx.fanfare(0);
                    juice.popup(bx, bird.y - 26, 'AEGIS SHIELD READY!', '#38bdf8', 15);
                  }
                }
                api.sfx.score(score, 'rhodes');

                const nextBiome = Math.floor(score / 8) % BIOMES.length;
                if (nextBiome !== prevBiome) {
                  biomeToast = { text: BIOMES[nextBiome].name, life: 2.2 };
                  api.sfx.fanfare(1);
                }
              }

              // Forgiving hitbox check
              if (bird.invuln <= 0 && Math.abs(bx - g.x) < 24 + 9) {
                if (bird.y - 9 < g.cy - g.gap / 2 || bird.y + 9 > g.cy + g.gap / 2) {
                  handleCollision();
                }
              }

              if (g.x < -70) gates.splice(i, 1);
            }

            // Golden Bonus Rings (grant +3 Shards AND +1 Aegis Shield Charge!)
            for (let i = rings.length - 1; i >= 0; i--) {
              const rg = rings[i];
              rg.x -= speed * scale60;
              if (!rg.got && Math.hypot(bx - rg.x, bird.y - rg.y) < rg.r + 16) {
                rg.got = true;
                runShards += 3;
                save.shards += 3;
                let ringMsg = '+3 SHARDS!';
                if (shieldCharge < 4) {
                  shieldCharge++;
                  ringMsg = shieldCharge === 4 ? 'SHIELD READY! +3◆' : '+3◆ · +1 SHIELD';
                }
                api.writeSave(save);
                syncHangarPill();
                api.sfx.playInstrument(81, { patch: 'celesta', dur: 0.35, vol: 0.18 });
                api.sfx.playInstrument(88, { patch: 'celesta', when: api.sfx.now() + 0.06, dur: 0.4, vol: 0.16 });
                juice.burst(rg.x, rg.y, ['#fde047', '#f59e0b', '#ffffff'], 20, { speed: 5 });
                juice.popup(rg.x, rg.y - 16, ringMsg, '#fde047', 16);
              }
              if (rg.x < -40 || rg.got) rings.splice(i, 1);
            }

            if (bird.y < 14 || bird.y > cv.h - 24) {
              if (bird.invuln <= 0) handleCollision();
              else bird.y = clamp(bird.y, 16, cv.h - 28);
            }
          } else {
            bird.y = cv.h * 0.45 + Math.sin(t * 3.2) * 10;
          }
        }

        // Render Parallax Biome World
        ctx.save();
        juice.applyCamera(ctx);

        const sky = ctx.createLinearGradient(0, 0, 0, cv.h);
        sky.addColorStop(0, skyTop);
        sky.addColorStop(0.55, skyMid);
        sky.addColorStop(1, skyBot);
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, cv.w, cv.h);

        // Stars (stronger in Neon / Void)
        const starAlpha = curBiomeIdx === 0 ? 0.25 : 0.72;
        for (const s of bgStars) {
          ctx.fillStyle = `rgba(255,255,255,${starAlpha * (0.4 + 0.6 * Math.sin(t * 2.5 + s.tw))})`;
          ctx.fillRect(s.x * cv.w, s.y * cv.h, s.sz, s.sz);
        }

        // Far parallax layer (peaks / spires / storm clouds / void monoliths)
        ctx.fillStyle = hill1;
        ctx.beginPath();
        ctx.moveTo(0, cv.h);
        const segW = 72;
        const off1 = (scrollX * 0.22) % segW;
        for (let x = -segW; x <= cv.w + segW; x += segW) {
          const idx = Math.floor((x + scrollX * 0.22) / segW);
          const peakH = 85 + Math.abs(Math.sin(idx * 1.7)) * 85;
          if (curBiomeIdx === 1) {
            ctx.lineTo(x - off1, cv.h - peakH);
            ctx.lineTo(x - off1 + segW * 0.72, cv.h - peakH);
            ctx.lineTo(x - off1 + segW * 0.72, cv.h - 30);
          } else {
            ctx.lineTo(x - off1 + segW * 0.5, cv.h - peakH);
            ctx.lineTo(x - off1 + segW, cv.h - 32);
          }
        }
        ctx.lineTo(cv.w, cv.h);
        ctx.closePath();
        ctx.fill();

        // Near parallax silhouette layer
        ctx.fillStyle = hill2;
        ctx.beginPath();
        ctx.moveTo(0, cv.h);
        const segW2 = 54;
        const off2 = (scrollX * 0.45) % segW2;
        for (let x = -segW2; x <= cv.w + segW2; x += segW2) {
          const idx = Math.floor((x + scrollX * 0.45) / segW2);
          const peakH = 44 + Math.abs(Math.cos(idx * 2.3)) * 52;
          ctx.lineTo(x - off2 + segW2 * 0.5, cv.h - peakH);
          ctx.lineTo(x - off2 + segW2, cv.h - 16);
        }
        ctx.lineTo(cv.w, cv.h);
        ctx.closePath();
        ctx.fill();

        // Thunderstorm animated rain streaks & subtle lightning
        if (curBiomeIdx === 2) {
          ctx.strokeStyle = 'rgba(186,230,253,0.34)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          for (const r of rain) {
            r.y = (r.y + (r.spd * dt) / cv.h) % 1;
            r.x = (r.x - (r.spd * 0.22 * dt) / cv.w + 1) % 1;
            const rx = r.x * cv.w;
            const ry = r.y * cv.h;
            ctx.moveTo(rx, ry);
            ctx.lineTo(rx - 4, ry + r.len);
          }
          ctx.stroke();
          if (lightningAlpha > 0.01) {
            ctx.fillStyle = `rgba(224,242,254,${lightningAlpha})`;
            ctx.fillRect(0, 0, cv.w, cv.h);
          }
        }

        // Draw Crystalline Gates
        for (const g of gates) {
          const gw = 50;
          const topH = Math.max(0, g.cy - g.gap / 2);
          const botY = g.cy + g.gap / 2;
          const botH = Math.max(0, cv.h - botY);

          const gGrad = ctx.createLinearGradient(g.x - gw / 2, 0, g.x + gw / 2, 0);
          gGrad.addColorStop(0, 'rgba(15,18,32,0.92)');
          gGrad.addColorStop(0.5, gateCol);
          gGrad.addColorStop(1, 'rgba(15,18,32,0.92)');

          ctx.fillStyle = gGrad;
          ctx.strokeStyle = edgeCol;
          ctx.lineWidth = 2;

          // Top pillar
          ctx.beginPath();
          ctx.roundRect(g.x - gw / 2, -10, gw, topH + 10, [0, 0, 12, 12]);
          ctx.fill();
          ctx.stroke();

          // Bottom pillar
          ctx.beginPath();
          ctx.roundRect(g.x - gw / 2, botY, gw, botH + 10, [12, 12, 0, 0]);
          ctx.fill();
          ctx.stroke();

          // Glowing inner crystal line
          ctx.fillStyle = 'rgba(255,255,255,0.28)';
          ctx.fillRect(g.x - 4, 0, 8, Math.max(0, topH - 12));
          ctx.fillRect(g.x - 4, botY + 12, 8, Math.max(0, botH - 12));
        }

        // Draw Golden Bonus Rings
        for (const rg of rings) {
          ctx.save();
          ctx.translate(rg.x, rg.y);
          const scaleX = 0.55 + 0.45 * Math.abs(Math.cos(t * 4.5 + rg.x * 0.02));
          ctx.scale(scaleX, 1);
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 4;
          ctx.shadowColor = '#f59e0b';
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.arc(0, 0, rg.r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.shadowBlur = 0;
          ctx.restore();
        }

        // Glider trail
        const gl = getGlider();
        for (let i = 0; i < trail.length; i++) {
          const tp = trail[i];
          const a = (i + 1) / trail.length;
          ctx.fillStyle = rgba(gl.trail, a * 0.45);
          ctx.beginPath();
          ctx.arc(tp.x, tp.y, 2 + a * 4.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Draw Glider (blinks gently while invulnerable)
        if (bird.invuln <= 0 || Math.floor(t * 18) % 2 === 0) {
          drawGlider(bx, bird.y, bird.vy, gl, t);
        }

        // Top HUD: Big Score + Shield Meter + Shards
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.font = '900 40px sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.shadowColor = 'rgba(0,0,0,0.6)';
        ctx.shadowBlur = 10;
        ctx.fillText(String(score), cv.w / 2, 16);
        ctx.shadowBlur = 0;

        // 4-segment Shield Meter top-left
        ctx.textAlign = 'left';
        ctx.font = '800 10px sans-serif';
        ctx.fillStyle = shieldCharge >= 4 ? '#38bdf8' : 'rgba(255,255,255,0.65)';
        ctx.fillText(shieldCharge >= 4 ? 'SHIELD ACTIVE' : 'SHIELD', 12, 14);
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = i < shieldCharge ? (shieldCharge >= 4 ? '#38bdf8' : '#818cf8') : 'rgba(255,255,255,0.16)';
          ctx.beginPath();
          ctx.roundRect(12 + i * 18, 28, 15, 6, 3);
          ctx.fill();
        }

        // Shards top-right
        ctx.textAlign = 'right';
        ctx.font = '800 12px sans-serif';
        ctx.fillStyle = '#fde047';
        ctx.fillText(`◆ ${save.shards}`, cv.w - 12, 16);

        // Biome toast banner
        if (biomeToast.life > 0 && !over) {
          ctx.save();
          ctx.globalAlpha = Math.min(1, biomeToast.life * 1.4);
          ctx.textAlign = 'center';
          ctx.font = '800 12px sans-serif';
          ctx.fillStyle = edgeCol;
          ctx.fillText(biomeToast.text.toUpperCase(), cv.w / 2, 66);
          ctx.restore();
        }

        if (!started && !over) {
          ctx.textAlign = 'center';
          ctx.font = '700 15px sans-serif';
          ctx.fillStyle = 'rgba(255,255,255,0.88)';
          ctx.fillText('Tap to glide through the Rift', cv.w / 2, cv.h * 0.66);
          ctx.font = '500 12px sans-serif';
          ctx.fillStyle = 'rgba(255,255,255,0.6)';
          ctx.fillText('Collect Golden Rings (+3 ◆) · 4 Gates = Aegis Shield', cv.w / 2, cv.h * 0.66 + 22);
        }

        juice.drawFX(ctx, cv.w, cv.h);

        if (over) {
          ctx.fillStyle = 'rgba(6,7,16,0.82)';
          ctx.fillRect(0, 0, cv.w, cv.h);
          ctx.textAlign = 'center';
          const medal = getMedal(score);
          if (medal) {
            ctx.fillStyle = medal.col;
            ctx.strokeStyle = medal.edge;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(cv.w / 2, cv.h / 2 - 74, 24, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#0b0c10';
            ctx.font = '900 10px sans-serif';
            ctx.textBaseline = 'middle';
            ctx.fillText(medal.label.slice(0, 4), cv.w / 2, cv.h / 2 - 74);
            ctx.fillStyle = medal.col;
            ctx.font = '800 12px sans-serif';
            ctx.fillText(`${medal.label} MEDAL`, cv.w / 2, cv.h / 2 - 38);
          }
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#ffffff';
          ctx.font = '800 34px sans-serif';
          ctx.fillText(`Gates ${score}`, cv.w / 2, cv.h / 2 - 6);
          ctx.fillStyle = '#fde047';
          ctx.font = '700 13.5px sans-serif';
          ctx.fillText(`+${runShards} Rift Shards · Best ${save.best}`, cv.w / 2, cv.h / 2 + 24);
          ctx.fillStyle = 'rgba(255,255,255,0.65)';
          ctx.font = '500 13.5px sans-serif';
          ctx.fillText('Tap to fly again · Open Hangar below for gliders', cv.w / 2, cv.h / 2 + 54);
        }

        ctx.restore();
        raf = requestAnimationFrame(frame);
      }

      raf = requestAnimationFrame(frame);

      return () => {
        alive = false;
        cancelAnimationFrame(raf);
        canvas.removeEventListener('pointerdown', onDown);
        window.removeEventListener('keydown', onKey);
        cv.destroy();
      };
    },
  });
})();
