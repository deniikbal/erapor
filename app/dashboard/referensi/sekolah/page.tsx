'use client';

import { useEffect, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { Sekolah } from '@/lib/db';
import { useSemester } from '@/components/providers/semester-context';
import { Building2, MapPin, Phone, Mail, Globe, User, Pencil, Loader2, AlertCircle, FileSignature } from 'lucide-react';
import { toast } from 'sonner';

export default function DataSekolahPage() {
  const { activeSemester } = useSemester();
  const [sekolah, setSekolah] = useState<Sekolah | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [modalError, setModalError] = useState('');
  const [formData, setFormData] = useState({ nm_kepsek: '', nip_kepsek: '' });

  useEffect(() => {
    const fetchSekolah = async () => {
      try {
        const response = await fetch('/api/sekolah');
        const data = await response.json();
        if (!response.ok || data.error) { setError(data.error || 'Gagal mengambil data sekolah'); return; }
        setSekolah(data.sekolah);
      } catch { setError('Terjadi kesalahan saat mengambil data'); }
      finally { setLoading(false); }
    };
    fetchSekolah();
  }, []);

  const handleEditClick = () => {
    if (sekolah) {
      setFormData({ nm_kepsek: sekolah.nm_kepsek || '', nip_kepsek: sekolah.nip_kepsek || '' });
      setModalError('');
      setIsModalOpen(true);
    }
  };

  const handleSaveKepsek = async () => {
    if (!sekolah) return;
    if (!formData.nm_kepsek.trim() || !formData.nip_kepsek.trim()) {
      setModalError('Nama dan NIP kepala sekolah harus diisi');
      toast.error('Nama dan NIP kepala sekolah harus diisi');
      return;
    }
    setIsSaving(true); setModalError('');
    try {
      const response = await fetch('/api/sekolah', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sekolah_id: sekolah.sekolah_id, nm_kepsek: formData.nm_kepsek.trim(), nip_kepsek: formData.nip_kepsek.trim() }),
      });
      const data = await response.json();
      if (!response.ok || data.error) { setModalError(data.error || 'Gagal mengupdate data'); toast.error(data.error || 'Gagal mengupdate data'); return; }
      setSekolah(data.sekolah);
      setIsModalOpen(false);
      toast.success('Data kepala sekolah berhasil diupdate', { description: `${formData.nm_kepsek} - ${formData.nip_kepsek}` });
    } catch { setModalError('Terjadi kesalahan saat menyimpan data'); toast.error('Terjadi kesalahan saat menyimpan data'); }
    finally { setIsSaving(false); }
  };

  const InfoItem = ({ label, value, mono }: { label: string; value: string | null; mono?: boolean }) => (
    <div className="space-y-0.5">
      <p className="text-[11px] font-medium text-foreground/80">{label}</p>
      <p className={`text-xs font-medium text-foreground ${mono ? 'font-mono tabular-nums' : ''}`}>{value || '-'}</p>
    </div>
  );

  const formatTanggal = (nilai: string | null | undefined): string | null => {
    if (!nilai) return null;
    const tanggal = new Date(nilai);
    if (Number.isNaN(tanggal.getTime())) return null;
    return tanggal.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  const tanggalPelengkap = formatTanggal(sekolah?.tanggal_pelengkap);

  if (loading) {
    return (
      <div className="space-y-3 pb-4">
        <Skeleton className="h-4 w-40" />
        <div className="rounded-md border border-foreground/30 bg-card p-4 space-y-3 animate-pulse">
          <Skeleton className="h-4 w-32 bg-muted" />
          <Skeleton className="h-10 w-full bg-muted" />
          <Skeleton className="h-10 w-full bg-muted" />
        </div>
      </div>
    );
  }

  if (error || !sekolah) {
    return (
      <div className="space-y-3 pb-4">
        <h1 className="text-xl font-semibold">Data Sekolah</h1>
        <div className="flex items-center gap-3 rounded-md border border-destructive/30 bg-destructive/10 p-3">
          <AlertCircle className="h-4 w-4 text-destructive shrink-0" />
          <p className="text-xs text-destructive">{error || 'Data sekolah tidak ditemukan'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3 pb-4">

      {/* ── Header ── */}
      <div>
        <h1 className="text-xl font-semibold">Data Sekolah</h1>
      </div>

      <div className="rounded-md border border-foreground/30 bg-card overflow-hidden">
        <div className="flex items-center gap-2 border-b border-foreground/30 bg-table-header px-3 py-2 text-table-header-foreground">
          <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
          <h3 className="text-sm font-semibold">Informasi Umum</h3>
        </div>
        <div className="grid gap-x-6 gap-y-4 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <InfoItem label="Nama Sekolah" value={sekolah.nama} />
          <InfoItem label="NPSN" value={sekolah.npsn} mono />
          <InfoItem label="NSS" value={sekolah.nss ? sekolah.nss.trim() : null} mono />
          <InfoItem label="Jenjang" value={sekolah.jenjang} />
          <InfoItem label="Semester Aktif" value={activeSemester?.nama_semester ?? null} />
        </div>
      </div>

      {/* ── Alamat & Kontak ── */}
      <div className="rounded-md border border-foreground/30 bg-card overflow-hidden">
        <div className="flex items-center gap-2 border-b border-foreground/30 bg-table-header px-3 py-2 text-table-header-foreground">
          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
          <h3 className="text-sm font-semibold">Alamat &amp; Kontak</h3>
        </div>
        <div className="p-4 space-y-4">
          {/* Alamat */}
          <div className="rounded-lg bg-muted px-4 py-3">
            <InfoItem label="Alamat Lengkap" value={sekolah.alamat} />
          </div>
          <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            <InfoItem label="Kelurahan" value={sekolah.kelurahan} />
            <InfoItem label="Kecamatan" value={sekolah.kecamatan} />
            <InfoItem label="Kota/Kabupaten" value={sekolah.kab_kota} />
            <InfoItem label="Provinsi" value={sekolah.propinsi} />
            <InfoItem label="Kode Pos" value={sekolah.kd_pos} />
          </div>

          {/* divider */}
          <div className="flex items-center gap-2">
            <div className="h-px flex-1 bg-foreground/25" />
            <span className="text-[11px] font-semibold text-foreground/80">Informasi Kontak</span>
            <div className="h-px flex-1 bg-foreground/25" />
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Phone, label: 'Telepon', value: sekolah.telepon, href: sekolah.telepon ? `tel:${sekolah.telepon.replace(/[^0-9+]/g, '')}` : null },
              { icon: Phone, label: 'Fax', value: sekolah.fax, href: sekolah.fax ? `tel:${sekolah.fax.replace(/[^0-9+]/g, '')}` : null },
              { icon: Mail, label: 'Email', value: sekolah.email, href: sekolah.email ? `mailto:${sekolah.email}` : null },
              { icon: Globe, label: 'Website', value: sekolah.website, href: sekolah.website || null },
            ].map((item) => (
              <div key={item.label} className="flex items-start gap-2 rounded-lg border border-foreground/20 bg-muted p-3">
                <item.icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-foreground/80" aria-hidden="true" />
                {item.href ? (
                  <a
                    href={item.href}
                    target={item.href.startsWith('http') ? '_blank' : undefined}
                    rel={item.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                    className="min-w-0 text-xs font-medium text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="block text-[11px] font-medium text-foreground/80">{item.label}</span>
                    <span className="block break-words">{item.value}</span>
                  </a>
                ) : (
                  <InfoItem label={item.label} value={item.value} />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Kepala Sekolah ── */}
      <div className="rounded-md border border-foreground/30 bg-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-foreground/30 bg-table-header px-3 py-2 text-table-header-foreground">
          <div className="flex items-center gap-2">
            <User className="h-3.5 w-3.5" aria-hidden="true" />
            <h3 className="text-sm font-semibold">Kepala Sekolah</h3>
          </div>
          <Button
            onClick={handleEditClick}
            size="sm"
            variant="outline"
            aria-label="Edit data kepala sekolah"
            title="Edit data"
            className="h-8 w-8 border-foreground/40 bg-background p-0 [@media(pointer:coarse)]:[@media(pointer:coarse)]:w-11"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>
        <div className="grid gap-x-6 gap-y-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
          <InfoItem label="Nama Kepala Sekolah" value={sekolah.nm_kepsek} />
          <InfoItem label="NIP" value={sekolah.nip_kepsek} mono />
          {sekolah.niy_kepsek && <InfoItem label="NIY" value={sekolah.niy_kepsek} mono />}
        </div>
      </div>

      {/* ── Penandatangan Rapor ── */}
      <div className="rounded-md border border-foreground/30 bg-card overflow-hidden">
        <div className="flex items-center gap-2 border-b border-foreground/30 bg-table-header px-3 py-2 text-table-header-foreground">
          <FileSignature className="h-3.5 w-3.5" aria-hidden="true" />
          <h3 className="text-sm font-semibold">Penandatangan Rapor</h3>
        </div>
        <div className="grid gap-x-6 gap-y-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
          <InfoItem label="Tanggal Pelengkap Rapor" value={tanggalPelengkap} />
          <InfoItem label="Tempat Tanda Tangan" value={sekolah.tempat_ttd ?? null} />
          <InfoItem label="Semester" value={activeSemester?.nama_semester ?? null} />
        </div>
      </div>

      {/* ── Edit Modal ── */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit Data Kepala Sekolah</DialogTitle>
            <DialogDescription>Perbarui nama dan NIP kepala sekolah, lalu klik Simpan.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 px-4 py-3">
            <div className="space-y-1.5">
              <Label htmlFor="nm_kepsek">Nama Kepala Sekolah</Label>
              <Input id="nm_kepsek" placeholder="Masukkan nama kepala sekolah" value={formData.nm_kepsek} onChange={(e) => setFormData({ ...formData, nm_kepsek: e.target.value })} disabled={isSaving} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="nip_kepsek">NIP Kepala Sekolah</Label>
              <Input id="nip_kepsek" placeholder="Masukkan NIP kepala sekolah" value={formData.nip_kepsek} onChange={(e) => setFormData({ ...formData, nip_kepsek: e.target.value })} disabled={isSaving} />
            </div>
            {modalError && <Alert variant="destructive"><AlertDescription>{modalError}</AlertDescription></Alert>}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} disabled={isSaving}>Batal</Button>
            <Button type="button" onClick={handleSaveKepsek} disabled={isSaving} className="bg-primary text-primary-foreground hover:bg-primary/90">
              {isSaving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Menyimpan...</> : 'Simpan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
