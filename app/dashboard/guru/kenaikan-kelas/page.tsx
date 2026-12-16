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
import { Label } from '@/components/ui/label';
import { AlertCircle } from 'lucide-react';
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
                    throw new Error('Akun guru tidak terhubung ke data PTK. Hubungi administrator sekolah.');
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
                setError(err.message || 'Data kelas gagal dimuat. Periksa koneksi lalu muat ulang halaman.');
            } finally {
                setLoading(false);
            }
        })();
    }, []);

    const fetchRekap = async (classId: string) => {
        setLoadingData(true);
        setError('');
        try {
            const res = await fetch(`/api/referensi/kenaikan?ptk_id=${ptkId}&rombongan_belajar_id=${classId}`);
            const data = await res.json();
            if (data.error) throw new Error(data.error);
            setRekap(data.rekap || []);
        } catch (err: any) {
            setError(err.message || 'Rekap kenaikan gagal dimuat. Pilih kelas lain atau muat ulang halaman.');
        } finally {
            setLoadingData(false);
        }
    };

    useEffect(() => {
        if (!selectedClassId) {
            setRekap([]);
            return;
        }
        fetchRekap(selectedClassId);
    }, [selectedClassId]);

    if (loading) {
        return (
            <div className="space-y-3 pb-4">
                <Skeleton className="h-6 w-56" />
                <Skeleton className="h-16 w-full rounded-md" />
                <Skeleton className="h-48 w-full rounded-md" />
            </div>
        );
    }

    return (
        <div className="space-y-3 pb-4">
            <div className="flex flex-col gap-1">
                <h1 className="text-xl font-semibold">Kenaikan Kelas</h1>
                <p className="max-w-2xl text-xs text-foreground/80">
                    Status kenaikan siswa yang ditetapkan pada {kenaikanSemester || 'semester genap'}. Data bersifat baca-saja.
                </p>
            </div>

            {!isKenaikanSemester && (
                <div className="rounded-md border border-foreground/30 bg-muted/50 px-3 py-2">
                    <p className="text-[11px] leading-relaxed text-foreground/80">
                        Semester aktif {activeSemester || '-'}. Kenaikan kelas ditetapkan di akhir semester genap, jadi daftar di bawah masih memakai data {kenaikanSemester || 'semester kenaikan terakhir'}.
                    </p>
                </div>
            )}

            {error && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-3">
                    <AlertCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
                    <span className="text-xs text-destructive">{error}</span>
                    <button
                        type="button"
                        onClick={() => { setError(''); if (selectedClassId && ptkId) fetchRekap(selectedClassId); else window.location.reload(); }}
                        className="inline-flex min-h-[44px] items-center text-xs font-semibold text-destructive underline underline-offset-2"
                    >
                        Coba lagi
                    </button>
                </div>
            )}

            <div className="overflow-hidden rounded-md border border-foreground/30 bg-card">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-foreground/30 bg-table-header px-3 py-2 text-table-header-foreground">
                    <h2 className="text-sm font-semibold">Daftar Kenaikan {kenaikanSemester}</h2>
                    <p className="text-[11px] font-medium tabular-nums">{rekap.length} siswa</p>
                </div>

                <div className="p-3">
                    <div className="mb-3 flex max-w-xs flex-col gap-1">
                        <Label htmlFor="kelas-wali" className="text-xs font-medium text-foreground/80">
                            Pilih Kelas Wali
                        </Label>
                        <Select value={selectedClassId} onValueChange={setSelectedClassId} disabled={loadingData}>
                            <SelectTrigger id="kelas-wali" aria-label="Pilih kelas wali">
                                <SelectValue placeholder="Pilih kelas..." />
                            </SelectTrigger>
                            <SelectContent>
                                {classes.map((c) => (
                                    <SelectItem key={c.rombongan_belajar_id} value={c.rombongan_belajar_id} className="text-xs">
                                        {c.nm_kelas}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="overflow-x-auto rounded-md border border-foreground/25">
                        <Table className="[&_tr]:border-foreground/25">
                            <TableHeader className="bg-table-header [&_th]:text-table-header-foreground">
                                <TableRow className="hover:bg-transparent">
                                    <TableHead className="w-[44px] text-center">No</TableHead>
                                    <TableHead>Nama Siswa</TableHead>
                                    <TableHead>NIS</TableHead>
                                    <TableHead className="w-[80px] text-center">Tingkat</TableHead>
                                    <TableHead className="w-[100px] text-center">Status</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loadingData ? (
                                    Array.from({ length: 5 }).map((_, i) => (
                                        <TableRow key={i}>
                                            <TableCell colSpan={5} className="py-1.5">
                                                <Skeleton className="h-4 w-full" />
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : rekap.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={5} className="h-32 text-center text-xs font-medium text-foreground/80">
                                            {selectedClassId
                                                ? 'Belum ada data kenaikan untuk kelas ini. Pastikan wali kelas sudah menetapkan kenaikan di semester genap.'
                                                : 'Pilih kelas wali terlebih dahulu untuk melihat daftar kenaikan.'}
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    rekap.map((s, i) => (
                                        <TableRow key={s.peserta_didik_id} className="hover:bg-muted/50">
                                            <TableCell className="py-1.5 text-center text-[11px] tabular-nums text-foreground/80">{i + 1}</TableCell>
                                            <TableCell className="py-1.5 text-xs font-medium">{s.nm_siswa}</TableCell>
                                            <TableCell className="py-1.5 text-[11px] font-mono tabular-nums text-foreground/80">{s.nis || '-'}</TableCell>
                                            <TableCell className="py-1.5 text-center text-[11px] tabular-nums text-foreground/80">{s.tingkat ?? '-'}</TableCell>
                                            <TableCell className="py-1.5 text-center">
                                                {s.kenaikan === 1 ? (
                                                    <Badge className="h-5 border-transparent bg-primary/10 px-2 py-0 text-[11px] font-medium text-primary hover:bg-primary/10">
                                                        Naik
                                                    </Badge>
                                                ) : s.kenaikan === 0 ? (
                                                    <Badge variant="outline" className="h-5 border-foreground/40 px-2 py-0 text-[11px] font-medium text-foreground/80">
                                                        Tinggal
                                                    </Badge>
                                                ) : (
                                                    <span className="text-[11px] text-foreground/80">-</span>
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
