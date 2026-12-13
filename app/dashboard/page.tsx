'use client';

import { useCallback, useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
      accent: 'bg-muted',
    },
    {
      title: 'Sync Data',
      description: 'Sinkronisasi database',
      icon: RefreshCw,
      href: '/dashboard/sync',
      accent: 'bg-muted',
    },
    {
      title: 'Cetak Nilai',
      description: 'Pelengkap raport siswa',
      icon: Printer,
      href: '/dashboard/admin-cetak-nilai/pelengkap-raport',
      accent: 'bg-muted',
    },
    {
      title: 'Tanggal Rapor',
      description: 'Atur tanggal rapor',
      icon: Calendar,
      href: '/dashboard/referensi/tanggalrapor',
      accent: 'bg-muted',
    },
  ];

  const quickAccessGuru = [
    {
      title: 'Input Nilai',
      description: 'Input nilai siswa',
      icon: FileText,
      href: '/dashboard/nilai',
      accent: 'bg-muted',
    },
    {
      title: 'Cetak Nilai',
      description: 'Pelengkap & nilai rapor siswa',
      icon: Printer,
      href: '/dashboard/cetak-nilai',
      accent: 'bg-muted',
    },
    {
      title: 'Update Data Siswa',
      description: 'Lengkapi data siswa',
      icon: GraduationCap,
      href: '/dashboard/guru-input/update-data-siswa',
      accent: 'bg-muted',
    },
    {
      title: 'Raport',
      description: 'Lihat raport siswa',
      icon: FileText,
      href: '/dashboard/nilai/raport',
      accent: 'bg-muted',
    },
  ];

  const quickAccess = user?.level === 'Admin' ? quickAccessAdmin : quickAccessGuru;
  const isAdmin = user?.level === 'Admin';
  const { activeSemester } = useSemester();

  return (
    <div className="space-y-3 pb-4">

      {/* ── Header ── */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold leading-tight">Dashboard</h1>
          <p className="text-xs text-muted-foreground">
            {isAdmin
              ? 'Kelola data sekolah dan pantau sinkronisasi database'
              : 'Kelola nilai dan data siswa Anda'}
            {user?.nama ? ` — masuk sebagai ${user.nama} (${user.level || '-'})` : ''}
          </p>
        </div>
        <div className="flex items-center gap-1.5 rounded-md border bg-card px-3 py-2.5">
          <p className="text-xs text-muted-foreground">Semester aktif</p>
          <p className="text-xs font-semibold">{activeSemester?.nama_semester || '-'}</p>
        </div>
      </div>

      {/* ── Statistics Cards ── */}
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {statisticsCards.map((stat) => (
          <Link key={stat.title} href={stat.href}>
            <div className="rounded-md border bg-card px-3 py-2.5 transition-colors hover:bg-accent/40">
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
          </Link>
        ))}
      </div>

      {statsError && (
        <div role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2.5">
          <AlertCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
          <span className="text-xs text-destructive">
            Jumlah siswa, guru, dan kelas gagal dimuat.
          </span>
          <button
            type="button"
            onClick={fetchStats}
            className="inline-flex min-h-[44px] items-center text-xs font-semibold text-destructive underline underline-offset-2"
          >
            Coba lagi
          </button>
        </div>
      )}

      {/* ── Quick Access ── */}
      <div>
        <div className="mb-2 flex items-center gap-1.5">
          <h2 className="text-sm font-medium">Akses cepat</h2>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {quickAccess.map((item) => (
            <Link key={item.title} href={item.href}>
              <div className="flex min-h-[44px] items-center gap-2.5 rounded-md border bg-card px-3 py-2 transition-colors hover:bg-accent/40">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-muted">
                  <item.icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="truncate text-sm font-medium">{item.title}</p>
                  <p className="truncate text-[11px] text-muted-foreground">{item.description}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* ── Bottom Row: Info Sistem + Sync Status + Panduan ── */}
      <div className="grid gap-2 lg:grid-cols-3">

        {/* Informasi Sistem */}
        <div className="rounded-md border bg-card overflow-hidden">
          <div className="flex items-center gap-2 border-b bg-muted/50 px-3 py-2">
            <UserIcon className="h-3.5 w-3.5 text-muted-foreground" />
            <h3 className="text-xs font-medium">Informasi Akun</h3>
          </div>
          <div className="space-y-0 divide-y divide-border p-0">
            {[
              { label: 'Nama', value: user?.nama || '-', mono: false },
              { label: 'Username', value: user?.userid || '-', mono: true },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between px-4 py-3">
                <span className="text-[11px] text-muted-foreground">{row.label}</span>
                <span className={`text-xs font-medium ${row.mono ? 'font-mono' : ''}`}>
                  {row.value}
                </span>
              </div>
            ))}
            <div className="flex items-center justify-between px-4 py-3">
              <span className="text-[11px] text-muted-foreground">Level</span>
              <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                isAdmin ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'
              }`}>
                {user?.level || '-'}
              </span>
            </div>
            <div className="flex items-center justify-between px-4 py-3">
              <span className="text-[11px] text-muted-foreground">Semester</span>
              <span className="text-[11px] font-medium">{activeSemester?.nama_semester || '-'}</span>
            </div>
          </div>
        </div>

        {/* Status Sinkronisasi */}
        <div className="rounded-md border bg-card overflow-hidden lg:col-span-2">
          <div className="flex items-center justify-between border-b bg-muted/50 px-3 py-2">
            <div className="flex items-center gap-2">
              <Database className="h-3.5 w-3.5 text-muted-foreground" />
              <h3 className="text-xs font-medium">Status Sinkronisasi Database</h3>
            </div>
            {isAdmin && (
              <Link href="/dashboard/sync">
                <Button size="sm" variant="outline" className="h-11 gap-1.5 px-3 text-xs">
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Sinkron sekarang
                </Button>
              </Link>
            )}
          </div>

          <div className="p-4">
            {syncStatus.loading ? (
              <div className="flex items-center gap-3 rounded-md bg-muted px-3 py-2.5">
                <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" aria-hidden="true" />
                <span className="text-xs text-muted-foreground">Memuat status sinkronisasi...</span>
              </div>
            ) : syncStatus.error ? (
              <div role="alert" className="flex items-center gap-3 rounded-md bg-destructive/10 px-3 py-2.5">
                <AlertCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
                <span className="text-xs text-destructive">Tidak dapat memuat status sinkronisasi.</span>
              </div>
            ) : !syncStatus.hasEverSynced ? (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md bg-muted px-3 py-2.5">
                <Clock className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="text-xs text-foreground">Belum pernah melakukan sinkronisasi.</span>
                {isAdmin && (
                  <Link
                    href="/dashboard/sync"
                    className="inline-flex min-h-[44px] items-center text-xs font-medium text-primary underline underline-offset-2 hover:text-primary/80"
                  >
                    Sinkron sekarang
                  </Link>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {/* status header */}
                <div className={`flex items-center gap-3 rounded-md px-3 py-2.5 ${
                  syncStatus.status === 'success' ? 'bg-muted' : 'bg-destructive/10'
                }`}>
                  {syncStatus.status === 'success' ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="h-5 w-5 shrink-0 text-destructive" aria-hidden="true" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`inline-block rounded-sm px-1.5 py-0.5 text-[11px] font-medium ${
                        syncStatus.status === 'success'
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-destructive/10 text-destructive'
                      }`}>
                        {syncStatus.status === 'success' ? 'Berhasil' : 'Gagal'}
                      </span>
                      <span className="text-xs font-medium text-foreground">
                        {syncStatus.relativeTime || syncStatus.formattedTimestamp}
                      </span>
                    </div>
                    {syncStatus.formattedTimestamp && (
                      <p className="mt-0.5 text-[11px] text-muted-foreground">{syncStatus.formattedTimestamp}</p>
                    )}
                    {syncStatus.user && (
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        Oleh: <span className="font-medium text-foreground">{syncStatus.user}</span>
                      </p>
                    )}
                  </div>
                </div>

                {/* metric pills */}
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: 'Tabel', value: syncStatus.tablesSynced ?? 0, color: 'text-foreground' },
                    {
                      label: 'Record',
                      value: (syncStatus.recordsProcessed ?? 0).toLocaleString('id-ID'),
                      color: 'text-foreground',
                    },
                    {
                      label: 'Durasi',
                      value:
                        syncStatus.durationMs != null
                          ? syncStatus.durationMs < 1000
                            ? `${syncStatus.durationMs} ms`
                            : `${(syncStatus.durationMs / 1000).toFixed(1)} dtk`
                          : '-',
                      color: 'text-foreground',
                    },
                  ].map((m) => (
                    <div key={m.label} className="rounded-md border border-border bg-muted p-2.5 text-center">
                      <p className="text-[11px] text-muted-foreground">{m.label}</p>
                      <p className={`mt-0.5 text-sm font-semibold tabular-nums ${m.color}`}>{m.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Panduan Cepat ── */}
      <div className="rounded-md border bg-card overflow-hidden">
        <div className="border-b bg-muted/50 px-3 py-2">
          <h3 className="text-xs font-medium">Panduan Cepat</h3>
        </div>
        <div className="grid divide-y divide-border sm:grid-cols-2 sm:divide-x sm:divide-y-0 p-0">
          <div className="p-4 space-y-2">
            <h4 className="text-xs font-semibold">Admin</h4>
            <ul className="ml-3.5 space-y-1.5 text-xs text-muted-foreground list-disc">
              <li>Kelola referensi &amp; sinkronisasi database</li>
              <li>Cetak pelengkap raport semua kelas</li>
              <li>Monitoring progres penilaian guru</li>
            </ul>
          </div>
          <div className="p-4 space-y-2">
            <h4 className="text-xs font-semibold">Guru</h4>
            <ul className="ml-3.5 space-y-1.5 text-xs text-muted-foreground list-disc">
              <li>Input nilai per mata pelajaran &amp; ekstrakurikuler</li>
              <li>Lengkapi data siswa untuk wali kelas</li>
              <li>Cetak raport kelas dan lihat histori peringkat</li>
            </ul>
          </div>
        </div>
      </div>

    </div>
  );
}
