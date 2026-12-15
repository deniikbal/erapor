'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from '@/components/ui/command';
import { Skeleton } from '@/components/ui/skeleton';
import type { Siswa, User } from '@/lib/db';

import { Loader2, Download, DownloadCloud, Check, ChevronsUpDown, AlertCircle, Filter, Users } from 'lucide-react';
import { toast } from 'sonner';
import { getCurrentUser } from '@/lib/auth-client';
import { jsPDF } from 'jspdf';
import { generateCoverPage } from '@/lib/pdf/coverPage';
import { generateSchoolInfoPage } from '@/lib/pdf/schoolInfoPage';
import { generateIdentityPage } from '@/lib/pdf/identityPage';
import { generateKeteranganPindahPage } from '@/lib/pdf/keteranganPindahPage';
import { generateKeteranganMasukPage } from '@/lib/pdf/keteranganMasukPage';
import { downloadBulkPDFs, generateSinglePDFWithAllStudents } from '@/lib/pdf/bulkPDFGenerator';

export default function AdminPelengkapRaportPage() {
    const [siswaList, setSiswaList] = useState<Siswa[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [generatingPdf, setGeneratingPdf] = useState<string | null>(null);
    const [generatingBulk, setGeneratingBulk] = useState(false);
    const [bulkProgress, setBulkProgress] = useState({ current: 0, total: 0, currentStudent: '' });

    // Margin settings - fixed defaults for admin
    const marginSettings = {
        margin_top: 20,
        margin_bottom: 15,
        margin_left: 20,
        margin_right: 20
    };

    // Class filter state
    const [selectedKelas, setSelectedKelas] = useState<string>('all');
    const [openCombobox, setOpenCombobox] = useState(false);

    // Pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const ITEMS_PER_PAGE = 20;

    // Reset pagination when filter changes
    useEffect(() => {
        setCurrentPage(1);
    }, [selectedKelas]);

    useEffect(() => {
        const initUser = async () => {
            const user = await getCurrentUser();
            if (!user) {
                setError('User tidak ditemukan. Silakan login kembali.');
                setLoading(false);
                return;
            }

            if (user.level !== 'Admin') {
                setError('Hanya admin yang dapat mengakses halaman ini');
                setLoading(false);
                return;
            }

            setCurrentUser(user);
            fetchSiswa();
            // Margin settings are now fixed defaults for admin
        };

        initUser();
    }, []);

    const fetchSiswa = async () => {
        try {
            // Fetch all students from regular classes (jenis_rombel 1 and 9)
            const response = await fetch('/api/siswa/reguler');
            const data = await response.json();

            if (!response.ok || data.error) {
                setError(data.error || 'Gagal mengambil data siswa');
                return;
            }

            setSiswaList(data.siswa || []);
        } catch (err) {
            setError('Terjadi kesalahan saat mengambil data');
        } finally {
            setLoading(false);
        }
    };

    // Natural sort helper
    const naturalSort = (a: string, b: string): number => {
        return a.localeCompare(b, 'id', { numeric: true, sensitivity: 'base' });
    };

    // Get unique class list from siswaList with natural sort
    const kelasList = Array.from(new Set(siswaList.map(s => s.nm_kelas).filter(Boolean) as string[])).sort(naturalSort);

    // Filter siswa by selected class
    const filteredSiswa = selectedKelas === 'all'
        ? siswaList
        : siswaList.filter(s => s.nm_kelas === selectedKelas);

    // Pagination Logic
    const totalPages = Math.ceil(filteredSiswa.length / ITEMS_PER_PAGE);
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const paginatedSiswa = filteredSiswa.slice(startIndex, startIndex + ITEMS_PER_PAGE);

    const handlePageChange = (newPage: number) => {
        if (newPage >= 1 && newPage <= totalPages) {
            setCurrentPage(newPage);
        }
    };

    const handleGeneratePDF = async (siswa: Siswa) => {
        setGeneratingPdf(siswa.peserta_didik_id);

        try {
            toast.info('Membuat PDF...');

            // Fetch logo data
            const logoResponse = await fetch('/api/logo');
            const logoData = await logoResponse.json();

            const logos = {
                logo_pemda: logoData.logo?.logo_pemda
                    ? `/${logoData.logo.logo_pemda}`
                    : null,
                logo_sek: logoData.logo?.logo_sek
                    ? `/${logoData.logo.logo_sek}`
                    : null
            };

            // Fetch school data
            const sekolahResponse = await fetch('/api/sekolah');
            const sekolahData = await sekolahResponse.json();

            if (!sekolahResponse.ok || sekolahData.error) {
                throw new Error('Gagal mengambil data sekolah');
            }

            // Create PDF instance
            const doc = new jsPDF();

            // Page 1: Cover Page
            await generateCoverPage(doc, {
                nm_siswa: siswa.nm_siswa,
                nis: siswa.nis,
                nisn: siswa.nisn
            }, logos, marginSettings);

            // Page 2: School Info Page
            doc.addPage();
            await generateSchoolInfoPage(doc, sekolahData.sekolah, marginSettings);

            // Page 3: Identity Page
            doc.addPage();
            await generateIdentityPage(doc, siswa, sekolahData.sekolah, marginSettings);

            // Page 4: Keterangan Pindah Page
            doc.addPage();
            await generateKeteranganPindahPage(doc, siswa, marginSettings);

            // Page 5: Keterangan Masuk Page
            doc.addPage();
            await generateKeteranganMasukPage(doc, siswa, marginSettings);

            // Preview PDF di tab baru
            const fileName = `Pelengkap_Siswa_${siswa.nm_siswa.replace(/\s+/g, '_')}.pdf`;
            const blob = doc.output('blob');
            const url = URL.createObjectURL(blob);
            const win = window.open(url, '_blank');
            if (!win) {
                const link = document.createElement('a');
                link.href = url;
                link.download = fileName;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
            }
            setTimeout(() => URL.revokeObjectURL(url), 120000);

            toast.success(`Preview PDF ${siswa.nm_siswa} dibuka di tab baru`);
        } catch (err) {
            console.error('Error generating PDF:', err);
            toast.error('Gagal generate PDF: ' + (err instanceof Error ? err.message : 'Unknown error'));
        } finally {
            setGeneratingPdf(null);
        }
    };

    const handleGenerateBulkPDFs = async () => {
        if (filteredSiswa.length === 0) {
            toast.error('Tidak ada siswa untuk di-generate');
            return;
        }

        setGeneratingBulk(true);
        setBulkProgress({ current: 0, total: filteredSiswa.length, currentStudent: '' });

        try {
            toast.info('Mempersiapkan PDF untuk semua siswa...');

            // Fetch logo data
            const logoResponse = await fetch('/api/logo');
            const logoData = await logoResponse.json();

            const logos = {
                logo_pemda: logoData.logo?.logo_pemda
                    ? `/${logoData.logo.logo_pemda}`
                    : null,
                logo_sek: logoData.logo?.logo_sek
                    ? `/${logoData.logo.logo_sek}`
                    : null
            };

            // Fetch school data
            const sekolahResponse = await fetch('/api/sekolah');
            const sekolahData = await sekolahResponse.json();

            if (!sekolahResponse.ok || sekolahData.error) {
                throw new Error('Gagal mengambil data sekolah');
            }

            // Generate single PDF for filtered students
            await generateSinglePDFWithAllStudents(
                filteredSiswa,
                sekolahData.sekolah,
                logos,
                marginSettings,
                (current: number, total: number, currentStudentName?: string) => {
                    setBulkProgress({ current, total, currentStudent: currentStudentName || '' });
                    toast.info(`Menambahkan siswa ke PDF: ${currentStudentName || ''} (${current} dari ${total})`);
                }
            );

            toast.success(`PDF untuk ${filteredSiswa.length} siswa berhasil diunduh`);
        } catch (err) {
            console.error('Error generating bulk PDFs:', err);
            toast.error('Gagal generate PDF massal: ' + (err instanceof Error ? err.message : 'Unknown error'));
        } finally {
            setGeneratingBulk(false);
            setBulkProgress({ current: 0, total: 0, currentStudent: '' });
        }
    };

    if (loading) {
        return (
            <div className="space-y-3 pb-4">
                <Skeleton className="h-6 w-64" />
                <Skeleton className="h-20 w-full rounded-md" />
                <Skeleton className="h-64 w-full rounded-md" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="space-y-3 pb-4">
                <h1 className="text-xl font-semibold">Cetak Pelengkap Raport</h1>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-3">
                    <AlertCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
                    <span className="text-xs text-destructive">{error}</span>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-3 pb-4">
            <div className="flex flex-col gap-1">
                <h1 className="text-xl font-semibold">Cetak Pelengkap Raport</h1>
                <p className="text-[11px] text-foreground/80">
                    PDF identitas siswa kelas reguler · {filteredSiswa.length} dari {siswaList.length} siswa
                </p>
            </div>

            {/* Class Filter Card */}
            <div className="rounded-md border border-foreground/30 bg-card p-3">
                    <div className="flex flex-col gap-1">
                        <Popover open={openCombobox} onOpenChange={setOpenCombobox}>
                            <PopoverTrigger asChild>
                                <Button
                                    variant="outline"
                                    role="combobox"
                                    aria-expanded={openCombobox}
                                    className="w-full justify-between font-medium"
                                    aria-label="Pilih kelas"
                                >
                                    {selectedKelas === 'all'
                                        ? 'Pilih kelas'
                                        : kelasList.find(kelas => kelas === selectedKelas)
                                            ? `${selectedKelas} (${siswaList.filter(s => s.nm_kelas === selectedKelas).length} siswa)`
                                            : 'Pilih kelas'}
                                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[--radix-popover-trigger-width] p-0" side="bottom" align="start" avoidCollisions={false} sideOffset={4}>
                                <Command>
                                    <CommandInput placeholder="Cari kelas..." />
                                    <CommandList>
                                        <CommandEmpty>Kelas tidak ditemukan.</CommandEmpty>
                                        <CommandGroup>
                                            <CommandItem
                                                value="all"
                                                onSelect={() => {
                                                    setSelectedKelas('all');
                                                    setOpenCombobox(false);
                                                }}
                                            >
                                                <Check
                                                    className={`mr-2 h-4 w-4 ${selectedKelas === 'all' ? 'opacity-100' : 'opacity-0'}`}
                                                />
                                                Semua kelas
                                            </CommandItem>
                                            {kelasList.map(kelas => {
                                                const count = siswaList.filter(s => s.nm_kelas === kelas).length;
                                                return (
                                                    <CommandItem
                                                        key={kelas}
                                                        value={kelas}
                                                        onSelect={() => {
                                                            setSelectedKelas(kelas);
                                                            setOpenCombobox(false);
                                                        }}
                                                    >
                                                        <Check
                                                            className={`mr-2 h-4 w-4 ${selectedKelas === kelas ? 'opacity-100' : 'opacity-0'}`}
                                                        />
                                                        {kelas} ({count} siswa)
                                                    </CommandItem>
                                                );
                                            })}
                                        </CommandGroup>
                                    </CommandList>
                                </Command>
                            </PopoverContent>
                        </Popover>
                    </div>
            </div>

            {selectedKelas === 'all' && (
                <div className="flex items-center gap-2 rounded-md border border-foreground/30 bg-muted/50 px-3 py-2">
                    <Filter className="h-3.5 w-3.5 shrink-0 text-foreground/80" aria-hidden="true" />
                    <p className="text-[11px] font-medium text-foreground/80">
                        Pilih kelas terlebih dahulu untuk menampilkan daftar siswa.
                    </p>
                </div>
            )}

            {/* Student List Card - Only show when a class is selected */}
            {selectedKelas !== 'all' && (
                <div className="overflow-hidden rounded-md border border-foreground/30 bg-card">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-foreground/30 bg-table-header px-3 py-2 text-table-header-foreground">
                        <div className="flex items-center gap-2">
                            <Users className="h-3.5 w-3.5" aria-hidden="true" />
                            <h2 className="text-sm font-semibold">Daftar Siswa</h2>
                            <span className="text-[11px] font-medium tabular-nums">{filteredSiswa.length} siswa</span>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                            <Button
                                onClick={handleGenerateBulkPDFs}
                                size="sm"
                                variant="outline"
                                disabled={generatingBulk || filteredSiswa.length === 0}
                            >
                                {generatingBulk ? (
                                    <><Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> Membuat {bulkProgress.current}/{bulkProgress.total}</>
                                ) : (
                                    <><DownloadCloud className="h-3.5 w-3.5" aria-hidden="true" /> Cetak PDF semua siswa</>
                                )}
                            </Button>
                            {generatingBulk && bulkProgress.total > 0 && (
                                <span className="text-[11px] font-medium">
                                    {bulkProgress.currentStudent || 'Memulai...'}
                                </span>
                            )}
                        </div>
                    </div>
                    <div className="overflow-x-auto p-3">
                        <div className="rounded-md border border-foreground/25">
                            <Table className="[&_tr]:border-foreground/25">
                                <TableHeader className="bg-table-header [&_th]:text-table-header-foreground">
                                    <TableRow className="hover:bg-transparent">
                                        <TableHead className="w-[50px] text-center">No</TableHead>
                                        <TableHead>Nama Lengkap</TableHead>
                                        <TableHead className="w-[120px]">NIS</TableHead>
                                        <TableHead className="w-[90px] text-center">Kelas</TableHead>
                                        <TableHead className="w-[120px] text-right">Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {paginatedSiswa.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={5} className="h-24 text-center text-xs font-medium text-foreground/80">
                                                Tidak ada siswa pada kelas ini.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        paginatedSiswa.map((siswa, index) => (
                                            <TableRow key={siswa.peserta_didik_id} className="hover:bg-muted/50">
                                                <TableCell className="py-1.5 text-center text-[11px] tabular-nums text-foreground/80">
                                                    {startIndex + index + 1}
                                                </TableCell>
                                                <TableCell className="py-1.5 text-xs font-medium">{siswa.nm_siswa}</TableCell>
                                                <TableCell className="py-1.5 text-[11px] font-mono tabular-nums text-foreground/80">{siswa.nis}</TableCell>
                                                <TableCell className="py-1.5 text-center text-[11px] text-foreground/80">{siswa.nm_kelas || '—'}</TableCell>
                                                <TableCell className="py-1.5 text-right">
                                                    <Button
                                                        onClick={() => handleGeneratePDF(siswa)}
                                                        size="sm"
                                                        variant="outline"
                                                        aria-label={`Cetak PDF ${siswa.nm_siswa}`}
                                                        title="Cetak PDF"
                                                        disabled={generatingPdf === siswa.peserta_didik_id || generatingBulk}
                                                    >
                                                        {generatingPdf === siswa.peserta_didik_id ? (
                                                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                                        ) : (
                                                            <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                                        )}
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </div>

                        {/* Pagination Controls */}
                        {totalPages > 1 && (
                            <div className="flex flex-col gap-2 px-1 pt-3 sm:flex-row sm:items-center sm:justify-between">
                                <div className="text-[11px] text-foreground/80">
                                    Menampilkan {startIndex + 1}–{Math.min(startIndex + ITEMS_PER_PAGE, filteredSiswa.length)} dari {filteredSiswa.length} siswa
                                </div>
                                <div className="flex items-center gap-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => handlePageChange(Math.max(currentPage - 1, 1))}
                                        disabled={currentPage === 1}
                                    >
                                        Sebelumnya
                                    </Button>

                                    <div className="flex items-center gap-1">
                                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                                            if (
                                                page === 1 ||
                                                page === totalPages ||
                                                (page >= currentPage - 1 && page <= currentPage + 1)
                                            ) {
                                                return (
                                                    <Button
                                                        key={page}
                                                        variant={currentPage === page ? "default" : "outline"}
                                                        size="sm"
                                                        onClick={() => handlePageChange(page)}
                                                        aria-current={currentPage === page ? 'page' : undefined}
                                                        className="w-8 px-0 text-xs tabular-nums"
                                                    >
                                                        {page}
                                                    </Button>
                                                );
                                            } else if (page === currentPage - 2 || page === currentPage + 2) {
                                                return <span key={page} className="px-1 text-[11px] text-foreground/80">…</span>;
                                            }
                                            return null;
                                        })}
                                    </div>

                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => handlePageChange(Math.min(currentPage + 1, totalPages))}
                                        disabled={currentPage === totalPages}
                                    >
                                        Berikutnya
                                    </Button>
                                </div>
                            </div>
                        )}

                    </div>
                </div>
            )}
        </div >
    );
}
