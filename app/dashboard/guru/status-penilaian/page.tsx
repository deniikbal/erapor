'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getCurrentUser } from '@/lib/auth-client';
import { AlertCircle, Search } from 'lucide-react';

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

type StatusFilter = 'all' | 'incomplete' | 'complete';

function isSubjectComplete(item: StatusItem) {
    return (
        item.total_siswa > 0 &&
        item.count_nilai >= item.total_siswa &&
        item.count_deskripsi >= item.total_siswa
    );
}

function CompletionCell({ count, total }: { count: number; total: number }) {
    if (total === 0) {
        return <span className="text-[11px] text-foreground/80">Belum ada siswa</span>;
    }

    const missing = Math.max(0, total - count);
    const complete = missing === 0;

    return (
        <div className="flex items-center justify-center gap-2">
            <span className="text-[11px] font-medium tabular-nums">
                {count} / {total}
            </span>
            {complete ? (
                <Badge className="h-5 border-transparent bg-primary/10 px-2 py-0 text-[11px] font-medium text-primary hover:bg-primary/10">
                    Lengkap
                </Badge>
            ) : (
                <Badge className="h-5 border border-destructive/40 bg-destructive/10 px-2 py-0 text-[11px] font-medium text-destructive hover:bg-destructive/10">
                    Kurang {missing}
                </Badge>
            )}
        </div>
    );
}

