// Turns the Digimouse label volume (380 x 992 x 208 voxels, 0.1 mm) into one
// surface mesh per organ, using surface nets on a blurred occupancy field.
// Also samples random points inside each organ for the evidence dots.
using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Text;

public static class MouseMesh
{
    const int NX = 380, NY = 992, NZ = 208;

    public static string Run(string img, string organsTsv, string outJs)
    {
        byte[] vol = File.ReadAllBytes(img);
        if (vol.Length != NX * NY * NZ) throw new Exception("Unexpected atlas size " + vol.Length);
        var log = new StringBuilder();
        var js = new StringBuilder("window.MV_MOUSE={unit:0.1,size:[" + NX + "," + NY + "," + NZ + "],organs:{\n");
        string[] lines = File.ReadAllLines(organsTsv);
        for (int li = 1; li < lines.Length; li++)
        {
            string[] f = lines[li].Split('\t');
            if (f.Length < 5 || f[2] == "") continue;
            var inside = new bool[256];
            if (f[2] == "*") for (int i = 1; i < 256; i++) inside[i] = true;
            else foreach (string s in f[2].Split(',')) inside[int.Parse(s)] = true;
            int step = int.Parse(f[3]);
            float iso = float.Parse(f[4], CultureInfo.InvariantCulture);
            List<float> v; List<int> t;
            Net(vol, inside, step, iso, out v, out t);
            int nv = v.Count / 3;
            var pos = new byte[nv * 6];
            for (int i = 0; i < v.Count; i++)
            {
                // stored as 1/64 voxel
                int q = Math.Max(0, Math.Min(65535, (int)Math.Round(v[i] * 64)));
                pos[i * 2] = (byte)q; pos[i * 2 + 1] = (byte)(q >> 8);
            }
            var idx = new byte[t.Count * (nv > 65535 ? 4 : 2)];
            for (int i = 0; i < t.Count; i++)
            {
                if (nv > 65535) Buffer.BlockCopy(BitConverter.GetBytes(t[i]), 0, idx, i * 4, 4);
                else { idx[i * 2] = (byte)t[i]; idx[i * 2 + 1] = (byte)(t[i] >> 8); }
            }
            var pts = Points(vol, inside, f[0] == "skin" ? 1500 : 1200, li);
            js.Append(f[0]).Append(":{n:").Append(nv).Append(",v:\"").Append(Convert.ToBase64String(pos))
              .Append("\",i:\"").Append(Convert.ToBase64String(idx)).Append("\",p:\"")
              .Append(Convert.ToBase64String(pts)).Append("\"},\n");
            log.AppendLine(f[0] + ": " + nv + " vertices, " + t.Count / 3 + " triangles");
        }
        js.Append("}};\n");
        File.WriteAllText(outJs, js.ToString(), new UTF8Encoding(false));
        return log.ToString();
    }

    static byte[] Points(byte[] vol, bool[] inside, int n, int seed)
    {
        var all = new List<int>();
        for (int i = 0; i < vol.Length; i++) if (inside[vol[i]]) all.Add(i);
        var r = new Random(seed);
        var o = new byte[n * 6];
        for (int k = 0; k < n; k++)
        {
            int i = all[r.Next(all.Count)];
            double[] p = { i % NX, (i / NX) % NY, i / (NX * NY) };
            for (int a = 0; a < 3; a++)
            {
                int q = (int)((p[a] + r.NextDouble()) * 64);
                o[k * 6 + a * 2] = (byte)q; o[k * 6 + a * 2 + 1] = (byte)(q >> 8);
            }
        }
        return o;
    }

    static void Net(byte[] vol, bool[] inside, int s, float iso, out List<float> verts, out List<int> tris)
    {
        // pad by two cells so every surface closes
        int gx = NX / s + 5, gy = NY / s + 5, gz = NZ / s + 5;
        var g = new float[gx * gy * gz];
        float w = 1f / (s * s * s);
        for (int z = 0; z < NZ; z++) for (int y = 0; y < NY; y++)
        {
            int row = NX * (y + NY * z), gr = gx * (y / s + 2 + gy * (z / s + 2));
            for (int x = 0; x < NX; x++) if (inside[vol[row + x]]) g[gr + x / s + 2] += w;
        }
        int[] d = { 1, gx, gx * gy };
        for (int a = 0; a < 3; a++)
        {
            var h = new float[g.Length];
            for (int i = d[2]; i < g.Length - d[2]; i++) h[i] = 0.5f * g[i] + 0.25f * (g[i - d[a]] + g[i + d[a]]);
            g = h;
        }
        var id = new int[g.Length];
        verts = new List<float>(); tris = new List<int>();
        for (int z = 0; z < gz - 1; z++) for (int y = 0; y < gy - 1; y++) for (int x = 0; x < gx - 1; x++)
        {
            int b = x + gx * (y + gy * z), mask = 0;
            for (int c = 0; c < 8; c++) if (g[b + (c & 1) * d[0] + (c >> 1 & 1) * d[1] + (c >> 2) * d[2]] > iso) mask |= 1 << c;
            id[b] = -1;
            if (mask == 0 || mask == 255) continue;
            float px = 0, py = 0, pz = 0; int n = 0;
            for (int c = 0; c < 8; c++) for (int a = 0; a < 3; a++)
            {
                int e = c | 1 << a;
                if (e == c || ((mask >> c ^ mask >> e) & 1) == 0) continue;
                float ga = g[b + (c & 1) * d[0] + (c >> 1 & 1) * d[1] + (c >> 2) * d[2]];
                float gb = g[b + (e & 1) * d[0] + (e >> 1 & 1) * d[1] + (e >> 2) * d[2]];
                float u = (iso - ga) / (gb - ga);
                px += (c & 1) + (a == 0 ? u : 0); py += (c >> 1 & 1) + (a == 1 ? u : 0); pz += (c >> 2) + (a == 2 ? u : 0);
                n++;
            }
            id[b] = verts.Count / 3;
            verts.Add((x + px / n - 1.5f) * s); verts.Add((y + py / n - 1.5f) * s); verts.Add((z + pz / n - 1.5f) * s);
        }
        for (int z = 1; z < gz - 1; z++) for (int y = 1; y < gy - 1; y++) for (int x = 1; x < gx - 1; x++)
        {
            int b = x + gx * (y + gy * z);
            bool i0 = g[b] > iso;
            for (int a = 0; a < 3; a++)
            {
                if (i0 == g[b + d[a]] > iso) continue;
                int u = d[(a + 1) % 3], w2 = d[(a + 2) % 3];
                int p = id[b], q = id[b - u], r = id[b - u - w2], t = id[b - w2];
                if (i0) tris.AddRange(new[] { p, q, r, p, r, t });
                else tris.AddRange(new[] { p, r, q, p, t, r });
            }
        }
    }
}
