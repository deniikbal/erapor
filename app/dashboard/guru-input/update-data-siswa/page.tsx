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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import type { Siswa, User } from '@/lib/db';
import { Users, Pencil, Loader2, Search, ChevronLeft, ChevronRight, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { getCurrentUser } from '@/lib/auth-client';

const ITEMS_PER_PAGE = 10;

export default function GuruUpdateDataSiswaPage() {
  const [siswaList, setSiswaList] = useState<Siswa[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // Search
  const [searchNama, setSearchNama] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);

  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [modalError, setModalError] = useState('');
  const [selectedSiswa, setSelectedSiswa] = useState<Siswa | null>(null);

  // Form state - Data Siswa
  const [formDataSiswa, setFormDataSiswa] = useState({
    nm_siswa: '',
    nis: '',
    nisn: '',
    tempat_lahir: '',
    tanggal_lahir: '',
    jenis_kelamin: '',
    agama: '',
    alamat_siswa: '',
    telepon_siswa: '',
    nm_ayah: '',
    nm_ibu: '',
    pekerjaan_ayah: '',
    pekerjaan_ibu: '',
  });

  // Form state - Data Pelengkap
  const [formDataPelengkap, setFormDataPelengkap] = useState({
    status_dalam_kel: '',
    anak_ke: '',
    sekolah_asal: '',
    diterima_kelas: '',
    alamat_ortu: '',
    telepon_ortu: '',
  });

  // Filter siswa berdasarkan search
  const filteredSiswa = siswaList.filter(siswa => {
    const matchNama = siswa.nm_siswa.toLowerCase().includes(searchNama.toLowerCase());
    return matchNama;
  });

  // Pagination
  const indexOfLastItem = currentPage * ITEMS_PER_PAGE;
  const indexOfFirstItem = indexOfLastItem - ITEMS_PER_PAGE;
  const currentItems = filteredSiswa.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredSiswa.length / ITEMS_PER_PAGE);

  const paginate = (pageNumber: number) => setCurrentPage(pageNumber);
  const nextPage = () => setCurrentPage(prev => Math.min(prev + 1, totalPages));
  const prevPage = () => setCurrentPage(prev => Math.max(prev - 1, 1));

  // Reset to page 1 when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchNama]);

  const initUser = async () => {
    setLoading(true);
    setError('');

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
  };

  useEffect(() => {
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

  const formatDateForInput = (dateString: string | null) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return '';
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const handleEditClick = (siswa: Siswa) => {
    setSelectedSiswa(siswa);

    // Set form data siswa
    setFormDataSiswa({
      nm_siswa: siswa.nm_siswa || '',
      nis: siswa.nis || '',
      nisn: siswa.nisn || '',
      tempat_lahir: siswa.tempat_lahir || '',
      tanggal_lahir: formatDateForInput(siswa.tanggal_lahir),
      jenis_kelamin: siswa.jenis_kelamin || '',
      agama: siswa.agama || '',
      alamat_siswa: siswa.alamat_siswa || '',
      telepon_siswa: siswa.telepon_siswa || '',
      nm_ayah: siswa.nm_ayah || '',
      nm_ibu: siswa.nm_ibu || '',
      pekerjaan_ayah: siswa.pekerjaan_ayah || '',
      pekerjaan_ibu: siswa.pekerjaan_ibu || '',
    });

    // Set form data pelengkap
    setFormDataPelengkap({
      status_dalam_kel: siswa.status_dalam_kel || '',
      anak_ke: siswa.anak_ke || '',
      sekolah_asal: siswa.sekolah_asal || '',
      diterima_kelas: siswa.diterima_kelas || '',
      alamat_ortu: siswa.alamat_ortu || '',
      telepon_ortu: siswa.telepon_ortu || '',
    });

    setModalError('');
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    if (!selectedSiswa) return;

    // Validasi
    if (!formDataSiswa.nm_siswa.trim() || !formDataSiswa.nis.trim()) {
      setModalError('Nama dan NIS harus diisi');
      toast.error('Nama dan NIS harus diisi');
      return;
    }

    setIsSaving(true);
    setModalError('');

    try {
      const response = await fetch('/api/siswa', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          peserta_didik_id: selectedSiswa.peserta_didik_id,
          data_siswa: formDataSiswa,
          data_pelengkap: formDataPelengkap,
        }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        const errorMessage = data.error || 'Gagal mengupdate data';
        setModalError(errorMessage);
        toast.error(errorMessage);
        return;
      }

      setIsModalOpen(false);
      toast.success('Data siswa berhasil diupdate');

      // Refresh data
      if (currentUser?.ptk_id) {
        fetchSiswa(currentUser.ptk_id);
      }
    } catch (err) {
      const errorMessage = 'Terjadi kesalahan saat menyimpan data';
      setModalError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-3 pb-4">
        <Skeleton className="h-6 w-56" />
        <Skeleton className="h-96 w-full rounded-md" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-3 pb-4">
        <h1 className="text-xl font-semibold">Update Data Siswa</h1>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-3">
          <AlertCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
          <span className="text-xs text-destructive">{error}</span>
          <button
            type="button"
            onClick={initUser}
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
      {/* Header */}
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold">Update Data Siswa</h1>
        <p className="text-xs text-foreground/80">
          Perbarui data profil {siswaList.length} siswa yang Anda wali kelasi.
        </p>
      </div>

      <div className="rounded-md border border-foreground/30 bg-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-foreground/30 bg-table-header px-3 py-2 text-table-header-foreground">
          <div className="flex items-center gap-2">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Daftar Siswa Wali Kelas</h2>
          </div>
          <p className="text-[11px] font-medium">
            Kelas: {siswaList[0]?.nm_kelas || '-'}
          </p>
        </div>

        <div className="p-3">
          {/* Search */}
          <div className="relative mb-3 max-w-sm">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-foreground/80" aria-hidden="true" />
            <Input
              placeholder="Cari nama siswa..."
              value={searchNama}
              onChange={(e) => setSearchNama(e.target.value)}
              aria-label="Cari nama siswa"
              className="pl-9 text-xs"
            />
          </div>

          <div className="overflow-x-auto rounded-md border border-foreground/25">
            <Table className="[&_tr]:border-foreground/25">
              <TableHeader className="bg-table-header [&_th]:text-table-header-foreground">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-[44px] text-center">No</TableHead>
                  <TableHead className="w-[110px]">NIS / NISN</TableHead>
                  <TableHead>Nama Siswa</TableHead>
                  <TableHead className="w-[110px]">Jenis Kelamin</TableHead>
                  <TableHead className="w-[64px] text-right pr-3">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {currentItems.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-32 text-center text-xs font-medium text-foreground/80">
                      {searchNama
                        ? 'Tidak ada siswa yang cocok dengan pencarian. Hapus kata kunci untuk melihat semua.'
                        : 'Belum ada data siswa untuk kelas ini. Hubungi administrator bila daftar seharusnya sudah terisi.'}
                    </TableCell>
                  </TableRow>
                ) : (
                  currentItems.map((siswa, index) => (
                    <TableRow key={siswa.peserta_didik_id} className="hover:bg-muted/50">
                      <TableCell className="py-1.5 text-center text-[11px] tabular-nums text-foreground/80">
                        {indexOfFirstItem + index + 1}
                      </TableCell>
                      <TableCell className="py-1.5 text-[11px] font-mono tabular-nums text-foreground/80">
                        <div>{siswa.nis || '-'}</div>
                        <div>{siswa.nisn || '-'}</div>
                      </TableCell>
                      <TableCell className="py-1.5 text-xs font-medium">{siswa.nm_siswa}</TableCell>
                      <TableCell className="py-1.5 text-[11px] text-foreground/80">
                        {siswa.jenis_kelamin === 'L' ? 'Laki-laki' : siswa.jenis_kelamin === 'P' ? 'Perempuan' : '-'}
                      </TableCell>
                      <TableCell className="py-1.5 text-right pr-3">
                        <Button
                          onClick={() => handleEditClick(siswa)}
                          size="sm"
                          variant="ghost"
                          aria-label={`Edit data ${siswa.nm_siswa}`}
                          title="Edit data"
                          className="h-8 w-8 p-0 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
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
                Menampilkan {indexOfFirstItem + 1} - {Math.min(indexOfLastItem, filteredSiswa.length)} dari {filteredSiswa.length} data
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

      {/* Panel samping edit data siswa */}
      <Sheet open={isModalOpen} onOpenChange={setIsModalOpen}>
        <SheetContent side="right" floating>
          <SheetHeader>
            <SheetTitle>Edit Data Siswa</SheetTitle>
            <SheetDescription>
              Perbarui data {selectedSiswa?.nm_siswa}, lalu klik Simpan perubahan.
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
            {/* Section: Data Identitas */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold">Data Identitas Siswa</h3>

              <div className="grid gap-x-3 gap-y-2 sm:grid-cols-2">
                <div className="space-y-1 sm:col-span-2">
                  <Label htmlFor="nm_siswa" className="text-xs font-semibold">Nama Lengkap *</Label>
                  <Input
                    id="nm_siswa"
                    value={formDataSiswa.nm_siswa}
                    onChange={(e) => setFormDataSiswa({ ...formDataSiswa, nm_siswa: e.target.value })}
                    disabled={isSaving}
                    placeholder="Nama lengkap siswa"
                    className="text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="nis" className="text-xs font-semibold">NIS *</Label>
                  <Input
                    id="nis"
                    value={formDataSiswa.nis}
                    onChange={(e) => setFormDataSiswa({ ...formDataSiswa, nis: e.target.value })}
                    disabled={isSaving}
                    placeholder="Nomor induk sekolah"
                    className="font-mono text-xs tabular-nums"
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="nisn" className="text-xs font-semibold">NISN</Label>
                  <Input
                    id="nisn"
                    value={formDataSiswa.nisn}
                    onChange={(e) => setFormDataSiswa({ ...formDataSiswa, nisn: e.target.value })}
                    disabled={isSaving}
                    placeholder="Nomor induk nasional"
                    className="font-mono text-xs tabular-nums"
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="tempat_lahir" className="text-xs font-semibold">Tempat Lahir</Label>
                  <Input
                    id="tempat_lahir"
                    value={formDataSiswa.tempat_lahir}
                    onChange={(e) => setFormDataSiswa({ ...formDataSiswa, tempat_lahir: e.target.value })}
                    disabled={isSaving}
                    placeholder="Kota atau kabupaten"
                    className="text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="tanggal_lahir" className="text-xs font-semibold">Tanggal Lahir</Label>
                  <Input
                    id="tanggal_lahir"
                    type="date"
                    value={formDataSiswa.tanggal_lahir}
                    onChange={(e) => setFormDataSiswa({ ...formDataSiswa, tanggal_lahir: e.target.value })}
                    disabled={isSaving}
                    className="text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="jenis_kelamin" className="text-xs font-semibold">Jenis Kelamin</Label>
                  <Select
                    value={formDataSiswa.jenis_kelamin}
                    onValueChange={(value) => setFormDataSiswa({ ...formDataSiswa, jenis_kelamin: value })}
                    disabled={isSaving}
                  >
                    <SelectTrigger id="jenis_kelamin" className="text-xs" aria-label="Jenis kelamin">
                      <SelectValue placeholder="Pilih jenis kelamin" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="L" className="text-xs">Laki-laki</SelectItem>
                      <SelectItem value="P" className="text-xs">Perempuan</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="agama" className="text-xs font-semibold">Agama</Label>
                  <Select
                    value={formDataSiswa.agama}
                    onValueChange={(value) => setFormDataSiswa({ ...formDataSiswa, agama: value })}
                    disabled={isSaving}
                  >
                    <SelectTrigger id="agama" className="text-xs" aria-label="Agama">
                      <SelectValue placeholder="Pilih agama" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Islam" className="text-xs">Islam</SelectItem>
                      <SelectItem value="Kristen" className="text-xs">Kristen</SelectItem>
                      <SelectItem value="Katolik" className="text-xs">Katolik</SelectItem>
                      <SelectItem value="Hindu" className="text-xs">Hindu</SelectItem>
                      <SelectItem value="Buddha" className="text-xs">Buddha</SelectItem>
                      <SelectItem value="Konghucu" className="text-xs">Konghucu</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="telepon_siswa" className="text-xs font-semibold">Telepon Siswa</Label>
                  <Input
                    id="telepon_siswa"
                    value={formDataSiswa.telepon_siswa}
                    onChange={(e) => setFormDataSiswa({ ...formDataSiswa, telepon_siswa: e.target.value })}
                    disabled={isSaving}
                    placeholder="08..."
                    className="text-xs"
                  />
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <Label htmlFor="alamat_siswa" className="text-xs font-semibold">Alamat Siswa</Label>
                  <Input
                    id="alamat_siswa"
                    value={formDataSiswa.alamat_siswa}
                    onChange={(e) => setFormDataSiswa({ ...formDataSiswa, alamat_siswa: e.target.value })}
                    disabled={isSaving}
                    placeholder="Jalan, RT/RW, desa, kecamatan"
                    className="text-xs"
                  />
                </div>
              </div>
            </div>

            <Separator />

            {/* Section: Data Orang Tua */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold">Data Orang Tua</h3>
              <div className="grid gap-x-3 gap-y-2 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="nm_ayah" className="text-xs font-semibold">Nama Ayah</Label>
                  <Input
                    id="nm_ayah"
                    value={formDataSiswa.nm_ayah}
                    onChange={(e) => setFormDataSiswa({ ...formDataSiswa, nm_ayah: e.target.value })}
                    disabled={isSaving}
                    placeholder="Nama ayah"
                    className="text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="nm_ibu" className="text-xs font-semibold">Nama Ibu</Label>
                  <Input
                    id="nm_ibu"
                    value={formDataSiswa.nm_ibu}
                    onChange={(e) => setFormDataSiswa({ ...formDataSiswa, nm_ibu: e.target.value })}
                    disabled={isSaving}
                    placeholder="Nama ibu"
                    className="text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="pekerjaan_ayah" className="text-xs font-semibold">Pekerjaan Ayah</Label>
                  <Input
                    id="pekerjaan_ayah"
                    value={formDataSiswa.pekerjaan_ayah}
                    onChange={(e) => setFormDataSiswa({ ...formDataSiswa, pekerjaan_ayah: e.target.value })}
                    disabled={isSaving}
                    placeholder="Pekerjaan ayah"
                    className="text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="pekerjaan_ibu" className="text-xs font-semibold">Pekerjaan Ibu</Label>
                  <Input
                    id="pekerjaan_ibu"
                    value={formDataSiswa.pekerjaan_ibu}
                    onChange={(e) => setFormDataSiswa({ ...formDataSiswa, pekerjaan_ibu: e.target.value })}
                    disabled={isSaving}
                    placeholder="Pekerjaan ibu"
                    className="text-xs"
                  />
                </div>
              </div>
            </div>

            <Separator />

            {/* Section: Data Pelengkap */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold">Data Pelengkap Riwayat</h3>
              <div className="grid gap-x-3 gap-y-2 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="status_dalam_kel" className="text-xs font-semibold">Status Dalam Keluarga</Label>
                  <Select
                    value={formDataPelengkap.status_dalam_kel}
                    onValueChange={(value) => setFormDataPelengkap({ ...formDataPelengkap, status_dalam_kel: value })}
                    disabled={isSaving}
                  >
                    <SelectTrigger id="status_dalam_kel" className="text-xs" aria-label="Status dalam keluarga">
                      <SelectValue placeholder="Pilih status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Anak Kandung" className="text-xs">Anak Kandung</SelectItem>
                      <SelectItem value="Anak Angkat" className="text-xs">Anak Angkat</SelectItem>
                      <SelectItem value="Anak Tiri" className="text-xs">Anak Tiri</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="anak_ke" className="text-xs font-semibold">Anak Ke</Label>
                  <Input
                    id="anak_ke"
                    type="number"
                    value={formDataPelengkap.anak_ke}
                    onChange={(e) => setFormDataPelengkap({ ...formDataPelengkap, anak_ke: e.target.value })}
                    disabled={isSaving}
                    className="text-xs tabular-nums"
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="sekolah_asal" className="text-xs font-semibold">Sekolah Asal</Label>
                  <Input
                    id="sekolah_asal"
                    value={formDataPelengkap.sekolah_asal}
                    onChange={(e) => setFormDataPelengkap({ ...formDataPelengkap, sekolah_asal: e.target.value })}
                    disabled={isSaving}
                    placeholder="SMP atau MTs asal"
                    className="text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="diterima_kelas" className="text-xs font-semibold">Diterima di Kelas</Label>
                  <Input
                    id="diterima_kelas"
                    value={formDataPelengkap.diterima_kelas}
                    onChange={(e) => setFormDataPelengkap({ ...formDataPelengkap, diterima_kelas: e.target.value })}
                    disabled={isSaving}
                    placeholder="X, XI, atau XII"
                    className="text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="telepon_ortu" className="text-xs font-semibold">Telepon Orang Tua</Label>
                  <Input
                    id="telepon_ortu"
                    value={formDataPelengkap.telepon_ortu}
                    onChange={(e) => setFormDataPelengkap({ ...formDataPelengkap, telepon_ortu: e.target.value })}
                    disabled={isSaving}
                    placeholder="08..."
                    className="text-xs"
                  />
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <Label htmlFor="alamat_ortu" className="text-xs font-semibold">Alamat Orang Tua</Label>
                  <Input
                    id="alamat_ortu"
                    value={formDataPelengkap.alamat_ortu}
                    onChange={(e) => setFormDataPelengkap({ ...formDataPelengkap, alamat_ortu: e.target.value })}
                    disabled={isSaving}
                    placeholder="Alamat sesuai domisili orang tua"
                    className="text-xs"
                  />
                </div>
              </div>
            </div>

            {modalError && (
              <Alert variant="destructive">
                <AlertDescription className="text-xs">{modalError}</AlertDescription>
              </Alert>
            )}
          </div>

          <SheetFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsModalOpen(false)}
              disabled={isSaving}
            >
              Batal
            </Button>
            <Button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Menyimpan...
                </>
              ) : (
                'Simpan perubahan'
              )}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}
