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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { PTK } from '@/lib/db';
import {
  Users,
  Pencil,
  Loader2,
  UserCheck,
  GraduationCap,
  Search,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
} from 'lucide-react';
import { toast } from 'sonner';

export default function DataGuruPage() {
  const [guruList, setGuruList] = useState<PTK[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Search state
  const [searchQuery, setSearchQuery] = useState('');

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [modalError, setModalError] = useState('');
  const [selectedGuru, setSelectedGuru] = useState<PTK | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    nama: '',
    gelar_depan: '',
    gelar_belakang: '',
  });

  // Filter guru based on search
  const filteredGuru = guruList.filter((guru) =>
    guru.nama.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Calculate pagination
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredGuru.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredGuru.length / itemsPerPage);

  const paginate = (pageNumber: number) => setCurrentPage(pageNumber);
  const nextPage = () => setCurrentPage(prev => Math.min(prev + 1, totalPages));
  const prevPage = () => setCurrentPage(prev => Math.max(prev - 1, 1));

  useEffect(() => {
    fetchGuru();
  }, []);

  // Reset to page 1 when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  const fetchGuru = async () => {
    try {
      const response = await fetch('/api/guru');
      const data = await response.json();

      if (!response.ok || data.error) {
        setError(data.error || 'Gagal mengambil data guru');
        return;
      }

      setGuruList(data.guru);
    } catch (err) {
      setError('Terjadi kesalahan saat mengambil data');
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = (guru: PTK) => {
    setSelectedGuru(guru);
    setFormData({
      nama: guru.nama || '',
      gelar_depan: guru.gelar_depan || '',
      gelar_belakang: guru.gelar_belakang || '',
    });
    setModalError('');
    setIsModalOpen(true);
  };

  const handleSaveGuru = async () => {
    if (!selectedGuru) return;

    const trimmedNama = formData.nama.trim();
    if (!trimmedNama) {
      const errorMessage = 'Nama guru tidak boleh kosong';
      setModalError(errorMessage);
      toast.error(errorMessage);
      return;
    }

    setIsSaving(true);
    setModalError('');

    try {
      const response = await fetch('/api/guru', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ptk_id: selectedGuru.ptk_id,
          nama: trimmedNama,
          gelar_depan: formData.gelar_depan.trim(),
          gelar_belakang: formData.gelar_belakang.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        const errorMessage = data.error || 'Gagal mengupdate data';
        setModalError(errorMessage);
        toast.error(errorMessage);
        return;
      }

      setGuruList(prev => prev.map(g =>
        g.ptk_id === selectedGuru.ptk_id
          ? {
              ...g,
              nama: trimmedNama,
              gelar_depan: formData.gelar_depan,
              gelar_belakang: formData.gelar_belakang,
            }
          : g
      ));

      setIsModalOpen(false);

      const displayName = `${formData.gelar_depan} ${trimmedNama} ${formData.gelar_belakang}`.trim().replace(/\s+/g, ' ');
      toast.success('Data guru berhasil diupdate', {
        description: displayName,
      });
    } catch (err) {
      const errorMessage = 'Terjadi kesalahan saat menyimpan data';
      setModalError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsSaving(false);
    }
  };

  const getJenisPTKLabel = (jenisPtkId: string) => {
    const mapping: { [key: string]: string } = {
      '91': 'Kepala Sekolah',
      '92': 'Guru',
      '93': 'Guru BK',
      '94': 'Tenaga Administrasi',
    };
    return mapping[jenisPtkId] || `Kode ${jenisPtkId}`;
  };

  // Stats computed from guru data
  const totalGuru = guruList.length;
  const guruPria = guruList.filter(g => g.jenis_kelamin === 'L').length;
  const guruWanita = guruList.filter(g => g.jenis_kelamin === 'P').length;

  const statisticsCards = [
    {
      title: 'Total PTK',
      value: loading ? null : totalGuru,
      description: 'Pendidik dan tenaga kependidikan',
      icon: Users,
    },
    {
      title: 'Guru Laki-laki',
      value: loading ? null : guruPria,
      description: `${totalGuru > 0 ? ((guruPria / totalGuru) * 100).toFixed(0) : 0}% dari total`,
      icon: UserCheck,
    },
    {
      title: 'Guru Perempuan',
      value: loading ? null : guruWanita,
      description: `${totalGuru > 0 ? ((guruWanita / totalGuru) * 100).toFixed(0) : 0}% dari total`,
      icon: GraduationCap,
    },
  ];

  if (loading) {
    return (
      <div className="space-y-3 pb-4">
        <Skeleton className="h-6 w-56" />
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="h-20 rounded-md" />
          ))}
        </div>
        <Skeleton className="h-96 w-full rounded-md" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-3 pb-4">
        <h1 className="text-xl font-semibold">Data Pendidik dan Tenaga Kependidikan</h1>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-3">
          <AlertCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
          <span className="text-xs text-destructive">{error}</span>
          <button
            type="button"
            onClick={() => { setError(''); setLoading(true); fetchGuru(); }}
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
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-semibold">Data Pendidik dan Tenaga Kependidikan</h1>
      </div>

      {/* Statistics Cards */}
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {statisticsCards.map((stat) => (
          <div
            key={stat.title}
            className="rounded-md border border-foreground/30 bg-card px-3 py-2.5"
          >
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-medium text-foreground/80">{stat.title}</p>
              <stat.icon className="h-3.5 w-3.5 text-foreground/80" aria-hidden="true" />
            </div>
            {stat.value === null ? (
              <div className="mt-1 h-5 w-10 animate-pulse rounded-sm bg-muted" />
            ) : (
              <p className="mt-0.5 text-lg font-semibold tabular-nums leading-tight">
                {stat.value.toLocaleString('id-ID')}
              </p>
            )}
            <p className="text-[11px] text-foreground/80">{stat.description}</p>
          </div>
        ))}
      </div>

      {/* Daftar Guru Table */}
      <div className="rounded-md border border-foreground/30 bg-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-foreground/30 bg-table-header px-3 py-2 text-table-header-foreground">
          <div className="flex items-center gap-2">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Daftar Guru dan Tenaga Kependidikan</h2>
          </div>
          <p className="text-[11px] font-medium tabular-nums">
            {filteredGuru.length === 0 ? '0' : `${indexOfFirstItem + 1} - ${Math.min(indexOfLastItem, filteredGuru.length)}`} dari {filteredGuru.length}
          </p>
        </div>
        <div className="p-3">
          <div className="relative mb-3 max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground/80" aria-hidden="true" />
            <Input
              placeholder="Cari nama guru..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Cari nama guru"
              className="pl-8 text-xs"
            />
          </div>

          <div className="rounded-md border border-foreground/25 overflow-hidden">
            <Table className="[&_tr]:border-foreground/25">
              <TableHeader className="bg-table-header [&_th]:text-table-header-foreground">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-[44px] text-center">No</TableHead>
                  <TableHead>Nama PTK</TableHead>
                  <TableHead>NIP</TableHead>
                  <TableHead>NUPTK</TableHead>
                  <TableHead className="text-center">JK</TableHead>
                  <TableHead>Jenis PTK</TableHead>
                  <TableHead className="text-right pr-3">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {currentItems.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-32 text-center text-xs font-medium text-foreground/80">
                      {searchQuery
                        ? `Tidak ada guru yang cocok dengan pencarian "${searchQuery}". Hapus kata kunci untuk melihat semua.`
                        : 'Belum ada data guru. Jalankan sinkronisasi dari e-Rapor lalu muat ulang.'}
                    </TableCell>
                  </TableRow>
                ) : (
                  currentItems.map((guru, index) => (
                    <TableRow key={guru.ptk_id} className="hover:bg-muted/50">
                      <TableCell className="py-1.5 text-center tabular-nums text-foreground/80">{indexOfFirstItem + index + 1}</TableCell>
                      <TableCell className="py-1.5">
                        <div className="text-xs font-medium">
                          {guru.gelar_depan && <span className="font-normal text-foreground/80 mr-1">{guru.gelar_depan}</span>}
                          {guru.nama}
                          {guru.gelar_belakang && <span className="font-normal text-foreground/80 ml-1">, {guru.gelar_belakang}</span>}
                        </div>
                      </TableCell>
                      <TableCell className="py-1.5 text-[11px] font-mono tabular-nums text-foreground/80">{guru.nip || '-'}</TableCell>
                      <TableCell className="py-1.5 text-[11px] font-mono tabular-nums text-foreground/80">{guru.nuptk || '-'}</TableCell>
                      <TableCell className="py-1.5 text-center text-[11px] text-foreground/80">{guru.jenis_kelamin}</TableCell>
                      <TableCell className="py-1.5 text-[11px] text-foreground/80">{getJenisPTKLabel(guru.jenis_ptk_id)}</TableCell>
                      <TableCell className="py-1.5 text-right pr-3">
                        <Button
                          onClick={() => handleEditClick(guru)}
                          size="sm"
                          aria-label={`Edit data ${guru.nama}`}
                          title="Edit data"
                          className="h-8 w-8 p-0 [@media(pointer:coarse)]:[@media(pointer:coarse)]:w-11"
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
                Menampilkan {indexOfFirstItem + 1} - {Math.min(indexOfLastItem, filteredGuru.length)} dari {filteredGuru.length} data
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={prevPage}
                  disabled={currentPage === 1}
                  aria-label="Halaman sebelumnya"
                  title="Halaman sebelumnya"
                  className="h-8 w-8 p-0 [@media(pointer:coarse)]:[@media(pointer:coarse)]:w-11"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </Button>

                <div className="flex gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                    if (
                      page === 1 ||
                      page === totalPages ||
                      (page >= currentPage - 1 && page <= currentPage + 1)
                    ) {
                      const isCurrent = currentPage === page;
                      return (
                        <Button
                          key={page}
                          variant={isCurrent ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => paginate(page)}
                          aria-current={isCurrent ? 'page' : undefined}
                          aria-label={`Halaman ${page}`}
                          className="h-8 w-8 p-0 text-[11px] tabular-nums [@media(pointer:coarse)]:[@media(pointer:coarse)]:w-11"
                        >
                          {page}
                        </Button>
                      );
                    } else if (page === currentPage - 2 || page === currentPage + 2) {
                      return <span key={page} className="px-1 text-xs text-foreground/80">...</span>;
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
                  className="h-8 w-8 p-0 [@media(pointer:coarse)]:[@media(pointer:coarse)]:w-11"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Edit Guru Modal (nama + gelar) */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit Data Guru</DialogTitle>
            <DialogDescription>
              Perbarui nama dan gelar guru, lalu klik Simpan.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 px-4 py-3">
            <div className="space-y-1.5">
              <Label htmlFor="nama">Nama Guru<span className="text-destructive"> *</span></Label>
              <Input
                id="nama"
                placeholder="Contoh: Budi Santoso"
                value={formData.nama}
                onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                disabled={isSaving}
                required
              />
              <p className="text-xs text-foreground/80">
                Nama lengkap tanpa gelar
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="gelar_depan">Gelar Depan</Label>
              <Input
                id="gelar_depan"
                placeholder="Contoh: Dr., Drs., Prof."
                value={formData.gelar_depan}
                onChange={(e) => setFormData({ ...formData, gelar_depan: e.target.value })}
                disabled={isSaving}
              />
              <p className="text-xs text-foreground/80">
                Gelar akademik yang ditempatkan di depan nama
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="gelar_belakang">Gelar Belakang</Label>
              <Input
                id="gelar_belakang"
                placeholder="Contoh: S.Pd., M.Pd., S.Si."
                value={formData.gelar_belakang}
                onChange={(e) => setFormData({ ...formData, gelar_belakang: e.target.value })}
                disabled={isSaving}
              />
              <p className="text-xs text-foreground/80">
                Gelar akademik yang ditempatkan di belakang nama
              </p>
            </div>

            {modalError && (
              <Alert variant="destructive">
                <AlertDescription>{modalError}</AlertDescription>
              </Alert>
            )}
          </div>

          <DialogFooter>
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
              onClick={handleSaveGuru}
              disabled={isSaving}
            >
              {isSaving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Menyimpan...
                </>
              ) : (
                'Simpan'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
