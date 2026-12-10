'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Trophy, Medal, Star, Info, ChevronRight, User, Users, Filter, Copy, Check } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { Switch } from '@/components/ui/switch';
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
        if (rank === 1) return <Trophy className="h-4 w-4 text-yellow-500" />;
        if (rank === 2) return <Medal className="h-4 w-4 text-muted-foreground" />;
        if (rank === 3) return <Medal className="h-4 w-4 text-amber-600" />;
        return null;
    };

    // Filter data based on limit
    const displayData = limit ? rankingData.slice(0, parseInt(limit)) : rankingData;

    if (loading) {
        return (
            <div className="space-y-3">
                <Skeleton className="h-10 w-64" />
                <Card className="rounded-md border bg-card">
                    <CardHeader>
                        <Skeleton className="h-6 w-48" />
                    </CardHeader>
                    <CardContent>
                        <Skeleton className="h-64 w-full" />
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="space-y-3 w-full max-w-full min-w-0 overflow-x-hidden text-slate-900">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    
                    <h1 className="text-base font-semibold">Peringkat Siswa (Admin)
                    </h1>
                </div>

                <div className="flex items-center bg-white p-1 rounded-lg border shadow-sm">
                    <button
                        onClick={() => setRankingMode('class')}
                        className={cn(
                            "px-4 py-1.5 text-xs font-medium rounded-md transition-all flex items-center gap-2",
                            rankingMode === 'class' ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted/50"
                        )}
                    >
                        <User className="h-3.5 w-3.5" />
                        Per Kelas
                    </button>
                    <button
                        onClick={() => setRankingMode('grade')}
                        className={cn(
                            "px-4 py-1.5 text-xs font-medium rounded-md transition-all flex items-center gap-2",
                            rankingMode === 'grade' ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted/50"
                        )}
                    >
                        <Users className="h-3.5 w-3.5" />
                        Per Angkatan
                    </button>
                </div>
            </div>
            
            <Card className="rounded-md border bg-card">
                <CardContent className="pt-6">
                    <div className="flex flex-col lg:flex-row lg:items-center gap-6">
                        {rankingMode === 'class' ? (
                            <div className="flex items-center gap-4 flex-1">
                                <Label htmlFor="class-select" className="text-sm font-medium text-gray-700 min-w-[100px]">
                                    Pilih Kelas :
                                </Label>
                                <div className="flex-1 max-w-sm">
                                    <Select
                                        value={selectedClassId}
                                        onValueChange={setSelectedClassId}
                                        disabled={loadingData}
                                    >
                                        <SelectTrigger id="class-select" className="bg-white border-input focus:ring-ring">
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
                            <div className="flex items-center gap-4 flex-1">
                                <Label htmlFor="grade-select" className="text-sm font-medium text-gray-700 min-w-[100px]">
                                    Pilih Tingkat :
                                </Label>
                                <div className="flex-1 max-w-sm">
                                    <Select
                                        value={selectedGrade}
                                        onValueChange={setSelectedGrade}
                                        disabled={loadingData}
                                    >
                                        <SelectTrigger id="grade-select" className="bg-white border-input focus:ring-ring">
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

                        <div className="flex items-center gap-4">
                            <Label htmlFor="limit-input" className="text-sm font-medium text-gray-700 whitespace-nowrap">
                                Batas Peringkat :
                            </Label>
                            <div className="relative w-32">
                                <Input
                                    id="limit-input"
                                    type="number"
                                    placeholder="Semua"
                                    value={limit}
                                    onChange={(e) => setLimit(e.target.value)}
                                    className="pl-8 bg-white border-input"
                                />
                                <Filter className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                            </div>
                            <span className="text-[11px] text-gray-400 italic">Kosongkan untuk menampilkan semua</span>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="border-none shadow-sm bg-card">
                    <CardContent className="pt-4 flex items-center gap-3">
                        <div className="p-2 bg-muted rounded-sm">
                            <User className="h-5 w-5 text-muted-foreground" />
                        </div>
                        <div>
                            <p className="text-xs text-muted-foreground font-medium tracking-normal">Total Siswa</p>
                            <p className="text-lg font-semibold">{rankingData.length} Siswa</p>
                        </div>
                    </CardContent>
                </Card>
                <Card className="border-none shadow-sm bg-emerald-50/50">
                    <CardContent className="pt-4 flex items-center gap-3">
                        <div className="p-2 bg-emerald-100 rounded-lg">
                            <Star className="h-5 w-5 text-emerald-700" />
                        </div>
                        <div>
                            <p className="text-xs text-emerald-700 font-medium tracking-normal">Nilai Tertinggi</p>
                            <p className="text-lg font-semibold">
                                {rankingData.length > 0 ? rankingData[0].average : 0}
                            </p>
                        </div>
                    </CardContent>
                </Card>
                <Card className="border-none shadow-sm bg-amber-50/50">
                    <CardContent className="pt-4 flex items-center gap-3">
                        <div className="p-2 bg-amber-100 rounded-lg">
                            <Trophy className="h-5 w-5 text-amber-600" />
                        </div>
                        <div>
                            <p className="text-xs text-amber-600 font-medium tracking-normal">Peringkat 1 {rankingMode === 'grade' ? 'Angkatan' : ''}</p>
                            <p className="text-sm font-medium text-amber-900 truncate max-w-[150px]">
                                {rankingData.length > 0 ? rankingData[0].nm_siswa : '-'}
                            </p>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {error && (
                <Alert variant="destructive" className="rounded-md">
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}

            <Card className="rounded-md border bg-card overflow-hidden w-full max-w-full min-w-0">
                <CardContent className="p-0">
                    <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-gray-300">
                        <Table className="border-collapse">
                            <TableHeader className="bg-muted/50">
                                <TableRow className="hover:bg-transparent border-none">
                                    <TableHead className="text-muted-foreground font-medium w-[45px] py-1.5 h-auto text-[11px] border-r border-border text-center sticky left-0 z-[5] bg-muted/50">
                                        Rank
                                    </TableHead>
                                    <TableHead className="text-muted-foreground font-medium border-r border-border min-w-[200px] py-1.5 h-auto text-[11px] sticky left-[45px] z-[5] bg-muted/50">
                                        Nama Siswa / Kelas
                                    </TableHead>
                                    <TableHead className="text-muted-foreground font-medium border-r border-border text-center py-1.5 h-auto text-[11px] px-2">
                                        NISN
                                    </TableHead>
                                    
                                    {rankingMode === 'class' && subjects.map((sub) => (
                                        <TableHead 
                                            key={sub.mata_pelajaran_id}
                                            className="text-muted-foreground font-medium border-r border-border text-center text-[9px] min-w-[50px] px-1 py-1 h-auto"
                                            title={sub.nm_mapel}
                                        >
                                            <div className="flex flex-col items-center leading-[1.1]">
                                                <span>{sub.nm_ringkas || sub.nm_mapel.substring(0, 5)}</span>
                                            </div>
                                        </TableHead>
                                    ))}

                                    <TableHead className="text-muted-foreground font-medium border-r border-border text-center py-1.5 h-auto text-[11px] bg-muted/50 min-w-[70px]">Total</TableHead>
                                    <TableHead className="text-muted-foreground font-medium border-r border-border text-center py-1.5 h-auto text-[11px] bg-muted/50 min-w-[70px]">Rata²</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loadingData ? (
                                    Array.from({ length: 10 }).map((_, i) => (
                                        <TableRow key={i} className="h-8">
                                            <TableCell className="sticky left-0 z-[1] bg-white text-center py-1.5">
                                                <Skeleton className="h-3 w-4 mx-auto" />
                                            </TableCell>
                                            <TableCell className="sticky left-[45px] z-[1] bg-white py-1.5">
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
                                        <TableCell colSpan={subjects.length + 6} className="h-32 text-center text-muted-foreground italic">
                                            {selectedClassId || selectedGrade ? 'Tidak ada data nilai tersedia' : 'Pilih filter untuk melihat peringkat'}
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    displayData.map((item, index) => (
                                        <TableRow 
                                            key={item.peserta_didik_id} 
                                            className={cn(
                                                "hover:bg-accent/50 transition-colors border-b border-border",
                                                index % 2 === 0 ? 'bg-white' : 'bg-background/20'
                                            )}
                                        >
                                            <TableCell className={cn(
                                                "text-center font-medium border-r sticky left-0 z-[1] w-[45px] py-1.5 px-1",
                                                index % 2 === 0 ? 'bg-white' : 'bg-background/50'
                                            )}>
                                                <div className="flex items-center justify-center gap-1 scale-90">
                                                    {getRankIcon(item.rank)}
                                                    <span className={cn(item.rank <= 3 ? "text-sm font-semibold text-foreground" : "text-[11px] text-gray-500")}>
                                                        {item.rank}
                                                    </span>
                                                </div>
                                            </TableCell>
                                            <TableCell className={cn(
                                                "font-medium border-r sticky left-[45px] z-[1] min-w-[200px] py-1.5 px-3",
                                                index % 2 === 0 ? 'bg-white' : 'bg-background/50'
                                            )}>
                                                <div className="flex flex-col leading-tight">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleCopyName(item.peserta_didik_id, item.nm_siswa)}
                                                        title="Klik untuk salin nama"
                                                        className="group/copy flex items-center gap-1.5 text-left w-fit cursor-pointer select-none"
                                                    >
                                                        <span className="text-[11px] font-semibold uppercase text-foreground truncate max-w-[190px] group-hover/copy:text-foreground transition-colors">
                                                            {item.nm_siswa}
                                                        </span>
                                                        {copiedId === item.peserta_didik_id ? (
                                                            <Check className="h-3 w-3 text-emerald-500 shrink-0" />
                                                        ) : (
                                                            <Copy className="h-3 w-3 text-muted-foreground group-hover/copy:text-muted-foreground shrink-0 opacity-0 group-hover/copy:opacity-100 transition-opacity" />
                                                        )}
                                                    </button>
                                                    <span className="text-[10px] text-foreground font-medium tracking-normal">{item.nm_kelas}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-center text-[10px] text-gray-500 border-r border-border py-1.5 px-2">
                                                {item.nisn || '-'}
                                            </TableCell>
                                            
                                            {rankingMode === 'class' && subjects.map((sub) => {
                                                const val = item.grades[sub.mata_pelajaran_id];
                                                return (
                                                    <TableCell 
                                                        key={sub.mata_pelajaran_id} 
                                                        className={cn(
                                                            "text-center border-r border-border text-[11px] py-1.5 px-1",
                                                            val && val < 75 ? "text-red-500 font-medium bg-red-50/5" : "text-gray-600"
                                                        )}
                                                    >
                                                        {val ?? '-'}
                                                    </TableCell>
                                                );
                                            })}

                                            <TableCell className="text-center font-medium text-foreground border-r border-border bg-muted/40 py-1.5 px-2 text-[11px]">
                                                {item.total}
                                            </TableCell>
                                            <TableCell className="text-center border-r border-border bg-amber-50/20 py-1.5 px-2">
                                                <span className="font-medium text-amber-700 text-[11px]">{item.average}</span>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-1">
                <div className="text-[11px] text-gray-500 italic flex items-center gap-1.5">
                    <ChevronRight className="h-3 w-3 text-muted-foreground" />
                    <span>
                        {rankingMode === 'grade' 
                            ? "Pada mode Angkatan, ranking dihitung berdasarkan akumulasi seluruh mata pelajaran yang diambil siswa di tingkat tersebut."
                            : "Nama mata pelajaran ditampilkan dalam kode/singkatan. Detail lengkap muncul saat kursor diarahkan ke judul kolom."
                        }
                    </span>
                </div>
                <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5">
                        <div className="h-3 w-3 rounded-sm bg-yellow-400" />
                        <span className="text-[10px] font-medium text-gray-600">Peringkat 1</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <div className="h-3 w-3 rounded-sm bg-slate-400" />
                        <span className="text-[10px] font-medium text-gray-600">Peringkat 2</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <div className="h-3 w-3 rounded-sm bg-amber-600" />
                        <span className="text-[10px] font-medium text-gray-600">Peringkat 3</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
