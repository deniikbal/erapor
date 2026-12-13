'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import type { PTK } from '@/lib/db';
import {
  Users,
  Pencil,
  Loader2,
  UserCheck,
  GraduationCap,
  Search,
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
      title: 'Total Guru',
      value: loading ? null : totalGuru,
      description: 'Pendidik & tenaga kependidikan',
      icon: Users,
      lightBg: 'text-foreground',
    },
    {
      title: 'Guru Laki-laki',
      value: loading ? null : guruPria,
      description: `${totalGuru > 0 ? ((guruPria / totalGuru) * 100).toFixed(0) : 0}% dari total`,
      icon: UserCheck,
      lightBg: 'text-foreground',
    },
    {
      title: 'Guru Perempuan',
      value: loading ? null : guruWanita,
      description: `${totalGuru > 0 ? ((guruWanita / totalGuru) * 100).toFixed(0) : 0}% dari total`,
      icon: GraduationCap,
      lightBg: 'text-foreground',
    },
  ];

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32 w-full rounded-xl" />
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Data Guru</h1>
          <p className="text-muted-foreground">Kelola data pendidik dan tenaga kependidikan</p>
        </div>
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-3 pb-4">

      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] tracking-wide text-muted-foreground">Manajemen Guru</p>
          <h1 className="text-base font-semibold">Data Pendidik &amp; Tenaga Kependidikan</h1>
        </div>
        <div className="flex items-center gap-1.5 rounded-md border bg-card px-3 py-1.5">
          <Users className="h-3.5 w-3.5 text-muted-foreground" />
          <p className="text-xs text-muted-foreground">Total PTK</p>
          <p className="text-xs font-semibold tabular-nums">{totalGuru}</p>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {statisticsCards.map((stat) => (
          <div
            key={stat.title}
            className="rounded-md border bg-card px-3 py-2.5"
          >
            <div className="flex items-center justify-between">
              <p className="text-[11px] text-muted-foreground">{stat.title}</p>
              <stat.icon className="h-3.5 w-3.5 text-muted-foreground" />
            </div>
            {stat.value === null ? (
              <div className="mt-1 h-5 w-10 animate-pulse rounded-sm bg-muted" />
            ) : (
              <p className="mt-0.5 text-lg font-semibold tabular-nums leading-tight">
                {stat.value.toLocaleString('id-ID')}
              </p>
            )}
            <p className="text-[11px] text-muted-foreground">{stat.description}</p>
          </div>
        ))}
      </div>

      {/* Daftar Guru Table */}
      <Card className="overflow-hidden">
        <CardHeader className="border-b bg-muted/50 px-3 py-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="h-3.5 w-3.5 text-muted-foreground" />
              <CardTitle className="text-xs font-medium">
                Daftar Guru &amp; Tenaga Kependidikan
              </CardTitle>
            </div>
            <CardDescription className="text-[11px]">
              {indexOfFirstItem + 1} - {Math.min(indexOfLastItem, filteredGuru.length)} dari {filteredGuru.length}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="p-3">
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Cari nama guru..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="max-w-xs pl-8 h-8 text-xs"
            />
          </div>

          <div className="rounded-sm border overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/50">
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
                    <TableCell colSpan={7} className="h-32 text-center text-muted-foreground text-xs">
                      {searchQuery ? 'Tidak ada guru yang cocok dengan pencarian' : 'Tidak ada data guru'}
                    </TableCell>
                  </TableRow>
                ) : (
                  currentItems.map((guru, index) => (
                    <TableRow key={guru.ptk_id} className="hover:bg-muted/50">
                      <TableCell className="text-center tabular-nums text-muted-foreground">{indexOfFirstItem + index + 1}</TableCell>
                      <TableCell>
                        <div className="text-xs font-medium">
                          {guru.gelar_depan && <span className="font-normal text-muted-foreground mr-1">{guru.gelar_depan}</span>}
                          {guru.nama}
                          {guru.gelar_belakang && <span className="font-normal text-muted-foreground ml-1">, {guru.gelar_belakang}</span>}
                        </div>
                      </TableCell>
                      <TableCell className="text-[11px] tabular-nums text-muted-foreground">{guru.nip || '-'}</TableCell>
                      <TableCell className="text-[11px] tabular-nums text-muted-foreground">{guru.nuptk || '-'}</TableCell>
                      <TableCell className="text-center">
                        <span className="text-[11px] text-muted-foreground">{guru.jenis_kelamin}</span>
                      </TableCell>
                      <TableCell className="text-[11px] text-muted-foreground">{getJenisPTKLabel(guru.jenis_ptk_id)}</TableCell>
                      <TableCell className="text-right pr-3">
                        <Button
                          onClick={() => handleEditClick(guru)}
                          size="sm"
                          className="h-11 px-2.5 text-[11px]"
                        >
                          <Pencil className="h-3 w-3 mr-1" />
                          Edit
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
            <div className="flex items-center justify-between pt-3">
              <div className="text-xs text-muted-foreground">
                Menampilkan {indexOfFirstItem + 1} - {Math.min(indexOfLastItem, filteredGuru.length)} dari {filteredGuru.length} data
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={prevPage}
                  disabled={currentPage === 1}
                  className="h-11 text-[11px]"
                >
                  Previous
                </Button>

                <div className="flex gap-1">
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
                          onClick={() => paginate(page)}
                          className="h-11 w-7 p-0 text-[11px]"
                        >
                          {page}
                        </Button>
                      );
                    } else if (page === currentPage - 2 || page === currentPage + 2) {
                      return <span key={page} className="px-1 text-xs text-muted-foreground">...</span>;
                    }
                    return null;
                  })}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={nextPage}
                  disabled={currentPage === totalPages}
                  className="h-11 text-[11px]"
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Guru Modal (nama + gelar) */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit Data Guru</DialogTitle>
            <DialogDescription>
              Update nama dan gelar untuk guru ini
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="nama">Nama Guru<span className="text-destructive"> *</span></Label>
              <Input
                id="nama"
                placeholder="Contoh: Budi Santoso"
                value={formData.nama}
                onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                disabled={isSaving}
                required
              />
              <p className="text-xs text-muted-foreground">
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
              <p className="text-xs text-muted-foreground">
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
              <p className="text-xs text-muted-foreground">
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
