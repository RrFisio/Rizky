// Penghubung aplikasi ke Supabase.
function buatDB(sb, saatGalat) {
  const cek = ({ data, error }) => { if (error) throw error; return data; };
  const hari = {}, atur = {};              // salinan data di memori
  const pendengarHari = [], pendengarAtur = {};
  let siap = false, aturSiap = false;

  const kabariHari = () => siap && pendengarHari.forEach(f => f({
    docs: Object.keys(hari).sort().reverse().map(t => ({ id: t, data: () => ({ p: hari[t], t }) }))
  }));
  const fotoAtur = id => ({ exists: id in atur, data: () => atur[id] });
  const kabariAtur = id => aturSiap && (pendengarAtur[id] || []).forEach(f => f(fotoAtur(id)));

  async function semuaBaris(t) {
    // Supabase membatasi 1000 baris per permintaan, jadi diambil bertahap.
    const hasil = [];
    for (let i = 0; ; i += 1000) {
      const d = cek(await sb.from("kunjungan").select("tanggal,kunci,data")
        .order("tanggal").order("kunci").range(i, i + 999));
      hasil.push(...d);
      if (d.length < 1000) return hasil;
    }
  }
  async function muat() {
    try {
      const baris = await semuaBaris();
      const set = cek(await sb.from("pengaturan").select("id,data"));
      for (const k in hari) delete hari[k];
      baris.forEach(b => (hari[b.tanggal] ??= {})[b.kunci] = b.data);
      for (const k in atur) delete atur[k];
      set.forEach(s => atur[s.id] = s.data);
      siap = aturSiap = true;
      kabariHari(); Object.keys(pendengarAtur).forEach(kabariAtur);
    } catch (e) { console.error(e); saatGalat(); }
  }

  sb.channel("fisio")
    .on("postgres_changes", { event: "*", schema: "public", table: "kunjungan" }, m => {
      if (m.eventType === "DELETE") { if (hari[m.old.tanggal]) delete hari[m.old.tanggal][m.old.kunci]; }
      else (hari[m.new.tanggal] ??= {})[m.new.kunci] = m.new.data;
      kabariHari();
    })
    .on("postgres_changes", { event: "*", schema: "public", table: "pengaturan" }, m => {
      if (m.eventType === "DELETE") { delete atur[m.old.id]; kabariAtur(m.old.id); }
      else { atur[m.new.id] = m.new.data; kabariAtur(m.new.id); }
    })
    .subscribe(status => { if (status === "SUBSCRIBED") muat(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) muat(); });
  muat();

  function docHari(t) {
    async function ambil() {
      const d = cek(await sb.from("kunjungan").select("kunci,data").eq("tanggal", t));
      const p = Object.fromEntries(d.map(b => [b.kunci, b.data]));
      return { exists: d.length > 0, data: () => ({ p, t }) };
    }
    async function ubah({ p }) {
      const isi = Object.entries(p).filter(([, v]) => v).map(([kunci, data]) => ({ tanggal: t, kunci, data }));
      const buang = Object.keys(p).filter(k => !p[k]);
      // Simpan dulu, baru hapus, supaya data tidak hilang bila koneksi putus.
      if (isi.length) cek(await sb.from("kunjungan").upsert(isi, { onConflict: "tanggal,kunci" }));
      if (buang.length) cek(await sb.from("kunjungan").delete().eq("tanggal", t).in("kunci", buang));
      const h = (hari[t] ??= {});
      isi.forEach(b => h[b.kunci] = b.data);
      buang.forEach(k => delete h[k]);
      kabariHari();
    }
    return { get: ambil, update: ubah, set: ubah };
  }

  return {
    doc(jalur) {
      const [kumpulan, id] = jalur.split("/");
      if (kumpulan === "hari") return docHari(id);
      return {
        async set(data) { cek(await sb.from("pengaturan").upsert({ id, data })); atur[id] = data; kabariAtur(id); },
        onSnapshot(f) { (pendengarAtur[id] ??= []).push(f); if (aturSiap) f(fotoAtur(id)); }
      };
    },
    collection() {
      const q = { orderBy: () => q, limit: () => q, onSnapshot(f) { pendengarHari.push(f); kabariHari(); } };
      return q;
    }
  };
}
