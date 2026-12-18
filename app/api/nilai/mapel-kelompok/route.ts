import { NextRequest, NextResponse } from 'next/server';
import { neon } from '@/lib/sql';

const sql = neon(process.env.DATABASE_URL!);

/**
 * Detect peminatan from class name
 */
function detectPeminatan(nm_kelas: string): string | null {
    const upper = nm_kelas.toUpperCase();

    // Check Class XII groupings first (GBIM/SBIM/EBIM)
    if (upper.includes('GBIM')) return 'GBIM';
    if (upper.includes('SBIM')) return 'SBIM';
    if (upper.includes('EBIM')) return 'EBIM';

    // Check Class XI traditional peminatan (kurikulum lama)
    if (upper.includes('IPA') || upper.includes('MIPA')) return 'MIPA';
    if (upper.includes('IPS')) return 'IPS';

    // Check kurikulum merdeka pattern (by mapel name in class)
    const mipaMapels = ['MATEMATIKA', 'BIOLOGI', 'FISIKA', 'KIMIA'];
    const ipsMapels = ['EKONOMI', 'GEOGRAFI', 'SEJARAH', 'SOSIOLOGI'];

    for (const mapel of mipaMapels) {
        if (upper.includes(mapel)) return 'MIPA';
    }

    for (const mapel of ipsMapels) {
        if (upper.includes(mapel)) return 'IPS';
    }

    return null; // Kelas X or unknown
}

const mapelPilihanByPeminatan: Record<string, string[]> = {
    MIPA: ['MATEMATIKA TINGKAT LANJUT', 'BIOLOGI', 'FISIKA', 'KIMIA'],
    IPS: ['GEOGRAFI', 'SEJARAH TINGKAT LANJUT', 'SOSIOLOGI', 'EKONOMI'],
    GBIM: ['GEOGRAFI', 'BIOLOGI', 'BAHASA INGGRIS', 'MATEMATIKA'],
    SBIM: ['SEJARAH', 'BIOLOGI', 'BAHASA INGGRIS', 'MATEMATIKA'],
    EBIM: ['EKONOMI', 'BIOLOGI', 'BAHASA INGGRIS', 'MATEMATIKA'],
};

function isMapelPilihanAllowed(nm_mapel: string | null | undefined, peminatan: string | null): boolean {
    if (!peminatan) return true;
    const daftar = mapelPilihanByPeminatan[peminatan] || [];
    const nama = (nm_mapel || '').toUpperCase();
    return daftar.some((mapel) => nama.includes(mapel));
}


