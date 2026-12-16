'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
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
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from '@/components/ui/dialog';
import { ChevronLeft, ChevronRight, Search, AlertCircle, BarChart3, FileText } from 'lucide-react';
import {
    BarChart,
    Bar,
    Legend,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
} from 'recharts';

export interface ClassInfo {
    rombongan_belajar_id: string;
    nm_kelas: string;
}

interface SlotInfo {
    label: string;
    semester_id: string | null;
    nama: string | null;
}

interface StudentRow {
    peserta_didik_id: string;
    nm_siswa: string;
    nisn: string | null;
    nis: string | null;
    nm_kelas: string;
    nilai: Record<string, { rata: number; mapel: number }>;
    deskripsi: string[];
}

// Warna batang per semester: hue berbeda (bukan gradasi), kontras >= 3:1 di latar putih.
const COLORS = [
    'hsl(215 90% 42%)',
    'hsl(28 95% 45%)',
    'hsl(145 75% 28%)',
    'hsl(275 70% 45%)',
    'hsl(0 78% 45%)',
    'hsl(187 85% 30%)',
];

const PER_PAGE = 20;

export function KetuntasanRaporTable({ classes }: { classes: ClassInfo[] }) {
    const [selectedClassId, setSelectedClassId] = useState<string>('');
    const [searchQuery, setSearchQuery] = useState('');
    const [slots, setSlots] = useState<SlotInfo[]>([]);
    const [students, setStudents] = useState<StudentRow[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [page, setPage] = useState(1);

    const [modalStudent, setModalStudent] = useState<StudentRow | null>(null);
    const [modalRows, setModalRows] = useState<any[]>([]);
    const [modalLoading, setModalLoading] = useState(false);
    const [modalError, setModalError] = useState('');

    const [deskripsiStudent, setDeskripsiStudent] = useState<StudentRow | null>(null);
    const [deskripsiRows, setDeskripsiRows] = useState<{ nm_mapel: string; bySem: Record<string, string> }[]>([]);
    const [deskripsiLoading, setDeskripsiLoading] = useState(false);
    const [deskripsiError, setDeskripsiError] = useState('');

    useEffect(() => {
        if (!selectedClassId && classes.length > 0) {
            setSelectedClassId(classes[0].rombongan_belajar_id);
        }
    }, [classes, selectedClassId]);

    const loadData = useCallback(async () => {
        if (!selectedClassId) return;
        setLoading(true);
        setError('');
        try {
            const res = await fetch(`/api/perkembangan-nilai/ketuntasan?rombongan_belajar_id=${selectedClassId}`);
            const data = await res.json();
            if (!res.ok || data.error) throw new Error(data.error || 'Data ketuntasan rapor gagal dimuat. Coba lagi.');
            setSlots(data.slots || []);
            setStudents(data.students || []);
        } catch (err: any) {
            setSlots([]);
            setStudents([]);
            setError(err.message || 'Data ketuntasan rapor gagal dimuat. Periksa koneksi lalu coba lagi.');
        } finally {
            setLoading(false);
        }
    }, [selectedClassId]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    useEffect(() => {
        setPage(1);
    }, [selectedClassId, searchQuery]);

    const filteredStudents = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return students;
        return students.filter(
            (s) =>
                s.nm_siswa.toLowerCase().includes(q) ||
                (s.nis && s.nis.includes(q)) ||
                (s.nisn && s.nisn.includes(q))
        );
    }, [students, searchQuery]);

    const totalPages = Math.ceil(filteredStudents.length / PER_PAGE);
    const startIndex = (page - 1) * PER_PAGE;
    const pageStudents = filteredStudents.slice(startIndex, startIndex + PER_PAGE);

    const openStudent = async (student: StudentRow) => {
        setModalStudent(student);
        setModalRows([]);
        setModalError('');
        setModalLoading(true);
        try {
            const res = await fetch(`/api/admin/perkembangan-nilai?peserta_didik_id=${student.peserta_didik_id}`);
            const data = await res.json();
            if (!res.ok || data.error) throw new Error(data.error || 'Nilai rapor siswa gagal dimuat.');
            setModalRows(data.chartData || []);
        } catch (err: any) {
            setModalRows([]);
            setModalError(err.message || 'Nilai rapor siswa gagal dimuat. Tutup lalu coba lagi.');
        } finally {
            setModalLoading(false);
        }
    };

    const openDeskripsi = async (student: StudentRow) => {
        setDeskripsiStudent(student);
        setDeskripsiRows([]);
        setDeskripsiError('');
        setDeskripsiLoading(true);
        try {
            const res = await fetch(`/api/perkembangan-nilai/deskripsi?peserta_didik_id=${student.peserta_didik_id}`);
            const data = await res.json();
            if (!res.ok || data.error) throw new Error(data.error || 'Deskripsi rapor siswa gagal dimuat.');

            const byMapel: Record<string, { nm_mapel: string; bySem: Record<string, string> }> = {};
            (data.rows || []).forEach((r: any) => {
                const entry = (byMapel[r.mata_pelajaran_id] ||= { nm_mapel: r.nm_mapel, bySem: {} });
                entry.bySem[r.semester_id] = r.deskripsi;
            });
            setDeskripsiRows(Object.values(byMapel));
        } catch (err: any) {
            setDeskripsiRows([]);
            setDeskripsiError(err.message || 'Deskripsi rapor siswa gagal dimuat. Tutup lalu coba lagi.');
        } finally {
            setDeskripsiLoading(false);
        }
    };

    // Satu batang per semester untuk tiap mapel (sumbu X = mapel, Y = capaian nilai).
    const semesterSeries = [1, 2, 3, 4, 5, 6]
        .map((n) => ({ n, id: slots[n - 1]?.semester_id, label: slots[n - 1]?.label || `Smt ${n}` }))
        .filter((s) => !!s.id && modalRows.some((row) => row[s.id!] !== undefined && row[s.id!] !== null));

    const barData = modalRows.map((row) => {
        const entry: Record<string, any> = { name: (row.subject || row.fullName || '').slice(0, 12) };
        semesterSeries.forEach((s) => {
            const v = row[s.id!];
            entry[s.id!] = v === undefined || v === null ? null : Number(v);
        });
        return entry;
    });

    const selectedClassName = classes.find((c) => c.rombongan_belajar_id === selectedClassId)?.nm_kelas || '';

    return (
        <div className="space-y-3 pb-4">
            <div className="rounded-md border border-foreground/30 bg-card p-3">
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div className="flex flex-col gap-1">
                        <Label htmlFor="class-select" className="text-xs font-medium text-foreground/80">
                            Pilih Kelas
                        </Label>
                        <Select
                            value={selectedClassId}
                            onValueChange={(value) => {
                                setSelectedClassId(value);
                                setSearchQuery('');
                            }}
                            disabled={loading || classes.length === 0}
                        >
                            <SelectTrigger id="class-select" aria-label="Pilih rombongan belajar">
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
                                placeholder="Cari nama, NIS, atau NISN..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="pl-8 text-xs"
                            />
                        </div>
                    </div>
                </div>
            </div>

            {error && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-3">
                    <AlertCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
                    <span className="text-xs text-destructive">{error}</span>
                    <button
                        type="button"
                        onClick={loadData}
                        className="inline-flex min-h-[44px] items-center text-xs font-semibold text-destructive underline underline-offset-2"
                    >
                        Coba lagi
                    </button>
                </div>
            )}

            <div className="overflow-hidden rounded-md border border-foreground/30 bg-card">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-foreground/30 bg-table-header px-3 py-2 text-table-header-foreground">
                    <h2 className="text-sm font-semibold">
                        Ketuntasan Rapor {selectedClassName}
                    </h2>
                    <p className="text-[11px] font-medium tabular-nums">
                        {filteredStudents.length} dari {students.length} siswa
                    </p>
                </div>

                <div className="p-3">
                    <div className="overflow-x-auto rounded-md border border-foreground/25">
                        <Table className="[&_tr]:border-foreground/25">
                            <TableHeader className="bg-table-header [&_th]:text-table-header-foreground">
                                <TableRow className="hover:bg-transparent">
                                    <TableHead className="w-[44px] text-center">No</TableHead>
                                    <TableHead>Nama Siswa</TableHead>
                                    <TableHead className="w-[110px] text-center">NISN</TableHead>
                                    <TableHead className="w-[100px] text-center">NIS</TableHead>
                                    <TableHead className="w-[140px] whitespace-nowrap text-center">Nilai Rapor</TableHead>
                                    <TableHead className="w-[150px] whitespace-nowrap text-center">Deskripsi Rapor</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loading ? (
                                    Array.from({ length: 6 }).map((_, i) => (
                                        <TableRow key={i}>
                                            <TableCell className="py-1.5"><Skeleton className="mx-auto h-4 w-4" /></TableCell>
                                            <TableCell className="py-1.5"><Skeleton className="h-4 w-full" /></TableCell>
                                            <TableCell className="py-1.5"><Skeleton className="mx-auto h-4 w-20" /></TableCell>
                                            <TableCell className="py-1.5"><Skeleton className="mx-auto h-4 w-16" /></TableCell>
                                            <TableCell className="py-1.5"><Skeleton className="mx-auto h-8 w-24" /></TableCell>
                                            <TableCell className="py-1.5"><Skeleton className="mx-auto h-8 w-28" /></TableCell>
                                        </TableRow>
                                    ))
                                ) : filteredStudents.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={6} className="h-32 text-center text-xs font-medium text-foreground/80">
                                            {classes.length === 0
                                                ? 'Belum ada kelas pada semester aktif. Hubungi administrator sekolah untuk pendataan.'
                                                : students.length === 0
                                                    ? 'Belum ada siswa pada kelas ini. Pilih kelas lain untuk melanjutkan.'
                                                    : 'Tidak ada siswa yang sesuai pencarian. Hapus kata kunci untuk melihat semua.'}
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    pageStudents.map((item, index) => (
                                        <TableRow key={item.peserta_didik_id} className="hover:bg-muted/50">
                                            <TableCell className="py-1.5 text-center text-[11px] tabular-nums text-foreground/80">
                                                {startIndex + index + 1}
                                            </TableCell>
                                            <TableCell className="py-1.5 text-xs font-medium leading-tight">
                                                {item.nm_siswa}
                                            </TableCell>
                                            <TableCell className="py-1.5 text-center text-[11px] font-mono tabular-nums text-foreground/80">
                                                {item.nisn || '-'}
                                            </TableCell>
                                            <TableCell className="py-1.5 text-center text-[11px] font-mono tabular-nums text-foreground/80">
                                                {item.nis || '-'}
                                            </TableCell>
                                            <TableCell className="py-1.5 text-center">
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="default"
                                                    onClick={() => openStudent(item)}
                                                    className="gap-1.5 text-[11px]"
                                                >
                                                    <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                                                    Lihat Nilai
                                                </Button>
                                            </TableCell>
                                            <TableCell className="py-1.5 text-center">
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    onClick={() => openDeskripsi(item)}
                                                    className="gap-1.5 bg-chart-2 text-[11px] text-primary-foreground hover:bg-chart-2/90"
                                                >
                                                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                                                    Lihat Deskripsi
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>

                    {totalPages > 1 && (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-3">
                            <p className="text-xs font-medium text-foreground/80">
                                Menampilkan {startIndex + 1} - {Math.min(startIndex + PER_PAGE, filteredStudents.length)} dari {filteredStudents.length} siswa
                            </p>
                            <div className="flex items-center gap-1">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                                    disabled={page === 1}
                                    aria-label="Halaman sebelumnya"
                                    title="Halaman sebelumnya"
                                    className="h-8 w-8 p-0 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"
                                >
                                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                                </Button>
                                <div className="flex items-center gap-1">
                                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => {
                                        if (n === 1 || n === totalPages || (n >= page - 1 && n <= page + 1)) {
                                            const isCurrent = n === page;
                                            return (
                                                <Button
                                                    key={n}
                                                    variant={isCurrent ? 'default' : 'outline'}
                                                    size="sm"
                                                    onClick={() => setPage(n)}
                                                    aria-current={isCurrent ? 'page' : undefined}
                                                    aria-label={`Halaman ${n}`}
                                                    className="h-8 w-8 p-0 text-[11px] tabular-nums [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"
                                                >
                                                    {n}
                                                </Button>
                                            );
                                        }
                                        if (n === page - 2 || n === page + 2) {
                                            return <span key={n} className="px-1 text-xs text-foreground/80">...</span>;
                                        }
                                        return null;
                                    })}
                                </div>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                    disabled={page === totalPages}
                                    aria-label="Halaman berikutnya"
                                    title="Halaman berikutnya"
                                    className="h-8 w-8 p-0 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"
                                >
                                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Dialog Nilai Rapor */}
            <Dialog open={!!modalStudent} onOpenChange={(open) => !open && setModalStudent(null)}>
                <DialogContent className="flex max-h-[90vh] max-w-5xl flex-col">
                    <DialogHeader>
                        <DialogTitle>Nilai Rapor: {modalStudent?.nm_siswa}</DialogTitle>
                        <DialogDescription>
                            {modalStudent?.nm_kelas} · NIS {modalStudent?.nis || '-'} · NISN {modalStudent?.nisn || '-'}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
                        {modalError && (
                            <div className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                                <span>{modalError}</span>
                            </div>
                        )}

                        {!modalLoading && semesterSeries.length > 0 && (
                            <div className="rounded-md border border-foreground/25 bg-card p-2">
                                <p className="px-1 pb-1 text-xs font-semibold text-foreground">
                                    Grafik Capaian Nilai per Mata Pelajaran
                                </p>
                                <div className="h-[250px] w-full">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={barData} margin={{ top: 10, right: 16, bottom: 36, left: -10 }} barGap={2}>
                                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                                            <XAxis
                                                dataKey="name"
                                                tick={{ fontSize: 9, fontWeight: 600 }}
                                                interval={0}
                                                angle={-25}
                                                textAnchor="end"
                                                height={56}
                                                axisLine={{ stroke: 'hsl(var(--border))' }}
                                            />
                                            <YAxis
                                                domain={[0, 100]}
                                                ticks={[0, 20, 40, 60, 80, 100]}
                                                tick={{ fontSize: 10 }}
                                                axisLine={{ stroke: 'hsl(var(--border))' }}
                                            />
                                            <Tooltip
                                                formatter={(value: any) => [Number(value).toFixed(1), '']}
                                                contentStyle={{
                                                    borderRadius: '6px',
                                                    border: '1px solid hsl(var(--border))',
                                                    backgroundColor: 'hsl(var(--card))',
                                                    fontSize: '12px',
                                                }}
                                                cursor={{ fill: 'hsl(var(--muted))' }}
                                            />
                                            <Legend verticalAlign="top" height={24} iconType="circle" wrapperStyle={{ fontSize: '10px', fontWeight: 600 }} />
                                            {semesterSeries.map((s, i) => (
                                                <Bar
                                                    key={s.id}
                                                    dataKey={s.id!}
                                                    name={s.label}
                                                    fill={COLORS[i % COLORS.length]}
                                                    radius={[2, 2, 0, 0]}
                                                    barSize={10}
                                                />
                                            ))}
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        )}

                        <div className="overflow-x-auto rounded-md border border-foreground/25">
                            <Table className="[&_tr]:border-foreground/25">
                                <TableHeader className="bg-table-header [&_th]:text-table-header-foreground">
                                    <TableRow className="hover:bg-transparent">
                                        <TableHead className="w-[40px] text-center">No</TableHead>
                                        <TableHead>Nama Mapel</TableHead>
                                        {[1, 2, 3, 4, 5, 6].map((n) => (
                                            <TableHead key={n} className="text-center">Smt {n}</TableHead>
                                        ))}
                                        <TableHead className="text-center">Rata-rata</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {modalLoading ? (
                                        Array.from({ length: 5 }).map((_, i) => (
                                            <TableRow key={i}>
                                                <TableCell colSpan={9} className="py-1.5"><Skeleton className="h-5 w-full" /></TableCell>
                                            </TableRow>
                                        ))
                                    ) : modalRows.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={9} className="h-24 text-center text-xs font-medium text-foreground/80">
                                                Belum ada nilai untuk siswa ini.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        modalRows.map((row, index) => {
                                            const values = [1, 2, 3, 4, 5, 6]
                                                .map((n) => row[slots[n - 1]?.semester_id || ''])
                                                .filter((v) => v !== undefined && v !== null) as number[];
                                            const rata = values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
                                            return (
                                                <TableRow key={index} className="hover:bg-muted/50">
                                                    <TableCell className="py-1.5 text-center text-[11px] tabular-nums text-foreground/80">{index + 1}</TableCell>
                                                    <TableCell className="py-1.5 text-[11px] font-medium">{row.fullName || row.subject}</TableCell>
                                                    {[1, 2, 3, 4, 5, 6].map((n) => {
                                                        const v = row[slots[n - 1]?.semester_id || ''];
                                                        return (
                                                            <TableCell
                                                                key={n}
                                                                className={`py-1.5 text-center text-[11px] font-medium tabular-nums ${
                                                                    v === undefined || v === null ? 'bg-destructive/10 text-foreground/80' : 'text-foreground'
                                                                }`}
                                                            >
                                                                {v === undefined || v === null ? '-' : Number(v).toFixed(1)}
                                                            </TableCell>
                                                        );
                                                    })}
                                                    <TableCell className="py-1.5 text-center text-[11px] font-semibold tabular-nums text-foreground">
                                                        {rata === null ? '-' : rata.toFixed(1)}
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setModalStudent(null)}>
                            Tutup
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Dialog Deskripsi Rapor */}
            <Dialog open={!!deskripsiStudent} onOpenChange={(open) => !open && setDeskripsiStudent(null)}>
                <DialogContent className="flex max-h-[90vh] max-w-5xl flex-col">
                    <DialogHeader>
                        <DialogTitle>Deskripsi Rapor: {deskripsiStudent?.nm_siswa}</DialogTitle>
                        <DialogDescription>
                            {deskripsiStudent?.nm_kelas} · NIS {deskripsiStudent?.nis || '-'} · NISN {deskripsiStudent?.nisn || '-'}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
                        {deskripsiError && (
                            <div className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                                <span>{deskripsiError}</span>
                            </div>
                        )}

                        <div className="max-h-[60vh] overflow-auto rounded-md border border-foreground/25">
                            <Table className="[&_tr]:border-foreground/25">
                                <TableHeader className="sticky top-0 z-10 bg-table-header [&_th]:text-table-header-foreground">
                                    <TableRow className="hover:bg-transparent">
                                        <TableHead className="w-[40px] text-center">No</TableHead>
                                        <TableHead>Nama Mapel</TableHead>
                                        {[1, 2, 3, 4, 5, 6].map((n) => (
                                            <TableHead key={n} className="text-center">Smt {n}</TableHead>
                                        ))}
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {deskripsiLoading ? (
                                        Array.from({ length: 5 }).map((_, i) => (
                                            <TableRow key={i}>
                                                <TableCell colSpan={8} className="py-1.5"><Skeleton className="h-5 w-full" /></TableCell>
                                            </TableRow>
                                        ))
                                    ) : deskripsiRows.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={8} className="h-24 text-center text-xs font-medium text-foreground/80">
                                                Belum ada deskripsi untuk siswa ini.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        deskripsiRows.map((row, index) => (
                                            <TableRow key={index} className="hover:bg-muted/50">
                                                <TableCell className="py-1.5 text-center text-[11px] tabular-nums text-foreground/80">{index + 1}</TableCell>
                                                <TableCell className="py-1.5 text-[11px] font-medium">{row.nm_mapel}</TableCell>
                                                {[1, 2, 3, 4, 5, 6].map((n) => {
                                                    const teks = row.bySem[slots[n - 1]?.semester_id || ''];
                                                    return (
                                                        <TableCell
                                                            key={n}
                                                            className={`py-1.5 align-top text-[11px] leading-snug ${teks ? 'text-foreground' : 'bg-destructive/10 text-foreground/80'}`}
                                                        >
                                                            {teks || '-'}
                                                        </TableCell>
                                                    );
                                                })}
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDeskripsiStudent(null)}>
                            Tutup
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
