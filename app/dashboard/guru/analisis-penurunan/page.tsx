'use client';

import { useEffect, useState, useCallback } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth-client';
import { KetuntasanRaporTable, type ClassInfo } from '@/components/ketuntasan-rapor-table';

export default function GuruPerkembanganNilaiPage() {
    const [classes, setClasses] = useState<ClassInfo[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const loadClasses = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const currentUser = await getCurrentUser();
            if (!currentUser) {
                throw new Error('Sesi login tidak ditemukan. Masuk kembali untuk melanjutkan.');
            }
            if (!currentUser.ptk_id) {
                throw new Error('Data guru Anda belum lengkap. Hubungi administrator sekolah.');
            }

            const res = await fetch(`/api/guru/analisis-penurunan?ptk_id=${currentUser.ptk_id}`);
            const data = await res.json();
            if (!res.ok || data.error) {
                throw new Error(data.error || 'Data kelas gagal dimuat. Periksa koneksi lalu coba lagi.');
            }
            setClasses(data.classes || []);
        } catch (err: any) {
            setError(err.message || 'Data kelas gagal dimuat. Periksa koneksi lalu coba lagi.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadClasses();
    }, [loadClasses]);

    return (
        <div className="space-y-3 pb-4">
            <div className="space-y-0.5">
                <h1 className="text-xl font-semibold">Perkembangan Nilai</h1>
                <p className="max-w-2xl text-xs text-foreground/80">
                    Ketuntasan nilai dan deskripsi rapor tiap siswa per semester.
                </p>
            </div>

            {error && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-3">
                    <AlertCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
                    <span className="text-xs text-destructive">{error}</span>
                    <button
                        type="button"
                        onClick={loadClasses}
                        className="inline-flex min-h-[44px] items-center text-xs font-semibold text-destructive underline underline-offset-2"
                    >
                        Coba lagi
                    </button>
                </div>
            )}

            {loading ? (
                <div className="space-y-3">
                    <Skeleton className="h-20 w-full rounded-md" />
                    <Skeleton className="h-96 w-full rounded-md" />
                </div>
            ) : (
                <KetuntasanRaporTable classes={classes} />
            )}
        </div>
    );
}
