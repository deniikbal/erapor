'use client';

import { useEffect, useState } from 'react';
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
  ArrowRight,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Clock,
  TrendingUp,
  Zap,
  User as UserIcon,
  BadgeCheck,
  Database,
  ChevronRight,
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

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [siswaRes, guruRes, kelasRes] = await Promise.all([
          fetch('/api/siswa'),
          fetch('/api/guru'),
          fetch('/api/kelas'),
        ]);
        const siswaData = await siswaRes.json();
        const guruData = await guruRes.json();
        const kelasData = await kelasRes.json();
        setStats({
          totalSiswa: siswaData.siswa?.length || 0,
          totalGuru: guruData.guru?.length || 0,
          totalKelas: kelasData.kelas?.length || 0,
        });
      } catch (error) {
        console.error('Error fetching stats:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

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
        <div>
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
            {isAdmin ? 'Dashboard Administrator' : 'Dashboard Guru'}
          </p>
          <h1 className="text-base font-semibold">{user?.nama || 'User'}</h1>
          <p className="text-[11px] text-muted-foreground">
            {isAdmin
              ? 'Kelola data sekolah dan pantau sinkronisasi database'
              : 'Kelola nilai dan data siswa Anda'}
          </p>
        </div>
        <div className="flex items-center gap-1.5 rounded-md border bg-card px-3 py-1.5">
          <TrendingUp className="h-3.5 w-3.5 text-muted-foreground" />
          <p className="text-xs text-muted-foreground">Semester Aktif</p>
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
              <p className="text-[10px] text-muted-foreground">{stat.description}</p>
            </div>
          </Link>
        ))}
      </div>

      {/* ── Quick Access ── */}
      <div>
        <div className="mb-2 flex items-center gap-1.5">
          <Zap className="h-3.5 w-3.5 text-muted-foreground" />
          <h2 className="text-xs font-medium">Akses Cepat</h2>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {quickAccess.map((item) => (
            <Link key={item.title} href={item.href}>
              <div className="flex items-center gap-2.5 rounded-md border bg-card px-3 py-2 transition-colors hover:bg-accent/40">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-sm bg-muted">
                  <item.icon className="h-3.5 w-3.5 text-muted-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="truncate text-xs font-medium">{item.title}</p>
                  <p className="truncate text-[10px] text-muted-foreground">{item.description}</p>
                </div>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/50" />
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
                <span className="text-[10px] text-muted-foreground">{row.label}</span>
                <span className={`text-xs font-medium ${row.mono ? 'font-mono' : ''}`}>
                  {row.value}
                </span>
              </div>
            ))}
            <div className="flex items-center justify-between px-4 py-3">
              <span className="text-[10px] text-muted-foreground">Level</span>
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                isAdmin ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'
              }`}>
                <BadgeCheck className="h-3 w-3" />
                {user?.level || '-'}
              </span>
            </div>
            <div className="flex items-center justify-between px-4 py-3">
              <span className="text-[10px] text-muted-foreground">Semester</span>
              <span className="text-[11px]">2025/2026 Genap</span>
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
                <Button size="sm" variant="outline" className="h-7 gap-1.5 px-2 text-[11px]">
                  <RefreshCw className="h-3 w-3" />
                  Sinkron Sekarang
                </Button>
              </Link>
            )}
          </div>

          <div className="p-4">
            {syncStatus.loading ? (
              <div className="flex items-center gap-3 rounded-md bg-muted/50 px-3 py-2">
                <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
                <span className="text-[11px] text-muted-foreground">Memuat status sinkronisasi...</span>
              </div>
            ) : syncStatus.error ? (
              <div className="flex items-center gap-3 rounded-md bg-destructive/10 px-3 py-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-red-500" />
                <span className="text-[11px] text-destructive">Tidak dapat memuat status sinkronisasi.</span>
              </div>
            ) : !syncStatus.hasEverSynced ? (
              <div className="flex items-center gap-3 rounded-md bg-amber-50/60 px-3 py-2">
                <Clock className="h-4 w-4 shrink-0 text-amber-600" />
                <span className="text-[12px] text-amber-700">
                  Belum pernah melakukan sinkronisasi.{' '}
                  {isAdmin && (
                    <Link href="/dashboard/sync" className="font-bold underline hover:text-amber-900">
                      Sinkron sekarang
                    </Link>
                  )}
                </span>
              </div>
            ) : (
              <div className="space-y-3">
                {/* status header */}
                <div className={`flex items-center gap-3 rounded-lg px-4 py-3 ${
                  syncStatus.status === 'success' ? 'bg-green-50' : 'bg-red-50'
                }`}>
                  {syncStatus.status === 'success' ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-green-600" />
                  ) : (
                    <AlertCircle className="h-5 w-5 shrink-0 text-red-500" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`inline-block rounded-sm px-1.5 py-0 text-[10px] font-medium ${
                        syncStatus.status === 'success'
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-destructive/10 text-destructive'
                      }`}>
                        {syncStatus.status === 'success' ? 'Berhasil' : 'Gagal'}
                      </span>
                      <span className="text-[11px] font-medium text-foreground">
                        {syncStatus.relativeTime || syncStatus.formattedTimestamp}
                      </span>
                    </div>
                    {syncStatus.formattedTimestamp && (
                      <p className="mt-0.5 text-[10px] text-slate-400">{syncStatus.formattedTimestamp}</p>
                    )}
                    {syncStatus.user && (
                      <p className="mt-0.5 text-[10px] text-slate-400">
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
                    <div key={m.label} className="rounded-lg border border-slate-100 bg-slate-50 p-2.5 text-center">
                      <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">{m.label}</p>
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
            <h4 className="flex items-center gap-1.5 text-[11px] font-semibold">
              <span className="inline-block h-2 w-2 rounded-full bg-foreground/60" />
              Admin
            </h4>
            <ul className="ml-3.5 space-y-1.5 text-[11px] text-slate-500 list-disc">
              <li>Kelola referensi &amp; sinkronisasi database</li>
              <li>Cetak pelengkap raport semua kelas</li>
              <li>Monitoring progres penilaian guru</li>
            </ul>
          </div>
          <div className="p-4 space-y-2">
            <h4 className="flex items-center gap-1.5 text-[11px] font-semibold">
              <span className="inline-block h-2 w-2 rounded-full bg-foreground/40" />
              Guru
            </h4>
            <ul className="ml-3.5 space-y-1.5 text-[11px] text-slate-500 list-disc">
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
