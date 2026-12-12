import { promises as fs } from 'fs';
import { spawn } from 'child_process';
import path from 'path';
import os from 'os';

export const runtime = 'nodejs';
export const maxDuration = 300;

const DEFAULT_PG_DUMP = 'C:\\appraporsmaref25\\pgsql\\bin\\pg_dump.exe';

export async function POST(request: Request) {
  let tmpPath: string | null = null;
  try {
    const body = await request.json().catch(() => null);
    if (!body || body.level !== 'Admin') {
      return Response.json({ error: 'Unauthorized - Admin access required' }, { status: 401 });
    }

    tmpPath = path.join(os.tmpdir(), `backup-${Date.now()}.sql`);
    const args = [
      '-h', process.env.LOCAL_DB_HOST || 'localhost',
      '-p', process.env.LOCAL_DB_PORT || '54945',
      '-U', process.env.LOCAL_DB_USERNAME || 'erapor_sync',
      '-d', process.env.LOCAL_DB_DATABASE || 'db_neweraporsma',
      '-F', 'p',
      '-f', tmpPath,
    ];

    const result = await new Promise<{ code: number; out: string }>((resolve) => {
      const proc = spawn(process.env.PG_DUMP_PATH || DEFAULT_PG_DUMP, args, {
        env: { ...process.env, PGPASSWORD: process.env.LOCAL_DB_PASSWORD || '' },
        windowsHide: true,
      });
      let out = '';
      proc.stdout.on('data', (d) => { out += d; });
      proc.stderr.on('data', (d) => { out += d; });
      proc.on('error', (err) => resolve({ code: -1, out: `Gagal menjalankan pg_dump: ${err.message}` }));
      proc.on('close', (code) => resolve({ code: code ?? -1, out }));
    });

    if (result.code !== 0) {
      await fs.unlink(tmpPath).catch(() => {});
      tmpPath = null;
      return Response.json({
        error: `Backup gagal (exit code ${result.code})`,
        output: result.out.slice(-8000),
      }, { status: 500 });
    }

    const content = await fs.readFile(tmpPath);
    await fs.unlink(tmpPath).catch(() => {});
    tmpPath = null;

    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const filename = `${process.env.LOCAL_DB_DATABASE || 'db_neweraporsma'}_${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}.sql`;

    return new Response(content, {
      headers: {
        'Content-Type': 'application/sql',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (e: any) {
    if (tmpPath) await fs.unlink(tmpPath).catch(() => {});
    return Response.json({ error: e?.message || 'Terjadi kesalahan saat backup' }, { status: 500 });
  }
}
