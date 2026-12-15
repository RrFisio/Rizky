-- Jalankan seluruh isi file ini di Supabase: SQL Editor > New query > Run.
-- Aman dijalankan ulang.

-- Daftar email petugas yang boleh membuka data. Diisi lewat dashboard Supabase.
create table if not exists public.petugas (
  email text primary key check (email = lower(email)),
  nama  text
);

-- Satu baris = satu kunjungan pasien pada satu tanggal.
create table if not exists public.kunjungan (
  tanggal date not null,
  kunci   text not null,            -- kunci pasien (No. RM atau nama)
  data    jsonb not null,
  nama    text generated always as (data->>'nama') stored,
  no_rm   text generated always as (data->>'rm') stored,
  sesi    text generated always as (data->>'sesi') stored,
  diubah  timestamptz not null default now(),
  primary key (tanggal, kunci)
);

-- Daftar terapis dan data pegawai untuk LKH.
create table if not exists public.pengaturan (
  id   text primary key,
  data jsonb not null
);

create or replace function public.adalah_petugas() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.petugas p
                 where p.email = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;
revoke all on function public.adalah_petugas() from public, anon;
grant execute on function public.adalah_petugas() to authenticated;

-- Waktu perubahan terakhir
create or replace function public.catat_diubah() returns trigger language plpgsql as $$
begin new.diubah = now(); return new; end $$;
drop trigger if exists kunjungan_diubah on public.kunjungan;
create trigger kunjungan_diubah before update on public.kunjungan
  for each row execute function public.catat_diubah();

-- Keamanan baris: hanya petugas yang sudah login.
alter table public.petugas    enable row level security;  -- tanpa policy: tidak bisa dibaca dari aplikasi
alter table public.kunjungan  enable row level security;
alter table public.pengaturan enable row level security;

drop policy if exists petugas_kunjungan on public.kunjungan;
create policy petugas_kunjungan on public.kunjungan for all to authenticated
  using (public.adalah_petugas()) with check (public.adalah_petugas());

drop policy if exists petugas_pengaturan on public.pengaturan;
create policy petugas_pengaturan on public.pengaturan for all to authenticated
  using (public.adalah_petugas()) with check (public.adalah_petugas());

revoke all on public.petugas, public.kunjungan, public.pengaturan from anon, authenticated;
grant select, insert, update, delete on public.kunjungan, public.pengaturan to authenticated;

-- Perubahan langsung tampil di perangkat petugas lain
do $$
declare t text;
begin
  foreach t in array array['kunjungan','pengaturan'] loop
    if not exists (select 1 from pg_publication_tables
                   where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- LANGKAH TERAKHIR: daftarkan email Anda (ganti lalu jalankan baris ini).
-- insert into public.petugas (email, nama) values ('email-anda@contoh.com', 'Nama Anda');
