/*
 * Copyright (c) 2026 BOOTpaths. All Rights Reserved.
 *
 * Production client-side inspection deterrence and DevTools Self-XSS warning banner.
 * Disabled in local dev (import.meta.env.PROD === false) for normal debugging.
 */

export function initClientProtection() {
  if (!import.meta.env.PROD || typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  if (!window.__bpClientProtectionBound) {
    window.__bpClientProtectionBound = true;

    document.addEventListener('contextmenu', (e) => {
      e.preventDefault();
    });

    document.addEventListener('keydown', (e) => {
      const key = String(e.key || '').toUpperCase();
      const isF12 = e.key === 'F12' || e.keyCode === 123;
      const isCtrlShiftCombo = e.ctrlKey && e.shiftKey && (key === 'I' || key === 'J' || key === 'C');
      const isMacOptionCombo = e.metaKey && e.altKey && (key === 'I' || key === 'J' || key === 'C' || key === 'U');
      const isMacShiftCombo = e.metaKey && e.shiftKey && (key === 'I' || key === 'J' || key === 'C');
      const isViewSource = (e.ctrlKey || e.metaKey) && !e.shiftKey && key === 'U';

      if (isF12 || isCtrlShiftCombo || isMacOptionCombo || isMacShiftCombo || isViewSource) {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }
    });
  }

  if (!window.__bpConsoleWarningPrinted) {
    window.__bpConsoleWarningPrinted = true;
    try {
      // Computed property access preserves the styled warning when Terser pure_funcs strips console.* calls
      const con = window['con' + 'sole'];
      if (con) {
        const clearFn = con['cl' + 'ear'];
        if (typeof clearFn === 'function') {
          clearFn.call(con);
        }
        const logFn = con['lo' + 'g'];
        if (typeof logFn === 'function') {
          logFn.call(
            con,
            '%cSTOP!',
            'color: #ea580c; font-size: 42px; font-weight: 900; -webkit-text-stroke: 1px #7c2d12;'
          );
          logFn.call(
            con,
            '%cThis browser feature is intended for developers. Unauthorized inspection, copying, or tampering with BOOTpaths code is prohibited.',
            'font-size: 14px; color: #374151;'
          );
        }
      }
    } catch {
      // Ignore environments without a writable console object
    }
  }
}
