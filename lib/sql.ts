import { Pool, type QueryResultRow } from 'pg';

/**
 * Wrapper bergaya Neon untuk PostgreSQL biasa.
 * Aplikasi memakai tagged-template SQL (`sql`SELECT ...`), jadi fungsi ini
 * mengubahnya menjadi query berparameter `$1...` memakai pool `pg`.
 */
type BarisSql = any;

type SqlClient = ((
  strings: TemplateStringsArray,
  ...values: unknown[]
) => Promise<BarisSql[]>) & {
  query: <R extends QueryResultRow = QueryResultRow>(
    text: string,
    values?: unknown[]
  ) => Promise<R[]>;
};

let pool: Pool | null = null;

function ambilPool(connectionString: string) {
  if (!pool) {
    pool = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    });
    pool.on('error', (error) => {
      console.error('PostgreSQL pool error:', error);
    });
  }
  return pool;
}

function jadiParameter(nilai: unknown): unknown {
  if (nilai === undefined) return null;
  return nilai;
}

export function neon(connectionString: string): SqlClient {
  const klien = ambilPool(connectionString);

  const sql = async (
    strings: TemplateStringsArray,
    ...values: unknown[]
  ): Promise<BarisSql[]> => {
    let teks = '';
    const params: unknown[] = [];

    strings.forEach((potongan, index) => {
      teks += potongan;
      if (index < values.length) {
        params.push(jadiParameter(values[index]));
        teks += `$${params.length}`;
      }
    });

    const hasil = await klien.query(teks, params);
    return hasil.rows as Record<string, unknown>[];
  };

  sql.query = async <R extends QueryResultRow = QueryResultRow>(
    text: string,
    values: unknown[] = []
  ): Promise<R[]> => {
    const hasil = await klien.query<R>(text, values.map(jadiParameter));
    return hasil.rows;
  };

  return sql;
}
