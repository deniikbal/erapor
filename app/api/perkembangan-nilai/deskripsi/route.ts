import { NextRequest, NextResponse } from 'next/server';
import { getDbClient } from '@/lib/db';
import { retryQuery } from '@/lib/dbRetryHelper';

/**
 * Deskripsi rapor (teks kompetensi) per mapel per semester untuk satu siswa.
 * Kolom tabel_deskripsi.deskripsi_peng_o berisi daftar id_kompetensi yang
 * dipisah tanda "|"; teksnya ada di tabel_capaiantp.kompetensi.
 */
export async function GET(request: NextRequest) {
  try {
    const peserta_didik_id = new URL(request.url).searchParams.get('peserta_didik_id');
    if (!peserta_didik_id) {
      return NextResponse.json({ error: 'peserta_didik_id wajib diisi' }, { status: 400 });
    }

    const sql = getDbClient();

    const rows = await retryQuery(async () => {
      return await sql`
        SELECT d.semester_id, d.mata_pelajaran_id, d.deskripsi_peng_o,
               (SELECT m.nm_lokal FROM tabel_map_mapelk2013 m
                WHERE m.mata_pelajaran_id = d.mata_pelajaran_id
                ORDER BY m.tingkat_pendidikan_id LIMIT 1) as nm_mapel
        FROM tabel_deskripsi d
        WHERE d.peserta_didik_id = ${peserta_didik_id}
        ORDER BY d.semester_id
      `;
    });

    const ids = new Set<string>();
    rows.forEach((r: any) => {
      String(r.deskripsi_peng_o || '')
        .split('|')
        .filter(Boolean)
        .forEach((id) => ids.add(id));
    });

    const texts: Record<string, string> = {};
    if (ids.size > 0) {
      const kompetensi = await retryQuery(async () => {
        return await sql`
          SELECT id_kompetensi, kompetensi
          FROM tabel_capaiantp
          WHERE id_kompetensi = ANY(${Array.from(ids)})
        `;
      });
      kompetensi.forEach((k: any) => {
        texts[k.id_kompetensi] = k.kompetensi || '';
      });
    }

    const mapelRows = rows.map((r: any) => ({
      mata_pelajaran_id: r.mata_pelajaran_id,
      nm_mapel: r.nm_mapel || String(r.mata_pelajaran_id),
      semester_id: r.semester_id,
      deskripsi: String(r.deskripsi_peng_o || '')
        .split('|')
        .filter(Boolean)
        .map((id) => texts[id])
        .filter(Boolean)
        .join(' '),
    }));

    return NextResponse.json({ success: true, rows: mapelRows });
  } catch (error) {
    console.error('Deskripsi rapor error:', error);
    return NextResponse.json({ error: 'Gagal memuat deskripsi rapor' }, { status: 500 });
  }
}
