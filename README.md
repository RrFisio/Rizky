# Jadwal Fisioterapi (Supabase + GitHub Pages)

GitHub Pages hanya menampilkan halaman (file statis). Penyimpanan data, login, dan
aturan akses seluruhnya dikerjakan Supabase.

## 1. Siapkan Supabase
1. Buat akun dan proyek baru di https://supabase.com (region Singapore paling dekat).
2. Buka **SQL Editor**, tempel seluruh isi `schema.sql`, lalu **Run**.
3. Buka **Authentication**, matikan pendaftaran pengguna baru (**Allow new users to sign up**).
4. Di **Authentication > Users**, pilih **Add user**, isi email dan kata sandi petugas,
   aktifkan **Auto Confirm User**.
5. Daftarkan email itu sebagai petugas lewat **SQL Editor** (huruf kecil semua):

       insert into public.petugas (email, nama) values ('email-anda@contoh.com', 'Nama Anda');

6. Buka **Project Settings > API**, salin **Project URL** dan kunci **anon / publishable**.

## 2. Isi config.js
Tempel kedua nilai tersebut. Jangan pernah memakai kunci `service_role` / `secret`.

## 3. Terbitkan di GitHub Pages
1. Buat repositori baru di GitHub (GitHub Pages gratis memerlukan repositori **Public**).
2. **Add file > Upload files**: unggah `index.html`, `config.js`, `db.js`, `schema.sql`, `README.md`.
3. **Settings > Pages > Source: Deploy from a branch**, pilih `main` dan `/ (root)`, **Save**.
4. Setelah 1-2 menit aplikasi ada di `https://NAMA-ANDA.github.io/NAMA-REPO/`.

## Keamanan data pasien
- Kode di repositori publik bisa dilihat siapa saja, tetapi data hanya bisa dibuka akun
  yang login **dan** tercantum di tabel `petugas`.
- **Jangan** mengunggah file Excel, ekspor data, atau data pasien apa pun ke GitHub.
- Pakai kata sandi kuat, satu akun per petugas, dan tekan **Keluar** di komputer bersama.
- Pastikan penyimpanan data pasien di layanan cloud sesuai kebijakan rumah sakit
  (rekam medis dan UU Pelindungan Data Pribadi). Konsultasikan dengan bagian IT/rekam medis.

## Mencabut akses petugas

    delete from public.petugas where email = 'email@contoh.com';

## Catatan
- Proyek Supabase paket gratis dapat dijeda bila lama tidak dipakai; cadangkan data berkala.
- Data libur nasional di kalender tersedia untuk 2026 dan 2027.
