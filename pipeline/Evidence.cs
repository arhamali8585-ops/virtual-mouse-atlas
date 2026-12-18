// Reads the open disease and mouse datasets, maps every record to organs through
// the HPO and MP ontologies, clusters diseases and genes, and writes the data
// files used by the web page. No third-party libraries.
using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

public class Onto
{
    public Dictionary<string, string> Name = new Dictionary<string, string>();
    public Dictionary<string, List<string>> Par = new Dictionary<string, List<string>>();
    public Dictionary<string, string> Alt = new Dictionary<string, string>();
    Dictionary<string, string[]> memo = new Dictionary<string, string[]>();

    public Onto(string path)
    {
        string id = null; bool term = false, dead = false; string name = ""; var par = new List<string>(); var alt = new List<string>();
        Action flush = () =>
        {
            if (id != null && !dead) { Name[id] = name; Par[id] = par; foreach (var a in alt) Alt[a] = id; }
            id = null; dead = false; par = new List<string>(); alt = new List<string>();
        };
        foreach (string l in File.ReadLines(path))
        {
            if (l.StartsWith("[")) { flush(); term = l == "[Term]"; continue; }
            if (!term) continue;
            if (l.StartsWith("id: ")) id = l.Substring(4).Trim();
            else if (l.StartsWith("name: ")) name = l.Substring(6).Trim();
            else if (l.StartsWith("is_a: ")) par.Add(l.Substring(6).Split(' ')[0]);
            else if (l.StartsWith("alt_id: ")) alt.Add(l.Substring(8).Trim());
            else if (l.StartsWith("is_obsolete: true")) dead = true;
        }
        flush();
    }
    public string Fix(string id) { string a; if (Name.ContainsKey(id)) return id; return Alt.TryGetValue(id, out a) ? a : null; }
    // the term itself plus every ancestor
    public string[] Up(string id)
    {
        string[] r;
        if (memo.TryGetValue(id, out r)) return r;
        var s = new HashSet<string>(); s.Add(id);
        List<string> p;
        if (Par.TryGetValue(id, out p)) foreach (string q in p) s.UnionWith(Up(q));
        return memo[id] = s.ToArray();
    }
}

public class Space
{
    public int N; public int[][] Ix; public float[][] W; public int[][] Nn; public float[][] Sim;
    public int[] Cl; public double[] X, Y; public double Q; public int K;
}

public static class Evidence
{
    static readonly CultureInfo CI = CultureInfo.InvariantCulture;
    static StringBuilder log = new StringBuilder();
    static void Log(string s) { log.AppendLine(s); Console.WriteLine(DateTime.Now.ToString("HH:mm:ss ") + s); }

    class Gene { public string Mgi, Sym, Human; public Dictionary<string, int> Mp = new Dictionary<string, int>(); public int[] Mgi_, Test, Sig; public int Tests, Sigs; }
    class Dis { public string Id, Name, Alias = ""; public Dictionary<string, double> T = new Dictionary<string, double>(); public HashSet<string> G = new HashSet<string>(); }

