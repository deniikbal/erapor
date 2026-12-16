'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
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
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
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
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
    Line,
    ComposedChart,
} from 'recharts';
import {
    ArrowUpRight,
    ArrowDownRight,
    Minus,
    AlertCircle,
    Search,
} from 'lucide-react';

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

type StudentSubjectFilter = 'all' | 'down' | 'up';
type MapelFilter = 'all' | 'down' | 'up' | 'stable';

// Semester dibedakan per warna (bukan gradasi) supaya batang mudah diidentifikasi.
// Dikecualikan dari aturan "tanpa warna per kategori" atas permintaan pemilik produk.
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
    const [classes, setClasses] = useState<ClassInfo[]>([]);
    const [students, setStudents] = useState<StudentInfo[]>([]);
    const [subjects, setSubjects] = useState<SubjectInfo[]>([]);

    const [selectedClassId, setSelectedClassId] = useState('');
    const [selectedStudentId, setSelectedStudentId] = useState('');
    const [selectedSubjectId, setSelectedSubjectId] = useState('');

    const [chartData, setChartData] = useState<any[]>([]);
    const [semesters, setSemesters] = useState<SemesterInfo[]>([]);
    const [semesterAverages, setSemesterAverages] = useState<Record<string, number>>({});
    const [studentSubjectFilter, setStudentSubjectFilter] = useState<StudentSubjectFilter>('all');

    const [analysisMapel, setAnalysisMapel] = useState<any[]>([]);
    const [analysisSemesters, setAnalysisSemesters] = useState<any>(null);
    const [analysisTeacher, setAnalysisTeacher] = useState('');
    const [mapelFilter, setMapelFilter] = useState<MapelFilter>('all');
    const [mapelSearch, setMapelSearch] = useState('');

    const [activeTab, setActiveTab] = useState('per-siswa');
    const [loading, setLoading] = useState(true);
    const [loadingStudents, setLoadingStudents] = useState(false);
    const [loadingChart, setLoadingChart] = useState(false);
    const [loadingMapel, setLoadingMapel] = useState(false);
    const [error, setError] = useState('');

    const loadInitialData = useCallback(async () => {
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

            const res = await fetch(`/api/guru/perkembangan-nilai?ptk_id=${currentUser.ptk_id}`);
            const data = await res.json();
            if (!res.ok || data.error) {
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
        loadInitialData();
    }, [loadInitialData]);

    const loadClassDetails = useCallback(async (classId: string) => {
        if (!classId) return;
        setLoadingStudents(true);
        setError('');
        try {
            const res = await fetch(`/api/guru/perkembangan-nilai?rombongan_belajar_id=${classId}`);
            const data = await res.json();
            if (!res.ok || data.error) {
                throw new Error(data.error || 'Data siswa dan mapel gagal dimuat. Pilih kelas lain atau coba lagi.');
            }

            setStudents(data.students || []);
            setSubjects(data.subjects || []);

            if (data.students?.length > 0) {
                setSelectedStudentId(data.students[0].peserta_didik_id);
            } else {
                setSelectedStudentId('');
                setChartData([]);
                setSemesters([]);
                setSemesterAverages({});
            }

            if (data.subjects?.length > 0) {
                setSelectedSubjectId(data.subjects[0].mata_pelajaran_id);
            } else {
                setSelectedSubjectId('');
                setAnalysisMapel([]);
            }
        } catch (err: any) {
            setError(err.message || 'Data siswa dan mapel gagal dimuat. Pilih kelas lain atau coba lagi.');
        } finally {
            setLoadingStudents(false);
        }
    }, []);

    useEffect(() => {
        if (selectedClassId) {
            loadClassDetails(selectedClassId);
        }
    }, [selectedClassId, loadClassDetails]);

    const loadChartData = useCallback(async (studentId: string) => {
        if (!studentId) return;
        setLoadingChart(true);
        setError('');
        try {
            const res = await fetch(`/api/guru/perkembangan-nilai?peserta_didik_id=${studentId}`);
            const data = await res.json();
            if (!res.ok || data.error) {
                throw new Error(data.error || 'Grafik nilai gagal dimuat. Pilih siswa lain atau coba lagi.');
            }

            const semList: SemesterInfo[] = data.semesters || [];
            const lastSemId = semList.length >= 1 ? semList[semList.length - 1].id : null;
            const prevSemId = semList.length >= 2 ? semList[semList.length - 2].id : null;

            const processedData = (data.chartData || []).map((item: any) => {
                const values = semList
                    .map((s) => item[s.id])
                    .filter((v) => v !== undefined && v !== null);

                const avg = values.length > 0
                    ? Number((values.reduce((a: number, b: number) => a + b, 0) / values.length).toFixed(1))
                    : 0;

                const lastVal = lastSemId ? item[lastSemId] : undefined;
                const prevVal = prevSemId ? item[prevSemId] : undefined;
                const delta =
                    lastVal !== undefined && prevVal !== undefined
                        ? Number((lastVal - prevVal).toFixed(1))
                        : null;

                return { ...item, average: avg, delta };
            });

            setChartData(processedData);
            setSemesters(semList);
            setSemesterAverages(data.semesterAverages || {});
            setStudentSubjectFilter('all');
        } catch (err: any) {
            setError(err.message || 'Grafik nilai gagal dimuat. Pilih siswa lain atau coba lagi.');
        } finally {
            setLoadingChart(false);
        }
    }, []);

    useEffect(() => {
        if (selectedStudentId) {
            loadChartData(selectedStudentId);
        }
    }, [selectedStudentId, loadChartData]);

    const fetchAnalysisMapel = useCallback(async (mapelId: string) => {
        if (!selectedClassId || !mapelId) return;
        setLoadingMapel(true);
        setError('');
        try {
            const res = await fetch(
                `/api/guru/perkembangan-nilai?rombongan_belajar_id=${selectedClassId}&mata_pelajaran_id=${mapelId}`
            );
            const data = await res.json();
            if (!res.ok || data.error) {
                throw new Error(data.error || 'Analisis mapel gagal dimuat. Pilih mapel lain atau coba lagi.');
            }
            setAnalysisMapel(data.analysisMapel || []);
            setAnalysisSemesters(data.semesters || null);
            setAnalysisTeacher(data.teacherName || '');
            setMapelSearch('');
        } catch (err: any) {
            setError(err.message || 'Analisis mapel gagal dimuat. Pilih mapel lain atau coba lagi.');
        } finally {
            setLoadingMapel(false);
        }
    }, [selectedClassId]);

    useEffect(() => {
        if (activeTab === 'per-mapel' && selectedSubjectId) {
            fetchAnalysisMapel(selectedSubjectId);
        }
    }, [activeTab, selectedSubjectId, fetchAnalysisMapel]);

    const activeStudentName = useMemo(
        () => students.find((s) => s.peserta_didik_id === selectedStudentId)?.nm_siswa || '',
        [students, selectedStudentId]
    );

    const activeSubjectName = useMemo(
        () => subjects.find((s) => s.mata_pelajaran_id === selectedSubjectId)?.nm_mapel || '',
        [subjects, selectedSubjectId]
    );

    const studentOverview = useMemo(() => {
        const lastSem = semesters.length >= 1 ? semesters[semesters.length - 1] : null;
        const prevSem = semesters.length >= 2 ? semesters[semesters.length - 2] : null;
        const lastAvg = lastSem ? semesterAverages[lastSem.id] ?? null : null;
        const prevAvg = prevSem ? semesterAverages[prevSem.id] ?? null : null;
        const avgDelta =
            lastAvg !== null && prevAvg !== null
                ? Number((lastAvg - prevAvg).toFixed(2))
                : null;
        const downCount = chartData.filter((d) => d.delta !== null && d.delta < 0).length;
        const upCount = chartData.filter((d) => d.delta !== null && d.delta > 0).length;

        return {
            totalMapel: chartData.length,
            downCount,
            upCount,
            lastSemName: lastSem?.name.replace('Semester ', 'Smt ') || '-',
            lastAvg,
            avgDelta,
        };
    }, [chartData, semesters, semesterAverages]);

    const filteredChartTable = useMemo(() => {
        if (studentSubjectFilter === 'down') {
            return chartData.filter((d) => d.delta !== null && d.delta < 0);
        }
        if (studentSubjectFilter === 'up') {
            return chartData.filter((d) => d.delta !== null && d.delta > 0);
        }
        return chartData;
    }, [chartData, studentSubjectFilter]);

    const mapelOverview = useMemo(() => {
        const curVals = analysisMapel.map((s) => s.nilai_cur).filter((v) => v !== null);
        const prevVals = analysisMapel.map((s) => s.nilai_prev).filter((v) => v !== null);
        const avgCur = curVals.length
            ? (curVals.reduce((a: number, b: number) => a + b, 0) / curVals.length).toFixed(1)
            : null;
        const avgPrev = prevVals.length
            ? (prevVals.reduce((a: number, b: number) => a + b, 0) / prevVals.length).toFixed(1)
            : null;

        return {
            total: analysisMapel.length,
            down: analysisMapel.filter((s) => s.delta !== null && s.delta < 0).length,
            up: analysisMapel.filter((s) => s.delta !== null && s.delta > 0).length,
            stable: analysisMapel.filter((s) => s.delta === 0).length,
            avgCur,
            avgPrev,
        };
    }, [analysisMapel]);

    const filteredAnalysis = useMemo(() => {
        const q = mapelSearch.trim().toLowerCase();
        return analysisMapel.filter((item) => {
            if (mapelFilter === 'down' && !(item.delta !== null && item.delta < 0)) return false;
            if (mapelFilter === 'up' && !(item.delta !== null && item.delta > 0)) return false;
            if (mapelFilter === 'stable' && item.delta !== 0) return false;
            if (!q) return true;
            return (
                item.nm_siswa.toLowerCase().includes(q) ||
                (item.nisn && item.nisn.includes(q))
            );
        });
    }, [analysisMapel, mapelFilter, mapelSearch]);

    const retryCurrent = () => {
        if (classes.length === 0) {
            loadInitialData();
        } else if (activeTab === 'per-siswa' && selectedStudentId) {
            loadChartData(selectedStudentId);
        } else if (activeTab === 'per-mapel' && selectedSubjectId) {
            fetchAnalysisMapel(selectedSubjectId);
        } else if (selectedClassId) {
            loadClassDetails(selectedClassId);
        }
    };

    if (loading) {
        return (
            <div className="space-y-3 pb-4">
                <Skeleton className="h-6 w-72" />
                <Skeleton className="h-20 w-full rounded-md" />
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 rounded-md" />)}
                </div>
                <Skeleton className="h-96 w-full rounded-md" />
            </div>
        );
    }

    const studentFilterCards: { key: StudentSubjectFilter; label: string; value: number }[] = [
        { key: 'all', label: 'Semua Mapel', value: studentOverview.totalMapel },
        { key: 'down', label: 'Mapel Menurun', value: studentOverview.downCount },
        { key: 'up', label: 'Mapel Meningkat', value: studentOverview.upCount },
    ];

    const mapelFilterCards: { key: MapelFilter; label: string; value: number }[] = [
        { key: 'all', label: 'Semua Siswa', value: mapelOverview.total },
        { key: 'down', label: 'Siswa Menurun', value: mapelOverview.down },
        { key: 'up', label: 'Siswa Meningkat', value: mapelOverview.up },
        { key: 'stable', label: 'Siswa Stabil', value: mapelOverview.stable },
    ];

    return (
        <div className="space-y-3 pb-4">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-3">
                <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
                    <div className="space-y-0.5">
                        <h1 className="text-xl font-semibold">Grafik Perkembangan Nilai</h1>
                        <p className="max-w-2xl text-xs text-foreground/80">
                            Bandingkan capaian nilai pengetahuan siswa lintas semester per siswa atau per mata pelajaran.
                        </p>
                    </div>

                    <TabsList className="h-auto w-fit rounded-md border border-foreground/30 bg-muted p-1">
                        <TabsTrigger
                            value="per-siswa"
                            className="h-8 rounded-sm px-3 text-[11px] font-medium data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=inactive]:text-foreground/80"
                        >
                            Per Siswa
                        </TabsTrigger>
                        <TabsTrigger
                            value="per-mapel"
                            className="h-8 rounded-sm px-3 text-[11px] font-medium data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=inactive]:text-foreground/80"
                        >
                            Per Mata Pelajaran
                        </TabsTrigger>
                    </TabsList>
                </div>

                {error && (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-3">
                        <AlertCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
                        <span className="text-xs text-destructive">{error}</span>
                        <button
                            type="button"
                            onClick={retryCurrent}
                            className="inline-flex min-h-[44px] items-center text-xs font-semibold text-destructive underline underline-offset-2"
                        >
                            Coba lagi
                        </button>
                    </div>
                )}

                {/* Mode 1: Per Siswa */}
                <TabsContent value="per-siswa" className="mt-0 space-y-3">
                    <div className="rounded-md border border-foreground/30 bg-card p-3">
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                            <div className="space-y-1">
                                <Label htmlFor="class-select" className="text-xs font-medium text-foreground/80">
                                    Pilih Kelas
                                </Label>
                                <Select
                                    value={selectedClassId}
                                    onValueChange={setSelectedClassId}
                                    disabled={classes.length === 0}
                                >
                                    <SelectTrigger id="class-select" aria-label="Pilih kelas">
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

                            <div className="space-y-1">
                                <Label htmlFor="student-select" className="text-xs font-medium text-foreground/80">
                                    Pilih Siswa
                                </Label>
                                <Select
                                    value={selectedStudentId}
                                    onValueChange={setSelectedStudentId}
                                    disabled={loadingStudents || students.length === 0}
                                >
                                    <SelectTrigger id="student-select" aria-label="Pilih siswa">
                                        <SelectValue placeholder={loadingStudents ? 'Memuat siswa...' : 'Pilih siswa...'} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {students.map((student) => (
                                            <SelectItem key={student.peserta_didik_id} value={student.peserta_didik_id} className="text-xs">
                                                {student.nm_siswa} {student.nisn ? `(${student.nisn})` : ''}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    </div>

                    {/* Ringkasan & filter tabel per siswa */}
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                        <div className="rounded-md border border-foreground/30 bg-card px-3 py-2.5">
                            <p className="text-[11px] font-medium text-foreground/80">
                                Rerata {studentOverview.lastSemName}
                            </p>
                            <div className="flex items-baseline gap-2">
                                <p className="text-lg font-semibold leading-tight tabular-nums">
                                    {studentOverview.lastAvg !== null ? studentOverview.lastAvg.toFixed(1) : '-'}
                                </p>
                                {studentOverview.avgDelta !== null && (
                                    <span className={`text-[11px] font-medium tabular-nums ${studentOverview.avgDelta < 0 ? 'text-destructive' : 'text-primary'}`}>
                                        {studentOverview.avgDelta > 0 ? `+${studentOverview.avgDelta}` : studentOverview.avgDelta}
                                    </span>
                                )}
                            </div>
                        </div>

                        {studentFilterCards.map((card) => {
                            const active = studentSubjectFilter === card.key;
                            return (
                                <button
                                    key={card.key}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() => setStudentSubjectFilter(card.key)}
                                    className={`rounded-md border border-foreground/30 px-3 py-2.5 text-left transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                                        active ? 'bg-muted shadow-[inset_3px_0_0_hsl(var(--primary))]' : 'bg-card'
                                    }`}
                                >
                                    <p className="text-[11px] font-medium text-foreground/80">{card.label}</p>
                                    <p className="text-lg font-semibold leading-tight tabular-nums">{card.value}</p>
                                </button>
                            );
                        })}
                    </div>

                    {/* Grafik */}
                    <div className="overflow-hidden rounded-md border border-foreground/30 bg-card">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-foreground/30 bg-table-header px-3 py-2 text-table-header-foreground">
                            <h2 className="text-sm font-semibold">
                                Grafik Nilai {activeStudentName || 'Siswa'}
                            </h2>
                            <p className="text-[11px] font-medium tabular-nums">
                                {semesters.length} semester tercatat
                            </p>
                        </div>
                        <div className="px-2 py-4 md:px-4">
                            {loadingChart ? (
                                <Skeleton className="h-[380px] w-full" />
                            ) : chartData.length === 0 ? (
                                <div className="flex h-[320px] items-center justify-center rounded-md border border-foreground/25 bg-muted/40 px-4 text-center text-xs font-medium text-foreground/80">
                                    {classes.length === 0
                                        ? 'Belum ada kelas perwalian pada semester aktif. Hubungi administrator sekolah.'
                                        : 'Belum ada nilai untuk siswa ini. Pilih siswa lain atau tunggu guru mapel mengisi nilai.'}
                                </div>
                            ) : (
                                <div className="h-[420px] w-full">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <ComposedChart
                                            data={chartData}
                                            margin={{ top: 16, right: 16, bottom: 24, left: 0 }}
                                            barGap={2}
                                            barCategoryGap="20%"
                                        >
                                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                                            <XAxis
                                                dataKey="subject"
                                                tick={{ fontSize: 10, fontWeight: 600 }}
                                                interval={0}
                                                angle={-25}
                                                textAnchor="end"
                                                height={64}
                                                axisLine={{ stroke: 'hsl(var(--border))' }}
                                            />
                                            <YAxis
                                                domain={[0, 100]}
                                                ticks={[0, 20, 40, 60, 80, 100]}
                                                tick={{ fontSize: 11 }}
                                                axisLine={{ stroke: 'hsl(var(--border))' }}
                                            />
                                            <Tooltip
                                                labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName || ''}
                                                contentStyle={{
                                                    borderRadius: '6px',
                                                    border: '1px solid hsl(var(--border))',
                                                    backgroundColor: 'hsl(var(--card))',
                                                    fontSize: '12px',
                                                }}
                                                cursor={{ fill: 'hsl(var(--muted))' }}
                                            />
                                            <Legend
                                                verticalAlign="top"
                                                height={32}
                                                iconType="circle"
                                                wrapperStyle={{ fontSize: '11px', fontWeight: 600 }}
                                            />

                                            {semesters.map((sem, index) => (
                                                <Bar
                                                    key={sem.id}
                                                    dataKey={sem.id}
                                                    name={sem.name.replace('Semester ', 'Smt ')}
                                                    fill={COLORS[index % COLORS.length]}
                                                    radius={[2, 2, 0, 0]}
                                                    barSize={8}
                                                />
                                            ))}

                                            <Line
                                                type="monotone"
                                                dataKey="average"
                                                name="Rata-rata"
                                                stroke="hsl(var(--primary))"
                                                strokeWidth={2.5}
                                                dot={{ fill: 'hsl(var(--primary))', r: 3.5 }}
                                                activeDot={{ r: 5 }}
                                            />
                                        </ComposedChart>
                                    </ResponsiveContainer>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Tabel per siswa */}
                    <div className="overflow-hidden rounded-md border border-foreground/30 bg-card">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-foreground/30 bg-table-header px-3 py-2 text-table-header-foreground">
                            <h2 className="text-sm font-semibold">Rincian Nilai per Mata Pelajaran</h2>
                            <p className="text-[11px] font-medium tabular-nums">
                                {filteredChartTable.length} dari {chartData.length} mapel
                            </p>
                        </div>
                        <div className="p-3">
                            <div className="overflow-x-auto rounded-md border border-foreground/25">
                                <Table className="[&_tr]:border-foreground/25">
                                    <TableHeader className="bg-table-header [&_th]:text-table-header-foreground">
                                        <TableRow className="hover:bg-transparent">
                                            <TableHead className="w-[44px] text-center">No</TableHead>
                                            <TableHead>Mata Pelajaran</TableHead>
                                            {semesters.map((sem) => (
                                                <TableHead key={sem.id} className="text-center">
                                                    {sem.name.replace('Semester ', 'Smt ')}
                                                </TableHead>
                                            ))}
                                            <TableHead className="text-center">Rata-rata</TableHead>
                                            <TableHead className="w-[110px] text-center">Tren</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {loadingChart ? (
                                            Array.from({ length: 5 }).map((_, i) => (
                                                <TableRow key={i}>
                                                    <TableCell colSpan={semesters.length + 4} className="py-1.5">
                                                        <Skeleton className="h-4 w-full" />
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        ) : filteredChartTable.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={semesters.length + 4} className="h-32 text-center text-xs font-medium text-foreground/80">
                                                    {chartData.length === 0
                                                        ? 'Belum ada nilai untuk siswa ini. Pilih siswa lain untuk melihat rincian.'
                                                        : 'Tidak ada mata pelajaran pada filter ini. Pilih Semua Mapel untuk melihat seluruh nilai.'}
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            filteredChartTable.map((item, index) => (
                                                <TableRow key={item.subject} className="hover:bg-muted/50">
                                                    <TableCell className="py-1.5 text-center text-[11px] tabular-nums text-foreground/80">
                                                        {index + 1}
                                                    </TableCell>
                                                    <TableCell className="py-1.5 text-xs font-medium leading-tight">
                                                        {item.fullName || item.subject}
                                                    </TableCell>
                                                    {semesters.map((sem) => (
                                                        <TableCell key={sem.id} className="py-1.5 text-center text-[11px] font-medium tabular-nums">
                                                            {item[sem.id] !== undefined ? (
                                                                <span className={item[sem.id] < 75 ? 'text-destructive' : 'text-foreground'}>
                                                                    {Number(item[sem.id]).toFixed(1)}
                                                                </span>
                                                            ) : '-'}
                                                        </TableCell>
                                                    ))}
                                                    <TableCell className="py-1.5 text-center text-[11px] font-semibold tabular-nums">
                                                        {item.average > 0 ? Number(item.average).toFixed(1) : '-'}
                                                    </TableCell>
                                                    <TableCell className="py-1.5 text-center text-[11px] tabular-nums">
                                                        {item.delta === null ? (
                                                            <span className="text-foreground/80">-</span>
                                                        ) : item.delta > 0 ? (
                                                            <span className="inline-flex items-center justify-center gap-0.5 font-medium text-primary">
                                                                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                                                                <span>Naik {item.delta.toFixed(1)}</span>
                                                            </span>
                                                        ) : item.delta < 0 ? (
                                                            <span className="inline-flex items-center justify-center gap-0.5 font-medium text-destructive">
                                                                <ArrowDownRight className="h-3 w-3" aria-hidden="true" />
                                                                <span>Turun {Math.abs(item.delta).toFixed(1)}</span>
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center justify-center gap-0.5 text-foreground/80">
                                                                <Minus className="h-3 w-3" aria-hidden="true" />
                                                                <span>Stabil</span>
                                                            </span>
                                                        )}
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </div>
                    </div>
                </TabsContent>

                {/* Mode 2: Per Mata Pelajaran */}
                <TabsContent value="per-mapel" className="mt-0 space-y-3">
                    <div className="rounded-md border border-foreground/30 bg-card p-3">
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                            <div className="space-y-1">
                                <Label htmlFor="class-select-mapel" className="text-xs font-medium text-foreground/80">
                                    Pilih Kelas
                                </Label>
                                <Select
                                    value={selectedClassId}
                                    onValueChange={setSelectedClassId}
                                    disabled={classes.length === 0}
                                >
                                    <SelectTrigger id="class-select-mapel" aria-label="Pilih kelas">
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

                            <div className="space-y-1">
                                <Label htmlFor="subject-select" className="text-xs font-medium text-foreground/80">
                                    Pilih Mata Pelajaran
                                </Label>
                                <Select
                                    value={selectedSubjectId}
                                    onValueChange={setSelectedSubjectId}
                                    disabled={loadingStudents || subjects.length === 0}
                                >
                                    <SelectTrigger id="subject-select" aria-label="Pilih mata pelajaran">
                                        <SelectValue placeholder={loadingStudents ? 'Memuat mapel...' : 'Pilih mapel...'} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {subjects.map((sub) => (
                                            <SelectItem key={sub.mata_pelajaran_id} value={sub.mata_pelajaran_id} className="text-xs">
                                                {sub.nm_mapel}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-1">
                                <Label htmlFor="search-student-mapel" className="text-xs font-medium text-foreground/80">
                                    Cari Siswa
                                </Label>
                                <div className="relative">
                                    <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-foreground/80" aria-hidden="true" />
                                    <Input
                                        id="search-student-mapel"
                                        placeholder="Cari nama atau NISN..."
                                        value={mapelSearch}
                                        onChange={(e) => setMapelSearch(e.target.value)}
                                        className="pl-8 text-xs"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                        {mapelFilterCards.map((card) => {
                            const active = mapelFilter === card.key;
                            return (
                                <button
                                    key={card.key}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() => setMapelFilter(card.key)}
                                    className={`rounded-md border border-foreground/30 px-3 py-2.5 text-left transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                                        active ? 'bg-muted shadow-[inset_3px_0_0_hsl(var(--primary))]' : 'bg-card'
                                    }`}
                                >
                                    <p className="text-[11px] font-medium text-foreground/80">{card.label}</p>
                                    <p className="text-lg font-semibold leading-tight tabular-nums">{card.value}</p>
                                </button>
                            );
                        })}
                    </div>

                    <div className="overflow-hidden rounded-md border border-foreground/30 bg-card">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-foreground/30 bg-table-header px-3 py-2 text-table-header-foreground">
                            <div>
                                <h2 className="text-sm font-semibold">
                                    {activeSubjectName || 'Perbandingan Nilai'}
                                </h2>
                                <p className="text-[11px] font-medium">
                                    {analysisTeacher && analysisTeacher !== '-' ? `Guru: ${analysisTeacher}` : 'Guru belum ditentukan'}
                                    {mapelOverview.avgPrev && mapelOverview.avgCur
                                        ? ` · Rerata kelas: ${mapelOverview.avgPrev} ke ${mapelOverview.avgCur}`
                                        : ''}
                                </p>
                            </div>
                            <p className="text-[11px] font-medium tabular-nums">
                                {filteredAnalysis.length} dari {analysisMapel.length} siswa
                            </p>
                        </div>

                        <div className="p-3">
                            <div className="max-h-[70vh] overflow-auto rounded-md border border-foreground/25">
                                <Table className="[&_tr]:border-foreground/25">
                                    <TableHeader className="sticky top-0 z-10 bg-table-header [&_th]:text-table-header-foreground">
                                        <TableRow className="hover:bg-transparent">
                                            <TableHead className="w-[44px] text-center">No</TableHead>
                                            <TableHead>Nama Siswa</TableHead>
                                            <TableHead className="text-center">{analysisSemesters?.previous?.name || 'Semester Lalu'}</TableHead>
                                            <TableHead className="text-center">{analysisSemesters?.current?.name || 'Semester Sekarang'}</TableHead>
                                            <TableHead className="w-[80px] text-center">Selisih</TableHead>
                                            <TableHead className="w-[100px] text-center">Status</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {loadingMapel ? (
                                            Array.from({ length: 6 }).map((_, i) => (
                                                <TableRow key={i}>
                                                    <TableCell className="py-1.5"><Skeleton className="mx-auto h-4 w-4" /></TableCell>
                                                    <TableCell className="py-1.5"><Skeleton className="h-4 w-full" /></TableCell>
                                                    <TableCell className="py-1.5"><Skeleton className="mx-auto h-4 w-12" /></TableCell>
                                                    <TableCell className="py-1.5"><Skeleton className="mx-auto h-4 w-12" /></TableCell>
                                                    <TableCell className="py-1.5"><Skeleton className="mx-auto h-4 w-10" /></TableCell>
                                                    <TableCell className="py-1.5"><Skeleton className="mx-auto h-4 w-16" /></TableCell>
                                                </TableRow>
                                            ))
                                        ) : filteredAnalysis.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={6} className="h-32 text-center text-xs font-medium text-foreground/80">
                                                    {!selectedSubjectId
                                                        ? 'Belum ada mata pelajaran di kelas ini. Pilih kelas lain untuk melanjutkan.'
                                                        : mapelFilter !== 'all' || mapelSearch
                                                            ? 'Tidak ada siswa yang sesuai filter atau pencarian. Ubah ke Semua Siswa untuk melihat seluruh data.'
                                                            : 'Belum ada nilai untuk mata pelajaran ini. Pilih mapel lain atau tunggu nilai diisi.'}
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            filteredAnalysis.map((item, index) => (
                                                <TableRow key={item.peserta_didik_id} className="hover:bg-muted/50">
                                                    <TableCell className="py-1.5 text-center text-[11px] tabular-nums text-foreground/80">{index + 1}</TableCell>
                                                    <TableCell className="py-1.5 text-xs font-medium">{item.nm_siswa}</TableCell>
                                                    <TableCell className="py-1.5 text-center text-[11px] tabular-nums text-foreground/80">{item.nilai_prev ?? '-'}</TableCell>
                                                    <TableCell className="py-1.5 text-center text-[11px] font-medium tabular-nums">{item.nilai_cur ?? '-'}</TableCell>
                                                    <TableCell className="py-1.5 text-center text-[11px] font-semibold tabular-nums text-foreground/80">
                                                        {item.delta !== null ? (item.delta > 0 ? `+${item.delta}` : item.delta) : '-'}
                                                    </TableCell>
                                                    <TableCell className="py-1.5 text-center">
                                                        {item.delta === null ? (
                                                            <Badge variant="outline" className="h-5 border-foreground/40 px-2 py-0 text-[11px] font-medium text-foreground/80">
                                                                Tanpa data
                                                            </Badge>
                                                        ) : item.delta < 0 ? (
                                                            <Badge className="h-5 gap-1 border border-destructive/40 bg-destructive/10 px-2 py-0 text-[11px] font-medium text-destructive hover:bg-destructive/10">
                                                                <ArrowDownRight className="h-3 w-3" aria-hidden="true" /> Turun
                                                            </Badge>
                                                        ) : item.delta > 0 ? (
                                                            <Badge className="h-5 gap-1 border-transparent bg-primary/10 px-2 py-0 text-[11px] font-medium text-primary hover:bg-primary/10">
                                                                <ArrowUpRight className="h-3 w-3" aria-hidden="true" /> Naik
                                                            </Badge>
                                                        ) : (
                                                            <Badge variant="outline" className="h-5 border-foreground/40 px-2 py-0 text-[11px] font-medium text-foreground/80">
                                                                Stabil
                                                            </Badge>
                                                        )}
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </div>
                    </div>
                </TabsContent>
            </Tabs>
        </div>
    );
}
