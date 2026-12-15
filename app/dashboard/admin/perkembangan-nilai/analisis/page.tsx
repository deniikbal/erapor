'use client';

import { useEffect, useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle } from 'lucide-react';
import { KetuntasanRaporTable, type ClassInfo } from '@/components/ketuntasan-rapor-table';

export default function AdminPerkembanganNilaiPage() {
    const [classes, setClasses] = useState<ClassInfo[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const loadClasses = async () => {
            try {
                const res = await fetch('/api/admin/perkembangan-nilai');
                const data = await res.json();
                if (data.error) throw new Error(data.error);
                setClasses(data.classes || []);
            } catch (err: any) {
                setError(err.message || 'Gagal memuat data kelas');
            } finally {
                setLoading(false);
            }
        };
        loadClasses();
    }, []);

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
