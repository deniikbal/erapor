'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { 
  Pencil, 
  Save, 
  X, 
  ChevronLeft,
  ChevronRight, 
  Plus, 
  Trash2, 
  Search,
  Loader2,
  AlertCircle,
  Settings2,
  BookOpen,
  ClipboardCheck,
  Target
} from 'lucide-react';
import type { TemaKokurikuler, KegiatanKokurikuler } from '@/lib/db';

export default function KegiatanKokurikulerPage() {
  const [temaList, setTemaList] = useState<TemaKokurikuler[]>([]);
  const [kegiatanList, setKegiatanList] = useState<KegiatanKokurikuler[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingKegiatan, setLoadingKegiatan] = useState(false);
  
  // Filters
  const [selectedTema, setSelectedTema] = useState<string>('');
  const [selectedFase, setSelectedFase] = useState<string>('E');
  const [searchQuery, setSearchQuery] = useState('');

  // Dialogs
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingKegiatan, setEditingKegiatan] = useState<KegiatanKokurikuler | null>(null);
  const [itemToDelete, setItemToDelete] = useState<KegiatanKokurikuler | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Profil Lulusan (P5) States
  const [profilModalOpen, setProfilModalOpen] = useState(false);
  const [isAddingCapaian, setIsAddingCapaian] = useState(false);
  const [selectedKegiatanForProfil, setSelectedKegiatanForProfil] = useState<KegiatanKokurikuler | null>(null);
  const [assignedTargets, setAssignedTargets] = useState<any[]>([]);
  const [availableSubdimensi, setAvailableSubdimensi] = useState<any[]>([]);
  const [loadingProfil, setLoadingProfil] = useState(false);
  const [loadingSubdimensi, setLoadingSubdimensi] = useState(false);
  const [loadingAction, setLoadingAction] = useState(false);
  const [searchSubdimensiQuery, setSearchSubdimensiQuery] = useState('');

  const [formData, setFormData] = useState({
    fase: 'E',
    nama_kegiatan: '',
    tujuan_akhir: '',
    deskripsi_kegiatan: ''
  });

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (selectedTema && selectedFase) {
      fetchKegiatan();
    }
  }, [selectedTema, selectedFase]);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/kokurikuler/tema');
      const data = await res.json();
      if (res.ok) {
        const activeTemas = (data.tema || []).filter((t: any) => t.status === '1');
        setTemaList(activeTemas);
        if (activeTemas.length > 0) {
          setSelectedTema(activeTemas[0].id_tema);
        }
      }
    } catch (error) {
      toast.error('Gagal memuat data tema');
    } finally {
      setLoading(false);
    }
  };

  const fetchKegiatan = async () => {
    try {
      setLoadingKegiatan(true);
      const res = await fetch(`/api/admin/kokurikuler/kegiatan?id_tema=${selectedTema}&fase=${selectedFase}`);
      const data = await res.json();
      if (res.ok) {
        setKegiatanList(data.kegiatan || []);
      } else {
        toast.error(data.error || 'Gagal memuat kegiatan');
      }
    } catch (error) {
      toast.error('Kesalahan koneksi saat memuat kegiatan');
    } finally {
      setLoadingKegiatan(false);
    }
  };

  const handleAdd = () => {
    setEditingKegiatan(null);
    setFormData({
      fase: selectedFase,
      nama_kegiatan: '',
      tujuan_akhir: '',
      deskripsi_kegiatan: ''
    });
    setDialogOpen(true);
  };

  const handleEdit = (kegiatan: KegiatanKokurikuler) => {
    setEditingKegiatan(kegiatan);
    setFormData({
      fase: kegiatan.fase,
      nama_kegiatan: kegiatan.nama_kegiatan,
      tujuan_akhir: kegiatan.tujuan_akhir,
      deskripsi_kegiatan: kegiatan.deskripsi_kegiatan
    });
    setDialogOpen(true);
  };

  // --- Profil Lulusan (P5) Functions ---
  
  const handleOpenProfilModal = (kegiatan: KegiatanKokurikuler) => {
    setSelectedKegiatanForProfil(kegiatan);
    setProfilModalOpen(true);
    fetchAssignedTargets(kegiatan.id_kegiatan);
    fetchAvailableSubdimensi();
  };

  const fetchAssignedTargets = async (id_kegiatan: string) => {
    try {
      const res = await fetch(`/api/admin/kokurikuler/kegiatan/target-capaian?id_kegiatan=${id_kegiatan}`);
      const data = await res.json();
      if (res.ok) {
        setAssignedTargets(data.targets || []);
      }
    } catch (error) {
      toast.error('Gagal memuat target capaian');
    }
  };

  const fetchAvailableSubdimensi = async () => {
    try {
      setLoadingSubdimensi(true);
      const res = await fetch('/api/referensi/subdimensi');
      const data = await res.json();
      if (res.ok) {
        setAvailableSubdimensi(data.subdimensi || []);
      }
    } catch (error) {
      toast.error('Gagal memuat referensi subdimensi');
    } finally {
      setLoadingSubdimensi(false);
    }
  };

  const handleAssignTarget = async (id_subdimensi: string) => {
    if (!selectedKegiatanForProfil) return;
    
    try {
      setLoadingAction(true);
      const res = await fetch('/api/admin/kokurikuler/kegiatan/target-capaian', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id_kegiatan: selectedKegiatanForProfil.id_kegiatan,
          id_subdimensi,
          fase: selectedKegiatanForProfil.fase,
          jenjang: 'SMA' // Default jenjang
        })
      });

      if (res.ok) {
        toast.success('Target berhasil ditambahkan');
        fetchAssignedTargets(selectedKegiatanForProfil.id_kegiatan);
      } else {
        const data = await res.json();
        toast.error(data.error || 'Gagal menambah target');
      }
    } catch (error) {
      toast.error('Kesalahan koneksi');
    } finally {
      setLoadingAction(false);
    }
  };

  const handleRemoveTarget = async (id_target: string) => {
    try {
      setLoadingAction(true);
      const res = await fetch(`/api/admin/kokurikuler/kegiatan/target-capaian?id_target=${id_target}`, {
        method: 'DELETE'
      });

      if (res.ok) {
        toast.success('Target berhasil dihapus');
        if (selectedKegiatanForProfil) {
          fetchAssignedTargets(selectedKegiatanForProfil.id_kegiatan);
        }
      }
    } catch (error) {
      toast.error('Gagal menghapus target');
    } finally {
      setLoadingAction(false);
    }
  };

  const handleSave = async () => {
    if (!formData.nama_kegiatan) {
      toast.error('Nama kegiatan wajib diisi');
      return;
    }

    try {
      setSaving(true);
      const method = editingKegiatan ? 'PATCH' : 'POST';
      const body = editingKegiatan 
        ? { id_kegiatan: editingKegiatan.id_kegiatan, ...formData }
        : { id_tema: selectedTema, ...formData };

      const res = await fetch('/api/admin/kokurikuler/kegiatan', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        toast.success(editingKegiatan ? 'Kegiatan diperbarui' : 'Kegiatan ditambahkan');
        setDialogOpen(false);
        fetchKegiatan();
      } else {
        const data = await res.json();
        toast.error(data.error || 'Gagal menyimpan data');
      }
    } catch (error) {
      toast.error('Terjadi kesalahan saat menyimpan');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!itemToDelete) return;
    try {
      setDeleting(true);
      const res = await fetch(`/api/admin/kokurikuler/kegiatan?id=${itemToDelete.id_kegiatan}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        toast.success('Kegiatan dihapus');
        setDeleteDialogOpen(false);
        fetchKegiatan();
      } else {
        toast.error('Gagal menghapus kegiatan');
      }
    } catch (error) {
      toast.error('Kesalahan saat menghapus');
    } finally {
      setDeleting(false);
    }
  };

  const filteredKegiatan = kegiatanList.filter(k => 
    k.nama_kegiatan.toLowerCase().includes(searchQuery.toLowerCase()) ||
    k.tujuan_akhir?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedTemaName = temaList.find(t => t.id_tema === selectedTema)?.nama_tema || '';

  return (
    <div className="space-y-4">
      {/* Page Header */}
      <div className="bg-white border-b px-6 py-3 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-2">
           <div className="h-6 w-1 bg-primary rounded-full" />
           <h1 className="text-lg font-bold tracking-tight text-primary ">Data Kegiatan Kokurikuler</h1>
        </div>
      </div>

      {/* Filters Section */}
      <Card className="rounded-sm border border-border shadow-sm overflow-hidden">
        <CardContent className="p-4 bg-muted/50">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1.5">
              <Label className="text-[11px] font-bold text-muted-foreground">Pilih Tema Kokurikuler</Label>
              <Select value={selectedTema} onValueChange={setSelectedTema}>
                <SelectTrigger className="h-11 text-xs border-border bg-white">
                  <SelectValue placeholder="Pilih Tema" />
                </SelectTrigger>
                <SelectContent>
                  {temaList.map((tema) => (
                    <SelectItem key={tema.id_tema} value={tema.id_tema} className="text-xs">
                      {tema.nama_tema}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[11px] font-bold text-muted-foreground">Pilih Fase</Label>
              <Select value={selectedFase} onValueChange={setSelectedFase}>
                <SelectTrigger className="h-11 text-xs border-border bg-white w-full">
                  <SelectValue placeholder="Pilih Fase" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="E" className="text-xs">E</SelectItem>
                  <SelectItem value="F" className="text-xs">F</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Table Content */}
      <Card className="rounded-sm border border-border shadow-sm overflow-hidden bg-white">
        <CardHeader className="py-2.5 px-4 bg-muted/50 border-b">
           <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <CardTitle className="text-xs font-bold text-primary ">
                  Data Kegiatan Kokurikuler untuk Tema {selectedTemaName}
                </CardTitle>
                <CardDescription className="text-[11px] italic text-muted-foreground">
                  Total kegiatan ditemukan: {filteredKegiatan.length} item
                </CardDescription>
              </div>
              <Button 
                onClick={handleAdd}
                className="h-8 bg-primary hover:bg-black text-white text-[11px] font-bold gap-2 flex-shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Kegiatan
              </Button>
           </div>
        </CardHeader>
        <CardContent className="p-0">
          {/* Toolbar */}
          <div className="p-4 border-b flex flex-col md:flex-row md:items-center justify-end gap-4">
            <div className="relative w-full md:w-64">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-8 text-[11px] border-border focus-visible:ring-ring bg-white shadow-none"
              />
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-primary">
                <TableRow className="hover:bg-transparent border-none">
                  <TableHead className="w-[50px] text-white font-bold text-[11px] h-9  pl-4">No</TableHead>
                  <TableHead className="w-[200px] text-white font-bold text-[11px] h-9 ">Judul Kegiatan Kokurikuler</TableHead>
                  <TableHead className="text-white font-bold text-[11px] h-9 ">Tujuan Akhir Kegiatan Kokurikuler</TableHead>
                  <TableHead className="w-[250px] text-white font-bold text-[11px] h-9 ">Profil Lulusan</TableHead>
                  <TableHead className="w-[80px] text-center text-white font-bold text-[11px] h-9  pr-4">Opsi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loadingKegiatan ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-20">
                      <div className="flex flex-col items-center gap-2">
                        <Loader2 className="h-8 w-8 animate-spin text-primary opacity-50" />
                        <span className="text-[11px] font-bold text-muted-foreground animate-pulse ">Memuat Data...</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : filteredKegiatan.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-20">
                      <div className="flex flex-col items-center gap-1 text-muted-foreground">
                        <BookOpen className="h-12 w-12 mb-2 opacity-10" />
                        <p className="text-xs font-bold ">Belum Ada Data</p>
                        <p className="text-[11px] italic">Gunakan tombol "Tambah Kegiatan" untuk mengisi data.</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredKegiatan.map((k, index) => (
                    <TableRow key={k.id_kegiatan} className="hover:bg-muted/20 divide-x divide-border border-b border-border transition-colors">
                      <TableCell className="py-2.5 pl-4 text-xs font-medium text-muted-foreground align-top">
                        {index + 1}
                      </TableCell>
                      <TableCell className="py-2.5 font-bold text-primary text-[11px] leading-relaxed align-top">
                        {k.nama_kegiatan}
                      </TableCell>
                      <TableCell className="py-2.5 text-[11px] text-foreground leading-relaxed font-medium align-top">
                        {k.tujuan_akhir}
                      </TableCell>
                      <TableCell className="py-2.5 text-[11px] text-muted-foreground leading-relaxed align-top min-w-[220px]">
                        {k.targets && k.targets.length > 0 ? (() => {
                          // Group by nama_dimensi, filter null
                          const grouped: Record<string, { subdimensi: string[], urut: number }> = {};
                          k.targets.forEach((curr: any) => {
                            const key = curr.nama_dimensi || '—';
                            if (!grouped[key]) grouped[key] = { subdimensi: [], urut: curr.urut_dimensi ?? 99 };
                            if (curr.nama_subdimensi) grouped[key].subdimensi.push(curr.nama_subdimensi);
                          });
                          return (
                            <div className="space-y-1.5">
                              {Object.entries(grouped).map(([dimensi, val], idx) => (
                                <div key={idx} className="flex items-start gap-1.5 leading-snug">
                                  <span className="mt-0.5 text-muted-foreground text-[11px]">•</span>
                                  <div className="flex-1">
                                    <span className="font-semibold text-foreground text-[11px]">{dimensi} :</span>
                                    <div className="text-primary font-medium text-[11px] mt-0.5">
                                      {val.subdimensi.join(', ')}
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          );
                        })() : (
                          <span className="text-muted-foreground italic text-[11px]">Belum ada profil lulusan terpilih.</span>
                        )}
                      </TableCell>
                      <TableCell className="py-2.5 text-center pr-4 align-top">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="h-11 px-2 text-[11px] font-bold bg-muted text-primary border-border hover:bg-primary hover:text-white transition-all gap-1"
                            >
                              <Settings2 className="h-3 w-3" />
                              Opsi
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-40 shadow-xl border-border">
                            <DropdownMenuItem onClick={() => handleEdit(k)} className="text-[11px] font-medium py-2 gap-2 text-primary cursor-pointer">
                              <Pencil className="h-3.5 w-3.5" /> Edit Data
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleOpenProfilModal(k)} className="text-[11px] font-medium py-2 gap-2 text-primary cursor-pointer">
                              <Target className="h-3.5 w-3.5" /> Profil Lulusan
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => { setItemToDelete(k); setDeleteDialogOpen(true); }} className="text-[11px] font-medium py-2 gap-2 text-destructive cursor-pointer">
                              <Trash2 className="h-3.5 w-3.5" /> Hapus
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Table Footer / Pagination Mockup */}
          <div className="p-4 border-t bg-muted/30 flex items-center justify-between">
            <p className="text-[11px] font-medium text-muted-foreground">Showing {filteredKegiatan.length} items</p>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="sm" className="h-11 w-7 p-0 border-border" disabled><ChevronLeft className="h-4 w-4" /></Button>
              <Button variant="default" size="sm" className="h-11 w-7 p-0 bg-primary text-white text-[11px] font-bold rounded-sm shadow-sm">1</Button>
              <Button variant="outline" size="sm" className="h-11 w-7 p-0 border-border" disabled><ChevronRight className="h-4 w-4" /></Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="p-0 overflow-hidden border-none sm:max-w-2xl bg-white shadow-2xl">
          <DialogHeader className="bg-primary px-6 py-4 text-white">
            <DialogTitle className="text-white text-base">
              {editingKegiatan ? 'Edit Kegiatan Kokurikuler' : 'Tambah Kegiatan Kokurikuler'}
            </DialogTitle>
            <DialogDescription className="text-primary-foreground text-[11px]">
              {editingKegiatan ? 'Perbarui rincian kegiatan projek.' : 'Masukkan rincian kegiatan projek baru untuk tema terpilih.'}
            </DialogDescription>
          </DialogHeader>
          
          <div className="px-6 py-5 space-y-4 max-h-[70vh] overflow-y-auto custom-scrollbar">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5 col-span-2 md:col-span-1">
                 <Label className="text-[11px] font-bold text-muted-foreground">Fase</Label>
                 <Select value={formData.fase} onValueChange={(val) => setFormData({...formData, fase: val})}>
                    <SelectTrigger className="h-11 text-xs border-border">
                       <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                       <SelectItem value="E" className="text-xs">Fase E (Kelas 10)</SelectItem>
                       <SelectItem value="F" className="text-xs">Fase F (Kelas 11-12)</SelectItem>
                    </SelectContent>
                 </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[11px] font-bold text-muted-foreground">Nama Kegiatan Kokurikuler</Label>
              <Input
                value={formData.nama_kegiatan}
                onChange={(e) => setFormData({ ...formData, nama_kegiatan: e.target.value })}
                placeholder="Masukkan judul kegiatan..."
                className="h-9 text-xs border-border focus-visible:ring-ring"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-[11px] font-bold text-muted-foreground">Tujuan Akhir Kegiatan</Label>
              <Textarea
                value={formData.tujuan_akhir}
                onChange={(e) => setFormData({ ...formData, tujuan_akhir: e.target.value })}
                placeholder="Deskripsikan tujuan akhir dari kegiatan ini..."
                className="min-h-[100px] text-xs border-border focus-visible:ring-ring resize-none"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-[11px] font-bold text-muted-foreground">Profil Lulusan / Deskripsi</Label>
              <Textarea
                value={formData.deskripsi_kegiatan}
                onChange={(e) => setFormData({ ...formData, deskripsi_kegiatan: e.target.value })}
                placeholder="Contoh: - Beriman, Bertakwa kepada Tuhan YME\n- Kreatif\n- Gotong Royong"
                className="min-h-[120px] text-xs border-border focus-visible:ring-ring font-mono text-[11px]"
              />
              <p className="text-[11px] text-muted-foreground italic font-medium">* Gunakan tanda dash (-) untuk membuat daftar profil.</p>
            </div>
          </div>

          <DialogFooter className="bg-muted px-6 py-4 border-t gap-2">
            <Button 
              variant="outline" 
              onClick={() => setDialogOpen(false)}
              disabled={saving}
              className="h-9 text-[11px] font-bold gap-2 border-border bg-white"
            >
              <X className="h-4 w-4" /> Batal
            </Button>
            <Button 
              onClick={handleSave}
              disabled={saving}
              className="h-9 bg-primary hover:bg-black text-white text-[11px] font-bold gap-2"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {editingKegiatan ? 'Simpan Perubahan' : 'Simpan Kegiatan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="p-0 overflow-hidden border-none sm:max-w-sm bg-white">
          <div className="p-6 text-center">
            <div className="mx-auto w-12 h-12 bg-destructive/10 rounded-full flex items-center justify-center mb-4 border border-destructive/40 shadow-sm">
              <AlertCircle className="h-6 w-6 text-destructive" />
            </div>
            <DialogHeader className="p-0 mb-1">
              <DialogTitle className="text-sm font-bold text-foreground text-center">Hapus Kegiatan?</DialogTitle>
              <DialogDescription className="text-[11px] text-muted-foreground leading-relaxed text-center">
                Anda akan menghapus kegiatan <span className="font-bold text-destructive">"{itemToDelete?.nama_kegiatan}"</span>. Tindakan ini tidak dapat dibatalkan.
              </DialogDescription>
            </DialogHeader>
            <div className="flex gap-2 justify-center w-full mt-6">
              <Button
                variant="outline"
                onClick={() => setDeleteDialogOpen(false)}
                disabled={deleting}
                className="h-9 text-[11px] font-bold flex-1 border-border bg-white"
              >
                Batal
              </Button>
              <Button
                variant="destructive"
                onClick={confirmDelete}
                disabled={deleting}
                className="h-9 text-[11px] font-bold flex-1 bg-destructive hover:bg-destructive shadow-md"
              >
                {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Hapus Sekarang'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* --- MODAL PROFIL LULUSAN (P5) --- */}
      <Dialog open={profilModalOpen} onOpenChange={(open) => {
        setProfilModalOpen(open);
        if (!open) { setAvailableSubdimensi([]); setAssignedTargets([]); setSearchSubdimensiQuery(''); setIsAddingCapaian(false); }
      }}>
        <DialogContent className="p-0 overflow-hidden border-none sm:max-w-4xl bg-white shadow-2xl max-h-[90vh] flex flex-col">

          {/* Header */}
          <DialogHeader className="bg-primary px-6 py-4 text-white shrink-0">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <DialogTitle className="text-white text-sm font-bold tracking-wide">
                  Data Profil Lulusan pada Kegiatan
                </DialogTitle>
                <p className="text-primary-foreground text-[11px] italic font-medium">
                  {selectedKegiatanForProfil?.nama_kegiatan}
                </p>
              </div>
              {isAddingCapaian && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => { setIsAddingCapaian(false); setSearchSubdimensiQuery(''); }}
                  className="h-8 border-border text-primary-foreground hover:bg-primary/90 hover:text-white text-[11px] font-bold gap-1 bg-transparent"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Kembali
                </Button>
              )}
            </div>
          </DialogHeader>

          {!isAddingCapaian ? (
            /* ===== LAYAR 1: DATA DARI targetcapaian_kokurikuler ===== */
            <>
              <div className="p-3 bg-muted border-b flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2">
                  <div className="w-1 h-4 bg-primary rounded-full" />
                  <span className="text-[11px] font-bold text-foreground tracking-wide">Target Capaian Terpilih</span>
                  <span className="ml-1 bg-primary text-white text-[11px] font-bold rounded-full px-2 py-0.5">{assignedTargets.length}</span>
                </div>
                <Button
                  onClick={() => { setIsAddingCapaian(true); fetchAvailableSubdimensi(); }}
                  className="h-8 bg-primary hover:bg-black text-white text-[11px] font-bold gap-2 px-4"
                >
                  <Plus className="h-3.5 w-3.5" /> Tambah Capaian
                </Button>
              </div>

              <div className="flex-1 overflow-y-auto">
                <Table className="border-collapse w-full">
                  <TableHeader className="bg-primary sticky top-0 z-10">
                    <TableRow className="hover:bg-transparent border-none">
                      <TableHead className="w-[50px] text-[11px] font-bold text-white h-9 text-center pl-4">No</TableHead>
                      <TableHead className="text-[11px] font-bold text-white h-9 ">Dimensi Profil Lulusan</TableHead>
                      <TableHead className="text-[11px] font-bold text-white h-9 ">Subdimensi</TableHead>
                      <TableHead className="w-[80px] text-[11px] font-bold text-white h-9 text-center pr-4">Opsi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loadingProfil ? (
                      <TableRow>
                        <TableCell colSpan={4} className="h-40 text-center">
                          <div className="flex flex-col items-center gap-2">
                            <Loader2 className="h-6 w-6 animate-spin text-primary opacity-50" />
                            <span className="text-[11px] text-muted-foreground font-bold  animate-pulse">Memuat Data...</span>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : assignedTargets.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="h-40 text-center">
                          <div className="flex flex-col items-center gap-2 text-muted-foreground">
                            <ClipboardCheck className="h-10 w-10 opacity-20" />
                            <p className="text-xs font-bold tracking-wide">Belum Ada Target Capaian</p>
                            <p className="text-[11px] italic text-muted-foreground">Klik "Tambah Capaian" untuk memilih profil lulusan.</p>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      assignedTargets.map((item, idx) => (
                        <TableRow key={item.id_target} className="hover:bg-muted/30 border-b border-border divide-x divide-border transition-colors">
                          <TableCell className="py-2 text-center text-[11px] text-muted-foreground font-medium pl-4">{idx + 1}</TableCell>
                          <TableCell className="py-2 text-[11px] font-bold text-primary">{item.nama_dimensi}</TableCell>
                          <TableCell className="py-2 text-[11px] text-foreground font-medium">{item.nama_subdimensi}</TableCell>
                          <TableCell className="py-2 text-center pr-4">
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={loadingAction}
                              onClick={() => handleRemoveTarget(item.id_target)}
                              className="h-11 w-7 p-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>

              <div className="p-3 bg-muted border-t flex justify-end shrink-0">
                <Button
                  variant="outline"
                  onClick={() => setProfilModalOpen(false)}
                  className="h-8 text-[11px] font-bold px-6 border-border bg-white hover:bg-muted"
                >
                  <X className="h-3.5 w-3.5 mr-1" /> Tutup
                </Button>
              </div>
            </>
          ) : (
            /* ===== LAYAR 2: PILIH dari dpl_subdimensi ===== */
            <>
              <div className="p-3 bg-muted border-b flex flex-col md:flex-row md:items-center justify-between gap-2 shrink-0">
                <div className="relative w-full md:w-72">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    placeholder="Cari dimensi atau subdimensi..."
                    value={searchSubdimensiQuery}
                    onChange={(e) => setSearchSubdimensiQuery(e.target.value)}
                    className="pl-9 h-8 text-[11px] border-border bg-white focus-visible:ring-ring"
                  />
                </div>
                <p className="text-[11px] text-muted-foreground italic">
                  Klik <span className="font-bold text-primary">+ Tambahkan</span> untuk menambahkan ke target capaian.
                </p>
              </div>

              <div className="flex-1 overflow-y-auto">
                <Table className="border-collapse w-full">
                  <TableHeader className="bg-primary sticky top-0 z-10">
                    <TableRow className="hover:bg-transparent border-none">
                      <TableHead className="w-[50px] text-[11px] font-bold text-white h-9 text-center pl-4">No</TableHead>
                      <TableHead className="text-[11px] font-bold text-white h-9 ">Dimensi Profil Lulusan</TableHead>
                      <TableHead className="text-[11px] font-bold text-white h-9 ">Subdimensi</TableHead>
                      <TableHead className="w-[140px] text-[11px] font-bold text-white h-9 text-center pr-4">Opsi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loadingSubdimensi ? (
                      <TableRow>
                        <TableCell colSpan={4} className="h-40 text-center">
                          <div className="flex flex-col items-center gap-2">
                            <Loader2 className="h-6 w-6 animate-spin text-primary opacity-50" />
                            <span className="text-[11px] text-muted-foreground font-bold  animate-pulse">Memuat Referensi...</span>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : availableSubdimensi.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="h-40 text-center">
                          <p className="text-muted-foreground text-xs italic">Data subdimensi kosong. Pastikan tabel dpl_subdimensi telah terisi.</p>
                        </TableCell>
                      </TableRow>
                    ) : (
                      availableSubdimensi
                        .filter(s =>
                          s.nama_subdimensi?.toLowerCase().includes(searchSubdimensiQuery.toLowerCase()) ||
                          s.nama_dimensi?.toLowerCase().includes(searchSubdimensiQuery.toLowerCase())
                        )
                        .map((item, idx) => {
                          const isAssigned = assignedTargets.some(t => t.id_subdimensi === item.id_subdimensi);
                          return (
                            <TableRow
                              key={item.id_subdimensi}
                              className={`border-b border-border divide-x divide-border transition-colors ${
                                isAssigned ? 'bg-muted/60 hover:bg-muted' : 'hover:bg-muted/40'
                              }`}
                            >
                              <TableCell className="py-2 text-center text-[11px] text-muted-foreground font-medium pl-4">{idx + 1}</TableCell>
                              <TableCell className="py-2 text-[11px] font-bold text-foreground leading-snug">{item.nama_dimensi}</TableCell>
                              <TableCell className="py-2 text-[11px] text-foreground font-medium leading-snug">{item.nama_subdimensi}</TableCell>
                              <TableCell className="py-2 text-center pr-4">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={isAssigned || loadingAction}
                                  onClick={() => handleAssignTarget(item.id_subdimensi)}
                                  className={`h-11 px-3 text-[11px] font-bold gap-1 transition-all ${
                                    isAssigned
                                      ? 'bg-muted text-primary border-border cursor-default'
                                      : 'border-border text-primary hover:bg-primary hover:text-white hover:border-primary'
                                  }`}
                                >
                                  {isAssigned ? (
                                    <><ClipboardCheck className="h-3.5 w-3.5" /> Sudah Ada</>
                                  ) : (
                                    <><Plus className="h-3.5 w-3.5" /> Tambahkan</>
                                  )}
                                </Button>
                              </TableCell>
                            </TableRow>
                          );
                        })
                    )}
                  </TableBody>
                </Table>
              </div>

              <div className="p-3 bg-muted border-t flex items-center justify-between shrink-0">
                <p className="text-[11px] text-muted-foreground">
                  <span className="font-bold text-primary">{assignedTargets.length}</span> subdimensi sudah dipilih
                </p>
                <Button
                  variant="outline"
                  onClick={() => { setIsAddingCapaian(false); setSearchSubdimensiQuery(''); }}
                  className="h-8 text-[11px] font-bold px-6 border-border bg-white hover:bg-muted"
                >
                  <ChevronLeft className="h-3.5 w-3.5 mr-1" /> Kembali ke Daftar
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
