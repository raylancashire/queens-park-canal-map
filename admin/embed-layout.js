/* Canal Watch Administration — full-page Webador embed.
   Layout messages only; authentication and application data stay in the app. */
(() => {
  'use strict';
  if (window.parent === window) return;
  const parents = new Set([
    'https://www.queensparktrust.org',
    'https://queensparktrust.org'
  ]);
  const prefix = 'cw-admin:';
  let parentOrigin = '', pending = false, lastHeight = 0;
  const header = document.querySelector('body > header');
  const main = document.querySelector('body > main');
  if (!header || !main) return;

  function measure() {
    // Do not use document.scrollHeight: it includes the iframe viewport
    // and would prevent the parent from shrinking after a panel closes.
    const bottom = Math.max(header.getBoundingClientRect().bottom,
                            main.getBoundingClientRect().bottom);
    return Math.max(1, Math.ceil(bottom + window.scrollY + 4));
  }
  function report(force = false) {
    if (!parentOrigin) return;
    const height = measure();
    if (force || height !== lastHeight) {
      lastHeight = height;
      window.parent.postMessage({ type: prefix + 'height', height }, parentOrigin);
    }
  }
  function schedule() {
    if (!parentOrigin || pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; report(); });
  }
  window.addEventListener('message', event => {
    if (event.source !== window.parent || !parents.has(event.origin)) return;
    const data = event.data;
    if (!data || typeof data !== 'object') return;
    if (data.type === prefix + 'request-height') {
      parentOrigin = event.origin;
      report(true);
      return;
    }
    if (event.origin !== parentOrigin || data.type !== prefix + 'viewport') return;
    const top = data.top, height = data.height;
    if (!Number.isFinite(top) || !Number.isFinite(height) || top < 0 ||
        height < 80 || top + height > window.innerHeight + 3) return;
    const root = document.documentElement;
    root.style.setProperty('--cw-embed-top', top + 'px');
    root.style.setProperty('--cw-embed-height', height + 'px');
    root.classList.add('cw-embed-viewport');
  });
  // Resize as sign-in, reports, accordions, archive tables and other
  // content change; viewport changes also catch wrapping at smaller widths.
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(schedule);
    observer.observe(header);
    observer.observe(main);
  } else if ('MutationObserver' in window) {
    new MutationObserver(schedule).observe(main, {
      subtree: true, childList: true, attributes: true, characterData: true
    });
  }
  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('load', schedule);
  document.fonts?.ready.then(schedule);
  // Existing module navigation remains responsible for permissions and rendering.
  // Only user-initiated navigation scrolls the outer page, never background refreshes.
  document.addEventListener('click', event => {
    if (!parentOrigin || !event.target.closest?.('[data-admin-target], #admin-back')) return;
    requestAnimationFrame(() => {
      report();
      window.parent.postMessage({ type: prefix + 'scroll-top' }, parentOrigin);
    });
  });

  // A native showModal() is centered in the entire child iframe by default.
  // Center chart dialogs in the visible portion supplied by the parent instead.
  const style = document.createElement('style');
  style.textContent = `
    html.cw-embed-viewport dialog.chart-dialog[open] {
      position: fixed;
      top: calc(var(--cw-embed-top) + var(--cw-embed-height) / 2);
      left: 50%; right: auto; bottom: auto;
      margin: 0; transform: translate(-50%, -50%);
      max-height: max(60px, calc(var(--cw-embed-height) - 20px));
      overflow: auto;
    }
  `;
  document.head.append(style);
})();