    public static string Run(string raw, string organsTsv, string outDir)
    {
        var hp = new Onto(Path.Combine(raw, "hp.obo")); var mp = new Onto(Path.Combine(raw, "mp.obo"));
        // ---- organs
        var okey = new List<string>(); var olab = new List<string>(); var omesh = new List<bool>();
        var hpRoot = new Dictionary<string, int>(); var mpRoot = new Dictionary<string, int>();
        foreach (string l in File.ReadAllLines(organsTsv).Skip(1))
        {
            string[] f = l.Split('\t'); if (f.Length < 7) continue;
            int b = 1 << okey.Count; okey.Add(f[0]); olab.Add(f[1]); omesh.Add(f[2] != "");
            foreach (string t in f[5].Split(',')) { if (!hp.Name.ContainsKey(t)) throw new Exception("No such term " + t); int m; hpRoot.TryGetValue(t, out m); hpRoot[t] = m | b; }
            foreach (string t in f[6].Split(',')) { if (!mp.Name.ContainsKey(t)) throw new Exception("No such term " + t); int m; mpRoot.TryGetValue(t, out m); mpRoot[t] = m | b; }
        }
        int NO = okey.Count;
        Func<Onto, Dictionary<string, int>, Dictionary<string, int>> masks = (o, roots) =>
        {
            var r = new Dictionary<string, int>();
            foreach (string t in o.Name.Keys) { int m = 0, q; foreach (string a in o.Up(t)) if (roots.TryGetValue(a, out q)) m |= q; r[t] = m; }
            return r;
        };
        var hpMask = masks(hp, hpRoot); var mpMask = masks(mp, mpRoot);
        long nHpoa = 0, nG2p = 0, nMgi = 0, nDo = 0, nStat = 0, nSigStat = 0, nAss = 0;

        // ---- mouse / human gene pairs
        var genes = new Dictionary<string, Gene>(); var h2m = new Dictionary<string, List<string>>();
        Func<string, Gene> gene = id => { Gene g; if (!genes.TryGetValue(id, out g)) genes[id] = g = new Gene { Mgi = id, Mgi_ = new int[NO], Test = new int[NO], Sig = new int[NO] }; return g; };
        var cls = new Dictionary<string, List<string>[]>();
        foreach (string l in File.ReadLines(Path.Combine(raw, "HOM_MouseHumanSequence.rpt")).Skip(1))
        {
            string[] f = l.Split('\t'); List<string>[] c;
            if (!cls.TryGetValue(f[0], out c)) cls[f[0]] = c = new[] { new List<string>(), new List<string>() };
            if (f[2] == "10090" && f[5] != "") { gene(f[5]).Sym = f[3]; c[0].Add(f[5]); } else if (f[2] == "9606") c[1].Add(f[3]);
        }
        foreach (var c in cls.Values) foreach (string h in c[1]) foreach (string m in c[0])
        { List<string> x; if (!h2m.TryGetValue(h, out x)) h2m[h] = x = new List<string>(); x.Add(m); if (genes[m].Human == null) genes[m].Human = h; }

        // ---- MGI curated mouse phenotypes
        foreach (string l in File.ReadLines(Path.Combine(raw, "MGI_GenePheno.rpt")))
        {
            string[] f = l.Split('\t'); if (f.Length < 7) continue; nMgi++;
            string t = mp.Fix(f[4]); if (t == null) continue;
            foreach (string id in f[6].Split('|', ','))
            {
                if (!id.StartsWith("MGI:")) continue;
                Gene g = gene(id); int n; g.Mp.TryGetValue(t, out n); g.Mp[t] = n + 1;
                if (g.Sym == null && f[1].IndexOf('<') > 0) g.Sym = f[1].Substring(0, f[1].IndexOf('<'));
            }
        }
        foreach (Gene g in genes.Values) foreach (string t in g.Mp.Keys) { int m = mpMask[t]; for (int o = 0; o < NO; o++) if ((m >> o & 1) == 1) g.Mgi_[o]++; }
        Log("MGI mouse phenotype rows: " + nMgi);

        // ---- IMPC: significant assertions feed the clustering
        foreach (string[] f in Csv(Path.Combine(raw, "impc_assertions.csv.gz"), new[] { "marker_accession_id", "marker_symbol", "mp_term_id" }))
        {
            nAss++; string t = mp.Fix(f[2]); if (t == null || !f[0].StartsWith("MGI:")) continue;
            Gene g = gene(f[0]); if (g.Sym == null) g.Sym = f[1]; int n; g.Mp.TryGetValue(t, out n); g.Mp[t] = n + 1;
        }
        Log("IMPC assertions: " + nAss);

        // ---- IMPC: every statistical test, significant or not
        var centre = new Dictionary<string, long>(); long noOrgan = 0; var maskMemo = new Dictionary<string, int>();
        foreach (string[] f in Csv(Path.Combine(raw, "impc_stats.csv.gz"), new[] { "marker_accession_id", "marker_symbol", "mp_term_id", "intermediate_mp_term_id", "top_level_mp_term_id", "significant", "phenotyping_center" }))
        {
            nStat++; if (nStat % 500000 == 0) Console.WriteLine(nStat);
            bool sig = f[5] == "true"; if (sig) nSigStat++;
            long c; centre.TryGetValue(f[6], out c); centre[f[6]] = c + 1;
            if (!f[0].StartsWith("MGI:")) continue;
            string key = f[2] + "|" + (sig && f[2] != "" ? "" : f[3] + "|" + f[4]); int m;
            if (!maskMemo.TryGetValue(key, out m)) { m = 0; foreach (string t in key.Split('|', ',')) { int q; string u = t == "" ? null : mp.Fix(t); if (u != null && mpMask.TryGetValue(u, out q)) m |= q; } maskMemo[key] = m; }
            if (m == 0) noOrgan++;
            Gene g = gene(f[0]); if (g.Sym == null) g.Sym = f[1]; g.Tests++; if (sig) g.Sigs++;
            for (int o = 0; o < NO; o++) if ((m >> o & 1) == 1) { g.Test[o]++; if (sig) g.Sig[o]++; }
        }
        Log("IMPC statistical tests: " + nStat + ", significant " + nSigStat + ", without an organ " + noOrgan);

        // ---- human diseases
        var dis = new Dictionary<string, Dis>();
        foreach (string l in File.ReadLines(Path.Combine(raw, "phenotype.hpoa")))
        {
            if (l.StartsWith("#") || l.StartsWith("database_id")) continue;
            string[] f = l.Split('\t'); nHpoa++; Dis d;
            if (!dis.TryGetValue(f[0], out d)) dis[f[0]] = d = new Dis { Id = f[0], Name = f[1] };
            if (f[2] == "NOT" || f[10] != "P") continue;
            string t = hp.Fix(f[3]); double w = Freq(f[7]); if (t == null || w <= 0) continue;
            double o; d.T[t] = !d.T.TryGetValue(t, out o) || o == 1 ? w : w == 1 ? o : Math.Max(o, w); // a stated frequency beats a missing one
        }
        foreach (string l in File.ReadLines(Path.Combine(raw, "genes_to_phenotype.txt")).Skip(1))
        {
            string[] f = l.Split('\t'); nG2p++; Dis d; List<string> ms;
            if (dis.TryGetValue(f[5], out d) && h2m.TryGetValue(f[1], out ms)) foreach (string m in ms) d.G.Add(m);
        }
        var doid = new Dictionary<string, Dis>(); var doOmim = new Dictionary<string, string>();
        foreach (string l in File.ReadLines(Path.Combine(raw, "MGI_DO.rpt")).Skip(1))
        {
            string[] f = l.Split('\t'); if (f.Length < 8) continue; nDo++; Dis d;
            if (!doid.TryGetValue(f[0], out d)) doid[f[0]] = d = new Dis { Id = f[0], Name = f[1] };
            doOmim[f[0]] = f[2]; List<string> ms;
            if (f[4] == "10090" && f[7] != "") d.G.Add(f[7]); else if (f[4] == "9606" && h2m.TryGetValue(f[5], out ms)) foreach (string m in ms) d.G.Add(m);
        }
        foreach (Dis d in doid.Values)
        {
            bool merged = false; string[] om = doOmim[d.Id].Split('|', ',').Select(s => s.Trim()).Where(s => dis.ContainsKey(s)).ToArray();
            if (om.Length == 1) { Dis e = dis[om[0]]; e.G.UnionWith(d.G); if (!e.Name.Equals(d.Name, StringComparison.OrdinalIgnoreCase)) e.Alias = d.Name; merged = true; }
            if (!merged && d.G.Count > 0) dis[d.Id] = d;
        }
        var D = dis.Values.Where(d => d.T.Count > 0 || d.G.Count > 0).OrderByDescending(d => d.T.Count >= 3).ThenBy(d => d.Name, StringComparer.OrdinalIgnoreCase).ToList();
        int nd = D.Count(d => d.T.Count >= 3);
        Log("Diseases: " + D.Count + ", with a symptom profile to cluster: " + nd);

        // ---- cluster diseases by symptoms
        Dictionary<string, double> hic; Dictionary<string, int> hfi;
        Space ds = Build(D.Take(nd).Select(d => d.T).ToList(), hp, "HP:0000118", out hic, out hfi);
        Names(ds, D.Take(nd).Select(d => d.T.Keys).ToList(), hp, "HP:0000118", hic, "disease");
        var dn = LastNames;
        double obs, exp; Pairs(D.Take(nd).Select((d, i) => new { d, i }).SelectMany(x => x.d.G.Select(g => new KeyValuePair<string, int>(g, x.i))), ds, out obs, out exp);
        double dObs = obs, dExp = exp; Log("Disease pairs sharing a gene, same cluster: " + obs.ToString("P1") + " vs chance " + exp.ToString("P1"));

        // ---- cluster genes by what goes wrong in the mouse
        var used = new HashSet<string>(D.SelectMany(d => d.G));
        string[] skip = { "MP:0002873", "MP:0002169" };
        var gm = new Dictionary<string, Dictionary<string, double>>();
        foreach (Gene g in genes.Values) gm[g.Mgi] = g.Mp.Keys.Where(t => !skip.Contains(t)).ToDictionary(t => t, t => 1.0);
        var G = genes.Values.Where(g => g.Sym != null && (g.Mp.Count > 0 || g.Tests > 0)).OrderByDescending(g => gm[g.Mgi].Count >= 3).ThenBy(g => g.Sym, StringComparer.OrdinalIgnoreCase).ToList();
        int ng = G.Count(g => gm[g.Mgi].Count >= 3);
        Log("Genes with mouse evidence: " + G.Count + ", clustered: " + ng);
        Dictionary<string, double> mic; Dictionary<string, int> mfi;
        Space gs = Build(G.Take(ng).Select(g => gm[g.Mgi]).ToList(), mp, "MP:0000001", out mic, out mfi);
        Names(gs, G.Take(ng).Select(g => gm[g.Mgi].Keys).ToList(), mp, "MP:0000001", mic, "gene");
        var gn = LastNames;
        var gi = G.Select((g, i) => new { g.Mgi, i }).ToDictionary(x => x.Mgi, x => x.i);
        Pairs(D.SelectMany((d, k) => d.G.Where(m => gi.ContainsKey(m) && gi[m] < ng).Select(m => new KeyValuePair<string, int>(d.Id, gi[m]))), gs, out obs, out exp);
        Log("Gene pairs sharing a disease, same cluster: " + obs.ToString("P1") + " vs chance " + exp.ToString("P1"));

        // ---- write
        var js = new StringBuilder(); long total = nStat + nMgi + nHpoa + nG2p + nAss + nDo;
        js.Append("window.MV_META={organs:[").Append(string.Join(",", okey.Select((k, i) => "{k:" + S(k) + ",n:" + S(olab[i]) + ",m:" + (omesh[i] ? 1 : 0) + "}"))).Append("],\n");
        js.Append("records:{total:" + total + ",tests:" + nStat + ",sig:" + nSigStat + ",assertions:" + nAss + ",mgi:" + nMgi + ",hpoa:" + nHpoa + ",g2p:" + nG2p + ",mgido:" + nDo + "},\n");
        js.Append("check:{dObs:" + R(dObs) + ",dExp:" + R(dExp) + ",gObs:" + R(obs) + ",gExp:" + R(exp) + ",dQ:" + R(ds.Q) + ",gQ:" + R(gs.Q) + "},\n");
        js.Append("centres:[").Append(string.Join(",", centre.OrderByDescending(c => c.Value).Select(c => "[" + S(c.Key) + "," + c.Value + "]"))).Append("],\n");
        js.Append("nd:" + nd + ",ng:" + ng + ",dc:[" + string.Join(",", dn) + "],\ngc:[" + string.Join(",", gn) + "]};\n");
        Log("Total records: " + total);

        // HPO terms: name, organ mask, parents
        var terms = new HashSet<string>(); foreach (string t in hp.Name.Keys) if (hp.Up(t).Contains("HP:0000118")) terms.Add(t);
        var tl = terms.OrderBy(t => t, StringComparer.Ordinal).ToList(); var ti = tl.Select((t, i) => new { t, i }).ToDictionary(x => x.t, x => x.i);
        js.Append("window.MV_TERMS=[\n").Append(string.Join(",\n", tl.Select(t => "[" + S(t.Substring(3)) + "," + S(hp.Name[t]) + "," + hpMask[t] + ",[" + string.Join(",", hp.Par[t].Where(ti.ContainsKey).Select(p => ti[p].ToString())) + "]]"))).Append("];\n");
        File.WriteAllText(Path.Combine(outDir, "meta.js"), js.ToString(), new UTF8Encoding(false));

        js = new StringBuilder("window.MV_DISEASES=[\n"); double sx = Scale(ds), sg = Scale(gs);
        for (int i = 0; i < D.Count; i++)
        {
            Dis d = D[i];
            js.Append("[" + S(d.Id) + "," + S(d.Name) + "," + S(d.Alias) + ",");
            if (i < nd) js.Append((int)(ds.X[i] * sx) + "," + (int)(ds.Y[i] * sx) + "," + ds.Cl[i]); else js.Append("0,0,-1");
            // each symptom is term index * 10 + frequency in tenths (1..9, 9 meaning 90% or more, 0 meaning not stated)
            js.Append(",[" + string.Join(",", d.T.Where(t => ti.ContainsKey(t.Key)).OrderByDescending(t => t.Value).Select(t => (ti[t.Key] * 10 + (t.Value == 1 ? 0 : Math.Max(1, Math.Min(9, (int)Math.Round(t.Value * 10))))).ToString())) + "],[");
            js.Append(string.Join(",", d.G.Where(gi.ContainsKey).Select(m => gi[m]).OrderBy(x => x)) + "]],\n");
        }
        js.Append("];\n"); File.WriteAllText(Path.Combine(outDir, "diseases.js"), js.ToString(), new UTF8Encoding(false));

        js = new StringBuilder("window.MV_GENES=[\n");
        for (int i = 0; i < G.Count; i++)
        {
            Gene g = G[i];
            js.Append("[" + S(g.Sym) + "," + S(g.Human ?? "") + "," + g.Mgi.Substring(4) + ",");
            if (i < ng) js.Append((int)(gs.X[i] * sg) + "," + (int)(gs.Y[i] * sg) + "," + gs.Cl[i]); else js.Append("0,0,-1");
            js.Append("," + g.Tests + "," + g.Sigs + ",[");
            // organ, MGI findings, IMPC tests, IMPC significant tests
            js.Append(string.Join(",", Enumerable.Range(0, NO).Where(o => g.Mgi_[o] > 0 || g.Test[o] > 0).Select(o => o + "," + g.Mgi_[o] + "," + g.Test[o] + "," + g.Sig[o])) + "]],\n");
        }
        js.Append("];\n"); File.WriteAllText(Path.Combine(outDir, "genes.js"), js.ToString(), new UTF8Encoding(false));
        return log.ToString();
    }

