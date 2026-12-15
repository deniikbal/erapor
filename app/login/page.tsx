'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { saveCurrentUser } from '@/lib/auth-client';
import { Loader2, Eye, EyeOff, AlertCircle, MapPin } from 'lucide-react';
import type { Semester, Sekolah as SekolahType } from '@/lib/db';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [sekolahs, setSekolahs] = useState<SekolahType[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [selectedSemester, setSelectedSemester] = useState<string>('');
  const [fetchingData, setFetchingData] = useState(true);
  const [dataError, setDataError] = useState('');

  const router = useRouter();

  const fetchData = useCallback(async () => {
    setFetchingData(true);
    setDataError('');
    try {
      const [resSekolah, resSemester] = await Promise.all([
        fetch('/api/sekolah'),
        fetch('/api/semester')
      ]);

      if (!resSekolah.ok || !resSemester.ok) {
        setDataError('Data sekolah atau semester gagal dimuat. Periksa koneksi lalu coba lagi.');
        return;
      }

      const dataSekolah = await resSekolah.json();
      const dataSemester = await resSemester.json();

      if (dataSekolah.sekolah) {
        // Wrap in array if it's a single object
        const schools = Array.isArray(dataSekolah.sekolah) ? dataSekolah.sekolah : [dataSekolah.sekolah];
        setSekolahs(schools);
      }

      if (dataSemester.data) {
        setSemesters(dataSemester.data);
        const activeSms = dataSemester.data.find((s: Semester) => s.periode_aktif === '1');
        if (activeSms) setSelectedSemester(activeSms.semester_id);
        else if (dataSemester.data.length > 0) setSelectedSemester(dataSemester.data[0].semester_id);
      }
    } catch {
      setDataError('Data sekolah atau semester gagal dimuat. Periksa koneksi lalu coba lagi.');
    } finally {
      setFetchingData(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSemester) {
      setError('Pilih semester lebih dulu.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username,
          password,
          semester_id: selectedSemester
        }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        setError(data.error || 'Nama pengguna atau kata sandi tidak cocok.');
        setLoading(false);
        return;
      }

      saveCurrentUser(data.user);
      router.push('/dashboard');
    } catch {
      setError('Server tidak merespons. Periksa koneksi lalu coba lagi.');
      setLoading(false);
    }
  };

  const noData = !fetchingData && !dataError && (sekolahs.length === 0 || semesters.length === 0);
  const sekolah = sekolahs[0];
  const formDisabled = loading || fetchingData || !!dataError;

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-8">
      <img
        src="/img/login.jpeg"
        alt=""
        width={1280}
        height={722}
        fetchPriority="high"
        className="absolute inset-0 h-full w-full scale-105 object-cover blur-sm"
      />
      <div className="absolute inset-0 bg-foreground/30" aria-hidden="true" />
      <div className="absolute inset-0 bg-foreground/25 backdrop-blur-sm" aria-hidden="true" />

      <div className="relative w-full max-w-[380px]">
        <div className="overflow-hidden rounded-md border border-foreground/30 bg-card">
          <div className="flex items-start justify-between gap-3 border-b border-foreground/20 px-4 py-3">
            <div className="flex min-w-0 flex-col gap-0.5">
              <p className="flex items-center gap-2 text-[11px] font-semibold text-primary">
                <span className="h-2 w-2 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                e-Rapor
              </p>
              <p className="truncate text-sm font-semibold">{sekolah?.nama || 'Sekolah'}</p>
              <p className="truncate text-[11px] text-foreground/80">
                {[sekolah?.kab_kota, sekolah?.propinsi].filter(Boolean).join(', ') || 'Sistem penilaian sekolah'}
              </p>
            </div>
            <p className="shrink-0 text-right text-[11px] text-foreground/80">
              <span className="block font-semibold">NPSN</span>
              <span className="font-mono tabular-nums">{sekolah?.npsn || '—'}</span>
            </p>
          </div>

          <div className="flex flex-col gap-3 px-4 py-4">
            <div className="flex flex-col gap-1">
              <h1 className="text-xl font-semibold">Masuk</h1>
              <p className="text-xs text-foreground/80">Gunakan akun sekolah untuk melanjutkan.</p>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="username" className="text-xs font-semibold">Nama pengguna</Label>
                <Input
                  id="username"
                  type="text"
                  autoComplete="username"
                  placeholder="Nama pengguna"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  disabled={formDisabled}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="password" className="text-xs font-semibold">Kata sandi</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Kata sandi"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    disabled={formDisabled}
                    className="pr-9"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    aria-pressed={showPassword}
                    title={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    className="absolute right-0 top-0 flex h-8 w-8 items-center justify-center rounded-sm text-foreground/80 transition-colors hover:text-primary disabled:opacity-50"
                    disabled={formDisabled}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="semester" className="text-xs font-semibold">Semester</Label>
                <Select
                  key={`semester-${semesters.length}`}
                  value={selectedSemester}
                  onValueChange={setSelectedSemester}
                  disabled={formDisabled || semesters.length === 0}
                >
                  <SelectTrigger id="semester" aria-label="Pilih semester">
                    <SelectValue placeholder="Pilih semester" />
                  </SelectTrigger>
                  <SelectContent>
                    {semesters.map((s) => (
                      <SelectItem key={s.semester_id} value={s.semester_id}>{s.nama_semester}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {fetchingData && !dataError && (
                <div className="flex items-center gap-2 rounded-md bg-muted/50 px-3 py-2" role="status">
                  <Loader2 className="h-4 w-4 animate-spin text-foreground/80" aria-hidden="true" />
                  <span className="text-xs text-foreground/80">Memuat data sekolah dan semester...</span>
                </div>
              )}

              {dataError && (
                <div role="alert" className="flex flex-col gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2">
                  <p className="flex items-start gap-2 text-xs text-destructive">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {dataError}
                  </p>
                  <Button type="button" variant="outline" size="sm" onClick={fetchData}>Coba lagi</Button>
                </div>
              )}

              {noData && !error && (
                <p className="rounded-md border border-foreground/30 bg-muted/50 px-3 py-2 text-xs text-foreground/80">
                  Belum ada sekolah atau semester yang bisa dipakai. Hubungi admin sekolah.
                </p>
              )}

              {error && (
                <div role="alert" className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-destructive" aria-hidden="true" />
                  <p className="text-xs text-destructive">{error}</p>
                </div>
              )}

              <Button type="submit" className="mt-1 w-full" disabled={formDisabled}>
                {loading ? (
                  <><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Memeriksa akun...</>
                ) : (
                  'Masuk'
                )}
              </Button>
            </form>

            <div className="flex flex-col gap-1 border-t border-foreground/20 pt-3 text-[11px] text-foreground/80">
              <p className="flex items-start gap-1.5">
                <MapPin className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                {[sekolah?.alamat, sekolah?.kelurahan, sekolah?.kecamatan].filter(Boolean).join(', ') || 'Alamat sekolah belum diisi'}
              </p>
              <p>Lupa kata sandi atau akun belum aktif? Hubungi admin sekolah.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
