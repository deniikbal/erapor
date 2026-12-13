'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { saveCurrentUser } from '@/lib/auth-client';
import { Loader2, Eye, EyeOff } from 'lucide-react';
import type { Semester, Sekolah as SekolahType } from '@/lib/db';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [sekolahs, setSekolahs] = useState<SekolahType[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [selectedSekolah, setSelectedSekolah] = useState<string>('');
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
        if (schools.length > 0) setSelectedSekolah(schools[0].sekolah_id);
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
      setError('Silakan pilih semester terlebih dahulu');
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
        setError(data.error || 'Login gagal');
        setLoading(false);
        return;
      }

      saveCurrentUser(data.user);
      router.push('/dashboard');
    } catch {
      setError('Terjadi kesalahan yang tidak terduga');
      setLoading(false);
    }
  };

  const noData = !fetchingData && !dataError && (sekolahs.length === 0 || semesters.length === 0);

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-white overflow-hidden relative font-sans">
      {/* Kolom kiri: foto sekolah, hanya desktop */}
      <div className="hidden lg:flex lg:flex-[2.5] relative bg-[#f8fafc] border-r border-border items-center justify-center p-8">
        <div className="relative w-full h-full max-h-[85vh] rounded-md overflow-hidden border border-border">
          <img
            src="/img/login.jpeg"
            alt="Gedung SMAN 1 Bantarujeg"
            width={1280}
            height={722}
            fetchPriority="high"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* Kolom kanan: form login */}
      <main className="flex-1 lg:flex-[1] flex flex-col justify-center items-center p-6 sm:p-12 bg-white relative">
        <div className="w-full max-w-[420px] space-y-6">
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">Masuk ke e-Rapor</h1>
            <p className="text-sm text-muted-foreground">Gunakan akun sekolah Anda untuk melanjutkan.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Username */}
            <div className="flex border border-border rounded-md overflow-hidden group focus-within:ring-2 focus-within:ring-ring focus-within:border-primary transition-colors bg-white">
              <div className="bg-muted px-4 flex items-center justify-center border-r border-border min-w-[110px]">
                <Label htmlFor="username" className="text-xs font-semibold text-foreground">Username</Label>
              </div>
              <Input
                id="username"
                type="text"
                placeholder="username akun sekolah"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                disabled={loading}
                className="border-none bg-transparent focus-visible:ring-0 h-11 text-sm font-medium text-foreground placeholder:text-muted-foreground"
              />
            </div>

            {/* Password */}
            <div className="flex border border-border rounded-md overflow-hidden group focus-within:ring-2 focus-within:ring-ring focus-within:border-primary transition-colors bg-white">
              <div className="bg-muted px-4 flex items-center justify-center border-r border-border min-w-[110px]">
                <Label htmlFor="password" className="text-xs font-semibold text-foreground">Kata sandi</Label>
              </div>
              <div className="flex-1 flex items-center pr-1">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="kata sandi"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={loading}
                  className="border-none bg-transparent focus-visible:ring-0 h-11 text-sm font-medium text-foreground placeholder:text-muted-foreground"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  aria-pressed={showPassword}
                  className="inline-flex items-center justify-center h-11 w-11 shrink-0 rounded text-muted-foreground hover:text-primary hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors"
                  disabled={loading}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {/* Sekolah Select */}
            <div className="flex border border-border rounded-md overflow-hidden group focus-within:ring-2 focus-within:ring-ring focus-within:border-primary transition-colors">
              <div className="bg-muted px-4 flex items-center justify-center border-r border-border min-w-[110px]">
                <Label htmlFor="sekolah" className="text-xs font-semibold text-foreground">Sekolah</Label>
              </div>
              <Select
                key={`sekolah-${sekolahs.length}`}
                value={selectedSekolah}
                onValueChange={setSelectedSekolah}
                disabled={loading || fetchingData || !!dataError || sekolahs.length === 0}
              >
                <SelectTrigger
                  id="sekolah"
                  className="border-none bg-white focus:ring-0 h-11 text-sm font-medium text-foreground rounded-none"
                >
                  <SelectValue placeholder={fetchingData ? 'Memuat...' : 'Pilih sekolah'} />
                </SelectTrigger>
                <SelectContent className="font-sans text-sm">
                  {sekolahs.map((s) => (
                    <SelectItem key={s.sekolah_id} value={s.sekolah_id} className="text-xs">
                      {s.nama}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Semester Select */}
            <div className="flex border border-border rounded-md overflow-hidden group focus-within:ring-2 focus-within:ring-ring focus-within:border-primary transition-colors">
              <div className="bg-muted px-4 flex items-center justify-center border-r border-border min-w-[110px]">
                <Label htmlFor="semester" className="text-xs font-semibold text-foreground">Semester</Label>
              </div>
              <Select
                key={`semester-${semesters.length}`}
                value={selectedSemester}
                onValueChange={setSelectedSemester}
                disabled={loading || fetchingData || !!dataError || semesters.length === 0}
              >
                <SelectTrigger
                  id="semester"
                  className="border-none bg-white focus:ring-0 h-11 text-sm font-medium text-foreground rounded-none"
                >
                  <SelectValue placeholder={fetchingData ? 'Memuat...' : 'Pilih semester'} />
                </SelectTrigger>
                <SelectContent className="font-sans text-sm">
                  {semesters.map((s) => (
                    <SelectItem key={s.semester_id} value={s.semester_id} className="text-xs">
                      {s.nama_semester}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {dataError && (
              <Alert variant="destructive" className="py-2 text-xs">
                <AlertDescription className="flex flex-col items-start gap-2">
                  <span>{dataError}</span>
                  <button
                    type="button"
                    onClick={fetchData}
                    className="inline-flex items-center justify-center h-11 px-4 rounded-md bg-destructive text-destructive-foreground text-xs font-semibold"
                  >
                    Coba lagi
                  </button>
                </AlertDescription>
              </Alert>
            )}

            {noData && !error && (
              <p className="text-xs text-muted-foreground">
                Belum ada data sekolah atau semester yang bisa dipakai. Hubungi admin sekolah.
              </p>
            )}

            {error && (
              <Alert variant="destructive" className="py-2 text-xs">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <Button
              type="submit"
              className="w-full h-11 bg-primary hover:bg-primary/90 text-primary-foreground font-medium text-sm rounded-md transition-colors flex items-center justify-center gap-2"
              disabled={loading || fetchingData || !!dataError}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Memproses...</span>
                </>
              ) : (
                <span>Masuk</span>
              )}
            </Button>
          </form>
        </div>
      </main>
    </div>
  );
}
