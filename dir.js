// The resource directory view: search across every entry, jump by section.
// These are links to other people's work. Nothing here runs inside RUYA.
window.DIRUI = (function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  let q = '', only = -1, total = 0;

  const hay = r => (r.n + ' ' + (r.t || '') + ' ' + r.d + ' ' + r.l.map(x => x[0] + ' ' + x[1]).join(' ')).toLowerCase();

  function draw() {
    const D = window.MV_DIR;
    const need = q.trim().toLowerCase();
    let shown = 0;
    const parts = [];
    D.sections.forEach((s, si) => {
      if (only >= 0 && only !== si) return;
      const rows = need ? s.rows.filter(r => hay(r).includes(need)) : s.rows;
      if (!rows.length) return;
      shown += rows.length;
      parts.push(`<section class="dsec"><h3 id="ds${si}">${esc(s.name)} <span class="mute">${rows.length}</span></h3>` +
        (s.note && !need ? `<p class="mute dnote">${esc(s.note)}</p>` : '') +
        '<ul class="dlist">' + rows.map(r =>
          `<li><div class="dn">${esc(r.n)}${r.t ? `<span class="dtag">${esc(r.t)}</span>` : ''}</div>
            <div class="dd">${esc(r.d)}</div>
            <div class="dl">${r.l.map(([t, u]) =>
            `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>`).join('')}</div></li>`).join('') +
        '</ul></section>');
    });
    $('dirout').innerHTML = parts.length ? parts.join('')
      : `<p class="mute">Nothing in the directory matches &ldquo;${esc(q)}&rdquo;.</p>`;
    $('dircount').textContent = need || only >= 0
      ? shown + ' of ' + total + ' entries shown'
      : total + ' entries across ' + D.sections.length + ' sections';
  }

  function init() {
    const D = window.MV_DIR;
    if (!D) return;
    total = D.sections.reduce((n, s) => n + s.rows.length, 0);
    $('dirmeta').innerHTML = `${esc(D.intro)}<br><span class="mute">Compiled by ${esc(D.author)}, ${esc(D.date)}.
      Every link was checked before publishing. These are other people&rsquo;s projects: they open in a new tab and none of them runs inside RUYA.</span>`;
    $('dirnav').innerHTML = `<button data-s="-1" aria-pressed="true">All</button>` +
      D.sections.map((s, i) => `<button data-s="${i}" aria-pressed="false">${esc(s.name.replace(/^Start here: /, ''))}</button>`).join('');
    $('dirnav').addEventListener('click', e => {
      const b = e.target.closest('[data-s]'); if (!b) return;
      only = +b.dataset.s;
      $('dirnav').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
      draw();
    });
    $('dirq').addEventListener('input', e => { q = e.target.value; draw(); });
    draw();
  }
  function show(i) {                       // called when a directory tool is picked
    only = i;
    const b = $('dirnav').querySelector(`[data-s="${i}"]`);
    $('dirnav').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    if (b) b.scrollIntoView({ block: 'nearest', inline: 'center' });
    draw();
  }
  return { init: init, show: show };
})();
