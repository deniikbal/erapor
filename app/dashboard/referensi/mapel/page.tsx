'use client';

import { useState, useEffect } from 'react';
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
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import {
    Pencil,
    ChevronLeft,
    ChevronRight,
    BookOpen,
    Search,
    AlertCircle,
} from 'lucide-react';

interface Mapel {
    mata_pelajaran_id: string;
    nm_mapel: string;
    nm_ringkas: string;
}

export default function DataMapelPage() {
    const [mapelList, setMapelList] = useState<Mapel[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [editDialog, setEditDialog] = useState(false);
    const [editingMapel, setEditingMapel] = useState<Mapel | null>(null);
    const [formData, setFormData] = useState({
        nm_mapel: '',
        nm_ringkas: '',
    });
    const [saving, setSaving] = useState(false);

    const [searchQuery, setSearchQuery] = useState('');

    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    useEffect(() => {
        fetchMapel();
    }, []);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchQuery]);

    const fetchMapel = async () => {
        try {
            setLoading(true);
            setError('');
            const res = await fetch('/api/mapel');
            const data = await res.json();

            if (res.ok) {
                setMapelList(data.mapel || []);
            } else {
                setError(data.error || 'Gagal memuat data mata pelajaran');
            }
        } catch (error) {
            console.error('Error fetching mapel:', error);
            setError('Terjadi kesalahan saat memuat data');
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (mapel: Mapel) => {
        setEditingMapel(mapel);
        setFormData({
            nm_mapel: mapel.nm_mapel || '',
            nm_ringkas: mapel.nm_ringkas || '',
        });
        setEditDialog(true);
    };

    const handleSave = async () => {
        if (!editingMapel) return;

        try {
            setSaving(true);
            const res = await fetch('/api/mapel', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    mata_pelajaran_id: editingMapel.mata_pelajaran_id,
                    nm_mapel: formData.nm_mapel,
                    nm_ringkas: formData.nm_ringkas,
                }),
            });

            const data = await res.json();

            if (res.ok) {
                toast.success('Data mapel berhasil diperbarui');
                setEditDialog(false);
                fetchMapel();
            } else {
                toast.error(data.error || 'Gagal memperbarui data');
            }
        } catch (error) {
            console.error('Error updating mapel:', error);
            toast.error('Terjadi kesalahan saat menyimpan data');
        } finally {
            setSaving(false);
        }
    };

    const handleCancel = () => {
        setEditDialog(false);
        setEditingMapel(null);
        setFormData({ nm_mapel: '', nm_ringkas: '' });
    };

    const filteredMapel = mapelList.filter((mapel) =>
        mapel.nm_mapel.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (mapel.nm_ringkas && mapel.nm_ringkas.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    const totalPages = Math.ceil(filteredMapel.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentMapelList = filteredMapel.slice(startIndex, endIndex);

    const goToPage = (page: number) => {
        setCurrentPage(Math.max(1, Math.min(page, totalPages)));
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
                <h1 className="text-xl font-semibold">Data Mata Pelajaran</h1>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-3">
                    <AlertCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
                    <span className="text-xs text-destructive">{error}</span>
                    <button
                        type="button"
                        onClick={fetchMapel}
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
            <h1 className="text-xl font-semibold">Data Mata Pelajaran</h1>

            <div className="rounded-md border border-foreground/30 bg-card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-foreground/30 bg-table-header px-3 py-2 text-table-header-foreground">
                    <div className="flex items-center gap-2">
                        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        <h2 className="text-sm font-semibold">Daftar Mata Pelajaran</h2>
                    </div>
                    <p className="text-[11px] font-medium tabular-nums">
                        {filteredMapel.length === 0 ? '0' : `${startIndex + 1} - ${Math.min(endIndex, filteredMapel.length)}`} dari {filteredMapel.length}
                    </p>
                </div>
                <div className="p-3">
                    <div className="relative mb-3 max-w-xs">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground/80" aria-hidden="true" />
                        <Input
                            placeholder="Cari mapel..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            aria-label="Cari mata pelajaran"
                            className="pl-8 text-xs"
                        />
                    </div>

                    <div className="rounded-md border border-foreground/25 overflow-hidden">
                        <Table className="[&_tr]:border-foreground/25">
                            <TableHeader className="bg-table-header [&_th]:text-table-header-foreground">
                                <TableRow className="hover:bg-transparent">
                                    <TableHead className="w-[60px] text-center">No</TableHead>
                                    <TableHead>Nama Mata Pelajaran</TableHead>
                                    <TableHead>Nama Ringkas</TableHead>
                                    <TableHead className="w-[80px] text-center pr-3">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {currentMapelList.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={4} className="h-32 text-center text-xs font-medium text-foreground/80">
                                            {searchQuery
                                                ? `Tidak ada mata pelajaran yang cocok dengan pencarian "${searchQuery}". Hapus kata kunci untuk melihat semua.`
                                                : 'Belum ada data mata pelajaran. Jalankan sinkronisasi dari e-Rapor lalu muat ulang.'}
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    currentMapelList.map((mapel, index) => (
                                        <TableRow key={mapel.mata_pelajaran_id} className="hover:bg-muted/50">
                                            <TableCell className="py-1.5 text-center text-[11px] tabular-nums text-foreground/80">{startIndex + index + 1}</TableCell>
                                            <TableCell className="py-1.5 text-xs font-medium">{mapel.nm_mapel || '-'}</TableCell>
                                            <TableCell className="py-1.5 text-xs text-foreground/80">{mapel.nm_ringkas || '-'}</TableCell>
                                            <TableCell className="py-1.5 text-center pr-3">
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    onClick={() => handleEdit(mapel)}
                                                    aria-label={`Edit ${mapel.nm_mapel}`}
                                                    title="Edit mata pelajaran"
                                                    className="h-8 w-8 p-0 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"
                                                >
                                                    <Pencil className="h-4 w-4" aria-hidden="true" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>

                    {totalPages > 1 && (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-3">
                            <div className="text-xs font-medium text-foreground/80">
                                Menampilkan {startIndex + 1} - {Math.min(endIndex, filteredMapel.length)} dari {filteredMapel.length} data
                            </div>

                            <div className="flex items-center gap-1">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => goToPage(currentPage - 1)}
                                    disabled={currentPage === 1}
                                    aria-label="Halaman sebelumnya"
                                    title="Halaman sebelumnya"
                                    className="p-0"
                                >
                                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                                </Button>

                                <div className="flex items-center gap-1">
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
                                                    onClick={() => goToPage(page)}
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
                                    onClick={() => goToPage(currentPage + 1)}
                                    disabled={currentPage === totalPages}
                                    aria-label="Halaman berikutnya"
                                    title="Halaman berikutnya"
                                    className="p-0"
                                >
                                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <Dialog open={editDialog} onOpenChange={setEditDialog}>
                <DialogContent className="sm:max-w-[450px]">
                    <DialogHeader>
                        <DialogTitle>Edit Mata Pelajaran</DialogTitle>
                        <DialogDescription>
                            Sesuaikan nama dan singkatan mata pelajaran, lalu klik Simpan.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-3 px-4 py-3">
                        <div className="space-y-1.5">
                            <Label htmlFor="nm_mapel" className="text-xs font-semibold">Nama Mata Pelajaran</Label>
                            <Input
                                id="nm_mapel"
                                value={formData.nm_mapel}
                                onChange={(e) => setFormData({ ...formData, nm_mapel: e.target.value })}
                                placeholder="Masukkan nama mata pelajaran"
                                className="text-xs"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="nm_ringkas" className="text-xs font-semibold">Nama Ringkas</Label>
                            <Input
                                id="nm_ringkas"
                                value={formData.nm_ringkas}
                                onChange={(e) => setFormData({ ...formData, nm_ringkas: e.target.value })}
                                placeholder="Masukkan nama ringkas"
                                className="text-xs"
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={handleCancel} disabled={saving}>
                            Batal
                        </Button>
                        <Button onClick={handleSave} disabled={saving}>
                            {saving ? 'Menyimpan...' : 'Simpan'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
