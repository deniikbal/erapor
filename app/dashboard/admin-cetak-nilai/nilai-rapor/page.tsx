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
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from '@/components/ui/command';
import { Skeleton } from '@/components/ui/skeleton';
import type { Siswa, User, MarginSettings, Kelas } from '@/lib/db';
import { FileText, Settings as SettingsIcon, Loader2, Download, DownloadCloud, Check, ChevronsUpDown, ChevronLeft, ChevronRight, AlertCircle, Filter, ClipboardList } from 'lucide-react';
import { toast } from 'sonner';
import { getCurrentUser } from '@/lib/auth-client';
import { preloadPdfGenerator, usePdfGeneratorPreload } from '@/hooks/usePdfGenerator';
import { clearFontState } from '@/lib/pdf/optimizedFontLoader';
import { formatNamaDenganGelar } from '@/lib/pdf/nameFormatter';

export default function AdminNilaiRaporPage() {
    // Warm up jspdf + lib/pdf/* modules + DejaVu fonts as soon as the page mounts
    // so the first "Cetak PDF" click has no 2-4s import cost.
    usePdfGeneratorPreload();
    const [kelasList, setKelasList] = useState<Kelas[]>([]);
    const [siswaList, setSiswaList] = useState<Siswa[]>([]);
    const [selectedKelas, setSelectedKelas] = useState<string>('');
    const [loading, setLoading] = useState(true);
    const [loadingSiswa, setLoadingSiswa] = useState(false);
    const [error, setError] = useState('');
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [activeSemester, setActiveSemester] = useState<any>(null);
    const [generatingPdf, setGeneratingPdf] = useState<string | null>(null);
    const [generatingBulk, setGeneratingBulk] = useState(false);
    const [generatingSerahTerima, setGeneratingSerahTerima] = useState(false);
    const [bulkProgress, setBulkProgress] = useState({ current: 0, total: 0, currentStudent: '' });
    const [openCombobox, setOpenCombobox] = useState(false);

    // Pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const ITEMS_PER_PAGE = 20;

    // Margin settings state
    const [marginSettings, setMarginSettings] = useState({
        margin_top: 20,
        margin_bottom: 20,
        margin_left: 20,
        margin_right: 20,
        ttd_layout: 'classic'
    });
    const [savingMargin, setSavingMargin] = useState(false);

    useEffect(() => {
        const initUser = async () => {
            const user = await getCurrentUser();
            if (!user) {
                setError('User tidak ditemukan. Silakan login kembali.');
                setLoading(false);
                return;
            }

            // Support both 'Admin' and 'Administrator'
            if (user.level !== 'Admin' && user.level !== 'Administrator') {
                setError('Hanya admin yang dapat mengakses halaman ini');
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

            fetchKelas();
            if (user.ptk_id) {
                fetchMarginSettings(user.ptk_id);
            }
        };

        initUser();
    }, []);

    const fetchKelas = async () => {
        try {
            const response = await fetch('/api/kelas');
            const data = await response.json();

            if (!response.ok || data.error) {
                setError(data.error || 'Gagal mengambil data kelas');
                return;
            }

            setKelasList(data.kelas || []);
        } catch (err) {
            setError('Terjadi kesalahan saat mengambil data kelas');
        } finally {
            setLoading(false);
        }
    };

    const fetchSiswaByKelas = async (kelasId: string) => {
        setLoadingSiswa(true);
        try {
            const response = await fetch(`/api/kelas/${kelasId}/anggota`);
            const data = await response.json();

            if (!response.ok || data.error) {
                toast.error(data.error || 'Gagal mengambil data siswa');
                setSiswaList([]);
                return;
            }

            setSiswaList(data.siswa || []);
        } catch (err) {
            toast.error('Terjadi kesalahan saat mengambil data siswa');
            setSiswaList([]);
        } finally {
            setLoadingSiswa(false);
        }
    };

    const handleKelasChange = (kelasId: string) => {
        setSelectedKelas(kelasId);
        setCurrentPage(1); // Reset to page 1 when class changes
        if (kelasId) {
            fetchSiswaByKelas(kelasId);
        } else {
            setSiswaList([]);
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
        if (!currentUser?.ptk_id) {
            toast.error('PTK ID tidak ditemukan');
            return;
        }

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
                fetch(`/api/catatan-wali?peserta_didik_id=${siswa.peserta_didik_id}&semester_id=${activeSemester?.semester_id}`),
                fetch(`/api/kenaikan?peserta_didik_id=${siswa.peserta_didik_id}&semester_id=${activeSemester?.semester_id}`),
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
                allKelasData,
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
            if (!mapelRes.ok) throw new Error('Gagal mengambil data mata pelajaran');

            toast.info('Memasukkan data ke PDF...');

            const doc = new jsPDF({
                compress: true,
                putOnlyUsedFonts: true,
                floatPrecision: 2
            });

            await loadDejaVuFonts(doc);

            const fase = siswa.tingkat_pendidikan_id ? getFaseByTingkat(siswa.tingkat_pendidikan_id) : 'E';
            
            // Header Info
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

            // Ekstrakurikuler
            if (mapelData.ekstrakurikuler && mapelData.ekstrakurikuler.length > 0) {
                yPos += 5;
                yPos = await generateEkstrakurikulerTable(doc, yPos, mapelData.ekstrakurikuler, marginSettings);
            }

            // Kehadiran & Catatan
            if (kehadiranRes.ok && kehadiranData) {
                yPos += 5;
                if (yPos + 27 > doc.internal.pageSize.getHeight() - marginSettings.margin_bottom) {
                    doc.addPage();
                    yPos = marginSettings.margin_top + 21;
                }
                const tablesStartY = yPos;
                const kehadiranEndY = await generateKetidakhadiranTable(doc, tablesStartY, kehadiranData, marginSettings);
                const catatanWaliX = marginSettings.margin_left + 53 + 5;
                const catatanWaliEndY = await generateCatatanWaliTable(doc, tablesStartY, catatanWaliX, catatanWaliRes.ok ? catatanWaliData : null, marginSettings);
                yPos = Math.max(kehadiranEndY, catatanWaliEndY);
            }

            // Keterangan Kelulusan (Hanya tampil di Semester Genap / Semester 2)
            if (activeSemester?.semester === '2' || activeSemester?.semester === 2) {
                yPos += 5;
                yPos = await generateKeteranganKelulusanTable(doc, yPos, kenaikanData, marginSettings, siswa.tingkat_pendidikan_id);
            }

            // Tanggapan Ortu
            yPos += 3;
            yPos = await generateTanggapanOrtuTable(doc, yPos, marginSettings);

            // Signatures
            // Lookup via pre-built maps (O(1) instead of Array.find).
            const kelasByRb = new Map<string, any>();
            for (const k of allKelasData.kelas || []) {
                if (k?.rombongan_belajar_id) kelasByRb.set(k.rombongan_belajar_id, k);
            }
            const guruByPtk = new Map<string, any>();
            for (const g of guruData.guru || []) {
                if (g?.ptk_id) guruByPtk.set(g.ptk_id, g);
            }
            const studentClass = kelasByRb.get(selectedKelas);
            let namaWaliKelas = studentClass?.nama_wali_kelas || 'Wali Kelas';
            if (studentClass?.ptk_id) {
                const guruInfo = guruByPtk.get(studentClass.ptk_id);
                if (guruInfo) {
                    namaWaliKelas = formatNamaDenganGelar(
                        guruInfo.nama ?? studentClass.nama_wali_kelas ?? 'Wali Kelas',
                        guruInfo.gelar_depan,
                        guruInfo.gelar_belakang
                    );
                } else if (studentClass?.gelar_depan || studentClass?.gelar_belakang) {
                    namaWaliKelas = formatNamaDenganGelar(
                        studentClass.nama_wali_kelas ?? 'Wali Kelas',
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

            // Footers
            const totalPages = doc.getNumberOfPages();
            const sHeader = {
                nm_siswa: siswa.nm_siswa, nm_kelas: siswa.nm_kelas || '-', nis: siswa.nis || '-', nisn: siswa.nisn || '-', fase,
                nama_sekolah: headerInfo.school.nama, alamat_sekolah: headerInfo.school.alamat,
                semester: headerInfo.semester.semester || (headerInfo.semester.nama_semester.includes('Ganjil') ? '1' : '2'),
                tahun_ajaran: `${headerInfo.semester.tahun_ajaran_id}/${parseInt(headerInfo.semester.tahun_ajaran_id) + 1}`
            };

            for (let i = 1; i <= totalPages; i++) {
                doc.setPage(i);
                if (i > 1) await generateStudentHeaderInfo(doc, marginSettings.margin_top, sHeader, marginSettings);
                generateNilaiRaporFooter(doc, { nm_kelas: siswa.nm_kelas || '-', nm_siswa: siswa.nm_siswa, nis: siswa.nis || '-', pageNumber: i }, marginSettings);
            }

            // Save Robust
            const fileName = `Nilai_Rapor_ADMIN_${siswa.nm_siswa.replace(/\s+/g, '_')}.pdf`;
            const blob = doc.output('blob');
            const url = URL.createObjectURL(blob);
            // Preview dulu di tab baru; unduh/cetak dari viewer browser
            const win = window.open(url, '_blank');
            if (!win) {
                const link = document.createElement('a');
                link.href = url;
                link.download = fileName;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
            }
            setTimeout(() => URL.revokeObjectURL(url), 120000);
        } catch (err) {
            const errMsg = err instanceof Error ? err.message : String(err);
            console.error('Error generating PDF:', err);
            toast.error('Gagal generate PDF: ' + errMsg);
        } finally {
            setGeneratingPdf(null);
        }
    };

    const handleGenerateSerahTerima = async () => {
        if (!selectedKelas || siswaList.length === 0) {
            toast.error('Pilih kelas yang memiliki siswa');
            return;
        }

        setGeneratingSerahTerima(true);
        try {
            const { jsPDF, loadDejaVuFonts, generateSerahTerimaRaport } = await preloadPdfGenerator();
            const sekolahRes = await fetch('/api/sekolah');
            const sekolahData = await sekolahRes.json();

            const doc = new jsPDF({ compress: true, floatPrecision: 2, format: [215, 330] });
            await loadDejaVuFonts(doc);

            const kelasName = siswaList[0]?.nm_kelas
                || kelasList.find(k => k.rombongan_belajar_id === selectedKelas)?.nm_kelas
                || '-';

            await generateSerahTerimaRaport(doc, {
                namaSekolah: sekolahData.sekolah?.nama || 'SMAN 1 BANTARUJEG',
                alamatSekolah: sekolahData.sekolah?.alamat,
                kelas: kelasName,
                semester: activeSemester?.nama,
                siswa: siswaList,
            }, marginSettings);

            const fileName = `Daftar_Serah_Terima_Rapor_${kelasName.replace(/\s+/g, '_')}.pdf`;
            const blob = doc.output('blob');
            const url = URL.createObjectURL(blob);
            const win = window.open(url, '_blank');
            if (!win) {
                const link = document.createElement('a');
                link.href = url;
                link.download = fileName;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
            }
            setTimeout(() => URL.revokeObjectURL(url), 120000);
            toast.success('Daftar serah terima rapor dibuka di tab baru');
        } catch (err) {
            const errMsg = err instanceof Error ? err.message : String(err);
            console.error('Error generating serah terima PDF:', err);
            toast.error('Gagal membuat daftar serah terima: ' + errMsg);
        } finally {
            setGeneratingSerahTerima(false);
        }
    };

    const handleGenerateBulkPDFs = async () => {
        if (siswaList.length === 0) {
            toast.error('Tidak ada siswa untuk di-generate');
            return;
        }

        setGeneratingBulk(true);
        setBulkProgress({ current: 0, total: siswaList.length, currentStudent: '' });

        try {
            toast.info('Mempersiapkan PDF Nilai Rapor untuk semua siswa...');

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

            const [sekolahRes, tanggalRaporRes, guruRes, allKelasRes] = await Promise.all([
                fetch('/api/sekolah'),
                fetch('/api/tanggalrapor'),
                fetch('/api/guru'),
                fetch('/api/kelas')
            ]);

            const sekolahData = await sekolahRes.json();
            const tanggalRaporData = await tanggalRaporRes.json();
            const guruData = await guruRes.json();
            const allKelasData = await allKelasRes.json();

            if (!sekolahRes.ok || sekolahData.error) throw new Error('Gagal mengambil data sekolah');

            // === BATCH FETCH: ambil data nilai/kehadiran/catatan/kenaikan untuk SEMUA siswa
            // dalam 1 request (optimasi utama: dari 4N request menjadi 1 request).
            let studentDataMap: Record<string, any> = {};
            let batchFallbackMode = false;
            try {
                const batchRes = await fetchWithRetry('/api/nilai/mapel-kelompok-batch', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        students: siswaList.map(s => ({
                            peserta_didik_id: s.peserta_didik_id,
                            tingkat: s.tingkat_pendidikan_id || '10',
                            nm_kelas: s.nm_kelas || '',
                        })),
                        semester_id: activeSemester?.semester_id,
                    }),
                }, 2, 500);

                if (batchRes.ok) {
                    const batchData = await batchRes.json();
                    studentDataMap = batchData.students || {};
                } else {
                    batchFallbackMode = true;
                }
            } catch (batchErr) {
                batchFallbackMode = true;
            }

            const doc = new jsPDF({
                compress: true,
                floatPrecision: 2
            });

            await loadDejaVuFonts(doc);
            let isFirstStudent = true;
            const failedStudents: { name: string; error: string }[] = [];

            // OPTIMASI #8: Hoist lookup map SEBELUM loop siswa (O(N+M) bukan O(NxM)).
            const kelasByRb = new Map<string, any>();
            for (const k of allKelasData.kelas || []) {
                if (k?.rombongan_belajar_id) kelasByRb.set(k.rombongan_belajar_id, k);
            }
            const guruByPtk = new Map<string, any>();
            for (const g of guruData.guru || []) {
                if (g?.ptk_id) guruByPtk.set(g.ptk_id, g);
            }

            for (let i = 0; i < siswaList.length; i++) {
                const siswa = siswaList[i];

                try {
                    setBulkProgress({ current: i + 1, total: siswaList.length, currentStudent: siswa.nm_siswa });

                    if (i > 0) {
                        doc.addPage();
                        clearFontState(doc);
                    }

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
                            fetchWithRetry(`/api/nilai/mapel-kelompok?peserta_didik_id=${siswa.peserta_didik_id}&tingkat=${siswa.tingkat_pendidikan_id || '10'}&nm_kelas=${encodeURIComponent(siswa.nm_kelas || '')}`, undefined, 2, 500),
                            fetchWithRetry(`/api/kehadiran?peserta_didik_id=${siswa.peserta_didik_id}`, undefined, 2, 500),
                            fetchWithRetry(`/api/catatan-wali?peserta_didik_id=${siswa.peserta_didik_id}&semester_id=${activeSemester?.semester_id}`, undefined, 2, 500),
                            fetchWithRetry(`/api/kenaikan?peserta_didik_id=${siswa.peserta_didik_id}&semester_id=${activeSemester?.semester_id}`, undefined, 2, 500),
                        ]);
                        if (!mapelRes.ok) throw new Error(`Gagal ambil nilai ${siswa.nm_siswa}`);
                        [mapelData, kehadiranData, catatanWaliData, kenaikanData] = await Promise.all([
                            mapelRes.json(),
                            kehadiranRes.json(),
                            catatanWaliRes.json(),
                            kenaikanRes.json(),
                        ]);
                        catatanWaliOk = catatanWaliRes.ok;
                    }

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

                    const studentClass = kelasByRb.get(selectedKelas);
                    let namaWaliKelas = studentClass?.nama_wali_kelas || 'Wali Kelas';
                    if (studentClass?.ptk_id) {
                        const guruInfo = guruByPtk.get(studentClass.ptk_id);
                        if (guruInfo) {
                            namaWaliKelas = formatNamaDenganGelar(
                                guruInfo.nama ?? studentClass.nama_wali_kelas ?? 'Wali Kelas',
                                guruInfo.gelar_depan,
                                guruInfo.gelar_belakang
                            );
                        } else if (studentClass?.gelar_depan || studentClass?.gelar_belakang) {
                            namaWaliKelas = formatNamaDenganGelar(
                                studentClass.nama_wali_kelas ?? 'Wali Kelas',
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
                    failedStudents.push({ name: siswa.nm_siswa, error: String(err) });
                }
            }

            if (siswaList.length > 0) {
                const className = (siswaList[0].nm_kelas || 'Kelas').replace(/\s+/g, '_');
                const fileName = `Nilai_Rapor_Gabungan_ADMIN_${className}.pdf`;
                const blob = doc.output('blob');
                const url = URL.createObjectURL(blob);
                // Preview PDF gabungan di tab baru
                const win = window.open(url, '_blank');
                if (!win) {
                    const link = document.createElement('a');
                    link.href = url;
                    link.download = fileName;
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                }
                setTimeout(() => URL.revokeObjectURL(url), 120000);

                if (failedStudents.length > 0) {
                    toast.warning(`Selesai. ${siswaList.length - failedStudents.length} berhasil, ${failedStudents.length} gagal.`);
                } else {
                    toast.success('Preview PDF Massal dibuka di tab baru');
                }
            }
        } catch (err) {
            const errMsg = err instanceof Error ? err.message : String(err);
            console.error('Error generating bulk PDFs:', err);
            toast.error('Gagal generate PDF massal: ' + errMsg);
        } finally {
            setGeneratingBulk(false);
            setBulkProgress({ current: 0, total: 0, currentStudent: '' });
        }
    };

    if (loading) {
        return (
            <div className="space-y-3 pb-4">
                <Skeleton className="h-6 w-64" />
                <Skeleton className="h-20 w-full rounded-md" />
                <Skeleton className="h-64 w-full rounded-md" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="space-y-3 pb-4">
                <h1 className="text-xl font-semibold">Cetak Nilai Rapor</h1>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-3">
                    <AlertCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
                    <span className="text-xs text-destructive">{error}</span>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-3 pb-4">
            <div className="flex flex-col gap-1">
                <h1 className="text-xl font-semibold">Cetak Nilai Rapor</h1>
                <p className="text-[11px] text-foreground/80">
                    PDF nilai rapor siswa untuk seluruh kelas reguler
                </p>
            </div>

            {/* Kelas Selection Card */}
            <div className="rounded-md border border-foreground/30 bg-card p-3">
                <div className="flex flex-col gap-1">
                    <Label className="text-xs font-medium text-foreground/80">Kelas</Label>
                    <Popover open={openCombobox} onOpenChange={setOpenCombobox}>
                        <PopoverTrigger asChild>
                            <Button
                                variant="outline"
                                role="combobox"
                                aria-expanded={openCombobox}
                                aria-label="Pilih kelas"
                                className="w-full justify-between font-medium"
                            >
                                {selectedKelas
                                    ? kelasList.find(k => k.rombongan_belajar_id === selectedKelas)?.nm_kelas +
                                    (kelasList.find(k => k.rombongan_belajar_id === selectedKelas)?.jumlah_siswa
                                        ? ` (${kelasList.find(k => k.rombongan_belajar_id === selectedKelas)?.jumlah_siswa} siswa)`
                                        : '')
                                    : 'Pilih kelas...'}
                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[--radix-popover-trigger-width] p-0" side="bottom" align="start" avoidCollisions={false} sideOffset={4}>
                            <Command>
                                <CommandInput placeholder="Cari kelas..." />
                                <CommandList>
                                    <CommandEmpty>Kelas tidak ditemukan.</CommandEmpty>
                                    <CommandGroup>
                                        {kelasList
                                            .filter(kelas => {
                                                const jenis = Number(kelas.jenis_rombel);
                                                return jenis === 1 || jenis === 9;
                                            })
                                            .sort((a, b) => a.nm_kelas.localeCompare(b.nm_kelas, 'id', { numeric: true, sensitivity: 'base' }))
                                            .map((kelas) => (
                                                <CommandItem
                                                    key={kelas.rombongan_belajar_id}
                                                    value={kelas.nm_kelas}
                                                    onSelect={() => {
                                                        handleKelasChange(kelas.rombongan_belajar_id);
                                                        setOpenCombobox(false);
                                                    }}
                                                >
                                                    <Check
                                                        className={`mr-2 h-4 w-4 ${selectedKelas === kelas.rombongan_belajar_id ? 'opacity-100' : 'opacity-0'}`}
                                                    />
                                                    {kelas.nm_kelas} {kelas.jumlah_siswa ? `(${kelas.jumlah_siswa} siswa)` : ''}
                                                </CommandItem>
                                            ))}
                                    </CommandGroup>
                                </CommandList>
                            </Command>
                        </PopoverContent>
                    </Popover>
                </div>
            </div>

            {/* Margin Settings Card */}
            {currentUser?.ptk_id && (
                <div className="rounded-md border border-foreground/30 bg-card">
                    <div className="flex items-center gap-2 border-b border-foreground/30 bg-table-header px-3 py-2 text-table-header-foreground">
                        <SettingsIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        <h2 className="text-sm font-semibold">Pengaturan Margin PDF (mm)</h2>
                    </div>
                    <div className="p-3">
                        <div className="grid gap-x-3 gap-y-2 md:grid-cols-5">
                            <div className="space-y-1">
                                <Label htmlFor="margin_top" className="text-[11px] font-medium text-foreground/80">Atas</Label>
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
                                <Label htmlFor="margin_bottom" className="text-[11px] font-medium text-foreground/80">Bawah</Label>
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
                                <Label htmlFor="margin_left" className="text-[11px] font-medium text-foreground/80">Kiri</Label>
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
                                <Label htmlFor="margin_right" className="text-[11px] font-medium text-foreground/80">Kanan</Label>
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
                                <Label htmlFor="ttd_layout" className="text-[11px] font-medium text-foreground/80">Layout TTD</Label>
                                <select 
                                    id="ttd_layout"
                                    className="flex h-8 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                                    value={marginSettings.ttd_layout}
                                    onChange={(e) => setMarginSettings({ ...marginSettings, ttd_layout: e.target.value })}
                                    disabled={savingMargin}
                                >
                                    <option value="classic">Klasik</option>
                                    <option value="stacked">Bertingkat</option>
                                </select>
                            </div>
                        </div>

                        <div className="mt-3 flex justify-end">
                            <Button onClick={handleSaveMargin} disabled={savingMargin} size="sm">
                                {savingMargin ? (
                                    <><Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> Menyimpan...</>
                                ) : (
                                    'Simpan pengaturan'
                                )}
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {/* Student List Card */}
            {selectedKelas && (
                <div className="overflow-hidden rounded-md border border-foreground/30 bg-card">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-foreground/30 bg-table-header px-3 py-2 text-table-header-foreground">
                        <div className="flex items-center gap-2">
                            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                            <h2 className="text-sm font-semibold">Daftar Siswa</h2>
                            {siswaList.length > 0 && (
                                <span className="text-[11px] font-medium tabular-nums">{siswaList.length} siswa</span>
                            )}
                        </div>

                        {siswaList.length > 0 && (
                            <div className="flex flex-col items-end gap-1">
                                <div className="flex flex-wrap items-center justify-end gap-2">
                                    <Button
                                        onClick={handleGenerateSerahTerima}
                                        size="sm"
                                        variant="outline"
                                        disabled={generatingBulk || generatingSerahTerima || siswaList.length === 0}
                                    >
                                        {generatingSerahTerima ? (
                                            <><Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> Membuat...</>
                                        ) : (
                                            <><ClipboardList className="h-3.5 w-3.5" aria-hidden="true" /> Daftar Serah Terima</>
                                        )}
                                    </Button>
                                    <Button
                                        onClick={handleGenerateBulkPDFs}
                                        size="sm"
                                        variant="outline"
                                        disabled={generatingBulk || generatingSerahTerima || siswaList.length === 0}
                                    >
                                        {generatingBulk ? (
                                            <><Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> Membuat {bulkProgress.current}/{bulkProgress.total}</>
                                        ) : (
                                            <><DownloadCloud className="h-3.5 w-3.5" aria-hidden="true" /> Cetak PDF semua siswa</>
                                        )}
                                    </Button>
                                </div>
                                {generatingBulk && bulkProgress.total > 0 && (
                                    <span className="text-[11px] font-medium">
                                        {bulkProgress.currentStudent || 'Memulai...'}
                                    </span>
                                )}
                            </div>
                        )}
                    </div>
                    <div className="p-3">
                        {loadingSiswa ? (
                            <Skeleton className="h-64 w-full rounded-md" />
                        ) : (
                            <>
                                <div className="overflow-x-auto rounded-md border border-foreground/25">
                                    <Table className="[&_tr]:border-foreground/25">
                                    <TableHeader className="bg-table-header [&_th]:text-table-header-foreground">
                                            <TableRow className="hover:bg-transparent">
                                                <TableHead className="w-[48px] text-center">No</TableHead>
                                                <TableHead>Nama Lengkap</TableHead>
                                                <TableHead className="w-[120px]">NIS</TableHead>
                                                <TableHead className="w-[90px] text-center">Kelas</TableHead>
                                                <TableHead className="w-[80px] text-right">Aksi</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {siswaList.length === 0 ? (
                                                <TableRow>
                                                    <TableCell colSpan={5} className="h-24 text-center text-xs font-medium text-foreground/80">
                                                        Tidak ada siswa pada kelas ini.
                                                    </TableCell>
                                                </TableRow>
                                            ) : (
                                                (() => {
                                                    // Pagination logic
                                                    const totalPages = Math.ceil(siswaList.length / ITEMS_PER_PAGE);
                                                    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
                                                    const paginatedSiswa = siswaList.slice(startIndex, startIndex + ITEMS_PER_PAGE);

                                                    return paginatedSiswa.map((siswa, index) => (
                                                        <TableRow key={siswa.peserta_didik_id} className="hover:bg-muted/50">
                                                            <TableCell className="py-1.5 text-center text-[11px] tabular-nums text-foreground/80">{startIndex + index + 1}</TableCell>
                                                            <TableCell className="py-1.5 text-xs font-medium">{siswa.nm_siswa}</TableCell>
                                                            <TableCell className="py-1.5 text-[11px] font-mono tabular-nums text-foreground/80">{siswa.nis}</TableCell>
                                                            <TableCell className="py-1.5 text-center text-[11px] text-foreground/80">{siswa.nm_kelas || '—'}</TableCell>
                                                            <TableCell className="py-1.5 text-right">
                                                                <Button
                                                                    onClick={() => handleGeneratePDF(siswa)}
                                                                    size="sm"
                                                                    variant="outline"
                                                                    aria-label={`Cetak PDF ${siswa.nm_siswa}`}
                                                                    title="Cetak PDF"
                                                                    disabled={generatingPdf === siswa.peserta_didik_id || generatingBulk}
                                                                >
                                                                    {generatingPdf === siswa.peserta_didik_id ? (
                                                                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                                                    ) : (
                                                                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                                                    )}
                                                                </Button>
                                                            </TableCell>
                                                        </TableRow>
                                                    ));
                                                })()
                                            )}
                                        </TableBody>
                                    </Table>
                                </div>

                                {/* Pagination Controls */}
                                {siswaList.length > 0 && (() => {
                                    const totalPages = Math.ceil(siswaList.length / ITEMS_PER_PAGE);
                                    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

                                    if (totalPages <= 1) return null;

                                    return (
                                        <div className="flex flex-col gap-2 pt-3 sm:flex-row sm:items-center sm:justify-between">
                                            <div className="text-[11px] text-foreground/80">
                                                Menampilkan {startIndex + 1}–{Math.min(startIndex + ITEMS_PER_PAGE, siswaList.length)} dari {siswaList.length} siswa
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => setCurrentPage(Math.max(currentPage - 1, 1))}
                                                    disabled={currentPage === 1}
                                                >
                                                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                                                    Sebelumnya
                                                </Button>

                                                <div className="flex items-center gap-1">
                                                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                                                        if (
                                                            page === 1 ||
                                                            page === totalPages ||
                                                            (page >= currentPage - 1 && page <= currentPage + 1)
                                                        ) {
                                                            return (
                                                                <Button
                                                                    key={page}
                                                                    variant={currentPage === page ? "default" : "outline"}
                                                                    size="sm"
                                                                    onClick={() => setCurrentPage(page)}
                                                                    aria-current={currentPage === page ? 'page' : undefined}
                                                                    className="w-8 px-0 text-xs tabular-nums"
                                                                >
                                                                    {page}
                                                                </Button>
                                                            );
                                                        } else if (page === currentPage - 2 || page === currentPage + 2) {
                                                            return <span key={page} className="px-1 text-[11px] text-foreground/80">…</span>;
                                                        }
                                                        return null;
                                                    })}
                                                </div>

                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => setCurrentPage(Math.min(currentPage + 1, totalPages))}
                                                    disabled={currentPage === totalPages}
                                                >
                                                    Berikutnya
                                                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                                                </Button>
                                            </div>
                                        </div>
                                    );
                                })()}
                            </>
                        )}
                    </div>
                </div>
            )}

            {!selectedKelas && (
                <div className="flex items-center gap-2 rounded-md border border-foreground/30 bg-muted/50 px-3 py-2">
                    <Filter className="h-3.5 w-3.5 shrink-0 text-foreground/80" aria-hidden="true" />
                    <p className="text-[11px] font-medium text-foreground/80">
                        Pilih kelas terlebih dahulu untuk menampilkan daftar siswa.
                    </p>
                </div>
            )}
        </div>
    );
}
