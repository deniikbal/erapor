'use client';

import { useEffect, useState } from 'react';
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
import { Label } from '@/components/ui/label';
import { Info } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth-client';

interface ClassInfo {
    rombongan_belajar_id: string;
    nm_kelas: string;
}

interface RekapItem {
    peserta_didik_id: string;
    nm_siswa: string;
    nis: string;
    tingkat: number | null;
    kenaikan: number | null;
}

export default function KenaikanKelasPage() {
    const [classes, setClasses] = useState<ClassInfo[]>([]);
    const [selectedClassId, setSelectedClassId] = useState('');
    const [rekap, setRekap] = useState<RekapItem[]>([]);
    const [isKenaikanSemester, setIsKenaikanSemester] = useState(true);
    const [kenaikanSemester, setKenaikanSemester] = useState('');
    const [activeSemester, setActiveSemester] = useState('');
    const [loading, setLoading] = useState(true);
    const [loadingData, setLoadingData] = useState(false);
    const [error, setError] = useState('');
    const [ptkId, setPtkId] = useState('');

    useEffect(() => {
        (async () => {
            try {
                const currentUser = await getCurrentUser();
                if (!currentUser?.ptk_id) {
                    throw new Error('Akun guru tidak terhubung ke data PTK');
                }
                setPtkId(currentUser.ptk_id);
                const res = await fetch(`/api/referensi/kenaikan?ptk_id=${currentUser.ptk_id}`);
                const data = await res.json();
                if (data.error) throw new Error(data.error);
                setClasses(data.classes || []);
                setIsKenaikanSemester(data.isKenaikanSemester);
                setKenaikanSemester(data.kenaikanSemester?.nama || '');
                setActiveSemester(data.activeSemester?.nama || '');
            } catch (err: any) {
                setError(err.message || 'Gagal memuat data');
            } finally {
                setLoading(false);
            }
        })();
    }, []);

    useEffect(() => {
        if (!selectedClassId) {
            setRekap([]);
            return;
        }
        (async () => {
            setLoadingData(true);
            setError('');
            try {
                const res = await fetch(`/api/referensi/kenaikan?ptk_id=${ptkId}&rombongan_belajar_id=${selectedClassId}`);
                const data = await res.json();
                if (data.error) throw new Error(data.error);
                setRekap(data.rekap || []);
            } catch (err: any) {
                setError(err.message || 'Gagal memuat rekap');
            } finally {
                setLoadingData(false);
            }
        })();
    }, [selectedClassId]);

    if (loading) {
        return (
            <div className="space-y-3 pb-4">
                <Skeleton className="h-6 w-56" />
                <Skeleton className="h-8 w-64" />
                <Skeleton className="h-48 w-full" />
            </div>
        );
    }

    return (
        <div className="space-y-3 pb-4">
            <div>
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Referensi</p>
                <h1 className="text-base font-semibold">Kenaikan Kelas</h1>
            </div>

            {!isKenaikanSemester && (
                <Alert className="border-border bg-muted/50 px-3 py-2">
                    <Info className="h-4 w-4 text-muted-foreground" />
                    <AlertDescription className="text-[11px] text-muted-foreground">
                        Semester aktif <span className="font-medium text-foreground">{activeSemester}</span> — kenaikan
                        kelas ditetapkan di akhir semester genap. Data di bawah dari{' '}
                        <span className="font-medium text-foreground">{kenaikanSemester}</span> dan bersifat baca-saja.
                    </AlertDescription>
                </Alert>
            )}

            {error && (
                <Alert variant="destructive" className="px-3 py-2">
                    <AlertDescription className="text-[11px]">{error}</AlertDescription>
                </Alert>
            )}

            <div className="rounded-md border bg-card overflow-hidden">
                <div className="flex flex-col gap-2 border-b bg-muted/50 px-3 py-2 sm:flex-row sm:items-center sm:justify-between">
                    <h2 className="text-xs font-medium">
                        Daftar Kenaikan — <span className="text-muted-foreground">{kenaikanSemester}</span>
                    </h2>
                    <div className="flex items-center gap-2">
                        <Label className="text-[11px] text-muted-foreground">Kelas Wali</Label>
                        <Select value={selectedClassId} onValueChange={setSelectedClassId}>
                            <SelectTrigger className="h-8 w-40 text-xs">
                                <SelectValue placeholder="Pilih kelas" />
                            </SelectTrigger>
                            <SelectContent>
                                {classes.map((c) => (
                                    <SelectItem key={c.rombongan_belajar_id} value={c.rombongan_belajar_id}>
                                        {c.nm_kelas}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                {loadingData ? (
                    <div className="p-3 space-y-2">
                        <Skeleton className="h-6 w-full" />
                        <Skeleton className="h-6 w-full" />
                        <Skeleton className="h-6 w-full" />
                    </div>
                ) : rekap.length > 0 ? (
                    <Table>
                        <TableHeader className="bg-muted/50">
                            <TableRow className="hover:bg-transparent">
                                <TableHead className="w-[44px] text-center">No</TableHead>
                                <TableHead>Nama Siswa</TableHead>
                                <TableHead>NIS</TableHead>
                                <TableHead className="text-center">Tingkat</TableHead>
                                <TableHead className="text-center">Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {rekap.map((s, i) => (
                                <TableRow key={s.peserta_didik_id} className="hover:bg-muted/50">
                                    <TableCell className="text-center tabular-nums text-muted-foreground">{i + 1}</TableCell>
                                    <TableCell className="text-xs font-medium">{s.nm_siswa}</TableCell>
                                    <TableCell className="text-[11px] tabular-nums text-muted-foreground">{s.nis || '—'}</TableCell>
                                    <TableCell className="text-center text-[11px] text-muted-foreground">{s.tingkat ?? '—'}</TableCell>
                                    <TableCell className="text-center">
                                        {s.kenaikan === 1 ? (
                                            <Badge className="bg-primary text-primary-foreground px-1.5 py-0 text-[10px]">Naik</Badge>
                                        ) : s.kenaikan === 0 ? (
                                            <Badge variant="outline" className="px-1.5 py-0 text-[10px] text-muted-foreground">Tinggal</Badge>
                                        ) : (
                                            <span className="text-[11px] text-muted-foreground">—</span>
                                        )}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                ) : (
                    <div className="py-8 text-center text-xs text-muted-foreground">
                        {selectedClassId
                            ? 'Tidak ada data siswa untuk kelas ini pada semester kenaikan.'
                            : 'Pilih kelas untuk melihat daftar kenaikan siswa.'}
                    </div>
                )}
            </div>
        </div>
    );
}
