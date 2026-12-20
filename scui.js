// The single-cell workbench: a pipeline you can see, with every step's parameters exposed.
// Changing a parameter marks that step and everything downstream as out of date, which is
// the honest behaviour - a cluster number computed with different variable genes is a
// different answer, and the interface should not pretend otherwise.
window.SCUI = (function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const nf = new Intl.NumberFormat('en'), num = n => nf.format(n);

  const STEPS = [
    { id: 'load', name: 'Counts', note: 'Load the packed matrix' },
    { id: 'qc', name: 'Quality control', note: 'Genes, counts and mitochondrial share per cell' },
    { id: 'norm', name: 'Normalise', note: 'Counts per 10,000, then log' },
    { id: 'hvg', name: 'Variable genes', note: 'Dispersion against genes of similar abundance' },
    { id: 'pca', name: 'PCA', note: 'Randomised SVD on scaled variable genes' },
    { id: 'nbr', name: 'Neighbours', note: 'k nearest cells, shared-neighbour weights' },
    { id: 'clust', name: 'Clusters', note: 'Louvain communities' },
    { id: 'embed', name: 't-SNE', note: 'Two-dimensional layout' },
    { id: 'mark', name: 'Marker genes', note: 'Wilcoxon rank-sum, one cluster against the rest' },
    { id: 'organ', name: 'Onto the mouse', note: 'Marker genes to organs, through knockout data' }
  ];

  const P = {                       // parameters, with the ranges that make sense
    minGenes: 500, maxGenes: 9000, maxMito: 15,
    target: 10000, nHVG: 2000, clip: 10, nPC: 30, k: 15, resolution: 1.0,
    perplexity: 30, iters: 500, topN: 8
  };
  const R = {};                      // results, one per step id
  let done = -1, running = false, sel = -1, colourBy = 'cluster', geneColour = -1;
  let view = 0;                      // the step whose settings and results are on screen

  // ---------- the canvas of steps
  function drawFlow() {
    $('scflow').innerHTML = STEPS.map((s, i) => {
      const state = running && i === done + 1 ? 'run' : i <= done ? 'ok' : 'wait';
      return `<button class="node ${state}${i === view ? ' sel' : ''}" data-i="${i}" aria-current="${i === view}">
        <span class="k">${i + 1}</span><span class="t">${esc(s.name)}</span>
        <span class="s">${state === 'ok' ? summary(s.id) : state === 'run' ? 'running…' : 'not run'}</span></button>`;
    }).join('<span class="arrow" aria-hidden="true">→</span>');
  }
  function summary(id) {
    switch (id) {
      case 'load': return num(R.X.n) + ' cells';
      case 'qc': return num(R.keep.length) + ' kept';
      case 'norm': return 'CP' + num(P.target);
      case 'hvg': return num(P.nHVG) + ' genes';
      case 'pca': return P.nPC + ' PCs';
      case 'nbr': return 'k = ' + P.k;
      case 'clust': return R.L.k + ' clusters';
      case 'embed': return R.ts ? R.ts.iter + ' iterations' : '';
      case 'mark': return 'top ' + P.topN;
      case 'organ': return R.organ ? R.organ.hits + ' genes matched' : '';
    }
    return 'done';
  }

  // ---------- running
  const say = t => { $('scstatus').textContent = t; };
  function invalidate(from) { if (done >= from) done = from - 1; if (view > done + 1) view = done + 1; drawFlow(); drawPanel(); }

  async function runTo(target) {
    if (running) return;
    running = true; $('scrun').disabled = true;
    try {
      for (let i = done + 1; i <= target; i++) { view = i; drawFlow(); await step(i); done = i; drawFlow(); drawPanel(); }
      say('');
    } catch (e) {
      say('Stopped: ' + e.message);
    }
    running = false; $('scrun').disabled = false; drawFlow(); drawPanel();
  }

  async function step(i) {
    const id = STEPS[i].id;
    if (id === 'load') {
      if (R.X) return;
      say('Downloading the counts, about 3.5 MB…');
      R.X = await SC.load(MV_SC.bin, p => say('Downloading the counts… ' + Math.round(p * 100) + '%'));
    } else if (id === 'qc') {
      say('Measuring each cell');
      R.q = SC.qc(R.X, MV_SC.mito);
      R.keep = SC.filterCells(R.q, P);
      if (!R.keep.length) throw new Error('those thresholds keep no cells');
    } else if (id === 'norm') {
      say('Normalising'); await tick();
      R.N = SC.normalise(R.X, R.keep, P.target);
    } else if (id === 'hvg') {
      say('Finding variable genes'); await tick();
      R.H = SC.hvg(R.N, P.nHVG, 20);
    } else if (id === 'pca') {
      say('Scaling'); await tick();
      R.S = SC.scale(R.N, R.H.genes, P.clip);
      R.P = await SC.pca(R.S, P.nPC, s => say(s));
    } else if (id === 'nbr') {
      say('Nearest neighbours'); await tick();
      R.K = SC.knn(R.P, P.k); R.G = SC.graph(R.K);
    } else if (id === 'clust') {
      say('Louvain'); await tick();
      R.L = SC.louvain(R.G, P.resolution, 7);
      R.sizes = new Array(R.L.k).fill(0); for (const x of R.L.labels) R.sizes[x]++;
      sel = -1;
    } else if (id === 'embed') {
      R.ts = SC.tsneInit(R.P, P.perplexity, 11);
      for (let it = 0; it < P.iters; it += 25) {
        SC.tsneStep(R.ts, 25, 250);
        say('t-SNE, iteration ' + R.ts.iter + ' of ' + P.iters);
        drawPlot(); await tick();
      }
    } else if (id === 'mark') {
      say('Ranking genes in every cluster, this is the slow one'); await tick();
      R.M = SC.markers(R.N, R.L.labels, R.L.k, P.topN);
    } else if (id === 'organ') {
      say('Matching markers to mouse knockout data'); await tick();
      R.organ = toOrgans();
    }
  }
  const tick = () => new Promise(r => setTimeout(r, 16));

  // ---------- marker genes -> the organs RUYA already knows about
  // A cluster's markers are looked up among the mouse genes in the atlas; for each the organs
  // where changing that gene produced abnormal findings are counted. This says where a cell
  // type's own genes matter elsewhere in the body - not where these cells are.
  function toOrgans() {
    const G = window.MV_GENES, M = window.MV_META;
    if (!G || !R.M) return null;
    const by = new Map(G.map((g, i) => [g[0].toLowerCase(), i]));
    const per = [], seen = new Set();
    for (let c = 0; c < R.L.k; c++) {
      const score = new Float64Array(M.organs.length); const used = [];
      for (const m of R.M[c]) {
        const gi = by.get(MV_SC.sym[m.gene].toLowerCase());
        if (gi === undefined) continue;
        used.push(MV_SC.sym[m.gene]); seen.add(gi);
        const e = G[gi][8];
        for (let k = 0; k < e.length; k += 4) score[e[k]] += e[k + 1] + e[k + 3];
      }
      const mx = Math.max(...score) || 1;
      per.push({ score: Array.from(score, v => v / mx), genes: used });
    }
    return { per: per, hits: seen.size };
  }

  // ---------- panels
  function drawPanel() {
    // the panel follows the step you selected, not whatever ran last
    const show = view <= done ? view : -1;
    $('scparam').innerHTML = params(STEPS[view].id);
    $('scout').innerHTML = output(show);
    if (show >= 0 && ['clust', 'embed', 'mark', 'organ'].includes(STEPS[show].id)) drawPlot();
    wire();
  }

  const slider = (key, label, min, max, stepv, from) =>
    `<label class="p"><span>${label}</span><input type="range" data-p="${key}" data-from="${from}" min="${min}" max="${max}" step="${stepv}" value="${P[key]}"><b>${P[key]}</b></label>`;

  function params(id) {
    const h = [];
    if (id === 'qc' || id === 'norm') {
      h.push('<h4>Quality control</h4>');
      h.push(slider('minGenes', 'Fewest genes per cell', 0, 3000, 50, 1));
      h.push(slider('maxGenes', 'Most genes per cell', 2000, 12000, 100, 1));
      h.push(slider('maxMito', 'Most mitochondrial %', 1, 50, 1, 1));
    } else if (id === 'hvg') { h.push('<h4>Variable genes</h4>'); h.push(slider('nHVG', 'How many to keep', 200, 5000, 100, 3)); }
    else if (id === 'pca') { h.push('<h4>PCA</h4>'); h.push(slider('nPC', 'Components', 5, 50, 1, 4)); }
    else if (id === 'nbr') { h.push('<h4>Neighbours</h4>'); h.push(slider('k', 'Neighbours per cell', 5, 50, 1, 5)); }
    else if (id === 'clust') { h.push('<h4>Clusters</h4>'); h.push(slider('resolution', 'Resolution', .2, 2.5, .1, 6)); }
    else if (id === 'embed') { h.push('<h4>t-SNE</h4>'); h.push(slider('perplexity', 'Perplexity', 5, 60, 1, 7)); h.push(slider('iters', 'Iterations', 100, 1000, 50, 7)); }
    else if (id === 'mark') { h.push('<h4>Marker genes</h4>'); h.push(slider('topN', 'Per cluster', 3, 20, 1, 8)); }
    else h.push('<h4>' + esc(STEPS.find(s => s.id === id).name) + '</h4><p class="mute">No settings.</p>');
    return h.join('');
  }

  function output(show) {
    if (show < 0) return `<p>${esc(MV_SC.title)} — ${num(MV_SC.cells)} cells, ${num(MV_SC.genes)} genes.
      <br><span class="mute">${esc(MV_SC.source)}. Press Run to work through the pipeline.</span></p>`;
    const id = STEPS[show].id;
    if (id === 'load') return `<p>${num(R.X.n)} cells, ${num(R.X.g)} genes, ${num(R.X.idx.length)} non-zero counts in memory.</p>`;
    if (id === 'qc') {
      const med = a => { const b = Array.from(a).sort((x, y) => x - y); return b[b.length >> 1]; };
      return `<p>${num(R.keep.length)} of ${num(R.X.n)} cells kept. Median per cell: ${num(med(R.q.nGenes))} genes,
        ${num(Math.round(med(R.q.nCounts)))} counts, ${med(R.q.pctMito).toFixed(1)}% mitochondrial.</p>
        <div class="hists">${hist(R.q.nGenes, 'Genes per cell', P.minGenes, P.maxGenes)}
        ${hist(R.q.pctMito, 'Mitochondrial %', -1, P.maxMito)}</div>`;
    }
    if (id === 'norm') return `<p>Each cell scaled to ${num(P.target)} counts, then log(1+x).</p>`;
    if (id === 'hvg') return `<p>${num(P.nHVG)} variable genes, for example
      ${Array.from(R.H.genes.slice(0, 8)).map(g => '<b>' + esc(MV_SC.sym[g]) + '</b>').join(', ')}.</p>`;
    if (id === 'pca') return `<p>${P.nPC} components. The first five explain
      ${Array.from(R.P.varExp.slice(0, 5)).map(v => (v * 100).toFixed(1) + '%').join(', ')} of the variance in the scaled data.</p>
      <div class="scree">${Array.from(R.P.varExp).map((v, i) => `<i style="height:${Math.max(2, v / R.P.varExp[0] * 46)}px" title="PC${i + 1}: ${(v * 100).toFixed(1)}%"></i>`).join('')}</div>`;
    if (id === 'nbr') return `<p>Each cell joined to its ${P.k} nearest in PCA space, weighted by how many neighbours the pair share.</p>`;
    if (id === 'clust' || id === 'embed') return `<p>${R.L.k} clusters, modularity ${R.L.modularity.toFixed(3)}.
      ${id === 'embed' ? '' : 'Run t-SNE to lay them out.'} <span class="mute">Sizes: ${R.sizes.join(', ')}</span></p>`;
    if (id === 'mark' || id === 'organ') return markTable();
    return '';
  }

  function hist(a, label, lo, hi) {
    const n = 40, mn = Math.min(...a), mx = Math.max(...a), b = new Array(n).fill(0);
    for (const v of a) b[Math.min(n - 1, Math.floor((v - mn) / (mx - mn || 1) * n))]++;
    const top = Math.max(...b);
    return `<figure><figcaption>${label}</figcaption><div class="h">${b.map((v, i) => {
      const x = mn + (i + .5) / n * (mx - mn);
      const inRange = x >= lo && x <= hi;
      return `<i style="height:${v / top * 100}%" class="${inRange ? '' : 'out'}"></i>`;
    }).join('')}</div><small>${Math.round(mn)} – ${Math.round(mx)}</small></figure>`;
  }

  function markTable() {
    if (!R.M) return '';
    let h = '<div class="mk">';
    for (let c = 0; c < R.L.k; c++) {
      const on = sel === c;
      h += `<button class="cl ${on ? 'on' : ''}" data-c="${c}"><span class="dot" style="background:${hue(c)}"></span>
        <b>Cluster ${c}</b> <span class="mute">${R.sizes[c]} cells</span><br>
        <span class="g">${R.M[c].map(m => esc(MV_SC.sym[m.gene])).join(', ')}</span></button>`;
      if (on) {
        h += '<table><thead><tr><th>Gene</th><th>z</th><th>q</th><th>in cluster</th><th>log2 FC</th></tr></thead><tbody>' +
          R.M[c].map(m => `<tr><td>${esc(MV_SC.sym[m.gene])}</td><td>${m.z.toFixed(1)}</td>
            <td>${m.q < 1e-4 ? m.q.toExponential(0) : m.q.toFixed(4)}</td>
            <td>${Math.round(m.pct * 100)}%</td><td>${m.lfc.toFixed(1)}</td></tr>`).join('') + '</tbody></table>';
        if (R.organ && R.organ.per[c]) {
          const o = R.organ.per[c], M = window.MV_META;
          const top = o.score.map((v, i) => [v, i]).filter(x => x[0] > .02).sort((a, b) => b[0] - a[0]).slice(0, 6);
          h += o.genes.length
            ? `<p class="mute om">Of these markers, ${o.genes.map(esc).join(', ')} have mouse knockout data. Organs with findings:</p>
               <ul class="ob">${top.map(([v, i]) => `<li><span>${esc(M.organs[i].n)}</span><i style="width:${Math.round(v * 100)}%"></i></li>`).join('')}</ul>
               <p class="mute sm">This is where these genes matter when removed from the whole mouse. It is not where these cells are.</p>`
            : '<p class="mute om">None of these markers has mouse knockout data in the atlas.</p>';
        }
      }
    }
    return h + '</div>';
  }

  const HUES = ['#4c7ef3', '#e8622a', '#2fa36b', '#c74ac7', '#d9a520', '#2bb3c4', '#e0586f', '#7a62e0',
    '#6b9c2f', '#c2763a', '#3f8fb8', '#b14a8a', '#8a8f3a', '#5f6fd4', '#cf5f45', '#45a98f', '#9a5bd0'];
  const hue = c => HUES[c % HUES.length];

  // ---------- the scatter plot
  function drawPlot() {
    const cv = $('scplot'); if (!cv || !R.ts) return;
    const w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = w * dpr; cv.height = h * dpr;
    const x = cv.getContext('2d'); x.scale(dpr, dpr);
    x.fillStyle = '#0a0c0e'; x.fillRect(0, 0, w, h);
    const Y = R.ts.Y, n = R.ts.n;
    let mnx = Infinity, mxx = -Infinity, mny = Infinity, mxy = -Infinity;
    for (let i = 0; i < n; i++) {
      mnx = Math.min(mnx, Y[i * 2]); mxx = Math.max(mxx, Y[i * 2]);
      mny = Math.min(mny, Y[i * 2 + 1]); mxy = Math.max(mxy, Y[i * 2 + 1]);
    }
    const pad = 18, sx = (w - 2 * pad) / (mxx - mnx || 1), sy = (h - 2 * pad) / (mxy - mny || 1), s = Math.min(sx, sy);
    const px = i => pad + (Y[i * 2] - mnx) * s + (w - 2 * pad - (mxx - mnx) * s) / 2;
    const py = i => pad + (Y[i * 2 + 1] - mny) * s + (h - 2 * pad - (mxy - mny) * s) / 2;
    let val = null, vmax = 1;
    if (colourBy === 'gene' && geneColour >= 0) {
      val = new Float64Array(n);
      for (let c = 0; c < n; c++)
        for (let k = R.N.ptr[c]; k < R.N.ptr[c + 1]; k++) if (R.N.idx[k] === geneColour) { val[c] = R.N.val[k]; break; }
      vmax = Math.max(...val) || 1;
    } else if (colourBy === 'mito' || colourBy === 'genes') {
      val = new Float64Array(n);
      for (let c = 0; c < n; c++) val[c] = colourBy === 'mito' ? R.q.pctMito[R.keep[c]] : R.q.nGenes[R.keep[c]];
      vmax = Math.max(...val) || 1;
    }
    for (let i = 0; i < n; i++) {
      const lab = R.L ? R.L.labels[i] : 0;
      if (val) { const t = val[i] / vmax; x.fillStyle = `rgb(${Math.round(30 + 215 * t)},${Math.round(40 + 110 * t)},${Math.round(70 - 20 * t)})`; }
      else x.fillStyle = hue(lab);
      x.globalAlpha = sel < 0 || sel === lab ? .92 : .13;
      x.beginPath(); x.arc(px(i), py(i), 2.6, 0, 6.2832); x.fill();
    }
    x.globalAlpha = 1;
    if (R.L && colourBy === 'cluster') {                 // a number at each cluster's middle
      for (let c = 0; c < R.L.k; c++) {
        let ax = 0, ay = 0, m = 0;
        for (let i = 0; i < n; i++) if (R.L.labels[i] === c) { ax += px(i); ay += py(i); m++; }
        if (!m) continue;
        ax /= m; ay /= m;
        x.font = '600 12px system-ui,sans-serif'; x.textAlign = 'center';
        x.lineWidth = 3; x.strokeStyle = '#000b'; x.strokeText(c, ax, ay);
        x.fillStyle = '#fff'; x.fillText(c, ax, ay);
      }
    }
  }

  // ---------- events
  function wire() {
    $('scparam').querySelectorAll('input[type=range]').forEach(r => {
      r.oninput = () => { P[r.dataset.p] = +r.value; r.nextElementSibling.textContent = r.value; };
      r.onchange = () => invalidate(+r.dataset.from);
    });
    $('scout').querySelectorAll('[data-c]').forEach(b => {
      b.onclick = () => { sel = sel === +b.dataset.c ? -1 : +b.dataset.c; drawPanel(); };
    });
  }

  function init() {
    if (!window.MV_SC) return;
    drawFlow(); drawPanel();
    $('scflow').addEventListener('click', e => {
      const b = e.target.closest('[data-i]'); if (!b) return;
      const i = +b.dataset.i;
      // a step already done just opens; one not reached yet runs everything up to it
      if (i <= done) { view = i; drawFlow(); drawPanel(); } else runTo(i);
    });
    $('scrun').onclick = () => runTo(STEPS.length - 1);
    $('screset').onclick = () => { done = -1; sel = -1; view = 0; for (const k in R) delete R[k]; drawFlow(); drawPanel(); say(''); };
    $('sccolour').onchange = e => {
      colourBy = e.target.value;
      if (colourBy === 'gene') {
        const g = prompt('Colour by which gene?', 'Gad2');
        const i = g ? MV_SC.sym.findIndex(s => s.toLowerCase() === g.trim().toLowerCase()) : -1;
        if (i < 0) { say('No gene called that in this dataset.'); colourBy = 'cluster'; e.target.value = 'cluster'; }
        else geneColour = i;
      }
      drawPlot();
    };
    addEventListener('resize', () => { if (R.ts) drawPlot(); });
  }
  return {
    init: init,
    goto: i => { if (i <= done) { view = i; drawFlow(); drawPanel(); } else runTo(i); },
    redraw: () => { if (R.ts) drawPlot(); }
  };
})();
