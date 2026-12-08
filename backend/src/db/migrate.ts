import fs from 'fs';
import path from 'path';
import { DbClient, createDbClient } from './client';
import { env } from '../config/env';

export async function runMigrations(db: DbClient): Promise<void> {
  const localMigrations = path.resolve(__dirname, 'migrations');
  const srcMigrations = path.resolve(__dirname, '../../src/db/migrations');
  const migrationsDir = fs.existsSync(localMigrations) ? localMigrations : srcMigrations;

  const files = fs
    .readdirSync(migrationsDir)
    .filter((file) => file.endsWith('.sql'))
    .sort();

  for (const file of files) {
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8');
    await db.query(sql);
  }
}

if (require.main === module) {
  (async () => {
    const db = createDbClient(env.DATABASE_URL);
    try {
      await runMigrations(db);
      console.log('Migrations executadas com sucesso.');
    } finally {
      await db.close();
    }
  })().catch((err) => {
    console.error('Erro ao executar migrations:', err);
    process.exit(1);
  });
}
