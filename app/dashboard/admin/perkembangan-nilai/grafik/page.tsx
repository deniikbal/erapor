'use client';

import { useEffect, useState, useMemo, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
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
    ResponsiveContainer,
    Cell,
} from 'recharts';
import { Layers, BarChart3 } from 'lucide-react';

interface ClassInfo {
    rombongan_belajar_id: string;
    nm_kelas: string;
}

interface MapelStat {
    mata_pelajaran_id: string;
    nm_mapel: string;
    nm_mapel_full: string;
    nm_kelas: string;
    nama_guru: string;
    jumlah: number;
    tertinggi: number | null;
    terendah: number | null;
    rata: number | null;
}

// Warna batang per mapel: hue berbeda, kontras >= 3:1 terhadap latar putih.
const COLORS = [
    'hsl(215 90% 42%)',
    'hsl(28 95% 45%)',
    'hsl(145 75% 28%)',
    'hsl(275 70% 45%)',
    'hsl(0 78% 45%)',
    'hsl(187 85% 30%)',
    'hsl(325 80% 42%)',
    'hsl(48 95% 32%)',
];

export default function AdminGrafikPerkembanganPage() {
    const [classes, setClasses] = useState<ClassInfo[]>([]);
    const [selectedClassId, setSelectedClassId] = useState<string>('');
    const [mapel, setMapel] = useState<MapelStat[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadingMapel, setLoadingMapel] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        const loadClasses = async () => {
            try {
                const res = await fetch('/api/admin/perkembangan-nilai');
                const data = await res.json();
                if (data.error) throw new Error(data.error);
                setClasses(data.classes || []);
                if (data.classes?.length) setSelectedClassId(data.classes[0].rombongan_belajar_id);
            } catch (err: any) {
                setError(err.message || 'Gagal memuat data kelas');
            } finally {
                setLoading(false);
            }
        };
        loadClasses();
    }, []);

    const loadMapel = useCallback(async () => {
        if (!selectedClassId) return;
        setLoadingMapel(true);
        setError('');
        try {
            const res = await fetch(`/api/admin/perkembangan-nilai/kelas?rombongan_belajar_id=${selectedClassId}`);
            const data = await res.json();
            if (!res.ok || data.error) throw new Error(data.error || 'Gagal memuat data nilai kelas');
            setMapel(data.mapel || []);
        } catch (err: any) {
            setError(err.message || 'Gagal memuat data nilai kelas');
            setMapel([]);
        } finally {
            setLoadingMapel(false);
        }
    }, [selectedClassId]);

    useEffect(() => {
        loadMapel();
    }, [loadMapel]);

    const chartData = useMemo(
        () => mapel.map((m) => ({ name: m.nm_mapel, rata: m.rata ?? 0 })),
        [mapel]
    );

    const selectedClassName = useMemo(
        () => classes.find((c) => c.rombongan_belajar_id === selectedClassId)?.nm_kelas || '',
        [classes, selectedClassId]
    );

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
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-0.5">
                    <h1 className="text-base font-semibold">Monitoring Grafik Nilai Rapor</h1>
                    <p className="text-[13px] text-muted-foreground font-medium max-w-2xl">
                        Statistik nilai rapor per mata pelajaran untuk satu rombongan belajar.
                    </p>
                </div>
            </div>

            {error && (
                <Alert variant="destructive" className="py-2">
                    <AlertDescription className="text-xs font-medium">{error}</AlertDescription>
                </Alert>
            )}

            <Card className="rounded-sm shadow-sm border border-input bg-white">
                <CardContent className="py-3 px-4">
                    <div className="max-w-md space-y-1.5">
                        <Label htmlFor="class-select" className="text-[11px] text-muted-foreground flex items-center gap-1.5 pl-1">
                            <Layers className="h-3 w-3 text-foreground" /> Pilih Rombongan Belajar
                        </Label>
                        <Select value={selectedClassId} onValueChange={setSelectedClassId}>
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
                </CardContent>
            </Card>

            <Card className="rounded-md border bg-card overflow-hidden">
                <CardHeader className="border-b bg-muted/50 py-2">
                    <CardTitle className="text-sm font-medium text-foreground flex items-center gap-2">
                        <BarChart3 className="h-4 w-4" /> Rata-Rata Nilai per Mata Pelajaran {selectedClassName}
                    </CardTitle>
                    <CardDescription className="text-[11px]">
                        Rata-rata nilai pengetahuan seluruh siswa di kelas ini.
                    </CardDescription>
                </CardHeader>
                <CardContent className="pt-6 pb-2 px-2 md:px-4">
                    {loadingMapel ? (
                        <Skeleton className="h-[400px] w-full" />
                    ) : chartData.length === 0 ? (
                        <div className="flex items-center justify-center h-[400px] text-muted-foreground bg-muted/50 rounded-lg border-2 border-dashed border-border text-sm font-medium">
                            Tidak ada data nilai untuk kelas ini
                        </div>
                    ) : (
                        <div className="h-[420px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={chartData} margin={{ top: 20, right: 20, bottom: 40, left: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                                    <XAxis
                                        dataKey="name"
                                        tick={{ fontSize: 9, fontWeight: 600 }}
                                        interval={0}
                                        angle={-25}
                                        textAnchor="end"
                                        height={70}
                                        axisLine={{ stroke: 'hsl(var(--border))' }}
                                    />
                                    <YAxis
                                        domain={[0, 100]}
                                        ticks={[0, 20, 40, 60, 80, 100]}
                                        tick={{ fontSize: 11 }}
                                        axisLine={{ stroke: 'hsl(var(--border))' }}
                                    />
                                    <Tooltip
                                        formatter={(value: any) => [Number(value).toFixed(1), 'Rata-rata']}
                                        contentStyle={{
                                            borderRadius: '8px',
                                            border: 'none',
                                            boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                                            fontSize: '12px',
                                        }}
                                        cursor={{ fill: 'hsl(var(--muted))' }}
                                    />
                                    <Bar dataKey="rata" name="Rata-rata" radius={[4, 4, 0, 0]} barSize={28}>
                                        {chartData.map((_, index) => (
                                            <Cell key={index} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </CardContent>
            </Card>

            <Card className="rounded-md border bg-card overflow-hidden mt-4">
                <CardHeader className="bg-background border-b py-3 px-4">
                    <CardTitle className="text-sm font-medium text-foreground flex items-center gap-2">
                        Tabel Statistik Nilai Rapor
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-0 px-4 pb-4">
                    <div className="overflow-x-auto mt-4">
                        <Table className="border rounded-md">
                            <TableHeader className="bg-muted/50">
                                <TableRow className="hover:bg-transparent border-none">
                                    <TableHead className="text-muted-foreground font-medium w-[40px] border-r border-border text-center py-1 text-[11px]" rowSpan={2}>No</TableHead>
                                    <TableHead className="text-muted-foreground font-medium border-r border-border py-1 text-[11px]" rowSpan={2}>Nama Mapel</TableHead>
                                    <TableHead className="text-muted-foreground font-medium border-r border-border py-1 text-[11px]" rowSpan={2}>Rombel</TableHead>
                                    <TableHead className="text-muted-foreground font-medium border-r border-border py-1 text-[11px]" rowSpan={2}>Guru Mapel</TableHead>
                                    <TableHead className="text-muted-foreground font-medium p-0 text-center border-b border-border" colSpan={4}>
                                        <div className="py-1 text-[11px] font-semibold">Statistik Nilai Rapor</div>
                                    </TableHead>
                                </TableRow>
                                <TableRow className="hover:bg-transparent border-none bg-muted/50">
                                    {['Jumlah Data', 'Nilai Tertinggi', 'Nilai Terendah', 'Rata-Rata Nilai'].map((h) => (
                                        <TableHead key={h} className="text-muted-foreground font-medium border-r border-border text-center text-[11px] py-1 last:border-r-0">{h}</TableHead>
                                    ))}
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loadingMapel ? (
                                    Array.from({ length: 5 }).map((_, i) => (
                                        <TableRow key={i}>
                                            <TableCell colSpan={8}><Skeleton className="h-8 w-full" /></TableCell>
                                        </TableRow>
                                    ))
                                ) : mapel.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={8} className="h-32 text-center text-muted-foreground font-medium">
                                            Belum ada data nilai yang diinputkan
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    mapel.map((item, index) => (
                                        <TableRow
                                            key={item.mata_pelajaran_id}
                                            className={item.jumlah === 0 ? 'bg-destructive/10' : index % 2 === 0 ? 'bg-white' : 'bg-background/50'}
                                            title={item.jumlah === 0 ? 'Belum ada nilai' : undefined}
                                        >
                                            <TableCell className="text-center font-medium text-foreground border-r border-border py-1.5 text-xs">{index + 1}</TableCell>
                                            <TableCell
                                                className="font-medium text-foreground border-r border-border py-1.5 text-xs leading-tight"
                                                title={item.nm_mapel_full}
                                            >
                                                {item.nm_mapel}
                                            </TableCell>
                                            <TableCell className="text-center text-foreground border-r border-border py-1.5 text-[11px] font-medium">{item.nm_kelas}</TableCell>
                                            <TableCell className="text-foreground border-r border-border py-1.5 text-[11px] font-medium">{item.nama_guru}</TableCell>
                                            <TableCell className="text-center text-foreground border-r border-border py-1.5 text-[11px] font-medium">{item.jumlah}</TableCell>
                                            <TableCell className="text-center text-foreground border-r border-border py-1.5 text-[11px] font-medium">{item.tertinggi !== null ? item.tertinggi.toFixed(1) : '-'}</TableCell>
                                            <TableCell className="text-center text-foreground border-r border-border py-1.5 text-[11px] font-medium">{item.terendah !== null ? item.terendah.toFixed(1) : '-'}</TableCell>
                                            <TableCell className="text-center font-semibold text-foreground bg-muted/50 py-1.5 text-[11px]">{item.rata !== null ? item.rata.toFixed(1) : '-'}</TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
