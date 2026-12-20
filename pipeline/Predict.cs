// Trains one logistic-regression classifier per organ: given a disease's symptoms,
// how likely is this organ to be involved?
//
// The point of the exercise is to predict involvement that the listed symptoms do NOT
// already name. So for organ o every feature whose HPO term maps to o is removed before
// training and before scoring. Without that the task is circular - the label is read
// straight off the input - and the scores mean nothing.
//
// Diseases are split 80/20 into training and test sets. The L2 strength is chosen on a
// validation slice cut out of the training set only, so the test set is touched once, to
// report. Everything reported in data/model.js is measured on that held-out test set.
using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;

public class Predict
{
    const int SEED = 20261220, EPOCHS = 40;
    const int MIN_DF = 20;              // a term must appear in this many diseases to be a feature
    const double TEST_FRAC = .2, VAL_FRAC = .2, PRUNE = .002;
    const int MAX_W = 4000;            // a harder cut cost real accuracy, so almost nothing is dropped
    static readonly double[] LAMBDAS = { 1e-4, 1e-3, 3e-3, 1e-2, 3e-2, .1, .3, 1 };
    static readonly CultureInfo CI = CultureInfo.InvariantCulture;
    static StringBuilder log = new StringBuilder();
    static void Log(string s) { log.AppendLine(s); Console.WriteLine(DateTime.Now.ToString("HH:mm:ss ") + s); }

    class Term { public string Id; public string Name; public int Mask; public int[] Par; }

