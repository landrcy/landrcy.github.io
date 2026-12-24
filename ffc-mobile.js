/* ==========================================================================
   ffc-mobile.js — Universal Phone-Friendly Runtime for FFC (rainbowroar14)
   Injected at the top of <head> by sw.js for /ffc-app/* pages:
   1. Enforces mobile viewport & zero horizontal overflow
   2. Scales oversized canvases proportionally to fit iPhone screens cleanly
   3. Bridges touch -> mouse events on canvas games lacking touch listeners
   4. Auto-detects keyboard-driven games & provides a sleek toggleable
      floating D-pad + Jump/Action touch controller on mobile/touch devices
   ========================================================================== */
(() => {
  if (window.__FFC_MOBILE_SHIM__) return;
  window.__FFC_MOBILE_SHIM__ = true;

  let hasKeyListeners = false;
  let hasTouchListeners = false;
  let hasMouseCanvasListeners = false;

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
    window.innerWidth <= 900 ||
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
    const canvases = document.querySelectorAll('canvas');
    canvases.forEach((cv) => {
      if (cv.dataset.ffcNoFit === '1') return;
      const rect = cv.getBoundingClientRect();
      const natW = cv.width || rect.width || 0;
      const natH = cv.height || rect.height || 0;
      if (natW < 80 || natH < 80) return;

      // Only intervene when the canvas overflows the screen width or height
      if (rect.width > vw + 2 || rect.height > vh + 2) {
        const aspect = natW / natH;
        let targetW = Math.min(rect.width, vw);
        let targetH = targetW / aspect;
        if (targetH > vh) {
          targetH = vh;
          targetW = targetH * aspect;
        }
        cv.style.width = `${Math.floor(targetW)}px`;
        cv.style.height = `${Math.floor(targetH)}px`;
        cv.style.maxWidth = '100vw';
        cv.style.maxHeight = '100dvh';
      }
    });
  }

  // 4. Bridge touch events to mouse events on canvas games that only listen for mouse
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

  // 5. Synthetic keyboard event dispatcher (fires both Arrow + WASD pairs cleanly!)
  function dispatchKey(type, spec) {
    const targets = [document.activeElement && document.activeElement !== document.body ? document.activeElement : null, document, window].filter(Boolean);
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
      '[id*="dpad" i], [class*="dpad" i], [id*="joystick" i], [class*="joystick" i], [id*="touch-controls" i], [class*="touch-controls" i], [class*="mobile-controls" i]'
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

    // Auto-hide dock when typing in a real text input
    origAdd.call(document, 'focusin', () => {
      if (isTextFormFocused()) {
        dock.hidden = true;
        toggle.classList.remove('is-open');
      }
    });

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
      maybeMountGamepad();
    }, 350);
    setTimeout(() => {
      fitCanvases();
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
    maybeMountGamepad();
  });
  origAdd.call(window, 'resize', () => {
    setTimeout(fitCanvases, 60);
  });
})();
