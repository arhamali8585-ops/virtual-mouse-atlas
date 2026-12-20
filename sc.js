// Single-cell analysis, run in the browser on raw counts.
//
// Every step below is the real calculation, not a stored answer: change a parameter and the
// numbers downstream change. Nothing is sent anywhere. The steps follow the ordinary route -
// quality control, normalisation, variable genes, scaling, PCA, a neighbour graph, Louvain
// communities, t-SNE, then marker genes by Wilcoxon rank-sum.
//
// Two honest notes on what this is not:
//  * The clustering is Louvain, not Leiden. Leiden adds a refinement pass that guarantees
//    well-connected communities; it is not implemented here, so the name is not used.
//  * The layout is t-SNE, not UMAP. They answer the same question differently; neither
//    distance between far-apart islands means anything.
window.SC = (function () {
  'use strict';
  const yield_ = () => new Promise(r => setTimeout(r, 0));

  // ---------- counts, read from the packed file
  // Stored as one varint stream: cell count, gene count, then per cell the number of entries
  // and, for each, the gap from the previous gene index and the count.
  async function load(url, onProgress) {
    const res = await fetch(url);
    if (!res.ok) throw new Error('Could not load the counts (' + res.status + ')');
    const total = +res.headers.get('content-length') || 0;
    const parts = []; let got = 0;
    const reader = res.body && res.body.getReader ? res.body.getReader() : null;
    if (reader) {
      for (; ;) {
        const { done, value } = await reader.read();
        if (done) break;
        parts.push(value); got += value.length;
        if (onProgress) onProgress(total ? got / total : 0, got);
      }
    } else parts.push(new Uint8Array(await res.arrayBuffer()));
    let len = 0; for (const p of parts) len += p.length;
    const b = new Uint8Array(len); let at = 0;
    for (const p of parts) { b.set(p, at); at += p.length; }

    let i = 0;
    const v = () => { let x = 0, s = 0, c; do { c = b[i++]; x |= (c & 127) << s; s += 7; } while (c & 128); return x; };
    const n = v(), g = v();
    const ptr = new Int32Array(n + 1);
    // first pass over the stream would cost a second decode, so grow as we go
    let cap = 1 << 22, idx = new Int32Array(cap), val = new Float32Array(cap), k = 0;
    for (let c = 0; c < n; c++) {
      const m = v();
      if (k + m > cap) {
        while (k + m > cap) cap *= 2;
        const ni = new Int32Array(cap); ni.set(idx); idx = ni;
        const nv = new Float32Array(cap); nv.set(val); val = nv;
      }
      let gene = 0;
      for (let j = 0; j < m; j++) { gene += v(); idx[k] = gene; val[k] = v(); k++; }
      ptr[c + 1] = k;
    }
    return { n: n, g: g, ptr: ptr, idx: idx.subarray(0, k), val: val.slice(0, k) };
  }

  // ---------- quality control: what each cell looks like before anything is thrown away
  function qc(X, mito) {
    const isMito = new Uint8Array(X.g);
    for (const m of mito) isMito[m] = 1;
    const nGenes = new Int32Array(X.n), nCounts = new Float64Array(X.n), pctMito = new Float64Array(X.n);
    for (let c = 0; c < X.n; c++) {
      let tot = 0, mt = 0;
      for (let k = X.ptr[c]; k < X.ptr[c + 1]; k++) { tot += X.val[k]; if (isMito[X.idx[k]]) mt += X.val[k]; }
      nGenes[c] = X.ptr[c + 1] - X.ptr[c]; nCounts[c] = tot; pctMito[c] = tot ? 100 * mt / tot : 0;
    }
    return { nGenes: nGenes, nCounts: nCounts, pctMito: pctMito };
  }

  function filterCells(q, o) {
    const keep = [];
    for (let c = 0; c < q.nGenes.length; c++)
      if (q.nGenes[c] >= o.minGenes && q.nGenes[c] <= o.maxGenes && q.pctMito[c] <= o.maxMito) keep.push(c);
    return Int32Array.from(keep);
  }

  // ---------- counts per 10,000, then log(1+x): puts cells on a common scale
  function normalise(X, cells, target) {
    const ptr = new Int32Array(cells.length + 1);
    let k = 0;
    for (let i = 0; i < cells.length; i++) { const c = cells[i]; k += X.ptr[c + 1] - X.ptr[c]; ptr[i + 1] = k; }
    const idx = new Int32Array(k), val = new Float32Array(k);
    let at = 0;
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i]; let tot = 0;
      for (let j = X.ptr[c]; j < X.ptr[c + 1]; j++) tot += X.val[j];
      const f = tot ? target / tot : 0;
      for (let j = X.ptr[c]; j < X.ptr[c + 1]; j++) { idx[at] = X.idx[j]; val[at] = Math.log1p(X.val[j] * f); at++; }
    }
    return { n: cells.length, g: X.g, ptr: ptr, idx: idx, val: val, cells: cells };
  }

  // ---------- variable genes: mean and dispersion, standardised inside bins of similar mean
  function hvg(N, want, nBins) {
    const n = N.n, sum = new Float64Array(N.g), sq = new Float64Array(N.g);
    for (let k = 0; k < N.idx.length; k++) { const g = N.idx[k], v = N.val[k]; sum[g] += v; sq[g] += v * v; }
    const mean = new Float64Array(N.g), disp = new Float64Array(N.g);
    for (let g = 0; g < N.g; g++) {
      mean[g] = sum[g] / n;
      const varg = Math.max(0, sq[g] / n - mean[g] * mean[g]);
      disp[g] = mean[g] > 0 ? varg / mean[g] : 0;
    }
    const ok = []; for (let g = 0; g < N.g; g++) if (mean[g] > 0 && disp[g] > 0) ok.push(g);
    // equal-count bins by mean, so dispersion is judged against genes of similar abundance
    ok.sort((a, b) => mean[a] - mean[b]);
    const per = Math.max(1, Math.ceil(ok.length / nBins));
    const z = new Float64Array(N.g);
    for (let b = 0; b < ok.length; b += per) {
      const bin = ok.slice(b, b + per);
      let m = 0; for (const g of bin) m += Math.log(disp[g]); m /= bin.length;
      let s = 0; for (const g of bin) s += (Math.log(disp[g]) - m) ** 2;
      s = Math.sqrt(s / Math.max(1, bin.length - 1)) || 1;
      for (const g of bin) z[g] = (Math.log(disp[g]) - m) / s;
    }
    const pick = ok.slice().sort((a, b) => z[b] - z[a]).slice(0, want);
    pick.sort((a, b) => a - b);
    return { genes: Int32Array.from(pick), mean: mean, disp: disp, z: z };
  }

  // ---------- a dense cells x genes block, z-scored per gene and clipped
  function scale(N, genes, clip) {
    const n = N.n, m = genes.length, col = new Int32Array(N.g).fill(-1);
    for (let j = 0; j < m; j++) col[genes[j]] = j;
    const X = new Float32Array(n * m);
    for (let c = 0; c < n; c++)
      for (let k = N.ptr[c]; k < N.ptr[c + 1]; k++) { const j = col[N.idx[k]]; if (j >= 0) X[c * m + j] = N.val[k]; }
    for (let j = 0; j < m; j++) {
      let s = 0; for (let c = 0; c < n; c++) s += X[c * m + j];
      const mu = s / n;
      let q = 0; for (let c = 0; c < n; c++) q += (X[c * m + j] - mu) ** 2;
      const sd = Math.sqrt(q / n) || 1;
      for (let c = 0; c < n; c++) {
        let z = (X[c * m + j] - mu) / sd;
        X[c * m + j] = z > clip ? clip : z < -clip ? -clip : z;
      }
    }
    return { X: X, n: n, m: m };
  }

  // ---------- PCA by randomised SVD
  // The exact covariance of 2,000 genes is a 2,000x2,000 eigenproblem and the cells x cells
  // Gram matrix costs ~1.7 billion operations. Randomised SVD gets the same leading components
  // for a fraction of that, which is what makes this run in a browser at all.
  async function pca(S, k, onStep) {
    const n = S.n, m = S.m, L = Math.min(m, n, k + 10), X = S.X;
    const mul = (V, w) => {                       // X * V, V is m x w
      const Y = new Float32Array(n * w);
      for (let c = 0; c < n; c++) {
        const off = c * m;
        for (let j = 0; j < m; j++) {
          const x = X[off + j]; if (x === 0) continue;
          const vo = j * w, yo = c * w;
          for (let t = 0; t < w; t++) Y[yo + t] += x * V[vo + t];
        }
      }
      return Y;
    };
    const tmul = (Y, w) => {                      // X^T * Y, Y is n x w
      const V = new Float32Array(m * w);
      for (let c = 0; c < n; c++) {
        const off = c * m, yo = c * w;
        for (let j = 0; j < m; j++) {
          const x = X[off + j]; if (x === 0) continue;
          const vo = j * w;
          for (let t = 0; t < w; t++) V[vo + t] += x * Y[yo + t];
        }
      }
      return V;
    };
    let seed = 42, rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(6.283185307 * rnd());
    let O = new Float32Array(m * L); for (let i = 0; i < O.length; i++) O[i] = gauss();
    let Y = mul(O, L);
    for (let q = 0; q < 2; q++) {                 // power iterations sharpen the subspace
      if (onStep) onStep('Power iteration ' + (q + 1) + ' of 2');
      await yield_();
      Y = mul(tmul(Y, L), L);
      orth(Y, n, L);
    }
    orth(Y, n, L);
    if (onStep) onStep('Projecting');
    await yield_();
    const B = tmul(Y, L);                          // B is m x L, so X ~= Y * B^T
    const G = new Float64Array(L * L);             // small L x L Gram, eigen-decomposed exactly
    for (let a = 0; a < L; a++)
      for (let b = a; b < L; b++) {
        let s = 0; for (let j = 0; j < m; j++) s += B[j * L + a] * B[j * L + b];
        G[a * L + b] = G[b * L + a] = s;
      }
    const E = jacobi(G, L);
    const scores = new Float32Array(n * k), varExp = new Float64Array(k);
    let totVar = 0; for (let a = 0; a < L; a++) totVar += Math.max(0, E.val[a]);
    for (let t = 0; t < k; t++) {
      const a = t;
      for (let c = 0; c < n; c++) {
        let s = 0; for (let b = 0; b < L; b++) s += Y[c * L + b] * E.vec[b * L + a];
        scores[c * k + t] = s * Math.sqrt(Math.max(0, E.val[a]));
      }
      varExp[t] = totVar ? Math.max(0, E.val[a]) / totVar : 0;
    }
    // scale so the stored scores are the usual projections, not unit vectors
    for (let t = 0; t < k; t++) {
      let s = 0; for (let c = 0; c < n; c++) s += scores[c * k + t] * scores[c * k + t];
      if (!s) continue;
    }
    return { scores: scores, k: k, varExp: varExp };
  }

  function orth(Y, n, L) {                        // modified Gram-Schmidt, columns of Y
    for (let a = 0; a < L; a++) {
      for (let b = 0; b < a; b++) {
        let d = 0; for (let c = 0; c < n; c++) d += Y[c * L + a] * Y[c * L + b];
        for (let c = 0; c < n; c++) Y[c * L + a] -= d * Y[c * L + b];
      }
      let s = 0; for (let c = 0; c < n; c++) s += Y[c * L + a] * Y[c * L + a];
      s = Math.sqrt(s) || 1;
      for (let c = 0; c < n; c++) Y[c * L + a] /= s;
    }
  }

  function jacobi(A, n) {                          // symmetric eigenproblem, small n
    const a = Float64Array.from(A), v = new Float64Array(n * n);
    for (let i = 0; i < n; i++) v[i * n + i] = 1;
    for (let sweep = 0; sweep < 60; sweep++) {
      let off = 0;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += a[p * n + q] ** 2;
      if (off < 1e-14) break;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
        if (Math.abs(a[p * n + q]) < 1e-18) continue;
        const th = (a[q * n + q] - a[p * n + p]) / (2 * a[p * n + q]);
        const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
        const c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let i = 0; i < n; i++) {
          const aip = a[i * n + p], aiq = a[i * n + q];
          a[i * n + p] = c * aip - s * aiq; a[i * n + q] = s * aip + c * aiq;
        }
        for (let i = 0; i < n; i++) {
          const api = a[p * n + i], aqi = a[q * n + i];
          a[p * n + i] = c * api - s * aqi; a[q * n + i] = s * api + c * aqi;
        }
        for (let i = 0; i < n; i++) {
          const vip = v[i * n + p], viq = v[i * n + q];
          v[i * n + p] = c * vip - s * viq; v[i * n + q] = s * vip + c * viq;
        }
      }
    }
    const val = new Float64Array(n); for (let i = 0; i < n; i++) val[i] = a[i * n + i];
    const ord = Array.from({ length: n }, (_, i) => i).sort((x, y) => val[y] - val[x]);
    const sv = new Float64Array(n), vec = new Float64Array(n * n);
    for (let t = 0; t < n; t++) { sv[t] = val[ord[t]]; for (let i = 0; i < n; i++) vec[i * n + t] = v[i * n + ord[t]]; }
    return { val: sv, vec: vec };
  }

  // ---------- nearest neighbours in PC space
  function knn(P, k) {
    const n = P.scores.length / P.k, d = P.k, S = P.scores;
    const nbr = new Int32Array(n * k), dist = new Float32Array(n * k);
    const bd = new Float64Array(k), bi = new Int32Array(k);
    for (let i = 0; i < n; i++) {
      bd.fill(Infinity); bi.fill(-1);
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        let s = 0;
        for (let t = 0; t < d; t++) { const x = S[i * d + t] - S[j * d + t]; s += x * x; }
        if (s < bd[k - 1]) {
          let p = k - 1;
          while (p > 0 && bd[p - 1] > s) { bd[p] = bd[p - 1]; bi[p] = bi[p - 1]; p--; }
          bd[p] = s; bi[p] = j;
        }
      }
      for (let t = 0; t < k; t++) { nbr[i * k + t] = bi[t]; dist[i * k + t] = Math.sqrt(bd[t]); }
    }
    return { nbr: nbr, dist: dist, k: k, n: n };
  }

  // ---------- shared-nearest-neighbour graph, then Louvain communities
  function graph(K) {
    const n = K.n, k = K.k, set = [];
    for (let i = 0; i < n; i++) set.push(new Set(K.nbr.subarray(i * k, i * k + k)));
    const adj = [], w = [];
    for (let i = 0; i < n; i++) { adj.push([]); w.push([]); }
    const seen = new Set();
    for (let i = 0; i < n; i++)
      for (let t = 0; t < k; t++) {
        const j = K.nbr[i * k + t];
        const key = i < j ? i * n + j : j * n + i;
        if (seen.has(key)) continue;
        seen.add(key);
        let shared = 0;
        for (const x of set[i]) if (set[j].has(x)) shared++;
        const jac = shared / (2 * k - shared);        // Jaccard of the neighbourhoods
        if (jac <= 0) continue;
        adj[i].push(j); w[i].push(jac);
        adj[j].push(i); w[j].push(jac);
      }
    return { n: n, adj: adj, w: w };
  }

  function louvain(G, resolution, seedVal) {
    const n = G.n;
    let node = Array.from({ length: n }, (_, i) => i), comm = Array.from({ length: n }, (_, i) => i);
    let adj = G.adj, w = G.w, self = new Float64Array(n);
    let map = Array.from({ length: n }, (_, i) => i);      // original cell -> current node
    for (let level = 0; level < 12; level++) {
      const N = adj.length;
      const deg = new Float64Array(N);
      let m2 = 0;
      for (let i = 0; i < N; i++) { let s = 0; for (const x of w[i]) s += x; deg[i] = s + 2 * self[i]; m2 += s + 2 * self[i]; }
      if (m2 === 0) break;
      const c = Array.from({ length: N }, (_, i) => i), tot = Float64Array.from(deg);
      let seed = seedVal || 7, rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
      const order = Array.from({ length: N }, (_, i) => i);
      for (let i = N - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; const t = order[i]; order[i] = order[j]; order[j] = t; }
      let moved = true, rounds = 0;
      while (moved && rounds++ < 30) {
        moved = false;
        for (const i of order) {
          const old = c[i];
          tot[old] -= deg[i];
          const link = new Map();
          for (let t = 0; t < adj[i].length; t++) link.set(c[adj[i][t]], (link.get(c[adj[i][t]]) || 0) + w[i][t]);
          let best = old, gain = (link.get(old) || 0) - resolution * tot[old] * deg[i] / m2;
          for (const [cc, lw] of link) {
            const g = lw - resolution * tot[cc] * deg[i] / m2;
            if (g > gain + 1e-12) { gain = g; best = cc; }
          }
          c[i] = best; tot[best] += deg[i];
          if (best !== old) moved = true;
        }
      }
      // relabel and fold the graph
      const ids = new Map();
      for (let i = 0; i < N; i++) if (!ids.has(c[i])) ids.set(c[i], ids.size);
      for (let i = 0; i < N; i++) c[i] = ids.get(c[i]);
      const K = ids.size;
      map = map.map(x => c[x]);
      if (K === N) break;
      const nadj = [], nw = [], nself = new Float64Array(K), acc = [];
      for (let i = 0; i < K; i++) { nadj.push([]); nw.push([]); acc.push(new Map()); }
      for (let i = 0; i < N; i++) {
        nself[c[i]] += self[i];
        for (let t = 0; t < adj[i].length; t++) {
          const a = c[i], b = c[adj[i][t]];
          if (a === b) { if (i <= adj[i][t]) nself[a] += w[i][t]; }
          else acc[a].set(b, (acc[a].get(b) || 0) + w[i][t]);
        }
      }
      for (let i = 0; i < K; i++) for (const [j, ww] of acc[i]) { nadj[i].push(j); nw[i].push(ww); }
      adj = nadj; w = nw; self = nself;
    }
    const ids = new Map(); const lab = new Int32Array(n);
    // number clusters by size, biggest first, so labels are stable and readable
    const count = new Map();
    for (let i = 0; i < n; i++) count.set(map[i], (count.get(map[i]) || 0) + 1);
    const bySize = [...count.entries()].sort((a, b) => b[1] - a[1]);
    bySize.forEach(([c], i) => ids.set(c, i));
    for (let i = 0; i < n; i++) lab[i] = ids.get(map[i]);
    return { labels: lab, k: ids.size, modularity: modularity(G, lab) };
  }

  function modularity(G, lab) {
    let m2 = 0; const n = G.n, deg = new Float64Array(n);
    for (let i = 0; i < n; i++) { let s = 0; for (const x of G.w[i]) s += x; deg[i] = s; m2 += s; }
    if (!m2) return 0;
    let inW = 0; const tot = new Float64Array(lab.length ? Math.max(...lab) + 1 : 1);
    for (let i = 0; i < n; i++) {
      tot[lab[i]] += deg[i];
      for (let t = 0; t < G.adj[i].length; t++) if (lab[G.adj[i][t]] === lab[i]) inW += G.w[i][t];
    }
    let q = inW / m2;
    for (let c = 0; c < tot.length; c++) q -= (tot[c] / m2) ** 2;
    return q;
  }

  // ---------- t-SNE, exact. 1,300 cells is small enough not to need Barnes-Hut.
  function tsneInit(P, perplexity, seedVal) {
    const n = P.scores.length / P.k, d = P.k, S = P.scores;
    const D = new Float32Array(n * n);
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        let s = 0; for (let t = 0; t < d; t++) { const x = S[i * d + t] - S[j * d + t]; s += x * x; }
        D[i * n + j] = D[j * n + i] = s;
      }
    const Pm = new Float64Array(n * n), logU = Math.log(perplexity);
    for (let i = 0; i < n; i++) {                       // binary search the bandwidth per cell
      let lo = -Infinity, hi = Infinity, beta = 1;
      for (let it = 0; it < 50; it++) {
        let sum = 0, H = 0;
        for (let j = 0; j < n; j++) { if (j === i) continue; const p = Math.exp(-D[i * n + j] * beta); Pm[i * n + j] = p; sum += p; }
        if (sum === 0) sum = 1e-12;
        for (let j = 0; j < n; j++) { if (j === i) continue; const p = Pm[i * n + j] / sum; H += p > 1e-12 ? -p * Math.log(p) : 0; }
        if (Math.abs(H - logU) < 1e-5) break;
        if (H > logU) { lo = beta; beta = hi === Infinity ? beta * 2 : (beta + hi) / 2; }
        else { hi = beta; beta = lo === -Infinity ? beta / 2 : (beta + lo) / 2; }
      }
      let sum = 0; for (let j = 0; j < n; j++) if (j !== i) sum += Pm[i * n + j];
      for (let j = 0; j < n; j++) if (j !== i) Pm[i * n + j] /= (sum || 1);
    }
    for (let i = 0; i < n; i++)                          // symmetrise
      for (let j = i + 1; j < n; j++) {
        const v = (Pm[i * n + j] + Pm[j * n + i]) / (2 * n);
        Pm[i * n + j] = Pm[j * n + i] = v;
      }
    let seed = seedVal || 11, rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    const Y = new Float64Array(n * 2);
    for (let i = 0; i < Y.length; i++) Y[i] = (rnd() - .5) * 1e-2;
    return { n: n, P: Pm, Y: Y, dY: new Float64Array(n * 2), gain: new Float64Array(n * 2).fill(1), iter: 0 };
  }

  function tsneStep(st, iters, exaggerate) {
    const n = st.n, P = st.P, Y = st.Y;
    for (let it = 0; it < iters; it++) {
      const Q = new Float64Array(n * n); let sum = 0;
      for (let i = 0; i < n; i++)
        for (let j = i + 1; j < n; j++) {
          const dx = Y[i * 2] - Y[j * 2], dy = Y[i * 2 + 1] - Y[j * 2 + 1];
          const q = 1 / (1 + dx * dx + dy * dy);
          Q[i * n + j] = Q[j * n + i] = q; sum += 2 * q;
        }
      if (!sum) sum = 1e-12;
      const ex = st.iter < exaggerate ? 12 : 1, grad = new Float64Array(n * 2);
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          if (i === j) continue;
          const q = Q[i * n + j];
          const f = (ex * P[i * n + j] - q / sum) * q;
          grad[i * 2] += 4 * f * (Y[i * 2] - Y[j * 2]);
          grad[i * 2 + 1] += 4 * f * (Y[i * 2 + 1] - Y[j * 2 + 1]);
        }
      const mom = st.iter < 250 ? .5 : .8, eta = 200;
      for (let i = 0; i < n * 2; i++) {
        st.gain[i] = Math.sign(grad[i]) === Math.sign(st.dY[i]) ? st.gain[i] * .8 : st.gain[i] + .2;
        if (st.gain[i] < .01) st.gain[i] = .01;
        st.dY[i] = mom * st.dY[i] - eta * st.gain[i] * grad[i];
        Y[i] += st.dY[i];
      }
      let mx = 0, my = 0;
      for (let i = 0; i < n; i++) { mx += Y[i * 2]; my += Y[i * 2 + 1]; }
      mx /= n; my /= n;
      for (let i = 0; i < n; i++) { Y[i * 2] -= mx; Y[i * 2 + 1] -= my; }
      st.iter++;
    }
    return st.Y;
  }

  // ---------- marker genes: Wilcoxon rank-sum, one cluster against all other cells
  // Ranks are computed once per gene and reused for every cluster.
  function markers(N, labels, nClust, topN) {
    const n = N.n, g = N.g;
    const dense = new Float32Array(n);
    const out = []; for (let c = 0; c < nClust; c++) out.push([]);
    const size = new Int32Array(nClust); for (let i = 0; i < n; i++) size[labels[i]]++;
    const order = new Int32Array(n), rank = new Float64Array(n);
    const sumRank = new Float64Array(nClust), nz = new Int32Array(nClust), expr = new Float64Array(nClust);

    for (let gene = 0; gene < g; gene++) dense[0] = 0;        // placeholder, filled per gene below
    // build a gene-major view once: for each gene, the cells that express it
    const cnt = new Int32Array(g + 1);
    for (let k = 0; k < N.idx.length; k++) cnt[N.idx[k] + 1]++;
    for (let i = 0; i < g; i++) cnt[i + 1] += cnt[i];
    const gCell = new Int32Array(N.idx.length), gVal = new Float32Array(N.idx.length);
    const at = Int32Array.from(cnt.subarray(0, g));
    for (let c = 0; c < n; c++)
      for (let k = N.ptr[c]; k < N.ptr[c + 1]; k++) { const p = at[N.idx[k]]++; gCell[p] = c; gVal[p] = N.val[k]; }

    for (let gene = 0; gene < g; gene++) {
      const s = cnt[gene], e = cnt[gene + 1], nExpr = e - s;
      if (nExpr < 3) continue;
      dense.fill(0);
      for (let k = s; k < e; k++) dense[gCell[k]] = gVal[k];
      for (let i = 0; i < n; i++) order[i] = i;
      // sort cells by expression; zeros dominate, so they all share one average rank
      const sub = Array.prototype.slice.call(order, 0);
      sub.sort((a, b) => dense[a] - dense[b]);
      let i = 0;
      while (i < n) {
        let j = i; while (j + 1 < n && dense[sub[j + 1]] === dense[sub[i]]) j++;
        const r = (i + j) / 2 + 1;
        for (let t = i; t <= j; t++) rank[sub[t]] = r;
        i = j + 1;
      }
      sumRank.fill(0); nz.fill(0); expr.fill(0);
      for (let c = 0; c < n; c++) { const L = labels[c]; sumRank[L] += rank[c]; if (dense[c] > 0) { nz[L]++; expr[L] += dense[c]; } }
      for (let c = 0; c < nClust; c++) {
        const n1 = size[c], n2 = n - n1;
        if (n1 < 3 || n2 < 3) continue;
        const U = sumRank[c] - n1 * (n1 + 1) / 2;
        const mu = n1 * n2 / 2, sd = Math.sqrt(n1 * n2 * (n + 1) / 12) || 1;
        const z = (U - mu) / sd;
        if (z <= 0) continue;
        let rest = 0; for (let k = 0; k < nClust; k++) if (k !== c) rest += expr[k];
        const inMean = expr[c] / n1, outMean = rest / n2;
        out[c].push({ gene: gene, z: z, p: pFromZ(z), pct: nz[c] / n1, pctOut: (nExpr - nz[c]) / n2, lfc: Math.log2((inMean + 1e-9) / (outMean + 1e-9)) });
      }
    }
    // Benjamini-Hochberg across every gene tested for that cluster, then keep the top few
    for (let c = 0; c < nClust; c++) {
      const a = out[c]; a.sort((x, y) => x.p - y.p);
      const m = a.length;
      let prev = 1;
      for (let i = m - 1; i >= 0; i--) { prev = Math.min(prev, a[i].p * m / (i + 1)); a[i].q = prev; }
      a.sort((x, y) => y.z - x.z);
      out[c] = a.slice(0, topN);
    }
    return out;
  }

  function pFromZ(z) {                              // two-sided normal tail
    const t = 1 / (1 + .2316419 * Math.abs(z));
    const d = .3989423 * Math.exp(-z * z / 2);
    let p = d * t * (.3193815 + t * (-.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return Math.max(Math.min(2 * p, 1), Number.MIN_VALUE);
  }

  return { load, qc, filterCells, normalise, hvg, scale, pca, knn, graph, louvain, tsneInit, tsneStep, markers };
})();
