{
const $ = id => document.getElementById(id), M = window.MV_META, T = window.MV_TERMS, D = window.MV_DISEASES, G = window.MV_GENES;
const O = M.organs, NO = O.length, nf = new Intl.NumberFormat('en'), num = n => nf.format(n);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const A = '#338ced', B = '#e76624';

// ---------- symptom profiles (same maths as pipeline/Evidence.cs)
const upMemo = new Map();
const up = t => { let s = upMemo.get(t); if (!s) { s = new Set([t]); upMemo.set(t, s); for (const p of T[t][3]) for (const a of up(p)) s.add(a); } return s; };
const root = T.findIndex(t => t[0] === '0000118');
const spread = list => { const p = new Map(); for (const [t, w] of list) for (const a of up(t)) if (a !== root && !(p.get(a) >= w)) p.set(a, w); return p; };
const parts = d => d[6].map(v => [Math.floor(v / 10), v % 10 === 9 || v % 10 === 0 ? 1 : v % 10 / 10, v % 10]);
const df = new Float64Array(T.length), prof = [];
for (let i = 0; i < M.nd; i++) { prof[i] = spread(parts(D[i])); for (const t of prof[i].keys()) df[t]++; }
const ic = Float64Array.from(df, n => Math.log(M.nd / Math.max(1, n)));
const unit = p => { let q = 0; for (const [t, w] of p) q += (w * ic[t]) ** 2; q = Math.sqrt(q) || 1; const r = new Map(); for (const [t, w] of p) r.set(t, w * ic[t] / q); return r; };
const vec = prof.map(unit);
const alike = (v, skip, n) => {
  const r = [];
  for (let i = 0; i < M.nd; i++) { if (i === skip) continue; let s = 0; const o = vec[i], [a, b] = v.size < o.size ? [v, o] : [o, v]; for (const [t, w] of a) { const x = b.get(t); if (x) s += w * x; } r.push([s, i]); }
  return r.sort((x, y) => y[0] - x[0]).slice(0, n);
};

// ---------- organ scores
const top100 = raw => { const m = Math.max(...raw); return raw.map(v => m > 0 ? v / m : 0); };
const human = list => { const raw = Array(NO).fill(0), n = Array(NO).fill(0); for (const [t, w] of list) for (let o = 0; o < NO; o++) if (T[t][2] >> o & 1) { raw[o] += w * ic[t]; n[o]++; } return { raw, n }; };
const lab = ids => { const raw = Array(NO).fill(0), tests = Array(NO).fill(0), sig = Array(NO).fill(0), pub = Array(NO).fill(0); for (const g of ids) { const e = G[g][8]; for (let k = 0; k < e.length; k += 4) { const o = e[k]; pub[o] += e[k + 1]; tests[o] += e[k + 2]; sig[o] += e[k + 3]; raw[o] += e[k + 1] + e[k + 3]; } } return { raw, tests, sig, pub }; };
const symptoms = s => s.k === 'd' ? parts(D[s.i]) : s.k === 'c' ? s.t.map(t => [t, 1]) : [];
const genesOf = s => s.k === 'd' ? D[s.i][7] : s.k === 'g' ? [s.i] : s.k === 'c' ? s.g : [];
const nameOf = s => s.k === 'd' ? D[s.i][1] : s.k === 'g' ? G[s.i][0] + ' changed' : s.k === 'c' ? s.n || 'Your disorder' : 'Healthy mouse';
// ---------- organ prediction. One logistic model per organ, trained by pipeline/Predict.cs.
// For organ o the model never sees a symptom that names o, so it has to infer involvement
// from the rest of the phenotype rather than read it off the input.
const MOD = window.MV_MODEL;
const okey = new Map(O.map((o, i) => [o.k, i]));
let vcol = null, mw = null;
const modReady = () => {                           // built on first use: termBy comes later in this file
  if (vcol || !MOD) return !!vcol;
  vcol = new Map(); mw = [];
  MOD.terms.forEach((id, i) => { const t = termBy.get(id); if (t !== undefined) vcol.set(t, i); });
  for (const g of MOD.organs) { const m = new Map(); for (let k = 0; k < g.w.length; k += 2) m.set(g.w[k], g.w[k + 1]); mw.push(m); }
  return true;
};
function predict(list) {
  if (!MOD || !list.length || !modReady()) return [];
  const out = [];
  MOD.organs.forEach((g, gi) => {
    const o = okey.get(g.k);
    if (!g.ok || o === undefined) return;          // too few cases to score honestly
    const cols = new Set();
    for (const [t] of list) {
      if (T[t][2] >> o & 1) continue;              // this symptom names the organ: drop it
      for (const a of up(t)) { const c = vcol.get(a); if (c !== undefined) cols.add(c); }
    }
    let z = g.b;
    for (const c of cols) { const w = mw[gi].get(c); if (w) z += w; }
    out.push({ o, p: 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, z)))), auc: g.auc, base: g.base });
  });
  return out.sort((x, y) => y.p - x.p);
}
function profile(s, layer) {
  if (s.k === 'n') return { mode: 'none', score: Array(NO).fill(0), raw: [] };
  if (s.k === 'c' && s.o.length) { const raw = Array(NO).fill(0); for (const [o, v] of s.o) raw[o] = Math.max(0, Math.min(100, v)); return { mode: 'own', raw, score: raw.map(v => v / 100) }; }
  const h = human(symptoms(s)), l = lab(genesOf(s)), hOk = h.raw.some(Boolean), lOk = l.raw.some(Boolean);
  const mode = layer === 'h' ? hOk ? 'h' : lOk ? 'm' : 'none' : lOk ? 'm' : hOk ? 'h' : 'none', src = mode === 'm' ? l : h;
  return { mode, score: top100(src.raw), raw: src.raw, h, l };
}

// ---------- state
const find = id => D.findIndex(d => d[0] === id), geneBy = new Map(G.map((g, i) => [g[0].toLowerCase(), i])), termBy = new Map(T.map((t, i) => [t[0], i]));
const st = { a: { k: 'n' }, b: { k: 'd', i: Math.max(0, find('OMIM:219700')) }, layer: 'h', organ: -1, map: 'd', by: 'c', cl: -1 };
let pa, pb, api = null, dirty = true, spin = !calm;

