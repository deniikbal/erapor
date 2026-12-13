'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
import { Alert, AlertDescription } from '@/components/ui/alert';
import { getCurrentUser } from '@/lib/auth-client';
import { ClipboardCheck, Loader2, Search, User, Layers } from 'lucide-react';
import { Label } from '@/components/ui/label';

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
            <div className="space-y-3">
                <Skeleton className="h-10 w-64" />
                <Card className="rounded-md">
                    <CardHeader>
                        <Skeleton className="h-6 w-48" />
                    </CardHeader>
                    <CardContent>
                        <Skeleton className="h-64 w-full" />
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="space-y-3">
            <div>
                <p className="text-[11px] tracking-wide text-muted-foreground">Perkembangan Nilai</p>
                <h1 className="text-base font-semibold">Monitoring Status Penilaian Guru</h1>
              </div>

            <Card className="rounded-sm shadow-sm border border-input bg-white">
                <CardContent className="py-1.5">
                    <div className="flex flex-col md:flex-row md:items-center gap-3">
                        <div className="flex items-center gap-2 min-w-[140px]">
                            <Layers className="h-4 w-4 text-foreground" />
                            <Label htmlFor="class-select" className="text-xs font-medium text-muted-foreground ">
                                Pilih Rombel
                            </Label>
                        </div>
                        <div className="flex-1 max-w-xs">
                            <Select
                                value={selectedClassId}
                                onValueChange={setSelectedClassId}
                                disabled={loadingData}
                            >
                                <SelectTrigger id="class-select" className="h-11 bg-background border-input focus:ring-ring font-medium text-sm">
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
                </CardContent>
            </Card>

            {error && (
                <Alert variant="destructive" className="rounded-md">
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}

            <Card className="rounded-md border bg-card overflow-hidden">
                <CardContent className="p-0 px-4 pb-4">
                    <Table className="mt-4 border rounded-md">
                        <TableHeader className="bg-muted/50">
                            <TableRow className="hover:bg-transparent border-none">
                                <TableHead className="text-muted-foreground font-medium w-[40px] border-r border-border text-center text-[11px] py-1.5">No</TableHead>
                                <TableHead className="text-muted-foreground font-medium border-r border-border text-[11px] py-1.5">Mata Pelajaran</TableHead>
                                <TableHead className="text-muted-foreground font-medium border-r border-border text-[11px] py-1.5">Guru Pengampu</TableHead>
                                <TableHead className="text-muted-foreground font-medium border-r border-border text-center text-[11px] py-1.5">Rombel</TableHead>
                                <TableHead className="text-muted-foreground font-medium p-0 text-center text-[11px] py-1.5" colSpan={2}>
                                    <div className="border-b border-border py-0.5">Progres Nilai Rapor</div>
                                    <div className="grid grid-cols-2">
                                        <span className="py-0.5 border-r border-border">Angka</span>
                                        <span className="py-0.5">Deskripsi</span>
                                    </div>
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loadingData ? (
                                Array.from({ length: 5 }).map((_, i) => (
                                    <TableRow key={i}>
                                        <TableCell><Skeleton className="h-4 w-4" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-full" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-full" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                                    </TableRow>
                                ))
                            ) : statusData.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="h-32 text-center text-muted-foreground font-medium">
                                        {selectedClassId ? 'Data mata pelajaran tidak tersedia untuk kelas ini' : 'Silakan pilih kelas terlebih dahulu'}
                                    </TableCell>
                                </TableRow>
                            ) : (
                                statusData.map((item, index) => (
                                    <TableRow key={item.mata_pelajaran_id} className={index % 2 === 0 ? 'bg-white' : 'bg-background/50 hover:bg-accent/50 transition-colors'}>
                                        <TableCell className="text-center font-medium text-foreground border-r w-[50px] py-1.5 text-xs">{index + 1}</TableCell>
                                        <TableCell className="font-medium text-foreground border-r py-1.5 text-xs">{item.nm_mapel}</TableCell>
                                        <TableCell className="border-r py-1.5">
                                            <div className="flex flex-col gap-0.5">
                                                <div className="flex items-center gap-1.5">
                                                    <User className="h-3 w-3 text-muted-foreground" />
                                                    <span className="text-xs font-medium text-foreground">
                                                        {item.nama_guru !== '-' ? item.nama_guru : 'Belum ditentukan'}
                                                    </span>
                                                </div>
                                                {item.nama_guru === '-' && (
                                                    <span className="text-[11px] text-destructive italic font-medium pl-4">
                                                        Mapping guru kosong
                                                    </span>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-center border-r font-medium text-muted-foreground py-1.5 text-xs">{item.rombel}</TableCell>
                                        <TableCell className="p-0 border-r w-[80px]">
                                            <div className={`flex items-center justify-center h-[36px] text-[11px] ${item.count_nilai === item.total_siswa ? 'bg-muted text-primary font-medium border-y border-emerald-100' : 'bg-destructive/10 text-destructive font-medium border-y border-destructive/40'}`}>
                                                {item.count_nilai} / {item.total_siswa}
                                            </div>
                                        </TableCell>
                                        <TableCell className="p-0 w-[80px]">
                                            <div className={`flex items-center justify-center h-[36px] text-[11px] ${item.count_deskripsi === item.total_siswa ? 'bg-muted text-primary font-medium border-y border-emerald-100' : 'bg-destructive/10 text-destructive font-medium border-y border-destructive/40'}`}>
                                                {item.count_deskripsi} / {item.total_siswa}
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            <div className="flex flex-wrap items-center gap-4 text-[11px] mt-2">
                <div className="flex items-center gap-1.5 bg-muted px-2 py-0.5 rounded-sm border border-emerald-100 shadow-sm">
                    <div className="h-2 w-2 rounded-sm bg-muted0" />
                    <span className="font-medium text-primary">Sudah Lengkap</span>
                </div>
                <div className="flex items-center gap-1.5 bg-destructive/10 px-2 py-0.5 rounded-sm border border-destructive/40 shadow-sm">
                    <div className="h-2 w-2 rounded-sm bg-destructive/100" />
                    <span className="font-medium text-destructive">Belum Lengkap</span>
                </div>
                <div className="flex-1" />
                <div className="text-[11px] text-muted-foreground italic">
                    * Data disinkronkan dengan tabel_nilaiakhir dan tabel_deskripsi
                </div>
            </div>
        </div>
    );
}
