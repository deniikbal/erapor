'use client';

import { useCallback, useEffect, useState } from 'react';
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
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from '@/components/ui/dialog';
import { Layers } from 'lucide-react';
import {
    LineChart,
    Line,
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

    // Rerata nilai seluruh mapel per semester -> tren perkembangan siswa.
    const rerataTrend = [1, 2, 3, 4, 5, 6]
        .map((n) => {
            const semesterId = slots[n - 1]?.semester_id;
            if (!semesterId) return null;
            const vals = modalRows
                .map((row) => row[semesterId])
                .filter((v) => v !== undefined && v !== null) as number[];
            if (vals.length === 0) return null;
            return {
                name: `Smt ${n}`,
                rerata: Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2)),
            };
        })
        .filter(Boolean) as { name: string; rerata: number }[];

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
        <div className="space-y-3">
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
                <CardHeader className="bg-background border-b py-3 px-4">
                    <CardTitle className="text-sm font-medium text-foreground">Ketuntasan Rapor</CardTitle>
                </CardHeader>
                <CardContent className="p-0 px-4 pb-4">
                    <div className="overflow-x-auto mt-4">
                        <Table className="border rounded-md">
                            <TableHeader className="bg-muted/50">
                                <TableRow className="hover:bg-transparent border-none">
                                    <TableHead className="text-muted-foreground font-medium w-[40px] border-r border-border text-center py-1 text-[11px]">No</TableHead>
                                    <TableHead className="text-muted-foreground font-medium border-r border-border py-1 text-[11px]">Nama Siswa</TableHead>
                                    <TableHead className="text-muted-foreground font-medium border-r border-border py-1 text-[11px]">NISN</TableHead>
                                    <TableHead className="text-muted-foreground font-medium border-r border-border py-1 text-[11px]">NIS</TableHead>
                                    <TableHead className="text-muted-foreground font-medium border-r border-border py-1 text-[11px]">Rombel</TableHead>
                                    <TableHead className="text-muted-foreground font-medium text-center border-r border-border py-1 text-[11px]">Ketuntasan Rapor</TableHead>
                                    <TableHead className="text-muted-foreground font-medium text-center py-1 text-[11px]">Deskripsi Rapor</TableHead>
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
                                        <TableCell colSpan={colCount} className="h-32 text-center text-muted-foreground font-medium">
                                            Belum ada siswa pada rombel ini
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    students.map((item, index) => (
                                        <TableRow key={item.peserta_didik_id} className={index % 2 === 0 ? 'bg-white' : 'bg-background/50'}>
                                            <TableCell className="text-center font-medium text-foreground border-r border-border py-1.5 text-xs">{index + 1}</TableCell>
                                            <TableCell className="font-medium text-foreground border-r border-border py-1.5 text-xs leading-tight">{item.nm_siswa}</TableCell>
                                            <TableCell className="text-center text-foreground border-r border-border py-1.5 text-[11px] font-medium">{item.nisn || '-'}</TableCell>
                                            <TableCell className="text-center text-foreground border-r border-border py-1.5 text-[11px] font-medium">{item.nis || '-'}</TableCell>
                                            <TableCell className="text-center text-foreground border-r border-border py-1.5 text-[11px] font-medium">{item.nm_kelas}</TableCell>
                                            <TableCell className="text-center border-r border-border py-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => openStudent(item)}
                                                    className="h-8 rounded-md border border-input bg-background px-3 text-[11px] font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                                >
                                                    Lihat Nilai
                                                </button>
                                            </TableCell>
                                            <TableCell className="text-center py-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => openDeskripsi(item)}
                                                    className="h-8 rounded-md border border-input bg-background px-3 text-[11px] font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
                </CardContent>
            </Card>

            <Dialog open={!!modalStudent} onOpenChange={(open) => !open && setModalStudent(null)}>
                <DialogContent className="max-w-5xl">
                    <DialogHeader>
                        <DialogTitle className="text-sm font-semibold">Nilai Rapor: {modalStudent?.nm_siswa}</DialogTitle>
                        <DialogDescription className="text-[11px]">
                            {modalStudent?.nm_kelas} • NIS {modalStudent?.nis || '-'} • NISN {modalStudent?.nisn || '-'}
                        </DialogDescription>
                    </DialogHeader>

                    {!modalLoading && semesterSeries.length > 0 && (
                        <div className="rounded-md border border-border bg-white p-2">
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
                                            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: '12px' }}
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

                    {!modalLoading && rerataTrend.length > 0 && (
                        <div className="rounded-md border border-border bg-white p-2">
                            <p className="text-[11px] font-semibold text-foreground px-1 pb-1">Grafik Perkembangan Rerata Nilai Rapor</p>
                            <div className="h-[180px] w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={rerataTrend} margin={{ top: 10, right: 16, bottom: 0, left: -10 }}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                                        <XAxis dataKey="name" tick={{ fontSize: 10, fontWeight: 600 }} axisLine={{ stroke: 'hsl(var(--border))' }} />
                                        <YAxis domain={[0, 100]} ticks={[0, 20, 40, 60, 80, 100]} tick={{ fontSize: 10 }} axisLine={{ stroke: 'hsl(var(--border))' }} />
                                        <Tooltip
                                            formatter={(value: any) => [Number(value).toFixed(2), 'Rerata']}
                                            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: '12px' }}
                                        />
                                        <Line
                                            type="monotone"
                                            dataKey="rerata"
                                            name="Rerata"
                                            stroke="hsl(var(--primary))"
                                            strokeWidth={3}
                                            dot={{ fill: 'hsl(var(--primary))', r: 4 }}
                                            activeDot={{ r: 6 }}
                                        />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    )}

                    <div className="max-h-[60vh] overflow-auto">
                        <Table className="border rounded-md">
                            <TableHeader className="bg-muted/50">
                                <TableRow className="hover:bg-transparent border-none">
                                    <TableHead className="text-muted-foreground font-medium w-[40px] border-r border-border text-center py-1 text-[11px]">No</TableHead>
                                    <TableHead className="text-muted-foreground font-medium border-r border-border py-1 text-[11px]">Nama Mapel</TableHead>
                                    {[1, 2, 3, 4, 5, 6].map((n) => (
                                        <TableHead key={n} className="text-muted-foreground font-medium border-r border-border text-center text-[11px] py-1">Smt {n}</TableHead>
                                    ))}
                                    <TableHead className="text-muted-foreground font-medium text-center text-[11px] py-1">Rata-Rata</TableHead>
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
                                        <TableCell colSpan={10} className="h-24 text-center text-muted-foreground font-medium">
                                            Belum ada nilai
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    modalRows.map((row, index) => {
                                        const values = [1, 2, 3, 4, 5, 6]
                                            .map((n) => row[slots[n - 1]?.semester_id || ''])
                                            .filter((v) => v !== undefined && v !== null) as number[];
                                        const rata = values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
                                        return (
                                            <TableRow key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-background/50'}>
                                                <TableCell className="text-center font-medium text-foreground border-r border-border py-1.5 text-[11px]">{index + 1}</TableCell>
                                                <TableCell className="font-medium text-foreground border-r border-border py-1.5 text-[11px]">{row.fullName || row.subject}</TableCell>
                                                {[1, 2, 3, 4, 5, 6].map((n) => {
                                                    const v = row[slots[n - 1]?.semester_id || ''];
                                                    return (
                                                        <TableCell key={n} className={`text-center border-r border-border py-1.5 text-[11px] font-medium ${v === undefined || v === null ? 'bg-destructive/10 text-muted-foreground' : 'text-foreground'}`}>
                                                            {v === undefined || v === null ? '-' : Number(v).toFixed(1)}
                                                        </TableCell>
                                                    );
                                                })}
                                                <TableCell className="text-center font-semibold text-foreground bg-muted/50 py-1.5 text-[11px]">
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
                <DialogContent className="max-w-5xl">
                    <DialogHeader>
                        <DialogTitle className="text-sm font-semibold">Deskripsi Rapor: {deskripsiStudent?.nm_siswa}</DialogTitle>
                        <DialogDescription className="text-[11px]">
                            {deskripsiStudent?.nm_kelas} • NIS {deskripsiStudent?.nis || '-'} • NISN {deskripsiStudent?.nisn || '-'}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="max-h-[65vh] overflow-auto">
                        <Table className="border rounded-md">
                            <TableHeader className="bg-muted/50">
                                <TableRow className="hover:bg-transparent border-none">
                                    <TableHead className="text-muted-foreground font-medium w-[40px] border-r border-border text-center py-1 text-[11px]">No</TableHead>
                                    <TableHead className="text-muted-foreground font-medium border-r border-border py-1 text-[11px]">Nama Mapel</TableHead>
                                    {[1, 2, 3, 4, 5, 6].map((n) => (
                                        <TableHead key={n} className="text-muted-foreground font-medium border-r border-border last:border-r-0 text-center text-[11px] py-1">Smt {n}</TableHead>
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
                                        <TableCell colSpan={8} className="h-24 text-center text-muted-foreground font-medium">
                                            Belum ada deskripsi
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    deskripsiRows.map((row, index) => (
                                        <TableRow key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-background/50'}>
                                            <TableCell className="text-center font-medium text-foreground border-r border-border py-1.5 text-[11px]">{index + 1}</TableCell>
                                            <TableCell className="font-medium text-foreground border-r border-border py-1.5 text-[11px]">{row.nm_mapel}</TableCell>
                                            {[1, 2, 3, 4, 5, 6].map((n) => {
                                                const teks = row.bySem[slots[n - 1]?.semester_id || ''];
                                                return (
                                                    <TableCell
                                                        key={n}
                                                        className={`align-top border-r border-border last:border-r-0 py-1.5 text-[11px] leading-snug ${teks ? 'text-foreground' : 'bg-destructive/10 text-muted-foreground'}`}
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