// ---------- search boxes
const base = [];
D.forEach((d, i) => base.push([d[1].toLowerCase(), 'd', i, d[2].toLowerCase(), d[0].toLowerCase()]));
G.forEach((g, i) => base.push([g[0].toLowerCase(), 'g', i, g[1].toLowerCase(), '']));
const termItems = T.map((t, i) => [t[1].toLowerCase(), 't', i, '', 'hp:' + t[0]]);
const rank = (s, q) => { const p = s.indexOf(q); return p < 0 ? 9 : s === q ? 0 : p === 0 ? 1 : /\W/.test(s[p - 1]) ? 2 : 4; };
function search(q, pool) {
  q = q.trim().toLowerCase(); if (!q) return [];
  const words = q.split(/\s+/), r = [];
  for (const it of pool) {
    let s = Math.min(rank(it[0], q), rank(it[3], q) + .5, it[4] === q ? 0 : 9);
    if (s >= 9) { if (words.length > 1 && words.every(w => it[0].includes(w) || it[3].includes(w))) s = 5; else continue; }
    if (it[1] === 'd' && it[2] < M.nd) s -= .2;
    r.push([s, it[0].length, it]);
  }
  return r.sort((x, y) => x[0] - y[0] || x[1] - y[1]).slice(0, 30).map(x => x[2]);
}
const line = ([, k, i]) => k === 'd' ? [D[i][1], (D[i][6].length ? D[i][6].length + ' symptoms' : 'No symptom list') + ', ' + D[i][7].length + ' linked genes, ' + D[i][0]] : k === 'g' ? [G[i][0], 'Gene, ' + num(G[i][6]) + ' mouse tests' + (G[i][1] ? ', human ' + G[i][1] : '')] : k === 't' ? [T[i][1], 'Symptom, HP:' + T[i][0]] : ['Healthy mouse', 'No disease'];
function combo(input, list, pool, pick, healthy) {
  let items = [], at = -1;
  const close = () => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); };
  const show = () => {
    items = search(input.value, pool); if (healthy && (!input.value.trim() || 'healthy mouse'.includes(input.value.trim().toLowerCase()))) items.unshift(['', 'n', 0]);
    at = items.length ? 0 : -1; list.hidden = !items.length && !input.value.trim();
    list.innerHTML = items.length ? items.map((x, i) => { const [a, b] = line(x); return `<li role="option" id="${list.id}${i}" data-i="${i}" aria-selected="${i === at}">${esc(a)}<small>${esc(b)}</small></li>`; }).join('') : '<li>No match. Try another spelling or a broader word.</li>';
    input.setAttribute('aria-expanded', String(!list.hidden));
  };
  const take = i => { if (items[i]) { close(); pick(items[i]); input.blur(); } };
  input.addEventListener('input', show);
  input.addEventListener('focus', () => { input.select(); if (healthy) { const v = input.value; input.value = ''; show(); input.value = v; input.select(); } });
  input.addEventListener('blur', () => setTimeout(() => { close(); label(); }, 180));
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); at = Math.max(0, Math.min(items.length - 1, at + (e.key === 'ArrowDown' ? 1 : -1))); [...list.children].forEach((c, i) => c.setAttribute('aria-selected', i === at)); list.children[at]?.scrollIntoView({ block: 'nearest' }); input.setAttribute('aria-activedescendant', list.id + at); }
    else if (e.key === 'Enter') { e.preventDefault(); take(at); } else if (e.key === 'Escape') close();
  });
  list.addEventListener('pointerdown', e => { e.preventDefault(); });
  list.addEventListener('click', e => { const l = e.target.closest('[data-i]'); if (l) take(+l.dataset.i); });
}
const label = () => { $('qa').value = nameOf(st.a); $('qb').value = nameOf(st.b); };
const choose = (side, k, i) => { st[side] = k === 'n' ? { k: 'n' } : { k, i }; st.organ = -1; if (k === 'd' || k === 'g') { st.map = k; st.cl = -1; } showView('atlas'); render(); };
combo($('qa'), $('la'), base, x => choose('a', x[1], x[2]), true);
combo($('qb'), $('lb'), base, x => choose('b', x[1], x[2]), false);

