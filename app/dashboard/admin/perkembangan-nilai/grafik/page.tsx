'use client';

import { useEffect, useState, useMemo, useCallback } from 'react';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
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
import { Layers, BarChart3, AlertCircle } from 'lucide-react';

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

// Satu hue petrol untuk semua batang; sumbu X sudah memberi identitas mapel,
// Warna batang per mapel: hue berbeda, kontras >= 3:1 terhadap latar putih.
// Dikecualikan dari aturan "tanpa warna per kategori" atas permintaan pemilik
// produk; sumbu X tetap menyebut nama mapel sebagai penanda utama.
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
        () => mapel.map((m) => ({ name: m.nm_mapel, rata: m.rata ?? 0 })).filter((d) => d.rata > 0),
        [mapel]
    );

    const selectedClassName = useMemo(
        () => classes.find((c) => c.rombongan_belajar_id === selectedClassId)?.nm_kelas || '',
        [classes, selectedClassId]
    );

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
        <div className="space-y-3 pb-4">
            <div className="space-y-0.5">
                <h1 className="text-xl font-semibold">Monitoring Grafik Nilai Rapor</h1>
                <p className="text-xs text-foreground/80">
                    Statistik nilai rapor per mata pelajaran untuk satu rombongan belajar.
                </p>
            </div>

            {error && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-3">
                    <AlertCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
                    <span className="text-xs text-destructive">{error}</span>
                </div>
            )}

            <div className="rounded-md border border-foreground/30 bg-card px-3 py-2">
                <div className="max-w-md space-y-1">
                    <Label htmlFor="class-select" className="flex items-center gap-1.5 text-[11px] font-medium text-foreground/80">
                        <Layers className="h-3 w-3" aria-hidden="true" /> Pilih Rombongan Belajar
                    </Label>
                    <Select value={selectedClassId} onValueChange={setSelectedClassId}>
                        <SelectTrigger id="class-select" aria-label="Pilih rombongan belajar">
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
            </div>

            <div className="rounded-md border border-foreground/30 bg-card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-foreground/30 bg-table-header px-3 py-2 text-table-header-foreground">
                    <div className="flex items-center gap-2">
                        <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                        <h2 className="text-sm font-semibold">Rata-Rata Nilai per Mata Pelajaran {selectedClassName}</h2>
                    </div>
                    <p className="text-[11px] font-medium">Nilai pengetahuan seluruh siswa</p>
                </div>
                <div className="px-2 py-4 md:px-4">
                    {loadingMapel ? (
                        <Skeleton className="h-[400px] w-full" />
                    ) : chartData.length === 0 ? (
                        <div className="flex h-[400px] items-center justify-center rounded-md border border-foreground/25 bg-muted/40 text-xs font-medium text-foreground/80">
                            Belum ada data nilai untuk kelas ini. Pilih kelas lain atau tunggu sinkronisasi e-Rapor.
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
                                            borderRadius: '6px',
                                            border: '1px solid hsl(var(--border))',
                                            boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                                            fontSize: '12px',
                                        }}
                                        cursor={{ fill: 'hsl(var(--muted))' }}
                                    />
                                    <Bar dataKey="rata" name="Rata-rata" radius={[3, 3, 0, 0]} barSize={28}>
                                        {chartData.map((_, index) => (
                                            <Cell key={index} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </div>
            </div>

            <div className="rounded-md border border-foreground/30 bg-card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-foreground/30 bg-table-header px-3 py-2 text-table-header-foreground">
                    <h2 className="text-sm font-semibold">Tabel Statistik Nilai Rapor</h2>
                    <p className="text-[11px] font-medium tabular-nums">{mapel.length} mata pelajaran</p>
                </div>
                <div className="p-3">
                    <div className="overflow-x-auto">
                        <Table className="rounded-md border border-foreground/25 [&_tr]:border-foreground/25">
                            <TableHeader className="bg-table-header [&_th]:text-table-header-foreground">
                                <TableRow className="hover:bg-transparent border-none">
                                    <TableHead className="w-[40px] text-center" rowSpan={2}>No</TableHead>
                                    <TableHead rowSpan={2}>Nama Mapel</TableHead>
                                    <TableHead rowSpan={2}>Rombel</TableHead>
                                    <TableHead rowSpan={2}>Guru Mapel</TableHead>
                                    <TableHead className="p-0 text-center" colSpan={4}>
                                        <div className="py-1">Statistik Nilai Rapor</div>
                                    </TableHead>
                                </TableRow>
                                <TableRow className="hover:bg-transparent border-none bg-table-header">
                                    {['Jumlah Data', 'Nilai Tertinggi', 'Nilai Terendah', 'Rata-Rata Nilai'].map((h) => (
                                        <TableHead key={h} className="text-center">{h}</TableHead>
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
                                        <TableCell colSpan={8} className="h-32 text-center text-xs font-medium text-foreground/80">
                                            Belum ada data nilai yang diinputkan untuk kelas ini.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    mapel.map((item, index) => (
                                        <TableRow
                                            key={item.mata_pelajaran_id}
                                            className={item.jumlah === 0 ? 'bg-destructive/10' : 'hover:bg-muted/50'}
                                            title={item.jumlah === 0 ? 'Belum ada nilai' : undefined}
                                        >
                                            <TableCell className="py-1.5 text-center text-[11px] tabular-nums text-foreground/80">{index + 1}</TableCell>
                                            <TableCell
                                                className="py-1.5 text-xs font-medium leading-tight"
                                                title={item.nm_mapel_full}
                                            >
                                                {item.nm_mapel}
                                            </TableCell>
                                            <TableCell className="py-1.5 text-center text-[11px] font-medium text-foreground/80">{item.nm_kelas}</TableCell>
                                            <TableCell className="py-1.5 text-[11px] text-foreground/80">{item.nama_guru}</TableCell>
                                            <TableCell className="py-1.5 text-center text-[11px] tabular-nums text-foreground/80">{item.jumlah}</TableCell>
                                            <TableCell className="py-1.5 text-center text-[11px] tabular-nums text-foreground/80">{item.tertinggi !== null ? item.tertinggi.toFixed(1) : '-'}</TableCell>
                                            <TableCell className="py-1.5 text-center text-[11px] tabular-nums text-foreground/80">{item.terendah !== null ? item.terendah.toFixed(1) : '-'}</TableCell>
                                            <TableCell className="py-1.5 text-center text-[11px] font-semibold tabular-nums text-foreground">{item.rata !== null ? item.rata.toFixed(1) : '-'}</TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </div>
            </div>
        </div>
    );
}