    public static string Run(string dataDir)
    {
        // ---- read the terms (id, name, organ bitmask, parents) out of meta.js
        string meta = File.ReadAllText(Path.Combine(dataDir, "meta.js"));
        var organs = new List<string>(); var organName = new List<string>();
        foreach (var m in Rows(Section(meta, "window.MV_META={organs:[", "]")))
            { organs.Add(Str(m, "k:")); organName.Add(Str(m, "n:")); }
        int NO = organs.Count;
        var terms = new List<Term>();
        foreach (string row in Arrays(Section(meta, "window.MV_TERMS=[", "];")))
        {
            var f = Fields(row);
            terms.Add(new Term { Id = Unq(f[0]), Name = Unq(f[1]), Mask = int.Parse(f[2], CI),
                                 Par = Ints(f[3]) });
        }
        int NT = terms.Count;
        Log("Organs: " + NO + ", HPO terms: " + NT);

        // ---- read the diseases: symptom list is term index * 10 + frequency tenths
        var dis = new List<string>(); var sym = new List<int[]>();
        foreach (string row in Arrays(Section(File.ReadAllText(Path.Combine(dataDir, "diseases.js")),
                                              "window.MV_DISEASES=[", "];")))
        {
            var f = Fields(row);
            int[] raw = Ints(f[6]); if (raw.Length == 0) continue;
            dis.Add(Unq(f[0])); sym.Add(raw);
        }
        int N = dis.Count;
        Log("Diseases with at least one symptom: " + N);

        // ---- ancestors, so a specific term also fires its general parents
        var anc = new List<int>[NT];
        for (int i = 0; i < NT; i++) anc[i] = null;
        for (int i = 0; i < NT; i++) Anc(i, terms, anc);

        // ---- features (term present, including ancestors) and labels (organ involved)
        var feat = new List<int[]>(); var lab = new bool[N][];
        var df = new int[NT];
        var rowSet = new List<HashSet<int>>();
        for (int d = 0; d < N; d++)
        {
            var s = new HashSet<int>(); var y = new bool[NO];
            foreach (int code in sym[d])
            {
                int t = code / 10;
                if (t < 0 || t >= NT) continue;
                for (int o = 0; o < NO; o++) if ((terms[t].Mask & (1 << o)) != 0) y[o] = true;
                foreach (int a in anc[t]) s.Add(a);
            }
            rowSet.Add(s); lab[d] = y;
            foreach (int t in s) df[t]++;
        }
        // vocabulary: terms common enough to learn anything from
        var vocab = Enumerable.Range(0, NT).Where(t => df[t] >= MIN_DF).ToArray();
        var col = new int[NT]; for (int i = 0; i < NT; i++) col[i] = -1;
        for (int i = 0; i < vocab.Length; i++) col[vocab[i]] = i;
        int NF = vocab.Length;
        for (int d = 0; d < N; d++)
            feat.Add(rowSet[d].Where(t => col[t] >= 0).Select(t => col[t]).OrderBy(x => x).ToArray());
        Log("Features (terms in >= " + MIN_DF + " diseases): " + NF);

        // ---- split diseases: test set is held out from everything, including lambda choice
        var rnd = new Random(SEED);
        var order = Enumerable.Range(0, N).OrderBy(x => rnd.Next()).ToArray();
        int nTest = (int)(N * TEST_FRAC), nVal = (int)((N - nTest) * VAL_FRAC);
        var test = order.Take(nTest).ToArray();
        var val = order.Skip(nTest).Take(nVal).ToArray();
        var fit = order.Skip(nTest + nVal).ToArray();          // for choosing lambda
        var train = order.Skip(nTest).ToArray();               // fit + val, for the final model
        Log("Split: " + fit.Length + " fit / " + val.Length + " validation / " + test.Length + " test");

        // ---- per organ: drop leaking features, pick lambda on validation, refit, score on test
        var W = new double[NO][]; var B = new double[NO];
        var auc = new double[NO]; var baseRate = new double[NO]; var lamUsed = new double[NO];
        var ap = new double[NO]; var nPos = new int[NO]; var nTestPos = new int[NO]; var cnt = new double[NO];
        var keepCols = new int[NO][];
        for (int o = 0; o < NO; o++)
        {
            // Cut every symptom that maps to this organ, THEN take ancestors of what is left.
            // Taking ancestors first would leak: "abnormal nervous system" is present only
            // because a cerebellar symptom was, so it would quietly carry the answer.
            var keep = Enumerable.Range(0, NF).Where(c => (terms[vocab[c]].Mask & (1 << o)) == 0).ToArray();
            keepCols[o] = keep;
            var remap = new int[NF]; for (int i = 0; i < NF; i++) remap[i] = -1;
            for (int i = 0; i < keep.Length; i++) remap[keep[i]] = i;

            var cache = new int[N][];
            for (int d = 0; d < N; d++)
            {
                var s = new HashSet<int>();
                foreach (int code in sym[d])
                {
                    int t = code / 10;
                    if (t < 0 || t >= NT) continue;
                    if ((terms[t].Mask & (1 << o)) != 0) continue;      // this symptom names the organ
                    foreach (int a in anc[t]) s.Add(a);
                }
                cache[d] = s.Where(t => col[t] >= 0 && remap[col[t]] >= 0)
                            .Select(t => remap[col[t]]).OrderBy(x => x).ToArray();
            }

            double bestAuc = -1, bestLam = LAMBDAS[0];
            foreach (double lam in LAMBDAS)
            {
                double b0; var w0 = Train(cache, lab, o, fit, keep.Length, lam, out b0);
                double a = Auc(cache, lab, o, val, w0, b0);
                if (a > bestAuc) { bestAuc = a; bestLam = lam; }
            }
            double b1; var w1 = Train(cache, lab, o, train, keep.Length, bestLam, out b1);
            // Prune BEFORE scoring, so the numbers reported are the ones the shipped model gets.
            var small = Enumerable.Range(0, w1.Length).Where(i => Math.Abs(w1[i]) > PRUNE)
                                  .OrderByDescending(i => Math.Abs(w1[i])).Take(MAX_W).ToArray();
            var mask = new bool[w1.Length]; foreach (int i in small) mask[i] = true;
            // round to what gets written, so the file and the measurement agree exactly
            for (int i = 0; i < w1.Length; i++) w1[i] = mask[i] ? Math.Round(w1[i], 3) : 0;
            auc[o] = Auc(cache, lab, o, test, w1, b1);
            ap[o] = AvgPrec(cache, lab, o, test, w1, b1);
            baseRate[o] = (double)test.Count(d => lab[d][o]) / test.Length;
            nPos[o] = train.Count(d => lab[d][o]);
            lamUsed[o] = bestLam;
            W[o] = w1; B[o] = b1;
            nTestPos[o] = test.Count(d => lab[d][o]);
            // A disease with many symptoms is likelier to involve ANY organ. If counting
            // symptoms scores as well as the model, the model has learnt nothing specific.
            var local = cache;
            cnt[o] = AucBy(test, d => local[d].Length, lab, o);
            Log(string.Format(CI, "{0,-22} AUC {1:0.000}  avg-prec {2:0.000}  base {3:0.000}  lambda {4}  n+ {5} (test {6}){7}",
                              organName[o], auc[o], ap[o], baseRate[o], bestLam, nPos[o], nTestPos[o],
                              Ok(nPos[o], nTestPos[o]) ? "" : "   TOO FEW - not reported")
                + string.Format(CI, "   [count-only baseline {0:0.000}]", cnt[o]));
        }
        var good = Enumerable.Range(0, NO).Where(o => Ok(nPos[o], nTestPos[o])).ToArray();
        double macro = good.Select(o => auc[o]).Average();
        Log("Organs with enough cases to report: " + good.Length + " of " + NO);
        double macroCnt = good.Select(o => cnt[o]).Average();
        Log("Macro-average AUC on held-out diseases: " + macro.ToString("0.0000", CI));
        Log("Same, counting symptoms only (baseline):  " + macroCnt.ToString("0.0000", CI));

        // ---- write the model, pruned to the weights that carry it
        var js = new StringBuilder("// Logistic regression, one model per organ. Built by pipeline/Predict.cs.\n");
        js.Append("window.MV_MODEL={seed:" + SEED + ",nTrain:" + train.Length + ",nTest:" + test.Length
                  + ",minDf:" + MIN_DF + ",macroAuc:" + R(macro) + ",macroCount:" + R(macroCnt) + ",\n");
        js.Append("terms:[" + string.Join(",", vocab.Select(t => "\"" + terms[t].Id + "\"")) + "],\n");
        js.Append("organs:[\n");
        var parts = new List<string>();
        for (int o = 0; o < NO; o++)
        {
            // keep the weights that matter: biggest by absolute value, up to 400 per organ
            var idx = Enumerable.Range(0, W[o].Length).Where(i => W[o][i] != 0)
                                .OrderBy(i => keepCols[o][i]).ToArray();
            parts.Add("{k:\"" + organs[o] + "\",b:" + R(B[o]) + ",auc:" + R(auc[o]) + ",ap:" + R(ap[o])
                      + ",base:" + R(baseRate[o]) + ",np:" + nPos[o] + ",ntp:" + nTestPos[o]
                      + ",ok:" + (Ok(nPos[o], nTestPos[o]) ? 1 : 0) + ",cnt:" + R(cnt[o])
                      + ",w:[" + string.Join(",", idx.Select(i => keepCols[o][i] + "," + W[o][i].ToString("0.###", CI))) + "]}");
        }
        js.Append(string.Join(",\n", parts)).Append("]};\n");
        File.WriteAllText(Path.Combine(dataDir, "model.js"), js.ToString(), new UTF8Encoding(false));
        Log("Wrote model.js (" + new FileInfo(Path.Combine(dataDir, "model.js")).Length / 1024 + " KB)");
        return log.ToString();
    }

