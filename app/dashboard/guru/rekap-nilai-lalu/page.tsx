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
import { AlertCircle } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { getCurrentUser } from '@/lib/auth-client';

interface ClassInfo {
    rombongan_belajar_id: string;
    nm_kelas: string;
}

interface NilaiItem {
    mata_pelajaran_id: string;
    nm_mapel: string;
    nilai_peng: number | null;
    predikat_peng: string | null;
    nilai_ket: number | null;
    predikat_ket: string | null;
}

interface RekapItem {
    peserta_didik_id: string;
    nm_siswa: string;
    nis: string;
    nilai: NilaiItem[];
}

interface SemesterInfo {
    current: string;
    previous: string;
}

function PredikatBadge({ predikat }: { predikat: string | null }) {
    if (!predikat) return <span className="text-foreground/80">-</span>;
    const color =
        predikat.toUpperCase().startsWith('A') ? 'bg-primary/10 text-primary'
        : predikat.toUpperCase().startsWith('B') ? 'bg-muted text-foreground'
        : predikat.toUpperCase().startsWith('C') ? 'bg-accent text-accent-foreground'
        : 'bg-destructive/10 text-destructive';
    return <Badge className={`${color} h-5 border-0 px-2 py-0 text-[11px] font-medium`}>{predikat}</Badge>;
}