export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams;
        const peserta_didik_id = searchParams.get('peserta_didik_id');
        const tingkat = searchParams.get('tingkat') || '10'; // Default kelas X
        const kurikulum_id = searchParams.get('kurikulum_id') || '10311'; // Kurikulum Merdeka
        const nmKelasParam = searchParams.get('nm_kelas');

        if (!peserta_didik_id) {
            return NextResponse.json(
                { error: 'Parameter peserta_didik_id required' },
                { status: 400 }
            );
        }

        // Ambil semester aktif
        const activeSemester = await sql`
            SELECT semester_id FROM semester WHERE periode_aktif = '1' LIMIT 1
        `;
        const activeSemesterId = activeSemester.length > 0 ? activeSemester[0].semester_id : '20251';

        // Get student's class info to detect peminatan
        const siswaKelas = await sql`
      SELECT 
        s.peserta_didik_id,
        s.nm_siswa,
        k.nm_kelas,
        k.tingkat_pendidikan_id,
        k.jurusan_id,
        k.nama_jurusan_sp
      FROM tabel_siswa s
      LEFT JOIN tabel_anggotakelas ak ON s.peserta_didik_id = ak.peserta_didik_id
      LEFT JOIN tabel_kelas k ON ak.rombongan_belajar_id = k.rombongan_belajar_id
      WHERE s.peserta_didik_id = ${peserta_didik_id}
        AND k.semester_id = ${activeSemesterId}
      LIMIT 1
    `;

        if (siswaKelas.length === 0) {
            return NextResponse.json(
                { error: 'Siswa not found or not registered in any class for the active semester' },
                { status: 404 }
            );
        }

        const siswa = siswaKelas[0];
        const kelasName = nmKelasParam || siswa.nm_kelas || '';
        const peminatan = detectPeminatan(kelasName);

        // Get mata pelajaran dengan kelompok untuk tingkat tertentu
        // Relaxing kurikulum filter to be more inclusive if needed
        const mapelData = await sql`
      SELECT 
        m.id_map_mapel,
        m.mata_pelajaran_id,
        m.nm_lokal,
        m.area_kompetensi,
        m.klp_mpl,
        m.urut_rapor,
        k.nama as nama_kelompok,
        k.jns_klp
      FROM tabel_map_mapelk2013 m
      LEFT JOIN ref_klp_mapel k ON m.klp_mpl = k.klp_id AND k.jenjang = 'SMA'
      WHERE m.tingkat_pendidikan_id = ${tingkat}
      ORDER BY m.klp_mpl, m.urut_rapor
    `;
        
        // Group by kelompok
        const kelompokMap = new Map();

        mapelData.forEach((mapel) => {
            const klpId = Number(mapel.klp_mpl);
            if (klpId === 2 && !isMapelPilihanAllowed(mapel.nm_lokal, peminatan)) {
                return;
            }
            let kelompokName = '';

            if (klpId === 1) {
                kelompokName = 'Mata Pelajaran Wajib';
            } else if (klpId === 2) {
                kelompokName = 'Mata Pelajaran Pilihan';
            } else if (klpId === 6) {
                kelompokName = 'Muatan Lokal';
            } else {
                kelompokName = mapel.nama_kelompok || 'Lainnya';
            }

            if (!kelompokMap.has(klpId)) {
                kelompokMap.set(klpId, {
                    klp_id: klpId,
                    nama_kelompok: kelompokName,
                    mapels: []
                });
            }

            kelompokMap.get(klpId).mapels.push({
                id_map_mapel: mapel.id_map_mapel,
                mata_pelajaran_id: mapel.mata_pelajaran_id,
                nm_lokal: mapel.nm_lokal,
                area_kompetensi: mapel.area_kompetensi,
                klp_mpl: mapel.klp_mpl,
                urut_rapor: mapel.urut_rapor,
                nilai_akhir: null,
                capaian_kompetensi: null
            });
        });


        const kelompokData = Array.from(kelompokMap.values());

        // Fetch nilai akhir from tabel_nilaiakhir (Simpler query to be more inclusive)
        const nilaiAkhir = await sql`
      SELECT DISTINCT ON (n.mata_pelajaran_id)
        n.mata_pelajaran_id,
        n.nilai_peng,
        n.nilai_ket,
        n.predikat_peng,
        n.predikat_ket
      FROM tabel_nilaiakhir n
      JOIN tabel_anggotakelas ak ON n.anggota_rombel_id = ak.anggota_rombel_id
      WHERE ak.peserta_didik_id = ${peserta_didik_id}
        AND n.semester_id = ${activeSemesterId}
      ORDER BY n.mata_pelajaran_id, n.nilai_peng DESC NULLS LAST
    `;

        // Fetch capaian kompetensi from tabel_deskripsi
        const deskripsi = await sql`
      SELECT 
        d.mata_pelajaran_id,
        d.deskripsi_peng_m,
        d.deskripsi_ket_m
      FROM tabel_deskripsi d
      WHERE d.peserta_didik_id = ${peserta_didik_id}
        AND d.semester_id = ${activeSemesterId}
    `;

        // Create maps for quick lookup
        const nilaiMap = new Map();
        nilaiAkhir.forEach(n => {
            nilaiMap.set(n.mata_pelajaran_id, {
                nilai_peng: n.nilai_peng,
                nilai_ket: n.nilai_ket,
                predikat_peng: n.predikat_peng,
                predikat_ket: n.predikat_ket
            });
        });

        const deskripsiMap = new Map();
        deskripsi.forEach(d => {
            const capaianParts = [];
            if (d.deskripsi_peng_m) capaianParts.push(d.deskripsi_peng_m);
            if (d.deskripsi_ket_m) capaianParts.push(d.deskripsi_ket_m);
            const combinedCapaian = capaianParts.join('\n');
            deskripsiMap.set(d.mata_pelajaran_id, combinedCapaian);
        });

        // Merge nilai and deskripsi into mapel data
        kelompokData.forEach(kelompok => {
            kelompok.mapels.forEach((mapel: any) => {
                const nilai = nilaiMap.get(mapel.mata_pelajaran_id);
                const capaian = deskripsiMap.get(mapel.mata_pelajaran_id);

                if (nilai) {
                    mapel.nilai_akhir = parseFloat(nilai.nilai_peng) || 0;
                }

                if (capaian) {
                    mapel.capaian_kompetensi = capaian;
                }
            });

            // Filter out mapel without nilai (only show mapel that have grades)
            kelompok.mapels = kelompok.mapels.filter((mapel: any) => mapel.nilai_akhir !== null && mapel.nilai_akhir !== 0);
        });

        // Filter out groups that ended up with 0 subjects
        const finalKelompokData = kelompokData.filter(k => k.mapels.length > 0);

        // Calculate total mapel after filtering
        const totalMapel = finalKelompokData.reduce((sum, k) => sum + k.mapels.length, 0);

        // Fetch kokurikuler deskripsi
        const kokurikuler = await sql`
            SELECT deskripsi
            FROM tabel_deskripsikurikuler
            WHERE peserta_didik_id = ${peserta_didik_id}
              AND semester_id = ${activeSemesterId}
            LIMIT 1
        `;

        const kokurikulerDeskripsi = kokurikuler.length > 0 ? kokurikuler[0].deskripsi : null;

        // Fetch ekstrakurikuler data (dedupe: satu siswa bisa punya >1 baris untuk ekskul yang sama)
        const ekstrakurikuler = await sql`
            SELECT nama_ekstra, nilai_ekstra, deskripsi
            FROM (
                SELECT DISTINCT ON (ne.id_ekskul_baru)
                    re.nm_ekskul as nama_ekstra,
                    ne.nilai_ekstra,
                    ne.deskripsi
                FROM tabel_nilai_ekstra ne
                LEFT JOIN refekstra_kurikuler re ON ne.id_ekskul_baru = re.id_ekskul
                WHERE ne.peserta_didik_id = ${peserta_didik_id}
                  AND ne.semester_id = ${activeSemesterId}
                  AND ne.deskripsi IS NOT NULL
                ORDER BY ne.id_ekskul_baru, ne.kd_nilai_ekstra
            ) AS unik
            ORDER BY nama_ekstra
        `;

        const ekstraList = ekstrakurikuler.map(ek => ({
            nama_ekstra: ek.nama_ekstra || 'N/A',
            nilai_ekstra: ek.nilai_ekstra || '-',
            deskripsi: ek.deskripsi || '-'
        }));

        return NextResponse.json({
            success: true,
            peserta_didik_id,
            nama_siswa: siswa.nm_siswa,
            nm_kelas: kelasName,
            peminatan: peminatan || 'Belum ada peminatan (Kelas X)',
            tingkat,
            total_kelompok: finalKelompokData.length,
            total_mapel: totalMapel,
            kelompok: finalKelompokData,
            kokurikuler: kokurikulerDeskripsi,
            ekstrakurikuler: ekstraList
        });

    } catch (error) {
        console.error('Error fetching nilai data:', error);
        return NextResponse.json(
            { error: 'Failed to fetch nilai data', details: error instanceof Error ? error.message : 'Unknown error' },
            { status: 500 }
        );
    }
}