export default function StatusPenilaianPage() {
    const [user, setUser] = useState<any>(null);
    const [classes, setClasses] = useState<ClassInfo[]>([]);
    const [selectedClassId, setSelectedClassId] = useState<string>('');
    const [statusData, setStatusData] = useState<StatusItem[]>([]);
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);
    const [loadingData, setLoadingData] = useState(false);
    const [error, setError] = useState('');

    const loadUserAndClasses = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const currentUser = await getCurrentUser();
            if (!currentUser) {
                setError('Sesi login tidak ditemukan. Masuk kembali untuk melanjutkan.');
                return;
            }
            if (!currentUser.ptk_id) {
                setError('Data guru Anda belum lengkap. Hubungi administrator sekolah.');
                return;
            }
            setUser(currentUser);

            const response = await fetch(`/api/guru/status-penilaian?ptk_id=${currentUser.ptk_id}`);
            const data = await response.json();

            if (!response.ok || data.error) {
                throw new Error(data.error || 'Data kelas gagal dimuat. Periksa koneksi lalu coba lagi.');
            }

            setClasses(data.classes || []);
            if (data.classes?.length > 0) {
                setSelectedClassId(data.classes[0].rombongan_belajar_id);
            }
        } catch (err: any) {
            setError(err.message || 'Data kelas gagal dimuat. Periksa koneksi lalu coba lagi.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadUserAndClasses();
    }, [loadUserAndClasses]);

    const fetchStatusData = useCallback(async (classId: string) => {
        if (!user?.ptk_id || !classId) return;

        setLoadingData(true);
        setError('');
        try {
            const response = await fetch(
                `/api/guru/status-penilaian?ptk_id=${user.ptk_id}&rombongan_belajar_id=${classId}`
            );
            const data = await response.json();

            if (!response.ok || data.error) {
                throw new Error(data.error || 'Status penilaian gagal dimuat. Pilih kelas lain atau coba lagi.');
            }

            setStatusData(data.status || []);
        } catch (err: any) {
            setError(err.message || 'Status penilaian gagal dimuat. Pilih kelas lain atau coba lagi.');
        } finally {
            setLoadingData(false);
        }
    }, [user]);

    useEffect(() => {
        if (selectedClassId) {
            fetchStatusData(selectedClassId);
        }
    }, [selectedClassId, fetchStatusData]);

    const selectedClassName = useMemo(
        () => classes.find((c) => c.rombongan_belajar_id === selectedClassId)?.nm_kelas || '',
        [classes, selectedClassId]
    );

    const summary = useMemo(() => {
        const total = statusData.length;
        const complete = statusData.filter(isSubjectComplete).length;
        const incomplete = total - complete;
        return { total, complete, incomplete };
    }, [statusData]);

    const filteredData = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return statusData.filter((item) => {
            if (statusFilter === 'complete' && !isSubjectComplete(item)) return false;
            if (statusFilter === 'incomplete' && isSubjectComplete(item)) return false;
            if (!q) return true;
            return (
                item.nm_mapel.toLowerCase().includes(q) ||
                item.nama_guru.toLowerCase().includes(q)
            );
        });
    }, [statusData, statusFilter, searchQuery]);

    if (loading) {
        return (
            <div className="space-y-3 pb-4">
                <Skeleton className="h-6 w-64" />
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 rounded-md" />)}
                </div>
                <Skeleton className="h-16 w-full rounded-md" />
                <Skeleton className="h-80 w-full rounded-md" />
            </div>
        );
    }

    const filterCards: { key: StatusFilter; label: string; value: number }[] = [
        { key: 'all', label: 'Semua Mata Pelajaran', value: summary.total },
        { key: 'incomplete', label: 'Belum Lengkap', value: summary.incomplete },
        { key: 'complete', label: 'Sudah Lengkap', value: summary.complete },
    ];

    return (
        <div className="space-y-3 pb-4">
            <div className="flex flex-col gap-1">
                <h1 className="text-xl font-semibold">Status Penilaian Guru</h1>
                <p className="text-xs text-foreground/80">
                    Pantau kelengkapan nilai pengetahuan dan deskripsi sikap per mata pelajaran di kelas perwalian.
                </p>
            </div>

            {error && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-3">
                    <AlertCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
                    <span className="text-xs text-destructive">{error}</span>
                    <button
                        type="button"
                        onClick={() => (selectedClassId ? fetchStatusData(selectedClassId) : loadUserAndClasses())}
                        className="inline-flex min-h-[44px] items-center text-xs font-semibold text-destructive underline underline-offset-2"
                    >
                        Coba lagi
                    </button>
                </div>
            )}

            {/* Filter status interaktif */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {filterCards.map((card) => {
                    const active = statusFilter === card.key;
                    return (
                        <button
                            key={card.key}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setStatusFilter(card.key)}
                            className={`rounded-md border border-foreground/30 px-3 py-2.5 text-left transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                                active ? 'bg-muted shadow-[inset_3px_0_0_hsl(var(--primary))]' : 'bg-card'
                            }`}
                        >
                            <p className="text-[11px] font-medium text-foreground/80">{card.label}</p>
                            <p className="text-lg font-semibold leading-tight tabular-nums">{card.value}</p>
                        </button>
                    );
                })}
            </div>

            {/* Kontrol kelas & pencarian */}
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
                                setStatusFilter('all');
                                setSearchQuery('');
                            }}
                            disabled={loadingData || classes.length === 0}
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

                    <div className="flex flex-col gap-1">
                        <Label htmlFor="search-mapel" className="text-xs font-medium text-foreground/80">
                            Cari Mata Pelajaran atau Guru
                        </Label>
                        <div className="relative">
                            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-foreground/80" aria-hidden="true" />
                            <Input
                                id="search-mapel"
                                placeholder="Ketik nama mapel atau guru..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="pl-8 text-xs"
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* Tabel status */}
            <div className="overflow-hidden rounded-md border border-foreground/30 bg-card">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-foreground/30 bg-table-header px-3 py-2 text-table-header-foreground">
                    <h2 className="text-sm font-semibold">
                        Kelengkapan Nilai {selectedClassName || 'Kelas'}
                    </h2>
                    <p className="text-[11px] font-medium tabular-nums">
                        {filteredData.length} dari {statusData.length} mapel
                    </p>
                </div>

                <div className="p-3">
                    <div className="overflow-x-auto rounded-md border border-foreground/25">
                        <Table className="[&_tr]:border-foreground/25">
                            <TableHeader className="bg-table-header [&_th]:text-table-header-foreground">
                                <TableRow className="hover:bg-transparent">
                                    <TableHead className="w-[44px] text-center">No</TableHead>
                                    <TableHead>Mata Pelajaran</TableHead>
                                    <TableHead>Guru Pengampu</TableHead>
                                    <TableHead className="w-[170px] text-center">Nilai Pengetahuan</TableHead>
                                    <TableHead className="w-[170px] text-center">Deskripsi Sikap</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loadingData ? (
                                    Array.from({ length: 6 }).map((_, i) => (
                                        <TableRow key={i}>
                                            <TableCell className="py-1.5"><Skeleton className="mx-auto h-4 w-4" /></TableCell>
                                            <TableCell className="py-1.5"><Skeleton className="h-4 w-full" /></TableCell>
                                            <TableCell className="py-1.5"><Skeleton className="h-4 w-full" /></TableCell>
                                            <TableCell className="py-1.5"><Skeleton className="mx-auto h-4 w-24" /></TableCell>
                                            <TableCell className="py-1.5"><Skeleton className="mx-auto h-4 w-24" /></TableCell>
                                        </TableRow>
                                    ))
                                ) : filteredData.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={5} className="h-32 text-center text-xs font-medium text-foreground/80">
                                            {!selectedClassId
                                                ? 'Belum ada kelas perwalian pada semester aktif. Hubungi administrator sekolah untuk pendataan.'
                                                : statusData.length === 0
                                                    ? 'Belum ada mata pelajaran di kelas ini. Pilih kelas lain atau tunggu sinkronisasi data.'
                                                    : 'Tidak ada mata pelajaran yang sesuai filter atau pencarian. Ubah filter ke Semua Mata Pelajaran untuk melihat seluruh data.'}
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredData.map((item, index) => (
                                        <TableRow key={item.mata_pelajaran_id} className="hover:bg-muted/50">
                                            <TableCell className="py-1.5 text-center text-[11px] tabular-nums text-foreground/80">
                                                {index + 1}
                                            </TableCell>
                                            <TableCell className="py-1.5 text-xs font-medium">
                                                {item.nm_mapel}
                                            </TableCell>
                                            <TableCell className="py-1.5 text-[11px]">
                                                {item.nama_guru !== '-' ? (
                                                    <span className="text-foreground/80">{item.nama_guru}</span>
                                                ) : (
                                                    <span className="font-medium text-destructive">Belum ditentukan</span>
                                                )}
                                            </TableCell>
                                            <TableCell className="py-1.5 text-center">
                                                <CompletionCell count={item.count_nilai} total={item.total_siswa} />
                                            </TableCell>
                                            <TableCell className="py-1.5 text-center">
                                                <CompletionCell count={item.count_deskripsi} total={item.total_siswa} />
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
