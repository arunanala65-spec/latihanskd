export default async function handler(req, res) {
  const H = {
    "User-Agent": "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36",
    "Accept": "application/json",
    "Origin": "https://sscasn.bkn.go.id",
    "Referer": "https://sscasn.bkn.go.id/daftar-formasi/"
  };
  try {
    const ev = await (await fetch("https://api-rekrutmen.bkn.go.id/portal/api/event", { headers: H })).json();
    if (!ev || ev.error !== false || !Array.isArray(ev.data)) throw new Error("event");
    const sel = ev.data.filter(e => /Nasional 2026/.test(e.nama_event || e.nama || ""))[0] || ev.data[0];
    const spf = await (await fetch("https://api-rekrutmen.bkn.go.id/portal/api/spf/" + encodeURIComponent(sel.event_id), { headers: H })).json();
    if (!spf || spf.error !== false || !Array.isArray(spf.data)) throw new Error("spf");
    res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
    const slim = spf.data.map(r => ({ nama_jabatan: r.nama_jabatan, instansi: r.instansi, lokasi_formasi: r.lokasi_formasi, jumlah: r.jumlah, nama_pendidikan: r.nama_pendidikan, usia_min: r.usia_min, usia_max: r.usia_max, penghasilan_min: r.penghasilan_min, penghasilan_max: r.penghasilan_max, jenis_formasi: r.jenis_formasi }));
    res.status(200).json({ error: false, event: sel.nama_event || sel.nama || "", data: slim });
  } catch (e) {
    res.status(502).json({ error: true, message: String(e && e.message || e) });
  }
}
