'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getCurrentUser } from '@/lib/auth-client';
import { Trophy, Medal, Star, User, AlertCircle, Search, Copy, Check, Printer, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { preloadPdfGenerator, usePdfGeneratorPreload } from '@/hooks/usePdfGenerator';
import { formatNamaDenganGelar } from '@/lib/pdf/nameFormatter';
import { formatDate } from '@/lib/pdf/helpers';

interface ClassInfo {
    rombongan_belajar_id: string;
    nm_kelas: string;
    tingkat_pendidikan_id: string;
}

interface Subject {
    mata_pelajaran_id: string;
    nm_mapel: string;
    nm_ringkas: string | null;
}

interface RankingItem {
    peserta_didik_id: string;
    nm_siswa: string;
    nisn: string;
    grades: Record<string, number>;
    total: number;
    average: number;
    rank: number;
    subjectCount?: number;
}

export default function PeringkatKelasPage() {
    usePdfGeneratorPreload();
    const [user, setUser] = useState<any>(null);
    const [classes, setClasses] = useState<ClassInfo[]>([]);
    const [selectedClassId, setSelectedClassId] = useState<string>('');
    const [subjects, setSubjects] = useState<Subject[]>([]);
    const [rankingData, setRankingData] = useState<RankingItem[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [limitFilter, setLimitFilter] = useState<'all' | '3' | '5' | '10'>('all');
    const [copiedId, setCopiedId] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [loadingData, setLoadingData] = useState(false);
    const [generatingPdf, setGeneratingPdf] = useState(false);
    const [error, setError] = useState('');

    const handleCopyName = useCallback(async (id: string, name: string) => {
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(name);
            } else {
                const ta = document.createElement('textarea');
                ta.value = name;
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                document.body.removeChild(ta);
            }
            setCopiedId(id);
            setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1200);
        } catch {
            // abaikan error copy
        }
    }, []);

    const loadUserAndClasses = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const currentUser = await getCurrentUser();
            if (!currentUser) {
                throw new Error('Sesi login tidak ditemukan. Masuk kembali untuk melanjutkan.');
            }
            if (!currentUser.ptk_id) {
                throw new Error('Data guru Anda belum lengkap. Hubungi administrator sekolah.');
            }
            setUser(currentUser);

            const response = await fetch(`/api/guru/peringkat?ptk_id=${currentUser.ptk_id}`);
            const data = await response.json();

            if (!response.ok || data.error) {
                throw new Error(data.error || 'Data kelas gagal dimuat. Periksa koneksi lalu coba lagi.');
            }

            setClasses(data.classes || []);
            if (data.classes?.length > 0) {
                setSelectedClassId(data.classes[0].rombongan_belajar_id);
            }
        } catch (err: any) {
            setError(err.message || 'Data kelas gagal dimuat. Periksa koneksi lalu coba lagi.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadUserAndClasses();
    }, [loadUserAndClasses]);

    const fetchRankingData = useCallback(async (classId: string) => {
        if (!user?.ptk_id || !classId) return;

        setLoadingData(true);
        setError('');
        try {
            const response = await fetch(
                `/api/guru/peringkat?ptk_id=${user.ptk_id}&rombongan_belajar_id=${classId}`
            );
            const data = await response.json();

            if (!response.ok || data.error) {
                throw new Error(data.error || 'Data peringkat gagal dimuat. Pilih kelas lain atau coba lagi.');
            }

            setSubjects(data.subjects || []);
            setRankingData(data.ranking || []);
        } catch (err: any) {
            setError(err.message || 'Data peringkat gagal dimuat. Pilih kelas lain atau coba lagi.');
        } finally {
            setLoadingData(false);
        }
    }, [user]);

    useEffect(() => {
        if (selectedClassId) {
            fetchRankingData(selectedClassId);
        }
    }, [selectedClassId, fetchRankingData]);

    const selectedClassName = useMemo(
        () => classes.find((c) => c.rombongan_belajar_id === selectedClassId)?.nm_kelas || '',
        [classes, selectedClassId]
    );

    const classAverage = useMemo(() => {
        if (rankingData.length === 0) return '0.0';
        const sum = rankingData.reduce((acc, curr) => acc + curr.average, 0);
        return (sum / rankingData.length).toFixed(1);
    }, [rankingData]);

    // Kelompok peringkat yang memiliki >= 2 siswa dengan rerata dan total sama
    const tieGroups = useMemo(() => {
        const byRank = new Map<number, RankingItem[]>();
        rankingData.forEach((item) => {
            const list = byRank.get(item.rank) || [];
            list.push(item);
            byRank.set(item.rank, list);
        });
        const ties = new Map<number, RankingItem[]>();
        byRank.forEach((list, rank) => {
            if (list.length >= 2) ties.set(rank, list);
        });
        return ties;
    }, [rankingData]);

    const displayData = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        const capped =
            limitFilter === 'all'
                ? rankingData
                : rankingData.filter((item) => item.rank <= Number(limitFilter));

        if (!q) return capped;
        return capped.filter(
            (item) =>
                item.nm_siswa.toLowerCase().includes(q) ||
                (item.nisn && item.nisn.includes(q))
        );
    }, [rankingData, limitFilter, searchQuery]);

    const getRankIcon = (rank: number) => {
        if (rank === 1) return <Trophy className="h-3.5 w-3.5 text-primary" aria-hidden="true" />;
        if (rank === 2) return <Medal className="h-3.5 w-3.5 text-chart-2" aria-hidden="true" />;
        if (rank === 3) return <Medal className="h-3.5 w-3.5 text-foreground/80" aria-hidden="true" />;
        return null;
    };

    const handleCetakPeringkat = async () => {
        if (rankingData.length === 0 || !selectedClassId) {
            toast.error('Belum ada data peringkat untuk dicetak');
            return;
        }

        setGeneratingPdf(true);
        try {
            const { jsPDF, loadDejaVuFonts, generatePeringkatRaport } = await preloadPdfGenerator();
            const [sekolahRes, semesterRes, tanggalRes, kelasRes, guruRes] = await Promise.all([
                fetch('/api/sekolah'),
                fetch('/api/semester/active'),
                fetch('/api/tanggalrapor'),
                fetch('/api/kelas'),
                fetch('/api/guru'),
            ]);
            const [sekolahData, semesterData, tanggalData, kelasData, guruData] = await Promise.all([
                sekolahRes.json(),
                semesterRes.json(),
                tanggalRes.json(),
                kelasRes.json(),
                guruRes.json(),
            ]);

            const kelasInfo = (kelasData.kelas || []).find(
                (k: any) => k.rombongan_belajar_id === selectedClassId
            );
            let namaWaliKelas = kelasInfo?.nama_wali_kelas || user?.nama || 'Wali Kelas';
            if (kelasInfo?.ptk_id) {
                const guruInfo = (guruData.guru || []).find((g: any) => g.ptk_id === kelasInfo.ptk_id);
                if (guruInfo) {
                    namaWaliKelas = formatNamaDenganGelar(
                        guruInfo.nama ?? kelasInfo.nama_wali_kelas ?? namaWaliKelas,
                        guruInfo.gelar_depan,
                        guruInfo.gelar_belakang
                    );
                } else if (kelasInfo?.gelar_depan || kelasInfo?.gelar_belakang) {
                    namaWaliKelas = formatNamaDenganGelar(
                        kelasInfo.nama_wali_kelas ?? namaWaliKelas,
                        kelasInfo.gelar_depan,
                        kelasInfo.gelar_belakang
                    );
                }
            }

            const tanggalRapor = tanggalData.data?.[0];
            const doc = new jsPDF({ compress: true, floatPrecision: 2 });
            await loadDejaVuFonts(doc);

            await generatePeringkatRaport(doc, {
                namaSekolah: sekolahData.sekolah?.nama || 'SMAN 1 BANTARUJEG',
                alamatSekolah: sekolahData.sekolah?.alamat,
                kelas: selectedClassName || '-',
                semester: semesterData.data?.nama,
                siswa: rankingData,
                signature: {
                    tempat: tanggalRapor?.tempat_ttd || 'Bantarujeg',
                    tanggal: formatDate(tanggalRapor?.tanggal || new Date().toISOString()),
                    namaWaliKelas,
                    nipWaliKelas: kelasInfo?.nip_wali_kelas ? `NIP ${kelasInfo.nip_wali_kelas}` : '',
                },
            });

            const blob = doc.output('blob');
            const url = URL.createObjectURL(blob);
            const fileName = `Peringkat_10_Besar_${(selectedClassName || 'Kelas').replace(/\s+/g, '_')}.pdf`;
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
            toast.success('Daftar peringkat 10 besar berhasil dibuat');
        } catch (err) {
            const errMsg = err instanceof Error ? err.message : String(err);
            console.error('Error generating peringkat PDF:', err);
            toast.error('Gagal membuat PDF peringkat: ' + errMsg);
        } finally {
            setGeneratingPdf(false);
        }
    };

    if (loading) {
        return (
            <div className="space-y-3 pb-4">
                <Skeleton className="h-6 w-64" />
                <Skeleton className="h-20 w-full rounded-md" />
                <div className="grid grid-cols-1 gap-2 md:grid-cols-4">
                    {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-16 rounded-md" />)}
                </div>
                <Skeleton className="h-96 w-full rounded-md" />
            </div>
        );
    }

    return (
        <div className="min-w-0 max-w-full space-y-3 pb-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex flex-col gap-1">
                    <h1 className="text-xl font-semibold">Peringkat Siswa</h1>
                    <p className="text-xs text-foreground/80">
                        Peringkat dan sebaran nilai pengetahuan siswa per mata pelajaran di kelas perwalian.
                    </p>
                </div>
                <Button
                    onClick={handleCetakPeringkat}
                    disabled={generatingPdf || loadingData || rankingData.length === 0}
                    variant="outline"
                    size="sm"
                    aria-label="Cetak PDF peringkat 10 besar"
                    title="Cetak 10 besar (A4)"
                >
                    {generatingPdf ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                        <Printer className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span className="ml-1">Cetak 10 Besar</span>
                </Button>
            </div>

            {error && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-3">
                    <AlertCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
                    <span className="text-xs text-destructive">{error}</span>
                    <button
                        type="button"
                        onClick={() => (selectedClassId ? fetchRankingData(selectedClassId) : loadUserAndClasses())}
                        className="inline-flex min-h-[44px] items-center text-xs font-semibold text-destructive underline underline-offset-2"
                    >
                        Coba lagi
                    </button>
                </div>
            )}

            {/* Filter kontrol */}
            <div className="rounded-md border border-foreground/30 bg-card p-3">
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    <div className="flex flex-col gap-1">
                        <Label htmlFor="class-select" className="text-xs font-medium text-foreground/80">
                            Pilih Kelas Perwalian
                        </Label>
                        <Select
                            value={selectedClassId}
                            onValueChange={(value) => {
                                setSelectedClassId(value);
                                setSearchQuery('');
                            }}
                            disabled={loadingData || classes.length === 0}
                        >
                            <SelectTrigger id="class-select" aria-label="Pilih kelas perwalian">
                                <SelectValue placeholder="Pilih kelas..." />
                            </SelectTrigger>
                            <SelectContent>
                                {classes.map((cls) => (
                                    <SelectItem key={cls.rombongan_belajar_id} value={cls.rombongan_belajar_id} className="text-xs">
                                        {cls.nm_kelas}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="flex flex-col gap-1">
                        <Label htmlFor="search-siswa" className="text-xs font-medium text-foreground/80">
                            Cari Siswa
                        </Label>
                        <div className="relative">
                            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-foreground/80" aria-hidden="true" />
                            <Input
                                id="search-siswa"
                                placeholder="Cari nama atau NISN..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="pl-8 text-xs"
                            />
                        </div>
                    </div>

                    <div className="flex flex-col gap-1">
                        <Label htmlFor="limit-select" className="text-xs font-medium text-foreground/80">
                            Tampilkan Peringkat
                        </Label>
                        <Select value={limitFilter} onValueChange={(v) => setLimitFilter(v as typeof limitFilter)}>
                            <SelectTrigger id="limit-select" aria-label="Batas peringkat">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all" className="text-xs">Semua siswa</SelectItem>
                                <SelectItem value="3" className="text-xs">3 besar</SelectItem>
                                <SelectItem value="5" className="text-xs">5 besar</SelectItem>
                                <SelectItem value="10" className="text-xs">10 besar</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </div>

            {/* Ringkasan metrik */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                <div className="flex items-center gap-3 rounded-md border border-foreground/30 bg-card px-3 py-2.5">
                    <div className="rounded-md bg-muted p-1.5">
                        <User className="h-3.5 w-3.5 text-foreground/80" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                        <p className="text-[11px] font-medium text-foreground/80">Total Siswa</p>
                        <p className="text-lg font-semibold leading-tight tabular-nums">{rankingData.length}</p>
                    </div>
                </div>

                <div className="flex items-center gap-3 rounded-md border border-foreground/30 bg-card px-3 py-2.5">
                    <div className="rounded-md bg-muted p-1.5">
                        <Star className="h-3.5 w-3.5 text-foreground/80" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                        <p className="text-[11px] font-medium text-foreground/80">Rerata Tertinggi</p>
                        <p className="text-lg font-semibold leading-tight tabular-nums text-primary">
                            {rankingData.length > 0 ? rankingData[0].average.toFixed(2) : '-'}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-3 rounded-md border border-foreground/30 bg-card px-3 py-2.5">
                    <div className="rounded-md bg-muted p-1.5">
                        <Trophy className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                        <p className="text-[11px] font-medium text-foreground/80">Peringkat 1</p>
                        <p className="truncate text-xs font-semibold leading-tight">
                            {rankingData.length > 0 ? rankingData[0].nm_siswa : '-'}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-3 rounded-md border border-foreground/30 bg-card px-3 py-2.5">
                    <div className="rounded-md bg-muted p-1.5">
                        <Medal className="h-3.5 w-3.5 text-foreground/80" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                        <p className="text-[11px] font-medium text-foreground/80">Rerata Kelas</p>
                        <p className="text-lg font-semibold leading-tight tabular-nums">{classAverage}</p>
                    </div>
                </div>
            </div>

            {/* Tabel peringkat */}
            <div className="w-full min-w-0 max-w-full overflow-hidden rounded-md border border-foreground/30 bg-card">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-foreground/30 bg-table-header px-3 py-2 text-table-header-foreground">
                    <h2 className="text-sm font-semibold">
                        Daftar Peringkat {selectedClassName}
                    </h2>
                    <p className="text-[11px] font-medium tabular-nums">
                        {displayData.length} dari {rankingData.length} siswa
                    </p>
                </div>

                <div className="p-3">
                    <div className="overflow-x-auto rounded-md border border-foreground/25">
                        <Table className="border-collapse [&_tr]:border-foreground/25">
                            <TableHeader className="bg-table-header [&_th]:text-table-header-foreground">
                                <TableRow className="hover:bg-transparent">
                                    <TableHead className="sticky left-0 z-10 w-[62px] border-r border-foreground/25 bg-table-header text-center">
                                        Rank
                                    </TableHead>
                                    <TableHead className="sticky left-[62px] z-10 min-w-[200px] border-r border-foreground/25 bg-table-header">
                                        Nama Siswa
                                    </TableHead>
                                    <TableHead className="w-[112px] min-w-[112px] whitespace-nowrap border-r border-foreground/25 px-2 text-center">NISN</TableHead>

                                    {subjects.map((sub) => (
                                        <TableHead
                                            key={sub.mata_pelajaran_id}
                                            className="min-w-[52px] border-r border-foreground/25 px-1 text-center"
                                            title={sub.nm_mapel}
                                        >
                                            <span>{sub.nm_ringkas || sub.nm_mapel.substring(0, 5)}</span>
                                        </TableHead>
                                    ))}

                                    <TableHead className="min-w-[68px] border-r border-foreground/25 bg-table-header text-center">Total</TableHead>
                                    <TableHead className="min-w-[68px] border-r border-foreground/25 bg-table-header text-center">Rerata</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loadingData ? (
                                    Array.from({ length: 10 }).map((_, i) => (
                                        <TableRow key={i}>
                                            <TableCell className="sticky left-0 z-[1] bg-card py-1.5 text-center">
                                                <Skeleton className="mx-auto h-3 w-6" />
                                            </TableCell>
                                            <TableCell className="sticky left-[62px] z-[1] bg-card py-1.5">
                                                <Skeleton className="h-3 w-full" />
                                            </TableCell>
                                            <TableCell className="py-1.5"><Skeleton className="mx-auto h-3 w-12" /></TableCell>
                                            {subjects.map((s) => (
                                                <TableCell key={s.mata_pelajaran_id} className="py-1.5">
                                                    <Skeleton className="mx-auto h-3 w-6" />
                                                </TableCell>
                                            ))}
                                            <TableCell className="py-1.5"><Skeleton className="mx-auto h-3 w-8" /></TableCell>
                                            <TableCell className="py-1.5"><Skeleton className="mx-auto h-3 w-8" /></TableCell>
                                        </TableRow>
                                    ))
                                ) : displayData.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={subjects.length + 5} className="h-32 text-center text-xs font-medium text-foreground/80">
                                            {!selectedClassId
                                                ? 'Belum ada kelas perwalian pada semester aktif. Hubungi administrator sekolah untuk pendataan wali kelas.'
                                                : rankingData.length === 0
                                                    ? 'Belum ada nilai untuk kelas ini. Tunggu guru mapel mengisi nilai semester berjalan.'
                                                    : 'Tidak ada siswa yang sesuai pencarian atau batas peringkat. Ubah filter untuk melihat semua siswa.'}
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    displayData.map((item) => {
                                        const isTopThree = item.rank <= 3;
                                        const isTied = tieGroups.has(item.rank);
                                        return (
                                            <TableRow
                                                key={item.peserta_didik_id}
                                                className={cn(
                                                    'hover:bg-muted/50',
                                                    isTopThree && 'bg-muted/40'
                                                )}
                                            >
                                                <TableCell
                                                    className={cn(
                                                        'sticky left-0 z-[5] w-[62px] border-r border-foreground/25 bg-card px-1 py-1.5 text-center',
                                                        isTopThree && 'shadow-[inset_3px_0_0_hsl(var(--primary))]'
                                                    )}
                                                >
                                                    <div className="flex flex-col items-center justify-center gap-0.5">
                                                        <div className="flex items-center justify-center gap-1">
                                                            {getRankIcon(item.rank)}
                                                            <span className={cn('tabular-nums', isTopThree ? 'text-xs font-semibold' : 'text-[11px] text-foreground/80')}>
                                                                {item.rank}
                                                            </span>
                                                        </div>
                                                        {isTied && (
                                                            <span className="rounded bg-accent px-1 py-0.5 text-[9px] font-semibold leading-none text-accent-foreground">
                                                                Seri
                                                            </span>
                                                        )}
                                                    </div>
                                                </TableCell>
                                                <TableCell className="sticky left-[62px] z-[5] min-w-[200px] border-r border-foreground/25 bg-card px-3 py-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleCopyName(item.peserta_didik_id, item.nm_siswa)}
                                                        title="Klik untuk salin nama"
                                                        className="group/copy flex w-full items-center justify-between gap-1.5 text-left"
                                                    >
                                                        <span className="max-w-[170px] truncate text-xs font-medium text-foreground">
                                                            {item.nm_siswa}
                                                        </span>
                                                        {copiedId === item.peserta_didik_id ? (
                                                            <Check className="h-3 w-3 shrink-0 text-primary" aria-hidden="true" />
                                                        ) : (
                                                            <Copy className="h-3 w-3 shrink-0 text-foreground/80 opacity-0 transition-opacity group-hover/copy:opacity-100" aria-hidden="true" />
                                                        )}
                                                    </button>
                                                </TableCell>
                                                <TableCell className="whitespace-nowrap border-r border-foreground/25 px-2 py-1.5 text-center text-[11px] font-mono tabular-nums text-foreground/80">
                                                    {item.nisn || '-'}
                                                </TableCell>

                                                {subjects.map((sub) => {
                                                    const val = item.grades[sub.mata_pelajaran_id];
                                                    return (
                                                        <TableCell
                                                            key={sub.mata_pelajaran_id}
                                                            className={cn(
                                                                'px-1 py-1.5 text-center text-[11px] tabular-nums',
                                                                val !== undefined && val < 75 ? 'bg-destructive/10 font-medium text-destructive' : 'text-foreground'
                                                            )}
                                                        >
                                                            {val ?? '-'}
                                                        </TableCell>
                                                    );
                                                })}

                                                <TableCell className="border-r border-foreground/25 px-2 py-1.5 text-center text-[11px] font-medium tabular-nums text-foreground/80">
                                                    {item.total}
                                                </TableCell>
                                                <TableCell className="border-r border-foreground/25 px-2 py-1.5 text-center text-[11px] font-semibold tabular-nums text-foreground">
                                                    {item.average.toFixed(2)}
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-foreground/80">
                <p>
                    Total dan rerata dihitung dari mata pelajaran yang sudah terisi. Nilai di bawah 75 ditandai merah.
                </p>
                <p>Arahkan kursor ke singkatan mapel untuk melihat nama lengkap.</p>
            </div>
        </div>
    );
}
