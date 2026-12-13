import { NextRequest, NextResponse } from 'next/server';
import { getDbClient, Sekolah } from '@/lib/db';
import { retryQuery } from '@/lib/dbRetryHelper';

export async function GET(request: NextRequest) {
  try {
    const sql = getDbClient();

    const result = await retryQuery(async () => {
      return await sql`
        SELECT s.*, tr.tanggal_pelengkap, tr.tempat_ttd
        FROM tabel_sekolah s
        LEFT JOIN semester sem ON sem.periode_aktif = '1'
        LEFT JOIN tabel_tanggalrapor tr ON tr.semester_id = sem.semester_id
        LIMIT 1
      `;
    });

    if (result.length === 0) {
      return NextResponse.json(
        { error: 'Data sekolah tidak ditemukan' },
        { status: 404 }
      );
    }

    const sekolah = result[0] as Sekolah;
    return NextResponse.json({ sekolah }, { status: 200 });
  } catch (error) {
    console.error('Get sekolah error:', error);
    return NextResponse.json(
      { error: 'Terjadi kesalahan saat mengambil data sekolah' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { sekolah_id, nm_kepsek, nip_kepsek } = await request.json();

    if (!sekolah_id || !nm_kepsek || !nip_kepsek) {
      return NextResponse.json(
        { error: 'Data tidak lengkap. Nama dan NIP kepala sekolah harus diisi' },
        { status: 400 }
      );
    }

    const sql = getDbClient();

    // Kunci dulu nilai BARU, baru ditulis ke tabel_sekolah. Trigger
    // trg_jaga_identitas_sekolah menahan semua tulisan ke nama sekolah, NIP, dan
    // nama kepala sekolah, sehingga forced sync (DELETE + INSERT) maupun restore
    // dump aplikasi resmi tidak bisa menimpanya lagi. Kalau tabel kunci belum ada
    // (DB lama), edit tetap jalan tanpa perlindungan.
    try {
      await sql`
        INSERT INTO tabel_sekolah_kunci (id, kunci_sekolah, kunci_kepsek, nama, nip_kepsek, nm_kepsek, diubah)
        SELECT 1, true, true, s.nama, ${nip_kepsek}, ${nm_kepsek}, now()
        FROM tabel_sekolah s
        WHERE s.sekolah_id = ${sekolah_id}
        ON CONFLICT (id) DO UPDATE SET
          nip_kepsek = EXCLUDED.nip_kepsek,
          nm_kepsek = EXCLUDED.nm_kepsek,
          kunci_kepsek = true,
          diubah = now()
      `;
    } catch (kunciError) {
      console.warn('Kunci identitas sekolah tidak tersimpan:', kunciError);
    }

    const result = await sql`
      UPDATE tabel_sekolah
      SET nm_kepsek = ${nm_kepsek}, nip_kepsek = ${nip_kepsek}
      WHERE sekolah_id = ${sekolah_id}
      RETURNING *
    `;

    if (result.length === 0) {
      return NextResponse.json(
        { error: 'Data sekolah tidak ditemukan' },
        { status: 404 }
      );
    }

    const sekolah = result[0] as Sekolah;
    return NextResponse.json({
      message: 'Data kepala sekolah berhasil diupdate',
      sekolah
    }, { status: 200 });
  } catch (error) {
    console.error('Update kepala sekolah error:', error);
    return NextResponse.json(
      { error: 'Terjadi kesalahan saat mengupdate data kepala sekolah' },
      { status: 500 }
    );
  }
}
