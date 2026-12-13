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
import { Loader2, RefreshCw, AlertCircle, Info } from 'lucide-react';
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
        <p className="text-xs text-muted-foreground">
          Semester aktif dipakai bersama oleh semua modul Guru, Admin, dan filter raport.
        </p>
      </div>

      <div className="rounded-md border bg-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-medium">Daftar semester</h2>
            {!loading && semesters.length > 0 && (
              <span className="rounded-sm bg-muted px-1.5 py-0.5 text-[11px] tabular-nums text-muted-foreground">
                {semesters.length}
              </span>
            )}
          </div>
          <Button
            variant="outline"
            onClick={refreshActiveSemester}
            disabled={loading}
            className="h-11 gap-1.5 px-3 text-xs"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            Muat ulang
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
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" aria-hidden="true" />
            <p className="text-xs text-muted-foreground">Memuat data semester...</p>
          </div>
        ) : semesters.length === 0 ? (
          <div className="px-3 py-12 text-center">
            <p className="text-xs text-muted-foreground">
              Belum ada data semester. Jalankan sinkronisasi dari e-Rapor lalu muat ulang.
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader className="bg-muted/50">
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
                  <TableRow key={s.semester_id} className={isActive ? 'bg-muted/60' : 'hover:bg-muted/50'}>
                    <TableCell className="py-3 text-xs font-mono tabular-nums text-muted-foreground">
                      {s.semester_id}
                    </TableCell>
                    <TableCell className="py-3 text-xs font-medium">{s.nama_semester}</TableCell>
                    <TableCell className="py-3 text-xs text-muted-foreground">
                      {periodeSemester(s)}
                    </TableCell>
                    <TableCell className="py-3 text-center">
                      {isActive ? (
                        <Badge className="bg-primary px-2 py-0.5 text-[11px] font-medium text-primary-foreground">
                          Aktif
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
                        >
                          Tidak aktif
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="py-3 text-right pr-3">
                      {isActive ? (
                        <span className="text-xs text-muted-foreground">Sedang dipakai</span>
                      ) : (
                        <Button
                          size="sm"
                          disabled={isUpdating}
                          onClick={() => setKandidat(s)}
                          className="h-11 px-3 text-xs"
                        >
                          {isUpdating ? (
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          ) : (
                            'Jadikan aktif'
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

      <div className="flex gap-2 rounded-md border bg-muted/40 px-3 py-2">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <p className="text-xs leading-relaxed text-muted-foreground">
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
            <AlertDialogCancel className="h-11 text-xs">Batal</AlertDialogCancel>
            <AlertDialogAction className="h-11 text-xs" onClick={gantiSemester}>
              Ya, jadikan aktif
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