    static double Scale(Space s) { double m = 0; for (int i = 0; i < s.N; i++) m = Math.Max(m, Math.Max(Math.Abs(s.X[i]), Math.Abs(s.Y[i]))); return 9999 / m; }
    static string R(double d) { return d.ToString("0.####", CI); }
    static string S(string s)
    {
        var b = new StringBuilder("\"");
        foreach (char c in s) { if (c == '"' || c == '\\') b.Append('\\').Append(c); else if (c == '<') b.Append("\\u003c"); else if (c < 32) b.Append(' '); else b.Append(c); }
        return b.Append('"').ToString();
    }
    // 1 means no frequency was stated; stated ones stay below 1
    static double Freq(string f)
    {
        switch (f)
        {
            case "": return 1; case "HP:0040280": return .999; case "HP:0040281": return .9; case "HP:0040282": return .55;
            case "HP:0040283": return .17; case "HP:0040284": return .05; case "HP:0040285": return 0;
        }
        double a, b; string[] p = f.Split('/');
        if (p.Length == 2 && double.TryParse(p[0], NumberStyles.Float, CI, out a) && double.TryParse(p[1], NumberStyles.Float, CI, out b) && b > 0) return Math.Min(.999, a / b);
        if (f.EndsWith("%") && double.TryParse(f.TrimEnd('%'), NumberStyles.Float, CI, out a)) return Math.Min(.999, a / 100);
        return 1;
    }

