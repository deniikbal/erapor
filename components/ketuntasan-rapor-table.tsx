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
import { Layers } from 'lucide-react';

export interface ClassInfo {
    rombongan_belajar_id: string;
    nm_kelas: string;
}

interface SemesterInfo {
    id: string;
    nama: string;
    label: string;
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

export function KetuntasanRaporTable({ classes }: { classes: ClassInfo[] }) {
    const [selectedClassId, setSelectedClassId] = useState<string>('');
    const [semesters, setSemesters] = useState<SemesterInfo[]>([]);
    const [students, setStudents] = useState<StudentRow[]>([]);
    const [loading, setLoading] = useState(false);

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
            setSemesters(data.semesters || []);
            setStudents(data.students || []);
        } catch {
            setSemesters([]);
            setStudents([]);
        } finally {
            setLoading(false);
        }
    }, [selectedClassId]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const colCount = 5 + semesters.length * 2;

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
                    <CardTitle className="text-sm font-medium text-foreground">Ketuntasan & Deskripsi Rapor</CardTitle>
                </CardHeader>
                <CardContent className="p-0 px-4 pb-4">
                    <div className="overflow-x-auto mt-4">
                        <Table className="border rounded-md">
                            <TableHeader className="bg-muted/50">
                                <TableRow className="hover:bg-transparent border-none">
                                    <TableHead className="text-muted-foreground font-medium w-[40px] border-r border-border text-center py-1 text-[11px]" rowSpan={2}>No</TableHead>
                                    <TableHead className="text-muted-foreground font-medium border-r border-border py-1 text-[11px]" rowSpan={2}>Nama Siswa</TableHead>
                                    <TableHead className="text-muted-foreground font-medium border-r border-border py-1 text-[11px]" rowSpan={2}>NISN</TableHead>
                                    <TableHead className="text-muted-foreground font-medium border-r border-border py-1 text-[11px]" rowSpan={2}>NIS</TableHead>
                                    <TableHead className="text-muted-foreground font-medium border-r border-border py-1 text-[11px]" rowSpan={2}>Rombel</TableHead>
                                    <TableHead className="text-muted-foreground font-medium p-0 text-center border-b border-r border-border" colSpan={semesters.length || 1}>
                                        <div className="py-1 text-[11px] font-semibold">Ketuntasan Rapor</div>
                                    </TableHead>
                                    <TableHead className="text-muted-foreground font-medium p-0 text-center border-b border-border" colSpan={semesters.length || 1}>
                                        <div className="py-1 text-[11px] font-semibold">Deskripsi Rapor</div>
                                    </TableHead>
                                </TableRow>
                                <TableRow className="hover:bg-transparent border-none bg-muted/50">
                                    {(semesters.length ? semesters : [{ id: '-', label: '-' }]).map((sem) => (
                                        <TableHead key={`n-${sem.id}`} className="text-muted-foreground font-medium border-r border-border text-center text-[11px] py-1">{sem.label}</TableHead>
                                    ))}
                                    {(semesters.length ? semesters : [{ id: '-', label: '-' }]).map((sem) => (
                                        <TableHead key={`d-${sem.id}`} className="text-muted-foreground font-medium border-r border-border last:border-r-0 text-center text-[11px] py-1">{sem.label}</TableHead>
                                    ))}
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
                                            {semesters.map((sem) => {
                                                const nilai = item.nilai[sem.id];
                                                return (
                                                    <TableCell
                                                        key={`n-${sem.id}`}
                                                        className={`text-center border-r border-border py-1.5 text-[11px] font-medium ${nilai ? 'text-foreground' : 'bg-destructive/10 text-muted-foreground'}`}
                                                        title={nilai ? `${nilai.mapel} mapel` : 'Belum ada nilai'}
                                                    >
                                                        {nilai ? nilai.rata.toFixed(1) : '-'}
                                                    </TableCell>
                                                );
                                            })}
                                            {semesters.map((sem) => {
                                                const ada = item.deskripsi.includes(sem.id);
                                                return (
                                                    <TableCell
                                                        key={`d-${sem.id}`}
                                                        className={`text-center border-r border-border last:border-r-0 py-1.5 text-[11px] font-medium ${ada ? 'text-primary' : 'bg-destructive/10 text-muted-foreground'}`}
                                                    >
                                                        {ada ? '✓' : '-'}
                                                    </TableCell>
                                                );
                                            })}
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
