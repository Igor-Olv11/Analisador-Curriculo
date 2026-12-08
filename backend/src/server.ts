import { buildApp } from './app';
import { env } from './config/env';

async function start() {
  const { app } = await buildApp();

  const shutdown = async () => {
    await app.close();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  await app.listen({
    port: env.PORT,
    host: '0.0.0.0'
  });

  app.log.info(`Servidor rodando na porta ${env.PORT} (provider IA: ${env.AI_PROVIDER})`);
}

start().catch((err) => {
  console.error('Falha ao iniciar o servidor:', err);
  process.exit(1);
});
