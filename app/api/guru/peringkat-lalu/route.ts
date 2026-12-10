import { NextRequest, NextResponse } from 'next/server';
import { getDbClient } from '@/lib/db';
import { retryQuery } from '@/lib/dbRetryHelper';

/**
 * Peringkat siswa di kelas LAMANYA pada semester sebelumnya.
 * Kelas dipilih dari semester aktif; kelas lama tiap siswa diambil dari
 * anggota rombel semester sebelumnya, lalu siswa diperingkat di kelas lamanya
 * berdasarkan rerata nilai akhir semester tersebut.
 */
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const rombongan_belajar_id = searchParams.get('rombongan_belajar_id');
        const ptk_id = searchParams.get('ptk_id');
        if (!ptk_id) {
            return NextResponse.json({ error: 'ptk_id diperlukan' }, { status: 400 });
        }

        const sql = getDbClient();

        const activeSemester = await sql`
            SELECT semester_id, nama_semester FROM semester WHERE periode_aktif = '1' LIMIT 1
        `;
        const active = activeSemester.length > 0 ? activeSemester[0] : null;
        if (!active) {
            return NextResponse.json({ error: 'Semester aktif tidak ditemukan' }, { status: 500 });
        }
        const prevId = active.semester_id.endsWith('2')
            ? active.semester_id.substring(0, 4) + '1'
            : (parseInt(active.semester_id.substring(0, 4)) - 1) + '2';
        const prevInfo = await sql`
            SELECT nama_semester FROM semester WHERE semester_id = ${prevId} LIMIT 1
        `;
        const prevName = prevInfo.length > 0 ? prevInfo[0].nama_semester : prevId;

        const classes = await retryQuery(async () => {
            const rows = await sql`
                SELECT rombongan_belajar_id, nm_kelas
                FROM tabel_kelas
                WHERE ptk_id = ${ptk_id}
                  AND semester_id = ${active.semester_id}
                  AND jenis_rombel = 1
                ORDER BY nm_kelas
            `;
            return rows.sort((a: any, b: any) =>
                a.nm_kelas.localeCompare(b.nm_kelas, undefined, { numeric: true, sensitivity: 'base' })
            );
        });

        if (!rombongan_belajar_id) {
            return NextResponse.json({
                success: true,
                classes,
                prevSemester: { id: prevId, nama: prevName },
            });
        }

        const rekap = await retryQuery(async () => {
            return await sql`
                WITH anggota_lama AS (
                    SELECT ak.peserta_didik_id, ak.rombongan_belajar_id AS rid_lama
                    FROM tabel_anggotakelas ak
                    JOIN tabel_kelas kb ON kb.rombongan_belajar_id = ak.rombongan_belajar_id
                    WHERE ak.semester_id = ${prevId}
                      AND kb.jenis_rombel = 1
                ),
                nilai AS (
                    SELECT al.peserta_didik_id, al.rid_lama,
                           ROUND(AVG(na.nilai_peng), 2) AS rerata_peng,
                           ROUND(AVG(na.nilai_ket), 2) AS rerata_ket
                    FROM anggota_lama al
                    JOIN tabel_nilaiakhir na
                        ON na.peserta_didik_id = al.peserta_didik_id
                       AND na.semester_id = ${prevId}
                    GROUP BY 1, 2
                ),
                diperingkat AS (
                    SELECT peserta_didik_id, rid_lama, rerata_peng, rerata_ket,
                           RANK() OVER (PARTITION BY rid_lama ORDER BY rerata_peng DESC NULLS LAST)::int AS peringkat,
                           COUNT(*) OVER (PARTITION BY rid_lama)::int AS jumlah_siswa
                    FROM nilai
                )
                SELECT s.peserta_didik_id, s.nm_siswa, s.nis,
                       kb.nm_kelas AS kelas_lama,
                       d.rerata_peng, d.rerata_ket, d.peringkat, d.jumlah_siswa
                FROM tabel_anggotakelas ak
                JOIN tabel_siswa s ON s.peserta_didik_id = ak.peserta_didik_id
                LEFT JOIN diperingkat d ON d.peserta_didik_id = ak.peserta_didik_id
                LEFT JOIN tabel_kelas kb ON kb.rombongan_belajar_id = d.rid_lama
                WHERE ak.rombongan_belajar_id = ${rombongan_belajar_id}
                ORDER BY s.nm_siswa
            `;
        });

        return NextResponse.json({
            success: true,
            rekap,
            prevSemester: { id: prevId, nama: prevName },
        });
    } catch (err: any) {
        console.error('Error peringkat-lalu:', err);
        return NextResponse.json({ error: err.message || 'Gagal memuat peringkat' }, { status: 500 });
    }
}