    // Streaming CSV reader: quoted fields may hold commas and line breaks.
    static IEnumerable<string[]> Csv(string path, string[] want)
    {
        using (var fs = File.OpenRead(path)) using (var gz = new GZipStream(fs, CompressionMode.Decompress)) using (var r = new StreamReader(gz, Encoding.UTF8, false, 1 << 20))
        {
            int[] slot = null; var head = new List<string>(); string[] row = null; var sb = new StringBuilder();
            var buf = new char[1 << 20]; int n, col = 0; bool q = false, any = false;
            while ((n = r.Read(buf, 0, buf.Length)) > 0) for (int i = 0; i < n; i++)
            {
                char c = buf[i];
                if (c == '"') { q = !q; any = true; continue; }
                if (!q && (c == ',' || c == '\n'))
                {
                    if (slot == null) head.Add(sb.ToString().Trim('\r', '\uFEFF')); else if (col < slot.Length && slot[col] >= 0) row[slot[col]] = sb.ToString().Trim('\r');
                    sb.Length = 0; col++;
                    if (c == '\n')
                    {
                        if (slot == null)
                        {
                            slot = head.Select(h => Array.IndexOf(want, h)).ToArray();
                            foreach (string w in want) if (!head.Contains(w)) throw new Exception("Missing column " + w);
                        }
                        else if (any || col > 1) yield return row;
                        row = Enumerable.Repeat("", want.Length).ToArray(); col = 0; any = false;
                    }
                    continue;
                }
                any = true;
                if (slot == null || (col < slot.Length && slot[col] >= 0)) sb.Append(c);
            }
            if (slot != null && col == slot.Length - 1) { if (slot[col] >= 0) row[slot[col]] = sb.ToString().Trim('\r'); yield return row; }
        }
    }

