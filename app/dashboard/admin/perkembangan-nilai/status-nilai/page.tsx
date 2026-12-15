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
import { Skeleton } from '@/components/ui/skeleton';
import { Label } from '@/components/ui/label';
import { ClipboardCheck, User, Layers, AlertCircle, Loader2 } from 'lucide-react';

interface ClassInfo {
    rombongan_belajar_id: string;
    nm_kelas: string;
    tingkat_pendidikan_id: string;
}

interface StatusItem {
    mata_pelajaran_id: string;
    nm_mapel: string;
    rombel: string;
    nama_guru: string;
    total_siswa: number;
    count_nilai: number;
    count_deskripsi: number;
}

export default function AdminStatusPenilaianPage() {
    const [classes, setClasses] = useState<ClassInfo[]>([]);
    const [selectedClassId, setSelectedClassId] = useState<string>('');
    const [statusData, setStatusData] = useState<StatusItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadingData, setLoadingData] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        const loadClasses = async () => {
            try {
                const response = await fetch('/api/admin/status-penilaian');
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

    const fetchStatusData = useCallback(async (classId: string) => {
        if (!classId) return;

        setLoadingData(true);
        setError('');
        try {
            const response = await fetch(`/api/admin/status-penilaian?rombongan_belajar_id=${classId}`);
            const data = await response.json();

            if (data.error) throw new Error(data.error);

            setStatusData(data.status || []);
        } catch (err: any) {
            setError(err.message || 'Gagal memuat status penilaian');
        } finally {
            setLoadingData(false);
        }
    }, []);

    useEffect(() => {
        if (selectedClassId) {
            fetchStatusData(selectedClassId);
        }
    }, [selectedClassId, fetchStatusData]);

    if (loading) {
        return (
            <div className="space-y-3 pb-4">
                <Skeleton className="h-6 w-64" />
                <Skeleton className="h-14 w-full rounded-md" />
                <Skeleton className="h-96 w-full rounded-md" />
            </div>
        );
    }

    return (
        <div className="space-y-3 pb-4">
            <h1 className="text-xl font-semibold">Monitoring Status Penilaian Guru</h1>

            <div className="rounded-md border border-foreground/30 bg-card px-3 py-2">
                <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-3">
                    <div className="flex min-w-[140px] items-center gap-2">
                        <Layers className="h-3.5 w-3.5 text-foreground/80" aria-hidden="true" />
                        <Label htmlFor="class-select" className="text-xs font-medium text-foreground/80">
                            Pilih Rombel
                        </Label>
                    </div>
                    <div className="max-w-xs flex-1">
                        <Select
                            value={selectedClassId}
                            onValueChange={setSelectedClassId}
                            disabled={loadingData}
                        >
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
                    {loadingData && (
                        <span className="flex items-center gap-1.5 text-[11px] font-medium text-foreground/80">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                            Memuat status penilaian...
                        </span>
                    )}
                </div>
            </div>

            {error && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-3">
                    <AlertCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
                    <span className="text-xs text-destructive">{error}</span>
                    <button
                        type="button"
                        onClick={() => (selectedClassId ? fetchStatusData(selectedClassId) : window.location.reload())}
                        className="inline-flex min-h-[44px] items-center text-xs font-semibold text-destructive underline underline-offset-2"
                    >
                        Coba lagi
                    </button>
                </div>
            )}

            <div className="rounded-md border border-foreground/30 bg-card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-foreground/30 bg-table-header px-3 py-2 text-table-header-foreground">
                    <div className="flex items-center gap-2">
                        <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        <h2 className="text-sm font-semibold">Status Penilaian per Mata Pelajaran</h2>
                    </div>
                    <p className="text-[11px] font-medium tabular-nums">{statusData.length} mata pelajaran</p>
                </div>
                <div className="p-3">
                    <div className="rounded-md border border-foreground/25 overflow-hidden">
                        <Table className="[&_tr]:border-foreground/25">
                            <TableHeader className="bg-table-header [&_th]:text-table-header-foreground">
                                <TableRow className="hover:bg-transparent">
                                    <TableHead className="w-[40px] text-center">No</TableHead>
                                    <TableHead>Mata Pelajaran</TableHead>
                                    <TableHead>Guru Pengampu</TableHead>
                                    <TableHead className="text-center">Rombel</TableHead>
                                    <TableHead className="p-0 text-center" colSpan={2}>
                                        <div className="border-b border-foreground/25 py-1">Progres Nilai Rapor</div>
                                        <div className="grid grid-cols-2">
                                            <span className="border-r border-foreground/25 py-1">Angka</span>
                                            <span className="py-1">Deskripsi</span>
                                        </div>
                                    </TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loadingData ? (
                                    Array.from({ length: 5 }).map((_, i) => (
                                        <TableRow key={i}>
                                            <TableCell className="py-1.5"><Skeleton className="h-4 w-4" /></TableCell>
                                            <TableCell className="py-1.5"><Skeleton className="h-4 w-full" /></TableCell>
                                            <TableCell className="py-1.5"><Skeleton className="h-4 w-full" /></TableCell>
                                            <TableCell className="py-1.5"><Skeleton className="h-4 w-24" /></TableCell>
                                            <TableCell className="py-1.5"><Skeleton className="h-4 w-12" /></TableCell>
                                            <TableCell className="py-1.5"><Skeleton className="h-4 w-12" /></TableCell>
                                        </TableRow>
                                    ))
                                ) : statusData.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={6} className="h-32 text-center text-xs font-medium text-foreground/80">
                                            {selectedClassId
                                                ? 'Belum ada data mata pelajaran untuk kelas ini. Jalankan sinkronisasi dari e-Rapor lalu muat ulang.'
                                                : 'Pilih rombel terlebih dahulu untuk melihat status penilaian.'}
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    statusData.map((item, index) => {
                                        const nilaiLengkap = item.count_nilai === item.total_siswa;
                                        const deskripsiLengkap = item.count_deskripsi === item.total_siswa;
                                        return (
                                            <TableRow key={item.mata_pelajaran_id} className="hover:bg-muted/50">
                                                <TableCell className="py-1.5 text-center text-[11px] tabular-nums text-foreground/80">{index + 1}</TableCell>
                                                <TableCell className="py-1.5 text-xs font-medium">{item.nm_mapel}</TableCell>
                                                <TableCell className="py-1.5">
                                                    <div className="flex flex-col gap-0.5">
                                                        <div className="flex items-center gap-1.5">
                                                            <User className="h-3 w-3 text-foreground/80" aria-hidden="true" />
                                                            <span className="text-xs font-medium">
                                                                {item.nama_guru !== '-' ? item.nama_guru : 'Belum ditentukan'}
                                                            </span>
                                                        </div>
                                                        {item.nama_guru === '-' && (
                                                            <span className="pl-4 text-[11px] font-medium text-destructive">
                                                                Mapping guru kosong
                                                            </span>
                                                        )}
                                                    </div>
                                                </TableCell>
                                                <TableCell className="py-1.5 text-center text-[11px] font-medium text-foreground/80">{item.rombel}</TableCell>
                                                <TableCell className={`py-1.5 text-center text-[11px] tabular-nums font-medium ${nilaiLengkap ? 'text-primary' : 'text-destructive'}`}>
                                                    {item.count_nilai} / {item.total_siswa}
                                                </TableCell>
                                                <TableCell className={`py-1.5 text-center text-[11px] tabular-nums font-medium ${deskripsiLengkap ? 'text-primary' : 'text-destructive'}`}>
                                                    {item.count_deskripsi} / {item.total_siswa}
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-[11px]">
                <div className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
                    <span className="font-medium text-foreground/80">Sudah lengkap</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-destructive" aria-hidden="true" />
                    <span className="font-medium text-foreground/80">Belum lengkap</span>
                </div>
                <div className="flex-1" />
                <p className="text-[11px] text-foreground/80">
                    Data dari tabel_nilaiakhir dan tabel_deskripsi
                </p>
            </div>
        </div>
    );
}