// ---------- everything that depends on the chosen diseases
const organs = (p, n, meshOnly) => p.score.map((v, i) => [v, i]).filter(x => x[0] > .02 && (!meshOnly || O[x[1]].m)).sort((x, y) => y[0] - x[0]).slice(0, n);
const srcLink = id => { const [a, b] = id.split(':'); return a === 'OMIM' ? 'https://omim.org/entry/' + b : a === 'ORPHA' ? 'https://www.orpha.net/en/disease/detail/' + b : a === 'DOID' ? 'https://disease-ontology.org/?id=' + id : ''; };
const btn = (k, i, t) => `<button class="link" data-k="${k}" data-i="${i}">${esc(t)}</button>`;
function render() {
  pa = profile(st.a, st.layer); pb = profile(st.b, st.layer);
  label(); $('na').textContent = nameOf(st.a); $('nb').textContent = nameOf(st.b);
  for (const [id, on] of [['lh', st.layer === 'h'], ['lm', st.layer === 'm'], ['md', st.map === 'd'], ['mg', st.map === 'g']]) $(id).setAttribute('aria-pressed', on);
  if (api) { api.state.score = [pa.score, pb.score]; api.state.sel = st.organ; }
  bars(); detail(); clusters(); $('co').value = st.by; dirty = true; drawMap(); saveHash(); flow(); pushHist();
}
const modeText = { h: 'recorded human symptoms', m: 'mouse experiments', own: 'the scores you entered', none: 'no organ evidence' };
function bars() {
  const two = st.a.k !== 'n';
  let t = `${nameOf(st.b)}: ${modeText[pb.mode]}.`; if (two) t += ` ${nameOf(st.a)}: ${modeText[pa.mode]}.`;
  if (pb.mode !== 'none' && pb.mode !== 'own' && pb.mode !== st.layer) t += st.layer === 'h' ? ' No human symptom list exists here, so mouse experiments are shown.' : ' No mouse experiments exist here, so human symptoms are shown.';
  $('barnote').textContent = t + ' The most affected organ is 100.';
  const ord = O.map((_, i) => i).sort((x, y) => pb.score[y] - pb.score[x] || pa.score[y] - pa.score[x]);
  $('barlist').innerHTML = ord.map(i => { const a = Math.round(pa.score[i] * 100), b = Math.round(pb.score[i] * 100); return `<button data-o="${i}" aria-pressed="${st.organ === i}"><span>${O[i].n}${O[i].m ? '' : ' <span class="mute">(bars only)</span>'}</span><span class="t">${two ? `<i style="width:${a}%;background:${A}"></i>` : ''}<i style="width:${b}%;background:${B}"></i></span><span class="v">${two ? a + '<br>' : ''}${b}</span></button>`; }).join('');
}
function detail() {
  const s = st.b, o = st.organ, syms = symptoms(s).map(([t, w, f]) => [ic[t] * w, t, f]).filter(x => o < 0 || T[x[1]][2] >> o & 1).sort((x, y) => y[0] - x[0]), gs = genesOf(s), l = lab(gs);
  const freq = f => f === 9 ? 'most or all patients' : f ? 'about ' + f * 10 + '% of patients' : 'frequency not stated';
  let h = `<div><h2>${esc(nameOf(s))}</h2>`;
  if (s.k === 'd') { const d = D[s.i]; h += `<p class="mute">${d[2] ? 'Also listed as ' + esc(d[2]) + '. ' : ''}<a href="${srcLink(d[0])}" rel="noopener">${esc(d[0])}</a></p>`; }
  if (s.k === 'g') h += `<p class="mute"><a href="https://www.mousephenotype.org/data/genes/MGI:${G[s.i][2]}" rel="noopener">Knockout data</a>, <a href="https://www.informatics.jax.org/marker/MGI:${G[s.i][2]}" rel="noopener">gene record</a></p>`;
  if (s.k === 'g') { const ds = []; D.forEach((d, i) => d[7].includes(s.i) && ds.push(i)); h += `<p>${ds.length ? 'Human diseases linked to this gene:' : 'No human disease is linked to this gene in the sources.'}</p><ul>${ds.slice(0, 12).map(i => `<li>${btn('d', i, D[i][1])}<span>${D[i][6].length} symptoms</span></li>`).join('')}</ul>${ds.length > 12 ? `<p class="mute">And ${ds.length - 12} more.</p>` : ''}`; }
  else h += `<p>${syms.length ? (o < 0 ? 'Most telling symptoms' : 'Symptoms in ' + O[o].n.toLowerCase()) + ' (' + syms.length + '):' : o < 0 ? 'No human symptom list.' : 'No human symptoms recorded in ' + O[o].n.toLowerCase() + '.'}</p><ul>${syms.slice(0, 10).map(x => `<li><span>${esc(T[x[1]][1])}</span><span>${s.k === 'd' ? freq(x[2]) : ''}</span></li>`).join('')}</ul>`;
  h += '</div><div><h2>Mouse experiments' + (o >= 0 ? ': ' + O[o].n.toLowerCase() : '') + '</h2>';
  if (!gs.length) h += '<p>No linked mouse gene with experiments.</p>';
  else {
    const sum = a => o < 0 ? Math.max(...a) : a[o], tests = o < 0 ? gs.reduce((n, g) => n + G[g][6], 0) : l.tests[o], sig = o < 0 ? gs.reduce((n, g) => n + G[g][7], 0) : l.sig[o];
    h += `<p>${num(tests)} knockout tests, ${num(sig)} clearly abnormal${o >= 0 ? '. ' + num(sum(l.pub)) + ' findings from published studies' : ''}.</p><ul>` + gs.map(g => { const e = G[g][8]; let n = 0; for (let k = 0; k < e.length; k += 4) if (o < 0 || e[k] === o) n += e[k + 1] + e[k + 3]; return [n, g]; }).sort((x, y) => y[0] - x[0]).slice(0, 10).map(([n, g]) => `<li>${s.k === 'g' ? `<span>${esc(G[g][0])}</span>` : btn('g', g, G[g][0])}<span>${num(n)} organ findings</span></li>`).join('') + '</ul>' + (gs.length > 10 ? `<p class="mute">And ${gs.length - 10} more linked genes.</p>` : '');
  }
  h += '</div><div><h2>Closest diseases</h2>';
  const v = s.k === 'd' && s.i < M.nd ? vec[s.i] : s.k === 'c' && s.t.length ? unit(spread(symptoms(s))) : null;
  st.near = v ? alike(v, s.k === 'd' ? s.i : -1, 10) : [];
  h += v ? `<p>By shared symptoms, out of ${num(M.nd)}:</p><ul>${st.near.map(([c, i]) => `<li>${btn('d', i, D[i][1])}<span>${Math.round(c * 100)}% alike</span></li>`).join('')}</ul>` : '<p>Needs at least one symptom' + (s.k === 'd' ? ' list. This disease has too few recorded symptoms.' : '. Add some under “Build your own”.') + '</p>';
  h += '</div><div><h2>What the model expects</h2>';
  const sy = symptoms(s);
  if (!MOD) h += '<p>The model did not load.</p>';
  else if (!sy.length) h += `<p>Needs at least one symptom${s.k === 'd' ? '. None are recorded for this disease.' : '. Add some under “Build your own”.'}</p>`;
  else {
    const hr = human(sy).raw, pr = predict(sy), fresh = pr.filter(r => r.p >= .5 && !hr[r.o]);
    h += `<p class="mute">Judged only from symptoms that do not name the organ, so this is a prediction rather than a restatement. Trained on ${num(MOD.nTrain)} other diseases.</p>`;
    h += '<ul>' + pr.slice(0, 10).map(r => {
      // flagged only when the model expects the organ AND no recorded symptom names it
      const flag = !hr[r.o] && r.p >= .5, pct = Math.round(r.p * 100);
      return `<li class="pr" title="Held-out AUC for this organ ${r.auc.toFixed(2)}; ${Math.round(r.base * 100)}% of diseases involve it">`
        + `<span>${O[r.o].n}${flag ? ' <span class="mute">(not recorded)</span>' : ''}</span><span class="v ${flag ? 'new' : ''}">${pct}%</span>`
        + `<span class="b"><i style="width:${pct}%;background:${flag ? '#f2c744' : B}"></i></span></li>`;
    }).join('') + '</ul>';
    h += fresh.length
      ? `<p class="mute" style="margin-top:8px">Marked “not recorded”: the model expects involvement, but no recorded symptom names that organ. Worth a look, not a finding.</p>`
      : '<p class="mute" style="margin-top:8px">Every organ the model expects already has a recorded symptom.</p>';
  }
  $('detail').innerHTML = h + '</div>';
}
$('detail').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) choose('b', b.dataset.k, +b.dataset.i); });
$('barlist').addEventListener('click', e => { const b = e.target.closest('[data-o]'); if (b) setOrgan(+b.dataset.o); });
const setOrgan = o => { st.organ = st.organ === o ? -1 : o; st.by = st.organ >= 0 ? o : 'c'; render(); };
$('lh').onclick = () => { st.layer = 'h'; render(); }; $('lm').onclick = () => { st.layer = 'm'; render(); };
$('ex').innerHTML = [['OMIM:219700', 'Cystic fibrosis'], ['OMIM:154700', 'Marfan syndrome'], ['OMIM:143100', 'Huntington disease'], ['OMIM:310200', 'Duchenne muscular dystrophy'], ['OMIM:125853', 'Type 2 diabetes'], ['OMIM:104300', 'Alzheimer disease'], ['OMIM:601665', 'Obesity']].filter(x => find(x[0]) >= 0).map(x => `<button data-i="${find(x[0])}">${x[1]}</button>`).join('');
$('ex').onclick = e => { const b = e.target.closest('[data-i]'); if (b) choose('b', 'd', +b.dataset.i); };

