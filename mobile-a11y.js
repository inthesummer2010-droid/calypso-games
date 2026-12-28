/* Calypso Arcade — mobile touch pad, a11y helpers, and runtime performance. */
(function (root) {
  'use strict';
  if (typeof document === 'undefined') return;

  const KEYBOARD_GAMES = new Set(['snake', 'breaker', 'rally', 'orbit', 'prism', 'cloud', 'crystalrun', 'salvage']);
  const GAME_HOSTS = '.snake-game-view,.breaker-game-view,.arcade-view,.crystal-run-view,.neon-salvage-view,.ny-rush-view,.golf-view,.schrottflitzer-hub-view,.device-play';
  const COPY = {
    de: { skip: 'Zum Inhalt springen', pad: 'Touch-Steuerung', up: 'Hoch', down: 'Runter', left: 'Links', right: 'Rechts', action: 'Aktion', language: 'Sprache wechseln' },
    en: { skip: 'Skip to content', pad: 'Touch controls', up: 'Up', down: 'Down', left: 'Left', right: 'Right', action: 'Action', language: 'Change language' },
    fr: { skip: 'Aller au contenu', pad: 'Commandes tactiles', up: 'Haut', down: 'Bas', left: 'Gauche', right: 'Droite', action: 'Action', language: 'Changer de langue' },
    es: { skip: 'Saltar al contenido', pad: 'Controles táctiles', up: 'Arriba', down: 'Abajo', left: 'Izquierda', right: 'Derecha', action: 'Acción', language: 'Cambiar idioma' }
  };
  const DIR_KEYS = {
    up: { code: 'ArrowUp', key: 'ArrowUp' },
    down: { code: 'ArrowDown', key: 'ArrowDown' },
    left: { code: 'ArrowLeft', key: 'ArrowLeft' },
    right: { code: 'ArrowRight', key: 'ArrowRight' },
    action: { code: 'Space', key: ' ' }
  };

  const lang = () => COPY[root.HubI18n?.language] ? root.HubI18n.language : (COPY[document.documentElement.lang] ? document.documentElement.lang : 'en');
  const t = (key) => (COPY[lang()] || COPY.en)[key];
  const coarseQuery = root.matchMedia ? root.matchMedia('(pointer: coarse)') : { matches: false, addEventListener() {} };
  const held = new Set();
  let pad = null;
  let skip = null;
  let lastDialog = null;
  let lastFocus = null;

  function capDevicePixelRatio() {
    try {
      const proto = root.Window && root.Window.prototype;
      const desc = (proto && Object.getOwnPropertyDescriptor(proto, 'devicePixelRatio'))
        || Object.getOwnPropertyDescriptor(root, 'devicePixelRatio');
      const read = desc && desc.get ? () => desc.get.call(root) : () => root.devicePixelRatio;
      Object.defineProperty(root, 'devicePixelRatio', {
        configurable: true,
        enumerable: true,
        get() { return Math.min(Number(read()) || 1, 2); }
      });
    } catch (_) { /* keep the native value if the property cannot be redefined */ }
    root.HubDpr = () => Math.min(root.devicePixelRatio || 1, 2);
  }

  function isCoarsePointer() {
    if (coarseQuery.matches) return true;
    if (root.matchMedia && root.matchMedia('(hover: none)').matches && (navigator.maxTouchPoints || 0) > 0) return true;
    return false;
  }

  function visible(node) {
    if (!node || node.hidden) return false;
    const style = root.getComputedStyle ? root.getComputedStyle(node) : null;
    if (style && (style.display === 'none' || style.visibility === 'hidden')) return false;
    return true;
  }

  function activeGameId() {
    const views = root.HubActions?.views || {};
    if (views.snake && !views.snake.closed) return 'snake';
    if (views.breaker && !views.breaker.closed) return 'breaker';
    if (views.arcade && !views.arcade.closed) return views.arcade.kind || 'rally';
    if (views.bonus && !views.bonus.closed) return views.bonus.kind || 'prism';
    if (views.crystalrun && !views.crystalrun.closed) return 'crystalrun';
    if (views.salvage && !views.salvage.closed) return 'salvage';
    if (views.expansion && !views.expansion.closed) return views.expansion.kind === 'golf' ? 'minigolf' : 'newyork';
    if (views.online && !views.online.closed) return 'online';
    if (views.royal && !views.royal.closed) return 'royal';
    if (views.schrottflitzer && !views.schrottflitzer.closed) return 'schrottflitzer';
    const host = Array.from(document.querySelectorAll(GAME_HOSTS)).find(visible);
    if (!host) return '';
    if (host.classList.contains('snake-game-view')) return 'snake';
    if (host.classList.contains('breaker-game-view')) return 'breaker';
    if (host.classList.contains('crystal-run-view')) return 'crystalrun';
    if (host.classList.contains('neon-salvage-view')) return 'salvage';
    if (host.classList.contains('ny-rush-view')) return 'newyork';
    if (host.classList.contains('golf-view')) return 'minigolf';
    return host.dataset.game || 'arcade';
  }

  function dispatchKey(spec, type) {
    const event = new KeyboardEvent(type, {
      key: spec.key,
      code: spec.code,
      bubbles: true,
      cancelable: true,
      composed: true
    });
    root.dispatchEvent(event);
  }

  function press(dir, on) {
    const spec = DIR_KEYS[dir];
    if (!spec) return;
    if (on) {
      if (held.has(dir)) return;
      held.add(dir);
      dispatchKey(spec, 'keydown');
    } else if (held.has(dir)) {
      held.delete(dir);
      dispatchKey(spec, 'keyup');
    }
    const button = pad && pad.querySelector('[data-dir="' + dir + '"]');
    if (button) button.setAttribute('aria-pressed', String(on));
  }

  function releaseAll() {
    Array.from(held).forEach((dir) => press(dir, false));
  }

  function ensureSkipLink() {
    skip = document.querySelector('.hub-skip-link');
    if (!skip) {
      skip = document.createElement('a');
      skip.className = 'hub-skip-link';
      skip.href = '#hubGameGrid';
      document.body.insertBefore(skip, document.body.firstChild);
    }
    skip.textContent = t('skip');
    skip.addEventListener('click', (event) => {
      const target = document.getElementById('hubGameGrid') || document.getElementById('deviceScreen') || document.getElementById('infoPanel');
      if (!target) return;
      event.preventDefault();
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: false });
      target.scrollIntoView({ block: 'start' });
    });
  }

  function ensurePad() {
    pad = document.getElementById('hubTouchPad');
    if (pad) return pad;
    pad = document.createElement('div');
    pad.id = 'hubTouchPad';
    pad.hidden = true;
    pad.setAttribute('role', 'group');
    pad.innerHTML = '<div class="hub-touch-cluster hub-touch-dpad" role="group"></div><div class="hub-touch-cluster hub-touch-actions" role="group"></div>';
    const dpad = pad.querySelector('.hub-touch-dpad');
    const actions = pad.querySelector('.hub-touch-actions');
    [['up', '▲'], ['left', '◀'], ['down', '▼'], ['right', '▶']].forEach(([dir, glyph]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.dir = dir;
      button.textContent = glyph;
      button.setAttribute('aria-pressed', 'false');
      dpad.append(button);
    });
    const action = document.createElement('button');
    action.type = 'button';
    action.dataset.dir = 'action';
    action.textContent = '●';
    action.setAttribute('aria-pressed', 'false');
    actions.append(action);
    document.body.append(pad);

    const bind = (button) => {
      const dir = button.dataset.dir;
      const start = (event) => {
        event.preventDefault();
        button.setPointerCapture?.(event.pointerId);
        press(dir, true);
      };
      const end = (event) => {
        event.preventDefault();
        press(dir, false);
      };
      button.addEventListener('pointerdown', start);
      button.addEventListener('pointerup', end);
      button.addEventListener('pointercancel', end);
      button.addEventListener('lostpointercapture', end);
      button.addEventListener('keydown', (event) => {
        if (event.code === 'Enter' || event.code === 'Space') {
          event.preventDefault();
          press(dir, true);
        }
      });
      button.addEventListener('keyup', (event) => {
        if (event.code === 'Enter' || event.code === 'Space') {
          event.preventDefault();
          press(dir, false);
        }
      });
    };
    pad.querySelectorAll('button').forEach(bind);
    return pad;
  }

  function labelPad() {
    if (!pad) return;
    pad.setAttribute('aria-label', t('pad'));
    pad.querySelector('[data-dir="up"]')?.setAttribute('aria-label', t('up'));
    pad.querySelector('[data-dir="down"]')?.setAttribute('aria-label', t('down'));
    pad.querySelector('[data-dir="left"]')?.setAttribute('aria-label', t('left'));
    pad.querySelector('[data-dir="right"]')?.setAttribute('aria-label', t('right'));
    pad.querySelector('[data-dir="action"]')?.setAttribute('aria-label', t('action'));
    pad.querySelector('.hub-touch-dpad')?.setAttribute('aria-label', t('pad'));
  }

  function placePad() {
    if (!pad || pad.hidden) return;
    const vv = root.visualViewport;
    const width = Math.max(280, Math.round(vv?.width || document.documentElement.clientWidth || root.innerWidth || 390));
    const height = Math.max(320, Math.round(vv?.height || document.documentElement.clientHeight || 844));
    const left = Math.round((vv?.offsetLeft || 0) + 10);
    const topBase = Math.round(vv?.offsetTop || 0);
    pad.style.left = left + 'px';
    pad.style.right = 'auto';
    pad.style.width = (width - 20) + 'px';
    pad.style.bottom = 'auto';
    const padHeight = pad.offsetHeight || 160;
    pad.style.top = Math.max(8, topBase + height - padHeight - 10) + 'px';
  }

  function syncPad() {
    ensurePad();
    labelPad();
    const game = activeGameId();
    const playing = KEYBOARD_GAMES.has(game);
    const panel = document.getElementById('infoPanel');
    const panelOpen = !!(panel && !panel.hidden);
    const tutorial = document.querySelector('.hub-tutorial');
    const tutorialOpen = !!(tutorial && visible(tutorial));
    const visiblePad = isCoarsePointer() && playing && !panelOpen && !tutorialOpen;
    pad.hidden = !visiblePad;
    document.documentElement.dataset.touchPad = visiblePad ? 'on' : 'off';
    document.documentElement.dataset.gameplay = game ? 'on' : 'off';
    document.documentElement.style.setProperty('--hub-touch-pad-h', visiblePad ? '148px' : '0px');
    if (!visiblePad) releaseAll();
    else placePad();
  }

  function polishHub() {
    const screen = document.getElementById('deviceScreen');
    if (screen) {
      screen.setAttribute('role', 'main');
      if (!screen.id) screen.id = 'deviceScreen';
    }
    const grid = document.getElementById('hubGameGrid');
    if (grid && !grid.hasAttribute('tabindex')) grid.setAttribute('tabindex', '-1');
    const head = document.querySelector('#deviceScreen .device-head');
    if (head && head.tagName !== 'HEADER') head.setAttribute('role', 'banner');
    const actions = document.querySelector('#deviceScreen .device-actions');
    if (actions) {
      actions.setAttribute('role', 'navigation');
      if (!actions.getAttribute('aria-label')) actions.setAttribute('aria-label', 'Calypso Arcade');
    }
    const language = document.querySelector('#deviceScreen [data-hub-focus="language"]');
    if (language) {
      language.setAttribute('aria-label', t('language') + (language.textContent ? ': ' + language.textContent.replace(/^\s+/, '') : ''));
    }
    document.querySelectorAll('#deviceScreen .hub-filters button').forEach((button) => {
      if (!button.hasAttribute('aria-pressed')) button.setAttribute('aria-pressed', 'false');
    });
    document.querySelectorAll('#deviceScreen .game-tile').forEach((tile) => {
      if (!tile.getAttribute('role')) tile.setAttribute('role', 'article');
    });
    const panel = document.getElementById('infoPanel');
    if (panel) {
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-modal', 'true');
      if (!panel.getAttribute('aria-label')) panel.setAttribute('aria-label', 'Calypso Arcade');
    }
  }

  function lazyMedia(rootNode) {
    const scope = rootNode && rootNode.querySelectorAll ? rootNode : document;
    scope.querySelectorAll('img').forEach((img, index) => {
      img.decoding = 'async';
      const aboveFold = img.classList.contains('hub-brand-mark') || index === 0 && img.closest('.device-head');
      if (!aboveFold && !img.hasAttribute('loading')) img.loading = 'lazy';
      if (!img.hasAttribute('width') && img.classList.contains('hub-brand-mark')) {
        img.width = 52;
        img.height = 52;
      }
    });
    scope.querySelectorAll('.game-tile img, .game-tile canvas, .hub-cover-image').forEach((node) => {
      if (node.tagName === 'IMG') {
        node.decoding = 'async';
        if (!node.hasAttribute('loading')) node.loading = 'lazy';
      }
      if (!node.style.aspectRatio) node.style.aspectRatio = node.closest('.game-tile-art, .hub-game-preview') ? '4 / 3' : '';
    });
  }

  function focusables(dialog) {
    return Array.from(dialog.querySelectorAll('a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"])'))
      .filter((node) => !node.disabled && !node.closest('[hidden]') && visible(node));
  }

  function openDialog() {
    const panel = document.getElementById('infoPanel');
    if (panel && visible(panel)) return panel;
    return null;
  }

  function trapFocus(event) {
    const dialog = openDialog();
    if (!dialog) return;
    if (event.key !== 'Tab' && event.code !== 'Tab') return;
    const list = focusables(dialog);
    if (!list.length) {
      event.preventDefault();
      dialog.focus?.();
      return;
    }
    const first = list[0];
    const last = list[list.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    } else if (!dialog.contains(document.activeElement)) {
      event.preventDefault();
      first.focus();
    }
  }

  function syncDialogFocus() {
    const dialog = openDialog();
    if (dialog && dialog !== lastDialog) {
      lastFocus = document.activeElement;
      lastDialog = dialog;
      if (!dialog.hasAttribute('tabindex')) dialog.setAttribute('tabindex', '-1');
      const first = focusables(dialog)[0];
      (first || dialog).focus?.({ preventScroll: true });
    } else if (!dialog && lastDialog) {
      lastDialog = null;
      if (lastFocus && lastFocus.isConnected) lastFocus.focus?.({ preventScroll: true });
      lastFocus = null;
    }
  }

  function onKeydown(event) {
    if (event.code === 'Escape') {
      const panel = document.getElementById('infoPanel');
      if (panel && !panel.hidden) {
        const back = panel.querySelector('header button, button');
        if (back && !['SELECT', 'INPUT', 'TEXTAREA'].includes(event.target.tagName)) {
          /* Existing hub handlers already close the panel; keep Escape available. */
        }
      }
    }
    trapFocus(event);
  }

  function boot() {
    capDevicePixelRatio();
    ensureSkipLink();
    ensurePad();
    polishHub();
    lazyMedia(document);
    syncPad();

    let scheduled = 0;
    const refresh = () => {
      scheduled = 0;
      polishHub();
      lazyMedia(document);
      syncPad();
      syncDialogFocus();
      if (skip) skip.textContent = t('skip');
    };
    const observer = new MutationObserver(() => {
      if (scheduled) return;
      scheduled = root.requestAnimationFrame(refresh);
    });
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });

    document.addEventListener('keydown', onKeydown, true);
    root.addEventListener('hub-language', () => { if (skip) skip.textContent = t('skip'); labelPad(); polishHub(); });
    root.addEventListener('resize', syncPad, { passive: true });
    root.addEventListener('orientationchange', syncPad, { passive: true });
    if (root.visualViewport) {
      root.visualViewport.addEventListener('resize', placePad, { passive: true });
      root.visualViewport.addEventListener('scroll', placePad, { passive: true });
    }
    root.addEventListener('blur', releaseAll, { passive: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); }, { passive: true });
    if (coarseQuery.addEventListener) coarseQuery.addEventListener('change', syncPad);
    else coarseQuery.addListener?.(syncPad);

    root.HubMobileA11y = { sync: syncPad, dpr: () => Math.min(root.devicePixelRatio || 1, 2), coarse: isCoarsePointer };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})(typeof window === 'object' ? window : globalThis);
