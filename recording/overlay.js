(() => {
  const css = document.createElement('style');
  css.textContent = `
  #layout { height: calc(100vh - 128px) !important; }
  #ov-bar { position: fixed; left: 0; right: 0; bottom: 0; height: 128px; display: flex; background: #10131a; color: #f2f4f8; z-index: 5000; pointer-events: none; }
  #ov-cap { flex: 1 1 54%; padding: 20px 28px; transition: opacity .2s; }
  #ov-cap b { display: block; font-size: 25px; line-height: 1.25; font-weight: 650; }
  #ov-cap span { display: block; font-size: 16.5px; line-height: 1.4; color: #aeb8c9; margin-top: 7px; }
  #ov-repl { flex: 0 0 46%; min-width: 0; background: #1a1f2a; border-left: 1px solid #2c3444; padding: 9px 16px; font: 14px/1.45 var(--mono); display: flex; flex-direction: column; justify-content: flex-end; overflow: hidden; }
  #ov-repl div { white-space: pre-wrap; word-break: break-all; color: #d6dce8; }
  #ov-repl i { font-style: normal; font-weight: 700; color: #58c470; }
  #ov-repl div.on::after { content: ''; display: inline-block; width: 8px; height: 16px; background: #d6dce8; vertical-align: -3px; margin-left: 1px; }
  #ov-cur { inset: auto; margin: 0; padding: 0; border: 0; background: none; overflow: visible; position: fixed; z-index: 9000; left: 0; top: 0; pointer-events: none; width: 26px; height: 26px; filter: drop-shadow(0 1px 2px rgb(0 0 0 / .45)); }
  .ov-ring { position: fixed; z-index: 8999; pointer-events: none; width: 36px; height: 36px; margin: -18px 0 0 -18px; border-radius: 50%; border: 3px solid #f59e0b; animation: ovring .45s ease-out forwards; }
  @keyframes ovring { from { transform: scale(.3); opacity: 1; } to { transform: scale(1.15); opacity: 0; } }
  #ov-code { position: fixed; z-index: 4000; right: 60px; top: 150px; background: #10131a; color: #d6dce8; font: 17px/1.6 var(--mono); padding: 20px 26px; border-radius: 10px; white-space: pre; box-shadow: 0 10px 32px rgb(0 0 0 / .35); }
  #ov-code .hl { background: #5a4310; color: #ffd98a; margin: 0 -26px; padding: 0 26px; }
  #ov-badge { position: fixed; z-index: 8000; right: 26px; bottom: 150px; background: #10131a; color: #fff; font: 600 21px var(--sans); padding: 9px 18px; border-radius: 9px; opacity: 0; transition: opacity .2s; pointer-events: none; }
  #ov-ghost { position: fixed; z-index: 8500; pointer-events: none; background: var(--accent); color: #fff; font: 600 13px var(--mono); padding: 4px 11px; border-radius: 5px; box-shadow: 0 3px 9px rgb(0 0 0 / .3); }
  #ov-card { position: fixed; inset: 0; z-index: 2147483647; background: #10131a; color: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; transition: opacity .55s; pointer-events: none; }
  #ov-card img { width: 112px; margin-bottom: 26px; } #ov-card b { font-size: 56px; font-weight: 700; } #ov-card span { font-size: 25px; color: #aeb8c9; margin-top: 18px; white-space: pre-line; line-height: 1.5; }
  .toast { bottom: 150px !important; }`;
  document.head.append(css);
  const mk = (id, tag = 'div') => { const e = document.createElement(tag); e.id = id; document.body.append(e); return e; };
  const bar = mk('ov-bar'), cap = document.createElement('div'), repl = document.createElement('div');
  cap.id = 'ov-cap'; repl.id = 'ov-repl'; bar.append(cap, repl);
  const cur = mk('ov-cur'), badge = mk('ov-badge'), card = mk('ov-card');
  cur.innerHTML = '<svg viewBox="0 0 26 26" width="26" height="26"><path d="M3 2v18l4.6-4.3 3 7 3.4-1.5-3-6.8h6.3z" fill="#fff" stroke="#111" stroke-width="1.5" stroke-linejoin="round"/></svg>';
  // In the top layer, so that it is also above dialogs.
  cur.popover = 'manual'; cur.showPopover();
  new MutationObserver(() => { if (document.querySelector('dialog[open]')) { cur.hidePopover(); cur.showPopover(); } }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] });
  let ghost = null, bt, mode = 'julia> ';
  const at = (x, y) => { cur.style.transform = `translate(${x - 3}px, ${y - 2}px)`; if (ghost) { ghost.style.left = `${x + 14}px`; ghost.style.top = `${y + 12}px`; } };
  at(900, 500);
  for (const t of ['pointermove', 'mousemove']) window.addEventListener(t, (e) => at(e.clientX, e.clientY), true);
  window.addEventListener('mousedown', (e) => { const r = document.createElement('div'); r.className = 'ov-ring'; r.style.left = `${e.clientX}px`; r.style.top = `${e.clientY}px`; document.body.append(r); setTimeout(() => r.remove(), 500); }, true);
  const line = (p, t) => { const d = document.createElement('div'); if (p) { const i = document.createElement('i'); i.textContent = mode; if (mode[0] === 'i') i.style.color = '#e5a13a'; d.append(i); } d.append(t); repl.append(d); while (repl.children.length > 12) repl.firstChild.remove(); return d; };
  let now = line(true, ''); now.className = 'on'; window.__o = {
    mode(m) { mode = m; },
    code(t, hl) { document.getElementById('ov-code')?.remove(); if (!t) return; const c = mk('ov-code'); t.split('\n').forEach((l) => { const d = document.createElement('div'); d.textContent = l || ' '; if (hl && l.includes(hl)) d.className = 'hl'; c.append(d); }); },
    at, say(b, s) { cap.style.opacity = 0; setTimeout(() => { cap.replaceChildren(Object.assign(document.createElement('b'), { textContent: b }), Object.assign(document.createElement('span'), { textContent: s })); cap.style.opacity = 1; }, 180); },
    prompt() { }, type(t) { now.lastChild.textContent = t; },
    output(t) { now.className = ''; if (t) for (const l of t.split('\n').slice(0, 4)) line(false, l); now = line(true, ''); now.className = 'on'; },
    badge(t) { badge.textContent = t; badge.style.opacity = 1; clearTimeout(bt); bt = setTimeout(() => { badge.style.opacity = 0; }, 1300); },
    ghost(t) { ghost?.remove(); ghost = null; if (t) { ghost = mk('ov-ghost'); ghost.textContent = t; } },
    card(b, s) { cur.style.opacity = b === null ? 1 : 0; if (b === null) { card.style.opacity = 0; return; } card.innerHTML = '<img src="data:image/svg+xml;base64,LOGO"><b></b><span></span>'; card.children[1].textContent = b; card.children[2].textContent = s; card.style.opacity = 1; },
  };
  card.style.opacity = 0;
  const vis = (e) => e && e.getClientRects().length;
  window.__f = {
    variable: (n) => [...document.querySelectorAll('#vargrid .ag-row')].find((r) => r.querySelector('[col-id="name"]')?.textContent.trim() === n),
    menu: (t) => [...document.querySelectorAll('.menu button')].find((b) => b.firstChild.textContent.replace('✓ ', '').startsWith(t)),
    btn: (t) => [...activeTab().body.querySelectorAll('button')].find((b) => vis(b) && b.textContent.trim() === t),
    cell: (r, c) => activeTab().body.querySelector(`.ag-row[row-index="${r}"] [col-id="${c}"]`),
    head: (c) => activeTab().body.querySelector(`.ag-header-cell[col-id="${c}"]`),
    filter: (c) => { const h = activeTab().body.querySelector(`.ag-header-cell[col-id="${c}"]`); const i = [...h.closest('.ag-header').querySelectorAll('.ag-floating-filter')].find((x) => x.getAttribute('aria-colindex') === h.getAttribute('aria-colindex')); return i; },
    tab: (t) => [...document.querySelectorAll('.tabs [role=tab], .tabs button')].find((b) => b.querySelector('.label')?.textContent === t),
    area: (a) => activeTab().body.querySelector(`.pivotpane [data-area="${a}"]`),
    field: (n) => [...activeTab().body.querySelectorAll('.pivotpane .fields li')].find((l) => l.querySelector('.mono').textContent === n),
    item: (t) => [...activeTab().body.querySelectorAll('.pivotpane .item .name')].find((b) => b.textContent.startsWith(t)),
    grid: () => activeTab().body.querySelector('.ag-root'),
    q: (s) => activeTab().body.querySelector(s),
    filterButton: (c) => [...window.__f.filter(c).querySelectorAll('.ag-floating-filter-button button, .ag-floating-filter-button-button')].find(vis),
    text: (sel, t) => [...document.querySelectorAll(sel)].find((e) => vis(e) && e.textContent.trim() === t),
  };
})()
