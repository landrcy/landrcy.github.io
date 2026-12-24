/* ==========================================================================
   ffc-mobile.js — Universal Mobile & Landscape Runtime for LLC + FFC Games
   Injected at the top of <head> by sw.js:
   1. Enforces mobile viewport & zero horizontal overflow (portrait + landscape)
   2. Scales oversized canvases proportionally on load, resize & orientationchange
   3. Shows a sleek dismissible "Turn phone sideways" pill for widescreen games
   4. Bridges touch -> mouse events on canvas games lacking touch listeners
   5. Auto-mounts ergonomic D-pad + Action touch controls for keyboard games
   ========================================================================== */
(() => {
  if (window.__FFC_MOBILE_SHIM__) return;
  window.__FFC_MOBILE_SHIM__ = true;

  let hasKeyListeners = false;
  let hasTouchListeners = false;
  let hasMouseCanvasListeners = false;

  // Games that play significantly better in landscape when you turn your phone sideways
  const LANDSCAPE_PATTERNS = [
    /\/liep\b/i,
    /\/nexus-maze\b/i,
    /\/binding-of-ashaad\b/i,
    /\/terra\b/i,
    /\/escape-ca\b/i,
    /\/bulwark\b/i,
    /\/tboiq\b/i,
    /\/wam\b/i,
    /\/the-void\b/i,
    /\/sea-of-thought\b/i,
    /\/cast\b/i,
    /\/mine\b/i,
    /\/the-cottage\b/i,
    /\/stickman\b/i,
    /\/deepsea\b/i,
    /\/onlineclash\b/i,
    /\/slaythespire\b/i,
    /\/pc\b/i,
    /\/computer\b/i,
    /unblocked(?:3|6|7|10|15|16|17)\b/i,
  ];

  function prefersLandscape() {
    const p = window.location.pathname || '';
    if (LANDSCAPE_PATTERNS.some((re) => re.test(p))) return true;
    // Also detect any explicitly wide game canvas (>= 1.45 aspect ratio)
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

  // 3. Scale any canvas whose CSS box overflows the mobile viewport (portrait OR landscape)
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

      // Remember original inline intent only once; re-fit cleanly on rotation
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
    if (window.innerWidth >= window.innerHeight) return; // already landscape
    if (window.innerWidth > 600) return; // tablet/desktop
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
      origAdd.call(
        cv,
        'touchstart',
        (e) => {
          if (hasTouchListeners) return;
          const t = e.changedTouches && e.changedTouches[0];
          if (!t) return;
          activeTouch = true;
          fireMouse('mousedown', t);
        },
        { passive: true }
      );
      origAdd.call(
        cv,
        'touchmove',
        (e) => {
          if (hasTouchListeners || !activeTouch) return;
          const t = e.changedTouches && e.changedTouches[0];
          if (!t) return;
          fireMouse('mousemove', t);
        },
        { passive: true }
      );
      origAdd.call(
        cv,
        'touchend',
        (e) => {
          if (hasTouchListeners || !activeTouch) return;
          const t = e.changedTouches && e.changedTouches[0];
          activeTouch = false;
          fireMouse('mouseup', t);
        },
        { passive: true }
      );
    });
  }

  // 6. Synthetic keyboard event dispatcher (fires both Arrow + WASD pairs cleanly!)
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

  const KEY_MAP = {
    up:    [{ key: 'ArrowUp',    code: 'ArrowUp',    keyCode: 38 }, { key: 'w', code: 'KeyW', keyCode: 87 }],
    down:  [{ key: 'ArrowDown',  code: 'ArrowDown',  keyCode: 40 }, { key: 's', code: 'KeyS', keyCode: 83 }],
    left:  [{ key: 'ArrowLeft',  code: 'ArrowLeft',  keyCode: 37 }, { key: 'a', code: 'KeyA', keyCode: 65 }],
    right: [{ key: 'ArrowRight', code: 'ArrowRight', keyCode: 39 }, { key: 'd', code: 'KeyD', keyCode: 68 }],
    space: [{ key: ' ',          code: 'Space',      keyCode: 32 }],
    actA:  [{ key: 'z',          code: 'KeyZ',       keyCode: 90 }, { key: 'Enter', code: 'Enter', keyCode: 13 }],
    actB:  [{ key: 'x',          code: 'KeyX',       keyCode: 88 }, { key: 'e', code: 'KeyE', keyCode: 69 }],
  };

  function hasNativeVirtualControls() {
    return !!document.querySelector(
      '[id*="dpad" i], [class*="dpad" i], [id*="joystick" i], [class*="joystick" i], [id*="joy-" i], [class*="joy-" i], [id*="touch-controls" i], [class*="touch-controls" i], [class*="mobile-controls" i], [class*="mobile-pad" i]'
    );
  }

  function isTextFormFocused() {
    const el = document.activeElement;
    return !!(el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable));
  }

  let padMounted = false;
  function maybeMountGamepad() {
    if (padMounted || !isTouchOrNarrow()) return;
    const hasCanvas = document.querySelectorAll('canvas').length > 0;
    const hasKeyHandler = hasKeyListeners || typeof window.onkeydown === 'function' || typeof document.onkeydown === 'function';
    if (!hasKeyHandler || !hasCanvas) return;
    if (hasNativeVirtualControls()) return;

    padMounted = true;
    const dock = document.createElement('div');
    dock.className = 'ffc-touch-dock';
    dock.setAttribute('aria-label', 'Mobile game controls');
    dock.innerHTML = `
      <div class="ffc-dpad">
        <span></span>
        <button type="button" class="ffc-key" data-k="up" aria-label="Up">▲</button>
        <span></span>
        <button type="button" class="ffc-key" data-k="left" aria-label="Left">◀</button>
        <button type="button" class="ffc-key" data-k="down" aria-label="Down">▼</button>
        <button type="button" class="ffc-key" data-k="right" aria-label="Right">▶</button>
        <span></span>
        <span></span>
        <span></span>
      </div>
      <div class="ffc-actions">
        <button type="button" class="ffc-key ffc-key-act" data-k="actA" aria-label="Action Z / Enter">Z</button>
        <button type="button" class="ffc-key ffc-key-act" data-k="actB" aria-label="Action X / E">X</button>
        <button type="button" class="ffc-key ffc-key-act is-primary" data-k="space" aria-label="Jump / Space">JUMP · SPACE</button>
      </div>
    `;

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'ffc-pad-toggle is-open';
    toggle.textContent = '🎮';
    toggle.setAttribute('aria-label', 'Toggle on-screen game controls');
    toggle.title = 'Toggle mobile controls';

    const activeKeys = new Map();
    const pressBtn = (btn) => {
      const k = btn.dataset.k;
      const specs = KEY_MAP[k];
      if (!specs || activeKeys.has(btn)) return;
      activeKeys.set(btn, specs);
      btn.classList.add('is-down');
      specs.forEach((s) => dispatchKey('keydown', s));
    };
    const releaseBtn = (btn) => {
      const specs = activeKeys.get(btn);
      if (!specs) return;
      activeKeys.delete(btn);
      btn.classList.remove('is-down');
      specs.forEach((s) => dispatchKey('keyup', s));
    };

    dock.querySelectorAll('.ffc-key').forEach((btn) => {
      origAdd.call(btn, 'pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        try { btn.setPointerCapture(e.pointerId); } catch (_) {}
        pressBtn(btn);
      });
      const onRelease = (e) => {
        e.preventDefault();
        e.stopPropagation();
        releaseBtn(btn);
      };
      origAdd.call(btn, 'pointerup', onRelease);
      origAdd.call(btn, 'pointercancel', onRelease);
      origAdd.call(btn, 'lostpointercapture', () => releaseBtn(btn));
    });

    origAdd.call(toggle, 'click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const willShow = dock.hidden;
      dock.hidden = !willShow;
      toggle.classList.toggle('is-open', willShow);
      if (!willShow) {
        for (const btn of [...activeKeys.keys()]) releaseBtn(btn);
      }
    });

    origAdd.call(document, 'focusin', () => {
      if (isTextFormFocused()) {
        dock.hidden = true;
        toggle.classList.remove('is-open');
      }
    });

    const isPortrait = window.innerWidth < window.innerHeight;
    const visibleButtons = Array.from(
      document.querySelectorAll('button:not(.ffc-key):not(.ffc-pad-toggle):not(.llc-rotate-close)')
    ).filter((b) => {
      const r = b.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
    if (isPortrait && visibleButtons.length >= 3) {
      dock.hidden = true;
      toggle.classList.remove('is-open');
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
      maybeMountGamepad();
    }, 350);
    setTimeout(() => {
      fitCanvases();
      maybeMountRotateHint();
      maybeMountGamepad();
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
    maybeMountGamepad();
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
