/* ==========================================================================
   ffc-mobile.js — Game-by-Game Custom Mobile & Landscape Runtime for LLC + FFC
   Injected at the top of <head> by sw.js:
   1. Enforces mobile viewport & zero horizontal overflow (portrait + landscape)
   2. Scales oversized canvases proportionally on load, resize & orientationchange
   3. Shows a sleek dismissible "Turn phone sideways" pill on widescreen games
   4. Bridges touch -> mouse events on canvas games lacking touch listeners
   5. Mounts tailored, game-specific touch controls from GAME_PROFILES (and
      NEVER slaps generic arrows onto games with native controls or hotkeys!)
   ========================================================================== */
(() => {
  if (window.__FFC_MOBILE_SHIM__) return;
  window.__FFC_MOBILE_SHIM__ = true;

  let hasKeyListeners = false;
  let hasTouchListeners = false;
  let hasMouseCanvasListeners = false;

  // ---- Per-Game Custom Mobile Profiles ----
  // Every game gets ONLY the exact controls that actually fit how it plays.
  const GAME_PROFILES = [
    // Little Guys Battle: NO arrows! Scrollable Unit Picker & Brush Strip above its own mobile-dock
    {
      match: /\/battle\b/i,
      mode: 'strip',
      landscape: true,
      dockBottom: 62,
      toggleLift: 116,
      toggleLiftLand: 110,
      toggleLabel: '⚔️ Units',
      buttons: [
        { label: '⚔️ Sword',   spec: { key: '1', code: 'Digit1', keyCode: 49 }, select: true, initialSelected: true },
        { label: '🏹 Archer',  spec: { key: '2', code: 'Digit2', keyCode: 50 }, select: true },
        { label: '🛡 Shield',  spec: { key: '3', code: 'Digit3', keyCode: 51 }, select: true },
        { label: '🔫 Gun',     spec: { key: '4', code: 'Digit4', keyCode: 52 }, select: true },
        { label: '🗿 Giant',   spec: { key: '5', code: 'Digit5', keyCode: 53 }, select: true },
        { label: '🚀 RPG',     spec: { key: '6', code: 'Digit6', keyCode: 54 }, select: true },
        { label: '🗡 Hobbit',  spec: { key: '7', code: 'Digit7', keyCode: 55 }, select: true },
        { label: '🧟 Zombie',  spec: { key: '8', code: 'Digit8', keyCode: 56 }, select: true },
        { label: '🎯 Sniper',  spec: { key: '9', code: 'Digit9', keyCode: 57 }, select: true },
        { label: '💣 Bomber',  spec: { key: 'b', code: 'KeyB',   keyCode: 66 }, select: true },
        { label: '🪓 Savage',  spec: { key: 'v', code: 'KeyV',   keyCode: 86 }, select: true },
        { label: '⚙️ Arsenal', spec: { key: 'a', code: 'KeyA',   keyCode: 65 }, select: true },
        { label: '💪 Bulk',    spec: { key: 'k', code: 'KeyK',   keyCode: 75 }, select: true },
        { label: '🔥 Flame',   spec: { key: 'f', code: 'KeyF',   keyCode: 70 }, select: true },
        { label: '🪨 Basalt',  spec: { key: '0', code: 'Digit0', keyCode: 48 }, select: true },
        { sep: true },
        { label: 'Brush −',    spec: { key: '[', code: 'BracketLeft',  keyCode: 219 } },
        { label: 'Brush +',    spec: { key: ']', code: 'BracketRight', keyCode: 221 } },
      ],
    },
    // Cast: Left/Right movement + Cast/Reel Space (NO Up/Down!)
    {
      match: /\/cast\b/i,
      mode: 'lr',
      landscape: true,
      actions: [
        { label: 'CAST · REEL', primary: true, specs: [{ key: ' ', code: 'Space', keyCode: 32 }] },
      ],
    },
    // Bulwark: Left/Right aim + W/Space Fire + P Pause
    {
      match: /\/bulwark\b/i,
      mode: 'lr',
      landscape: true,
      actions: [
        { label: 'PAUSE', specs: [{ key: 'p', code: 'KeyP', keyCode: 80 }] },
        { label: 'SHIELD', specs: [{ key: 'w', code: 'KeyW', keyCode: 87 }, { key: 'ArrowUp', code: 'ArrowUp', keyCode: 38 }] },
        { label: 'FIRE · PULSE', primary: true, specs: [{ key: ' ', code: 'Space', keyCode: 32 }] },
      ],
    },
    // WAM: Up/Down lanes + 1/2/3 skills + K + Attack (NO Left/Right arrows!)
    {
      match: /\/wam\b/i,
      mode: 'ud',
      landscape: true,
      actionsCols: 3,
      actions: [
        { label: '1', specs: [{ key: '1', code: 'Digit1', keyCode: 49 }] },
        { label: '2', specs: [{ key: '2', code: 'Digit2', keyCode: 50 }] },
        { label: '3', specs: [{ key: '3', code: 'Digit3', keyCode: 51 }] },
        { label: 'SKILL', specs: [{ key: 'k', code: 'KeyK', keyCode: 75 }] },
        { label: 'PAUSE', specs: [{ key: 'p', code: 'KeyP', keyCode: 80 }] },
        { label: 'STRIKE', primary: true, specs: [{ key: 'j', code: 'KeyJ', keyCode: 74 }, { key: ' ', code: 'Space', keyCode: 32 }] },
      ],
    },
    // Mine: 4-way dig + Space Action + Zoom -/+
    {
      match: /\/mine\b/i,
      mode: 'dpad',
      landscape: true,
      actions: [
        { label: 'ZOOM −', specs: [{ key: '-', code: 'Minus', keyCode: 189 }] },
        { label: 'ZOOM +', specs: [{ key: '+', code: 'Equal', keyCode: 187 }] },
        { label: 'MINE · ACT', primary: true, specs: [{ key: ' ', code: 'Space', keyCode: 32 }] },
      ],
    },
    // Nexus Tank Remastered: 4-way + Boost + Skills 1/2/3 + Fire
    {
      match: /\/nexus-tank-remastered\b/i,
      mode: 'dpad',
      landscape: true,
      actionsCols: 3,
      actions: [
        { label: '1', specs: [{ key: '1', code: 'Digit1', keyCode: 49 }] },
        { label: '2', specs: [{ key: '2', code: 'Digit2', keyCode: 50 }] },
        { label: '3', specs: [{ key: '3', code: 'Digit3', keyCode: 51 }] },
        { label: 'BOOST', specs: [{ key: 'Shift', code: 'ShiftLeft', keyCode: 16 }] },
        { label: 'FIRE', primary: true, specs: [{ key: ' ', code: 'Space', keyCode: 32 }] },
      ],
    },
    // Pixel Museum: 4-way walk + Map + Inspect
    {
      match: /\/pixel-museum\b/i,
      mode: 'dpad',
      landscape: true,
      actions: [
        { label: 'MAP', specs: [{ key: 'm', code: 'KeyM', keyCode: 77 }] },
        { label: 'BACK', specs: [{ key: 'Escape', code: 'Escape', keyCode: 27 }] },
        { label: 'INSPECT', primary: true, specs: [{ key: ' ', code: 'Space', keyCode: 32 }, { key: 'Enter', code: 'Enter', keyCode: 13 }] },
      ],
    },
    // GD Wave (FFC): NO arrows! Single thumb Hold button (Space + canvas press)
    {
      match: /unblocked3\b/i,
      mode: 'hold',
      landscape: true,
      holdLabel: 'HOLD · WAVE',
      holdSpec: { key: ' ', code: 'Space', keyCode: 32 },
      holdMouseOnCanvas: true,
    },
    // 3D Physics Sandbox (FFC): 4-way + Reset + Jump
    {
      match: /unblocked6\b/i,
      mode: 'dpad',
      landscape: true,
      actions: [
        { label: 'RESET', specs: [{ key: 'r', code: 'KeyR', keyCode: 82 }] },
        { label: 'GRAB', specs: [{ key: 'e', code: 'KeyE', keyCode: 69 }] },
        { label: 'JUMP', primary: true, specs: [{ key: ' ', code: 'Space', keyCode: 32 }] },
      ],
    },
    // Deep Sea (FFC): 4-way swim + Boost
    {
      match: /\/deepsea\b/i,
      mode: 'dpad',
      landscape: true,
      actions: [
        { label: 'BOOST', primary: true, specs: [{ key: ' ', code: 'Space', keyCode: 32 }] },
      ],
    },
    // Stickman (FFC): Side-scroller Left/Right + Jump + Z/X (NO Down!)
    {
      match: /\/stickman\b/i,
      mode: 'lr',
      landscape: true,
      actions: [
        { label: 'Z', specs: [{ key: 'z', code: 'KeyZ', keyCode: 90 }] },
        { label: 'X', specs: [{ key: 'x', code: 'KeyX', keyCode: 88 }] },
        { label: 'JUMP', primary: true, specs: [{ key: ' ', code: 'Space', keyCode: 32 }, { key: 'ArrowUp', code: 'ArrowUp', keyCode: 38 }, { key: 'w', code: 'KeyW', keyCode: 87 }] },
      ],
    },
    // Undertale-ish (FFC): 4-way + Fight (Z) + Back (X)
    {
      match: /unblocked10\b/i,
      mode: 'dpad',
      landscape: true,
      actions: [
        { label: 'Z · ACT', specs: [{ key: 'z', code: 'KeyZ', keyCode: 90 }, { key: 'Enter', code: 'Enter', keyCode: 13 }] },
        { label: 'X · BACK', specs: [{ key: 'x', code: 'KeyX', keyCode: 88 }, { key: 'Shift', code: 'ShiftLeft', keyCode: 16 }] },
      ],
    },
    // Native-mobile or pure touch/click games — NEVER mount generic controls!
    {
      match: /\/(liep|nexus-maze|binding-of-ashaad|terra|escape-ca|obby|perspective|sandbox|the-void|tank|planet-lab|tboiq|sea-of-thought|the-cottage)\b/i,
      mode: 'none',
      landscape: true,
    },
    {
      match: /\/(rng|brainrot-clicker|forge|alembic|destruction|landry-phone|maggie|ddom|side-by-side|culture-of-your-life|ai-quiz|roguelike-quiz|movie|atlas|pixel-art|stickyboard|sprout|themango|pc|like|unblocked4|unblocked13|unblocked25)\b/i,
      mode: 'none',
      landscape: false,
    },
  ];

  function getGameProfile() {
    const p = window.location.pathname || '';
    for (const prof of GAME_PROFILES) {
      if (prof.match.test(p)) return prof;
    }
    return null;
  }

  function prefersLandscape() {
    const prof = getGameProfile();
    if (prof && typeof prof.landscape === 'boolean') return prof.landscape;
    const cvs = document.querySelectorAll('canvas');
    for (const cv of cvs) {
      if (cv.width >= 480 && cv.height >= 220 && cv.width / cv.height >= 1.45) {
        return true;
      }
    }
    return false;
  }

  // 1. Sniff event registrations BEFORE page scripts execute
  const origAdd = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function (type, listener, options) {
    if (type === 'keydown' || type === 'keyup' || type === 'keypress') {
      hasKeyListeners = true;
    } else if (type === 'touchstart' || type === 'pointerdown') {
      hasTouchListeners = true;
    } else if (
      (type === 'mousedown' || type === 'mousemove' || type === 'click') &&
      this &&
      this.tagName === 'CANVAS'
    ) {
      hasMouseCanvasListeners = true;
    }
    return origAdd.call(this, type, listener, options);
  };

  const isTouchOrNarrow = () =>
    Math.min(window.innerWidth, window.innerHeight) <= 900 ||
    'ontouchstart' in window ||
    (navigator.maxTouchPoints && navigator.maxTouchPoints > 0);

  // 2. Ensure proper mobile viewport meta
  function ensureViewport() {
    let vp = document.querySelector('meta[name="viewport"]');
    if (!vp) {
      vp = document.createElement('meta');
      vp.name = 'viewport';
      (document.head || document.documentElement).prepend(vp);
    }
    const content = vp.getAttribute('content') || '';
    if (!content.includes('width=device-width')) {
      vp.setAttribute(
        'content',
        'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover'
      );
    }
  }

  // 3. Scale any canvas whose CSS box overflows the mobile viewport
  function fitCanvases() {
    if (!isTouchOrNarrow()) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (!vw || !vh) return;
    document.querySelectorAll('canvas').forEach((cv) => {
      if (cv.dataset.ffcNoFit === '1') return;
      const natW = cv.width || 0;
      const natH = cv.height || 0;
      if (natW < 80 || natH < 80) return;

      const rect = cv.getBoundingClientRect();
      const shouldFit = rect.width > vw + 2 || rect.height > vh + 2 || cv.dataset.ffcFitted === '1';
      if (shouldFit) {
        const aspect = natW / natH;
        let targetW = Math.min(Math.max(natW, vw), vw);
        let targetH = targetW / aspect;
        if (targetH > vh) {
          targetH = vh;
          targetW = targetH * aspect;
        }
        cv.dataset.ffcFitted = '1';
        cv.style.width = `${Math.floor(targetW)}px`;
        cv.style.height = `${Math.floor(targetH)}px`;
        cv.style.maxWidth = '100vw';
        cv.style.maxHeight = '100dvh';
      }
    });
  }

  // 4. Dismissible "Turn phone sideways" hint pill for landscape-preferred games in portrait
  let rotateHintMounted = false;
  function maybeMountRotateHint() {
    if (rotateHintMounted || !isTouchOrNarrow()) return;
    if (window.innerWidth >= window.innerHeight) return;
    if (window.innerWidth > 600) return;
    if (!prefersLandscape()) return;

    const dismissKey = 'llc-rot-dismiss:' + window.location.pathname;
    try { if (sessionStorage.getItem(dismissKey) === '1') return; } catch (_) {}

    rotateHintMounted = true;
    const pill = document.createElement('div');
    pill.className = 'llc-rotate-hint';
    pill.setAttribute('role', 'status');
    pill.innerHTML = `
      <span class="llc-rotate-icon" aria-hidden="true">📱</span>
      <span>Turn phone sideways for widescreen</span>
      <button type="button" class="llc-rotate-close" aria-label="Dismiss">&times;</button>
    `;
    pill.querySelector('.llc-rotate-close').addEventListener('click', () => {
      pill.hidden = true;
      try { sessionStorage.setItem(dismissKey, '1'); } catch (_) {}
    });
    document.body.appendChild(pill);
  }

  // 5. Bridge touch events to mouse events on canvas games that only listen for mouse
  function attachTouchToMouseBridge() {
    if (!isTouchOrNarrow()) return;
    document.querySelectorAll('canvas').forEach((cv) => {
      if (cv.dataset.ffcTouchBridge) return;
      cv.dataset.ffcTouchBridge = '1';
      if (hasTouchListeners && !hasMouseCanvasListeners) return;

      const fireMouse = (mouseType, touch) => {
        if (!touch) return;
        const ev = new MouseEvent(mouseType, {
          bubbles: true,
          cancelable: true,
          view: window,
          clientX: touch.clientX,
          clientY: touch.clientY,
          screenX: touch.screenX,
          screenY: touch.screenY,
          button: 0,
          buttons: mouseType === 'mouseup' ? 0 : 1,
        });
        cv.dispatchEvent(ev);
      };

      let activeTouch = false;
      origAdd.call(cv, 'touchstart', (e) => {
        if (hasTouchListeners) return;
        const t = e.changedTouches && e.changedTouches[0];
        if (!t) return;
        activeTouch = true;
        fireMouse('mousedown', t);
      }, { passive: true });
      origAdd.call(cv, 'touchmove', (e) => {
        if (hasTouchListeners || !activeTouch) return;
        const t = e.changedTouches && e.changedTouches[0];
        if (!t) return;
        fireMouse('mousemove', t);
      }, { passive: true });
      origAdd.call(cv, 'touchend', (e) => {
        if (hasTouchListeners || !activeTouch) return;
        const t = e.changedTouches && e.changedTouches[0];
        activeTouch = false;
        fireMouse('mouseup', t);
      }, { passive: true });
    });
  }

  // 6. Synthetic keyboard event dispatcher
  function dispatchKey(type, spec) {
    const targets = [
      document.activeElement && document.activeElement !== document.body ? document.activeElement : null,
      document,
      window,
    ].filter(Boolean);
    const ev = new KeyboardEvent(type, {
      key: spec.key,
      code: spec.code,
      keyCode: spec.keyCode,
      which: spec.keyCode,
      bubbles: true,
      cancelable: true,
    });
    try {
      Object.defineProperty(ev, 'keyCode', { get: () => spec.keyCode });
      Object.defineProperty(ev, 'which', { get: () => spec.keyCode });
    } catch (_) {}
    window.dispatchEvent(ev);
    document.dispatchEvent(ev);
    if (targets[0] && targets[0] !== document && targets[0] !== window) {
      targets[0].dispatchEvent(ev);
    }
  }

  const DIR_SPECS = {
    up:    [{ key: 'ArrowUp',    code: 'ArrowUp',    keyCode: 38 }, { key: 'w', code: 'KeyW', keyCode: 87 }],
    down:  [{ key: 'ArrowDown',  code: 'ArrowDown',  keyCode: 40 }, { key: 's', code: 'KeyS', keyCode: 83 }],
    left:  [{ key: 'ArrowLeft',  code: 'ArrowLeft',  keyCode: 37 }, { key: 'a', code: 'KeyA', keyCode: 65 }],
    right: [{ key: 'ArrowRight', code: 'ArrowRight', keyCode: 39 }, { key: 'd', code: 'KeyD', keyCode: 68 }],
  };

  function hasNativeVirtualControls() {
    return !!document.querySelector(
      '#mobile-dock, #mobilePad, .mobile-pad, .mobile-touch-hud, .mobile-topbar, .boa-mobile-pad, .liep-mobile-pad, #pad-left, #mobActions, [id*="dpad" i], [class*="dpad" i], [id*="joystick" i], [class*="joystick" i], [id*="joy-" i], [class*="joy-" i], [id*="touch-controls" i], [class*="touch-controls" i], [class*="mobile-controls" i]'
    );
  }

  function isTextFormFocused() {
    const el = document.activeElement;
    return !!(el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable));
  }

  let padMounted = false;
  function maybeMountControls() {
    if (padMounted || !isTouchOrNarrow()) return;

    const prof = getGameProfile();
    if (prof && prof.mode === 'none') {
      padMounted = true;
      return;
    }

    // If no explicit custom profile exists, fall back cleanly ONLY for canvas keyboard games without native controls
    let effective = prof;
    if (!effective) {
      const hasCanvas = document.querySelectorAll('canvas').length > 0;
      const hasKeyHandler = hasKeyListeners || typeof window.onkeydown === 'function' || typeof document.onkeydown === 'function';
      if (!hasKeyHandler || !hasCanvas || hasNativeVirtualControls()) return;
      effective = {
        mode: 'dpad',
        actions: [
          { label: 'Z', specs: [{ key: 'z', code: 'KeyZ', keyCode: 90 }, { key: 'Enter', code: 'Enter', keyCode: 13 }] },
          { label: 'X', specs: [{ key: 'x', code: 'KeyX', keyCode: 88 }, { key: 'e', code: 'KeyE', keyCode: 69 }] },
          { label: 'JUMP · SPACE', primary: true, specs: [{ key: ' ', code: 'Space', keyCode: 32 }] },
        ],
      };
    }

    padMounted = true;
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'ffc-pad-toggle is-open';
    toggle.textContent = effective.toggleLabel || '🎮';
    toggle.setAttribute('aria-label', 'Toggle custom mobile controls');
    if (effective.toggleLift) toggle.style.setProperty('--ffc-toggle-lift', `${effective.toggleLift}px`);
    if (effective.toggleLiftLand) toggle.style.setProperty('--ffc-toggle-lift-land', `${effective.toggleLiftLand}px`);

    const activeKeys = new Map();
    const bindHoldBtn = (btn, specs, onExtraDown, onExtraUp) => {
      const press = () => {
        if (activeKeys.has(btn)) return;
        activeKeys.set(btn, { specs, onExtraUp });
        btn.classList.add('is-down');
        specs.forEach((s) => dispatchKey('keydown', s));
        if (onExtraDown) onExtraDown();
      };
      const release = () => {
        const rec = activeKeys.get(btn);
        if (!rec) return;
        activeKeys.delete(btn);
        btn.classList.remove('is-down');
        rec.specs.forEach((s) => dispatchKey('keyup', s));
        if (rec.onExtraUp) rec.onExtraUp();
      };
      origAdd.call(btn, 'pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        try { btn.setPointerCapture(e.pointerId); } catch (_) {}
        press();
      });
      const onUp = (e) => {
        e.preventDefault();
        e.stopPropagation();
        release();
      };
      origAdd.call(btn, 'pointerup', onUp);
      origAdd.call(btn, 'pointercancel', onUp);
      origAdd.call(btn, 'lostpointercapture', release);
    };

    let dock;

    if (effective.mode === 'strip') {
      // Custom scrollable button strip (e.g., Little Guys Battle — ZERO arrows!)
      dock = document.createElement('div');
      dock.className = 'ffc-strip-dock';
      dock.setAttribute('aria-label', 'Game action bar');
      if (effective.dockBottom) dock.style.setProperty('--ffc-dock-bottom', `${effective.dockBottom}px`);

      for (const item of effective.buttons || []) {
        if (item.sep) {
          const sep = document.createElement('span');
          sep.className = 'ffc-strip-sep';
          dock.appendChild(sep);
          continue;
        }
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ffc-strip-pill' + (item.initialSelected ? ' is-selected' : '');
        btn.textContent = item.label;
        origAdd.call(btn, 'click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (item.select) {
            dock.querySelectorAll('.ffc-strip-pill.is-selected').forEach((b) => b.classList.remove('is-selected'));
            btn.classList.add('is-selected');
          } else {
            btn.classList.add('is-down');
            setTimeout(() => btn.classList.remove('is-down'), 120);
          }
          dispatchKey('keydown', item.spec);
          setTimeout(() => dispatchKey('keyup', item.spec), 35);
        });
        dock.appendChild(btn);
      }
    } else if (effective.mode === 'hold') {
      // Single ergonomic thumb Hold button (e.g., GD Wave — ZERO arrows!)
      dock = document.createElement('div');
      dock.className = 'ffc-touch-dock is-hold-only';
      dock.setAttribute('aria-label', 'Touch hold control');
      const holdBtn = document.createElement('button');
      holdBtn.type = 'button';
      holdBtn.className = 'ffc-hold-btn';
      holdBtn.textContent = effective.holdLabel || 'HOLD';
      const fireCanvasMouse = (type) => {
        if (!effective.holdMouseOnCanvas) return;
        const cv = document.querySelector('canvas');
        if (!cv) return;
        const r = cv.getBoundingClientRect();
        cv.dispatchEvent(new MouseEvent(type, {
          bubbles: true,
          cancelable: true,
          clientX: r.left + r.width * 0.5,
          clientY: r.top + r.height * 0.5,
          button: 0,
          buttons: type === 'mouseup' ? 0 : 1,
        }));
      };
      bindHoldBtn(holdBtn, [effective.holdSpec], () => fireCanvasMouse('mousedown'), () => fireCanvasMouse('mouseup'));
      dock.appendChild(holdBtn);
      toggle.style.setProperty('--ffc-toggle-lift', '86px');
      toggle.style.setProperty('--ffc-toggle-lift-land', '76px');
    } else {
      // Tailored split dock: dpad / lr / ud + game-specific action buttons
      dock = document.createElement('div');
      dock.className = 'ffc-touch-dock';
      dock.setAttribute('aria-label', 'Custom mobile game controls');

      if (effective.mode === 'lr') {
        const lr = document.createElement('div');
        lr.className = 'ffc-lr-pad';
        ['left', 'right'].forEach((dir) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'ffc-key';
          b.textContent = dir === 'left' ? '◀' : '▶';
          b.setAttribute('aria-label', dir);
          bindHoldBtn(b, DIR_SPECS[dir]);
          lr.appendChild(b);
        });
        dock.appendChild(lr);
      } else if (effective.mode === 'ud') {
        const ud = document.createElement('div');
        ud.className = 'ffc-ud-pad';
        ['up', 'down'].forEach((dir) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'ffc-key';
          b.textContent = dir === 'up' ? '▲' : '▼';
          b.setAttribute('aria-label', dir);
          bindHoldBtn(b, DIR_SPECS[dir]);
          ud.appendChild(b);
        });
        dock.appendChild(ud);
      } else {
        const dpad = document.createElement('div');
        dpad.className = 'ffc-dpad';
        const layout = [null, 'up', null, 'left', 'down', 'right', null, null, null];
        const arrows = { up: '▲', down: '▼', left: '◀', right: '▶' };
        layout.forEach((dir) => {
          if (!dir) {
            dpad.appendChild(document.createElement('span'));
          } else {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'ffc-key';
            b.textContent = arrows[dir];
            b.setAttribute('aria-label', dir);
            bindHoldBtn(b, DIR_SPECS[dir]);
            dpad.appendChild(b);
          }
        });
        dock.appendChild(dpad);
      }

      if (Array.isArray(effective.actions) && effective.actions.length) {
        const acts = document.createElement('div');
        acts.className = 'ffc-actions' + (effective.actionsCols === 3 ? ' is-3col' : '');
        effective.actions.forEach((act) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'ffc-key ffc-key-act' + (act.primary ? ' is-primary' : '');
          b.textContent = act.label;
          bindHoldBtn(b, act.specs || []);
          acts.appendChild(b);
        });
        dock.appendChild(acts);
      }
    }

    origAdd.call(toggle, 'click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const willShow = dock.hidden;
      dock.hidden = !willShow;
      toggle.classList.toggle('is-open', willShow);
      if (!willShow) {
        for (const [btn, rec] of [...activeKeys.entries()]) {
          activeKeys.delete(btn);
          btn.classList.remove('is-down');
          rec.specs.forEach((s) => dispatchKey('keyup', s));
          if (rec.onExtraUp) rec.onExtraUp();
        }
      }
    });

    origAdd.call(document, 'focusin', () => {
      if (isTextFormFocused()) {
        dock.hidden = true;
        toggle.classList.remove('is-open');
      }
    });

    // In portrait on menu/picker overlays (>= 3 visible non-shim buttons), start collapsed unless mode === 'strip'
    const isPortrait = window.innerWidth < window.innerHeight;
    if (isPortrait && effective.mode !== 'strip') {
      const visibleButtons = Array.from(
        document.querySelectorAll('button:not(.ffc-key):not(.ffc-pad-toggle):not(.llc-rotate-close):not(.ffc-strip-pill):not(.ffc-hold-btn)')
      ).filter((b) => {
        const r = b.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      });
      if (visibleButtons.length >= 3) {
        dock.hidden = true;
        toggle.classList.remove('is-open');
      }
    }

    document.body.appendChild(dock);
    document.body.appendChild(toggle);
  }

  function boot() {
    ensureViewport();
    fitCanvases();
    attachTouchToMouseBridge();
    setTimeout(() => {
      fitCanvases();
      attachTouchToMouseBridge();
      maybeMountRotateHint();
      maybeMountControls();
    }, 350);
    setTimeout(() => {
      fitCanvases();
      maybeMountRotateHint();
      maybeMountControls();
    }, 1200);
  }

  if (document.readyState === 'loading') {
    origAdd.call(document, 'DOMContentLoaded', boot);
  } else {
    boot();
  }
  origAdd.call(window, 'load', () => {
    fitCanvases();
    attachTouchToMouseBridge();
    maybeMountRotateHint();
    maybeMountControls();
  });
  const onViewportChange = () => {
    setTimeout(() => {
      fitCanvases();
      maybeMountRotateHint();
    }, 90);
  };
  origAdd.call(window, 'resize', onViewportChange);
  origAdd.call(window, 'orientationchange', onViewportChange);
})();