export default function RekapNilaiLaluPage() {
    const [user, setUser] = useState<any>(null);
    const [classes, setClasses] = useState<ClassInfo[]>([]);
    const [selectedClassId, setSelectedClassId] = useState<string>('');
    const [rekap, setRekap] = useState<RekapItem[]>([]);
    const [semesters, setSemesters] = useState<SemesterInfo | null>(null);
    const [loading, setLoading] = useState(true);
    const [loadingData, setLoadingData] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        const loadInitialData = async () => {
            try {
                const currentUser = await getCurrentUser();
                setUser(currentUser);

                if (currentUser?.ptk_id) {
                    const response = await fetch(`/api/guru/rekap-nilai-lalu?ptk_id=${currentUser.ptk_id}`);
                    const data = await response.json();

                    if (data.error) throw new Error(data.error);

                    setClasses(data.classes || []);
                    setSemesters(data.semesters || null);

                    if (data.classes?.length > 0) {
                        setSelectedClassId(data.classes[0].rombongan_belajar_id);
                    }
                }
            } catch (err: any) {
                setError(err.message || 'Data kelas gagal dimuat. Periksa koneksi lalu muat ulang halaman.');
            } finally {
                setLoading(false);
            }
        };

        loadInitialData();
    }, []);

    const fetchRekap = useCallback(async (classId: string) => {
        if (!user?.ptk_id || !classId) return;

        setLoadingData(true);
        setError('');
        try {
            const response = await fetch(`/api/guru/rekap-nilai-lalu?ptk_id=${user.ptk_id}&rombongan_belajar_id=${classId}`);
            const data = await response.json();

            if (data.error) throw new Error(data.error);

            setRekap(data.rekap || []);
        } catch (err: any) {
            setError(err.message || 'Rekap nilai gagal dimuat. Pilih kelas lain atau muat ulang halaman.');
        } finally {
            setLoadingData(false);
        }
    }, [user]);

    useEffect(() => {
        if (selectedClassId) fetchRekap(selectedClassId);
    }, [selectedClassId, fetchRekap]);

    if (loading) {
        return (
            <div className="space-y-3 pb-4">
                <Skeleton className="h-6 w-72" />
                <Skeleton className="h-20 w-full rounded-md" />
                <Skeleton className="h-80 w-full rounded-md" />
            </div>
        );
    }

    return (
        <div className="space-y-3 pb-4">
            <div className="flex flex-col gap-1">
                <h1 className="text-xl font-semibold">Rekap Nilai Semester Lalu</h1>
                <p className="text-xs text-foreground/80">
                    Nilai akhir {semesters?.previous || 'semester sebelumnya'} untuk kelas yang Anda ampu.
                </p>
            </div>

            <div className="rounded-md border border-foreground/30 bg-card p-3">
                {classes.length === 0 ? (
                    <p className="text-xs text-foreground/80">
                        Belum ada kelas yang Anda ampu pada semester aktif ({semesters?.current || '-'}). Hubungi administrator untuk pendataan kelas.
                    </p>
                ) : (
                    <div className="flex max-w-xs flex-col gap-1">
                        <Label htmlFor="class-select" className="text-xs font-medium text-foreground/80">
                            Pilih Kelas ({semesters?.current || 'semester aktif'})
                        </Label>
                        <Select value={selectedClassId} onValueChange={setSelectedClassId} disabled={loadingData}>
                            <SelectTrigger id="class-select" aria-label="Pilih kelas">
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
                )}
            </div>

            {error && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-3">
                    <AlertCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
                    <span className="text-xs text-destructive">{error}</span>
                    <button
                        type="button"
                        onClick={() => { setError(''); if (selectedClassId) fetchRekap(selectedClassId); }}
                        className="inline-flex min-h-[44px] items-center text-xs font-semibold text-destructive underline underline-offset-2"
                    >
                        Coba lagi
                    </button>
                </div>
            )}

            <div className="rounded-md border border-foreground/30 bg-card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-foreground/30 bg-table-header px-3 py-2 text-table-header-foreground">
                    <h2 className="text-sm font-semibold">
                        Rekap {semesters?.previous || 'Semester Sebelumnya'}
                    </h2>
                    <p className="text-[11px] font-medium tabular-nums">{rekap.length} siswa</p>
                </div>

                <div className="p-3">
                    {loadingData ? (
                        <div className="max-h-[70vh] overflow-y-auto rounded-md border border-foreground/25">
                            <Table className="[&_tr]:border-foreground/25">
                                <TableHeader className="sticky top-0 z-10 bg-table-header [&_th]:text-table-header-foreground">
                                    <TableRow className="hover:bg-transparent">
                                        <TableHead className="w-[44px] text-center">No</TableHead>
                                        <TableHead>Nama Siswa</TableHead>
                                        <TableHead>NIS</TableHead>
                                        <TableHead>Mapel</TableHead>
                                        <TableHead className="text-center">Pengetahuan</TableHead>
                                        <TableHead className="text-center">Predikat</TableHead>
                                        <TableHead className="text-center">Keterampilan</TableHead>
                                        <TableHead className="text-center">Predikat</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {Array.from({ length: 5 }).map((_, i) => (
                                        <TableRow key={i}>
                                            <TableCell colSpan={8} className="py-1.5">
                                                <Skeleton className="h-4 w-full" />
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    ) : rekap.length === 0 ? (
                        <div className="flex h-32 items-center justify-center rounded-md border border-foreground/25 bg-muted/40 px-4 text-center text-xs font-medium text-foreground/80">
                            {selectedClassId
                                ? 'Belum ada siswa di kelas ini. Pilih kelas lain untuk melanjutkan.'
                                : 'Pilih kelas terlebih dahulu untuk melihat rekap nilai semester lalu.'}
                        </div>
                    ) : (
                        <>
                            <div className="max-h-[70vh] overflow-auto rounded-md border border-foreground/25">
                                <Table className="[&_tr]:border-foreground/25">
                                    <TableHeader className="sticky top-0 z-10 bg-table-header [&_th]:text-table-header-foreground">
                                        <TableRow className="hover:bg-transparent">
                                            <TableHead className="w-[44px] text-center">No</TableHead>
                                            <TableHead>Nama Siswa</TableHead>
                                            <TableHead>NIS</TableHead>
                                            <TableHead>Mapel</TableHead>
                                            <TableHead className="text-center">Pengetahuan</TableHead>
                                            <TableHead className="text-center">Predikat</TableHead>
                                            <TableHead className="text-center">Keterampilan</TableHead>
                                            <TableHead className="text-center">Predikat</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {rekap.map((s, i) =>
                                            s.nilai.length === 0 ? (
                                                <TableRow key={s.peserta_didik_id} className="hover:bg-muted/50">
                                                    <TableCell className="py-1.5 text-center text-[11px] tabular-nums text-foreground/80">{i + 1}</TableCell>
                                                    <TableCell className="py-1.5 text-xs font-medium">{s.nm_siswa}</TableCell>
                                                    <TableCell className="py-1.5 text-[11px] font-mono tabular-nums text-foreground/80">{s.nis || '-'}</TableCell>
                                                    <TableCell colSpan={5} className="py-1.5 text-[11px] text-foreground/80">
                                                        Tidak ada nilai {semesters?.previous || 'semester lalu'} untuk siswa ini.
                                                    </TableCell>
                                                </TableRow>
                                            ) : (
                                                s.nilai.map((n, j) => (
                                                    <TableRow key={s.peserta_didik_id + '|' + n.mata_pelajaran_id} className="hover:bg-muted/50">
                                                        <TableCell className="py-1.5 text-center text-[11px] tabular-nums text-foreground/80">{j === 0 ? i + 1 : ''}</TableCell>
                                                        <TableCell className="py-1.5 text-xs font-medium">{j === 0 ? s.nm_siswa : ''}</TableCell>
                                                        <TableCell className="py-1.5 text-[11px] font-mono tabular-nums text-foreground/80">{j === 0 ? (s.nis || '-') : ''}</TableCell>
                                                        <TableCell className="py-1.5 text-xs">{n.nm_mapel}</TableCell>
                                                        <TableCell className="py-1.5 text-center text-[11px] font-medium tabular-nums">{n.nilai_peng ?? '-'}</TableCell>
                                                        <TableCell className="py-1.5 text-center"><PredikatBadge predikat={n.predikat_peng} /></TableCell>
                                                        <TableCell className="py-1.5 text-center text-[11px] font-medium tabular-nums">{n.nilai_ket ?? '-'}</TableCell>
                                                        <TableCell className="py-1.5 text-center"><PredikatBadge predikat={n.predikat_ket} /></TableCell>
                                                    </TableRow>
                                                ))
                                            )
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                            <p className="pt-3 text-[11px] text-foreground/80">
                                Tanda - berarti nilai semester lalu tidak ditemukan, misalnya siswa baru dari SMP.
                            </p>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
