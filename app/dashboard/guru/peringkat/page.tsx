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
import { getCurrentUser } from '@/lib/auth-client';
import { Trophy, Medal, Star, Info, ChevronRight, User } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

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
}

export default function PeringkatKelasPage() {
    const [user, setUser] = useState<any>(null);
    const [classes, setClasses] = useState<ClassInfo[]>([]);
    const [selectedClassId, setSelectedClassId] = useState<string>('');
    const [subjects, setSubjects] = useState<Subject[]>([]);
    const [rankingData, setRankingData] = useState<RankingItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadingData, setLoadingData] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        const loadUserAndClasses = async () => {
            try {
                const currentUser = await getCurrentUser();
                setUser(currentUser);

                if (currentUser?.ptk_id) {
                    const response = await fetch(`/api/guru/peringkat?ptk_id=${currentUser.ptk_id}`);
                    const data = await response.json();

                    if (data.error) throw new Error(data.error);

                    setClasses(data.classes || []);
                    if (data.classes?.length > 0) {
                        setSelectedClassId(data.classes[0].rombongan_belajar_id);
                    }
                }
            } catch (err: any) {
                setError(err.message || 'Gagal memuat data kelas');
            } finally {
                setLoading(false);
            }
        };

        loadUserAndClasses();
    }, []);

    const fetchRankingData = useCallback(async (classId: string) => {
        if (!user?.ptk_id || !classId) return;

        setLoadingData(true);
        setError('');
        try {
            const response = await fetch(
                `/api/guru/peringkat?ptk_id=${user.ptk_id}&rombongan_belajar_id=${classId}`
            );
            const data = await response.json();

            if (data.error) throw new Error(data.error);

            setSubjects(data.subjects || []);
            setRankingData(data.ranking || []);
        } catch (err: any) {
            setError(err.message || 'Gagal memuat data peringkat');
        } finally {
            setLoadingData(false);
        }
    }, [user]);

    useEffect(() => {
        if (selectedClassId) {
            fetchRankingData(selectedClassId);
        }
    }, [selectedClassId, fetchRankingData]);

    const getRankIcon = (rank: number) => {
        if (rank === 1) return <Trophy className="h-4 w-4 text-yellow-500" />;
        if (rank === 2) return <Medal className="h-4 w-4 text-muted-foreground" />;
        if (rank === 3) return <Medal className="h-4 w-4 text-amber-600" />;
        return null;
    };

    const getRankBadge = (rank: number) => {
        if (rank === 1) return "bg-yellow-50 text-yellow-700 border-yellow-200";
        if (rank === 2) return "bg-background text-foreground border-border";
        if (rank === 3) return "bg-amber-50 text-amber-700 border-amber-200";
        return "bg-gray-50 text-gray-600 border-border";
    };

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
            <div className="flex flex-col gap-1.5 pl-1">
                <h1 className="text-base font-semibold">Peringkat Siswa (Rangking)
                </h1>
                <p className="text-[13px] text-muted-foreground font-medium">
                    Pantau peringkat dan capaian kolektif siswa berdasarkan total nilai per semester.
                </p>
            </div>
            <Card className="rounded-sm shadow-sm border border-input bg-white">
                <CardContent className="py-3 px-4">
                    <div className="flex flex-col md:flex-row md:items-center gap-4">
                        <div className="flex items-center gap-2">
                            <Label htmlFor="class-select" className="text-[10px] text-muted-foreground flex items-center gap-1.5 pl-1">
                                <ChevronRight className="h-3 w-3 text-foreground" /> Pilih Kelas Perwalian
                            </Label>
                        </div>
                        <div className="flex-1 max-w-sm">
                            <Select
                                value={selectedClassId}
                                onValueChange={setSelectedClassId}
                                disabled={loadingData}
                            >
                                <SelectTrigger id="class-select" className="h-8 bg-background border-input font-medium text-sm">
                                    <SelectValue placeholder="Pilih kelas..." />
                                </SelectTrigger>
                                <SelectContent>
                                    {classes.map((cls) => (
                                        <SelectItem key={cls.rombongan_belajar_id} value={cls.rombongan_belajar_id} className="text-xs font-medium">
                                            {cls.nm_kelas}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        {selectedClassId && (
                           <div className="flex items-center gap-2 text-[10px] text-muted-foreground font-medium bg-background px-3 py-1 rounded-sm border border-border">
                               <Info className="h-3 w-3 text-muted-foreground" />
                               <span>E-Rapor menghitung total nilai akhir seluruh mata pelajaran yang sudah terisi.</span>
                           </div>
                        )}
                    </div>
                </CardContent>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card className="rounded-md border bg-card">
                    <CardContent className="pt-4 px-4 pb-4 flex items-center gap-3">
                        <div className="p-2 bg-slate-200 rounded-lg">
                            <User className="h-5 w-5 text-slate-800" />
                        </div>
                        <div>
                            <p className="text-[10px] text-muted-foreground font-medium tracking-normal">Total Siswa</p>
                            <p className="text-lg font-semibold">{rankingData.length}</p>
                        </div>
                    </CardContent>
                </Card>
                <Card className="rounded-md border bg-card">
                    <CardContent className="pt-4 px-4 pb-4 flex items-center gap-3">
                        <div className="p-2 bg-muted rounded-sm">
                            <Star className="h-5 w-5 text-foreground" />
                        </div>
                        <div>
                            <p className="text-[10px] text-foreground font-medium tracking-normal">Rerata Tertinggi</p>
                            <p className="text-lg font-semibold">
                                {rankingData.length > 0 ? rankingData[0].average : 0}
                            </p>
                        </div>
                    </CardContent>
                </Card>
                <Card className="border bg-card">
                    <CardContent className="pt-4 px-4 pb-4 flex items-center gap-3">
                        <div className="p-2 bg-primary/10 rounded-lg">
                            <Trophy className="h-5 w-5 text-foreground" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-[10px] text-foreground font-medium tracking-normal">Peringkat 1</p>
                            <p className="text-sm font-semibold text-foreground truncate uppercase">
                                {rankingData.length > 0 ? rankingData[0].nm_siswa : '-'}
                            </p>
                        </div>
                    </CardContent>
                </Card>
                <Card className="rounded-md border bg-card">
                    <CardContent className="pt-4 px-4 pb-4 flex items-center gap-3">
                        <div className="p-2 bg-muted rounded-sm">
                            <Medal className="h-5 w-5 text-foreground" />
                        </div>
                        <div>
                            <p className="text-[10px] text-foreground font-medium tracking-normal">Capaian Kelas</p>
                            <p className="text-lg font-semibold">
                                {rankingData.length > 0 ? (rankingData.reduce((acc, curr) => acc + curr.average, 0) / rankingData.length).toFixed(1) : 0}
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
                        <div className="overflow-x-auto p-4">
                            <Table className="border rounded-md border-collapse">
                                <TableHeader className="bg-muted/50">
                                    <TableRow className="hover:bg-transparent border-none">
                                        <TableHead className="text-muted-foreground font-semibold w-[50px] border-r border-border text-center sticky left-0 z-[10] bg-muted/50 py-1 md:py-2 text-[10px]">
                                            Rank
                                        </TableHead>
                                        <TableHead className="text-muted-foreground font-semibold border-r border-border min-w-[200px] sticky left-[50px] z-[10] bg-muted/50 py-1 md:py-2 text-[10px]">
                                            Nama Siswa
                                        </TableHead>
                                        <TableHead className="text-muted-foreground font-semibold border-r border-border text-center px-1 text-[10px]">
                                            NISN
                                        </TableHead>
                                        
                                        {/* Dynamic Subject Columns */}
                                        {subjects.map((sub) => (
                                            <TableHead 
                                                key={sub.mata_pelajaran_id}
                                                className="text-muted-foreground font-semibold border-r border-border text-center text-[9px] min-w-[50px] px-1"
                                                title={sub.nm_mapel}
                                            >
                                                <div className="flex flex-col items-center leading-none">
                                                    <span>{sub.nm_ringkas || sub.nm_mapel.substring(0, 4)}</span>
                                                </div>
                                            </TableHead>
                                        ))}
    
                                        <TableHead className="text-muted-foreground font-semibold border-r border-border text-center bg-muted/50 min-w-[70px] text-[10px]">Total</TableHead>
                                        <TableHead className="text-muted-foreground font-semibold border-border text-center bg-muted/50 min-w-[70px] text-[10px]">Rerata</TableHead>
                                    </TableRow>
                                </TableHeader>
                            <TableBody>
                                {loadingData ? (
                                    Array.from({ length: 10 }).map((_, i) => (
                                        <TableRow key={i}>
                                            <TableCell className="sticky left-0 z-[1] bg-white"><Skeleton className="h-4 w-4 mx-auto" /></TableCell>
                                            <TableCell className="sticky left-[60px] z-[1] bg-white"><Skeleton className="h-4 w-full" /></TableCell>
                                            <TableCell><Skeleton className="h-4 w-12 mx-auto" /></TableCell>
                                            {subjects.map((s) => (
                                                <TableCell key={s.mata_pelajaran_id}><Skeleton className="h-4 w-8 mx-auto" /></TableCell>
                                            ))}
                                            <TableCell><Skeleton className="h-4 w-10 mx-auto" /></TableCell>
                                            <TableCell><Skeleton className="h-4 w-10 mx-auto" /></TableCell>
                                        </TableRow>
                                    ))
                                ) : rankingData.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={subjects.length + 5} className="h-32 text-center text-muted-foreground">
                                            {selectedClassId ? 'Tidak ada data siswa' : 'Silakan pilih kelas perwalian terlebih dahulu'}
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    rankingData.map((item, index) => (
                                        <TableRow 
                                            key={item.peserta_didik_id} 
                                            className={cn(
                                                "hover:bg-muted/50 transition-colors",
                                                index % 2 === 0 ? 'bg-white' : 'bg-background/50'
                                            )}
                                        >
                                            <TableCell className={cn(
                                                "text-center font-semibold border-r sticky left-0 z-[5] w-[50px] py-1.5 text-[11px]",
                                                index % 2 === 0 ? 'bg-white' : 'bg-background'
                                            )}>
                                                <div className="flex items-center justify-center gap-1 text-foreground">
                                                    {getRankIcon(item.rank)}
                                                    <span className={cn(item.rank <= 3 ? "text-sm" : "text-[11px]")}>
                                                        {item.rank}
                                                    </span>
                                                </div>
                                            </TableCell>
                                            <TableCell className={cn(
                                                "font-medium text-foreground border-r sticky left-[50px] z-[5] min-w-[200px] py-1.5 text-[11px]",
                                                index % 2 === 0 ? 'bg-white' : 'bg-background'
                                            )}>
                                                <span className="uppercase truncate block">{item.nm_siswa}</span>
                                            </TableCell>
                                            <TableCell className="text-center text-[10px] text-muted-foreground font-medium border-r border-border py-1.5">
                                                {item.nisn || '-'}
                                            </TableCell>
                                            
                                            {subjects.map((sub) => {
                                                const val = item.grades[sub.mata_pelajaran_id];
                                                return (
                                                    <TableCell 
                                                        key={sub.mata_pelajaran_id} 
                                                        className={cn(
                                                            "text-center border-r border-border text-[11px] py-1.5",
                                                            val && val < 75 ? "text-red-500 font-semibold" : "text-foreground font-medium"
                                                        )}
                                                    >
                                                        {val ?? '-'}
                                                    </TableCell>
                                                );
                                            })}
    
                                            <TableCell className="text-center font-semibold text-foreground border-r border-border bg-muted/50 py-1.5 text-[11px]">
                                                {item.total}
                                            </TableCell>
                                            <TableCell className="text-center border-border bg-muted/40 py-1.5 text-[11px] font-semibold text-foreground">
                                                {item.average}
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>


            
            <div className="text-[11px] text-gray-400 italic flex items-center gap-1.5 px-1">
                <ChevronRight className="h-3 w-3" />
                <span>Catatan: Kolom mata pelajaran menggunakan nama singkatan/pendek. Arahkan kursor ke judul kolom untuk melihat nama lengkap mata pelajaran.</span>
            </div>
        </div>
    );
}
