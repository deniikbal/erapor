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
  Calendar,
  Loader2,
  RefreshCw,
  Info,
  CheckCircle2,
  ChevronRight,
  GraduationCap,
} from 'lucide-react';
import { useSemester } from '@/components/providers/semester-context';

export default function SemesterSettingPage() {
  const { semesters, activeSemester, loading, refreshActiveSemester, updateActiveSemester } = useSemester();
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const handleSetActive = async (semesterId: string) => {
    setUpdatingId(semesterId);
    await updateActiveSemester(semesterId);
    setUpdatingId(null);
  };

  return (
    <div className="space-y-3 pb-4">

      {/* ── Header + Semester Aktif ── */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-base font-semibold">Pengaturan Semester</h1>
          <p className="text-xs text-muted-foreground">Semester aktif dipakai global oleh seluruh sistem</p>
        </div>
        {activeSemester && (
          <div className="flex items-center gap-2 rounded-md border bg-card px-3 py-1.5">
            <CheckCircle2 className="h-4 w-4 text-foreground" />
            <div>
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Semester Aktif</p>
              <p className="text-xs font-semibold">{activeSemester.nama_semester} · {activeSemester.tahun_ajaran_id}</p>
            </div>
          </div>
        )}
      </div>

      {/* ── Tabel Semester ── */}
      <div className="rounded-md border bg-card overflow-hidden">
        <div className="flex items-center justify-between border-b px-3 py-2">
          <div className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
            <h3 className="text-xs font-medium">Daftar Semester</h3>
            {!loading && semesters.length > 0 && (
              <span className="rounded-sm bg-muted px-1.5 py-0.5 text-[10px] tabular-nums text-muted-foreground">
                {semesters.length}
              </span>
            )}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={refreshActiveSemester}
            disabled={loading}
            className="h-7 gap-1.5 px-2 text-[11px]"
          >
            <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {/* content */}
        {loading && semesters.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-[#1e3a8a]" />
            <p className="text-[12px] text-slate-400 animate-pulse">Memuat data semester...</p>
          </div>
        ) : (
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-[90px]">ID</TableHead>
                <TableHead>Nama Semester</TableHead>
                <TableHead>Tahun Ajaran</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead className="text-right pr-3">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {semesters.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-16 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <GraduationCap className="h-8 w-8 text-slate-200" />
                      <p className="text-[12px] text-slate-400">Tidak ada data semester ditemukan.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                semesters.map((s) => {
                  const isActive = activeSemester?.semester_id === s.semester_id;
                  const isUpdating = updatingId === s.semester_id;
                  return (
                    <TableRow
                      key={s.semester_id}
                      className={isActive ? 'bg-[#E6F4EA]/60 border-l-2 border-l-primary' : 'hover:bg-muted/50'}
                    >
                      <TableCell className="text-[11px] font-mono text-muted-foreground">
                        {s.semester_id}
                      </TableCell>
                      <TableCell className="py-3">
                        <div className="flex items-center gap-2">
                          {isActive && (
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-foreground" />
                          )}
                          <span className={`text-[11px] ${isActive ? 'font-semibold text-foreground' : 'text-foreground/80'}`}>
                            {s.nama_semester}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="py-3">
                        <span className="rounded-sm bg-muted px-1.5 py-0.5 text-[11px] tabular-nums text-muted-foreground">
                          {s.tahun_ajaran_id}
                        </span>
                      </TableCell>
                      <TableCell className="py-3 text-center">
                        {isActive ? (
                          <Badge className="bg-primary text-primary-foreground px-1.5 py-0 text-[10px]">
                            AKTIF
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="px-1.5 py-0 text-[10px] text-muted-foreground">
                            Non-aktif
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="py-3 text-right pr-4">
                        {isActive ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                            <CheckCircle2 className="h-3 w-3" />
                            Sedang Aktif
                          </span>
                        ) : (
                          <Button
                            size="sm"
                            disabled={isUpdating}
                            onClick={() => handleSetActive(s.semester_id)}
                            className="h-7 gap-1 px-2.5 text-[11px]"
                          >
                            {isUpdating ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <>
                                Pilih
                                <ChevronRight className="h-3 w-3" />
                              </>
                            )}
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        )}
      </div>

      {/* ── Info Box ── */}
      <div className="flex gap-2 rounded-md border bg-muted/40 px-3 py-2">
        <Info className="h-3.5 w-3.5 shrink-0 text-muted-foreground mt-0.5" />
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Perubahan semester bersifat global dan langsung memengaruhi seluruh modul Guru, Admin, serta filter raport.
        </p>
      </div>

    </div>
  );
}
