'use client';

import { useEffect, useState, useCallback } from 'react';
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
import { Trophy, Medal, Star, ChevronRight, User, Users, Filter, Copy, Check, AlertCircle } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { useSemester } from '@/components/providers/semester-context';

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
    nm_kelas: string;
    grades: Record<string, number>;
    total: number;
    average: number;
    rank: number;
}

export default function AdminPeringkatKelasPage() {
    const { activeSemester } = useSemester();
    const [classes, setClasses] = useState<ClassInfo[]>([]);
    const [rankingMode, setRankingMode] = useState<'class' | 'grade'>('class');
    const [selectedClassId, setSelectedClassId] = useState<string>('');
    const [selectedGrade, setSelectedGrade] = useState<string>('10');
    const [limit, setLimit] = useState<string>(''); // Empty means all
    const [subjects, setSubjects] = useState<Subject[]>([]);
    const [rankingData, setRankingData] = useState<RankingItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadingData, setLoadingData] = useState(false);
    const [error, setError] = useState('');
    const [copiedId, setCopiedId] = useState<string | null>(null);

    const handleCopyName = useCallback(async (id: string, name: string) => {
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(name);
            } else {
                // Fallback untuk browser tanpa Clipboard API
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

    useEffect(() => {
        const loadClasses = async () => {
            try {
                const semesterId = activeSemester?.semester_id;
                const url = `/api/admin/peringkat${semesterId ? `?semester_id=${semesterId}` : ''}`;
                
                const response = await fetch(url);
                const data = await response.json();

                if (data.error) throw new Error(data.error);

                setClasses(data.classes || []);
                if (data.classes?.length > 0) {
                    setSelectedClassId(data.classes[0].rombongan_belajar_id);
                }
            } catch (err: any) {
                setError(err.message || 'Gagal memuat data kelas');
            } finally {
                setLoading(false);
            }
        };

        if (activeSemester) {
            loadClasses();
        }
    }, [activeSemester]);

    const fetchRankingData = useCallback(async (mode: 'class' | 'grade', id: string) => {
        if (!id) return;

        setLoadingData(true);
        setError('');
        try {
            const semesterId = activeSemester?.semester_id;
            const semesterParam = semesterId ? `&semester_id=${semesterId}` : '';
            
            const url = mode === 'class' 
                ? `/api/admin/peringkat?rombongan_belajar_id=${id}${semesterParam}`
                : `/api/admin/peringkat?tingkat_pendidikan_id=${id}${semesterParam}`;
                
            const response = await fetch(url);
            const data = await response.json();

            if (data.error) throw new Error(data.error);

            setSubjects(data.subjects || []);
            setRankingData(data.ranking || []);
        } catch (err: any) {
            setError(err.message || 'Gagal memuat data peringkat');
        } finally {
            setLoadingData(false);
        }
    }, [activeSemester]);

    useEffect(() => {
        if (rankingMode === 'class' && selectedClassId) {
            fetchRankingData('class', selectedClassId);
        } else if (rankingMode === 'grade' && selectedGrade) {
            fetchRankingData('grade', selectedGrade);
        }
    }, [rankingMode, selectedClassId, selectedGrade, fetchRankingData]);

    const getRankIcon = (rank: number) => {
        if (rank === 1) return <Trophy className="h-4 w-4 text-foreground" />;
        if (rank === 2) return <Medal className="h-4 w-4 text-foreground/60" />;
        if (rank === 3) return <Medal className="h-4 w-4 text-foreground" />;
        return null;
    };

    // Filter data based on limit
    const displayData = limit ? rankingData.slice(0, parseInt(limit)) : rankingData;

    if (loading) {
        return (
            <div className="space-y-3 pb-4">
                <Skeleton className="h-6 w-64" />
                <Skeleton className="h-20 w-full rounded-md" />
                <Skeleton className="h-96 w-full rounded-md" />
            </div>
        );
    }

    return (
        <div className="space-y-3 w-full max-w-full min-w-0 overflow-x-hidden pb-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <h1 className="text-xl font-semibold">Peringkat Siswa</h1>

                <div className="flex items-center gap-1 rounded-md border border-foreground/30 bg-muted p-1">
                    <button
                        onClick={() => setRankingMode('class')}
                        className={cn(
"flex items-center gap-1.5 rounded-sm px-3 py-1 text-xs font-medium transition-colors",
                            rankingMode === 'class' ? "bg-primary text-primary-foreground" : "text-foreground/80 hover:bg-card"
                        )}
                    >
                        <User className="h-3.5 w-3.5" />
                        Per Kelas
                    </button>
                    <button
                        onClick={() => setRankingMode('grade')}
                        className={cn(
"flex items-center gap-1.5 rounded-sm px-3 py-1 text-xs font-medium transition-colors",
                            rankingMode === 'grade' ? "bg-primary text-primary-foreground" : "text-foreground/80 hover:bg-card"
                        )}
                    >
                        <Users className="h-3.5 w-3.5" />
                        Per Angkatan
                    </button>
                </div>
            </div>
            
            <div className="rounded-md border border-foreground/30 bg-card p-3">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
                        {rankingMode === 'class' ? (
                            <div className="flex flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
                                <Label htmlFor="class-select" className="min-w-[100px] text-xs font-medium text-foreground/80">
                                    Pilih Kelas
                                </Label>
                                <div className="w-full max-w-sm flex-1">
                                    <Select
                                        value={selectedClassId}
                                        onValueChange={setSelectedClassId}
                                        disabled={loadingData}
                                    >
                                        <SelectTrigger id="class-select" aria-label="Pilih kelas">
                                            <SelectValue placeholder="Pilih kelas..." />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {classes.map((cls) => (
                                                <SelectItem key={cls.rombongan_belajar_id} value={cls.rombongan_belajar_id}>
                                                    {cls.nm_kelas}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        ) : (
                            <div className="flex flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
                                <Label htmlFor="grade-select" className="min-w-[100px] text-xs font-medium text-foreground/80">
                                    Pilih Tingkat
                                </Label>
                                <div className="w-full max-w-sm flex-1">
                                    <Select
                                        value={selectedGrade}
                                        onValueChange={setSelectedGrade}
                                        disabled={loadingData}
                                    >
                                        <SelectTrigger id="grade-select" aria-label="Pilih tingkat">
                                            <SelectValue placeholder="Pilih tingkat..." />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="10">Tingkat 10 (Kelas X)</SelectItem>
                                            <SelectItem value="11">Tingkat 11 (Kelas XI)</SelectItem>
                                            <SelectItem value="12">Tingkat 12 (Kelas XII)</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        )}

                        <div className="flex flex-col gap-1">
                            <Label htmlFor="limit-input" className="text-xs font-medium text-foreground/80">
                                Batas Peringkat
                            </Label>
                            <div className="flex items-center gap-2">
                                <div className="relative w-28">
                                    <Input
                                        id="limit-input"
                                        type="number"
                                        placeholder="Semua"
                                        value={limit}
                                        onChange={(e) => setLimit(e.target.value)}
                                        className="pl-8"
                                    />
                                    <Filter className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-foreground/80" aria-hidden="true" />
                                </div>
                                <span className="text-[11px] text-foreground/80">Kosongkan untuk semua</span>
                            </div>
                        </div>
                    </div>
            </div>

            <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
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
                        <p className="text-[11px] font-medium text-foreground/80">Nilai Tertinggi</p>
                        <p className="text-lg font-semibold leading-tight tabular-nums">
                            {rankingData.length > 0 ? rankingData[0].average : 0}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-3 rounded-md border border-foreground/30 bg-card px-3 py-2.5">
                    <div className="rounded-md bg-muted p-1.5">
                        <Trophy className="h-3.5 w-3.5 text-foreground/80" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                        <p className="text-[11px] font-medium text-foreground/80">Peringkat 1 {rankingMode === 'grade' ? 'Angkatan' : ''}</p>
                        <p className="truncate text-xs font-medium leading-tight">
                            {rankingData.length > 0 ? rankingData[0].nm_siswa : '-'}
                        </p>
                    </div>
                </div>
            </div>

            {error && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-3">
                    <AlertCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
                    <span className="text-xs text-destructive">{error}</span>
                </div>
            )}

            <div className="w-full min-w-0 max-w-full overflow-hidden rounded-md border border-foreground/30 bg-card">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-foreground/30 bg-table-header px-3 py-2 text-table-header-foreground">
                    <h2 className="text-sm font-semibold">Daftar Peringkat</h2>
                    <p className="text-[11px] font-medium tabular-nums">{displayData.length} siswa</p>
                </div>
                <div className="p-3">
                    <div className="overflow-x-auto rounded-md border border-foreground/25">
                        <Table className="border-collapse [&_tr]:border-foreground/25">
                            <TableHeader className="bg-table-header [&_th]:text-table-header-foreground">
                                <TableRow className="hover:bg-transparent border-none">
                                    <TableHead className="sticky left-0 z-[5] w-[45px] border-r border-foreground/25 bg-table-header text-center">
                                        Rank
                                    </TableHead>
                                    <TableHead className="sticky left-[45px] z-[5] min-w-[200px] border-r border-foreground/25 bg-table-header">
                                        Nama Siswa
                                    </TableHead>
                                    <TableHead className="border-r border-foreground/25 px-2 text-center">NISN</TableHead>
                                    
                                    {rankingMode === 'class' && subjects.map((sub) => (
                                        <TableHead 
                                            key={sub.mata_pelajaran_id}
                                            className="min-w-[50px] border-r border-foreground/25 px-1 text-center"
                                            title={sub.nm_mapel}
                                        >
                                            <div className="flex flex-col items-center leading-[1.1]">
                                                <span>{sub.nm_ringkas || sub.nm_mapel.substring(0, 5)}</span>
                                            </div>
                                        </TableHead>
                                    ))}

                                    <TableHead className="min-w-[70px] border-r border-foreground/25 bg-table-header text-center">Total</TableHead>
                                    <TableHead className="min-w-[70px] bg-table-header text-center">Rata-rata</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loadingData ? (
                                    Array.from({ length: 10 }).map((_, i) => (
                                        <TableRow key={i}>
                                            <TableCell className="sticky left-0 z-[1] bg-card py-1.5 text-center">
                                                <Skeleton className="h-3 w-4 mx-auto" />
                                            </TableCell>
                                            <TableCell className="sticky left-[45px] z-[1] bg-card py-1.5">
                                                <div className="space-y-1">
                                                    <Skeleton className="h-3 w-full" />
                                                    <Skeleton className="h-2 w-1/2" />
                                                </div>
                                            </TableCell>
                                            <TableCell className="py-1.5"><Skeleton className="h-3 w-12 mx-auto" /></TableCell>
                                            {rankingMode === 'class' && subjects.map((s) => (
                                                <TableCell key={s.mata_pelajaran_id} className="py-1.5"><Skeleton className="h-3 w-6 mx-auto" /></TableCell>
                                            ))}
                                            <TableCell className="py-1.5"><Skeleton className="h-3 w-8 mx-auto" /></TableCell>
                                            <TableCell className="py-1.5"><Skeleton className="h-3 w-8 mx-auto" /></TableCell>
                                        </TableRow>
                                    ))
                                ) : displayData.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={subjects.length + 6} className="h-32 text-center text-xs font-medium text-foreground/80">
                                            {selectedClassId || selectedGrade
                                                ? 'Belum ada data nilai untuk pilihan ini.'
                                                : 'Pilih kelas atau tingkat untuk melihat peringkat.'}
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    displayData.map((item, index) => (
                                        <TableRow 
                                            key={item.peserta_didik_id} 
                                            className="hover:bg-muted/50"
                                        >
                                            <TableCell className="sticky left-0 z-[1] w-[45px] border-r border-foreground/25 bg-card px-1 py-1.5 text-center">
                                                <div className="flex items-center justify-center gap-1 scale-90">
                                                    {getRankIcon(item.rank)}
                                                    <span className={item.rank <= 3 ? "text-sm font-semibold text-foreground" : "text-[11px] text-foreground/80"}>
                                                        {item.rank}
                                                    </span>
                                                </div>
                                            </TableCell>
                                            <TableCell className="sticky left-[45px] z-[1] min-w-[200px] border-r border-foreground/25 bg-card px-3 py-1.5">
                                                <div className="flex flex-col leading-tight">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleCopyName(item.peserta_didik_id, item.nm_siswa)}
                                                        title="Klik untuk salin nama"
                                                        className="group/copy flex w-fit cursor-pointer select-none items-center gap-1.5 text-left"
                                                    >
                                                        <span className="max-w-[190px] truncate text-[11px] font-semibold text-foreground">
                                                            {item.nm_siswa}
                                                        </span>
                                                        {copiedId === item.peserta_didik_id ? (
                                                            <Check className="h-3 w-3 text-primary shrink-0" />
                                                        ) : (
                                                            <Copy className="h-3 w-3 shrink-0 text-foreground/80 opacity-0 transition-opacity group-hover/copy:opacity-100" aria-hidden="true" />
                                                        )}
                                                    </button>
                                                </div>
                                            </TableCell>
                                            <TableCell className="border-r border-foreground/25 px-2 py-1.5 text-center text-[11px] font-mono tabular-nums text-foreground/80">
                                                {item.nisn || '-'}
                                            </TableCell>
                                            
                                            {rankingMode === 'class' && subjects.map((sub) => {
                                                const val = item.grades[sub.mata_pelajaran_id];
                                                return (
                                                    <TableCell 
                                                        key={sub.mata_pelajaran_id} 
                                                        className={cn(
"px-1 py-1.5 text-center text-[11px] tabular-nums",
                                                            val && val < 75 ? "bg-destructive/10 font-medium text-destructive" : "text-foreground"
                                                        )}
                                                    >
                                                        {val ?? '-'}
                                                    </TableCell>
                                                );
                                            })}

                                            <TableCell className="border-r border-foreground/25 px-2 py-1.5 text-center text-[11px] font-medium tabular-nums text-foreground/80">
                                                {item.total}
                                            </TableCell>
                                            <TableCell className="px-2 py-1.5 text-center">
                                                <span className="text-[11px] font-semibold tabular-nums text-foreground">{item.average}</span>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </div>
            </div>

            <div className="flex flex-col gap-2 px-1 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-1.5 text-[11px] text-foreground/80">
                    <ChevronRight className="h-3 w-3" aria-hidden="true" />
                    <span>
                        {rankingMode === 'grade' 
                            ? "Pada mode Angkatan, ranking dihitung berdasarkan akumulasi seluruh mata pelajaran yang diambil siswa di tingkat tersebut."
                            : "Nama mata pelajaran ditampilkan dalam kode/singkatan. Detail lengkap muncul saat kursor diarahkan ke judul kolom."
                        }
                    </span>
                </div>
            </div>
        </div>
    );
}
