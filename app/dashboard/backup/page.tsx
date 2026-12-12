'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Database, Download, Loader2, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';

export default function BackupPage() {
  const [backingUp, setBackingUp] = useState(false);
  const [done, setDone] = useState(false);

  const handleBackup = async () => {
    setBackingUp(true);
    setDone(false);

    try {
      const currentUserStr = localStorage.getItem('currentUser');
      if (!currentUserStr) throw new Error('User tidak ditemukan. Silakan login kembali.');
      const user = JSON.parse(currentUserStr);
      if (user.level !== 'Admin') throw new Error('Hanya admin yang dapat melakukan backup.');

      const res = await fetch('/api/backup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ level: user.level, userid: user.id || '' }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `Backup gagal (HTTP ${res.status})`);
      }

      const blob = await res.blob();
      const disposition = res.headers.get('Content-Disposition') || '';
      const match = disposition.match(/filename="([^"]+)"/);
      const filename = match ? match[1] : `backup_${Date.now()}.sql`;

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);

      toast.success(`Backup berhasil: ${filename}`);
      setDone(true);
    } catch (e: any) {
      toast.error(e.message || 'Backup gagal');
    } finally {
      setBackingUp(false);
    }
  };

  return (
    <div className="p-4 md:p-8 space-y-6">
      <div className="flex items-center gap-3">
        <Database className="h-8 w-8 text-blue-600" />
        <div>
          <h1 className="text-2xl font-bold">Backup Database SQL</h1>
          <p className="text-sm text-muted-foreground">
            Buat salinan database lokal (db_neweraporsma) ke file .sql
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Buat File Backup</CardTitle>
          <CardDescription>
            Database localhost:54945 (erapor_sync) akan di-dump dengan pg_dump ke file SQL dan
            diunduh otomatis ke komputer Anda.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button onClick={handleBackup} disabled={backingUp}>
            {backingUp ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Memproses backup...
              </>
            ) : (
              <>
                <Download className="mr-2 h-4 w-4" /> Backup Sekarang
              </>
            )}
          </Button>
          {done && (
            <Alert className="border-green-300 bg-green-50">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-800">
                Backup selesai. File .sql sudah terunduh. Simpan di tempat aman.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
