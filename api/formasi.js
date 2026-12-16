let cache = { at: 0, data: null, event: "" };
const H = {
  "User-Agent": "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36",
  "Accept": "application/json",
  "Origin": "https://sscasn.bkn.go.id",
  "Referer": "https://sscasn.bkn.go.id/daftar-formasi/"
};
async function load() {
  if (cache.data && Date.now() - cache.at < 3600e3) return cache;
  const ev = await (await fetch("https://api-rekrutmen.bkn.go.id/portal/api/event", { headers: H })).json();
  if (!ev || ev.error !== false || !Array.isArray(ev.data)) throw new Error("event");
  const sel = ev.data.filter(e => /Nasional 2026/.test(e.nama_event || e.nama || ""))[0] || ev.data[0];
  const spf = await (await fetch("https://api-rekrutmen.bkn.go.id/portal/api/spf/" + encodeURIComponent(sel.event_id), { headers: H })).json();
  if (!spf || spf.error !== false || !Array.isArray(spf.data)) throw new Error("spf");
  cache = { at: Date.now(), event: sel.nama_event || sel.nama || "", data: spf.data.map(r => ({
    nama_jabatan: r.nama_jabatan, instansi: r.instansi, lokasi_formasi: r.lokasi_formasi,
    jumlah: r.jumlah, nama_pendidikan: r.nama_pendidikan, usia_min: r.usia_min, usia_max: r.usia_max,
    penghasilan_min: r.penghasilan_min, penghasilan_max: r.penghasilan_max, jenis_formasi: r.jenis_formasi
  })) };
  return cache;
}
export default async function handler(req, res) {
  try {
    const { data, event } = await load();
    const q = (req.query || {});
    const dom = String(q.domisili || "").toLowerCase(), jab = String(q.jabatan || "").toLowerCase(), pen = String(q.pendidikan || "").toLowerCase();
    const domRe = dom ? new RegExp("(?<![a-z])" + dom.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![a-z])") : null;
    const rows = data.filter(r =>
      (!domRe || domRe.test(String(r.lokasi_formasi || "").toLowerCase())) &&
      (!jab || (String(r.nama_jabatan || "") + " " + String(r.instansi || "")).toLowerCase().includes(jab)) &&
      (!pen || String(r.nama_pendidikan || "").toLowerCase().includes(pen))
    ).sort((a, b) => (b.jumlah || 0) - (a.jumlah || 0));
    const inst = new Set(rows.map(r => r.instansi || ""));
    res.setHeader("Cache-Control", "public, s-maxage=600, stale-while-revalidate=3600");
    res.status(200).json({
      error: false, event,
      total_formasi: rows.length,
      total_kursi: rows.reduce((s, r) => s + (r.jumlah || 0), 0),
      total_instansi: inst.size,
      data: rows.slice(0, 200)
    });
  } catch (e) {
    res.status(502).json({ error: true, message: String(e && e.message || e) });
  }
}
