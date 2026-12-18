'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { Logo } from '@/lib/db';
import { Image as ImageIcon, Upload, Loader2, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import Image from 'next/image';
import { clearKopSekolahCache } from '@/lib/pdf/kopSekolah';

interface Sekolah {
  sekolah_id: string;
  nama: string;
  npsn: string | null;
}

export default function DataLogoPage() {
  const [logo, setLogo] = useState<Logo | null>(null);
  const [sekolahList, setSekolahList] = useState<Sekolah[]>([]);
  const [selectedSekolahId, setSelectedSekolahId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);

  const [previewPemda, setPreviewPemda] = useState<string | null>(null);
  const [previewSek, setPreviewSek] = useState<string | null>(null);
  const [previewTtd, setPreviewTtd] = useState<string | null>(null);
  const [previewKop, setPreviewKop] = useState<string | null>(null);

  const [filePemda, setFilePemda] = useState<File | null>(null);
  const [fileSek, setFileSek] = useState<File | null>(null);
  const [fileTtd, setFileTtd] = useState<File | null>(null);
  const [fileKop, setFileKop] = useState<File | null>(null);

  const [imageErrors, setImageErrors] = useState({
    pemda: false,
    sek: false,
    ttd: false,
    kop: false,
  });

  useEffect(() => {
    fetchSekolah();
    fetchLogo();
  }, []);

  const fetchSekolah = async () => {
    try {
      const response = await fetch('/api/sekolah/list');
      const data = await response.json();

      if (!response.ok || data.error) {
        console.error('Error fetching sekolah:', data);
        return;
      }

      setSekolahList(data.sekolah || []);

      if (data.sekolah && data.sekolah.length === 1) {
        setSelectedSekolahId(data.sekolah[0].sekolah_id);
      }
    } catch (err) {
      console.error('Fetch sekolah error:', err);
    }
  };

  const fetchLogo = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await fetch('/api/logo');
      const data = await response.json();

      if (!response.ok || data.error) {
        setError(data.error || 'Gagal mengambil data logo');
        return;
      }

      setLogo(data.logo);

      if (data.logo && data.logo.sekolah_id) {
        setSelectedSekolahId(data.logo.sekolah_id);
      }
    } catch (err) {
      console.error('Fetch logo error:', err);
      setError('Gagal mengambil data logo');
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    type: 'pemda' | 'sek' | 'ttd' | 'kop'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('File harus berupa gambar');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.error('Ukuran file maksimal 2MB');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      switch (type) {
        case 'pemda':
          setPreviewPemda(result);
          setFilePemda(file);
          break;
        case 'sek':
          setPreviewSek(result);
          setFileSek(file);
          break;
        case 'ttd':
          setPreviewTtd(result);
          setFileTtd(file);
          break;
        case 'kop':
          setPreviewKop(result);
          setFileKop(file);
          break;
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedSekolahId) {
      toast.error('Pilih sekolah terlebih dahulu');
      return;
    }

    if (!filePemda && !fileSek && !fileTtd && !fileKop) {
      toast.error('Pilih minimal satu file untuk diunggah');
      return;
    }

    setUploading(true);

    try {
      const formData = new FormData();

      formData.append('sekolah_id', selectedSekolahId);

      if (filePemda) formData.append('logo_pemda', filePemda);
      if (fileSek) formData.append('logo_sek', fileSek);
      if (fileTtd) formData.append('ttd_kepsek', fileTtd);
      if (fileKop) formData.append('kop_sekolah', fileKop);

      const response = await fetch('/api/logo', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        toast.error(data.error || 'Gagal mengunggah logo');
        return;
      }

      toast.success('Logo berhasil diunggah');
      clearKopSekolahCache();

      setFilePemda(null);
      setFileSek(null);
      setFileTtd(null);
      setFileKop(null);
      setPreviewPemda(null);
      setPreviewSek(null);
      setPreviewTtd(null);
      setPreviewKop(null);

      setImageErrors({ pemda: false, sek: false, ttd: false, kop: false });

      fetchLogo();
    } catch (err) {
      console.error('Upload error:', err);
      toast.error('Terjadi kesalahan saat mengunggah');
    } finally {
      setUploading(false);
    }
  };

  const renderImagePreview = (
    currentPath: string | null,
    previewData: string | null,
    label: string,
    errorKey: 'pemda' | 'sek' | 'ttd' | 'kop'
  ) => {
    const imageSrc = previewData || (currentPath ? `/${currentPath}` : null);
    const hasError = imageErrors[errorKey];

    return (
      <div className="space-y-1">
        {imageSrc && !hasError ? (
          <div className="relative h-40 w-full overflow-hidden rounded-md border border-foreground/20 bg-muted">
            <Image
              src={imageSrc}
              alt={label}
              fill
              className="object-contain p-2"
              unoptimized
              onError={() => {
                setImageErrors(prev => ({ ...prev, [errorKey]: true }));
              }}
            />
          </div>
        ) : (
          <div className="flex h-40 w-full items-center justify-center rounded-md border border-foreground/20 bg-muted">
            <div className="text-center text-foreground/80">
              <ImageIcon className="mx-auto mb-1.5 h-8 w-8" aria-hidden="true" />
              {currentPath && hasError ? (
                <>
                  <p className="text-xs font-medium">File tidak ditemukan</p>
                  <p className="text-[11px]">Silakan unggah ulang</p>
                </>
              ) : (
                <p className="text-xs font-medium">Belum ada {label.toLowerCase()}</p>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="space-y-3 pb-4">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-96 w-full rounded-md" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-3 pb-4">
        <h1 className="text-xl font-semibold">Data Logo</h1>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-3">
          <AlertCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
          <span className="text-xs text-destructive">{error}</span>
          <button
            type="button"
            onClick={fetchLogo}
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
      <h1 className="text-xl font-semibold">Data Logo</h1>

      <form onSubmit={handleSubmit}>
        <div className="rounded-md border border-foreground/30 bg-card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-foreground/30 bg-table-header px-3 py-2 text-table-header-foreground">
            <div className="flex items-center gap-2">
              <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <h2 className="text-sm font-semibold">Unggah Logo</h2>
            </div>
            <p className="text-[11px] font-medium">Gambar maksimal 2MB</p>
          </div>

          <div className="space-y-3 p-3">
            <div className="max-w-md space-y-1.5">
              <Label htmlFor="sekolah_id" className="text-xs font-semibold">Pilih Sekolah *</Label>
              <Select value={selectedSekolahId} onValueChange={setSelectedSekolahId}>
                <SelectTrigger id="sekolah_id" aria-label="Pilih sekolah">
                  <SelectValue placeholder="Pilih sekolah" />
                </SelectTrigger>
                <SelectContent>
                  {sekolahList.map((sekolah) => (
                    <SelectItem key={sekolah.sekolah_id} value={sekolah.sekolah_id}>
                      {sekolah.nama} {sekolah.npsn ? `(${sekolah.npsn})` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="logo_pemda" className="text-xs font-semibold">Logo Pemda</Label>
                {renderImagePreview(logo?.logo_pemda || null, previewPemda, 'Logo Pemda', 'pemda')}
                <Input
                  id="logo_pemda"
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileChange(e, 'pemda')}
                  disabled={uploading}
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="logo_sek" className="text-xs font-semibold">Logo Sekolah</Label>
                {renderImagePreview(logo?.logo_sek || null, previewSek, 'Logo Sekolah', 'sek')}
                <Input
                  id="logo_sek"
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileChange(e, 'sek')}
                  disabled={uploading}
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ttd_kepsek" className="text-xs font-semibold">Tanda Tangan Kepala Sekolah</Label>
                {renderImagePreview(logo?.ttd_kepsek || null, previewTtd, 'TTD Kepala Sekolah', 'ttd')}
                <Input
                  id="ttd_kepsek"
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileChange(e, 'ttd')}
                  disabled={uploading}
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="kop_sekolah" className="text-xs font-semibold">Kop Sekolah</Label>
                {renderImagePreview(logo?.kop_sekolah || null, previewKop, 'Kop Sekolah', 'kop')}
                <Input
                  id="kop_sekolah"
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileChange(e, 'kop')}
                  disabled={uploading}
                  className="text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end border-t border-foreground/20 pt-3">
              <Button type="submit" disabled={uploading} aria-label="Unggah logo">
                {uploading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                    Mengunggah...
                  </>
                ) : (
                  <>
                    <Upload className="mr-2 h-4 w-4" aria-hidden="true" />
                    Unggah Logo
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
