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
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Info, Download, Loader2, FileSpreadsheet, AlertCircle, Table2 } from 'lucide-react';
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
    if (!predikat) return <span className="text-foreground/60">—</span>;
    const color =
        predikat.toUpperCase().startsWith('A') ? 'bg-primary/10 text-primary'
        : predikat.toUpperCase().startsWith('B') ? 'bg-muted text-foreground'
        : predikat.toUpperCase().startsWith('C') ? 'bg-accent text-accent-foreground'
        : 'bg-destructive/10 text-destructive';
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
            <div className="space-y-3 pb-4">
                <Skeleton className="h-6 w-64" />
                <Skeleton className="h-24 w-full rounded-md" />
                <Skeleton className="h-64 w-full rounded-md" />
            </div>
        );
    }

    return (
        <div className="space-y-3 pb-4">
            <div className="flex flex-col gap-1">
                <h1 className="text-xl font-semibold">Rekap Nilai Semester Lalu</h1>
                <p className="text-[11px] text-foreground/80">
                    Nilai akhir {semesters?.previous || '—'} · kelas semester aktif {semesters?.current || '—'}
                </p>
            </div>

            {error && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-3">
                    <AlertCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
                    <span className="text-xs text-destructive">{error}</span>
                </div>
            )}

            <div className="rounded-md border border-foreground/30 bg-card p-3">
                {classes.length === 0 ? (
                    <div className="flex items-center gap-2 text-xs text-foreground/80">
                        <Info className="h-3.5 w-3.5" aria-hidden="true" />
                        Tidak ada kelas pada semester aktif.
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                        <div className="flex flex-col gap-1">
                            <Label htmlFor="kelas" className="text-xs font-medium text-foreground/80">Kelas</Label>
                            <Select value={selectedClassId} onValueChange={setSelectedClassId}>
                                <SelectTrigger id="kelas" className="w-full" aria-label="Pilih kelas">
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
                        <div className="flex flex-col gap-1">
                            <Label htmlFor="mapel" className="text-xs font-medium text-foreground/80">Mata Pelajaran</Label>
                            {loadingMapel ? (
                                <Skeleton className="h-8 w-full" />
                            ) : (
                                <Select
                                    value={selectedMapelId}
                                    onValueChange={setSelectedMapelId}
                                    disabled={!selectedClassId || mapel.length === 0}
                                >
                                    <SelectTrigger id="mapel" className="w-full" aria-label="Pilih mata pelajaran">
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
            </div>

            {loadingData ? (
                <Skeleton className="h-64 w-full" />
            ) : rekap.length > 0 ? (
                <div className="overflow-hidden rounded-md border border-foreground/30 bg-card">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-foreground/30 bg-table-header px-3 py-2 text-table-header-foreground">
                        <div className="flex items-center gap-2">
                            <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <h2 className="text-sm font-semibold">Rekap {semesters?.previous || ''}</h2>
                            <span className="text-[11px] font-medium tabular-nums">{rekap.length} siswa</span>
                        </div>
                        <div className="flex gap-2">
                            <Button onClick={exportExcel} disabled={exportingExcel} size="sm" variant="outline">
                                {exportingExcel ? (
                                    <><Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> Membuat...</>
                                ) : (
                                    <><FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" /> Excel</>
                                )}
                            </Button>
                            <Button onClick={exportPdf} disabled={exporting} size="sm">
                                {exporting ? (
                                    <><Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> Membuat...</>
                                ) : (
                                    <><Download className="h-3.5 w-3.5" aria-hidden="true" /> PDF</>
                                )}
                            </Button>
                        </div>
                    </div>
                    <div className="overflow-x-auto p-3">
                        <div className="rounded-md border border-foreground/25">
                        <Table className="[&_tr]:border-foreground/25">
                            <TableHeader className="bg-table-header [&_th]:text-table-header-foreground">
                                <TableRow className="hover:bg-transparent">
                                    <TableHead className="w-12 text-center">No</TableHead>
                                    <TableHead>Nama Siswa</TableHead>
                                    <TableHead className="w-[110px]">NIS</TableHead>
                                    <TableHead className="text-center" colSpan={2}>Pengetahuan</TableHead>
                                    <TableHead className="text-center" colSpan={2}>Keterampilan</TableHead>
                                </TableRow>
                                <TableRow className="hover:bg-transparent">
                                    <TableHead />
                                    <TableHead />
                                    <TableHead />
                                    <TableHead className="text-center">Nilai</TableHead>
                                    <TableHead className="text-center">Predikat</TableHead>
                                    <TableHead className="text-center">Nilai</TableHead>
                                    <TableHead className="text-center">Predikat</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {rekap.map((s, i) => (
                                    <TableRow key={s.peserta_didik_id} className="hover:bg-muted/50">
                                        <TableCell className="py-1.5 text-center text-[11px] tabular-nums text-foreground/80">{i + 1}</TableCell>
                                        <TableCell className="py-1.5 text-xs font-medium">{s.nm_siswa}</TableCell>
                                        <TableCell className="py-1.5 text-[11px] font-mono tabular-nums text-foreground/80">{s.nis || '—'}</TableCell>
                                        <TableCell className="py-1.5 text-center text-xs font-semibold tabular-nums">{s.nilai_peng ?? '—'}</TableCell>
                                        <TableCell className="py-1.5 text-center"><PredikatBadge predikat={s.predikat_peng} /></TableCell>
                                        <TableCell className="py-1.5 text-center text-xs font-semibold tabular-nums">{s.nilai_ket ?? '—'}</TableCell>
                                        <TableCell className="py-1.5 text-center"><PredikatBadge predikat={s.predikat_ket} /></TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                        </div>
                        <p className="mt-2 text-[11px] text-foreground/80">Tanda — berarti nilai tidak ditemukan.</p>
                    </div>
                </div>
            ) : selectedClassId && selectedMapelId ? (
                <div className="rounded-md border border-foreground/30 bg-card p-8 text-center text-xs font-medium text-foreground/80">
                    Belum ada data siswa pada kelas ini.
                </div>
            ) : null}
        </div>
    );
}
