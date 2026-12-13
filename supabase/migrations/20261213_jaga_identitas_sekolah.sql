-- Kunci identitas sekolah: nama sekolah, NIP kepala sekolah, dan nama kepala sekolah
-- (setelah diedit lewat web) tidak boleh ditimpa oleh sync maupun restore/reimport
-- dump dari aplikasi e-Rapor resmi.
--
-- Cara kerja: satu baris konfigurasi di tabel_sekolah_kunci + trigger BEFORE INSERT
-- OR UPDATE pada tabel_sekolah. Karena trigger berjalan di level database, semua jalur
-- tulis ikut terlindungi: forced sync (DELETE + INSERT), selective sync (upsert),
-- psql/pg_restore manual, maupun aplikasi resmi.

create table if not exists tabel_sekolah_kunci (
  id smallint primary key default 1 check (id = 1),
  -- kunci_sekolah melindungi kolom nama (nama sekolah) dan nip_kepsek
  kunci_sekolah boolean not null default true,
  nama text,
  nip_kepsek text,
  -- kunci_kepsek melindungi nm_kepsek; aktif setelah kepala sekolah diedit lewat web
  kunci_kepsek boolean not null default false,
  nm_kepsek text,
  diubah timestamptz not null default now()
);

create or replace function jaga_identitas_sekolah() returns trigger
language plpgsql as $$
declare k tabel_sekolah_kunci%rowtype;
begin
  select * into k from tabel_sekolah_kunci where id = 1;
  if not found then
    return new;
  end if;
  if k.kunci_sekolah then
    if k.nama is not null then new.nama := k.nama; end if;
    if k.nip_kepsek is not null then new.nip_kepsek := k.nip_kepsek; end if;
  end if;
  if k.kunci_kepsek and k.nm_kepsek is not null then
    new.nm_kepsek := k.nm_kepsek;
  end if;
  return new;
end $$;

drop trigger if exists trg_jaga_identitas_sekolah on tabel_sekolah;
create trigger trg_jaga_identitas_sekolah
  before insert or update on tabel_sekolah
  for each row execute function jaga_identitas_sekolah();

-- Simpan nilai yang berlaku sekarang sebagai patokan kunci.
insert into tabel_sekolah_kunci (id, kunci_sekolah, nama, nip_kepsek, kunci_kepsek, nm_kepsek)
select 1, true, s.nama, s.nip_kepsek, false, s.nm_kepsek
from tabel_sekolah s
order by s.sekolah_id
limit 1
on conflict (id) do nothing;