    // Information-weighted profiles -> cosine neighbours -> Louvain clusters -> t-SNE layout
    static Space Build(List<Dictionary<string, double>> items, Onto o, string root, out Dictionary<string, double> ic, out Dictionary<string, int> fi)
    {
        int n = items.Count; var df = new Dictionary<string, int>(); var prof = new Dictionary<string, double>[n];
        for (int i = 0; i < n; i++)
        {
            var p = prof[i] = new Dictionary<string, double>();
            foreach (var t in items[i]) foreach (string a in o.Up(t.Key)) { if (a == root) continue; double v; p.TryGetValue(a, out v); p[a] = Math.Max(v, t.Value); }
            foreach (string a in p.Keys) { int c; df.TryGetValue(a, out c); df[a] = c + 1; }
        }
        ic = df.ToDictionary(x => x.Key, x => Math.Log((double)n / x.Value)); var ic2 = ic;
        var f = fi = df.Where(x => x.Value >= 2).Select((x, i) => new { x.Key, i }).ToDictionary(x => x.Key, x => x.i);
        var s = new Space { N = n, Ix = new int[n][], W = new float[n][], Nn = new int[n][], Sim = new float[n][] };
        var inv = new List<KeyValuePair<int, float>>[f.Count]; for (int i = 0; i < inv.Length; i++) inv[i] = new List<KeyValuePair<int, float>>();
        for (int i = 0; i < n; i++)
        {
            var e = prof[i].Where(x => f.ContainsKey(x.Key)).ToList(); double q = Math.Sqrt(e.Sum(x => Math.Pow(x.Value * ic2[x.Key], 2))); if (q == 0) q = 1;
            s.Ix[i] = e.Select(x => f[x.Key]).ToArray(); s.W[i] = e.Select(x => (float)(x.Value * ic2[x.Key] / q)).ToArray();
            for (int k = 0; k < s.Ix[i].Length; k++) inv[s.Ix[i][k]].Add(new KeyValuePair<int, float>(i, s.W[i][k]));
        }
        const int KN = 60;
        Parallel.For(0, n, () => new float[n], (i, st, acc) =>
        {
            Array.Clear(acc, 0, n);
            for (int k = 0; k < s.Ix[i].Length; k++) { float w = s.W[i][k]; foreach (var e in inv[s.Ix[i][k]]) acc[e.Key] += w * e.Value; }
            acc[i] = -1; var id = Enumerable.Range(0, n).ToArray(); var key = new float[n]; for (int j = 0; j < n; j++) key[j] = -acc[j];
            Array.Sort(key, id); s.Nn[i] = id.Take(KN).ToArray(); s.Sim[i] = key.Take(KN).Select(x => -x).ToArray(); return acc;
        }, a => { });
        Log("Neighbours done for " + n);
        Louvain(s, 15); Log("Clusters: " + s.K + ", modularity " + s.Q.ToString("0.000"));
        Tsne(s, 20); Log("Layout done");
        return s;
    }

