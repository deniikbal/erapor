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
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { History, Info, Download, Loader2, FileSpreadsheet } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { getCurrentUser } from '@/lib/auth-client';

interface ClassInfo {
    rombongan_belajar_id: string;
    nm_kelas: string;
}

interface MapelInfo {
    mata_pelajaran_id: string;
    nama_mata_pelajaran: string;
}

interface RekapItem {
    peserta_didik_id: string;
    nm_siswa: string;
    nis: string;
    nilai_peng: number | null;
    predikat_peng: string | null;
    nilai_ket: number | null;
    predikat_ket: string | null;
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

export default function AdminRekapNilaiLaluPage() {
    const [user, setUser] = useState<any>(null);
    const [classes, setClasses] = useState<ClassInfo[]>([]);
    const [mapel, setMapel] = useState<MapelInfo[]>([]);
    const [selectedClassId, setSelectedClassId] = useState<string>('');
    const [selectedMapelId, setSelectedMapelId] = useState<string>('');
    const [rekap, setRekap] = useState<RekapItem[]>([]);
    const [semesters, setSemesters] = useState<SemesterInfo | null>(null);
    const [loading, setLoading] = useState(true);
    const [loadingMapel, setLoadingMapel] = useState(false);
    const [loadingData, setLoadingData] = useState(false);
    const [exporting, setExporting] = useState(false);
    const [exportingExcel, setExportingExcel] = useState(false);
    const [error, setError] = useState('');
    const { toast } = useToast();

    useEffect(() => {
        const loadInitialData = async () => {
            try {
                const currentUser = await getCurrentUser();
                setUser(currentUser);

                const response = await fetch(`/api/admin/rekap-nilai-lalu`);
                const data = await response.json();

                if (data.error) throw new Error(data.error);

                setClasses(data.classes || []);
                setSemesters(data.semesters || null);
            } catch (err: any) {
                setError(err.message || 'Gagal memuat data kelas');
            } finally {
                setLoading(false);
            }
        };

        loadInitialData();
    }, []);

    // pilih kelas → muat daftar mapel
    useEffect(() => {
        if (!selectedClassId) {
            setMapel([]);
            setSelectedMapelId('');
            setRekap([]);
            return;
        }
        (async () => {
            setLoadingMapel(true);
            setError('');
            try {
                const response = await fetch(`/api/admin/rekap-nilai-lalu?rombongan_belajar_id=${selectedClassId}`);
                const data = await response.json();
                if (data.error) throw new Error(data.error);
                setMapel(data.mapel || []);
                setSelectedMapelId('');
                setRekap([]);
            } catch (err: any) {
                setError(err.message || 'Gagal memuat daftar mapel');
            } finally {
                setLoadingMapel(false);
            }
        })();
    }, [selectedClassId]);

    const fetchRekap = useCallback(async (classId: string, mapelId: string) => {
        if (!classId || !mapelId) return;

        setLoadingData(true);
        setError('');
        try {
            const response = await fetch(`/api/admin/rekap-nilai-lalu?rombongan_belajar_id=${classId}&mata_pelajaran_id=${mapelId}`);
            const data = await response.json();

            if (data.error) throw new Error(data.error);

            setRekap(data.rekap || []);
        } catch (err: any) {
            setError(err.message || 'Gagal memuat rekap nilai');
        } finally {
            setLoadingData(false);
        }
    }, []);

    useEffect(() => {
        if (selectedClassId && selectedMapelId) fetchRekap(selectedClassId, selectedMapelId);
    }, [selectedClassId, selectedMapelId, fetchRekap]);

    const exportPdf = async () => {
        if (rekap.length === 0) return;
        setExporting(true);
        try {
            const { jsPDF } = await import('jspdf');
            const { loadDejaVuFonts, setDejaVuFont } = await import('@/lib/pdf/fontLoader');
            const doc = new jsPDF({ compress: true, putOnlyUsedFonts: true, floatPrecision: 2 });
            await loadDejaVuFonts(doc);

            const pw = doc.internal.pageSize.getWidth();
            const kelas = classes.find(c => c.rombongan_belajar_id === selectedClassId)?.nm_kelas || '-';
            const mapelNama = mapel.find(m => m.mata_pelajaran_id === selectedMapelId)?.nama_mata_pelajaran || '-';

            doc.setFontSize(14);
            setDejaVuFont(doc, 'bold');
            doc.text('Rekap Nilai Semester Sebelumnya', pw / 2, 16, { align: 'center' });
            setDejaVuFont(doc, 'normal');
            doc.setFontSize(10);
            doc.text(`${semesters?.previous || ''} — Kelas ${kelas} — ${mapelNama}`, pw / 2, 23, { align: 'center' });

            const cols = [12, 70, 28, 24, 20, 24, 20];
            const heads = ['No', 'Nama Siswa', 'NIS', 'Pengetahuan', 'Pred.', 'Keterampilan', 'Pred.'];
            const x0 = 10;
            let y = 32;
            const drawRow = (vals: string[], bold = false) => {
                let x = x0;
                setDejaVuFont(doc, bold ? 'bold' : 'normal');
                doc.setFontSize(bold ? 9 : 8);
                vals.forEach((v, i) => {
                    const align = i >= 2 ? 'center' : 'left';
                    const tx = align === 'center' ? x + cols[i] / 2 : x + 2;
                    doc.text(doc.splitTextToSize(v, cols[i] - 4), tx, y + 4, { align: align as 'center' | 'left' });
                    x += cols[i];
                });
                doc.setDrawColor(180);
                doc.setLineWidth(0.2);
                doc.rect(x0, y, cols.reduce((a, b) => a + b, 0), 8);
                let xx = x0;
                cols.forEach(c => { doc.line(xx, y, xx, y + 8); xx += c; });
                y += 8;
            };
            drawRow(heads, true);
            rekap.forEach((s, i) => {
                if (y + 8 > doc.internal.pageSize.getHeight() - 15) {
                    doc.addPage();
                    y = 15;
                    drawRow(heads, true);
                }
                drawRow([
                    String(i + 1), s.nm_siswa, s.nis || '—',
                    s.nilai_peng != null ? String(s.nilai_peng) : '—', s.predikat_peng || '—',
                    s.nilai_ket != null ? String(s.nilai_ket) : '—', s.predikat_ket || '—',
                ]);
            });

            const total = doc.getNumberOfPages();
            for (let p = 1; p <= total; p++) {
                doc.setPage(p);
                doc.setFontSize(8);
                setDejaVuFont(doc, 'normal');
                doc.text(`Halaman ${p} dari ${total}`, pw / 2, doc.internal.pageSize.getHeight() - 8, { align: 'center' });
            }

            doc.save(`rekap-semester-lalu-${kelas}-${mapelNama.replace(/[^a-zA-Z0-9]+/g, '-')}.pdf`);
            toast({ title: 'PDF berhasil diunduh' });
        } catch (err: any) {
            console.error(err);
            toast({ title: 'Gagal membuat PDF', description: err.message, variant: 'destructive' });
        } finally {
            setExporting(false);
        }
    };

    const exportExcel = async () => {
        if (rekap.length === 0) return;
        setExportingExcel(true);
        try {
            const ExcelJS = (await import('exceljs')).default;
            const kelas = classes.find(c => c.rombongan_belajar_id === selectedClassId)?.nm_kelas || '-';
            const mapelNama = mapel.find(m => m.mata_pelajaran_id === selectedMapelId)?.nama_mata_pelajaran || '-';
            const wb = new ExcelJS.Workbook();
            const ws = wb.addWorksheet('Rekap');
            ws.columns = [
                { header: 'No', key: 'no', width: 5 },
                { header: 'NIS', key: 'nis', width: 14 },
                { header: 'Nama Siswa', key: 'nama', width: 30 },
                { header: 'Pengetahuan', key: 'peng', width: 12 },
                { header: 'Predikat Peng', key: 'pred_peng', width: 13 },
                { header: 'Keterampilan', key: 'ket', width: 12 },
                { header: 'Predikat Ket', key: 'pred_ket', width: 13 },
            ];
            ws.getRow(1).font = { bold: true };
            rekap.forEach((s, i) => {
                ws.addRow({
                    no: i + 1,
                    nis: s.nis || '-',
                    nama: s.nm_siswa,
                    peng: s.nilai_peng ?? '-',
                    pred_peng: s.predikat_peng || '-',
                    ket: s.nilai_ket ?? '-',
                    pred_ket: s.predikat_ket || '-',
                });
            });
            const buf = await wb.xlsx.writeBuffer();
            const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `rekap-semester-lalu-${kelas}-${mapelNama.replace(/[^a-zA-Z0-9]+/g, '-')}.xlsx`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            setTimeout(() => URL.revokeObjectURL(url), 60000);
            toast({ title: 'Excel berhasil diunduh' });
        } catch (err: any) {
            console.error(err);
            toast({ title: 'Gagal membuat Excel', description: err.message, variant: 'destructive' });
        } finally {
            setExportingExcel(false);
        }
    };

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
                        Nilai akhir semester sebelumnya ({semesters?.previous || '—'}) — pilih kelas lalu mata pelajaran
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
                    <CardTitle className="text-base">Pilih Kelas &amp; Mapel</CardTitle>
                    <CardDescription>
                        Kelas reguler semester aktif ({semesters?.current || '—'})
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {classes.length === 0 ? (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Info className="h-4 w-4" />
                            Tidak ada kelas pada semester aktif.
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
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
                            <div className="space-y-2">
                                <Label>Mata Pelajaran</Label>
                                {loadingMapel ? (
                                    <Skeleton className="h-9 w-full" />
                                ) : (
                                    <Select
                                        value={selectedMapelId}
                                        onValueChange={setSelectedMapelId}
                                        disabled={!selectedClassId || mapel.length === 0}
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue placeholder={selectedClassId ? 'Pilih mapel' : 'Pilih kelas dulu'} />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {mapel.map((m) => (
                                                <SelectItem key={m.mata_pelajaran_id} value={m.mata_pelajaran_id}>
                                                    {m.nama_mata_pelajaran}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                )}
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            {loadingData ? (
                <Skeleton className="h-64 w-full" />
            ) : rekap.length > 0 ? (
                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between gap-2">
                            <div>
                                <CardTitle className="text-base">
                                    Rekap — {semesters?.previous || 'Semester Sebelumnya'}
                                </CardTitle>
                                <CardDescription>
                                    {rekap.length} siswa. Tanda — berarti nilai tidak ditemukan.
                                </CardDescription>
                            </div>
                            <div className="flex gap-2">
                                <Button onClick={exportExcel} disabled={exportingExcel} size="sm" variant="outline">
                                    {exportingExcel ? (
                                        <>
                                            <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Membuat Excel...
                                        </>
                                    ) : (
                                        <>
                                            <FileSpreadsheet className="h-4 w-4 mr-2" /> Unduh Excel
                                        </>
                                    )}
                                </Button>
                                <Button onClick={exportPdf} disabled={exporting} size="sm">
                                    {exporting ? (
                                        <>
                                            <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Membuat PDF...
                                        </>
                                    ) : (
                                        <>
                                            <Download className="h-4 w-4 mr-2" /> Unduh PDF
                                        </>
                                    )}
                                </Button>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-12">No</TableHead>
                                    <TableHead>Nama Siswa</TableHead>
                                    <TableHead>NIS</TableHead>
                                    <TableHead className="text-center">Pengetahuan</TableHead>
                                    <TableHead className="text-center">Predikat</TableHead>
                                    <TableHead className="text-center">Keterampilan</TableHead>
                                    <TableHead className="text-center">Predikat</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {rekap.map((s, i) => (
                                    <TableRow key={s.peserta_didik_id}>
                                        <TableCell>{i + 1}</TableCell>
                                        <TableCell className="font-medium">{s.nm_siswa}</TableCell>
                                        <TableCell>{s.nis || '—'}</TableCell>
                                        <TableCell className="text-center font-semibold">{s.nilai_peng ?? '—'}</TableCell>
                                        <TableCell className="text-center"><PredikatBadge predikat={s.predikat_peng} /></TableCell>
                                        <TableCell className="text-center font-semibold">{s.nilai_ket ?? '—'}</TableCell>
                                        <TableCell className="text-center"><PredikatBadge predikat={s.predikat_ket} /></TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            ) : selectedClassId && selectedMapelId ? (
                <Card>
                    <CardContent className="py-8 text-center text-muted-foreground">
                        Belum ada data siswa pada kelas ini.
                    </CardContent>
                </Card>
            ) : null}
        </div>
    );
}
