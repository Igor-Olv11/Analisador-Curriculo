import { Pool, QueryResult, QueryResultRow } from 'pg';
import { newDb } from 'pg-mem';

export interface DbClient {
  query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: unknown[]
  ): Promise<QueryResult<T>>;
  close(): Promise<void>;
  isInMemory: boolean;
}

export function createDbClient(databaseUrl?: string): DbClient {
  if (databaseUrl && databaseUrl.trim().length > 0) {
    const pool = new Pool({
      connectionString: databaseUrl,
      max: 20,
      idleTimeoutMillis: 30000
    });

    return {
      isInMemory: false,
      query<T extends QueryResultRow = QueryResultRow>(text: string, params?: unknown[]) {
        return pool.query<T>(text, params);
      },
      async close() {
        await pool.end();
      }
    };
  }

  const memDb = newDb({
    autoCreateForeignKeyIndices: true
  });

  const { Pool: MemPool } = memDb.adapters.createPg();
  const memPool = new MemPool() as unknown as Pool;

  return {
    isInMemory: true,
    query<T extends QueryResultRow = QueryResultRow>(text: string, params?: unknown[]) {
      return memPool.query<T>(text, params);
    },
    async close() {
      await memPool.end();
    }
  };
}
