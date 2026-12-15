import { NextRequest, NextResponse } from 'next/server';
import { getDbClient } from '@/lib/db';
import { retryQuery } from '@/lib/dbRetryHelper';

/** Peminatan dari nama kelas (sama dengan logika halaman status penilaian). */
function detectPeminatan(nm_kelas: string): string | null {
  const upper = nm_kelas.toUpperCase();

  if (upper.includes('GBIM')) return 'GBIM';
  if (upper.includes('SBIM')) return 'SBIM';
  if (upper.includes('EBIM')) return 'EBIM';
  if (upper.includes('IPA') || upper.includes('MIPA')) return 'MIPA';
  if (upper.includes('IPS')) return 'IPS';

  // Kelas merdeka (mis. "X4", "XI A 4 Fisika") tidak membawa nama peminatan
  // selain di nama mapel lintas minat.
  const mipaMapels = ['MATEMATIKA', 'BIOLOGI', 'FISIKA', 'KIMIA'];
  const ipsMapels = ['EKONOMI', 'GEOGRAFI', 'SEJARAH', 'SOSIOLOGI'];
  if (mipaMapels.some(m => upper.includes(m))) return 'MIPA';
  if (ipsMapels.some(m => upper.includes(m))) return 'IPS';

  return null;
}

const MIPA_PILIHAN = ['MATEMATIKA TINGKAT LANJUT', 'BIOLOGI', 'FISIKA', 'KIMIA'];
const IPS_PILIHAN = ['GEOGRAFI', 'SEJARAH TINGKAT LANJUT', 'SOSIOLOGI', 'EKONOMI'];
const GBIM_PILIHAN = ['GEOGRAFI', 'BIOLOGI', 'BAHASA INGGRIS', 'MATEMATIKA'];
const SBIM_PILIHAN = ['SEJARAH', 'BIOLOGI', 'BAHASA INGGRIS', 'MATEMATIKA'];
const EBIM_PILIHAN = ['EKONOMI', 'BIOLOGI', 'BAHASA INGGRIS', 'MATEMATIKA'];

function filterMapelPilihan<T extends { nm_lokal: string }>(mapels: T[], peminatan: string | null): T[] {
  if (!peminatan) return mapels; // kelas X: semua mapel pilihan ditampilkan

  const group =
    peminatan === 'MIPA' ? MIPA_PILIHAN :
    peminatan === 'IPS' ? IPS_PILIHAN :
    peminatan === 'GBIM' ? GBIM_PILIHAN :
    peminatan === 'SBIM' ? SBIM_PILIHAN :
    EBIM_PILIHAN;

  return mapels.filter(m => group.some(g => (m.nm_lokal || '').toUpperCase().includes(g)));
}

/**
 * Statistik nilai per mapel untuk satu rombel (level kelas, bukan per siswa).
 * Daftar mapel mengikuti kurikulum tingkat tsb (bukan hanya yang punya baris
 * pembelajaran di rombel ini), karena mapel peminatan sering diajarkan di
 * rombel lintas minat terpisah.
 */
