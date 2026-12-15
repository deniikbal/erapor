'use client';

import { useCallback, useEffect, useState } from 'react';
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
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from '@/components/ui/dialog';
import { Layers, ChevronLeft, ChevronRight } from 'lucide-react';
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

export function KetuntasanRaporTable({ classes }: { classes: ClassInfo[] }) {
    const [selectedClassId, setSelectedClassId] = useState<string>('');
    const [slots, setSlots] = useState<SlotInfo[]>([]);
    const [students, setStudents] = useState<StudentRow[]>([]);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [modalStudent, setModalStudent] = useState<StudentRow | null>(null);
    const [modalRows, setModalRows] = useState<any[]>([]);
    const [modalLoading, setModalLoading] = useState(false);
    const [deskripsiStudent, setDeskripsiStudent] = useState<StudentRow | null>(null);
    const [deskripsiRows, setDeskripsiRows] = useState<{ nm_mapel: string; bySem: Record<string, string> }[]>([]);
    const [deskripsiLoading, setDeskripsiLoading] = useState(false);

    useEffect(() => {
        if (!selectedClassId && classes.length > 0) {
            setSelectedClassId(classes[0].rombongan_belajar_id);
        }
    }, [classes, selectedClassId]);

    const loadData = useCallback(async () => {
        if (!selectedClassId) return;
        setLoading(true);
        try {
            const res = await fetch(`/api/perkembangan-nilai/ketuntasan?rombongan_belajar_id=${selectedClassId}`);
            const data = await res.json();
            if (!res.ok || data.error) throw new Error(data.error || 'Gagal memuat data');
            setSlots(data.slots || []);
            setStudents(data.students || []);
        } catch {
            setSlots([]);
            setStudents([]);
        } finally {
            setLoading(false);
        }
    }, [selectedClassId]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    useEffect(() => {
        setPage(1);
    }, [selectedClassId, students.length]);

    const perPage = 20;
    const totalPages = Math.ceil(students.length / perPage);
    const startIndex = (page - 1) * perPage;
    const pageStudents = students.slice(startIndex, startIndex + perPage);

    const openStudent = async (student: StudentRow) => {
        setModalStudent(student);
        setModalRows([]);
        setModalLoading(true);
        try {
            const res = await fetch(`/api/admin/perkembangan-nilai?peserta_didik_id=${student.peserta_didik_id}`);
            const data = await res.json();
            if (!res.ok || data.error) throw new Error(data.error || 'Gagal memuat nilai');
            setModalRows(data.chartData || []);
        } catch {
            setModalRows([]);
        } finally {
            setModalLoading(false);
        }
    };

    const openDeskripsi = async (student: StudentRow) => {
        setDeskripsiStudent(student);
        setDeskripsiRows([]);
        setDeskripsiLoading(true);
        try {
            const res = await fetch(`/api/perkembangan-nilai/deskripsi?peserta_didik_id=${student.peserta_didik_id}`);
            const data = await res.json();
            if (!res.ok || data.error) throw new Error(data.error || 'Gagal memuat deskripsi');

            const byMapel: Record<string, { nm_mapel: string; bySem: Record<string, string> }> = {};
            (data.rows || []).forEach((r: any) => {
                const entry = (byMapel[r.mata_pelajaran_id] ||= { nm_mapel: r.nm_mapel, bySem: {} });
                entry.bySem[r.semester_id] = r.deskripsi;
            });
            setDeskripsiRows(Object.values(byMapel));
        } catch {
            setDeskripsiRows([]);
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

    const colCount = 7;

    return (
        <div className="space-y-3 pb-4">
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
                    <h2 className="text-sm font-semibold">Ketuntasan Rapor</h2>
                    <p className="text-[11px] font-medium tabular-nums">{students.length} siswa</p>
                </div>
                <div className="p-3">
                    <div className="overflow-x-auto">
                        <Table className="rounded-md border border-foreground/25 [&_tr]:border-foreground/25">
                            <TableHeader className="bg-table-header [&_th]:text-table-header-foreground">
                                <TableRow className="hover:bg-transparent border-none">
                                    <TableHead className="w-[40px] text-center">No</TableHead>
                                    <TableHead>Nama Siswa</TableHead>
                                    <TableHead>NISN</TableHead>
                                    <TableHead>NIS</TableHead>
                                    <TableHead>Rombel</TableHead>
                                    <TableHead className="text-center">Ketuntasan Rapor</TableHead>
                                    <TableHead className="text-center">Deskripsi Rapor</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loading ? (
                                    Array.from({ length: 5 }).map((_, i) => (
                                        <TableRow key={i}>
                                            <TableCell colSpan={colCount}><Skeleton className="h-8 w-full" /></TableCell>
                                        </TableRow>
                                    ))
                                ) : students.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={colCount} className="h-32 text-center text-xs font-medium text-foreground/80">
                                            Belum ada siswa pada rombel ini.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    pageStudents.map((item, index) => (
                                        <TableRow key={item.peserta_didik_id} className="hover:bg-muted/50">
                                            <TableCell className="py-1.5 text-center text-[11px] tabular-nums text-foreground/80">{startIndex + index + 1}</TableCell>
                                            <TableCell className="py-1.5 text-xs font-medium leading-tight">{item.nm_siswa}</TableCell>
                                            <TableCell className="py-1.5 text-center text-[11px] font-mono tabular-nums text-foreground/80">{item.nisn || '-'}</TableCell>
                                            <TableCell className="py-1.5 text-center text-[11px] font-mono tabular-nums text-foreground/80">{item.nis || '-'}</TableCell>
                                            <TableCell className="py-1.5 text-center text-[11px] font-medium text-foreground/80">{item.nm_kelas}</TableCell>
                                            <TableCell className="py-1.5 text-center">
                                                <button
                                                    type="button"
                                                    onClick={() => openStudent(item)}
                                                    className="h-8 rounded-md border border-foreground/40 bg-background px-2.5 text-[11px] font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                                >
                                                    Lihat Nilai
                                                </button>
                                            </TableCell>
                                            <TableCell className="py-1.5 text-center">
                                                <button
                                                    type="button"
                                                    onClick={() => openDeskripsi(item)}
                                                    className="h-8 rounded-md border border-foreground/40 bg-background px-2.5 text-[11px] font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                                >
                                                    Lihat Deskripsi
                                                </button>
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
                                Menampilkan {startIndex + 1} - {Math.min(startIndex + perPage, students.length)} dari {students.length} siswa
                            </p>
                            <div className="flex items-center gap-1">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                                    disabled={page === 1}
                                    aria-label="Halaman sebelumnya"
                                    title="Halaman sebelumnya"
                                    className="p-0"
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
                                                    className="w-8 p-0 text-[11px] tabular-nums"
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
                                    className="p-0"
                                >
                                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <Dialog open={!!modalStudent} onOpenChange={(open) => !open && setModalStudent(null)}>
                <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Nilai Rapor: {modalStudent?.nm_siswa}</DialogTitle>
                        <DialogDescription>
                            {modalStudent?.nm_kelas} • NIS {modalStudent?.nis || '-'} • NISN {modalStudent?.nisn || '-'}
                        </DialogDescription>
                    </DialogHeader>

                    {!modalLoading && semesterSeries.length > 0 && (
                        <div className="rounded-md border border-foreground/25 bg-card p-2">
                            <p className="text-[11px] font-semibold text-foreground px-1 pb-1">Grafik Capaian Nilai per Mata Pelajaran</p>
                            <div className="h-[260px] w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={barData} margin={{ top: 10, right: 16, bottom: 40, left: -10 }}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                                        <XAxis
                                            dataKey="name"
                                            tick={{ fontSize: 9, fontWeight: 600 }}
                                            interval={0}
                                            angle={-25}
                                            textAnchor="end"
                                            height={60}
                                            axisLine={{ stroke: 'hsl(var(--border))' }}
                                        />
                                        <YAxis
                                            domain={[0, 100]}
                                            ticks={[0, 20, 40, 60, 80, 100]}
                                            tick={{ fontSize: 10 }}
                                            axisLine={{ stroke: 'hsl(var(--border))' }}
                                            label={{ value: 'Capaian Nilai', angle: -90, position: 'insideLeft', offset: 16, fontSize: 10, fontWeight: 600 }}
                                        />
                                        <Tooltip
                                            formatter={(value: any) => [Number(value).toFixed(1), '']}
                                            contentStyle={{ borderRadius: '6px', border: '1px solid hsl(var(--border))', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: '12px' }}
                                            cursor={{ fill: 'hsl(var(--muted))' }}
                                        />
                                        <Legend verticalAlign="top" height={24} iconType="circle" wrapperStyle={{ fontSize: '10px', fontWeight: 600 }} />
                                        {semesterSeries.map((s, i) => (
                                            <Bar
                                                key={s.id}
                                                dataKey={s.id!}
                                                name={s.label}
                                                fill={COLORS[i % COLORS.length]}
                                                radius={[3, 3, 0, 0]}
                                                barSize={14}
                                            />
                                        ))}
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    )}

                    <div className="overflow-auto">
                        <Table className="rounded-md border border-foreground/25 [&_tr]:border-foreground/25">
                            <TableHeader className="bg-table-header [&_th]:text-table-header-foreground">
                                <TableRow className="hover:bg-transparent border-none">
                                    <TableHead className="w-[40px] text-center">No</TableHead>
                                    <TableHead>Nama Mapel</TableHead>
                                    {[1, 2, 3, 4, 5, 6].map((n) => (
                                        <TableHead key={n} className="text-center">Smt {n}</TableHead>
                                    ))}
                                    <TableHead className="text-center">Rata-Rata</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {modalLoading ? (
                                    Array.from({ length: 5 }).map((_, i) => (
                                        <TableRow key={i}>
                                            <TableCell colSpan={10}><Skeleton className="h-6 w-full" /></TableCell>
                                        </TableRow>
                                    ))
                                ) : modalRows.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={10} className="h-24 text-center text-xs font-medium text-foreground/80">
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
                                                        <TableCell key={n} className={`py-1.5 text-center text-[11px] font-medium tabular-nums ${v === undefined || v === null ? 'bg-destructive/10 text-foreground/80' : 'text-foreground'}`}>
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
                </DialogContent>
            </Dialog>

            <Dialog open={!!deskripsiStudent} onOpenChange={(open) => !open && setDeskripsiStudent(null)}>
                <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Deskripsi Rapor: {deskripsiStudent?.nm_siswa}</DialogTitle>
                        <DialogDescription>
                            {deskripsiStudent?.nm_kelas} • NIS {deskripsiStudent?.nis || '-'} • NISN {deskripsiStudent?.nisn || '-'}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="max-h-[65vh] overflow-auto">
                        <Table className="rounded-md border border-foreground/25 [&_tr]:border-foreground/25">
                            <TableHeader className="bg-table-header [&_th]:text-table-header-foreground">
                                <TableRow className="hover:bg-transparent border-none">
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
                                            <TableCell colSpan={8}><Skeleton className="h-6 w-full" /></TableCell>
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
                </DialogContent>
            </Dialog>
        </div>
    );
}