// ---------- 3D view
const cv = $('gl');
try { api = Mouse3D(cv, window.MV_MOUSE, O.map(o => o.k)); } catch (e) { console.error(e); }
$('load').hidden = !!api; if (!api) $('load').textContent = 'This browser cannot show the 3D mouse (WebGL 2 is off). The organ bars and the cluster map still work.';
const turn = (y, p) => { spin = false; $('spin').setAttribute('aria-pressed', 'false'); api.state.yaw = y; api.state.pitch = Math.max(-1.2, Math.min(1.2, p)); dirty = true; };
const zoom = f => { api.state.zoom = Math.max(.6, Math.min(5, api.state.zoom * f)); dirty = true; };
function leaders() {
  const W = cv.clientWidth, H = cv.clientHeight, out = [], tg = [];
  if (W > 620 && api.state.zoom < 1.3) for (const [s, p] of [[0, pa], [1, pb]]) {
    const L = organs(p, 5, true).filter(x => O[x[1]].k !== 'skin').map(([v, i]) => ({ i, v, at: api.where(i, s) })).sort((x, y) => x.at[1] - y.at[1]);
    let y = 30; for (const l of L) { l.y = Math.max(y, l.at[1]); y = l.y + 24; }
    const over = y - (H - 110); if (over > 0) for (const l of L) l.y -= over;
    for (const l of L) { const x = s ? W - 12 : 12, tx = s ? x - 106 : x + 106; out.push(`<path d="M${tx} ${l.y}L${l.at[0]} ${l.at[1]}"/>`); tg.push(`<span class="${s ? 'r' : ''}" style="left:${x}px;top:${l.y - 9}px">${O[l.i].n}</span>`); }
  }
  $('lead').innerHTML = out.join(''); $('tags').innerHTML = tg.join('');
}
if (api) {
  $('spin').setAttribute('aria-pressed', spin);
  let drag = null, moved = 0, last = 0;
  const tick = t => { if (spin && !drag && !document.hidden) { api.state.yaw += Math.min(50, t - last) * .00025; dirty = true; } last = t; if (dirty && cv.clientWidth) { dirty = false; api.draw(); leaders(); } requestAnimationFrame(tick); };
  requestAnimationFrame(tick); new ResizeObserver(() => dirty = true).observe(cv);
  cv.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; moved = 0; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => {
    if (drag) { const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; moved += Math.abs(dx) + Math.abs(dy); if (moved > 4) turn(api.state.yaw + dx * .008, api.state.pitch + (e.pointerType === 'mouse' ? dy * .006 : 0)); drag = [e.clientX, e.clientY]; $('tip').hidden = true; return; }
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, h = api.hit(x, y), tip = $('tip'); tip.hidden = h.organ < 0; if (h.organ < 0) return;
    const s = h.side ? st.b : st.a, p = h.side ? pb : pa; tip.innerHTML = `<b>${O[h.organ].n}</b><br>${s.k === 'n' ? 'Healthy mouse, nothing marked' : `Score ${Math.round(p.score[h.organ] * 100)} of 100` + (p.mode === 'h' ? `<br>${p.h.n[h.organ]} symptoms recorded` : p.mode === 'm' ? `<br>${num(p.raw[h.organ])} abnormal findings<br>${num(p.l.tests[h.organ])} knockout tests run` : '')}`;
    tip.style.left = Math.min(x + 14, r.width - 220) + 'px'; tip.style.top = Math.min(y + 14, r.height - 100) + 'px';
  });
  cv.addEventListener('pointerup', e => { if (drag && moved <= 4) { const r = cv.getBoundingClientRect(), h = api.hit(e.clientX - r.left, e.clientY - r.top); if (h.organ >= 0) setOrgan(h.organ); } drag = null; });
  cv.addEventListener('pointercancel', () => drag = null); cv.addEventListener('pointerleave', () => $('tip').hidden = true);
  cv.addEventListener('wheel', e => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); zoom(Math.exp(-e.deltaY * .003)); } }, { passive: false });
  cv.addEventListener('keydown', e => { const k = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, -.1], ArrowDown: [0, .1] }[e.key]; if (k) { e.preventDefault(); turn(api.state.yaw + k[0], api.state.pitch + k[1]); } else if (e.key === '+' || e.key === '=') zoom(1.2); else if (e.key === '-') zoom(1 / 1.2); });
  $('front').onclick = () => turn(0, 0); $('back').onclick = () => turn(Math.PI, 0); $('side').onclick = () => turn(Math.PI / 2, 0);
  $('zin').onclick = () => zoom(1.25); $('zout').onclick = () => zoom(.8);
  $('spin').onclick = () => { spin = !spin; $('spin').setAttribute('aria-pressed', spin); };
}

