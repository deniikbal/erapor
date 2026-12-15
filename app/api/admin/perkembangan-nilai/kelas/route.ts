import { NextRequest, NextResponse } from 'next/server';
import { getDbClient } from '@/lib/db';
import { retryQuery } from '@/lib/dbRetryHelper';

/**
 * Statistik nilai per mapel untuk satu rombel (level kelas, bukan per siswa).
 */
export async function GET(request: NextRequest) {
  try {
    const rombongan_belajar_id = new URL(request.url).searchParams.get('rombongan_belajar_id');
    if (!rombongan_belajar_id) {
      return NextResponse.json({ error: 'rombongan_belajar_id wajib diisi' }, { status: 400 });
    }

    const sql = getDbClient();

    const rows = await retryQuery(async () => {
      return await sql`
        SELECT
          tp.mata_pelajaran_id,
          COALESCE(m.nm_lokal, tp.nama_mata_pelajaran) as nm_mapel,
          k.nm_kelas,
          MIN(p.nama) as nama_guru,
          COUNT(n.nilai_peng) as jumlah,
          MAX(n.nilai_peng) as tertinggi,
          MIN(n.nilai_peng) as terendah,
          AVG(n.nilai_peng) as rata,
          MIN(COALESCE(m.urut_rapor, 999)) as urut
        FROM tabel_pembelajaran tp
        JOIN tabel_kelas k ON k.rombongan_belajar_id = tp.rombongan_belajar_id
        LEFT JOIN tabel_map_mapelk2013 m
          ON m.mata_pelajaran_id = tp.mata_pelajaran_id
         AND m.tingkat_pendidikan_id = k.tingkat_pendidikan_id
        LEFT JOIN tabel_ptk_terdaftar td ON td.ptk_terdaftar_id = tp.ptk_terdaftar_id
        LEFT JOIN tabel_ptk p ON p.ptk_id = td.ptk_id
        LEFT JOIN tabel_anggotakelas ak ON ak.rombongan_belajar_id = tp.rombongan_belajar_id
        LEFT JOIN tabel_nilaiakhir n
          ON n.anggota_rombel_id = ak.anggota_rombel_id
         AND n.mata_pelajaran_id = tp.mata_pelajaran_id
         AND n.semester_id = tp.semester_id
        WHERE tp.rombongan_belajar_id = ${rombongan_belajar_id}
        GROUP BY tp.mata_pelajaran_id, COALESCE(m.nm_lokal, tp.nama_mata_pelajaran), k.nm_kelas
        ORDER BY urut, nm_mapel
      `;
    });

    const mapel = rows.map((r: any) => ({
      mata_pelajaran_id: r.mata_pelajaran_id,
      nm_mapel: r.nm_mapel,
      nm_kelas: r.nm_kelas,
      nama_guru: r.nama_guru || '-',
      jumlah: Number(r.jumlah) || 0,
      tertinggi: r.tertinggi === null ? null : Number(r.tertinggi),
      terendah: r.terendah === null ? null : Number(r.terendah),
      rata: r.rata === null ? null : Number(Number(r.rata).toFixed(1)),
    }));

    return NextResponse.json({ success: true, mapel });
  } catch (error) {
    console.error('Perkembangan nilai per kelas error:', error);
    return NextResponse.json({ error: 'Gagal memuat statistik nilai kelas' }, { status: 500 });
  }
}
