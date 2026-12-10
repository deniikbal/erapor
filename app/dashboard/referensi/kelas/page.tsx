'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import type { Kelas } from '@/lib/db';
import {
  School,
  Users,
  Loader2,
  BookOpen,
  BookMarked,
  GraduationCap,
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
      <div className="flex items-center justify-between px-2 py-4">
        <div className="text-xs text-muted-foreground">
          Menampilkan {indexOfFirstItem + 1} - {indexOfLastItem} dari {totalItems} data
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentPage(Math.max(currentPage - 1, 1))}
            disabled={currentPage === 1}
            className="h-8 text-xs"
          >
            Prev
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
                    onClick={() => setCurrentPage(page)}
                    className={`h-8 w-8 p-0 text-xs ${currentPage === page ? "bg-primary hover:bg-primary/90" : ""}`}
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
            onClick={() => setCurrentPage(Math.min(currentPage + 1, totalPages))}
            disabled={currentPage === totalPages}
            className="h-8 text-xs"
          >
            Next
          </Button>
        </div>
      </div>
    );
  };

  const renderKelasTable = (kelas: Kelas[], currentPage: number, setCurrentPage: (page: number) => void) => {
    const { items, totalPages, indexOfFirstItem, indexOfLastItem } = getPaginatedData(kelas, currentPage);

    return (
      <>
        <div className="rounded-sm border border-border overflow-hidden">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-[50px] text-center">No</TableHead>
                <TableHead>Nama Kelas</TableHead>
                <TableHead className="text-center">Jenis Rombel</TableHead>
                <TableHead className="text-center">Tingkat</TableHead>
                <TableHead>Wali Kelas</TableHead>
                <TableHead className="text-center">Siswa</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center text-muted-foreground text-xs">
                    Tidak ada data kelas
                  </TableCell>
                </TableRow>
              ) : (
                items.map((item, index) => (
                  <TableRow key={item.rombongan_belajar_id} className="hover:bg-muted/50">
                    <TableCell className="text-center font-bold text-muted-foreground text-[11px] ">{indexOfFirstItem + index + 1}</TableCell>
                    <TableCell className=" text-xs font-medium">{item.nm_kelas}</TableCell>
                    <TableCell className="text-center  text-[11px] text-muted-foreground">{item.jenis_rombel}</TableCell>
                    <TableCell className="text-center  text-[11px] text-muted-foreground">{item.tingkat_pendidikan_id || '-'}</TableCell>
                    <TableCell className=" text-xs text-foreground">{item.nama_wali_kelas || '-'}</TableCell>
                    <TableCell className="text-center ">
                      <span className="text-[11px] text-muted-foreground">
                        {item.jumlah_siswa || 0}
                      </span>
                    </TableCell>
                    <TableCell className="text-right py-1 pr-3">
                      <Button
                        onClick={() => handleAnggotaClick(item)}
                        size="sm"
                        className="h-7 px-3 bg-primary hover:bg-primary/90 text-foreground text-[11px] shadow-sm"
                      >
                        <Users className="h-3 w-3 mr-1.5" />
                        Anggota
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
      lightBg: 'bg-blue-50',
      textColor: 'text-foreground',
    },
    {
      title: 'Kelas Reguler',
      value: loading ? null : totalReguler,
      description: 'Rombel reguler (1 & 9)',
      icon: BookOpen,
      lightBg: 'bg-indigo-50',
      textColor: 'text-indigo-700',
    },
    {
      title: 'Kelas Pilihan',
      value: loading ? null : totalPilihan,
      description: 'Rombel pilihan (16)',
      icon: BookMarked,
      lightBg: 'bg-emerald-50',
      textColor: 'text-emerald-700',
    },
  ];

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-6 w-full rounded-md" />
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="h-32 rounded-md" />
          ))}
        </div>
        <Skeleton className="h-64 w-full rounded-md" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Data Kelas</h1>
          <p className="text-muted-foreground">Kelola data kelas dan rombongan belajar</p>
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
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Referensi Kelas</p>
          <h1 className="text-base font-semibold">Data Kelas &amp; Rombongan Belajar</h1>
        </div>
        <div className="flex items-center gap-1.5 rounded-md border bg-card px-3 py-1.5">
          <School className="h-3.5 w-3.5 text-muted-foreground" />
          <p className="text-xs text-muted-foreground">Total Kelas</p>
          <p className="text-xs font-semibold tabular-nums">{totalKelas}</p>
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

      {/* Daftar Kelas Table */}
      <Card className="overflow-hidden">
        <CardHeader className="border-b bg-muted/50 px-3 py-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <School className="h-4 w-4 text-foreground" />
              <CardTitle className="text-xs font-medium">
                Daftar Kelas
              </CardTitle>
            </div>
            <CardDescription className="text-[11px]">
              TOTAL: {totalKelas} | Reguler: {totalReguler} | Pilihan: {totalPilihan} | Ekskul: {totalEkskul}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="p-3">
          <Tabs defaultValue="reguler" className="w-full">
            <TabsList className="grid w-full grid-cols-3 p-1 rounded-md h-8">
              <TabsTrigger value="reguler" className="rounded-sm text-[11px] h-6">Reguler ({totalReguler})</TabsTrigger>
              <TabsTrigger value="pilihan" className="rounded-sm text-[11px] h-6">Pilihan ({totalPilihan})</TabsTrigger>
              <TabsTrigger value="ekskul" className="rounded-sm text-[11px] h-6">Ekskul ({totalEkskul})</TabsTrigger>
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
        </CardContent>
      </Card>

      {/* Modal Anggota Kelas */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[700px] p-0 overflow-hidden border-none shadow-2xl">
          <DialogHeader className="py-3 px-6 bg-primary text-foreground">
            <DialogTitle className="text-foreground text-base">Anggota Kelas</DialogTitle>
            <DialogDescription className="text-blue-100 text-[11px]">
               Daftar siswa terdaftar di kelas <span className="font-semibold text-foreground">{selectedKelas?.nm_kelas}</span>
            </DialogDescription>
          </DialogHeader>

          <div className="p-0">
          {loadingAnggota ? (
            <div className="flex flex-col items-center justify-center py-12 gap-2">
              <Loader2 className="h-8 w-8 animate-spin text-foreground" />
              <p className="text-[11px] text-muted-foreground uppercase">Mengambil data...</p>
            </div>
          ) : (
            <div className="max-h-[70vh] overflow-y-auto custom-scrollbar">
              <Table>
                <TableHeader className="bg-muted/50 sticky top-0 z-10">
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
                      <TableCell colSpan={5} className="text-center py-10 text-[11px] text-muted-foreground italic">
                        Tidak ada siswa di kelas ini
                      </TableCell>
                    </TableRow>
                  ) : (
                    anggotaList.map((siswa, index) => (
                      <TableRow key={siswa.peserta_didik_id} className="hover:bg-muted/50 transition-colors border-b-slate-100">
                        <TableCell className="py-1.5 pl-4 text-center text-xs font-medium text-muted-foreground border-r">{index + 1}</TableCell>
                        <TableCell className="py-1.5 text-[11px] text-foreground border-r">{siswa.nm_siswa}</TableCell>
                        <TableCell className="py-1.5 text-xs font-medium text-muted-foreground border-r">{siswa.nisn || '-'}</TableCell>
                        <TableCell className="py-1.5 text-[11px] text-muted-foreground border-r">{siswa.nm_kelas}</TableCell>
                        <TableCell className="py-1.5 text-right pr-3">
                          <Button
                            onClick={() => handleDeleteAnggota(siswa)}
                            size="sm"
                            variant="ghost"
                            className="h-6 px-2 text-[11px] font-semibold text-rose-500 hover:bg-rose-50 hover:text-rose-600 transition-all uppercase"
                            disabled={deletingId === siswa.anggota_rombel_id}
                          >
                            {deletingId === siswa.anggota_rombel_id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              'Hapus'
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
