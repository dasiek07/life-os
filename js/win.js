'use strict';
/* ==========================================================================
   WINDOW — the Windows app has no system title bar and no strip: the background
   runs to the very top, with three small buttons in the corner. Drag the window
   by any empty place around the header. In a browser nothing here appears.
   ========================================================================== */
(async () => {
  const T = window.__TAURI_INTERNALS__; if (!T || !T.invoke) return;
  const call = c => T.invoke('plugin:window|' + c, { label: 'main' });
  // the app's first message channel hides the page address, so its own window rules refuse it;
  // turning that first try down makes it use the second channel from then on
  const f = window.fetch; let bare;
  window.fetch = function (u, ...a) { return String(u && u.url || u).includes('ipc.localhost') ? Promise.reject(new Error('use messages')) : f.call(this, u, ...a); };
  try { bare = await call('is_decorated') === false; } catch (e) { bare = false; }
  window.fetch = f; if (!bare) return;
  const b = document.createElement('div'); b.className = 'winbar';
  b.innerHTML = [['minimize', 'Minimise', 'M1 5.5h9'], ['toggle_maximize', 'Maximise', ''], ['close', 'Close', 'M1 1l9 9M10 1l-9 9']].map(([c, l, d]) => `<button data-w="${c}" tabindex="-1" aria-label="${l}" title="${l}"><svg viewBox="0 0 11 11"><path d="${d}"/></svg></button>`).join('');
  document.body.append(b); document.documentElement.classList.add('frameless');
  const mx = b.children[1], paint = async () => { let m = false; try { m = await call('is_maximized'); } catch (e) {} mx.title = tr(m ? 'Restore' : 'Maximise'); mx.setAttribute('aria-label', mx.title); mx.querySelector('path').setAttribute('d', m ? 'M1 3.5h6.5V10H1zM3.5 3.5V1H10v6.5H7.5' : 'M1.5 1.5h8v8h-8z'); };
  b.addEventListener('click', e => { const w = e.target.closest('button'); if (w) call(w.dataset.w).then(paint, () => {}); });
  // drag by any empty part around the header; double click maximises
  document.addEventListener('mousedown', e => {
    if (e.button || e.clientY > 230 || !e.target.matches('.winbar,.wrap,.top,.hello,.date,.summary,.bar,.bar-right,html,body')) return;
    e.preventDefault(); if (document.activeElement) document.activeElement.blur(); call(e.detail === 2 ? 'toggle_maximize' : 'start_dragging').then(paint, () => {});
  });
  let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(paint, 150); });
  await paint(); fitPage(); slideTab();
})();
