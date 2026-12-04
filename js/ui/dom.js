// Kleine DOM-Helfer, Dialoge, Meldungen und Belohnungs-Effekte.
export function h(tag, attrs = {}, kinder = []) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const k of [].concat(kinder)) if (k != null) el.append(k);
  return el;
}

export function dialog(inhalt, { klasse = '', onClose, schliessbar = true } = {}) {
  const hg = h('div', { class: 'dlg-hg' });
  const box = h('div', { class: 'dlg ' + klasse, role: 'dialog', 'aria-modal': 'true' });
  const zu = () => {
    document.removeEventListener('keydown', taste);
    hg.classList.remove('an');
    setTimeout(() => hg.remove(), 260);
    onClose && onClose();
  };
  const taste = (e) => { if (e.key === 'Escape' && schliessbar) { e.stopPropagation(); zu(); } };
  if (schliessbar) box.append(h('button', { class: 'x', 'aria-label': 'Schliessen', text: '×', onclick: zu }));
  box.append(...[].concat(inhalt));
  hg.append(box);
  if (schliessbar) hg.addEventListener('pointerdown', (e) => { if (e.target === hg) zu(); });
  document.addEventListener('keydown', taste);
  document.getElementById('dlg-root').append(hg);
  requestAnimationFrame(() => hg.classList.add('an'));
  return { hg, box, zu };
}

export function meldung(html, typ = '') {
  const root = document.getElementById('meldungen');
  const el = h('div', { class: 'meldung ' + typ, html });
  root.prepend(el);
  while (root.children.length > 4) root.lastElementChild.remove();
  setTimeout(() => { el.classList.add('weg'); setTimeout(() => el.remove(), 400); }, 3400);
}

export function schwebeText(x, y, text, klasse = '') {
  const el = h('div', { class: 'schwebe ' + klasse, html: text });
  el.style.left = x + 'px'; el.style.top = y + 'px';
  document.getElementById('fx').append(el);
  setTimeout(() => el.remove(), 1800);
}

// Sporenwolke: kleine leuchtende Punkte, die auseinanderstieben
export function sporenWolke(x, y, { n = 26, farben = ['#ffe9a0', '#c9ff8a', '#fff'], weite = 120 } = {}) {
  const fx = document.getElementById('fx');
  for (let i = 0; i < n; i++) {
    const p = h('i', { class: 'spore' });
    const a = Math.random() * Math.PI * 2, d = weite * (0.3 + Math.random() * 0.7);
    p.style.left = x + 'px'; p.style.top = y + 'px';
    p.style.background = farben[i % farben.length];
    const s = 3 + Math.random() * 5;
    p.style.width = p.style.height = s + 'px';
    fx.append(p);
    p.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d - 40}px)) scale(.3)`, opacity: 0 }], { duration: 900 + Math.random() * 700, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => p.remove();
  }
}

// Etwas fliegt von A nach B (z. B. Pilz in den Korb, Sporen in den Zähler)
export function fliege(von, nach, html, { dauer = 800, klasse = '' } = {}) {
  return new Promise((ok) => {
    const el = h('div', { class: 'flieger ' + klasse, html });
    document.getElementById('fx').append(el);
    const a = von, b = nach.getBoundingClientRect ? nach.getBoundingClientRect() : nach;
    const ax = a.left + a.width / 2, ay = a.top + a.height / 2, bx = b.left + b.width / 2, by = b.top + b.height / 2;
    el.animate([
      { transform: `translate(${ax}px, ${ay}px) translate(-50%,-50%) scale(1)`, opacity: 1 },
      { transform: `translate(${(ax + bx) / 2}px, ${Math.min(ay, by) - 120}px) translate(-50%,-50%) scale(.8)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${bx}px, ${by}px) translate(-50%,-50%) scale(.3)`, opacity: 0.2 },
    ], { duration: dauer, easing: 'cubic-bezier(.4,0,.6,1)' }).onfinish = () => { el.remove(); ok(); };
  });
}

export function zahlHochzaehlen(el, von, nach, dauer = 700) {
  const t0 = performance.now();
  const schritt = (t) => { const u = Math.min(1, (t - t0) / dauer); el.textContent = Math.round(von + (nach - von) * (1 - (1 - u) ** 3)).toLocaleString('de-CH'); if (u < 1) requestAnimationFrame(schritt); };
  requestAnimationFrame(schritt);
}