export async function GET(request: NextRequest) {
  try {
    const rombongan_belajar_id = new URL(request.url).searchParams.get('rombongan_belajar_id');
    if (!rombongan_belajar_id) {
      return NextResponse.json({ error: 'rombongan_belajar_id wajib diisi' }, { status: 400 });
    }

    const sql = getDbClient();

    const classRows = await retryQuery(async () => {
      return await sql`
        SELECT rombongan_belajar_id, nm_kelas, tingkat_pendidikan_id, semester_id
        FROM tabel_kelas WHERE rombongan_belajar_id = ${rombongan_belajar_id} LIMIT 1
      `;
    });

    if (classRows.length === 0) {
      return NextResponse.json({ error: 'Kelas tidak ditemukan' }, { status: 404 });
    }

    const kelas = classRows[0];
    const tingkat = kelas.tingkat_pendidikan_id;
    const semesterId = kelas.semester_id;
    const peminatan = detectPeminatan(kelas.nm_kelas);

    const allSubjects = await retryQuery(async () => {
      return await sql`
        SELECT m.mata_pelajaran_id, m.nm_lokal, m.klp_mpl,
               COALESCE(NULLIF(tm.nm_ringkas, ''), m.nm_lokal) as nm_ringkas
        FROM tabel_map_mapelk2013 m
        LEFT JOIN tabel_mapel tm ON tm.mata_pelajaran_id = m.mata_pelajaran_id
        WHERE m.tingkat_pendidikan_id = ${tingkat}
        ORDER BY m.urut_rapor
      `;
    });

    const subjects = allSubjects
      .filter((s: any) => s.klp_mpl !== 2 || filterMapelPilihan([s], peminatan).length > 0)
      .filter((s: any) => Number(s.mata_pelajaran_id) !== 500050000); // BK bukan mapel rapor

    const mapel = await Promise.all(subjects.map(async (s: any) => {
      const stats = await retryQuery(async () => {
        return await sql`
          SELECT
            COUNT(DISTINCT ak_this.peserta_didik_id) as jumlah,
            MAX(n.nilai_peng) as tertinggi,
            MIN(n.nilai_peng) as terendah,
            AVG(n.nilai_peng) as rata
          FROM tabel_anggotakelas ak_this
          JOIN tabel_anggotakelas ak_any
            ON ak_any.peserta_didik_id = ak_this.peserta_didik_id
          JOIN tabel_nilaiakhir n
            ON n.anggota_rombel_id = ak_any.anggota_rombel_id
          WHERE ak_this.rombongan_belajar_id = ${rombongan_belajar_id}
            AND n.mata_pelajaran_id = ${s.mata_pelajaran_id}
            AND n.semester_id = ${semesterId}
        `;
      });

      const teacher = await retryQuery(async () => {
        return await sql`
          SELECT p.nama,
            CASE WHEN tp.rombongan_belajar_id = ${rombongan_belajar_id} THEN 1 ELSE 0 END as is_main
          FROM tabel_pembelajaran tp
          LEFT JOIN tabel_ptk_terdaftar td ON td.ptk_terdaftar_id = tp.ptk_terdaftar_id
          LEFT JOIN tabel_ptk p ON p.ptk_id = td.ptk_id
          WHERE tp.semester_id = ${semesterId}
            AND tp.mata_pelajaran_id = ${s.mata_pelajaran_id}
            AND tp.rombongan_belajar_id IN (
              SELECT DISTINCT ak_other.rombongan_belajar_id
              FROM tabel_anggotakelas ak_this
              JOIN tabel_anggotakelas ak_other
                ON ak_other.peserta_didik_id = ak_this.peserta_didik_id
              WHERE ak_this.rombongan_belajar_id = ${rombongan_belajar_id}
            )
          ORDER BY is_main DESC
          LIMIT 1
        `;
      });

      const row = stats[0] || {};
      return {
        mata_pelajaran_id: s.mata_pelajaran_id,
        nm_mapel: s.nm_ringkas,
        nm_mapel_full: s.nm_lokal,
        nm_kelas: kelas.nm_kelas,
        nama_guru: teacher[0]?.nama || '-',
        jumlah: Number(row.jumlah) || 0,
        tertinggi: row.tertinggi === null || row.tertinggi === undefined ? null : Number(row.tertinggi),
        terendah: row.terendah === null || row.terendah === undefined ? null : Number(row.terendah),
        rata: row.rata === null || row.rata === undefined ? null : Number(Number(row.rata).toFixed(1)),
      };
    }));

    // Singkatan kembar (mis. BI untuk Indonesia & Inggris, S untuk Sejarah & Sosiologi)
    // tidak bisa dibedakan -> pakai nama lengkap untuk yang bentrok.
    const counts: Record<string, number> = {};
    mapel.forEach(m => { counts[m.nm_mapel] = (counts[m.nm_mapel] || 0) + 1; });
    const result = mapel.map(m => (counts[m.nm_mapel] > 1 ? { ...m, nm_mapel: m.nm_mapel_full } : m));

    return NextResponse.json({ success: true, mapel: result });
  } catch (error) {
    console.error('Perkembangan nilai per kelas error:', error);
    return NextResponse.json({ error: 'Gagal memuat statistik nilai kelas' }, { status: 500 });
  }
}