// ---------- cluster map
const mc = $('map'), cx = mc.getContext('2d'), mv = { x: 0, y: 0, z: 1 }; let hov = -1;
const share = { d: O.map(() => null), g: O.map(() => null) };
function shares(map, o) {
  if (!share[map][o]) { const n = map === 'd' ? M.nd : M.ng, r = new Float32Array(n); for (let i = 0; i < n; i++) r[i] = top100((map === 'd' ? human(parts(D[i])) : lab([i])).raw)[o]; share[map][o] = r; }
  return share[map][o];
}
const rows = () => st.map === 'd' ? [D, M.nd, M.dc] : [G, M.ng, M.gc];
const px = r => { const W = mc.clientWidth, H = mc.clientHeight, k = Math.min(W, H) / 20600 * mv.z, kx = k * Math.min(1.5, Math.max(1, W / H)); return [W / 2 + (r[3] - mv.x) * kx, H / 2 + (r[4] - mv.y) * k, kx, k]; };
const ramp = Array.from({ length: 11 }, (_, i) => { const v = i / 10; return `rgb(${Math.round(70 + 185 * v)},${Math.round(76 + 62 * v)},${Math.round(84 - 16 * v)})`; });
const hues = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'], paint = {};
// colours only keep neighbouring clusters apart; the names carry the identity
const tint = map => paint[map] ??= (() => { const m = mid(map), out = []; m.forEach((p, c) => { const cost = hues.map((_, h) => out.reduce((s, q, j) => s + (q === h ? 1 / ((m[j][3] - p[3]) ** 2 + (m[j][4] - p[4]) ** 2 + 1) : 0), 0)); out[c] = cost.indexOf(Math.min(...cost)); }); return out; })();
const short = t => { const s = t.replace(/^Abnormal(ity of)?( the)? /i, '').replace(/ (system )?(morphology|physiology)$/i, ''); return s[0].toUpperCase() + s.slice(1); };
const centres = {}; const mid = map => centres[map] ??= (() => { const [R, n, C] = rows(), x = C.map(() => []), y = C.map(() => []); for (let i = 0; i < n; i++) { x[R[i][5]].push(R[i][3]); y[R[i][5]].push(R[i][4]); } const m = a => a.sort((p, q) => p - q)[a.length >> 1]; return C.map((_, c) => [0, 0, 0, m(x[c]), m(y[c])]); })();
function spot(s) { // where a chosen item sits on the current map
  if (s.k === st.map && s.i < rows()[1]) return rows()[0][s.i];
  if (s.k === 'c' && st.map === 'd' && s === st.b && st.near?.length) { let w = 0, x = 0, y = 0; for (const [c, i] of st.near.slice(0, 3)) { w += c; x += c * D[i][3]; y += c * D[i][4]; } return w ? [0, 0, 0, x / w, y / w] : null; }
  return null;
}
function drawMap() {
  const r = Math.min(2, devicePixelRatio || 1), W = mc.clientWidth, H = mc.clientHeight; if (!W) return; mc.width = W * r; mc.height = H * r; cx.setTransform(r, 0, 0, r, 0, 0);
  const [R, n, C] = rows(), cm = st.by === 'c', v = cm ? null : shares(st.map, st.by), pal = cm ? hues : ramp, tc = cm && tint(st.map), rad = Math.min(5, 1.5 * Math.sqrt(mv.z)), bins = pal.map(() => []);
  for (let i = 0; i < n; i++) bins[cm ? tc[R[i][5]] : Math.round(v[i] * 10)].push(i);
  bins.forEach((b, k) => { cx.fillStyle = pal[k]; for (const i of b) { const p = px(R[i]); if (p[0] < -5 || p[1] < -5 || p[0] > W + 5 || p[1] > H + 5) continue; cx.globalAlpha = st.cl >= 0 && R[i][5] !== st.cl ? .16 : 1; cx.beginPath(); cx.arc(p[0], p[1], rad, 0, 7); cx.fill(); } }); cx.globalAlpha = 1;
  cx.font = '13px system-ui,sans-serif'; cx.textAlign = 'center'; cx.lineJoin = 'round'; const boxes = [];
  for (const [s, c] of [[st.a, A], [st.b, B]]) { const q = spot(s); if (!q) continue; const p = px(q); cx.strokeStyle = '#000'; cx.lineWidth = 6; cx.beginPath(); cx.arc(p[0], p[1], 9, 0, 7); cx.stroke(); cx.strokeStyle = '#fff'; cx.lineWidth = 3; cx.stroke(); cx.fillStyle = c; cx.beginPath(); cx.arc(p[0], p[1], 5, 0, 7); cx.fill(); const t = nameOf(s).slice(0, 42), w = cx.measureText(t).width, x = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, p[0])); boxes.push([x - w / 2, p[1] - 30, x + w / 2, p[1] + 10]); text(t, x, p[1] - 16, '#fff', 'bold '); }
  mid(st.map).forEach((m, c) => { if (st.cl >= 0 && c !== st.cl) return; const p = px(m), t = C[c].t[0] ? short(C[c].t[0][0]).slice(0, 40) : ''; const w = cx.measureText(t).width, b = [p[0] - w / 2 - 4, p[1] - 12, p[0] + w / 2 + 4, p[1] + 8]; if (b[0] < 0 || b[2] > W || b[1] < 0 || b[3] > H || boxes.some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1])) return; boxes.push(b); text(t, p[0], p[1] + 4, '#dfe3e7', ''); });
}
const text = (t, x, y, c, w) => { cx.font = w + '13px system-ui,sans-serif'; cx.strokeStyle = '#000d'; cx.lineWidth = 4; cx.strokeText(t, x, y); cx.fillStyle = c; cx.fillText(t, x, y); };
function clusters() {
  const [R, n, C] = rows(), d = st.map === 'd';
  $('mt').textContent = d ? 'Diseases that look alike sit together' : 'Genes that cause the same trouble sit together';
  $('mapnote').textContent = `Each dot is one of ${num(n)} ${d ? 'diseases, placed by shared symptoms' : 'mouse genes, placed by what goes wrong when the gene is changed'}. ${st.by === 'c' ? 'Each coloured patch is one cluster; colours repeat and only keep neighbours apart.' : 'Brighter orange means ' + O[st.by].n.toLowerCase() + ' is more affected.'} Click a dot to put it on the mouse.`;
  const full = c => C[c].t.map(t => `${esc(t[0])} ${Math.round(t[1] * 100)}%`).join(', ');
  if (st.cl < 0) { $('cl').innerHTML = `<p class="mute">${C.length} clusters, named by the findings that set them apart and how many members have them.</p>` + C.map((c, i) => `<button class="row" data-c="${i}">${esc(c.t[0] ? short(c.t[0][0]) : 'Mixed')} <small>${num(c.n)} ${d ? 'diseases' : 'genes'}. ${full(i)}</small></button>`).join(''); return; }
  const mem = []; for (let i = 0; i < n; i++) if (R[i][5] === st.cl) mem.push(i);
  $('cl').innerHTML = `<button data-c="-1">All clusters</button><p><b>${esc(C[st.cl].t[0] ? short(C[st.cl].t[0][0]) : 'Mixed')}</b><br><span class="mute">${num(mem.length)} ${d ? 'diseases' : 'genes'}. ${full(st.cl)}</span></p><ul>${mem.slice(0, 300).map(i => `<li>${btn(st.map, i, d ? D[i][1] : G[i][0])}</li>`).join('')}</ul>${mem.length > 300 ? `<p class="mute">First 300 shown. Use the search box for the rest.</p>` : ''}`;
}
$('cl').addEventListener('click', e => {
  const k = e.target.closest('[data-k]'), c = e.target.closest('[data-c]'); if (k) { const keep = st.cl; choose('b', k.dataset.k, +k.dataset.i); st.cl = keep; clusters(); drawMap(); }
  else if (c) { st.cl = +c.dataset.c; if (st.cl >= 0) { const m = mid(st.map)[st.cl]; Object.assign(mv, { x: m[3], y: m[4], z: 2.4 }); } else Object.assign(mv, { x: 0, y: 0, z: 1 }); clusters(); drawMap(); $('cl').scrollTop = 0; }
});
const near = (x, y) => { const [R, n] = rows(); let b = -1, m = 144; for (let i = 0; i < n; i++) { const p = px(R[i]), q = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (q < m) { m = q; b = i; } } return b; };
{ let d = null, mvd = 0; const at = e => { const r = mc.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  mc.addEventListener('pointerdown', e => { d = at(e); mvd = 0; mc.setPointerCapture(e.pointerId); });
  mc.addEventListener('pointermove', e => { const p = at(e), tip = $('maptip'); if (d) { const k = px([0, 0, 0, 0, 0]); mvd += Math.abs(p[0] - d[0]) + Math.abs(p[1] - d[1]); mv.x -= (p[0] - d[0]) / k[2]; mv.y -= (p[1] - d[1]) / k[3]; d = p; tip.hidden = true; drawMap(); return; }
    hov = near(...p); tip.hidden = hov < 0; mc.style.cursor = hov < 0 ? 'grab' : 'pointer'; if (hov < 0) return; const [R, , C] = rows(), r = R[hov]; tip.innerHTML = `<b>${esc(st.map === 'd' ? r[1] : r[0])}</b><br><span class="mute">Cluster: ${esc(C[r[5]].t.slice(0, 2).map(t => t[0]).join(', '))}</span>`; tip.style.left = Math.min(p[0] + 14, mc.clientWidth - 265) + 'px'; tip.style.top = Math.min(p[1] + 14, mc.clientHeight - 90) + 'px'; });
  mc.addEventListener('pointerup', e => { if (d && mvd < 5) { const i = near(...at(e)); if (i >= 0) choose('b', st.map, i); } d = null; });
  mc.addEventListener('pointercancel', () => d = null); mc.addEventListener('pointerleave', () => $('maptip').hidden = true);
  mc.addEventListener('wheel', e => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); mz(Math.exp(-e.deltaY * .003)); } }, { passive: false });
}
const mz = f => { mv.z = Math.max(1, Math.min(30, mv.z * f)); drawMap(); };
$('mzin').onclick = () => mz(1.5); $('mzout').onclick = () => mz(1 / 1.5); $('mres').onclick = () => { Object.assign(mv, { x: 0, y: 0, z: 1 }); st.cl = -1; clusters(); drawMap(); };
for (const [id, k] of [['md', 'd'], ['mg', 'g']]) $(id).onclick = () => { st.map = k; st.cl = -1; Object.assign(mv, { x: 0, y: 0, z: 1 }); render(); };
$('co').innerHTML = '<option value="c">Clusters</option>' + O.map((o, i) => `<option value="${i}">${o.n}</option>`).join(''); $('co').onchange = e => { st.by = e.target.value === 'c' ? 'c' : +e.target.value; clusters(); drawMap(); };
new ResizeObserver(drawMap).observe(mc);

