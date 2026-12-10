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
import { History, Info } from 'lucide-react';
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
    if (!predikat) return <span className="text-muted-foreground">—</span>;
    const color =
        predikat.toUpperCase().startsWith('A') ? 'bg-emerald-100 text-emerald-800'
        : predikat.toUpperCase().startsWith('B') ? 'bg-blue-100 text-blue-800'
        : predikat.toUpperCase().startsWith('C') ? 'bg-amber-100 text-amber-800'
        : 'bg-red-100 text-red-800';
    return <Badge className={`${color} border-0`}>{predikat}</Badge>;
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
                setError(err.message || 'Gagal memuat data kelas');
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
            setError(err.message || 'Gagal memuat rekap nilai');
        } finally {
            setLoadingData(false);
        }
    }, [user]);

    useEffect(() => {
        if (selectedClassId) fetchRekap(selectedClassId);
    }, [selectedClassId, fetchRekap]);

    if (loading) {
        return (
            <div className="container mx-auto p-4 space-y-4">
                <Skeleton className="h-8 w-64" />
                <Skeleton className="h-40 w-full" />
            </div>
        );
    }

    return (
        <div className="container mx-auto p-4 space-y-4">
            <div className="flex items-center gap-2">
                <History className="h-6 w-6 text-foreground" />
                <div>
                    <h1 className="text-2xl font-bold">Rekap Nilai Semester Lalu</h1>
                    <p className="text-sm text-muted-foreground">
                        Nilai akhir semester sebelumnya ({semesters?.previous || '—'}) untuk kelas yang Anda ampu
                    </p>
                </div>
            </div>

            {error && (
                <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}

            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Pilih Kelas</CardTitle>
                    <CardDescription>
                        Kelas yang Anda ampu pada semester aktif ({semesters?.current || '—'})
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {classes.length === 0 ? (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Info className="h-4 w-4" />
                            Tidak ada kelas yang Anda ampu pada semester aktif.
                        </div>
                    ) : (
                        <div className="max-w-xs space-y-2">
                            <Label>Kelas</Label>
                            <Select value={selectedClassId} onValueChange={setSelectedClassId}>
                                <SelectTrigger className="w-full">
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
                    )}
                </CardContent>
            </Card>

            {loadingData ? (
                <Skeleton className="h-64 w-full" />
            ) : rekap.length > 0 ? (
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">
                            Rekap — {semesters?.previous || 'Semester Sebelumnya'}
                        </CardTitle>
                        <CardDescription>
                            {rekap.length} siswa. Tanda — berarti nilai semester lalu tidak ditemukan (mis. siswa baru dari SMP).
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-12 h-9 py-1 text-[11px]">No</TableHead>
                                    <TableHead className="h-9 py-1 text-[11px]">Nama Siswa</TableHead>
                                    <TableHead className="h-9 py-1 text-[11px]">NIS</TableHead>
                                    <TableHead className="h-9 py-1 text-[11px]">Mapel</TableHead>
                                    <TableHead className="h-9 py-1 text-center text-[11px]">Pengetahuan</TableHead>
                                    <TableHead className="h-9 py-1 text-center text-[11px]">Predikat</TableHead>
                                    <TableHead className="h-9 py-1 text-center text-[11px]">Keterampilan</TableHead>
                                    <TableHead className="h-9 py-1 text-center text-[11px]">Predikat</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {rekap.map((s, i) =>
                                    s.nilai.length === 0 ? (
                                        <TableRow key={s.peserta_didik_id} className="[&>td]:py-1 [&>td]:text-[11px]">
                                            <TableCell>{i + 1}</TableCell>
                                            <TableCell className="font-medium">{s.nm_siswa}</TableCell>
                                            <TableCell>{s.nis || '—'}</TableCell>
                                            <TableCell colSpan={5} className="text-muted-foreground italic">
                                                Tidak ada nilai {semesters?.previous || 'semester lalu'}
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        s.nilai.map((n, j) => (
                                            <TableRow key={s.peserta_didik_id + '|' + n.mata_pelajaran_id} className="[&>td]:py-1 [&>td]:text-[11px]">
                                                <TableCell>{j === 0 ? i + 1 : ''}</TableCell>
                                                <TableCell className="font-medium">
                                                    {j === 0 ? s.nm_siswa : ''}
                                                </TableCell>
                                                <TableCell>{j === 0 ? (s.nis || '—') : ''}</TableCell>
                                                <TableCell>{n.nm_mapel}</TableCell>
                                                <TableCell className="text-center font-semibold">{n.nilai_peng ?? '—'}</TableCell>
                                                <TableCell className="text-center"><PredikatBadge predikat={n.predikat_peng} /></TableCell>
                                                <TableCell className="text-center font-semibold">{n.nilai_ket ?? '—'}</TableCell>
                                                <TableCell className="text-center"><PredikatBadge predikat={n.predikat_ket} /></TableCell>
                                            </TableRow>
                                        ))
                                    )
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            ) : selectedClassId ? (
                <Card>
                    <CardContent className="py-8 text-center text-muted-foreground">
                        Belum ada data siswa pada kelas ini.
                    </CardContent>
                </Card>
            ) : null}
        </div>
    );
}