    static void Louvain(Space s, int k)
    {
        int n = s.N; var adj = new Dictionary<int, double>[n]; for (int i = 0; i < n; i++) adj[i] = new Dictionary<int, double>();
        for (int i = 0; i < n; i++) for (int a = 0; a < k; a++) { int j = s.Nn[i][a]; double w = Math.Max(1e-4, s.Sim[i][a]); w *= w; double v; adj[i].TryGetValue(j, out v); adj[i][j] = v + w; adj[j].TryGetValue(i, out v); adj[j][i] = v + w; }
        int[] final = Enumerable.Range(0, n).ToArray(); var self = new double[n]; double m2 = adj.Sum(a => a.Values.Sum());
        var rnd = new Random(7);
        while (true)
        {
            int c = adj.Length; var com = Enumerable.Range(0, c).ToArray(); var deg = new double[c]; for (int i = 0; i < c; i++) deg[i] = adj[i].Values.Sum() + self[i];
            var tot = (double[])deg.Clone(); bool moved = true, ever = false; var ord = Enumerable.Range(0, c).OrderBy(x => rnd.Next()).ToArray();
            for (int pass = 0; moved && pass < 50; pass++)
            {
                moved = false;
                foreach (int i in ord)
                {
                    var l = new Dictionary<int, double>(); foreach (var e in adj[i]) { double v; l.TryGetValue(com[e.Key], out v); l[com[e.Key]] = v + e.Value; }
                    int old = com[i]; tot[old] -= deg[i]; double best; l.TryGetValue(old, out best); best -= tot[old] * deg[i] / m2; int bc = old;
                    foreach (var e in l) { double g = e.Value - tot[e.Key] * deg[i] / m2; if (g > best + 1e-9) { best = g; bc = e.Key; } }
                    tot[bc] += deg[i]; if (bc != old) { com[i] = bc; moved = ever = true; }
                }
            }
            if (!ever) break;
            var re = com.Distinct().Select((x, i) => new { x, i }).ToDictionary(x => x.x, x => x.i);
            for (int i = 0; i < n; i++) final[i] = re[com[final[i]]];
            var na = new Dictionary<int, double>[re.Count]; var ns = new double[re.Count]; for (int i = 0; i < na.Length; i++) na[i] = new Dictionary<int, double>();
            for (int i = 0; i < c; i++) { int a = re[com[i]]; ns[a] += self[i]; foreach (var e in adj[i]) { int b = re[com[e.Key]]; if (a == b) ns[a] += e.Value; else { double v; na[a].TryGetValue(b, out v); na[a][b] = v + e.Value; } } }
            adj = na; self = ns;
        }
        double Q = 0; for (int i = 0; i < adj.Length; i++) { double d = adj[i].Values.Sum() + self[i]; Q += self[i] / m2 - d * d / m2 / m2; } s.Q = Q;
        var size = final.GroupBy(x => x).OrderByDescending(g => g.Count()).Select((g, i) => new { g.Key, i }).ToDictionary(x => x.Key, x => x.i);
        s.Cl = final.Select(x => size[x]).ToArray(); s.K = size.Count;
    }

