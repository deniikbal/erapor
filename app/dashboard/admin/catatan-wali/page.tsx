'use client';

import { useEffect, useState, useCallback } from 'react';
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
import { Search, User, ClipboardList, CheckCircle2, AlertCircle } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';

interface ClassInfo {
    rombongan_belajar_id: string;
    nm_kelas: string;
    tingkat_pendidikan_id: string;
}

interface StudentNote {
    peserta_didik_id: string;
    nm_siswa: string;
    nis: string;
    nisn: string;
    catatan: string | null;
    has_note: boolean;
}

export default function AdminCatatanWaliMonitoringPage() {
    const [classes, setClasses] = useState<ClassInfo[]>([]);
    const [selectedClassId, setSelectedClassId] = useState<string>('');
    const [students, setStudents] = useState<StudentNote[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(true);
    const [loadingData, setLoadingData] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        const loadClasses = async () => {
            try {
                // Admin fetch without ptk_id to get all classes
                const response = await fetch(`/api/guru/catatan-wali`);
                const data = await response.json();

                if (data.error) throw new Error(data.error);

                setClasses(data.classes || []);
                if (data.classes?.length > 0) {
                    setSelectedClassId(data.classes[0].rombongan_belajar_id);
                }
            } catch (err: any) {
                setError(err.message || 'Gagal memuat data kelas');
            } finally {
                setLoading(false);
            }
        };

        loadClasses();
    }, []);

    const fetchNotesData = useCallback(async (classId: string) => {
        if (!classId) return;

        setLoadingData(true);
        try {
            const response = await fetch(
                `/api/guru/catatan-wali?rombongan_belajar_id=${classId}`
            );
            const data = await response.json();

            if (data.error) throw new Error(data.error);

            setStudents(data.students || []);
        } catch (err: any) {
            setError(err.message || 'Gagal memuat data catatan');
        } finally {
            setLoadingData(false);
        }
    }, []);

    useEffect(() => {
        if (selectedClassId) {
            fetchNotesData(selectedClassId);
        }
    }, [selectedClassId, fetchNotesData]);

    const filteredStudents = students.filter(s => 
        s.nm_siswa.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.nis.includes(searchTerm)
    );

    const stats = {
        total: students.length,
        filled: students.filter(s => s.has_note).length,
        empty: students.filter(s => !s.has_note).length
    };

    if (loading) {
        return (
            <div className="space-y-3 pb-4">
                <Skeleton className="h-6 w-64" />
                <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
                    {[1, 2, 3].map((i) => <Skeleton key={i} className="h-20 rounded-md" />)}
                </div>
                <Skeleton className="h-96 w-full rounded-md" />
            </div>
        );
    }

    return (
        <div className="space-y-3 pb-4">
            <h1 className="text-xl font-semibold">Monitoring Catatan Wali</h1>

            {/* Statistik Ringkas */}
            <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
                <div className="flex items-center justify-between rounded-md border border-foreground/30 bg-card px-3 py-2.5">
                    <div>
                        <p className="text-[11px] font-medium text-foreground/80">Total Siswa</p>
                        <p className="text-lg font-semibold leading-tight tabular-nums">{stats.total}</p>
                    </div>
                    <User className="h-4 w-4 text-foreground/80" aria-hidden="true" />
                </div>
                <div className="flex items-center justify-between rounded-md border border-foreground/30 bg-card px-3 py-2.5">
                    <div>
                        <p className="text-[11px] font-medium text-foreground/80">Sudah Terisi</p>
                        <p className="text-lg font-semibold leading-tight tabular-nums text-primary">{stats.filled}</p>
                    </div>
                    <CheckCircle2 className="h-4 w-4 text-primary" aria-hidden="true" />
                </div>
                <div className="flex items-center justify-between rounded-md border border-foreground/30 bg-card px-3 py-2.5">
                    <div>
                        <p className="text-[11px] font-medium text-foreground/80">Belum Terisi</p>
                        <p className="text-lg font-semibold leading-tight tabular-nums text-destructive">{stats.empty}</p>
                    </div>
                    <AlertCircle className="h-4 w-4 text-destructive" aria-hidden="true" />
                </div>
            </div>

            <div className="rounded-md border border-foreground/30 bg-card p-3">
                    <div className="flex flex-col gap-3 md:flex-row md:items-end">
                        <div className="flex flex-1 flex-col gap-1">
                            <Label htmlFor="class-select" className="text-xs font-medium text-foreground/80">
                                Pilih Kelas
                            </Label>
                            <Select
                                value={selectedClassId}
                                onValueChange={setSelectedClassId}
                                disabled={loadingData}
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
                        <div className="flex flex-1 flex-col gap-1 md:max-w-xs">
                            <Label htmlFor="search-siswa" className="text-xs font-medium text-foreground/80">
                                Cari Siswa
                            </Label>
                            <div className="relative">
                                <Input
                                    id="search-siswa"
                                    placeholder="Cari nama atau NIS..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="pl-8"
                                />
                                <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-foreground/80" aria-hidden="true" />
                            </div>
                        </div>
                    </div>
            </div>

            {error && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-3">
                    <AlertCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
                    <span className="text-xs text-destructive">{error}</span>
                </div>
            )}

            <div className="rounded-md border border-foreground/30 bg-card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-foreground/30 bg-table-header px-3 py-2 text-table-header-foreground">
                    <div className="flex items-center gap-2">
                        <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
                        <h2 className="text-sm font-semibold">Catatan Wali Kelas</h2>
                    </div>
                    <p className="text-[11px] font-medium tabular-nums">{filteredStudents.length} siswa</p>
                </div>
                <div className="p-3">
                    <div className="overflow-x-auto rounded-md border border-foreground/25">
                    <Table className="[&_tr]:border-foreground/25">
                        <TableHeader className="bg-table-header [&_th]:text-table-header-foreground">
                            <TableRow className="hover:bg-transparent border-none">
                                <TableHead className="w-[50px] text-center">No</TableHead>
                                <TableHead className="w-[200px]">Nama Siswa</TableHead>
                                <TableHead className="w-[100px] text-center">NIS</TableHead>
                                <TableHead className="w-[120px] text-center">Status</TableHead>
                                <TableHead>Isi Catatan Wali Kelas</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loadingData ? (
                                Array.from({ length: 5 }).map((_, i) => (
                                    <TableRow key={i}>
                                        <TableCell><Skeleton className="h-4 w-4" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-full" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-20 mx-auto" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-full" /></TableCell>
                                    </TableRow>
                                ))
                            ) : filteredStudents.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="h-32 text-center text-xs font-medium text-foreground/80">
                                        {selectedClassId
                                            ? 'Tidak ada siswa yang cocok dengan pencarian. Hapus kata kunci untuk melihat semua.'
                                            : 'Pilih kelas terlebih dahulu untuk melihat catatan wali.'}
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredStudents.map((student, index) => (
                                    <TableRow key={student.peserta_didik_id} className="hover:bg-muted/50">
                                        <TableCell className="py-1.5 text-center text-[11px] tabular-nums text-foreground/80">{index + 1}</TableCell>
                                        <TableCell className="py-1.5 text-xs font-medium">{student.nm_siswa}</TableCell>
                                        <TableCell className="py-1.5 text-center text-[11px] font-mono tabular-nums text-foreground/80">{student.nis}</TableCell>
                                        <TableCell className="py-1.5 text-center">
                                            {student.has_note ? (
                                                <Badge className="h-5 border-transparent bg-primary/10 px-2 py-0 text-[11px] font-medium text-primary hover:bg-primary/10">
                                                    Terisi
                                                </Badge>
                                            ) : (
                                                <Badge className="h-5 border border-destructive/40 bg-destructive/10 px-2 py-0 text-[11px] font-medium text-destructive hover:bg-destructive/10">
                                                    Kosong
                                                </Badge>
                                            )}
                                        </TableCell>
                                        <TableCell className="py-1.5 text-[11px] leading-relaxed">
                                            {student.has_note ? (
                                                <span className="text-foreground">{student.catatan}</span>
                                            ) : (
                                                <span className="text-foreground/80">Belum ada catatan untuk siswa ini.</span>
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
        </div>
    );
}