// ---------- build your own
const own = { t: [], g: [] };
const chips = () => { $('oc').innerHTML = own.t.map(t => `<button data-t="${t}" aria-label="Remove ${esc(T[t][1])}">${esc(T[t][1])} ×</button>`).join('') + own.g.map(g => `<button data-g="${g}" aria-label="Remove gene ${esc(G[g][0])}">Gene ${esc(G[g][0])} ×</button>`).join(''); };
combo($('os'), $('ls'), termItems.concat(base.filter(x => x[1] === 'g')), x => { const l = x[1] === 't' ? own.t : own.g; if (!l.includes(x[2])) l.push(x[2]); $('os').value = ''; chips(); $('oerr').textContent = ''; }, false);
$('oc').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.t) own.t = own.t.filter(t => t !== +b.dataset.t); else own.g = own.g.filter(g => g !== +b.dataset.g); chips(); };
$('go').onclick = () => {
  const o = [], bad = [];
  for (const l of $('oo').value.split('\n').map(s => s.trim()).filter(Boolean)) { const m = l.match(/^(.+?)[\s,;:\t]+(\d+(?:\.\d+)?)\s*%?$/), q = m && m[1].trim().toLowerCase(), i = q ? O.findIndex(x => x.n.toLowerCase() === q || x.k === q || x.n.toLowerCase().startsWith(q) || x.n.toLowerCase() === q + 's') : -1; if (i < 0) bad.push(l); else o.push([i, +m[2]]); }
  $('oerr').textContent = bad.length ? `Not understood: ${bad.join('; ')}. Write an organ name from the bars, then a number from 0 to 100.` : !o.length && !own.t.length && !own.g.length ? 'Add at least one symptom, gene or organ score first.' : '';
  if ($('oerr').textContent) return;
  st.b = { k: 'c', n: $('on').value.trim(), t: [...own.t], g: [...own.g], o }; st.organ = -1; st.map = 'd'; st.cl = -1; if (!own.t.length && own.g.length) st.layer = 'm'; else st.layer = 'h'; showView('atlas'); curTool = 'Whole-body view'; drawTools(); render(); $('atlas').scrollIntoView();
};
$('clr').onclick = () => { own.t = []; own.g = []; $('on').value = $('oo').value = ''; $('oerr').textContent = ''; chips(); };

