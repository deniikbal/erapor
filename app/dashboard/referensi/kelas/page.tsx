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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import type { Kelas } from '@/lib/db';
import {
  School,
  Users,
  Loader2,
  BookOpen,
  BookMarked,
  ChevronLeft,
  ChevronRight,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import { toast } from 'sonner';

interface SiswaAnggota {
  peserta_didik_id: string;
  nisn: string | null;
  nm_siswa: string;
  nm_kelas: string;
  anggota_rombel_id: string;
}

export default function DataKelasPage() {
  const [kelasList, setKelasList] = useState<Kelas[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Pagination for each tab
  const [currentPageReguler, setCurrentPageReguler] = useState(1);
  const [currentPagePilihan, setCurrentPagePilihan] = useState(1);
  const [currentPageEkskul, setCurrentPageEkskul] = useState(1);
  const [itemsPerPage] = useState(10);

  // Modal Anggota
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loadingAnggota, setLoadingAnggota] = useState(false);
  const [selectedKelas, setSelectedKelas] = useState<Kelas | null>(null);
  const [anggotaList, setAnggotaList] = useState<SiswaAnggota[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    fetchKelas();
  }, []);

  const fetchKelas = async () => {
    try {
      const response = await fetch('/api/kelas');
      const data = await response.json();

      if (!response.ok || data.error) {
        setError(data.error || 'Gagal mengambil data kelas');
        return;
      }

      setKelasList(data.kelas || []);
    } catch (err) {
      setError('Gagal mengambil data kelas');
    } finally {
      setLoading(false);
    }
  };

  const fetchAnggota = async (rombongan_belajar_id: string) => {
    setLoadingAnggota(true);
    try {
      const response = await fetch(`/api/kelas/${rombongan_belajar_id}/anggota`);
      const data = await response.json();

      if (!response.ok || data.error) {
        toast.error(data.error || 'Gagal mengambil data anggota kelas');
        return;
      }

      setAnggotaList(data.siswa || []);
    } catch (err) {
      toast.error('Gagal mengambil data anggota kelas');
    } finally {
      setLoadingAnggota(false);
    }
  };

  const handleAnggotaClick = async (kelas: Kelas) => {
    setSelectedKelas(kelas);
    setIsModalOpen(true);
    setAnggotaList([]);
    fetchAnggota(kelas.rombongan_belajar_id);
  };

  const handleDeleteAnggota = async (anggota: SiswaAnggota) => {
    if (!confirm(`Hapus ${anggota.nm_siswa} dari kelas ${anggota.nm_kelas}?`)) {
      return;
    }

    setDeletingId(anggota.anggota_rombel_id);
    try {
      const response = await fetch(`/api/kelas/anggota/${anggota.anggota_rombel_id}`, {
        method: 'DELETE',
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        toast.error(data.error || 'Gagal menghapus anggota kelas');
        return;
      }

      toast.success('Siswa berhasil dihapus dari kelas');

      if (selectedKelas) {
        fetchAnggota(selectedKelas.rombongan_belajar_id);
        fetchKelas();
      }
    } catch (err) {
      toast.error('Gagal menghapus anggota kelas');
    } finally {
      setDeletingId(null);
    }
  };

  // Filter kelas by jenis_rombel
  const kelasReguler = kelasList.filter(k => {
    const jenis = Number(k.jenis_rombel);
    return jenis === 1 || jenis === 9;
  });
  const kelasPilihan = kelasList.filter(k => Number(k.jenis_rombel) === 16);
  const kelasEkskul = kelasList.filter(k => Number(k.jenis_rombel) === 51);

  // Pagination helpers
  const getPaginatedData = (data: Kelas[], currentPage: number) => {
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    return {
      items: data.slice(indexOfFirstItem, indexOfLastItem),
      totalPages: Math.ceil(data.length / itemsPerPage),
      indexOfFirstItem,
      indexOfLastItem: Math.min(indexOfLastItem, data.length),
    };
  };

  const renderPagination = (totalPages: number, currentPage: number, setCurrentPage: (page: number) => void, totalItems: number, indexOfFirstItem: number, indexOfLastItem: number) => {
    if (totalPages <= 1) return null;

    return (
      <div className="flex flex-wrap items-center justify-between gap-2 pt-3">
        <div className="text-xs font-medium text-foreground/80">
          Menampilkan {indexOfFirstItem + 1} - {indexOfLastItem} dari {totalItems} data
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentPage(Math.max(currentPage - 1, 1))}
            disabled={currentPage === 1}
            aria-label="Halaman sebelumnya"
            title="Halaman sebelumnya"
            className="p-0"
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
                    onClick={() => setCurrentPage(page)}
                    aria-current={isCurrent ? 'page' : undefined}
                    aria-label={`Halaman ${page}`}
                    className="w-8 p-0 text-[11px] tabular-nums"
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
            onClick={() => setCurrentPage(Math.min(currentPage + 1, totalPages))}
            disabled={currentPage === totalPages}
            aria-label="Halaman berikutnya"
            title="Halaman berikutnya"
            className="p-0"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    );
  };

  const renderKelasTable = (kelas: Kelas[], currentPage: number, setCurrentPage: (page: number) => void) => {
    const { items, totalPages, indexOfFirstItem, indexOfLastItem } = getPaginatedData(kelas, currentPage);

    return (
      <>
        <div className="rounded-md border border-foreground/25 overflow-hidden">
          <Table className="[&_tr]:border-foreground/25">
            <TableHeader className="bg-table-header [&_th]:text-table-header-foreground">
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-[50px] text-center">No</TableHead>
                <TableHead>Nama Kelas</TableHead>
                <TableHead className="text-center">Jenis Rombel</TableHead>
                <TableHead className="text-center">Tingkat</TableHead>
                <TableHead>Wali Kelas</TableHead>
                <TableHead className="text-center">Siswa</TableHead>
                <TableHead className="text-right pr-3">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center text-xs font-medium text-foreground/80">
                    Belum ada data kelas. Jalankan sinkronisasi dari e-Rapor lalu muat ulang.
                  </TableCell>
                </TableRow>
              ) : (
                items.map((item, index) => (
                  <TableRow key={item.rombongan_belajar_id} className="hover:bg-muted/50">
                    <TableCell className="py-1.5 text-center tabular-nums text-foreground/80 text-[11px]">{indexOfFirstItem + index + 1}</TableCell>
                    <TableCell className="py-1.5 text-xs font-medium">{item.nm_kelas}</TableCell>
                    <TableCell className="py-1.5 text-center text-[11px] text-foreground/80">{item.jenis_rombel}</TableCell>
                    <TableCell className="py-1.5 text-center text-[11px] tabular-nums text-foreground/80">{item.tingkat_pendidikan_id || '-'}</TableCell>
                    <TableCell className="py-1.5 text-xs text-foreground">{item.nama_wali_kelas || '-'}</TableCell>
                    <TableCell className="py-1.5 text-center text-[11px] tabular-nums text-foreground/80">{item.jumlah_siswa || 0}</TableCell>
                    <TableCell className="py-1.5 text-right pr-3">
                      <Button
                        onClick={() => handleAnggotaClick(item)}
                        size="sm"
                        aria-label={`Lihat anggota kelas ${item.nm_kelas}`}
                        title="Lihat anggota"
                        className="h-8 w-8 p-0 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"
                      >
                        <Users className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        {renderPagination(totalPages, currentPage, setCurrentPage, kelas.length, indexOfFirstItem, indexOfLastItem)}
      </>
    );
  };

  // Stats
  const totalKelas = kelasList.length;
  const totalReguler = kelasReguler.length;
  const totalPilihan = kelasPilihan.length;
  const totalEkskul = kelasEkskul.length;

  const statisticsCards = [
    {
      title: 'Total Kelas',
      value: loading ? null : totalKelas,
      description: 'Rombongan belajar aktif',
      icon: School,
      lightBg: 'bg-muted',
      textColor: 'text-foreground',
    },
    {
      title: 'Kelas Reguler',
      value: loading ? null : totalReguler,
      description: 'Rombel reguler (1 & 9)',
      icon: BookOpen,
      lightBg: 'bg-muted',
      textColor: 'text-primary',
    },
    {
      title: 'Kelas Pilihan',
      value: loading ? null : totalPilihan,
      description: 'Rombel pilihan (16)',
      icon: BookMarked,
      lightBg: 'bg-muted',
      textColor: 'text-primary',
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
        <Skeleton className="h-64 w-full rounded-md" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-3 pb-4">
        <h1 className="text-xl font-semibold">Data Kelas dan Rombongan Belajar</h1>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-3">
          <AlertCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
          <span className="text-xs text-destructive">{error}</span>
          <button
            type="button"
            onClick={() => { setError(''); setLoading(true); fetchKelas(); }}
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
        <h1 className="text-xl font-semibold">Data Kelas dan Rombongan Belajar</h1>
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

      {/* Daftar Kelas Table */}
      <div className="rounded-md border border-foreground/30 bg-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-foreground/30 bg-table-header px-3 py-2 text-table-header-foreground">
          <div className="flex items-center gap-2">
            <School className="h-3.5 w-3.5" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Daftar Kelas</h2>
          </div>
          <p className="text-[11px] font-medium tabular-nums">
            Total {totalKelas} • Reguler {totalReguler} • Pilihan {totalPilihan} • Ekskul {totalEkskul}
          </p>
        </div>
        <div className="p-3">
          <Tabs defaultValue="reguler" className="w-full">
            <TabsList className="grid w-full grid-cols-3 rounded-md bg-muted p-1 h-auto">
              <TabsTrigger value="reguler" className="rounded-sm text-[11px] py-1.5">Reguler ({totalReguler})</TabsTrigger>
              <TabsTrigger value="pilihan" className="rounded-sm text-[11px] py-1.5">Pilihan ({totalPilihan})</TabsTrigger>
              <TabsTrigger value="ekskul" className="rounded-sm text-[11px] py-1.5">Ekskul ({totalEkskul})</TabsTrigger>
            </TabsList>

            <TabsContent value="reguler" className="mt-4">
              {renderKelasTable(kelasReguler, currentPageReguler, setCurrentPageReguler)}
            </TabsContent>

            <TabsContent value="pilihan" className="mt-4">
              {renderKelasTable(kelasPilihan, currentPagePilihan, setCurrentPagePilihan)}
            </TabsContent>

            <TabsContent value="ekskul" className="mt-4">
              {renderKelasTable(kelasEkskul, currentPageEkskul, setCurrentPageEkskul)}
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Modal Anggota Kelas */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[700px]">
          <DialogHeader>
            <DialogTitle>Anggota Kelas</DialogTitle>
            <DialogDescription>
              Daftar siswa terdaftar di kelas <span className="font-semibold">{selectedKelas?.nm_kelas}</span>
            </DialogDescription>
          </DialogHeader>

          <div className="max-h-[70vh] overflow-y-auto px-4 py-3">
          {loadingAnggota ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12">
              <Loader2 className="h-6 w-6 animate-spin text-foreground/80" aria-hidden="true" />
              <p className="text-[11px] font-medium text-foreground/80">Memuat anggota kelas...</p>
            </div>
          ) : (
            <div className="rounded-md border border-foreground/25 overflow-hidden">
              <Table className="[&_tr]:border-foreground/25">
                <TableHeader className="sticky top-0 z-10 bg-table-header [&_th]:text-table-header-foreground">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-[50px] text-center">No</TableHead>
                    <TableHead>Nama Siswa</TableHead>
                    <TableHead>NISN</TableHead>
                    <TableHead>Rombel</TableHead>
                    <TableHead className="text-right pr-3">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {anggotaList.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="py-10 text-center text-[11px] font-medium text-foreground/80">
                        Belum ada siswa di kelas ini.
                      </TableCell>
                    </TableRow>
                  ) : (
                    anggotaList.map((siswa, index) => (
                      <TableRow key={siswa.peserta_didik_id} className="hover:bg-muted/50">
                        <TableCell className="py-1.5 text-center text-[11px] tabular-nums text-foreground/80">{index + 1}</TableCell>
                        <TableCell className="py-1.5 text-[11px] font-medium text-foreground">{siswa.nm_siswa}</TableCell>
                        <TableCell className="py-1.5 text-[11px] font-mono tabular-nums text-foreground/80">{siswa.nisn || '-'}</TableCell>
                        <TableCell className="py-1.5 text-[11px] text-foreground/80">{siswa.nm_kelas}</TableCell>
                        <TableCell className="py-1.5 text-right pr-3">
                          <Button
                            onClick={() => handleDeleteAnggota(siswa)}
                            size="sm"
                            variant="ghost"
                            aria-label={`Hapus ${siswa.nm_siswa} dari kelas ${siswa.nm_kelas}`}
                            title="Hapus dari kelas"
                            className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10 hover:text-destructive [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"
                            disabled={deletingId === siswa.anggota_rombel_id}
                          >
                            {deletingId === siswa.anggota_rombel_id ? (
                              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                            ) : (
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            )}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
