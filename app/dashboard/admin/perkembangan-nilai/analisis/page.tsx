'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
import { 
    TrendingDown, 
    TrendingUp, 
    Minus, 
    Layers, 
    Info, 
    AlertTriangle,
    BarChart3,
    ArrowDownRight,
    ArrowUpRight
} from 'lucide-react';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

interface ClassInfo {
    rombongan_belajar_id: string;
    nm_kelas: string;
}

interface AnalysisItem {
    mata_pelajaran_id: string;
    nm_mapel: string;
    avg_prev: number | null;
    avg_cur: number;
    delta: number | null;
}

interface SemesterInfo {
    current: string;
    previous: string;
}

export default function AdminAnalisisPenurunanPage() {
    const [classes, setClasses] = useState<ClassInfo[]>([]);
    const [selectedClassId, setSelectedClassId] = useState<string>('');
    const [analysisData, setAnalysisData] = useState<AnalysisItem[]>([]);
    const [semesters, setSemesters] = useState<SemesterInfo | null>(null);
    const [loading, setLoading] = useState(true);
    const [loadingData, setLoadingData] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        const loadInitialData = async () => {
            try {
                const response = await fetch('/api/admin/analisis-nilai/penurunan');
                const data = await response.json();

                if (data.error) throw new Error(data.error);

                setClasses(data.classes || []);
                setSemesters(data.semesters || null);
                
                if (data.classes?.length > 0) {
                    setSelectedClassId(data.classes[0].rombongan_belajar_id);
                }
            } catch (err: any) {
                setError(err.message || 'Gagal memuat data kelas');
            } finally {
                setLoading(false);
            }
        };

        loadInitialData();
    }, []);

    const fetchAnalysisData = useCallback(async (classId: string) => {
        if (!classId) return;

        setLoadingData(true);
        setError('');
        try {
            const response = await fetch(`/api/admin/analisis-nilai/penurunan?rombongan_belajar_id=${classId}`);
            const data = await response.json();

            if (data.error) throw new Error(data.error);

            setAnalysisData(data.analysis || []);
        } catch (err: any) {
            setError(err.message || 'Gagal memuat data analisis');
        } finally {
            setLoadingData(false);
        }
    }, []);

    useEffect(() => {
        if (selectedClassId) {
            fetchAnalysisData(selectedClassId);
        }
    }, [selectedClassId, fetchAnalysisData]);

    const subjectsWithDecrease = analysisData.filter(item => item.delta !== null && item.delta < 0);
    const subjectsWithIncrease = analysisData.filter(item => item.delta !== null && item.delta > 0);
    const avgDelta = analysisData.length > 0 
        ? analysisData.reduce((acc, curr) => acc + (curr.delta || 0), 0) / analysisData.length 
        : 0;

    if (loading) {
        return (
            <div className="space-y-6">
                <Skeleton className="h-10 w-64" />
                <Card>
                    <CardHeader><Skeleton className="h-6 w-48" /></CardHeader>
                    <CardContent><Skeleton className="h-64 w-full" /></CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="space-y-6 text-foreground">
            <div className="flex items-center gap-3">
                <div className="h-8 w-1.5 bg-primary rounded-full" />
                <h1 className="text-2xl font-bold tracking-tight text-primary ">
                    Analisis Penurunan Nilai
                </h1>
            </div>

            <Card className="rounded-sm shadow-sm border-none bg-card py-4">
                <CardContent className="py-2">
                    <div className="flex flex-col md:flex-row md:items-center gap-6">
                        <div className="flex items-center gap-3 min-w-[150px]">
                            <Layers className="h-5 w-5 text-primary" />
                            <Label htmlFor="class-select" className="text-sm font-bold text-foreground ">
                                Pilih Rombel :
                            </Label>
                        </div>
                        <div className="flex-1 max-w-sm">
                            <Select
                                value={selectedClassId}
                                onValueChange={setSelectedClassId}
                                disabled={loadingData}
                            >
                                <SelectTrigger id="class-select" className="bg-white border-border focus:ring-ring font-bold text-primary">
                                    <SelectValue placeholder="Pilih kelas..." />
                                </SelectTrigger>
                                <SelectContent>
                                    {classes.map((cls) => (
                                        <SelectItem key={cls.rombongan_belajar_id} value={cls.rombongan_belajar_id} className="font-medium">
                                            {cls.nm_kelas}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        {semesters && (
                            <div className="flex items-center gap-2 px-4 py-1.5 bg-blue-600 rounded-full text-white shadow-sm ml-auto">
                                <BarChart3 className="h-4 w-4" />
                                <span className="text-[11px] font-bold ">
                                    {semesters.previous} vs {semesters.current}
                                </span>
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card className="border-none shadow-sm bg-muted border-l-4 border-l-border">
                    <CardContent className="pt-4">
                        <p className="text-[11px] font-bold text-muted-foreground ">Total Mapel</p>
                        <p className="text-2xl font-black text-foreground">{analysisData.length}</p>
                    </CardContent>
                </Card>
                <Card className="border-none shadow-sm bg-destructive/10 border-l-4 border-l-red-500">
                    <CardContent className="pt-4">
                        <p className="text-[11px] font-bold text-destructive ">Mapel Menurun</p>
                        <p className="text-2xl font-black text-destructive">{subjectsWithDecrease.length}</p>
                    </CardContent>
                </Card>
                <Card className="border-none shadow-sm bg-muted border-l-4 border-l-emerald-500">
                    <CardContent className="pt-4">
                        <p className="text-[11px] font-bold text-primary ">Mapel Meningkat</p>
                        <p className="text-2xl font-black text-primary">{subjectsWithIncrease.length}</p>
                    </CardContent>
                </Card>
                <Card className={cn(
"border-none shadow-sm border-l-4",
                    avgDelta < 0 ? "bg-muted border-l-amber-500" : "bg-muted border-l-blue-500"
                )}>
                    <CardContent className="pt-4">
                        <p className="text-[11px] font-bold  opacity-70">Rata-rata Delta</p>
                        <div className="flex items-center gap-2">
                            <p className="text-2xl font-black">{avgDelta > 0 ? '+' : ''}{avgDelta.toFixed(2)}</p>
                            {avgDelta < 0 ? <TrendingDown className="h-5 w-5 text-destructive" /> : <TrendingUp className="h-5 w-5 text-primary" />}
                        </div>
                    </CardContent>
                </Card>
            </div>

            {error && (
                <Alert variant="destructive" className="rounded-sm">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}

            <Card className="rounded-sm shadow-md border-none overflow-hidden bg-white">
                <CardHeader className="bg-primary text-white py-4">
                    <CardTitle className="text-sm font-bold  flex items-center gap-2">
                        <BarChart3 className="h-4 w-4" />
                        Detail Perbandingan Nilai Rata-rata Kelas
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-0 px-4 pb-4">
                    <Table className="mt-4 border rounded-md overflow-hidden">
                        <TableHeader className="bg-muted">
                            <TableRow>
                                <TableHead className="w-[60px] text-center font-bold text-foreground text-xs py-3">No</TableHead>
                                <TableHead className="font-bold text-foreground text-xs py-3">Mata Pelajaran</TableHead>
                                <TableHead className="text-center font-bold text-foreground text-xs py-3">Avg {semesters?.previous.split(' ')[0] || 'Lalu'}</TableHead>
                                <TableHead className="text-center font-bold text-foreground text-xs py-3">Avg {semesters?.current.split(' ')[0] || 'Sekarang'}</TableHead>
                                <TableHead className="text-center font-bold text-foreground text-xs py-3">Selisih (Delta)</TableHead>
                                <TableHead className="text-center font-bold text-foreground text-xs py-3 w-[150px]">Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loadingData ? (
                                Array.from({ length: 5 }).map((_, i) => (
                                    <TableRow key={i}>
                                        <TableCell><Skeleton className="h-4 w-4 mx-auto" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-full" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-12 mx-auto" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-12 mx-auto" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-12 mx-auto" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-24 mx-auto" /></TableCell>
                                    </TableRow>
                                ))
                            ) : analysisData.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="h-40 text-center text-muted-foreground italic font-medium">
                                        Data tidak ditemukan untuk rombel ini pada periode perbandingan.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                analysisData.map((item, index) => (
                                    <TableRow key={item.mata_pelajaran_id} className="hover:bg-muted transition-colors">
                                        <TableCell className="text-center font-bold text-muted-foreground py-3">{index + 1}</TableCell>
                                        <TableCell className="font-bold text-primary py-3">{item.nm_mapel}</TableCell>
                                        <TableCell className="text-center font-medium text-muted-foreground py-3">{item.avg_prev ?? 'N/A'}</TableCell>
                                        <TableCell className="text-center font-bold text-foreground py-3">{item.avg_cur}</TableCell>
                                        <TableCell className={cn(
"text-center font-black py-3",
                                            item.delta === null ? "text-muted-foreground" :
                                            item.delta < 0 ? "text-destructive" : 
                                            item.delta > 0 ? "text-primary" : "text-muted-foreground"
                                        )}>
                                            {item.delta !== null ? (item.delta > 0 ? `+${item.delta}` : item.delta) : '-'}
                                        </TableCell>
                                        <TableCell className="text-center py-3">
                                            {item.delta === null ? (
                                                <Badge variant="outline" className="bg-muted text-muted-foreground border-border">
                                                    <Minus className="h-3 w-3 mr-1" /> No Data
                                                </Badge>
                                            ) : item.delta < 0 ? (
                                                <Badge className="bg-destructive/10 text-destructive border-destructive/40 hover:bg-destructive/10 shadow-none gap-1 font-bold">
                                                    <ArrowDownRight className="h-3 w-3" /> Menurun
                                                </Badge>
                                            ) : item.delta > 0 ? (
                                                <Badge className="bg-muted text-primary border-emerald-200 hover:bg-muted shadow-none gap-1 font-bold">
                                                    <ArrowUpRight className="h-3 w-3" /> Meningkat
                                                </Badge>
                                            ) : (
                                                <Badge variant="outline" className="bg-muted text-primary border-border">
                                                    Stabil
                                                </Badge>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            <div className="flex flex-col md:flex-row items-center gap-4 text-[11px] text-muted-foreground italic p-2 border-t mt-4">
                <div className="flex items-center gap-2">
                    <Info className="h-3.5 w-3.5 text-primary" />
                    <span>Analisis dihitung berdasarkan rata-rata nilai pengetahuan seluruh siswa di rombel terpilih.</span>
                </div>
                <div className="md:ml-auto flex items-center gap-4">
                    <div className="flex items-center gap-1.5">
                        <div className="h-2 w-2 rounded-full bg-destructive/100" />
                        <span>Kritis (Menurun)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <div className="h-2 w-2 rounded-full bg-muted0" />
                        <span>Positif (Meningkat)</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
