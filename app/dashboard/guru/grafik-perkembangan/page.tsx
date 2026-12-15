'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { getCurrentUser } from '@/lib/auth-client';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { 
    BarChart, 
    Bar, 
    XAxis, 
    YAxis, 
    CartesianGrid, 
    Tooltip, 
    Legend, 
    ResponsiveContainer,
    Line,
    ComposedChart,
    Cell
} from 'recharts';
import { 
    TrendingUp, 
    User, 
    Users, 
    ArrowUpRight, 
    ArrowDownRight, 
    Minus,
    BookOpen,
    BarChart3,
    Info,
    LineChart as LucideLineChart
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface ClassInfo {
    rombongan_belajar_id: string;
    nm_kelas: string;
}

interface SubjectInfo {
    mata_pelajaran_id: string;
    nm_mapel: string;
}

interface StudentInfo {
    peserta_didik_id: string;
    nm_siswa: string;
    nisn: string;
}

interface SemesterInfo {
    id: string;
    name: string;
}

// Semester dibedakan per warna (bukan gradasi) supaya batang mudah diidentifikasi.
const COLORS = [
    'hsl(215 90% 42%)', // biru
    'hsl(28 95% 45%)',  // oranye
    'hsl(145 75% 28%)', // hijau
    'hsl(275 70% 45%)', // ungu
    'hsl(0 78% 45%)',   // merah
    'hsl(187 85% 30%)', // teal
    'hsl(325 80% 42%)', // magenta
    'hsl(48 95% 32%)',  // emas
];

export default function GrafikPerkembanganPage() {
    const [user, setUser] = useState<any>(null);
    const [classes, setClasses] = useState<ClassInfo[]>([]);
    const [students, setStudents] = useState<StudentInfo[]>([]);
    const [selectedClassId, setSelectedClassId] = useState<string>('');
    const [selectedStudentId, setSelectedStudentId] = useState<string>('');
    const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
    const [chartData, setChartData] = useState<any[]>([]);
    const [subjects, setSubjects] = useState<SubjectInfo[]>([]);
    const [analysisMapel, setAnalysisMapel] = useState<any[]>([]);
    const [semesters, setSemesters] = useState<SemesterInfo[]>([]);
    const [analysisSemesters, setAnalysisSemesters] = useState<any>(null);
    const [analysisTeacher, setAnalysisTeacher] = useState<string>('');
    const [mapelFilter, setMapelFilter] = useState<'all' | 'down' | 'up' | 'stable'>('all');
    const [activeTab, setActiveTab] = useState<string>('per-siswa');
    const [loading, setLoading] = useState(true);
    const [loadingStudents, setLoadingStudents] = useState(false);
    const [loadingChart, setLoadingChart] = useState(false);
    const [loadingMapel, setLoadingMapel] = useState(false);
    const [error, setError] = useState('');

    // Load initial data
    useEffect(() => {
        const loadInitialData = async () => {
            try {
                const currentUser = await getCurrentUser();
                setUser(currentUser);

                if (currentUser?.ptk_id) {
                    const res = await fetch(`/api/guru/perkembangan-nilai?ptk_id=${currentUser.ptk_id}`);
                    const data = await res.json();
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
        loadInitialData();
    }, []);

    // Load students when class changes
    useEffect(() => {
        const loadStudents = async () => {
            if (!selectedClassId) return;
            setLoadingStudents(true);
            try {
                const res = await fetch(`/api/guru/perkembangan-nilai?rombongan_belajar_id=${selectedClassId}`);
                const data = await res.json();
                if (data.error) throw new Error(data.error);
                
                setStudents(data.students || []);
                setSubjects(data.subjects || []);
                
                if (data.students?.length > 0) {
                    setSelectedStudentId(data.students[0].peserta_didik_id);
                } else {
                    setSelectedStudentId('');
                    setChartData([]);
                }

                if (data.subjects?.length > 0) {
                    setSelectedSubjectId(data.subjects[0].mata_pelajaran_id);
                } else {
                    setSelectedSubjectId('');
                    setAnalysisMapel([]);
                }
            } catch (err: any) {
                setError(err.message || 'Gagal memuat data siswa');
            } finally {
                setLoadingStudents(false);
            }
        };
        loadStudents();
    }, [selectedClassId]);

    // Load analysis per mapel
    const fetchAnalysisMapel = useCallback(async (mapelId: string) => {
        if (!selectedClassId || !mapelId) return;
        setLoadingMapel(true);
        try {
            const res = await fetch(`/api/guru/perkembangan-nilai?rombongan_belajar_id=${selectedClassId}&mata_pelajaran_id=${mapelId}`);
            const data = await res.json();
            if (data.error) throw new Error(data.error);
            setAnalysisMapel(data.analysisMapel || []);
            setAnalysisSemesters(data.semesters || null);
            setAnalysisTeacher(data.teacherName || '');
        } catch (err: any) {
            setError(err.message || 'Gagal memuat analisis mapel');
        } finally {
            setLoadingMapel(false);
        }
    }, [selectedClassId]);

    useEffect(() => {
        if (activeTab === 'per-mapel' && selectedSubjectId) {
            fetchAnalysisMapel(selectedSubjectId);
        }
    }, [activeTab, selectedSubjectId, fetchAnalysisMapel]);

    // Load chart data when student changes
    useEffect(() => {
        const loadChartData = async () => {
            if (!selectedStudentId) return;
            setLoadingChart(true);
            try {
                const res = await fetch(`/api/guru/perkembangan-nilai?peserta_didik_id=${selectedStudentId}`);
                const data = await res.json();
                if (data.error) throw new Error(data.error);
                
                // Add average calculation for the line chart
                const processedData = data.chartData.map((item: any) => {
                    const values = data.semesters
                        .map((s: any) => item[s.id])
                        .filter((v: any) => v !== undefined && v !== null);
                    
                    const avg = values.length > 0 
                        ? Number((values.reduce((a: number, b: number) => a + b, 0) / values.length).toFixed(1))
                        : 0;
                    
                    return { ...item, average: avg };
                });

                setChartData(processedData);
                setSemesters(data.semesters || []);
            } catch (err: any) {
                setError(err.message || 'Gagal memuat grafik nilai');
            } finally {
                setLoadingChart(false);
            }
        };
        loadChartData();
    }, [selectedStudentId]);

    const activeStudentName = useMemo(() => {
        return students.find(s => s.peserta_didik_id === selectedStudentId)?.nm_siswa || '';
    }, [students, selectedStudentId]);

    if (loading) {
        return (
            <div className="space-y-3">
                <Skeleton className="h-12 w-3/4" />
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-96 w-full" />
            </div>
        );
    }

    return (
        <div className="space-y-3">
            <Tabs defaultValue="per-siswa" value={activeTab} onValueChange={setActiveTab} className="w-full">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                    <div className="space-y-0.5">
                        <h1 className="text-base font-semibold">Monitoring Grafik Nilai Rapor</h1>
                        <p className="text-[13px] text-muted-foreground font-medium max-w-2xl">
                            Pantau tren grafik nilai siswa lintas semester dari seluruh kelas melalui dua mode analisis.
                        </p>
                    </div>

                    <TabsList className="flex w-fit bg-muted/50 p-1 border border-border rounded-lg shrink-0">
                        <TabsTrigger 
                            value="per-siswa" 
                            className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=inactive]:text-muted-foreground text-[11px] h-8 px-3 rounded-md flex items-center gap-1.5"
                        >
                            <User className="h-3.5 w-3.5" /> Per Siswa
                        </TabsTrigger>
                        <TabsTrigger 
                            value="per-mapel" 
                            className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=inactive]:text-muted-foreground text-[11px] h-8 px-3 rounded-md flex items-center gap-1.5"
                        >
                            <Users className="h-3.5 w-3.5" /> Per Mata Pelajaran
                        </TabsTrigger>
                    </TabsList>
                </div>

                <TabsContent value="per-siswa" className="space-y-3 mt-6">
                    <Card className="rounded-sm shadow-sm border border-input bg-white">
                        <CardContent className="py-3 px-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <Label htmlFor="class-select" className="text-[11px] text-muted-foreground flex items-center gap-1.5 pl-1">
                                        <Users className="h-3 w-3 text-foreground" /> Pilih Rombongan Belajar
                                    </Label>
                                    <Select
                                        value={selectedClassId}
                                        onValueChange={setSelectedClassId}
                                    >
                                        <SelectTrigger id="class-select" className="h-11 bg-background border-input font-medium text-sm">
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

                                <div className="space-y-1.5">
                                    <Label htmlFor="student-select" className="text-[11px] text-muted-foreground flex items-center gap-1.5 pl-1">
                                        <User className="h-3 w-3 text-foreground" /> Pilih Peserta Didik
                                    </Label>
                                    <Select
                                        value={selectedStudentId}
                                        onValueChange={setSelectedStudentId}
                                        disabled={loadingStudents}
                                    >
                                        <SelectTrigger id="student-select" className="h-11 bg-background border-input font-medium text-sm">
                                            <SelectValue placeholder={loadingStudents ? "Memuat siswa..." : "Pilih siswa..."} />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {students.map((student) => (
                                                <SelectItem key={student.peserta_didik_id} value={student.peserta_didik_id} className="text-xs font-medium">
                                                    {student.nm_siswa} {student.nisn ? `(${student.nisn})` : ''}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {error && (
                        <Alert variant="destructive" className="rounded-md">
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}

                    <Card className="rounded-md border bg-card overflow-hidden">
                        <CardHeader className="border-b bg-muted/50 py-2">
                            <CardTitle className="text-lg font-medium text-foreground flex items-center gap-2">
                                <LucideLineChart className="h-4 w-4 text-foreground" /> Riwayat Nilai Rapor {activeStudentName}
                            </CardTitle>
                            <CardDescription>
                                Perbandingan nilai pengetahuan tiap mata pelajaran lintas semester
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="pt-8 pb-4 px-2 md:px-6">
                            {loadingChart ? (
                                <div className="flex flex-col items-center justify-center h-[400px] gap-3">
                                    <Skeleton className="h-full w-full" />
                                </div>
                            ) : chartData.length === 0 ? (
                                <div className="flex flex-col items-center justify-center h-[400px] text-muted-foreground bg-muted/50 rounded-lg border-2 border-dashed border-border">
                                    <p>Tidak ada data nilai untuk siswa ini</p>
                                </div>
                            ) : (
                                <div className="h-[450px] w-full">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <ComposedChart
                                            data={chartData}
                                            margin={{ top: 20, right: 20, bottom: 20, left: 0 }}
                                        >
                                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                                            <XAxis 
                                                dataKey="subject" 
                                                tick={{ fontSize: 10, fontWeight: 600 }} 
                                                interval={0}
                                                axisLine={{ stroke: 'hsl(var(--border))' }}
                                            />
                                            <YAxis 
                                                domain={[0, 100]} 
                                                ticks={[0, 20, 40, 60, 80, 100]}
                                                tick={{ fontSize: 12 }}
                                                label={{ value: 'Capaian Nilai', angle: -90, position: 'insideLeft', offset: 10, fontSize: 12, fontWeight: 600 }}
                                                axisLine={{ stroke: 'hsl(var(--border))' }}
                                            />
                                            <Tooltip 
                                                contentStyle={{ 
                                                    borderRadius: '8px', 
                                                    border: 'none', 
                                                    boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                                                    fontSize: '12px'
                                                }}
                                                cursor={{ fill: 'hsl(var(--muted))' }}
                                            />
                                            <Legend 
                                                verticalAlign="bottom" 
                                                height={36} 
                                                iconType="circle"
                                                wrapperStyle={{ paddingTop: '20px', fontSize: '11px', fontWeight: 600 }}
                                            />
                                            
                                            {semesters.map((sem, index) => (
                                                <Bar 
                                                    key={sem.id}
                                                    dataKey={sem.id} 
                                                    name={sem.name.replace('Semester ', 'Smt ')} 
                                                    fill={COLORS[index % COLORS.length]} 
                                                    radius={[4, 4, 0, 0]}
                                                    barSize={20}
                                                />
                                            ))}

                                            <Line 
                                                type="monotone" 
                                                dataKey="average" 
                                                name="Rata-Rata"
                                                stroke="hsl(var(--destructive))" 
                                                strokeWidth={3} 
                                                dot={{ fill: 'hsl(var(--destructive))', r: 4 }}
                                                activeDot={{ r: 6 }}
                                            />
                                        </ComposedChart>
                                    </ResponsiveContainer>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card className="rounded-md border bg-card overflow-hidden mt-4">
                        <CardHeader className="bg-background border-b py-3 px-4">
                            <CardTitle className="text-sm font-medium text-foreground flex items-center gap-2">
                                <LucideLineChart className="h-4 w-4" /> Tabel Statistik Nilai Rapor
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            <div className="overflow-x-auto p-4">
                                <Table className="border rounded-md">
                                    <TableHeader className="bg-muted/50">
                                        <TableRow className="hover:bg-transparent border-none">
                                            <TableHead className="text-muted-foreground font-medium w-[40px] border-r border-border text-center py-1 text-[11px] font-semibold" rowSpan={2}>No</TableHead>
                                            <TableHead className="text-muted-foreground font-medium border-r border-border py-1 text-[11px] font-semibold" rowSpan={2}>Mata Pelajaran</TableHead>
                                            <TableHead className="text-muted-foreground font-medium p-0 text-center border-b border-border" colSpan={semesters.length + 2}>
                                                <div className="py-1 text-[11px] font-semibold">Statistik Nilai Per Semester</div>
                                            </TableHead>
                                        </TableRow>
                                        <TableRow className="hover:bg-transparent border-none bg-muted/50">
                                            {semesters.map((sem) => (
                                                <TableHead key={sem.id} className="text-muted-foreground font-medium border-r border-border text-center text-[11px] py-1">
                                                    {sem.name.replace('Semester ', 'Smt. ')}
                                                </TableHead>
                                            ))}
                                            <TableHead className="text-muted-foreground font-medium border-r border-border text-center text-[11px] py-1">Rata-Rata</TableHead>
                                            <TableHead className="text-muted-foreground font-medium text-center text-[11px] py-1">Tren</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {loadingChart ? (
                                            Array.from({ length: 5 }).map((_, i) => (
                                                <TableRow key={i}>
                                                    <TableCell colSpan={semesters.length + 4}><Skeleton className="h-8 w-full" /></TableCell>
                                                </TableRow>
                                            ))
                                        ) : chartData.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={semesters.length + 4} className="h-32 text-center text-muted-foreground">
                                                    Tidak ada data untuk ditampilkan
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            chartData.map((item, index) => (
                                                <TableRow key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-background/50'}>
                                                    <TableCell className="text-center font-medium text-foreground border-r border-border py-1.5 text-xs">{index + 1}</TableCell>
                                                    <TableCell className="font-medium text-foreground border-r border-border py-1.5 text-xs leading-tight">{item.fullName || item.subject}</TableCell>
                                                    {semesters.map((sem) => (
                                                        <TableCell key={sem.id} className="text-center border-r border-border py-1.5 text-[11px] font-medium">
                                                            {item[sem.id] !== undefined ? (
                                                                <span className={item[sem.id] < 75 ? 'text-destructive font-medium' : 'text-foreground'}>
                                                                    {Number(item[sem.id]).toFixed(1)}
                                                                </span>
                                                            ) : '-'}
                                                        </TableCell>
                                                    ))}
                                                    <TableCell className="text-center font-semibold text-foreground bg-muted/50 py-1.5 text-[11px] border-r">
                                                        {item.average > 0 ? Number(item.average).toFixed(1) : '-'}
                                                    </TableCell>
                                                    <TableCell className="text-center py-1.5 text-[11px]">
                                                        {(() => {
                                                            if (semesters.length < 2) return <span className="text-muted-foreground">-</span>;
                                                            
                                                            const lastSemId = semesters[semesters.length - 1].id;
                                                            const prevSemId = semesters[semesters.length - 2].id;
                                                            
                                                            const lastVal = item[lastSemId];
                                                            const prevVal = item[prevSemId];
                                                            
                                                            if (lastVal === undefined || prevVal === undefined) return <span className="text-muted-foreground">-</span>;
                                                            
                                                            const diff = lastVal - prevVal;
                                                            
                                                            if (diff > 0) return (
                                                                <div className="flex items-center justify-center gap-0.5 text-primary font-medium">
                                                                    <ArrowUpRight className="h-3 w-3" />
                                                                    <span>+{diff.toFixed(1)}</span>
                                                                </div>
                                                            );
                                                            if (diff < 0) return (
                                                                <div className="flex items-center justify-center gap-0.5 text-destructive font-medium">
                                                                    <ArrowDownRight className="h-3 w-3" />
                                                                    <span>{diff.toFixed(1)}</span>
                                                                </div>
                                                            );
                                                            return <Minus className="h-3 w-3 mx-auto text-muted-foreground" />;
                                                        })()}
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="per-mapel" className="space-y-3 mt-6">
                    <Card className="rounded-sm shadow-sm border border-input bg-white">
                        <CardContent className="py-3 px-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <Label htmlFor="class-select-mapel" className="text-[11px] text-muted-foreground flex items-center gap-1.5 pl-1">
                                        <Users className="h-3 w-3 text-foreground" /> Pilih Rombongan Belajar
                                    </Label>
                                    <Select
                                        value={selectedClassId}
                                        onValueChange={setSelectedClassId}
                                    >
                                        <SelectTrigger id="class-select-mapel" className="h-11 bg-background border-input font-medium text-sm">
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

                                <div className="space-y-1.5">
                                    <Label htmlFor="subject-select" className="text-[11px] text-muted-foreground flex items-center gap-1.5 pl-1">
                                        <BookOpen className="h-3.5 w-3.5 text-foreground" /> Pilih Mata Pelajaran
                                    </Label>
                                    <Select
                                        value={selectedSubjectId}
                                        onValueChange={setSelectedSubjectId}
                                        disabled={loadingStudents}
                                    >
                                        <SelectTrigger id="subject-select" className="h-11 bg-background border-input font-medium text-sm">
                                            <SelectValue placeholder={loadingStudents ? "Memuat mapel..." : "Pilih mapel..."} />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {subjects.map((sub) => (
                                                <SelectItem key={sub.mata_pelajaran_id} value={sub.mata_pelajaran_id} className="text-xs font-medium">
                                                    {sub.nm_mapel}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <Card 
                            className={cn(
"border transition-all cursor-pointer",
                                mapelFilter === 'all' ? "bg-muted ring-2 ring-ring ring-offset-1" : "bg-card"
                            )}
                            onClick={() => setMapelFilter('all')}
                        >
                            <CardContent className="pt-4 px-4 pb-4">
                                <p className={cn("text-[11px] font-medium tracking-normal", mapelFilter === 'all' ? "text-muted-foreground" : "text-muted-foreground")}>Total Siswa</p>
                                <p className="text-lg font-semibold">{analysisMapel.length}</p>
                            </CardContent>
                        </Card>
                        <Card 
                            className={cn(
"border transition-all cursor-pointer",
                                mapelFilter === 'down' ? "bg-destructive/10 ring-2 ring-destructive ring-offset-1" : "bg-card"
                            )}
                            onClick={() => setMapelFilter('down')}
                        >
                            <CardContent className="pt-4 px-4 pb-4">
                                <p className={cn("text-[11px] font-medium tracking-normal", mapelFilter === 'down' ? "text-destructive-foreground" : "text-destructive")}>Siswa Menurun</p>
                                <p className="text-lg font-semibold">{analysisMapel.filter(s => s.delta !== null && s.delta < 0).length}</p>
                            </CardContent>
                        </Card>
                        <Card 
                            className={cn(
"border transition-all cursor-pointer",
                                mapelFilter === 'up' ? "bg-muted ring-2 ring-ring ring-offset-1" : "bg-card"
                            )}
                            onClick={() => setMapelFilter('up')}
                        >
                            <CardContent className="pt-4 px-4 pb-4">
                                <p className={cn("text-[11px] font-medium tracking-normal", mapelFilter === 'up' ? "text-primary-foreground" : "text-primary")}>Siswa Meningkat</p>
                                <p className="text-lg font-semibold">{analysisMapel.filter(s => s.delta !== null && s.delta > 0).length}</p>
                            </CardContent>
                        </Card>
                        <Card 
                            className={cn(
"border transition-all cursor-pointer",
                                mapelFilter === 'stable' ? "bg-muted ring-2 ring-ring ring-offset-1" : "bg-card"
                            )}
                            onClick={() => setMapelFilter('stable')}
                        >
                            <CardContent className="pt-4 px-4 pb-4">
                                <p className={cn("text-[11px] font-medium tracking-normal", mapelFilter === 'stable' ? "text-foreground" : "text-foreground")}>Siswa Stabil</p>
                                <p className="text-lg font-semibold">{analysisMapel.filter(s => s.delta === 0).length}</p>
                            </CardContent>
                        </Card>
                    </div>

                    <Card className="rounded-md border bg-card overflow-hidden">
                        <CardHeader className="border-b bg-muted/50 py-2">
                            <CardTitle className="text-sm font-medium tracking-normal flex items-center gap-2 font-semibold">
                                <BarChart3 className="h-4 w-4" />
                                <div className="flex flex-col">
                                    <span>Detil Perkembangan Per Siswa: {subjects.find(s => s.mata_pelajaran_id === selectedSubjectId)?.nm_mapel || ''}</span>
                                    {analysisTeacher && (
                                        <span className="text-[11px] font-medium opacity-80 mt-0.5 capitalize">Guru: {analysisTeacher.toLowerCase()}</span>
                                    )}
                                </div>
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            <div className="overflow-x-auto p-4">
                                <Table className="border rounded-md">
                                    <TableHeader className="bg-muted/50">
                                        <TableRow className="hover:bg-transparent border-none">
                                            <TableHead className="w-[50px] text-center font-medium text-muted-foreground text-[11px] py-1.5 border-r border-border font-semibold">No</TableHead>
                                            <TableHead className="font-medium text-muted-foreground text-[11px] py-1.5 border-r border-border font-semibold">Nama Siswa</TableHead>
                                            <TableHead className="text-center font-medium text-muted-foreground text-[11px] py-1.5 border-r border-border font-semibold">
                                                {analysisSemesters?.previous?.name || 'Semester Lalu'}
                                            </TableHead>
                                            <TableHead className="text-center font-medium text-muted-foreground text-[11px] py-1.5 border-r border-border font-semibold">
                                                {analysisSemesters?.current?.name || 'Semester Sekarang'}
                                            </TableHead>
                                            <TableHead className="text-center font-medium text-muted-foreground text-[11px] py-1.5 border-r border-border font-semibold">Selisih</TableHead>
                                            <TableHead className="text-center font-medium text-muted-foreground text-[11px] py-1.5 font-semibold w-[120px]">Status</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {loadingMapel ? (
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
                                        ) : (
                                            (() => {
                                                const filteredData = analysisMapel.filter(item => {
                                                    if (mapelFilter === 'all') return true;
                                                    if (mapelFilter === 'down') return item.delta !== null && item.delta < 0;
                                                    if (mapelFilter === 'up') return item.delta !== null && item.delta > 0;
                                                    if (mapelFilter === 'stable') return item.delta === 0;
                                                    return true;
                                                });

                                                if (filteredData.length === 0) {
                                                    return (
                                                        <TableRow>
                                                            <TableCell colSpan={6} className="h-40 text-center text-muted-foreground italic font-medium">
                                                                Pilih mata pelajaran atau sesuaikan filter untuk melihat analisis.
                                                            </TableCell>
                                                        </TableRow>
                                                    );
                                                }

                                                return filteredData.map((item, index) => (
                                                    <TableRow key={item.peserta_didik_id} className="hover:bg-background transition-colors border-b-border">
                                                        <TableCell className="text-center font-medium text-muted-foreground py-1.5 text-[11px]">{index + 1}</TableCell>
                                                        <TableCell className="font-medium text-foreground py-1.5 text-[11px]">{item.nm_siswa}</TableCell>
                                                        <TableCell className="text-center font-medium text-muted-foreground py-1.5 text-[11px]">{item.nilai_prev ?? '-'}</TableCell>
                                                        <TableCell className="text-center font-medium text-foreground py-1.5 text-[11px]">{item.nilai_cur ?? '-'}</TableCell>
                                                        <TableCell className={cn(
"text-center font-semibold py-1.5 text-[11px]",
                                                            item.delta === null ? "text-muted-foreground" :
                                                            item.delta < 0 ? "text-destructive" : 
                                                            item.delta > 0 ? "text-primary" : "text-muted-foreground"
                                                        )}>
                                                            {item.delta !== null ? (item.delta > 0 ? `+${item.delta}` : item.delta) : '-'}
                                                        </TableCell>
                                                        <TableCell className="text-center py-1.5">
                                                            {item.delta === null ? (
                                                                <Badge variant="outline" className="text-muted-foreground opacity-50 text-[11px] h-5 px-1.5">N/A</Badge>
                                                            ) : item.delta < 0 ? (
                                                                <Badge className="bg-destructive/10 text-destructive border-destructive/40 shadow-none gap-1 font-medium text-[11px] h-5 px-1.5">
                                                                    <ArrowDownRight className="h-2.5 w-2.5" /> Turun
                                                                </Badge>
                                                            ) : item.delta > 0 ? (
                                                                <Badge className="bg-muted text-primary border-border shadow-none gap-1 font-medium text-[11px] h-5 px-1.5">
                                                                    <ArrowUpRight className="h-2.5 w-2.5" /> Naik
                                                                </Badge>
                                                            ) : (
                                                                <Badge variant="outline" className="text-muted-foreground font-medium border-input text-[11px] h-5 px-1.5">Stabil</Badge>
                                                            )}
                                                        </TableCell>
                                                    </TableRow>
                                                ));
                                            })()
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </CardContent>
                    </Card>

                    <div className="flex items-center gap-2 text-xs text-muted-foreground italic p-4 bg-background rounded-md border border-border mt-4">
                        <Info className="h-4 w-4 text-muted-foreground" />
                        <span>
                            Gunakan mode Analisis Per Mata Pelajaran untuk memantau performa mengajar dan mengidentifikasi siswa yang butuh bimbingan khusus.
                        </span>
                    </div>
                </TabsContent>
            </Tabs>
        </div>
    );
}
