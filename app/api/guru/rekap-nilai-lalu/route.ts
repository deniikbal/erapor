import { NextRequest, NextResponse } from 'next/server';
import { getDbClient } from '@/lib/db';
import { retryQuery } from '@/lib/dbRetryHelper';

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
        const ptk_id = searchParams.get('ptk_id');
        const rombongan_belajar_id = searchParams.get('rombongan_belajar_id');

        if (!ptk_id) {
            return NextResponse.json({ error: 'PTK ID required' }, { status: 400 });
        }

        const sql = getDbClient();

        // 1. Semester aktif + semester sebelumnya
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

        // 2. Kelas yang diajar guru mapel pada semester aktif
        const classes = await retryQuery(async () => {
            const rows = await sql`
                SELECT DISTINCT k.rombongan_belajar_id, k.nm_kelas, k.tingkat_pendidikan_id
                FROM tabel_pembelajaran p
                JOIN tabel_ptk_terdaftar t ON t.ptk_terdaftar_id = p.ptk_terdaftar_id
                JOIN tabel_kelas k ON k.rombongan_belajar_id = p.rombongan_belajar_id
                WHERE t.ptk_id = ${ptk_id}
                  AND p.semester_id = ${activeSemesterId}
                  AND k.semester_id = ${activeSemesterId}
                ORDER BY k.nm_kelas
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

        // Verifikasi kelas memang diajar guru ini
        const isAuthorized = classes.some((c: any) => c.rombongan_belajar_id === rombongan_belajar_id);
        if (!isAuthorized) {
            return NextResponse.json({ error: 'Unauthorized or class not found' }, { status: 403 });
        }

        // 3. Mapel yang diajar guru di kelas ini (semester aktif)
        const mapelRows = await sql`
            SELECT DISTINCT p.mata_pelajaran_id, p.nama_mata_pelajaran
            FROM tabel_pembelajaran p
            JOIN tabel_ptk_terdaftar t ON t.ptk_terdaftar_id = p.ptk_terdaftar_id
            WHERE t.ptk_id = ${ptk_id}
              AND p.rombongan_belajar_id = ${rombongan_belajar_id}
              AND p.semester_id = ${activeSemesterId}
        `;
        const mapelIds = mapelRows.map((m: any) => m.mata_pelajaran_id);

        if (mapelIds.length === 0) {
            return NextResponse.json({ success: true, rekap: [], mapel: [], semesters: { current: activeSemesterName, previous: prevSemesterName } });
        }

        // 4. Siswa kelas terpilih (semester aktif) + nilai semester sebelumnya
        const rows = await retryQuery(async () => {
            return await sql`
                SELECT s.peserta_didik_id, s.nm_siswa, s.nis,
                       na.mata_pelajaran_id::text AS mata_pelajaran_id,
                       na.nilai_peng, na.predikat_peng,
                       na.nilai_ket, na.predikat_ket
                FROM tabel_anggotakelas ak
                JOIN tabel_siswa s ON s.peserta_didik_id = ak.peserta_didik_id
                LEFT JOIN tabel_nilaiakhir na
                    ON na.peserta_didik_id = ak.peserta_didik_id
                   AND na.semester_id = ${prevSemesterId}
                   AND na.mata_pelajaran_id::text = ANY(${mapelIds.map(String)}::text[])
                WHERE ak.rombongan_belajar_id = ${rombongan_belajar_id}
                ORDER BY s.nm_siswa
            `;
        });

        // kelompokkan per siswa, dedupe (siswa×mapel) — ambil baris pertama yang bernilai
        const namaMapel = new Map(mapelRows.map((m: any) => [String(m.mata_pelajaran_id), m.nama_mata_pelajaran]));
        // Predikat tampilan: dihitung dari angka bila kolom predikat kosong (K13: 86-100 A, 71-85 B, 56-70 C, <56 D)
        const predikat = (n: any): string | null => {
            if (n == null) return null;
            const v = Number(n);
            if (v >= 86) return 'A';
            if (v >= 71) return 'B';
            if (v >= 56) return 'C';
            return 'D';
        };
        const perSiswa = new Map<string, any>();
        const seen = new Set<string>();
        for (const r of rows as any[]) {
            if (!perSiswa.has(r.peserta_didik_id)) {
                perSiswa.set(r.peserta_didik_id, { peserta_didik_id: r.peserta_didik_id, nm_siswa: r.nm_siswa, nis: r.nis, nilai: [] });
            }
            if (r.mata_pelajaran_id == null) continue;
            const key = r.peserta_didik_id + '|' + r.mata_pelajaran_id;
            if (seen.has(key)) continue;
            seen.add(key);
            perSiswa.get(r.peserta_didik_id).nilai.push({
                mata_pelajaran_id: r.mata_pelajaran_id,
                nm_mapel: namaMapel.get(r.mata_pelajaran_id) || r.mata_pelajaran_id,
                nilai_peng: r.nilai_peng, predikat_peng: r.predikat_peng || predikat(r.nilai_peng),
                nilai_ket: r.nilai_ket, predikat_ket: r.predikat_ket || predikat(r.nilai_ket),
            });
        }
        const rekap = Array.from(perSiswa.values());

        return NextResponse.json({
            success: true,
            rekap,
            mapel: mapelRows.map((m: any) => ({ id: m.mata_pelajaran_id, nama: m.nama_mata_pelajaran })),
            semesters: { current: activeSemesterName, previous: prevSemesterName },
        });
    } catch (err: any) {
        console.error('Error rekap-nilai-lalu:', err);
        return NextResponse.json({ error: err.message || 'Gagal memuat rekap nilai' }, { status: 500 });
    }
}
