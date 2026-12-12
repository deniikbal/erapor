import { NextRequest, NextResponse } from 'next/server';
import { getDbClient } from '@/lib/db';
import { retryQuery } from '@/lib/dbRetryHelper';

/**
 * Rekap kenaikan kelas.
 * Semester kenaikan = semester genap aktif, atau semester genap terakhir bila
 * yang aktif adalah semester ganjil (data tampil baca-saja).
 */
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const rombongan_belajar_id = searchParams.get('rombongan_belajar_id');
        const ptk_id = searchParams.get('ptk_id');

        const sql = getDbClient();

        const activeSemester = await sql`
            SELECT semester_id, nama_semester FROM semester WHERE periode_aktif = '1' LIMIT 1
        `;
        const active = activeSemester.length > 0 ? activeSemester[0] : null;
        if (!active) {
            return NextResponse.json({ error: 'Semester aktif tidak ditemukan' }, { status: 500 });
        }

        const isKenaikanSemester = active.semester_id.endsWith('2');
        // semester genap sumber data: aktif bila genap, kalau ganjil -> genap tahun ajaran sebelumnya
        const kenaikanSemesterId = isKenaikanSemester
            ? active.semester_id
            : (parseInt(active.semester_id.substring(0, 4)) - 1) + '2';
        const kenaikanInfo = await sql`
            SELECT nama_semester FROM semester WHERE semester_id = ${kenaikanSemesterId} LIMIT 1
        `;
        const kenaikanSemesterName = kenaikanInfo.length > 0 ? kenaikanInfo[0].nama_semester : kenaikanSemesterId;

        const classes = await retryQuery(async () => {
            const rows = ptk_id
                ? await sql`
                SELECT rombongan_belajar_id, nm_kelas
                FROM tabel_kelas
                WHERE ptk_id = ${ptk_id}
                  AND semester_id = ${active.semester_id}
                  AND jenis_rombel = 1
                ORDER BY nm_kelas
            `
                : await sql`
                SELECT rombongan_belajar_id, nm_kelas
                FROM tabel_kelas
                WHERE semester_id = ${active.semester_id}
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
                activeSemester: { id: active.semester_id, nama: active.nama_semester },
                kenaikanSemester: { id: kenaikanSemesterId, nama: kenaikanSemesterName },
                isKenaikanSemester,
            });
        }

        // Anggota kelas terpilih pada semester aktif; status kenaikan diambil
        // per siswa dari semester genap sumber (rombel bisa berganti nama antar semester).
        const rekap = await retryQuery(async () => {
            return await sql`
                SELECT s.peserta_didik_id, s.nm_siswa, s.nis,
                       k.tingkat, k.kenaikan
                FROM tabel_anggotakelas ak
                JOIN tabel_siswa s ON s.peserta_didik_id = ak.peserta_didik_id
                LEFT JOIN tabel_kenaikan k
                    ON k.peserta_didik_id = ak.peserta_didik_id
                   AND k.semester_id = ${kenaikanSemesterId}
                WHERE ak.rombongan_belajar_id = ${rombongan_belajar_id}
                ORDER BY s.nm_siswa
            `;
        });

        return NextResponse.json({
            success: true,
            rekap,
            kenaikanSemester: { id: kenaikanSemesterId, nama: kenaikanSemesterName },
            isKenaikanSemester,
        });
    } catch (err: any) {
        console.error('Error kenaikan-kelas:', err);
        return NextResponse.json({ error: err.message || 'Gagal memuat data kenaikan' }, { status: 500 });
    }
}