// ---------- links that reopen the same view
const pack = s => s.k === 'd' ? D[s.i][0] : s.k === 'g' ? 'gene:' + G[s.i][0] : s.k === 'c' ? 'own' : '';
let mine = '', started = false;
function saveHash() {
  const q = new URLSearchParams(); q.set('b', pack(st.b)); if (st.a.k !== 'n') q.set('a', pack(st.a)); if (st.layer === 'm') q.set('layer', 'mouse');
  if (st.b.k === 'c') { q.set('name', st.b.n); q.set('hp', st.b.t.map(t => T[t][0]).join('.')); q.set('genes', st.b.g.map(g => G[g][0]).join('.')); q.set('organs', st.b.o.map(x => O[x[0]].k + '.' + x[1]).join('_')); }
  mine = '#' + q; if (started) try { history.replaceState(null, '', mine); } catch { }
}
function loadHash() {
  if (!/^#.*\bb=/.test(location.hash)) return; const q = new URLSearchParams(location.hash.slice(1));
  const un = v => { if (!v) return { k: 'n' }; if (v.startsWith('gene:')) { const i = geneBy.get(v.slice(5).toLowerCase()); return i >= 0 ? { k: 'g', i } : { k: 'n' }; } const i = find(v); return i >= 0 ? { k: 'd', i } : { k: 'n' }; };
  st.layer = q.get('layer') === 'mouse' ? 'm' : 'h'; st.a = un(q.get('a'));
  if (q.get('b') === 'own') {
    own.t = (q.get('hp') || '').split('.').map(x => termBy.get(x)).filter(x => x >= 0); own.g = (q.get('genes') || '').split('.').map(x => geneBy.get(x.toLowerCase())).filter(x => x >= 0);
    const o = (q.get('organs') || '').split('_').map(x => { const p = x.indexOf('.'); return [O.findIndex(y => y.k === x.slice(0, p)), +x.slice(p + 1)]; }).filter(x => x[0] >= 0 && x[1] >= 0);
    st.b = { k: 'c', n: (q.get('name') || '').slice(0, 80), t: [...own.t], g: [...own.g], o }; $('on').value = st.b.n; $('oo').value = o.map(x => O[x[0]].n + ', ' + x[1]).join('\n'); chips();
  } else st.b = un(q.get('b'));
  if (st.b.k === 'g') st.map = 'g';
}
addEventListener('hashchange', () => { if (location.hash !== mine && /\bb=/.test(location.hash)) { loadHash(); render(); } });
$('share').onclick = async () => { const u = location.href.split('#')[0] + mine; try { await navigator.clipboard.writeText(u); $('share').textContent = 'Link copied'; } catch { $('share').textContent = 'Copy failed; use the address bar'; } setTimeout(() => $('share').textContent = 'Copy link to this view', 2500); };

// ---------- sources
const R = M.records, pc = v => Math.round(v * 100) + '%';
$('src').innerHTML = [[R.total, 'records read in total'], [R.tests, `statistical tests on knockout mice, from ${M.centres.length} research centres (<a href="https://www.mousephenotype.org">IMPC</a>, CC BY 4.0)`], [R.mgi, 'published mouse findings (<a href="https://www.informatics.jax.org">Mouse Genome Informatics</a>, CC BY 4.0)'], [R.hpoa + R.g2p, 'human disease, gene and symptom links (<a href="https://hpo.jax.org">Human Phenotype Ontology</a>)'], [M.nd, 'diseases with enough symptoms to cluster'], [1, 'real mouse anatomy (<a href="https://neuroimage.usc.edu/neuro/Digimouse">Digimouse</a>, CC BY-SA 4.0)']].map(x => `<div><b>${num(x[0])}</b>${x[1]}</div>`).join('');
$('check').textContent = `Check on the clusters: two diseases linked to the same gene land in the same cluster ${pc(M.check.dObs)} of the time, against ${pc(M.check.dExp)} expected by chance. Two mouse genes linked to the same disease do so ${pc(M.check.gObs)} of the time, against ${pc(M.check.gExp)} by chance. Gene information was not used to cluster diseases, though related entries can share wording from the same sources.`;

if (MOD) {
  const ok = MOD.organs.filter(g => g.ok), best = ok.slice().sort((a, b) => b.auc - a.auc)[0], worst = ok.slice().sort((a, b) => a.auc - b.auc)[0];
  const nm = g => (O[okey.get(g.k)] || { n: g.k }).n.toLowerCase();
  $('mcheck').textContent = `Check on the model: across the ${ok.length} organs with enough cases, it reaches an average AUC of `
    + `${MOD.macroAuc.toFixed(3)} on the ${num(MOD.nTest)} diseases held out of training, against ${MOD.macroCount.toFixed(3)} `
    + `for a baseline that only counts how many symptoms a disease has. Best is ${nm(best)} at ${best.auc.toFixed(2)}, weakest `
    + `${nm(worst)} at ${worst.auc.toFixed(2)}. The other ${MOD.organs.length - ok.length} organs have too few recorded cases to score, so no prediction is shown for them.`;
}

// ---------- workbench: tool panel, the chain of steps, and a history of results
const VIEWS = ['atlas', 'clusters', 'own', 'singlecell', 'directory', 'about'];
const TOOLS = [
  ['Get data', [
    ['Load a disease', 'Search 14,407 human diseases', 'atlas', 'qb'],
    ['Load a mouse gene', 'Search 16,337 genes with mouse data', 'atlas', 'qb'],
    ['Enter your own phenotype', 'Symptoms, genes or your own organ scores', 'own', 'os']]],
  ['Visualise', [
    ['Whole-body view', 'Both mice, rotate and zoom', 'atlas', 'view'],
    ['Organ chart', 'All 28 organs ranked by score', 'atlas', 'bars'],
    ['Compare two side by side', 'Put a second subject on the left mouse', 'atlas', 'qa'],
    ['Switch evidence layer', 'Human symptoms or mouse experiments', 'atlas', 'lh']]],
  ['Analyse', [
    ['Predict organ involvement', 'Organs the records may be missing', 'atlas', 'detail'],
    ['Find similar diseases', 'Nearest neighbours by symptom profile', 'atlas', 'detail']]],
  ['Single cell', [
    ['Load count matrix', '1,301 mouse brain cells, 13,403 genes', 'singlecell', 'scflow', 0],
    ['Cell quality control', 'Genes, counts and mitochondrial share', 'singlecell', 'scflow', 1],
    ['Normalise counts', 'Counts per 10,000, then log', 'singlecell', 'scflow', 2],
    ['Find variable genes', 'Dispersion against similar abundance', 'singlecell', 'scflow', 3],
    ['Principal components', 'Randomised SVD on scaled genes', 'singlecell', 'scflow', 4],
    ['Neighbour graph', 'k nearest cells, shared-neighbour weights', 'singlecell', 'scflow', 5],
    ['Cluster cells', 'Louvain communities', 'singlecell', 'scflow', 6],
    ['t-SNE layout', 'Lay the cells out in two dimensions', 'singlecell', 'scflow', 7],
    ['Marker genes', 'Wilcoxon rank-sum per cluster', 'singlecell', 'scflow', 8],
    ['Markers onto the mouse', 'Cluster genes to organs, via knockouts', 'singlecell', 'scflow', 9],
    ['Colour cells by a gene', 'Expression of any gene on the layout', 'singlecell', 'sccolour']]],
  ['Explore', [
    ['Cluster map', '11,593 diseases and 12,048 genes grouped', 'clusters', 'mapbox']]],
  ['Resource directory', [
    ['Search the directory', 'Every tool, portal and atlas in one search', 'directory', 'dirq'],
    ['Catalogs of every tool', 'scRNA-tools, awesome lists, GitHub topics', 'directory', 'dirq', undefined, 0],
    ['Core frameworks', 'Scanpy, Seurat, scverse, Bioconductor', 'directory', 'dirq', undefined, 1],
    ['Upstream and QC', 'Cell Ranger, doublets, ambient RNA', 'directory', 'dirq', undefined, 2],
    ['Downstream analysis', 'Integration, annotation, trajectories, DE', 'directory', 'dirq', undefined, 3],
    ['Epigenomics and multi-omics', 'scATAC, CITE-seq, multiome, proteomics', 'directory', 'dirq', undefined, 4],
    ['Spatial omics', 'Squidpy, deconvolution, segmentation, viewers', 'directory', 'dirq', undefined, 5],
    ['Foundation and virtual-cell models', 'scGPT, Geneformer, State, perturbation', 'directory', 'dirq', undefined, 6],
    ['Bulk transcriptomics', 'STAR, DESeq2, enrichment, deconvolution', 'directory', 'dirq', undefined, 7],
    ['Data portals and atlases', 'CELLxGENE, HCA, GEO, Allen Brain', 'directory', 'dirq', undefined, 8],
    ['Learning and communities', 'Books, courses, benchmarks, forums', 'directory', 'dirq', undefined, 9]]],
  ['Help', [
    ['Data and limits', 'Sources, method, and what it cannot tell you', 'about', 'src']]]];

let curView = 'atlas', curTool = 'Load a disease';
function showView(v) {
  curView = v;
  for (const s of VIEWS) $(s).hidden = s !== v;
  // the chain describes the atlas result, so it would only confuse the other views -
  // and beside the single-cell pipeline it would read as a second, competing one
  $('flow').hidden = v !== 'atlas';
  if (v === 'atlas') { dirty = true; dispatchEvent(new Event('resize')); }
  if (v === 'clusters') drawMap();
  if (v === 'singlecell' && window.SCUI) SCUI.redraw();
}
function drawTools() {
  const q = $('tq').value.trim().toLowerCase();
  let h = '';
  for (const [cat, list] of TOOLS) {
    const keep = list.filter(t => !q || (t[0] + ' ' + t[1]).toLowerCase().includes(q));
    if (!keep.length) continue;
    h += `<div class="tcat">${cat}</div>` + keep.map(t =>
      `<button class="tool" data-v="${t[2]}" data-f="${t[3]}" data-n="${esc(t[0])}"${t[4] === undefined ? '' : ` data-step="${t[4]}"`}${t[5] === undefined ? '' : ` data-sec="${t[5]}"`} aria-current="${t[0] === curTool}">${esc(t[0])}<small>${esc(t[1])}</small></button>`).join('');
  }
  $('toollist').innerHTML = h || '<p class="mute" style="padding:6px">No tool matches.</p>';
}
$('tq').addEventListener('input', drawTools);
$('toollist').addEventListener('click', e => {
  const b = e.target.closest('.tool'); if (!b) return;
  curTool = b.dataset.n; showView(b.dataset.v); drawTools();
  $('toolpanel').classList.remove('open'); $('tgt').setAttribute('aria-expanded', 'false');
  const t = $(b.dataset.f);
  if (t) { t.scrollIntoView({ block: 'center' }); if (/^(qa|qb|os)$/.test(b.dataset.f)) t.focus(); }
  // a single-cell tool runs the pipeline as far as its own step, so picking "Marker genes"
  // does the earlier steps rather than leaving the panel empty
  if (b.dataset.step !== undefined && window.SCUI) SCUI.goto(+b.dataset.step);
  // a directory tool opens that one section rather than the whole list
  if (b.dataset.sec !== undefined && window.DIRUI) DIRUI.show(+b.dataset.sec);
});
for (const [id, pane] of [['tgt', 'toolpanel'], ['hgt', 'histpanel']])
  $(id).onclick = () => { const on = $(pane).classList.toggle('open'); $(id).setAttribute('aria-expanded', on); };

// ---------- draggable panel edges, remembered between visits
// Keyboard too: the handles are buttons, so arrow keys move them for anyone not using a mouse.
const WKEY = 'mv-widths';
const W = { tw: 252, hw: 288 };
try { Object.assign(W, JSON.parse(localStorage.getItem(WKEY) || '{}')); } catch { }
const setW = () => {
  W.tw = Math.max(170, Math.min(420, W.tw)); W.hw = Math.max(190, Math.min(460, W.hw));
  $('shell').style.setProperty('--tw', W.tw + 'px');
  $('shell').style.setProperty('--hw', W.hw + 'px');
  try { localStorage.setItem(WKEY, JSON.stringify(W)); } catch { }
  dirty = true; dispatchEvent(new Event('resize'));
};
setW();
for (const [id, key, dir] of [['rz1', 'tw', 1], ['rz2', 'hw', -1]]) {
  const h = $(id);
  h.addEventListener('pointerdown', e => {
    e.preventDefault(); h.setPointerCapture(e.pointerId);
    const x0 = e.clientX, w0 = W[key];
    const move = ev => { W[key] = w0 + (ev.clientX - x0) * dir; setW(); };
    const up = () => { h.removeEventListener('pointermove', move); h.removeEventListener('pointerup', up); };
    h.addEventListener('pointermove', move); h.addEventListener('pointerup', up);
  });
  h.addEventListener('keydown', e => {
    const step = e.key === 'ArrowLeft' ? -16 : e.key === 'ArrowRight' ? 16 : 0;
    if (!step) return;
    e.preventDefault(); W[key] += step * dir; setW();
  });
}

// The chain of steps behind the result on screen. Unlike the single-cell pipeline these have
// already happened, so there is no run state: each card is a way back to the part of the
// result it names.
function flow() {
  const s = st.b, step = [];
  step.push(['Input', nameOf(s), s.k === 'c' ? 'os' : 'qb']);
  if (st.a.k !== 'n') step.push(['Compare', nameOf(st.a), 'qa']);
  step.push(['Evidence', modeText[pb.mode], 'lh']);
  step.push(['Organ score', O.length + ' organs', 'bars']);
  if (MOD && symptoms(s).length) step.push(['Model', 'organ prediction', 'detail']);
  if (st.organ >= 0) step.push(['Focus', O[st.organ].n, 'bars']);
  $('flow').innerHTML = step.map(([t, v, f], i) =>
    `<button class="node" data-f="${f}" title="${esc(t)}: ${esc(v)}">
      <span class="k">${i + 1}</span><span class="t">${esc(t)}</span><span class="s">${esc(v)}</span></button>`
  ).join('<span class="arrow" aria-hidden="true">→</span>');
}
$('flow').addEventListener('click', e => {
  const b = e.target.closest('.node'); if (!b) return;
  // the own-phenotype form lives in another view, so go there before trying to focus it
  if (b.dataset.f === 'os') { showView('own'); curTool = 'Enter your own phenotype'; drawTools(); }
  const t = $(b.dataset.f); if (!t) return;
  t.scrollIntoView({ block: 'center' });
  if (/^(qa|qb|os)$/.test(b.dataset.f)) t.focus();
});

const HKEY = 'mv-history';
let hist = [];
try { hist = JSON.parse(localStorage.getItem(HKEY) || '[]').slice(0, 40); } catch { hist = []; }
function drawHist() {
  $('histnote').textContent = hist.length
    ? 'Every result you open is kept here, newest first. Click one to reopen it.'
    : 'Nothing yet. Run a tool and the results appear here.';
  $('histlist').innerHTML = hist.map((x, i) =>
    `<button class="hitem" data-h="${esc(x.h)}" aria-current="${x.h === mine}"><span class="n">${hist.length - i}</span><span>${esc(x.label)}<small>${esc(x.sub)}</small></span></button>`).join('');
}
function pushHist() {
  if (!started) return;
  const sub = st.b.k === 'd' ? D[st.b.i][0] : st.b.k === 'g' ? 'mouse gene' : st.b.k === 'c' ? 'your phenotype' : 'no disease';
  if (!hist[0] || hist[0].h !== mine) {
    hist = hist.filter(x => x.h !== mine);                 // reopening moves it up, not a copy
    hist.unshift({ h: mine, label: nameOf(st.b), sub: sub + (st.a.k !== 'n' ? ' · vs ' + nameOf(st.a) : '') });
    hist = hist.slice(0, 40);
    try { localStorage.setItem(HKEY, JSON.stringify(hist)); } catch { }
  }
  drawHist();
}
$('histlist').addEventListener('click', e => {
  const b = e.target.closest('[data-h]'); if (!b) return;
  showView('atlas'); curTool = 'Load a disease'; drawTools();
  $('histpanel').classList.remove('open'); $('hgt').setAttribute('aria-expanded', 'false');
  if (b.dataset.h === mine) return;
  location.hash = b.dataset.h.replace(/^#/, '');
});
$('histclear').onclick = () => { hist = []; try { localStorage.removeItem(HKEY); } catch { } drawHist(); };

drawTools(); drawHist(); if (window.SCUI) SCUI.init(); if (window.DIRUI) DIRUI.init();
loadHash(); render(); started = true; pushHist();
}
