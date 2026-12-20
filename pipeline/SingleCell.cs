// Packs a 10x Genomics filtered matrix into a compact file the browser can read.
//
// Only the packing happens here. Every analysis step - quality control, normalisation,
// variable genes, PCA, neighbours, clustering, UMAP, marker genes - runs in the browser
// in sc.js, on the raw counts, so the parameters a user changes genuinely change the result.
//
// One thing IS decided here and cannot be undone in the browser: genes detected in very
// few cells are dropped, because shipping all 31,053 of them would be a 16 MB download.
// The number kept is written into the file and shown in the interface.
using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Text;

public class SingleCell
{
    // A gene is kept if this many cells detect it. Keeping instead the N most-detected genes
    // looks tidier and is badly wrong: it sets the bar at hundreds of cells and deletes the
    // rare, cell-type-specific genes that the marker step exists to find.
    const int MIN_CELLS = 10;

    public static string Run(string dir, string outDir, string name, string title, string source)
    {
        string mtx = Path.Combine(dir, "matrix.mtx.gz");
        var feat = ReadLines(Path.Combine(dir, "features.tsv.gz")).Select(l => l.Split('\t')).ToList();
        int nBar = ReadLines(Path.Combine(dir, "barcodes.tsv.gz")).Count();

        // pass 1: how many cells detect each gene
        int NG, NC;
        Dims(mtx, out NG, out NC);
        long nz = 0;
        var det = new int[Math.Max(NG, feat.Count)];
        foreach (var e in Entries(mtx)) { det[e.Item1]++; nz++; }
        if (NC != nBar) throw new Exception("barcode count does not match the matrix");

        var keep = Enumerable.Range(0, NG).Where(g => det[g] >= MIN_CELLS).ToArray();
        var col = new int[NG]; for (int i = 0; i < NG; i++) col[i] = -1;
        for (int i = 0; i < keep.Length; i++) col[keep[i]] = i;
        int minDet = keep.Min(g => det[g]);

        // pass 2: gather each cell's kept counts
        var cell = new List<KeyValuePair<int, int>>[NC];
        for (int i = 0; i < NC; i++) cell[i] = new List<KeyValuePair<int, int>>();
        long kept = 0;
        foreach (var e in Entries(mtx))
        {
            int c = col[e.Item1];
            if (c < 0) continue;
            cell[e.Item2].Add(new KeyValuePair<int, int>(c, Math.Min(e.Item3, 65535)));
            kept++;
        }

        // write: varint stream, one cell after another, gene index as a gap from the last
        var buf = new List<byte>();
        V(buf, NC); V(buf, keep.Length);
        for (int i = 0; i < NC; i++)
        {
            var row = cell[i].OrderBy(x => x.Key).ToList();
            V(buf, row.Count);
            int prev = 0;
            foreach (var x in row) { V(buf, x.Key - prev); V(buf, x.Value); prev = x.Key; }
        }
        Directory.CreateDirectory(outDir);
        File.WriteAllBytes(Path.Combine(outDir, name + ".bin"), buf.ToArray());

        // the gene symbols, and which of them are mitochondrial (mouse mito genes are mt-*)
        var sym = keep.Select(g => feat[g].Length > 1 ? feat[g][1] : feat[g][0]).ToArray();
        var mito = Enumerable.Range(0, sym.Length).Where(i => sym[i].StartsWith("mt-", StringComparison.OrdinalIgnoreCase)).ToArray();
        var js = new StringBuilder("window.MV_SC={");
        js.Append("name:" + S(name) + ",title:" + S(title) + ",source:" + S(source));
        js.Append(",cells:" + NC + ",genes:" + keep.Length + ",allGenes:" + NG);
        js.Append(",minDetected:" + minDet + ",nonzero:" + kept + ",nonzeroAll:" + nz);
        js.Append(",bin:" + S("data/sc/" + name + ".bin"));
        js.Append(",mito:[" + string.Join(",", mito) + "]");
        js.Append(",sym:[" + string.Join(",", sym.Select(S)) + "]};\n");
        File.WriteAllText(Path.Combine(outDir, name + ".js"), js.ToString(), new UTF8Encoding(false));

        long bin = new FileInfo(Path.Combine(outDir, name + ".bin")).Length;
        return string.Format(CultureInfo.InvariantCulture,
            "{0}: {1} cells, {2} of {3} genes kept (each seen in >= {4} cells), {5} of {6} counts kept.\n" +
            "Packed to {7:N0} KB ({8:0.00} bytes per count), plus {9:N0} KB of gene names.\n" +
            "{10} mitochondrial genes found for the quality-control step.",
            name, NC, keep.Length, NG, minDet, kept, nz, bin / 1024, (double)bin / kept,
            new FileInfo(Path.Combine(outDir, name + ".js")).Length / 1024, mito.Length);
    }

    static void V(List<byte> b, int v)                       // variable-length integer
    { while (v >= 128) { b.Add((byte)(v | 128)); v >>= 7; } b.Add((byte)v); }

    static void Dims(string path, out int ng, out int nc)
    {
        using (var sr = new StreamReader(new GZipStream(File.OpenRead(path), CompressionMode.Decompress)))
        {
            string l;
            while ((l = sr.ReadLine()) != null)
            {
                if (l.Length == 0 || l[0] == '%') continue;
                var p = l.Split(' ');
                ng = int.Parse(p[0]); nc = int.Parse(p[1]); return;
            }
        }
        throw new Exception("no size line in " + path);
    }
    static IEnumerable<Tuple<int, int, int>> Entries(string path)
    {
        using (var sr = new StreamReader(new GZipStream(File.OpenRead(path), CompressionMode.Decompress)))
        {
            string l; bool got = false;
            while ((l = sr.ReadLine()) != null)
            {
                if (l.Length == 0 || l[0] == '%') continue;
                if (!got) { got = true; continue; }               // the size line
                int a = l.IndexOf(' '), b = l.IndexOf(' ', a + 1);
                yield return Tuple.Create(int.Parse(l.Substring(0, a)) - 1,
                                          int.Parse(l.Substring(a + 1, b - a - 1)) - 1,
                                          int.Parse(l.Substring(b + 1)));
            }
        }
    }
    static IEnumerable<string> ReadLines(string path)
    {
        using (var sr = new StreamReader(new GZipStream(File.OpenRead(path), CompressionMode.Decompress)))
        { string l; while ((l = sr.ReadLine()) != null) if (l.Length > 0) yield return l; }
    }
    static string S(string s)
    {
        var b = new StringBuilder("\"");
        foreach (char c in s) { if (c == '"' || c == '\\') b.Append('\\').Append(c); else if (c == '<') b.Append("\\u003c"); else if (c < 32) b.Append(' '); else b.Append(c); }
        return b.Append('"').ToString();
    }
}
