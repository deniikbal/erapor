'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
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
import { Loader2, RefreshCw, AlertCircle, Info, Power } from 'lucide-react';
import { useSemester } from '@/components/providers/semester-context';
import type { Semester } from '@/lib/db';

function formatTanggal(nilai: string | null | undefined): string | null {
  if (!nilai) return null;
  const tanggal = new Date(nilai);
  if (Number.isNaN(tanggal.getTime())) return null;
  return tanggal.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

function periodeSemester(s: Semester): string {
  const mulai = formatTanggal(s.tanggal_mulai);
  const selesai = formatTanggal(s.tanggal_selesai);
  if (mulai && selesai && mulai !== selesai) return `${mulai} s.d. ${selesai}`;
  return mulai ?? selesai ?? '-';
}

export default function SemesterSettingPage() {
  const { semesters, activeSemester, loading, error, refreshActiveSemester, updateActiveSemester } =
    useSemester();
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [kandidat, setKandidat] = useState<Semester | null>(null);

  const gantiSemester = async () => {
    if (!kandidat) return;
    const id = kandidat.semester_id;
    setKandidat(null);
    setUpdatingId(id);
    await updateActiveSemester(id);
    setUpdatingId(null);
  };

  return (
    <div className="space-y-3 pb-4">
      <div>
        <h1 className="text-xl font-semibold leading-tight">Semester</h1>
        <p className="text-xs font-medium text-foreground/80">
          Semester ini menentukan data yang tampil di modul Guru, Admin, dan filter rapor.
        </p>
      </div>

      {activeSemester && (
        <div className="rounded-md bg-primary px-4 py-4 text-primary-foreground">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="flex items-center gap-2 text-[11px] font-semibold">
                <span className="h-2 w-2 shrink-0 rounded-full bg-accent-bright" aria-hidden="true" />
                Semester aktif
              </p>
              <p className="mt-1 text-xl font-semibold leading-tight">{activeSemester.nama_semester}</p>
              <p className="mt-1 text-xs">Periode {periodeSemester(activeSemester)}</p>
            </div>
            <p className="font-mono text-xs tabular-nums">Kode {activeSemester.semester_id}</p>
          </div>
        </div>
      )}

      {semesters.length > 1 && (
        <ol className="flex gap-2 overflow-x-auto rounded-md border border-foreground/30 bg-card px-4 py-3" aria-label="Linimasa semester">
          {[...semesters]
            .sort((a, b) => a.semester_id.localeCompare(b.semester_id))
            .map((s, i, arr) => {
              const isActive = activeSemester?.semester_id === s.semester_id;
              return (
                <li key={s.semester_id} aria-current={isActive ? 'true' : undefined} className="relative min-w-[150px] flex-1 px-1 pt-1">
                  <span className={`absolute left-4 right-0 top-[9px] h-px bg-foreground/25 ${i === arr.length - 1 ? 'hidden' : ''}`} aria-hidden="true" />
                  <span
                    className={`relative block h-2.5 w-2.5 rounded-full border-2 ${isActive ? 'border-chart-2 bg-chart-2' : 'border-foreground/50 bg-card'}`}
                    aria-hidden="true"
                  />
                  <p className={`mt-2 text-[11px] leading-tight ${isActive ? 'font-semibold text-foreground' : 'font-medium text-foreground/80'}`}>
                    {s.nama_semester}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] tabular-nums text-foreground/80">{s.semester_id}</p>
                </li>
              );
            })}
        </ol>
      )}

      <div className="rounded-md border border-foreground/30 bg-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-foreground/30 px-3 py-2">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-medium">Daftar semester</h2>
            {!loading && semesters.length > 0 && (
              <span className="rounded-sm bg-muted px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-foreground/80">
                {semesters.length}
              </span>
            )}
          </div>
          <Button
            variant="outline"
            onClick={refreshActiveSemester}
            disabled={loading}
            aria-label="Muat ulang"
            title="Muat ulang"
            className="w-11 border-foreground/40 p-0"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          </Button>
        </div>

        {error ? (
          <div role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-3">
            <AlertCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
            <span className="text-xs text-destructive">Data semester gagal dimuat.</span>
            <button
              type="button"
              onClick={refreshActiveSemester}
              className="inline-flex min-h-[44px] items-center text-xs font-semibold text-destructive underline underline-offset-2"
            >
              Coba lagi
            </button>
          </div>
        ) : loading && semesters.length === 0 ? (
          <div className="flex items-center justify-center gap-2 py-12">
            <Loader2 className="h-4 w-4 animate-spin text-foreground/80" aria-hidden="true" />
            <p className="text-xs font-medium text-foreground/80">Memuat data semester...</p>
          </div>
        ) : semesters.length === 0 ? (
          <div className="px-3 py-12 text-center">
            <p className="text-xs text-muted-foreground">
              Belum ada data semester. Jalankan sinkronisasi dari e-Rapor, lalu klik Muat ulang.
            </p>
          </div>
        ) : (
          <Table className="[&_tr]:border-foreground/25">
            <TableHeader className="bg-table-header [&_th]:text-table-header-foreground">
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-[88px]">Kode</TableHead>
                <TableHead>Semester</TableHead>
                <TableHead>Periode</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead className="text-right pr-3">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {semesters.map((s) => {
                const isActive = activeSemester?.semester_id === s.semester_id;
                const isUpdating = updatingId === s.semester_id;
                return (
                  <TableRow key={s.semester_id} className={isActive ? 'bg-muted shadow-[inset_3px_0_0_hsl(var(--primary))]' : 'hover:bg-muted/50'}>
                    <TableCell className="py-1.5 text-xs font-mono tabular-nums text-foreground/80">
                      {s.semester_id}
                    </TableCell>
                    <TableCell className="py-1.5 text-xs font-medium">{s.nama_semester}</TableCell>
                    <TableCell className="py-1.5 text-xs text-foreground/80">
                      {periodeSemester(s)}
                    </TableCell>
                    <TableCell className="py-1.5 text-center">
                      {isActive ? (
                        <Badge className="bg-primary px-2 py-0.5 text-[11px] font-medium text-primary-foreground">
                          Aktif
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="border-foreground/40 bg-background px-2 py-0.5 text-[11px] font-medium text-foreground/80"
                        >
                          Tidak aktif
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="py-1.5 text-right pr-3">
                      {isActive ? (
                        <span className="text-xs font-medium text-foreground/80">Sedang dipakai</span>
                      ) : (
                        <Button
                          size="sm"
                          disabled={isUpdating}
                          onClick={() => setKandidat(s)}
                          aria-label={`Jadikan ${s.nama_semester} semester aktif`}
                          title="Jadikan aktif"
                          className="h-8 w-8 p-0 [@media(pointer:coarse)]:[@media(pointer:coarse)]:w-11"
                        >
                          {isUpdating ? (
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <Power className="h-4 w-4" aria-hidden="true" />
                          )}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>

      <div className="flex gap-2 rounded-md border border-foreground/30 bg-muted/40 px-3 py-2">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-foreground/80" aria-hidden="true" />
        <p className="text-xs leading-relaxed text-foreground/80">
          Mengganti semester aktif langsung mengubah nilai yang tampil untuk semua guru dan admin.
        </p>
      </div>

      <AlertDialog open={!!kandidat} onOpenChange={(buka) => !buka && setKandidat(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Jadikan {kandidat?.nama_semester} semester aktif?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs">
              Semua modul Guru, Admin, dan filter raport langsung memakai semester ini. Data nilai
              pada semester sebelumnya tetap tersimpan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="text-xs">Batal</AlertDialogCancel>
            <AlertDialogAction className="text-xs" onClick={gantiSemester}>
              Jadikan aktif
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
