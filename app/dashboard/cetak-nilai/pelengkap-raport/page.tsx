'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import type { Siswa, User } from '@/lib/db';
import { Loader2, Download, DownloadCloud, AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';
import { getCurrentUser } from '@/lib/auth-client';
import { jsPDF } from 'jspdf';
import { generateCoverPage } from '@/lib/pdf/coverPage';
import { generateSchoolInfoPage } from '@/lib/pdf/schoolInfoPage';
import { generateIdentityPage } from '@/lib/pdf/identityPage';
import { generateKeteranganPindahPage } from '@/lib/pdf/keteranganPindahPage';
import { generateKeteranganMasukPage } from '@/lib/pdf/keteranganMasukPage';
import { generateSinglePDFWithAllStudents } from '@/lib/pdf/bulkPDFGenerator';

const ITEMS_PER_PAGE = 10;

export default function PelengkapRaportPage() {
  const [siswaList, setSiswaList] = useState<Siswa[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [generatingPdf, setGeneratingPdf] = useState<string | null>(null);
  const [generatingBulk, setGeneratingBulk] = useState(false);
  const [bulkProgress, setBulkProgress] = useState({ current: 0, total: 0, currentStudent: '' });

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);

  // Margin settings state
  const [marginSettings, setMarginSettings] = useState({
    margin_top: 20,
    margin_bottom: 20,
    margin_left: 20,
    margin_right: 20
  });
  const [savingMargin, setSavingMargin] = useState(false);

  // Pagination calculations
  const indexOfLastItem = currentPage * ITEMS_PER_PAGE;
  const indexOfFirstItem = indexOfLastItem - ITEMS_PER_PAGE;
  const currentItems = siswaList.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(siswaList.length / ITEMS_PER_PAGE);

  const paginate = (pageNumber: number) => setCurrentPage(pageNumber);
  const nextPage = () => setCurrentPage(prev => Math.min(prev + 1, totalPages));
  const prevPage = () => setCurrentPage(prev => Math.max(prev - 1, 1));

  useEffect(() => {
    const initUser = async () => {
      const user = await getCurrentUser();
      if (!user) {
        setError('Sesi login tidak ditemukan. Masuk kembali untuk melanjutkan.');
        setLoading(false);
        return;
      }

      if (user.level !== 'Guru') {
        setError('Halaman ini hanya untuk guru. Masuk dengan akun guru.');
        setLoading(false);
        return;
      }

      if (!user.ptk_id) {
        setError('Data guru Anda belum lengkap. Hubungi administrator sekolah.');
        setLoading(false);
        return;
      }

      setCurrentUser(user);
      fetchSiswa(user.ptk_id);
      fetchMarginSettings(user.ptk_id);
    };

    initUser();
  }, []);

  const fetchSiswa = async (ptk_id: string) => {
    try {
      const response = await fetch(`/api/siswa/by-wali-kelas?ptk_id=${ptk_id}`);
      const data = await response.json();

      if (!response.ok || data.error) {
        setError(data.error || 'Data siswa gagal dimuat. Periksa koneksi lalu coba lagi.');
        return;
      }

      setSiswaList(data.siswa || []);
    } catch (err) {
      setError('Data siswa gagal dimuat. Periksa koneksi lalu coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const fetchMarginSettings = async (ptk_id: string) => {
    try {
      const response = await fetch(`/api/margin-settings?ptk_id=${ptk_id}`);
      const data = await response.json();

      if (response.ok && data.data) {
        setMarginSettings({
          margin_top: Number(data.data.margin_top) || 20,
          margin_bottom: Number(data.data.margin_bottom) || 20,
          margin_left: Number(data.data.margin_left) || 20,
          margin_right: Number(data.data.margin_right) || 20
        });
      }
    } catch (err) {
      console.error('Error fetching margin settings:', err);
    }
  };

  const handleSaveMargin = async () => {
    if (!currentUser?.ptk_id) return;

    setSavingMargin(true);
    try {
      const response = await fetch('/api/margin-settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ptk_id: currentUser.ptk_id,
          ...marginSettings
        }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        toast.error(data.error || 'Gagal menyimpan pengaturan margin');
        return;
      }

      toast.success('Pengaturan margin berhasil disimpan');
    } catch (err) {
      toast.error('Terjadi kesalahan saat menyimpan pengaturan');
    } finally {
      setSavingMargin(false);
    }
  };

  const handleGeneratePDF = async (siswa: Siswa) => {
    setGeneratingPdf(siswa.peserta_didik_id);

    try {
      toast.info('Membuat PDF...');

      // Fetch logo data
      const logoResponse = await fetch('/api/logo');
      const logoData = await logoResponse.json();

      // Logo paths are stored as file paths (e.g., "logos/filename.png")
      // Need to prepend with base URL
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
    if (siswaList.length === 0) {
      toast.error('Belum ada siswa yang bisa dicetak');
      return;
    }

    setGeneratingBulk(true);
    setBulkProgress({ current: 0, total: siswaList.length, currentStudent: '' });

    try {
      toast.info('Mempersiapkan PDF untuk semua siswa...');

      // Fetch logo data
      const logoResponse = await fetch('/api/logo');
      const logoData = await logoResponse.json();

      // Logo paths are stored as file paths (e.g., "logos/filename.png")
      // Need to prepend with base URL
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

      // Generate single PDF for all students
      await generateSinglePDFWithAllStudents(
        siswaList,
        sekolahData.sekolah,
        logos,
        marginSettings,
        (current: number, total: number, currentStudentName?: string) => {
          setBulkProgress({ current, total, currentStudent: currentStudentName || '' });
          toast.info(`Menambahkan siswa ke PDF: ${currentStudentName || ''} (${current} dari ${total})`);
        }
      );

      toast.success(`PDF untuk ${siswaList.length} siswa berhasil diunduh`);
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
        <Skeleton className="h-6 w-56" />
        <Skeleton className="h-40 w-full rounded-md" />
        <Skeleton className="h-96 w-full rounded-md" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-3 pb-4">
        <h1 className="text-xl font-semibold">Pelengkap Raport</h1>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-3">
          <AlertCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
          <span className="text-xs text-destructive">{error}</span>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex min-h-[44px] items-center text-xs font-semibold text-destructive underline underline-offset-2"
          >
            Coba lagi
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3 pb-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold">Pelengkap Raport</h1>
        <p className="text-xs text-foreground/80">
          Dokumen identitas siswa untuk kebutuhan raport ({siswaList.length} siswa).
        </p>
      </div>

      {/* Pengaturan Margin PDF */}
      <div className="rounded-md border border-foreground/30 bg-card overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-foreground/30 bg-table-header px-3 py-2 text-table-header-foreground">
          <h2 className="text-sm font-semibold">Pengaturan Margin PDF</h2>
          <p className="text-[11px] font-medium">Milimeter</p>
        </div>
        <div className="p-3">
          <div className="grid gap-3 md:grid-cols-4">
            <div className="space-y-1">
              <Label htmlFor="margin_top" className="text-xs font-medium text-foreground/80">Margin Atas</Label>
              <Input
                id="margin_top"
                type="number"
                step="0.1"
                className="tabular-nums"
                value={marginSettings.margin_top}
                onChange={(e) => setMarginSettings({ ...marginSettings, margin_top: parseFloat(e.target.value) || 0 })}
                disabled={savingMargin}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="margin_bottom" className="text-xs font-medium text-foreground/80">Margin Bawah</Label>
              <Input
                id="margin_bottom"
                type="number"
                step="0.1"
                className="tabular-nums"
                value={marginSettings.margin_bottom}
                onChange={(e) => setMarginSettings({ ...marginSettings, margin_bottom: parseFloat(e.target.value) || 0 })}
                disabled={savingMargin}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="margin_left" className="text-xs font-medium text-foreground/80">Margin Kiri</Label>
              <Input
                id="margin_left"
                type="number"
                step="0.1"
                className="tabular-nums"
                value={marginSettings.margin_left}
                onChange={(e) => setMarginSettings({ ...marginSettings, margin_left: parseFloat(e.target.value) || 0 })}
                disabled={savingMargin}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="margin_right" className="text-xs font-medium text-foreground/80">Margin Kanan</Label>
              <Input
                id="margin_right"
                type="number"
                step="0.1"
                className="tabular-nums"
                value={marginSettings.margin_right}
                onChange={(e) => setMarginSettings({ ...marginSettings, margin_right: parseFloat(e.target.value) || 0 })}
                disabled={savingMargin}
              />
            </div>
          </div>
          <div className="mt-3 flex justify-end">
            <Button onClick={handleSaveMargin} disabled={savingMargin}>
              {savingMargin ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Menyimpan...
                </>
              ) : (
                'Simpan margin'
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Daftar Siswa */}
      <div className="rounded-md border border-foreground/30 bg-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-foreground/30 bg-table-header px-3 py-2 text-table-header-foreground">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold">Daftar Siswa</h2>
            {generatingBulk && bulkProgress.total > 0 && (
              <span className="text-[11px] font-medium tabular-nums">
                {bulkProgress.current}/{bulkProgress.total} {bulkProgress.currentStudent}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <p className="text-[11px] font-medium tabular-nums">{siswaList.length} siswa</p>
            <Button
              onClick={handleGenerateBulkPDFs}
              disabled={generatingBulk || siswaList.length === 0}
              aria-label="Cetak massal PDF pelengkap semua siswa"
              title="Cetak massal"
              className="h-8 w-8 p-0 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"
            >
              {generatingBulk ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <DownloadCloud className="h-4 w-4" aria-hidden="true" />
              )}
            </Button>
          </div>
        </div>

        <div className="p-3">
          <div className="overflow-x-auto rounded-md border border-foreground/25">
            <Table className="[&_tr]:border-foreground/25">
              <TableHeader className="bg-table-header [&_th]:text-table-header-foreground">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-[44px] text-center">No</TableHead>
                  <TableHead>Nama Lengkap Siswa</TableHead>
                  <TableHead className="w-[110px] text-center">NIS</TableHead>
                  <TableHead className="w-[110px] text-center">Kelas</TableHead>
                  <TableHead className="w-[120px] whitespace-nowrap text-right pr-3">Unduh PDF</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {currentItems.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-32 text-center text-xs font-medium text-foreground/80">
                      Belum ada siswa pada rombel ini. Hubungi administrator bila daftar seharusnya sudah terisi.
                    </TableCell>
                  </TableRow>
                ) : (
                  currentItems.map((siswa, index) => (
                    <TableRow key={siswa.peserta_didik_id} className="hover:bg-muted/50">
                      <TableCell className="py-1.5 text-center text-[11px] tabular-nums text-foreground/80">{indexOfFirstItem + index + 1}</TableCell>
                      <TableCell className="py-1.5 text-xs font-medium">{siswa.nm_siswa}</TableCell>
                      <TableCell className="py-1.5 text-center text-[11px] font-mono tabular-nums text-foreground/80">{siswa.nis}</TableCell>
                      <TableCell className="py-1.5 text-center text-[11px] text-foreground/80">{siswa.nm_kelas || '-'}</TableCell>
                      <TableCell className="py-1.5 text-right pr-3">
                        <Button
                          onClick={() => handleGeneratePDF(siswa)}
                          size="sm"
                          variant="destructive"
                          disabled={generatingPdf === siswa.peserta_didik_id || generatingBulk}
                          aria-label={`Unduh PDF pelengkap ${siswa.nm_siswa}`}
                          title="Unduh PDF pelengkap"
                          className="h-8 w-8 p-0 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"
                        >
                          {generatingPdf === siswa.peserta_didik_id ? (
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <Download className="h-4 w-4" aria-hidden="true" />
                          )}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3">
              <div className="text-xs font-medium text-foreground/80">
                Menampilkan {indexOfFirstItem + 1} - {Math.min(indexOfLastItem, siswaList.length)} dari {siswaList.length} data
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={prevPage}
                  disabled={currentPage === 1}
                  aria-label="Halaman sebelumnya"
                  title="Halaman sebelumnya"
                  className="h-8 w-8 p-0 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </Button>

                <div className="flex gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
                    if (
                      pageNum === 1 ||
                      pageNum === totalPages ||
                      (pageNum >= currentPage - 1 && pageNum <= currentPage + 1)
                    ) {
                      const isCurrent = currentPage === pageNum;
                      return (
                        <Button
                          key={pageNum}
                          variant={isCurrent ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => paginate(pageNum)}
                          aria-current={isCurrent ? 'page' : undefined}
                          aria-label={`Halaman ${pageNum}`}
                          className="h-8 w-8 p-0 text-[11px] tabular-nums [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"
                        >
                          {pageNum}
                        </Button>
                      );
                    } else if (pageNum === currentPage - 2 || pageNum === currentPage + 2) {
                      return <span key={pageNum} className="px-1 text-xs text-foreground/80">...</span>;
                    }
                    return null;
                  })}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={nextPage}
                  disabled={currentPage === totalPages}
                  aria-label="Halaman berikutnya"
                  title="Halaman berikutnya"
                  className="h-8 w-8 p-0 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
