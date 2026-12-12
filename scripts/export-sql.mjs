// Export SQL: dump semua tabel skema public dari DB lokal e-Rapor -> backup/*.sql
// Jalankan: export-sql.bat  (butuh Node 20.6+ untuk --env-file)
import { Client } from 'pg';
import { mkdirSync, writeFileSync } from 'node:fs';

const c = new Client({
  host: process.env.LOCAL_DB_HOST,
  port: +process.env.LOCAL_DB_PORT,
  database: process.env.LOCAL_DB_DATABASE,
  user: process.env.LOCAL_DB_USERNAME,
  password: process.env.LOCAL_DB_PASSWORD,
});
await c.connect();

const q = (v) => `'${String(v).replaceAll("'", "''")}'`;
const tables = (await c.query(
  "select table_name from information_schema.tables where table_schema='public' and table_type='BASE TABLE' order by 1"
)).rows.map((r) => r.table_name);

let out = `-- Export e-Rapor ${new Date().toISOString()}\nBEGIN;\n`;
for (const t of tables) {
  const rows = (await c.query(`select * from "${t}"`)).rows;
  if (!rows.length) continue;
  const cols = Object.keys(rows[0]).map((k) => `"${k}"`).join(', ');
  out += `\n-- ${t} (${rows.length} baris)\n`;
  for (const r of rows) {
    const vals = Object.values(r).map((v) =>
      v === null ? 'NULL'
      : v instanceof Date ? q(v.toISOString())
      : typeof v === 'object' ? q(JSON.stringify(v))
      : q(v)
    ).join(', ');
    out += `insert into "${t}" (${cols}) values (${vals});\n`;
  }
}
out += 'COMMIT;\n';
await c.end();

mkdirSync('backup', { recursive: true });
const f = `backup/erapor-${new Date().toISOString().slice(0, 16).replaceAll(/[-:T]/g, '')}.sql`;
writeFileSync(f, out);
console.log(`[export-sql] ${tables.length} tabel -> ${f}`);
