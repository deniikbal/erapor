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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import type { TanggalRapor, Semester } from '@/lib/db';
import { Calendar, Plus, Pencil, Trash2, Loader2, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

export default function DataTanggalRaporPage() {
  const [tanggalRaporList, setTanggalRaporList] = useState<TanggalRapor[]>([]);
  const [semesterList, setSemesterList] = useState<Semester[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingSemester, setLoadingSemester] = useState(true);
  const [error, setError] = useState('');

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [modalError, setModalError] = useState('');
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [selectedItem, setSelectedItem] = useState<TanggalRapor | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Delete confirmation modal state
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<TanggalRapor | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    semester_id: '',
    tanggal: '',
    semester: '',
    tempat_ttd: '',
    tanggal_pelengkap: '',
  });

  useEffect(() => {
    fetchTanggalRapor();
    fetchSemester();
  }, []);

  const fetchSemester = async () => {
    try {
      const response = await fetch('/api/semester');
      const data = await response.json();

      if (!response.ok || data.error) {
        console.error('Failed to fetch semester:', data.error);
        return;
      }

      setSemesterList(data.data || []);
    } catch (err) {
      console.error('Error fetching semester:', err);
    } finally {
      setLoadingSemester(false);
    }
  };

  const fetchTanggalRapor = async () => {
    try {
      const response = await fetch('/api/tanggalrapor');
      const data = await response.json();

      if (!response.ok || data.error) {
        setError(data.error || 'Gagal mengambil data tanggal rapor');
        return;
      }

      setTanggalRaporList(data.data || []);
    } catch (err) {
      setError('Terjadi kesalahan saat mengambil data');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateClick = () => {
    setModalMode('create');
    setSelectedItem(null);
    setFormData({
      semester_id: '',
      tanggal: '',
      semester: '',
      tempat_ttd: '',
      tanggal_pelengkap: '',
    });
    setModalError('');
    setIsModalOpen(true);
  };

  const handleEditClick = (item: TanggalRapor) => {
    setModalMode('edit');
    setSelectedItem(item);
    setFormData({
      semester_id: item.semester_id || '',
      tanggal: item.tanggal ? formatDateForInput(item.tanggal) : '',
      semester: item.semester || '',
      tempat_ttd: item.tempat_ttd || '',
      tanggal_pelengkap: item.tanggal_pelengkap ? formatDateForInput(item.tanggal_pelengkap) : '',
    });
    setModalError('');
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    if (!formData.semester_id || !formData.tanggal || !formData.tempat_ttd.trim()) {
      setModalError('Semua field harus diisi');
      toast.error('Semua field harus diisi');
      return;
    }

    setIsSaving(true);
    setModalError('');

    try {
      const url = '/api/tanggalrapor';
      const method = modalMode === 'create' ? 'POST' : 'PATCH';
      const body = modalMode === 'create'
        ? formData
        : { ...formData, tanggal_id: selectedItem?.tanggal_id };

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        const errorMessage = data.error || 'Gagal menyimpan data';
        setModalError(errorMessage);
        toast.error(errorMessage);
        return;
      }

      setIsModalOpen(false);
      toast.success(
        modalMode === 'create'
          ? 'Data tanggal rapor berhasil ditambahkan'
          : 'Data tanggal rapor berhasil diupdate'
      );

      fetchTanggalRapor();
    } catch (err) {
      const errorMessage = 'Terjadi kesalahan saat menyimpan data';
      setModalError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteClick = (item: TanggalRapor) => {
    setItemToDelete(item);
    setIsDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!itemToDelete) return;

    setDeletingId(itemToDelete.tanggal_id);
    try {
      const response = await fetch(`/api/tanggalrapor?id=${itemToDelete.tanggal_id}`, {
        method: 'DELETE',
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        toast.error(data.error || 'Gagal menghapus data');
        return;
      }

      toast.success('Data tanggal rapor berhasil dihapus');
      setIsDeleteDialogOpen(false);
      setItemToDelete(null);
      fetchTanggalRapor();
    } catch (err) {
      toast.error('Terjadi kesalahan saat menghapus data');
    } finally {
      setDeletingId(null);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
  };

  const formatDateForInput = (dateString: string) => {
    // Convert UTC date to local date for input[type="date"]
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const getSemesterLabel = (semesterId: string | null) => {
    if (!semesterId) return '-';
    const semester = semesterList.find(s => s.semester_id === semesterId);
    return semester ? semester.nama_semester : semesterId;
  };

  if (loading) {
    return (
      <div className="space-y-3 pb-4">
        <Skeleton className="h-6 w-56" />
        <Skeleton className="h-64 w-full rounded-md" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-3 pb-4">
        <h1 className="text-xl font-semibold">Data Tanggal Rapor</h1>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-3">
          <AlertCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
          <span className="text-xs text-destructive">{error}</span>
          <button
            type="button"
            onClick={() => { setError(''); setLoading(true); fetchTanggalRapor(); }}
            className="inline-flex min-h-[44px] items-center text-xs font-semibold text-destructive underline underline-offset-2"
          >
            Coba lagi
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-semibold">Data Tanggal Rapor</h1>
        <Button onClick={handleCreateClick} aria-label="Tambah data tanggal rapor" title="Tambah data">
          <Plus className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>

      <div className="rounded-md border border-foreground/30 bg-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-foreground/30 bg-table-header px-3 py-2 text-table-header-foreground">
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Daftar Tanggal Rapor</h2>
          </div>
          <p className="text-[11px] font-medium tabular-nums">{tanggalRaporList.length} semester</p>
        </div>
        <div className="p-3">
          <div className="rounded-md border border-foreground/25 overflow-hidden">
            <Table className="[&_tr]:border-foreground/25">
              <TableHeader className="bg-table-header [&_th]:text-table-header-foreground">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-[60px] text-center">No</TableHead>
                  <TableHead>Semester</TableHead>
                  <TableHead>Tanggal Rapor</TableHead>
                  <TableHead>Tanggal Pelengkap</TableHead>
                  <TableHead>Tempat</TableHead>
                  <TableHead className="text-right w-[150px] pr-3">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tanggalRaporList.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-32 text-center text-xs font-medium text-foreground/80">
                      Belum ada data tanggal rapor. Klik tombol tambah untuk membuat data baru.
                    </TableCell>
                  </TableRow>
                ) : (
                  tanggalRaporList.map((item, index) => (
                    <TableRow key={item.tanggal_id} className="hover:bg-muted/50">
                      <TableCell className="py-1.5 text-center text-[11px] tabular-nums text-foreground/80">{index + 1}</TableCell>
                      <TableCell className="py-1.5 text-xs font-medium">{getSemesterLabel(item.semester_id)}</TableCell>
                      <TableCell className="py-1.5 text-[11px] tabular-nums text-foreground/80">{item.tanggal ? formatDate(item.tanggal) : '-'}</TableCell>
                      <TableCell className="py-1.5 text-[11px] tabular-nums text-foreground/80">{item.tanggal_pelengkap ? formatDate(item.tanggal_pelengkap) : '-'}</TableCell>
                      <TableCell className="py-1.5 text-[11px] text-foreground/80">{item.tempat_ttd || '-'}</TableCell>
                      <TableCell className="py-1.5 text-right pr-3">
                        <div className="flex justify-end gap-1">
                          <Button
                            onClick={() => handleEditClick(item)}
                            size="sm"
                            variant="outline"
                            aria-label={`Edit tanggal rapor ${getSemesterLabel(item.semester_id)}`}
                            title="Edit"
                            className="h-8 w-8 p-0 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </Button>
                          <Button
                            onClick={() => handleDeleteClick(item)}
                            size="sm"
                            variant="ghost"
                            aria-label={`Hapus tanggal rapor ${getSemesterLabel(item.semester_id)}`}
                            title="Hapus"
                            className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10 hover:text-destructive [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"
                            disabled={deletingId === item.tanggal_id}
                          >
                            {deletingId === item.tanggal_id ? (
                              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                            ) : (
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            )}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>

      {/* Create/Edit Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>
              {modalMode === 'create' ? 'Tambah Data Tanggal Rapor' : 'Edit Data Tanggal Rapor'}
            </DialogTitle>
            <DialogDescription>
              {modalMode === 'create'
                ? 'Isi form di bawah untuk menambahkan data tanggal rapor baru.'
                : 'Perbarui informasi tanggal rapor, lalu klik Simpan.'
              }
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 px-4 py-3">
            <div className="space-y-1.5">
              <Label htmlFor="semester_id">Semester</Label>
              <Select
                value={formData.semester_id}
                onValueChange={(value) => {
                  const selectedSemester = semesterList.find(s => s.semester_id === value);
                  setFormData({
                    ...formData,
                    semester_id: value,
                    semester: selectedSemester?.semester || ''
                  });
                }}
                disabled={isSaving || loadingSemester}
              >
                <SelectTrigger id="semester_id">
                  <SelectValue placeholder={loadingSemester ? "Memuat..." : "Pilih semester"} />
                </SelectTrigger>
                <SelectContent>
                  {semesterList.map((sem) => (
                    <SelectItem key={sem.semester_id} value={sem.semester_id}>
                      {sem.nama_semester}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tanggal" className="text-xs font-semibold">Tanggal Rapor</Label>
              <Input
                id="tanggal"
                type="date"
                value={formData.tanggal}
                onChange={(e) => setFormData({ ...formData, tanggal: e.target.value })}
                disabled={isSaving}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tanggal_pelengkap" className="text-xs font-semibold">Tanggal Cetak Pelengkap Rapor</Label>
              <Input
                id="tanggal_pelengkap"
                type="date"
                value={formData.tanggal_pelengkap}
                onChange={(e) => setFormData({ ...formData, tanggal_pelengkap: e.target.value })}
                disabled={isSaving}
              />
              <p className="text-[11px] text-foreground/80">
                Dipakai pada baris &quot;Pada tanggal&quot; dan tanggal tanda tangan di PDF Pelengkap Rapor.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tempat_ttd" className="text-xs font-semibold">Tempat</Label>
              <Input
                id="tempat_ttd"
                placeholder="Masukkan tempat pembagian rapor"
                value={formData.tempat_ttd}
                onChange={(e) => setFormData({ ...formData, tempat_ttd: e.target.value })}
                disabled={isSaving}
              />
            </div>

            {modalError && (
              <div className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2">
                <AlertCircle className="h-3.5 w-3.5 shrink-0 text-destructive" aria-hidden="true" />
                <p className="text-xs text-destructive">{modalError}</p>
              </div>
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
              onClick={handleSave}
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

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus data tanggal rapor?</AlertDialogTitle>
            <AlertDialogDescription className="text-xs">
              Data untuk semester{' '}
              <span className="font-semibold">
                {itemToDelete ? getSemesterLabel(itemToDelete.semester_id) : ''}
              </span>{' '}
              akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="px-4 py-3 text-xs text-foreground/80">
            Pastikan tanggal rapor semester tersebut sudah tidak dipakai sebelum melanjutkan.
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingId !== null}>
              Batal
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              disabled={deletingId !== null}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deletingId !== null ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Menghapus...
                </>
              ) : (
                'Hapus'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
