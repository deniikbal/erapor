'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import type { Siswa, User } from '@/lib/db';
import { Loader2, Download, DownloadCloud, AlertCircle, ChevronLeft, ChevronRight, ClipboardList } from 'lucide-react';
import { toast } from 'sonner';
import { getCurrentUser } from '@/lib/auth-client';
import { preloadPdfGenerator, usePdfGeneratorPreload } from '@/hooks/usePdfGenerator';
import { clearFontState } from '@/lib/pdf/optimizedFontLoader';
import { formatNamaDenganGelar } from '@/lib/pdf/nameFormatter';

const ITEMS_PER_PAGE = 10;

export default function NilaiRaporPage() {
    // Warm up jspdf + lib/pdf/* modules + DejaVu fonts as soon as the page mounts
    // so the first "Cetak PDF" click has no 2-4s import cost.
    usePdfGeneratorPreload();
    const [siswaList, setSiswaList] = useState<Siswa[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [activeSemester, setActiveSemester] = useState<any>(null);
    const [generatingPdf, setGeneratingPdf] = useState<string | null>(null);
    const [generatingBulk, setGeneratingBulk] = useState(false);
    const [generatingSerahTerima, setGeneratingSerahTerima] = useState(false);
    const [bulkProgress, setBulkProgress] = useState({ current: 0, total: 0, currentStudent: '' });

    // Margin settings state
    const [marginSettings, setMarginSettings] = useState({
        margin_top: 20,
        margin_bottom: 20,
        margin_left: 20,
        margin_right: 20,
        ttd_layout: 'classic'
    });
    const [savingMargin, setSavingMargin] = useState(false);

    // Modal and class selection state
    const [showClassModal, setShowClassModal] = useState(false);
    const [availableClasses, setAvailableClasses] = useState<any[]>([]);
    const [selectedClass, setSelectedClass] = useState<string>('');

    // Pagination state
    const [currentPage, setCurrentPage] = useState(1);

    // Pagination calculations
    const indexOfLastItem = currentPage * ITEMS_PER_PAGE;
    const indexOfFirstItem = indexOfLastItem - ITEMS_PER_PAGE;
    const currentItems = siswaList.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(siswaList.length / ITEMS_PER_PAGE);

    const paginate = (pageNumber: number) => setCurrentPage(pageNumber);
    const nextPage = () => setCurrentPage(prev => Math.min(prev + 1, totalPages));
    const prevPage = () => setCurrentPage(prev => Math.max(prev - 1, 1));

    const initUser = async () => {
        setLoading(true);
        setError('');
        const user = await getCurrentUser();
        if (!user) {
            setError('Sesi login tidak ditemukan. Masuk kembali untuk melanjutkan.');
            setLoading(false);
            return;
        }

        if (user.level !== 'Guru') {
            setError('Halaman ini hanya untuk guru. Masuk dengan akun guru.');
            setLoading(false);
            return;
        }

        if (!user.ptk_id) {
            setError('Data guru Anda belum lengkap. Hubungi administrator sekolah.');
            setLoading(false);
            return;
        }

        setCurrentUser(user);

        // Fetch active semester
        try {
            const semRes = await fetch('/api/semester/active');
            const semData = await semRes.json();
            if (semRes.ok && semData.data) {
                setActiveSemester(semData.data);
            }
        } catch (err) {
            console.error('Error fetching active semester:', err);
        }

        fetchSiswa(user.ptk_id);
        fetchMarginSettings(user.ptk_id);
        fetchAvailableClasses(user.ptk_id);
    };

    useEffect(() => {
        initUser();
    }, []);

    const fetchAvailableClasses = async (ptk_id: string) => {
        try {
            const response = await fetch('/api/kelas');
            const data = await response.json();

            if (response.ok && data.kelas) {
                // Filter classes where this teacher is wali kelas AND jenis_rombel is '1' or '9' (string)
                const teacherClasses = data.kelas.filter((k: any) =>
                    k.ptk_id === ptk_id && (k.jenis_rombel === '1' || k.jenis_rombel === '9')
                );
                setAvailableClasses(teacherClasses);

                // Set first class as default selection if available
                if (teacherClasses.length > 0) {
                    setSelectedClass(teacherClasses[0].rombongan_belajar_id);
                }
            }
        } catch (err) {
            console.error('Error fetching classes:', err);
        }
    };

    const fetchSiswa = async (ptk_id: string) => {
        try {
            const response = await fetch(`/api/siswa/by-wali-kelas?ptk_id=${ptk_id}`);
            const data = await response.json();

            if (!response.ok || data.error) {
                setError(data.error || 'Data siswa gagal dimuat. Periksa koneksi lalu coba lagi.');
                return;
            }

            setSiswaList(data.siswa || []);
        } catch (err) {
            setError('Data siswa gagal dimuat. Periksa koneksi lalu coba lagi.');
        } finally {
            setLoading(false);
        }
    };

    const fetchMarginSettings = async (ptk_id: string) => {
        try {
            const response = await fetch(`/api/margin-settings?ptk_id=${ptk_id}`);
            const data = await response.json();

            if (response.ok && data.data) {
                setMarginSettings({
                    margin_top: Number(data.data.margin_top) || 20,
                    margin_bottom: Number(data.data.margin_bottom) || 20,
                    margin_left: Number(data.data.margin_left) || 20,
                    margin_right: Number(data.data.margin_right) || 20,
                    ttd_layout: data.data.ttd_layout || 'classic'
                });
            }
        } catch (err) {
            console.error('Error fetching margin settings:', err);
        }
    };

    const handleSaveMargin = async () => {
        if (!currentUser?.ptk_id) return;

        setSavingMargin(true);
        try {
            const response = await fetch('/api/margin-settings', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    ptk_id: currentUser.ptk_id,
                    ...marginSettings
                }),
            });

            const data = await response.json();

            if (!response.ok || data.error) {
                toast.error(data.error || 'Gagal menyimpan pengaturan margin');
                return;
            }

            toast.success('Pengaturan margin berhasil disimpan');
        } catch (err) {
            toast.error('Terjadi kesalahan saat menyimpan pengaturan');
        } finally {
            setSavingMargin(false);
        }
    };

    const handleGeneratePDF = async (siswa: Siswa) => {
        setGeneratingPdf(siswa.peserta_didik_id);

        try {
            toast.info('Menyiapkan data rapor...');

            // 1. Reuse preloaded modules instead of re-importing every click.
            const {
                jsPDF,
                loadDejaVuFonts,
                generateNilaiRaporHeader,
                getFaseByTingkat,
                generateNilaiRaporTable,
                generateKokurikulerTable,
                generateEkstrakurikulerTable,
                generateKetidakhadiranTable,
                generateCatatanWaliTable,
                generateKeteranganKelulusanTable,
                generateTanggapanOrtuTable,
                generateSignatureSection,
                generateNilaiRaporFooter,
                generateStudentHeaderInfo,
            } = await preloadPdfGenerator();

            // 2. Batch all data fetching at once
            const [
                sekolahRes,
                mapelRes,
                kehadiranRes,
                catatanWaliRes,
                kenaikanRes,
                tanggalRaporRes,
                kelasRes,
                guruRes
            ] = await Promise.all([
                fetch('/api/sekolah'),
                fetch(`/api/nilai/mapel-kelompok?peserta_didik_id=${siswa.peserta_didik_id}&tingkat=${siswa.tingkat_pendidikan_id || '10'}&nm_kelas=${encodeURIComponent(siswa.nm_kelas || '')}`),
                fetch(`/api/kehadiran?peserta_didik_id=${siswa.peserta_didik_id}`),
                fetch(`/api/catatan-wali?peserta_didik_id=${siswa.peserta_didik_id}${activeSemester?.semester_id ? `&semester_id=${activeSemester.semester_id}` : ''}`),
                fetch(`/api/kenaikan?peserta_didik_id=${siswa.peserta_didik_id}${activeSemester?.semester_id ? `&semester_id=${activeSemester.semester_id}` : ''}`),
                fetch('/api/tanggalrapor'),
                fetch('/api/kelas'),
                fetch('/api/guru')
            ]);

            const [
                sekolahData,
                mapelData,
                kehadiranData,
                catatanWaliData,
                kenaikanData,
                tanggalRaporData,
                walasData,
                guruData
            ] = await Promise.all([
                sekolahRes.json(),
                mapelRes.json(),
                kehadiranRes.json(),
                catatanWaliRes.json(),
                kenaikanRes.json(),
                tanggalRaporRes.json(),
                kelasRes.json(),
                guruRes.json()
            ]);

            if (!sekolahRes.ok || sekolahData.error) throw new Error('Gagal mengambil data sekolah');
            if (!mapelRes.ok || !mapelData.success) {
                throw new Error('Gagal mengambil data mata pelajaran');
            }

            toast.info('Memasukkan data ke PDF...');

            // 3. Create PDF and Construction (Mostly synchronous calculation)
            const doc = new jsPDF({
                compress: true,
                putOnlyUsedFonts: true,
                floatPrecision: 2
            });

            await loadDejaVuFonts(doc);

            const fase = siswa.tingkat_pendidikan_id ? getFaseByTingkat(siswa.tingkat_pendidikan_id) : 'E';
            
            // Header Info
            const headerInfo = {
                student: {
                    nm_siswa: siswa.nm_siswa,
                    nis: siswa.nis,
                    nisn: siswa.nisn,
                    nm_kelas: siswa.nm_kelas
                },
                school: {
                    nama: sekolahData.sekolah?.nama || 'SMAN 1 BANTARUJEG',
                    alamat: sekolahData.sekolah?.alamat || 'Jl. Siliwangi No. 119 Bantarujeg'
                },
                semester: {
                    nama_semester: activeSemester?.nama || '2025/2026 Ganjil',
                    tahun_ajaran_id: activeSemester?.tahun_ajaran_id || '2025',
                    semester: activeSemester?.semester
                },
                kelas: siswa.nm_kelas || '-',
                fase: fase
            };

            let yAfterHeader = await generateNilaiRaporHeader(doc, headerInfo, marginSettings);

            let yAfterTable = await generateNilaiRaporTable(doc, yAfterHeader, mapelData.kelompok, marginSettings);

            // Kokurikuler (selalu dirender sebagai template meski data kosong)
            {
                yAfterTable += 5;
                yAfterTable = await generateKokurikulerTable(doc, yAfterTable, mapelData.kokurikuler || '', marginSettings);
            }

            // Ekstrakurikuler
            if (mapelData.ekstrakurikuler && mapelData.ekstrakurikuler.length > 0) {
                yAfterTable += 5;
                yAfterTable = await generateEkstrakurikulerTable(doc, yAfterTable, mapelData.ekstrakurikuler, marginSettings);
            }

            // Kehadiran & Catatan (Side by side)
            if (kehadiranRes.ok && kehadiranData) {
                yAfterTable += 5;
                const pageHeight = doc.internal.pageSize.getHeight();
                if (yAfterTable + 27 > pageHeight - marginSettings.margin_bottom) {
                    doc.addPage();
                    yAfterTable = marginSettings.margin_top + 21;
                }
                const tablesStartY = yAfterTable;
                const kehadiranEndY = await generateKetidakhadiranTable(doc, tablesStartY, kehadiranData, marginSettings);
                const catatanWaliX = marginSettings.margin_left + 53 + 5;
                const catatanWaliEndY = await generateCatatanWaliTable(doc, tablesStartY, catatanWaliX, catatanWaliRes.ok ? catatanWaliData : null, marginSettings);
                yAfterTable = Math.max(kehadiranEndY, catatanWaliEndY);
            }

            // Keterangan Kelulusan (Hanya tampil di Semester Genap / Semester 2)
            if (activeSemester?.semester === '2' || activeSemester?.semester === 2) {
                yAfterTable += 5;
                yAfterTable = await generateKeteranganKelulusanTable(doc, yAfterTable, kenaikanData, marginSettings, siswa.tingkat_pendidikan_id);
            }

            // Tanggapan Ortu
            yAfterTable += 3;
            yAfterTable = await generateTanggapanOrtuTable(doc, yAfterTable, marginSettings);

            // Signatures
            // Lookup via pre-built maps (O(1) instead of Array.find). For single
            // siswa the benefit is small, but we use the same helpers as bulk mode
            // so behavior stays consistent.
            const kelasByName = new Map<string, any>();
            for (const k of walasData.kelas || []) {
                if (k?.nm_kelas) kelasByName.set(k.nm_kelas, k);
            }
            const guruByPtk = new Map<string, any>();
            for (const g of guruData.guru || []) {
                if (g?.ptk_id) guruByPtk.set(g.ptk_id, g);
            }
            const studentClass = siswa.nm_kelas ? kelasByName.get(siswa.nm_kelas) : undefined;
            let namaWaliKelasWithGelar = studentClass?.nama_wali_kelas || currentUser?.nama || 'Wali Kelas';
            if (studentClass?.ptk_id) {
                const guruInfo = guruByPtk.get(studentClass.ptk_id);
                if (guruInfo) {
                    namaWaliKelasWithGelar = formatNamaDenganGelar(
                        guruInfo.nama ?? studentClass.nama_wali_kelas ?? currentUser?.nama ?? 'Wali Kelas',
                        guruInfo.gelar_depan,
                        guruInfo.gelar_belakang
                    );
                } else if (studentClass?.gelar_depan || studentClass?.gelar_belakang) {
                    namaWaliKelasWithGelar = formatNamaDenganGelar(
                        studentClass.nama_wali_kelas ?? currentUser?.nama ?? 'Wali Kelas',
                        studentClass.gelar_depan,
                        studentClass.gelar_belakang
                    );
                }
            }

            const formatTanggalIndonesia = (isoDate: string): string => {
                const date = new Date(isoDate);
                const bulanIndonesia = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
                return `${date.getDate()} ${bulanIndonesia[date.getMonth()]} ${date.getFullYear()}`;
            };

            const tanggalRaw = tanggalRaporData.data?.[0]?.tanggal;
            const signatureData = {
                tempat: tanggalRaporData.data?.[0]?.tempat_ttd || 'Bantarujeg',
                tanggal: tanggalRaw ? formatTanggalIndonesia(tanggalRaw) : '22 Desember 2025',
                namaWaliKelas: namaWaliKelasWithGelar,
                nipWaliKelas: studentClass?.nip_wali_kelas ? `NIP ${studentClass.nip_wali_kelas}` : '',
                namaKepalaSekolah: sekolahData.sekolah?.nm_kepsek || 'Kepala Sekolah',
                nipKepalaSekolah: sekolahData.sekolah?.nip_kepsek ? `NIP ${sekolahData.sekolah.nip_kepsek}` : '',
                statusKepsek: tanggalRaporData.data?.[0]?.status_kepsek || 'Kepala Sekolah',
                namaSekolah: sekolahData.sekolah?.nama,
                layout: marginSettings.ttd_layout || 'classic'
            };

            yAfterTable += 5;
            yAfterTable = await generateSignatureSection(doc, yAfterTable, signatureData, marginSettings);

            // Finalizing headers/footers
            const totalPages = doc.getNumberOfPages();

            const studentHeaderInfo = {
                nm_siswa: siswa.nm_siswa,
                nm_kelas: siswa.nm_kelas || '-',
                nis: siswa.nis || '-',
                nisn: siswa.nisn || '-',
                fase: fase,
                nama_sekolah: headerInfo.school.nama,
                alamat_sekolah: headerInfo.school.alamat,
                semester: headerInfo.semester.semester || (headerInfo.semester.nama_semester.includes('Ganjil') ? '1' : '2'),
                tahun_ajaran: `${headerInfo.semester.tahun_ajaran_id}/${parseInt(headerInfo.semester.tahun_ajaran_id) + 1}`
            };

            for (let i = 1; i <= totalPages; i++) {
                doc.setPage(i);
                if (i > 1) await generateStudentHeaderInfo(doc, marginSettings.margin_top, studentHeaderInfo, marginSettings);
                generateNilaiRaporFooter(doc, {
                    nm_kelas: siswa.nm_kelas || '-',
                    nm_siswa: siswa.nm_siswa,
                    nis: siswa.nis || '-',
                    pageNumber: i
                }, marginSettings);
            }

            // 4. Save/Download (Robust Blob Method)
            const sanitizedName = siswa.nm_siswa.replace(/[/\\?%*:|"<>]/g, '-').replace(/\s+/g, '_');
            const fileName = `Nilai_Rapor_${sanitizedName}.pdf`;

            try {
                const blob = doc.output('blob');
                const url = URL.createObjectURL(blob);

                // Preview dulu di tab baru; browser menyediakan unduh/cetak dari viewer
                const win = window.open(url, '_blank');
                if (!win) {
                    const link = document.createElement('a');
                    link.href = url;
                    link.download = fileName;
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                }

                // Keep URL alive for 1 minute for manual access if needed
                setTimeout(() => {
                    URL.revokeObjectURL(url);
                }, 60000);

                toast.success(`Preview PDF ${siswa.nm_siswa} dibuka di tab baru`);
            } catch (saveErr) {
                console.error('Error saving PDF:', saveErr);
                doc.save(fileName);
                toast.success(`PDF Nilai Rapor untuk ${siswa.nm_siswa} berhasil dibuat`);
            }
        } catch (err) {
            const errMsg = err instanceof Error ? err.message : String(err);
            console.error('Error generating PDF:', err);
            toast.error('Gagal generate PDF: ' + errMsg);
        } finally {
            setGeneratingPdf(null);
        }
    };

    const handleOpenBulkModal = () => {
        if (availableClasses.length === 0) {
            toast.error('Tidak ada kelas yang tersedia');
            return;
        }
        setShowClassModal(true);
    };

    const handleGenerateBulkPDFs = async () => {
        setShowClassModal(false);
        const selectedClassData = availableClasses.find(k => k.rombongan_belajar_id === selectedClass);
        const filteredSiswa = siswaList.filter(s => s.nm_kelas === selectedClassData?.nm_kelas);

        if (filteredSiswa.length === 0) {
            toast.error('Tidak ada siswa di kelas yang dipilih');
            return;
        }

        setGeneratingBulk(true);
        setBulkProgress({ current: 0, total: filteredSiswa.length, currentStudent: '' });

        try {
            toast.info('Menyiapkan generator PDF massal...');

            // 1. Reuse preloaded modules instead of re-importing every bulk run.
            const {
                jsPDF,
                loadDejaVuFonts,
                generateNilaiRaporHeader,
                getFaseByTingkat,
                generateNilaiRaporTable,
                generateKokurikulerTable,
                generateEkstrakurikulerTable,
                generateKetidakhadiranTable,
                generateCatatanWaliTable,
                generateKeteranganKelulusanTable,
                generateTanggapanOrtuTable,
                generateSignatureSection,
                generateNilaiRaporFooter,
                generateStudentHeaderInfo,
                fetchWithRetry,
            } = await preloadPdfGenerator();

            // 2. Batch Static Data Fetch once for all students
            const [sekolahRes, tanggalRaporRes, guruRes, kelasRes] = await Promise.all([
                fetch('/api/sekolah'),
                fetch('/api/tanggalrapor'),
                fetch('/api/guru'),
                fetch('/api/kelas')
            ]);

            const sekolahData = await sekolahRes.json();
            const tanggalRaporData = await tanggalRaporRes.json();
            const guruData = await guruRes.json();
            const kelasData = await kelasRes.json();

            if (!sekolahRes.ok || sekolahData.error) throw new Error('Gagal mengambil data sekolah');

            // 3. Initialize PDF
            const doc = new jsPDF({
                compress: true,
                floatPrecision: 2
            });

            await loadDejaVuFonts(doc);
            let isFirstStudent = true;
            const failedStudents: { name: string; error: string }[] = [];

            // === OPTIMASI #8: Hoist lookup map guru & kelas SEBELUM loop siswa.
            // Sebelumnya: O(N x M) Array.find() per siswa; sekarang O(N + M) Map lookup.
            const kelasByName = new Map<string, any>();
            for (const k of kelasData.kelas || []) {
                if (k?.nm_kelas) kelasByName.set(k.nm_kelas, k);
            }
            const guruByPtk = new Map<string, any>();
            for (const g of guruData.guru || []) {
                if (g?.ptk_id) guruByPtk.set(g.ptk_id, g);
            }

            // === BATCH FETCH: ambil data nilai/kehadiran/catatan/kenaikan untuk SEMUA siswa
            // dalam 1 request (optimasi utama: dari 4N request menjadi 1 request).
            let studentDataMap: Record<string, any> = {};
            let batchFallbackMode = false;
            try {
                const batchRes = await fetchWithRetry('/api/nilai/mapel-kelompok-batch', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        students: filteredSiswa.map(s => ({
                            peserta_didik_id: s.peserta_didik_id,
                            tingkat: s.tingkat_pendidikan_id || '10',
                            nm_kelas: s.nm_kelas || '',
                        })),
                        semester_id: activeSemester?.semester_id,
                    }),
                }, 3, 1000);

                if (batchRes.ok) {
                    const batchData = await batchRes.json();
                    studentDataMap = batchData.students || {};
                } else {
                    batchFallbackMode = true;
                }
            } catch (batchErr) {
                batchFallbackMode = true;
            }

            // 4. Loop through filtered students
            for (let studentIndex = 0; studentIndex < filteredSiswa.length; studentIndex++) {
                const siswa = filteredSiswa[studentIndex];

                try {
                    setBulkProgress({
                        current: studentIndex + 1,
                        total: filteredSiswa.length,
                        currentStudent: siswa.nm_siswa
                    });

                    if (studentIndex === 0 || studentIndex === filteredSiswa.length - 1 || (studentIndex + 1) % 5 === 0) {
                        toast.info(`Memproses: ${siswa.nm_siswa} (${studentIndex + 1}/${filteredSiswa.length})`);
                    }

                    if (!isFirstStudent) {
                        doc.addPage();
                        clearFontState(doc);
                    }
                    isFirstStudent = false;

                    const studentStartPage = doc.getNumberOfPages();
                    const fase = siswa.tingkat_pendidikan_id ? getFaseByTingkat(siswa.tingkat_pendidikan_id) : 'E';

                    // === DATA LOOKUP ===
                    // Mode batch: ambil dari map yang sudah di-fetch sebelum loop (no network call).
                    // Mode fallback: fetch per-siswa seperti versi lama (jaga-jaga jika batch endpoint bermasalah).
                    let mapelData: any, kehadiranData: any, catatanWaliData: any, kenaikanData: any;
                    let catatanWaliOk = true;

                    if (!batchFallbackMode) {
                        const studentData = studentDataMap[siswa.peserta_didik_id] || {};
                        const mapel = studentData.mapel || {};
                        mapelData = {
                            kelompok: mapel.kelompok || [],
                            kokurikuler: mapel.kokurikuler ?? null,
                            ekstrakurikuler: mapel.ekstrakurikuler || [],
                        };
                        kehadiranData = studentData.kehadiran || { peserta_didik_id: siswa.peserta_didik_id, sakit: 0, izin: 0, alpha: 0 };
                        catatanWaliData = studentData.catatan_wali || { peserta_didik_id: siswa.peserta_didik_id, deskripsi: '-' };
                        kenaikanData = studentData.kenaikan || { kenaikan: null, tingkat: null };
                    } else {
                        const [mapelRes, kehadiranRes, catatanWaliRes, kenaikanRes] = await Promise.all([
                            fetchWithRetry(`/api/nilai/mapel-kelompok?peserta_didik_id=${siswa.peserta_didik_id}&tingkat=${siswa.tingkat_pendidikan_id || '10'}&nm_kelas=${encodeURIComponent(siswa.nm_kelas || '')}`, undefined, 3, 1000),
                            fetchWithRetry(`/api/kehadiran?peserta_didik_id=${siswa.peserta_didik_id}`, undefined, 3, 1000),
                            fetchWithRetry(`/api/catatan-wali?peserta_didik_id=${siswa.peserta_didik_id}&semester_id=${activeSemester?.semester_id}`, undefined, 3, 1000),
                            fetchWithRetry(`/api/kenaikan?peserta_didik_id=${siswa.peserta_didik_id}&semester_id=${activeSemester?.semester_id}`, undefined, 3, 1000)
                        ]);
                        if (!mapelRes.ok) throw new Error(`Gagal mengambil data mata pelajaran`);
                        [mapelData, kehadiranData, catatanWaliData, kenaikanData] = await Promise.all([
                            mapelRes.json(),
                            kehadiranRes.json(),
                            catatanWaliRes.json(),
                            kenaikanRes.json()
                        ]);
                        catatanWaliOk = catatanWaliRes.ok;
                    }

                    // Generate Rapor Content
                    const headerInfo = {
                        student: { nm_siswa: siswa.nm_siswa, nis: siswa.nis, nisn: siswa.nisn, nm_kelas: siswa.nm_kelas },
                        school: { nama: sekolahData.sekolah?.nama || 'SMAN 1 BANTARUJEG', alamat: sekolahData.sekolah?.alamat || 'Jl. Siliwangi No. 119 Bantarujeg' },
                        semester: { 
                            nama_semester: activeSemester?.nama || '2025/2026 Ganjil', 
                            tahun_ajaran_id: activeSemester?.tahun_ajaran_id || '2025',
                            semester: activeSemester?.semester
                        },
                        kelas: siswa.nm_kelas || '-',
                        fase: fase
                    };

                    let yPos = await generateNilaiRaporHeader(doc, headerInfo, marginSettings);
                    yPos = await generateNilaiRaporTable(doc, yPos, mapelData.kelompok, marginSettings);

                    // Kokurikuler (selalu dirender sebagai template meski data kosong)
                    {
                        yPos += 5;
                        yPos = await generateKokurikulerTable(doc, yPos, mapelData.kokurikuler || '', marginSettings);
                    }

                    if (mapelData.ekstrakurikuler?.length > 0) {
                        yPos += 5;
                        yPos = await generateEkstrakurikulerTable(doc, yPos, mapelData.ekstrakurikuler, marginSettings);
                    }

                    if (kehadiranData) {
                        yPos += 5;
                        if (yPos + 27 > doc.internal.pageSize.getHeight() - marginSettings.margin_bottom) {
                            doc.addPage();
                            yPos = marginSettings.margin_top + 21;
                        }
                        const tableStartAt = yPos;
                        const kEndY = await generateKetidakhadiranTable(doc, tableStartAt, kehadiranData, marginSettings);
                        const cWaliX = marginSettings.margin_left + 53 + 5;
                        const cEndY = await generateCatatanWaliTable(doc, tableStartAt, cWaliX, catatanWaliOk ? catatanWaliData : null, marginSettings);
                        yPos = Math.max(kEndY, cEndY);
                    }

                    // Keterangan Kelulusan (Hanya tampil di Semester Genap / Semester 2)
                    if (activeSemester?.semester === '2' || activeSemester?.semester === 2) {
                        yPos += 5;
                        yPos = await generateKeteranganKelulusanTable(doc, yPos, kenaikanData, marginSettings, siswa.tingkat_pendidikan_id);
                    }

                    yPos += 3;
                    yPos = await generateTanggapanOrtuTable(doc, yPos, marginSettings);

                    // Signature for student (lookup via pre-built map, O(1) instead of Array.find)
                    const studentClass = siswa.nm_kelas ? kelasByName.get(siswa.nm_kelas) : undefined;
                    let namaWaliKelas = studentClass?.nama_wali_kelas || currentUser?.nama || 'Wali Kelas';
                    if (studentClass?.ptk_id) {
                        const guruInfo = guruByPtk.get(studentClass.ptk_id);
                        if (guruInfo) {
                            namaWaliKelas = formatNamaDenganGelar(
                                guruInfo.nama ?? studentClass.nama_wali_kelas ?? currentUser?.nama ?? 'Wali Kelas',
                                guruInfo.gelar_depan,
                                guruInfo.gelar_belakang
                            );
                        } else if (studentClass?.gelar_depan || studentClass?.gelar_belakang) {
                            namaWaliKelas = formatNamaDenganGelar(
                                studentClass.nama_wali_kelas ?? currentUser?.nama ?? 'Wali Kelas',
                                studentClass.gelar_depan,
                                studentClass.gelar_belakang
                            );
                        }
                    }

                    const formatTgl = (iso: string) => {
                        const d = new Date(iso);
                        const b = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
                        return `${d.getDate()} ${b[d.getMonth()]} ${d.getFullYear()}`;
                    };

                    const tglRaw = tanggalRaporData.data?.[0]?.tanggal;
                    const signature = {
                        tempat: tanggalRaporData.data?.[0]?.tempat_ttd || 'Bantarujeg',
                        tanggal: tglRaw ? formatTgl(tglRaw) : '22 Desember 2025',
                        namaWaliKelas: namaWaliKelas,
                        nipWaliKelas: studentClass?.nip_wali_kelas ? `NIP ${studentClass.nip_wali_kelas}` : '',
                        namaKepalaSekolah: sekolahData.sekolah?.nm_kepsek || 'Kepala Sekolah',
                        nipKepalaSekolah: sekolahData.sekolah?.nip_kepsek ? `NIP ${sekolahData.sekolah.nip_kepsek}` : '',
                        statusKepsek: tanggalRaporData.data?.[0]?.status_kepsek || 'Kepala Sekolah',
                namaSekolah: sekolahData.sekolah?.nama,
                        layout: marginSettings.ttd_layout || 'classic'
                    };

                    yPos += 5;
                    await generateSignatureSection(doc, yPos, signature, marginSettings);

                    // Student Header and Footer for each page
                    const studentEndPage = doc.getNumberOfPages();
                    const sHeader = {
                        nm_siswa: siswa.nm_siswa, nm_kelas: siswa.nm_kelas || '-', nis: siswa.nis || '-', nisn: siswa.nisn || '-', fase,
                        nama_sekolah: headerInfo.school.nama, alamat_sekolah: headerInfo.school.alamat,
                        semester: headerInfo.semester.semester || (headerInfo.semester.nama_semester.includes('Ganjil') ? '1' : '2'),
                        tahun_ajaran: `${headerInfo.semester.tahun_ajaran_id}/${parseInt(headerInfo.semester.tahun_ajaran_id) + 1}`
                    };

                    let pageNum = 1;
                    for (let pIdx = studentStartPage; pIdx <= studentEndPage; pIdx++) {
                        doc.setPage(pIdx);
                        if (pIdx > studentStartPage) await generateStudentHeaderInfo(doc, marginSettings.margin_top, sHeader, marginSettings);
                        generateNilaiRaporFooter(doc, { nm_kelas: siswa.nm_kelas || '-', nm_siswa: siswa.nm_siswa, nis: siswa.nis || '-', pageNumber: pageNum++ }, marginSettings);
                    }

                } catch (err) {
                    const errS = String(err);
                    console.error(`Error generating PDF for ${siswa.nm_siswa}:`, err);
                    failedStudents.push({ name: siswa.nm_siswa, error: errS });
                }
            }

            // 5. Save combined PDF (Robust Blob Method)
            if (filteredSiswa.length > 0) {
                const sanitizedKelas = (filteredSiswa[0].nm_kelas || 'Kelas').replace(/[/\\?%*:|"<>]/g, '-').replace(/\s+/g, '_');
                const fileName = `Nilai_Rapor_${sanitizedKelas}_Gabungan.pdf`;

                try {
                    const blob = doc.output('blob');
                    const url = URL.createObjectURL(blob);

                    const link = document.createElement('a');
                    link.href = url;
                    link.download = fileName;
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);

                    setTimeout(() => {
                        URL.revokeObjectURL(url);
                    }, 60000);

                    if (failedStudents.length > 0) {
                        toast.warning(`Selesai. ${filteredSiswa.length - failedStudents.length} berhasil, ${failedStudents.length} gagal.`);
                    } else {
                        toast.success('Rapor massal berhasil diunduh!');
                    }
                } catch (saveErr) {
                    console.error('Error saving bulk PDF:', saveErr);
                    doc.save(fileName);
                }
            }
        } catch (err) {
            const errS = String(err);
            console.error('Error generating bulk PDFs:', err);
            toast.error('Gagal generate PDF massal: ' + errS);
        } finally {
            setGeneratingBulk(false);
            setBulkProgress({ current: 0, total: 0, currentStudent: '' });
        }
    };

    const handleGenerateSerahTerima = async () => {
        const selectedClassData = availableClasses.find(k => k.rombongan_belajar_id === selectedClass);
        const filteredSiswa = siswaList.filter(s => s.nm_kelas === selectedClassData?.nm_kelas);

        if (filteredSiswa.length === 0) {
            toast.error('Tidak ada siswa di kelas yang dipilih');
            return;
        }

        setGeneratingSerahTerima(true);
        try {
            const { jsPDF, loadDejaVuFonts, generateSerahTerimaRaport } = await preloadPdfGenerator();
            const sekolahRes = await fetch('/api/sekolah');
            const sekolahData = await sekolahRes.json();

            const doc = new jsPDF({ compress: true, floatPrecision: 2, format: [215, 330] });
            await loadDejaVuFonts(doc);

            const kelasName = selectedClassData?.nm_kelas || filteredSiswa[0]?.nm_kelas || '-';
            await generateSerahTerimaRaport(doc, {
                namaSekolah: sekolahData.sekolah?.nama || 'SMAN 1 BANTARUJEG',
                alamatSekolah: sekolahData.sekolah?.alamat,
                kelas: kelasName,
                semester: activeSemester?.nama,
                siswa: filteredSiswa,
            }, marginSettings);

            const fileName = `Daftar_Serah_Terima_Rapor_${kelasName.replace(/\s+/g, '_')}.pdf`;
            const blob = doc.output('blob');
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = fileName;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            setTimeout(() => URL.revokeObjectURL(url), 60000);
            toast.success('Daftar serah terima rapor berhasil diunduh!');
        } catch (err) {
            const errS = String(err);
            console.error('Error generating serah terima PDF:', err);
            toast.error('Gagal membuat daftar serah terima: ' + errS);
        } finally {
            setGeneratingSerahTerima(false);
        }
    };

    if (loading) {
        return (
            <div className="space-y-3 pb-4">
                <Skeleton className="h-6 w-64" />
                <Skeleton className="h-20 w-full rounded-md" />
                <Skeleton className="h-40 w-full rounded-md" />
                <Skeleton className="h-96 w-full rounded-md" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="space-y-3 pb-4">
                <h1 className="text-xl font-semibold">Nilai Rapor</h1>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-3">
                    <AlertCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
                    <span className="text-xs text-destructive">{error}</span>
                    <button
                        type="button"
                        onClick={initUser}
                        className="inline-flex min-h-[44px] items-center text-xs font-semibold text-destructive underline underline-offset-2"
                    >
                        Coba lagi
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-3 pb-4">
            <div className="flex flex-col gap-1">
                <h1 className="text-xl font-semibold">Nilai Rapor</h1>
                <p className="text-xs text-foreground/80">
                    Cetak PDF nilai capaian hasil belajar ({siswaList.length} siswa siap cetak).
                </p>
            </div>

            {activeSemester && (
                <div className="rounded-md bg-primary px-4 py-3 text-primary-foreground">
                    <div className="flex items-center gap-2 text-[11px] font-semibold">
                        <span className="h-2 w-2 rounded-full bg-accent-bright" aria-hidden="true" />
                        <span>Semester aktif</span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
                        <p className="text-base font-semibold">{activeSemester.nama || activeSemester.semester_id}</p>
                        <p className="font-mono text-xs tabular-nums">ID {activeSemester.semester_id}</p>
                    </div>
                </div>
            )}

            {/* Pengaturan Margin & Tata Letak */}
            <div className="rounded-md border border-foreground/30 bg-card overflow-hidden">
                <div className="flex items-center justify-between gap-2 border-b border-foreground/30 bg-table-header px-3 py-2 text-table-header-foreground">
                    <h2 className="text-sm font-semibold">Pengaturan Margin & Tata Letak</h2>
                    <p className="text-[11px] font-medium">Milimeter</p>
                </div>
                <div className="p-3">
                    <div className="grid gap-3 md:grid-cols-5">
                        <div className="space-y-1">
                            <Label htmlFor="margin_top" className="text-xs font-medium text-foreground/80">Atas</Label>
                            <Input
                                id="margin_top"
                                type="number"
                                step="0.1"
                                className="tabular-nums"
                                value={marginSettings.margin_top}
                                onChange={(e) => setMarginSettings({ ...marginSettings, margin_top: parseFloat(e.target.value) || 0 })}
                                disabled={savingMargin}
                            />
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="margin_bottom" className="text-xs font-medium text-foreground/80">Bawah</Label>
                            <Input
                                id="margin_bottom"
                                type="number"
                                step="0.1"
                                className="tabular-nums"
                                value={marginSettings.margin_bottom}
                                onChange={(e) => setMarginSettings({ ...marginSettings, margin_bottom: parseFloat(e.target.value) || 0 })}
                                disabled={savingMargin}
                            />
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="margin_left" className="text-xs font-medium text-foreground/80">Kiri</Label>
                            <Input
                                id="margin_left"
                                type="number"
                                step="0.1"
                                className="tabular-nums"
                                value={marginSettings.margin_left}
                                onChange={(e) => setMarginSettings({ ...marginSettings, margin_left: parseFloat(e.target.value) || 0 })}
                                disabled={savingMargin}
                            />
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="margin_right" className="text-xs font-medium text-foreground/80">Kanan</Label>
                            <Input
                                id="margin_right"
                                type="number"
                                step="0.1"
                                className="tabular-nums"
                                value={marginSettings.margin_right}
                                onChange={(e) => setMarginSettings({ ...marginSettings, margin_right: parseFloat(e.target.value) || 0 })}
                                disabled={savingMargin}
                            />
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="ttd_layout" className="text-xs font-medium text-foreground/80">Layout TTD</Label>
                            <Select
                                value={marginSettings.ttd_layout || 'classic'}
                                onValueChange={(value) => setMarginSettings({ ...marginSettings, ttd_layout: value })}
                                disabled={savingMargin}
                            >
                                <SelectTrigger id="ttd_layout" aria-label="Layout tanda tangan">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="classic" className="text-xs">Bawah (Klasik)</SelectItem>
                                    <SelectItem value="parallel" className="text-xs">Sejajar (Paralel)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="mt-3 flex justify-end">
                        <Button onClick={handleSaveMargin} disabled={savingMargin}>
                            {savingMargin ? (
                                <>
                                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                                    Menyimpan...
                                </>
                            ) : (
                                'Simpan pengaturan'
                            )}
                        </Button>
                    </div>
                </div>
            </div>

            {/* Daftar Siswa */}
            <div className="rounded-md border border-foreground/30 bg-card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-foreground/30 bg-table-header px-3 py-2 text-table-header-foreground">
                    <div className="flex items-center gap-2">
                        <h2 className="text-sm font-semibold">Daftar Siswa</h2>
                        {generatingBulk && bulkProgress.total > 0 && (
                            <span className="text-[11px] font-medium tabular-nums">
                                {bulkProgress.current}/{bulkProgress.total} {bulkProgress.currentStudent}
                            </span>
                        )}
                    </div>
                    <div className="flex items-center gap-2">
                        <p className="text-[11px] font-medium tabular-nums">{siswaList.length} siswa</p>
                        <Button
                            onClick={handleGenerateSerahTerima}
                            disabled={generatingBulk || generatingSerahTerima || siswaList.length === 0}
                            variant="outline"
                            size="sm"
                            aria-label="Cetak daftar serah terima rapor"
                            title="Daftar serah terima rapor"
                        >
                            {generatingSerahTerima ? (
                                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                            ) : (
                                <ClipboardList className="h-4 w-4" aria-hidden="true" />
                            )}
                            <span className="ml-1 hidden sm:inline">Serah Terima</span>
                        </Button>
                        <Button
                            onClick={handleOpenBulkModal}
                            disabled={generatingBulk || siswaList.length === 0}
                            aria-label="Cetak massal PDF nilai rapor"
                            title="Cetak massal"
                            className="h-8 w-8 p-0 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"
                        >
                            {generatingBulk ? (
                                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                            ) : (
                                <DownloadCloud className="h-4 w-4" aria-hidden="true" />
                            )}
                        </Button>
                    </div>
                </div>

                <div className="p-3">
                    <div className="overflow-x-auto rounded-md border border-foreground/25">
                        <Table className="[&_tr]:border-foreground/25">
                            <TableHeader className="bg-table-header [&_th]:text-table-header-foreground">
                                <TableRow className="hover:bg-transparent">
                                    <TableHead className="w-[44px] text-center">No</TableHead>
                                    <TableHead>Nama Lengkap Siswa</TableHead>
                                    <TableHead className="w-[110px] text-center">NIS</TableHead>
                                    <TableHead className="w-[110px] text-center">Kelas</TableHead>
                                    <TableHead className="w-[120px] whitespace-nowrap text-right pr-3">Unduh PDF</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {currentItems.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={5} className="h-32 text-center text-xs font-medium text-foreground/80">
                                            Belum ada siswa pada rombel ini. Hubungi administrator bila daftar seharusnya sudah terisi.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    currentItems.map((siswa, index) => (
                                        <TableRow key={siswa.peserta_didik_id} className="hover:bg-muted/50">
                                            <TableCell className="py-1.5 text-center text-[11px] tabular-nums text-foreground/80">{indexOfFirstItem + index + 1}</TableCell>
                                            <TableCell className="py-1.5 text-xs font-medium">{siswa.nm_siswa}</TableCell>
                                            <TableCell className="py-1.5 text-center text-[11px] font-mono tabular-nums text-foreground/80">{siswa.nis}</TableCell>
                                            <TableCell className="py-1.5 text-center text-[11px] text-foreground/80">{siswa.nm_kelas || '-'}</TableCell>
                                            <TableCell className="py-1.5 text-right pr-3">
                                                <Button
                                                    onClick={() => handleGeneratePDF(siswa)}
                                                    size="sm"
                                                    variant="destructive"
                                                    disabled={generatingPdf === siswa.peserta_didik_id || generatingBulk}
                                                    aria-label={`Unduh PDF nilai rapor ${siswa.nm_siswa}`}
                                                    title="Unduh PDF nilai rapor"
                                                    className="h-8 w-8 p-0 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"
                                                >
                                                    {generatingPdf === siswa.peserta_didik_id ? (
                                                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                                                    ) : (
                                                        <Download className="h-4 w-4" aria-hidden="true" />
                                                    )}
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-3">
                            <div className="text-xs font-medium text-foreground/80">
                                Menampilkan {indexOfFirstItem + 1} - {Math.min(indexOfLastItem, siswaList.length)} dari {siswaList.length} data
                            </div>
                            <div className="flex items-center gap-1">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={prevPage}
                                    disabled={currentPage === 1}
                                    aria-label="Halaman sebelumnya"
                                    title="Halaman sebelumnya"
                                    className="h-8 w-8 p-0 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"
                                >
                                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                                </Button>

                                <div className="flex gap-1">
                                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
                                        if (
                                            pageNum === 1 ||
                                            pageNum === totalPages ||
                                            (pageNum >= currentPage - 1 && pageNum <= currentPage + 1)
                                        ) {
                                            const isCurrent = currentPage === pageNum;
                                            return (
                                                <Button
                                                    key={pageNum}
                                                    variant={isCurrent ? 'default' : 'outline'}
                                                    size="sm"
                                                    onClick={() => paginate(pageNum)}
                                                    aria-current={isCurrent ? 'page' : undefined}
                                                    aria-label={`Halaman ${pageNum}`}
                                                    className="h-8 w-8 p-0 text-[11px] tabular-nums [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"
                                                >
                                                    {pageNum}
                                                </Button>
                                            );
                                        } else if (pageNum === currentPage - 2 || pageNum === currentPage + 2) {
                                            return <span key={pageNum} className="px-1 text-xs text-foreground/80">...</span>;
                                        }
                                        return null;
                                    })}
                                </div>

                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={nextPage}
                                    disabled={currentPage === totalPages}
                                    aria-label="Halaman berikutnya"
                                    title="Halaman berikutnya"
                                    className="h-8 w-8 p-0 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"
                                >
                                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Pilih kelas cetak massal */}
            <Dialog open={showClassModal} onOpenChange={setShowClassModal}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Pilih Kelas</DialogTitle>
                        <DialogDescription>
                            Pilih kelas yang akan dicetak menjadi satu PDF gabungan.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-1.5 px-4 py-3">
                        <Label htmlFor="class-select" className="text-xs font-semibold">Kelas</Label>
                        <Select value={selectedClass} onValueChange={setSelectedClass}>
                            <SelectTrigger id="class-select" aria-label="Pilih kelas">
                                <SelectValue placeholder="Pilih kelas..." />
                            </SelectTrigger>
                            <SelectContent>
                                {availableClasses.map((kelas) => (
                                    <SelectItem key={kelas.rombongan_belajar_id} value={kelas.rombongan_belajar_id} className="text-xs">
                                        {kelas.nm_kelas}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowClassModal(false)}>
                            Batal
                        </Button>
                        <Button onClick={handleGenerateBulkPDFs} disabled={!selectedClass}>
                            Buat PDF
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
