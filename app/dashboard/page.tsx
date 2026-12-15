'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { getCurrentUser } from '@/lib/auth-client';
import type { User } from '@/lib/db';
import {
  GraduationCap,
  UserCheck,
  BookOpen,
  FileText,
  RefreshCw,
  School,
  Calendar,
  Printer,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Clock,
  User as UserIcon,
  Database,
} from 'lucide-react';
import Link from 'next/link';
import { useSemester } from '@/components/providers/semester-context';

interface DashboardStats {
  totalSiswa: number;
  totalGuru: number;
  totalKelas: number;
}

interface SyncStatus {
  hasEverSynced: boolean;
  relativeTime: string | null;
  formattedTimestamp: string | null;
  status: 'success' | 'failed' | 'error' | null;
  tablesSynced: number | null;
  recordsProcessed: number | null;
  durationMs: number | null;
  user: string | null;
  message: string | null;
  loading: boolean;
  error: boolean;
}

export default function DashboardPage() {
  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState<DashboardStats>({
    totalSiswa: 0,
    totalGuru: 0,
    totalKelas: 0,
  });
  const [loading, setLoading] = useState(true);
  const [statsError, setStatsError] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({
    hasEverSynced: false,
    relativeTime: null,
    formattedTimestamp: null,
    status: null,
    tablesSynced: null,
    recordsProcessed: null,
    durationMs: null,
    user: null,
    message: null,
    loading: true,
    error: false,
  });

  useEffect(() => {
    const loadUser = async () => {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
    };
    loadUser();
  }, []);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setStatsError(false);
    try {
      const [siswaRes, guruRes, kelasRes] = await Promise.all([
        fetch('/api/siswa'),
        fetch('/api/guru'),
        fetch('/api/kelas'),
      ]);
      if (!siswaRes.ok || !guruRes.ok || !kelasRes.ok) {
        setStatsError(true);
        return;
      }
      const siswaData = await siswaRes.json();
      const guruData = await guruRes.json();
      const kelasData = await kelasRes.json();
      setStats({
        totalSiswa: siswaData.siswa?.length || 0,
        totalGuru: guruData.guru?.length || 0,
        totalKelas: kelasData.kelas?.length || 0,
      });
    } catch {
      setStatsError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    const fetchSyncStatus = async () => {
      try {
        const res = await fetch('/api/sync/status', { cache: 'no-store' });
        if (!res.ok) {
          setSyncStatus(prev => ({ ...prev, loading: false, error: true }));
          return;
        }
        const data = await res.json();
        setSyncStatus({
          hasEverSynced: data.hasEverSynced ?? false,
          relativeTime: data.relativeTime ?? null,
          formattedTimestamp: data.formattedTimestamp ?? null,
          status: data.metadata?.last_sync_status ?? null,
          tablesSynced: data.metadata?.last_tables_synced ?? null,
          recordsProcessed: data.metadata?.last_records_processed ?? null,
          durationMs: data.metadata?.last_sync_duration_ms ?? null,
          user: data.metadata?.last_sync_by ?? null,
          message: data.metadata?.last_sync_message ?? null,
          loading: false,
          error: false,
        });
      } catch (err) {
        console.error('Error fetching sync status:', err);
        setSyncStatus(prev => ({ ...prev, loading: false, error: true }));
      }
    };
    fetchSyncStatus();
  }, []);

  const statisticsCards = [
    {
      title: 'Total Siswa',
      value: loading ? null : stats.totalSiswa,
      description: 'Siswa terdaftar',
      icon: GraduationCap,
      href: '/dashboard/siswa',
    },
    {
      title: 'Total Guru',
      value: loading ? null : stats.totalGuru,
      description: 'Guru aktif',
      icon: UserCheck,
      href: '/dashboard/guru',
    },
    {
      title: 'Total Kelas',
      value: loading ? null : stats.totalKelas,
      description: 'Rombongan belajar',
      icon: BookOpen,
      href: '/dashboard/referensi/kelas',
    },
  ];

  const quickAccessAdmin = [
    {
      title: 'Data Sekolah',
      description: 'Kelola informasi sekolah',
      icon: School,
      href: '/dashboard/referensi/sekolah',
    },
    {
      title: 'Sync Data',
      description: 'Sinkronisasi database',
      icon: RefreshCw,
      href: '/dashboard/sync',
    },
    {
      title: 'Cetak Nilai',
      description: 'Pelengkap raport siswa',
      icon: Printer,
      href: '/dashboard/admin-cetak-nilai/pelengkap-raport',
    },
    {
      title: 'Tanggal Rapor',
      description: 'Atur tanggal rapor',
      icon: Calendar,
      href: '/dashboard/referensi/tanggalrapor',
    },
  ];

  const quickAccessGuru = [
    {
      title: 'Input Nilai',
      description: 'Input nilai siswa',
      icon: FileText,
      href: '/dashboard/nilai',
    },
    {
      title: 'Cetak Nilai',
      description: 'Pelengkap & nilai rapor siswa',
      icon: Printer,
      href: '/dashboard/cetak-nilai',
    },
    {
      title: 'Update Data Siswa',
      description: 'Lengkapi data siswa',
      icon: GraduationCap,
      href: '/dashboard/guru-input/update-data-siswa',
    },
    {
      title: 'Raport',
      description: 'Lihat raport siswa',
      icon: FileText,
      href: '/dashboard/nilai/raport',
    },
  ];

  const quickAccess = user?.level === 'Admin' ? quickAccessAdmin : quickAccessGuru;
  const isAdmin = user?.level === 'Admin';
  const { activeSemester } = useSemester();

  return (
    <div className="space-y-3 pb-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="text-xs text-foreground/80">
            {isAdmin
              ? 'Kelola data sekolah dan pantau sinkronisasi database'
              : 'Kelola nilai dan data siswa Anda'}
            {user?.nama ? `, masuk sebagai ${user.nama} (${user.level || '-'})` : ''}
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-md border border-foreground/30 bg-card px-3 py-2">
          <span className="text-xs text-foreground/80">Semester aktif</span>
          <span className="font-mono text-xs font-medium tabular-nums">{activeSemester?.nama_semester || '—'}</span>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-3" aria-busy={loading}>
        {loading && <p className="sr-only" role="status">Memuat jumlah siswa, guru, dan kelas...</p>}
        {statisticsCards.map((stat) => (
          <Link key={stat.title} href={stat.href} className="group">
            <div className="rounded-md border border-foreground/30 bg-card px-3 py-2.5 transition-colors hover:bg-muted/50">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold">{stat.title}</p>
                <stat.icon className="h-3.5 w-3.5 text-foreground/80" aria-hidden="true" />
              </div>
              {stat.value === null ? (
                <div className="mt-1 h-6 w-12 animate-pulse rounded-sm bg-muted" aria-hidden="true" />
              ) : (
                <p className="mt-0.5 text-xl font-semibold leading-tight tabular-nums">
                  {stat.value.toLocaleString('id-ID')}
                </p>
              )}
              <p className="text-[11px] text-foreground/80">{stat.description}</p>
            </div>
          </Link>
        ))}
      </div>

      {statsError && (
        <div role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2.5">
          <AlertCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
          <span className="text-xs text-destructive">Jumlah siswa, guru, dan kelas gagal dimuat. Periksa koneksi lalu coba lagi.</span>
          <Button variant="outline" size="sm" onClick={fetchStats} className="ml-auto">Coba lagi</Button>
        </div>
      )}

      <div>
        <h2 className="mb-2 text-base font-semibold">Akses cepat</h2>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {quickAccess.map((item) => (
            <Link key={item.title} href={item.href} className="group">
              <div className="flex h-full items-center gap-2.5 rounded-md border border-foreground/30 bg-card px-3 py-2 transition-colors hover:bg-muted/50">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-muted">
                  <item.icon className="h-4 w-4 text-foreground/80" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-semibold">{item.title}</span>
                  <span className="block truncate text-[11px] text-foreground/80">{item.description}</span>
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>

      <div className="grid gap-2 lg:grid-cols-3">
        <div className="overflow-hidden rounded-md border border-foreground/30 bg-card">
          <div className="flex items-center gap-2 border-b border-foreground/30 bg-table-header px-3 py-2 text-table-header-foreground">
            <UserIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Informasi akun</h2>
          </div>
          <dl className="divide-y divide-foreground/20">
            {[
              { label: 'Nama', value: user?.nama || '—', mono: false },
              { label: 'Username', value: user?.userid || '—', mono: true },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between gap-2 px-3 py-2">
                <dt className="text-[11px] text-foreground/80">{row.label}</dt>
                <dd className={`truncate text-xs font-medium ${row.mono ? 'font-mono tabular-nums' : ''}`}>{row.value}</dd>
              </div>
            ))}
            <div className="flex items-center justify-between gap-2 px-3 py-2">
              <dt className="text-[11px] text-foreground/80">Level</dt>
              <dd className={`rounded-sm px-1.5 py-0.5 text-[11px] font-medium ${
                isAdmin ? 'bg-primary/10 text-primary' : 'bg-muted text-foreground/80'
              }`}>
                {user?.level || '—'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 px-3 py-2">
              <dt className="text-[11px] text-foreground/80">Semester</dt>
              <dd className="text-[11px] font-medium">{activeSemester?.nama_semester || '—'}</dd>
            </div>
          </dl>
        </div>

        <div className="overflow-hidden rounded-md border border-foreground/30 bg-card lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-foreground/30 bg-table-header px-3 py-2 text-table-header-foreground">
            <div className="flex items-center gap-2">
              <Database className="h-3.5 w-3.5" aria-hidden="true" />
              <h2 className="text-sm font-semibold">Status sinkronisasi database</h2>
            </div>
            {isAdmin && (
              <Button asChild size="sm" variant="outline">
                <Link href="/dashboard/sync">
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Sinkron sekarang
                </Link>
              </Button>
            )}
          </div>

          <div className="p-3">
            {syncStatus.loading ? (
              <div className="flex items-center gap-2 rounded-md bg-muted/50 px-3 py-2" role="status">
                <Loader2 className="h-4 w-4 animate-spin text-foreground/80" aria-hidden="true" />
                <span className="text-xs text-foreground/80">Memuat status sinkronisasi...</span>
              </div>
            ) : syncStatus.error ? (
              <div role="alert" className="flex items-center gap-2 rounded-md bg-destructive/10 px-3 py-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
                <span className="text-xs text-destructive">Status sinkronisasi gagal dimuat. Muat ulang halaman untuk mencoba lagi.</span>
              </div>
            ) : !syncStatus.hasEverSynced ? (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md bg-muted/50 px-3 py-2">
                <Clock className="h-4 w-4 shrink-0 text-foreground/80" aria-hidden="true" />
                <span className="text-xs text-foreground/80">Database belum pernah disinkronkan.</span>
                {isAdmin && (
                  <Button asChild size="sm" variant="outline" className="ml-auto">
                    <Link href="/dashboard/sync">Sinkron sekarang</Link>
                  </Button>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <div className={`flex items-center gap-3 rounded-md px-3 py-2 ${
                  syncStatus.status === 'success' ? 'bg-muted/50' : 'bg-destructive/10'
                }`}>
                  {syncStatus.status === 'success' ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-sm px-1.5 py-0.5 text-[11px] font-medium ${
                        syncStatus.status === 'success'
                          ? 'bg-primary/10 text-primary'
                          : 'bg-destructive/10 text-destructive'
                      }`}>
                        {syncStatus.status === 'success' ? 'Berhasil' : 'Gagal'}
                      </span>
                      <span className="text-xs font-medium">{syncStatus.relativeTime || syncStatus.formattedTimestamp}</span>
                    </div>
                    {syncStatus.formattedTimestamp && (
                      <p className="mt-0.5 text-[11px] text-foreground/80">{syncStatus.formattedTimestamp}</p>
                    )}
                    {syncStatus.user && (
                      <p className="mt-0.5 text-[11px] text-foreground/80">
                        Oleh: <span className="font-medium text-foreground">{syncStatus.user}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: 'Tabel', value: syncStatus.tablesSynced ?? 0 },
                    { label: 'Record', value: (syncStatus.recordsProcessed ?? 0).toLocaleString('id-ID') },
                    {
                      label: 'Durasi',
                      value:
                        syncStatus.durationMs != null
                          ? syncStatus.durationMs < 1000
                            ? `${syncStatus.durationMs} ms`
                            : `${(syncStatus.durationMs / 1000).toFixed(1)} dtk`
                          : '—',
                    },
                  ].map((m) => (
                    <div key={m.label} className="rounded-md border border-foreground/25 bg-muted/50 px-2 py-2 text-center">
                      <p className="text-[11px] text-foreground/80">{m.label}</p>
                      <p className="mt-0.5 font-mono text-xs font-medium tabular-nums">{m.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