    static void Tsne(Space s, double perp)
    {
        int n = s.N, k = s.Nn[0].Length; var P = new Dictionary<int, double>[n]; for (int i = 0; i < n; i++) P[i] = new Dictionary<int, double>();
        for (int i = 0; i < n; i++)
        {
            double lo = 0, hi = double.MaxValue, beta = 1; var p = new double[k]; double H = Math.Log(perp);
            for (int it = 0; it < 60; it++)
            {
                double z = 0, e = 0; for (int a = 0; a < k; a++) { double d = Math.Max(0, 2 - 2 * s.Sim[i][a]) - Math.Max(0, 2 - 2 * s.Sim[i][0]); p[a] = Math.Exp(-d * beta); z += p[a]; e += d * p[a]; }
                double h = Math.Log(z) + beta * e / z; for (int a = 0; a < k; a++) p[a] /= z;
                if (Math.Abs(h - H) < 1e-4) break;
                if (h > H) { lo = beta; beta = hi == double.MaxValue ? beta * 2 : (beta + hi) / 2; } else { hi = beta; beta = (beta + lo) / 2; }
            }
            for (int a = 0; a < k; a++) { int j = s.Nn[i][a]; double v; P[i].TryGetValue(j, out v); P[i][j] = v + p[a] / (2.0 * n); P[j].TryGetValue(i, out v); P[j][i] = v + p[a] / (2.0 * n); }
        }
        int[][] pj = P.Select(x => x.Keys.ToArray()).ToArray(); float[][] pv = P.Select(x => x.Values.Select(v => (float)v).ToArray()).ToArray();
        var r = new Random(3); var y = new float[2 * n]; var vel = new float[2 * n]; var gain = Enumerable.Repeat(1f, 2 * n).ToArray(); var g = new float[2 * n];
        // start each cluster in its own direction so the layout is stable
        for (int i = 0; i < n; i++) { double a = s.Cl[i] * 2.39996; y[2 * i] = (float)(1e-2 * Math.Cos(a) + 2e-3 * (r.NextDouble() - .5)); y[2 * i + 1] = (float)(1e-2 * Math.Sin(a) + 2e-3 * (r.NextDouble() - .5)); }
        float eta = Math.Max(200, n / 12f); const int IT = 600; var zs = new double[n];
        for (int it = 0; it < IT; it++)
        {
            float ex = it < 150 ? 12 : 1, mom = it < 150 ? .5f : .8f; var rep = new float[2 * n];
            Parallel.For(0, n, i =>
            {
                float xi = y[2 * i], yi = y[2 * i + 1], fx = 0, fy = 0, z = 0;
                for (int j = 0; j < n; j++) { float dx = xi - y[2 * j], dy = yi - y[2 * j + 1], q = 1 / (1 + dx * dx + dy * dy); z += q; q *= q; fx += dx * q; fy += dy * q; }
                rep[2 * i] = fx; rep[2 * i + 1] = fy; zs[i] = z - 1;
            });
            float Z = (float)zs.Sum();
            Parallel.For(0, n, i =>
            {
                float ax = 0, ay = 0; int[] J = pj[i]; float[] V = pv[i];
                for (int a = 0; a < J.Length; a++) { float dx = y[2 * i] - y[2 * J[a]], dy = y[2 * i + 1] - y[2 * J[a] + 1], q = V[a] * ex / (1 + dx * dx + dy * dy); ax += q * dx; ay += q * dy; }
                g[2 * i] = 4 * (ax - rep[2 * i] / Z); g[2 * i + 1] = 4 * (ay - rep[2 * i + 1] / Z);
            });
            for (int a = 0; a < 2 * n; a++) { gain[a] = Math.Max(.01f, (g[a] > 0) != (vel[a] > 0) ? gain[a] + .2f : gain[a] * .8f); vel[a] = mom * vel[a] - eta * gain[a] * g[a]; y[a] += vel[a]; }
            float mx = 0, my = 0; for (int i = 0; i < n; i++) { mx += y[2 * i]; my += y[2 * i + 1]; } for (int i = 0; i < n; i++) { y[2 * i] -= mx / n; y[2 * i + 1] -= my / n; }
            if (it % 100 == 0) Console.WriteLine("  layout step " + it);
        }
        s.X = new double[n]; s.Y = new double[n]; for (int i = 0; i < n; i++) { s.X[i] = y[2 * i]; s.Y[i] = y[2 * i + 1]; }
    }

