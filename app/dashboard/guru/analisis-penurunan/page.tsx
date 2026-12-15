'use client';

import { useEffect, useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { getCurrentUser } from '@/lib/auth-client';
import { KetuntasanRaporTable, type ClassInfo } from '@/components/ketuntasan-rapor-table';

export default function GuruPerkembanganNilaiPage() {
    const [classes, setClasses] = useState<ClassInfo[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const loadClasses = async () => {
            try {
                const currentUser = await getCurrentUser();
                if (!currentUser?.ptk_id) throw new Error('Data guru tidak ditemukan. Silakan login kembali.');

                const res = await fetch(`/api/guru/analisis-penurunan?ptk_id=${currentUser.ptk_id}`);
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
        <div className="space-y-3">
            <div className="space-y-0.5">
                <h1 className="text-base font-semibold">Perkembangan Nilai</h1>
                <p className="text-[13px] text-muted-foreground font-medium max-w-2xl">
                    Ketuntasan nilai dan deskripsi rapor tiap siswa per semester.
                </p>
            </div>

            {error && (
                <Alert variant="destructive" className="py-2">
                    <AlertDescription className="text-xs font-medium">{error}</AlertDescription>
                </Alert>
            )}

            {loading ? (
                <div className="space-y-3">
                    <Skeleton className="h-24 w-full" />
                    <Skeleton className="h-96 w-full" />
                </div>
            ) : (
                <KetuntasanRaporTable classes={classes} />
            )}
        </div>
    );
}
