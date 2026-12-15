import { NextRequest, NextResponse } from 'next/server';
import { getDbClient } from '@/lib/db';
import { retryQuery } from '@/lib/dbRetryHelper';

/**
 * Ketuntasan & deskripsi rapor per siswa untuk satu rombel, dirinci per semester.
 * Nilai diambil lintas rombel (mapel peminatan sering diajar di rombel terpisah).
 */
export async function GET(request: NextRequest) {
  try {
    const rombongan_belajar_id = new URL(request.url).searchParams.get('rombongan_belajar_id');
    if (!rombongan_belajar_id) {
      return NextResponse.json({ error: 'rombongan_belajar_id wajib diisi' }, { status: 400 });
    }

    const sql = getDbClient();

    const semesterRows = await retryQuery(async () => {
      return await sql`
        SELECT semester_id, nama_semester, tahun_ajaran_id
        FROM semester
        ORDER BY semester_id
        LIMIT 6
      `;
    });

    const studentRows = await retryQuery(async () => {
      return await sql`
        SELECT DISTINCT s.peserta_didik_id, s.nm_siswa, s.nisn, s.nis,
               k.nm_kelas
        FROM tabel_anggotakelas ak
        JOIN tabel_siswa s ON s.peserta_didik_id = ak.peserta_didik_id
        JOIN tabel_kelas k ON k.rombongan_belajar_id = ak.rombongan_belajar_id
        WHERE ak.rombongan_belajar_id = ${rombongan_belajar_id}
        ORDER BY s.nm_siswa
      `;
    });

    const nilaiRows = await retryQuery(async () => {
      return await sql`
        SELECT ak_this.peserta_didik_id, n.semester_id,
               COUNT(DISTINCT n.mata_pelajaran_id) as mapel,
               AVG(n.nilai_peng) as rata
        FROM tabel_anggotakelas ak_this
        JOIN tabel_anggotakelas ak_any
          ON ak_any.peserta_didik_id = ak_this.peserta_didik_id
        JOIN tabel_nilaiakhir n
          ON n.anggota_rombel_id = ak_any.anggota_rombel_id
        WHERE ak_this.rombongan_belajar_id = ${rombongan_belajar_id}
        GROUP BY 1, 2
      `;
    });

    const deskripsiRows = await retryQuery(async () => {
      return await sql`
        SELECT DISTINCT ak_this.peserta_didik_id, d.semester_id
        FROM tabel_anggotakelas ak_this
        JOIN tabel_deskripsi d
          ON d.peserta_didik_id = ak_this.peserta_didik_id
        WHERE ak_this.rombongan_belajar_id = ${rombongan_belajar_id}
      `;
    });

    // Nomor semester harus mengikuti tingkat kelas, bukan urutan tabel semester:
    // kelas X mulai Smt 1, XI Smt 3, XII Smt 5 (tahun ajaran sebelumnya = 2 smt lebih awal).
    const kelasSmtRows = await retryQuery(async () => {
      return await sql`
        SELECT k.tingkat_pendidikan_id, s.tahun_ajaran_id, s.nama_semester
        FROM tabel_kelas k
        JOIN semester s ON s.semester_id = k.semester_id
        WHERE k.rombongan_belajar_id = ${rombongan_belajar_id}
        LIMIT 1
      `;
    });

    const isGanjil = (nama: string) => /ganjil/i.test(nama || '') ? 1 : 2;
    const current = kelasSmtRows[0];
    const tingkat = Number(current?.tingkat_pendidikan_id) || 10;
    const smtNow = (tingkat - 10) * 2 + isGanjil(current?.nama_semester);
    const tahunNow = Number(current?.tahun_ajaran_id) || 0;

    const slots: { label: string; semester_id: string | null; nama: string | null }[] = Array.from(
      { length: 6 },
      (_, i) => ({ label: `Smt ${i + 1}`, semester_id: null, nama: null })
    );

    semesterRows.forEach((s: any) => {
      const nomor = smtNow - 2 * (tahunNow - Number(s.tahun_ajaran_id)) - (isGanjil(current?.nama_semester) - isGanjil(s.nama_semester));
      if (nomor >= 1 && nomor <= 6) {
        slots[nomor - 1] = { label: `Smt ${nomor}`, semester_id: s.semester_id, nama: s.nama_semester };
      }
    });

    const nilaiMap: Record<string, Record<string, { rata: number; mapel: number }>> = {};
    nilaiRows.forEach((r: any) => {
      (nilaiMap[r.peserta_didik_id] ||= {})[r.semester_id] = {
        rata: Number(Number(r.rata).toFixed(1)),
        mapel: Number(r.mapel) || 0,
      };
    });

    const deskripsiMap: Record<string, Set<string>> = {};
    deskripsiRows.forEach((r: any) => {
      (deskripsiMap[r.peserta_didik_id] ||= new Set()).add(r.semester_id);
    });

    const students = studentRows.map((s: any) => ({
      peserta_didik_id: s.peserta_didik_id,
      nm_siswa: s.nm_siswa,
      nisn: s.nisn,
      nis: s.nis,
      nm_kelas: s.nm_kelas,
      nilai: nilaiMap[s.peserta_didik_id] || {},
      deskripsi: Array.from(deskripsiMap[s.peserta_didik_id] || []),
    }));

    return NextResponse.json({ success: true, slots, students });
  } catch (error) {
    console.error('Ketuntasan rapor error:', error);
    return NextResponse.json({ error: 'Gagal memuat data ketuntasan rapor' }, { status: 500 });
  }
}
