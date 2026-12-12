import { NextRequest, NextResponse } from 'next/server';
import { getDbClient } from '@/lib/db';
import { retryQuery } from '@/lib/dbRetryHelper';

/**
 * Get previous semester ID based on current ID
 * Format: YYYY1 (Odd) or YYYY2 (Even)
 */
function getPreviousSemesterId(currentId: string): string {
    const yearStr = currentId.substring(0, 4);
    const term = currentId.substring(4, 5);
    const year = parseInt(yearStr);

    if (term === '2') {
        return year + '1';
    } else {
        return (year - 1) + '2';
    }
}

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const rombongan_belajar_id = searchParams.get('rombongan_belajar_id');
        const mata_pelajaran_id = searchParams.get('mata_pelajaran_id');

        const sql = getDbClient();

        // 1. Semester aktif + sebelumnya
        const activeSemester = await sql`
            SELECT semester_id, nama_semester FROM semester WHERE periode_aktif = '1' LIMIT 1
        `;
        const activeSemesterId = activeSemester.length > 0 ? activeSemester[0].semester_id : '20261';
        const activeSemesterName = activeSemester.length > 0 ? activeSemester[0].nama_semester : 'Semester Aktif';

        const prevSemesterId = getPreviousSemesterId(activeSemesterId);
        const prevSemesterInfo = await sql`
            SELECT nama_semester FROM semester WHERE semester_id = ${prevSemesterId} LIMIT 1
        `;
        const prevSemesterName = prevSemesterInfo.length > 0
            ? prevSemesterInfo[0].nama_semester
            : `Semester Sebelumnya (${prevSemesterId})`;

        // 2. Semua kelas reguler semester aktif
        const classes = await retryQuery(async () => {
            const rows = await sql`
                SELECT rombongan_belajar_id, nm_kelas, tingkat_pendidikan_id
                FROM tabel_kelas
                WHERE semester_id = ${activeSemesterId}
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
                semesters: { current: activeSemesterName, previous: prevSemesterName },
            });
        }

        // 3. Daftar mapel semester lalu yang punya nilai untuk siswa kelas ini
        // (data sumber: nilaiakhir semester sebelumnya — bukan pembelajaran semester aktif,
        //  karena mapel seperti Kimia bisa tidak diajar/direkam di semester aktif)
        const mapel = await sql`
            SELECT DISTINCT na.mata_pelajaran_id::text AS mata_pelajaran_id,
                   coalesce(tm.nm_mapel, 'Mapel ' || na.mata_pelajaran_id) AS nama_mata_pelajaran
            FROM tabel_anggotakelas ak
            JOIN tabel_nilaiakhir na
                ON na.peserta_didik_id = ak.peserta_didik_id
               AND na.semester_id = ${prevSemesterId}
            LEFT JOIN tabel_mapel tm ON tm.mata_pelajaran_id = na.mata_pelajaran_id
            WHERE ak.rombongan_belajar_id = ${rombongan_belajar_id}
            ORDER BY nama_mata_pelajaran
        `;

        if (!mata_pelajaran_id) {
            return NextResponse.json({
                success: true,
                mapel,
                semesters: { current: activeSemesterName, previous: prevSemesterName },
            });
        }

        // 4. Rekap nilai semester lalu untuk mapel terpilih
        const rekap = await retryQuery(async () => {
            const rows = await sql`
                SELECT s.peserta_didik_id, s.nm_siswa, s.nis,
                       na.nilai_peng, na.predikat_peng,
                       na.nilai_ket, na.predikat_ket
                FROM tabel_anggotakelas ak
                JOIN tabel_siswa s ON s.peserta_didik_id = ak.peserta_didik_id
                LEFT JOIN tabel_nilaiakhir na
                    ON na.peserta_didik_id = ak.peserta_didik_id
                   AND na.semester_id = ${prevSemesterId}
                   AND na.mata_pelajaran_id::text = ${mata_pelajaran_id}
                WHERE ak.rombongan_belajar_id = ${rombongan_belajar_id}
                ORDER BY s.nm_siswa
            `;
            // Predikat tampilan: dihitung dari angka bila kolom predikat kosong (K13: 86-100 A, 71-85 B, 56-70 C, <56 D)
            const predikat = (n: number | null): string | null => {
                if (n == null) return null;
                if (n >= 86) return 'A';
                if (n >= 71) return 'B';
                if (n >= 56) return 'C';
                return 'D';
            };
            return rows.map((r: any) => ({
                ...r,
                predikat_peng: r.predikat_peng || predikat(r.nilai_peng),
                predikat_ket: r.predikat_ket || predikat(r.nilai_ket),
            }));
        });

        return NextResponse.json({
            success: true,
            rekap,
            semesters: { current: activeSemesterName, previous: prevSemesterName },
        });
    } catch (err: any) {
        console.error('Error admin rekap-nilai-lalu:', err);
        return NextResponse.json({ error: err.message || 'Gagal memuat rekap nilai' }, { status: 500 });
    }
}
