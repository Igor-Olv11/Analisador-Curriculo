import { DbClient, createDbClient } from './client';
import { runMigrations } from './migrate';
import { hashPassword } from '../shared/auth/password';
import { computeInputHash } from '../modules/extraction/extraction.service';
import { runDeterministicMockAnalysis } from '../modules/ai/mockAnalyzer';
import { env } from '../config/env';

export async function seedDemoData(db: DbClient): Promise<void> {
  const demoEmail = 'demo@curriculoia.dev';
  const existing = await db.query<{ id: number }>(
    'SELECT id FROM users WHERE email = $1',
    [demoEmail]
  );

  if (existing.rows.length > 0) {
    return;
  }

  const senhaHash = await hashPassword('demo1234');
  const userRes = await db.query<{ id: number }>(
    'INSERT INTO users (email, senha_hash) VALUES ($1, $2) RETURNING id',
    [demoEmail, senhaHash]
  );
  const userId = userRes.rows[0].id;

  const sampleResume =
    'Desenvolvedor Backend com 3 anos de experiência em Node.js, TypeScript, Express, Fastify, PostgreSQL, Redis, Docker e testes automatizados com Vitest e Jest.';
  const sampleJob =
    'Vaga Pessoa Desenvolvedora Backend Pleno: requisitos em Node.js, TypeScript, PostgreSQL, Docker, Kubernetes, CI/CD e mensageria Kafka.';

  const versaoPrompt = 'v1.0.0';
  const hashEntrada = computeInputHash({
    versaoPrompt,
    curriculoLimpo: sampleResume,
    vagaLimpa: sampleJob
  });

  const resultado = runDeterministicMockAnalysis(sampleResume, sampleJob);

  await db.query(
    `INSERT INTO analyses (user_id, titulo_vaga, hash_entrada, resultado_json, versao_prompt)
     VALUES ($1, $2, $3, $4, $5)`,
    [userId, 'Backend Pleno (Node.js / TypeScript)', hashEntrada, JSON.stringify(resultado), versaoPrompt]
  );
}

if (require.main === module) {
  (async () => {
    const db = createDbClient(env.DATABASE_URL);
    try {
      await runMigrations(db);
      await seedDemoData(db);
      console.log('Seed executado com sucesso (demo@curriculoia.dev / demo1234).');
    } finally {
      await db.close();
    }
  })().catch((err) => {
    console.error('Erro ao executar seed:', err);
    process.exit(1);
  });
}