    // L2-regularised logistic regression by AdaGrad on sparse binary features.
    static double[] Train(int[][] X, bool[][] lab, int o, int[] rows, int nf, double lam, out double b)
    {
        var w = new double[nf]; var g2 = new double[nf]; double gb2 = 0; b = 0;
        double eta = .5, eps = 1e-8;
        // start the bias at the log-odds of the base rate so training begins calibrated
        double pos = rows.Count(d => lab[d][o]), rate = Math.Min(Math.Max(pos / rows.Length, 1e-4), 1 - 1e-4);
        b = Math.Log(rate / (1 - rate));
        var rnd = new Random(SEED + o);
        var idx = (int[])rows.Clone();
        for (int ep = 0; ep < EPOCHS; ep++)
        {
            for (int i = idx.Length - 1; i > 0; i--) { int j = rnd.Next(i + 1); int t = idx[i]; idx[i] = idx[j]; idx[j] = t; }
            foreach (int d in idx)
            {
                double z = b; var f = X[d];
                for (int k = 0; k < f.Length; k++) z += w[f[k]];
                double p = 1 / (1 + Math.Exp(-Math.Max(-30, Math.Min(30, z))));
                double err = p - (lab[d][o] ? 1 : 0);
                gb2 += err * err; b -= eta * err / Math.Sqrt(gb2 + eps);
                for (int k = 0; k < f.Length; k++)
                {
                    int c = f[k]; double g = err + lam * w[c];
                    g2[c] += g * g; w[c] -= eta * g / Math.Sqrt(g2[c] + eps);
                }
            }
        }
        return w;
    }

    // Too few cases and the test score is noise, so the organ is built but never shown.
    static bool Ok(int trainPos, int testPos) { return trainPos >= 100 && testPos >= 25; }

    static double Score(int[] f, double[] w, double b)
    { double z = b; for (int k = 0; k < f.Length; k++) z += w[f[k]]; return z; }

    static double Auc(int[][] X, bool[][] lab, int o, int[] rows, double[] w, double b)
    {
        var s = rows.Select(d => new { v = Score(X[d], w, b), y = lab[d][o] }).OrderBy(x => x.v).ToArray();
        double np = s.Count(x => x.y), nn = s.Length - np;
        if (np == 0 || nn == 0) return double.NaN;
        // rank-sum, with ties sharing the average rank
        double sum = 0; int i = 0;
        while (i < s.Length)
        {
            int j = i; while (j + 1 < s.Length && s[j + 1].v == s[i].v) j++;
            double rank = (i + j) / 2.0 + 1;
            for (int k = i; k <= j; k++) if (s[k].y) sum += rank;
            i = j + 1;
        }
        return (sum - np * (np + 1) / 2) / (np * nn);
    }