    // A cluster is named after the findings that most set it apart from the rest.
    static List<string> LastNames;
    static void Names(Space s, IEnumerable<IEnumerable<string>> items, Onto o, string root, Dictionary<string, double> ic, string what)
    {
        var cnt = new Dictionary<string, int>[s.K]; var all = new Dictionary<string, int>(); var size = new int[s.K]; for (int i = 0; i < s.K; i++) cnt[i] = new Dictionary<string, int>(); int ix = 0;
        foreach (var it in items)
        {
            int c = s.Cl[ix++]; size[c]++;
            foreach (string t in new HashSet<string>(it.SelectMany(t => o.Up(t)))) { if (t == root) continue; int v; cnt[c].TryGetValue(t, out v); cnt[c][t] = v + 1; all.TryGetValue(t, out v); all[t] = v + 1; }
        }
        LastNames = new List<string>();
        for (int c = 0; c < s.K; c++)
        {
            int n = size[c]; var top = cnt[c].Where(x => ic[x.Key] > .7).Select(x => new { x.Key, inn = (double)x.Value / n, sc = ((double)x.Value / n - (double)(all[x.Key] - x.Value) / Math.Max(1, s.N - n)) * Math.Sqrt(ic[x.Key]) }).OrderByDescending(x => x.sc).ToList();
            var pick = new List<string>(); var share = new List<double>();
            foreach (var t in top) { if (pick.Count == 4) break; if (pick.Any(p => o.Up(p).Contains(t.Key) || o.Up(t.Key).Contains(p))) continue; pick.Add(t.Key); share.Add(t.inn); }
            LastNames.Add("{n:" + n + ",t:[" + string.Join(",", pick.Select((p, i) => "[" + S(o.Name[p]) + "," + R(share[i]) + "]")) + "]}");
            Log("  " + what + " cluster " + c + " (" + n + "): " + string.Join(" / ", pick.Select((p, i) => o.Name[p] + " " + share[i].ToString("P0"))));
        }
    }

    // Independent check: do items that share a key (a gene, a disease) land together more often than chance?
    static void Pairs(IEnumerable<KeyValuePair<string, int>> e, Space s, out double obs, out double exp)
    {
        double same = 0, tot = 0;
        foreach (var g in e.GroupBy(x => x.Key)) { int[] v = g.Select(x => x.Value).Distinct().ToArray(); if (v.Length < 2 || v.Length > 50) continue; for (int i = 0; i < v.Length; i++) for (int j = 0; j < i; j++) { tot++; if (s.Cl[v[i]] == s.Cl[v[j]]) same++; } }
        obs = same / Math.Max(1, tot); exp = s.Cl.GroupBy(c => c).Sum(g => Math.Pow((double)g.Count() / s.N, 2));
    }
}