    static double AucBy(int[] rows, Func<int, double> score, bool[][] lab, int o)
    {
        var s = rows.Select(d => new { v = score(d), y = lab[d][o] }).OrderBy(x => x.v).ToArray();
        double np = s.Count(x => x.y), nn = s.Length - np;
        if (np == 0 || nn == 0) return double.NaN;
        double sum = 0; int i = 0;
        while (i < s.Length)
        {
            int j = i; while (j + 1 < s.Length && s[j + 1].v == s[i].v) j++;
            double rank = (i + j) / 2.0 + 1;
            for (int k = i; k <= j; k++) if (s[k].y) sum += rank;
            i = j + 1;
        }
        return (sum - np * (np + 1) / 2) / (np * nn);
    }

    static double AvgPrec(int[][] X, bool[][] lab, int o, int[] rows, double[] w, double b)
    {
        var s = rows.Select(d => new { v = Score(X[d], w, b), y = lab[d][o] })
                    .OrderByDescending(x => x.v).ToArray();
        double hit = 0, sum = 0; int np = s.Count(x => x.y);
        if (np == 0) return double.NaN;
        for (int i = 0; i < s.Length; i++) if (s[i].y) { hit++; sum += hit / (i + 1); }
        return sum / np;
    }

    static List<int> Anc(int t, List<Term> terms, List<int>[] memo)
    {
        if (memo[t] != null) return memo[t];
        memo[t] = new List<int>();                      // guards against a cycle
        var set = new HashSet<int> { t };
        foreach (int p in terms[t].Par) if (p != t) foreach (int a in Anc(p, terms, memo)) set.Add(a);
        memo[t] = set.ToList();
        return memo[t];
    }

    // ---- small readers for the generated JS files
    static string Section(string s, string start, string end)
    {
        int i = s.IndexOf(start, StringComparison.Ordinal);
        if (i < 0) throw new Exception("not found: " + start);
        i += start.Length;
        int j = s.IndexOf(end, i, StringComparison.Ordinal);
        return s.Substring(i, j - i);
    }
    // splits "[...],[...]" at top level
    static IEnumerable<string> Arrays(string s)
    {
        int depth = 0, start = -1; bool q = false, esc = false;
        for (int i = 0; i < s.Length; i++)
        {
            char c = s[i];
            if (esc) { esc = false; continue; }
            if (q) { if (c == '\\') esc = true; else if (c == '"') q = false; continue; }
            if (c == '"') { q = true; continue; }
            if (c == '[') { if (depth++ == 0) start = i + 1; }
            else if (c == ']') { if (--depth == 0) yield return s.Substring(start, i - start); }
        }
    }
    static IEnumerable<string> Rows(string s)
    {
        int depth = 0, start = -1;
        for (int i = 0; i < s.Length; i++)
        {
            if (s[i] == '{') { if (depth++ == 0) start = i + 1; }
            else if (s[i] == '}') { if (--depth == 0) yield return s.Substring(start, i - start); }
        }
    }
    // splits one record on top-level commas
    static string[] Fields(string s)
    {
        var o = new List<string>(); int depth = 0, start = 0; bool q = false, esc = false;
        for (int i = 0; i < s.Length; i++)
        {
            char c = s[i];
            if (esc) { esc = false; continue; }
            if (q) { if (c == '\\') esc = true; else if (c == '"') q = false; continue; }
            if (c == '"') { q = true; continue; }
            if (c == '[') depth++;
            else if (c == ']') depth--;
            else if (c == ',' && depth == 0) { o.Add(s.Substring(start, i - start)); start = i + 1; }
        }
        o.Add(s.Substring(start));
        return o.ToArray();
    }
    static int[] Ints(string s)
    {
        s = s.Trim(); if (s.StartsWith("[")) s = s.Substring(1, s.Length - 2);
        if (s.Trim().Length == 0) return new int[0];
        return s.Split(',').Select(x => int.Parse(x.Trim(), CI)).ToArray();
    }
    static string Unq(string s) { s = s.Trim(); return s.Length >= 2 && s[0] == '"' ? s.Substring(1, s.Length - 2).Replace("\\\"", "\"").Replace("\\\\", "\\").Replace("\\u003c", "<") : s; }
    static string Str(string row, string key)
    {
        int i = row.IndexOf(key, StringComparison.Ordinal) + key.Length;
        int j = row.IndexOf('"', i + 1);
        return row.Substring(i + 1, j - i - 1);
    }
    static string R(double d) { return double.IsNaN(d) ? "null" : d.ToString("0.####", CI); }
}
