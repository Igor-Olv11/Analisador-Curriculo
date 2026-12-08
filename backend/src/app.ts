import Fastify, { FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import multipart from '@fastify/multipart';
import rateLimit from '@fastify/rate-limit';
import { ZodError } from 'zod';
import { DbClient, createDbClient } from './db/client';
import { runMigrations } from './db/migrate';
import { seedDemoData } from './db/seed';
import { env, Env } from './config/env';
import { AppError } from './shared/errors/appError';
import { AuthRepository } from './modules/auth/auth.repository';
import { AuthService } from './modules/auth/auth.service';
import { AuthController } from './modules/auth/auth.controller';
import { registerAuthRoutes } from './modules/auth/auth.routes';
import { ExtractionService } from './modules/extraction/extraction.service';
import { AiService } from './modules/ai/ai.service';
import { AnalysesRepository } from './modules/analyses/analyses.repository';
import { AnalysesService } from './modules/analyses/analyses.service';
import { AnalysesController } from './modules/analyses/analyses.controller';
import { registerAnalysesRoutes } from './modules/analyses/analyses.routes';

export interface AppContext {
  app: FastifyInstance;
  db: DbClient;
  aiService: AiService;
}

export interface BuildAppOptions {
  config?: Partial<Env>;
  db?: DbClient;
  aiService?: AiService;
  runSeed?: boolean;
  logger?: boolean;
}

export async function buildApp(options: BuildAppOptions = {}): Promise<AppContext> {
  const config: Env = { ...env, ...options.config };

  // Privacidade: não registra payloads de currículo/vaga em logs
  const app = Fastify({
    logger: options.logger ?? config.NODE_ENV === 'development',
    disableRequestLogging: true
  });

  await app.register(helmet, {
    contentSecurityPolicy: false
  });

  await app.register(cors, {
    origin: config.CORS_ORIGIN === '*' ? true : config.CORS_ORIGIN.split(',').map((o) => o.trim()),
    credentials: true
  });

  await app.register(multipart, {
    limits: {
      fileSize: config.MAX_UPLOAD_BYTES,
      files: 1
    }
  });

  await app.register(rateLimit, {
    global: false
  });

  const db = options.db ?? createDbClient(config.DATABASE_URL);
  await runMigrations(db);

  if (options.runSeed ?? config.SEED_DEMO) {
    await seedDemoData(db);
  }

  const authRepo = new AuthRepository(db);
  const authService = new AuthService(authRepo);
  const authController = new AuthController(authService);

  const extractionService = new ExtractionService({
    maxUploadBytes: config.MAX_UPLOAD_BYTES,
    maxResumeChars: config.MAX_RESUME_CHARS,
    maxJobChars: config.MAX_JOB_CHARS
  });

  const aiService =
    options.aiService ??
    new AiService({
      provider: config.AI_PROVIDER,
      apiKey: config.AI_API_KEY,
      model: config.AI_MODEL,
      baseUrl: config.AI_BASE_URL,
      timeoutMs: config.AI_TIMEOUT_MS
    });

  const analysesRepo = new AnalysesRepository(db);
  const analysesService = new AnalysesService(analysesRepo, extractionService, aiService);
  const analysesController = new AnalysesController(analysesService);

  app.get('/api/health', async () => ({
    status: 'ok',
    db: db.isInMemory ? 'in-memory' : 'postgresql',
    aiProvider: config.AI_PROVIDER,
    promptVersion: aiService.getPromptVersion()
  }));

  registerAuthRoutes(app, authController);
  registerAnalysesRoutes(app, analysesController);

  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        error: error.code,
        message: error.message
      });
    }

    if (error instanceof ZodError) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: error.issues[0]?.message || 'Dados inválidos.',
        details: error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message
        }))
      });
    }

    const fastifyErr = error as { statusCode?: number; code?: string };
    if (fastifyErr?.code === 'FST_REQ_FILE_TOO_LARGE' || fastifyErr?.statusCode === 413) {
      return reply.status(413).send({
        error: 'FILE_TOO_LARGE',
        message: 'O arquivo enviado ultrapassa o tamanho máximo permitido.'
      });
    }

    if (fastifyErr?.statusCode === 429) {
      return reply.status(429).send({
        error: 'RATE_LIMIT_EXCEEDED',
        message: 'Limite de análises por minuto atingido. Aguarde um instante.'
      });
    }

    app.log.error({ errName: error.name }, 'Erro interno inesperado');
    return reply.status(500).send({
      error: 'INTERNAL_SERVER_ERROR',
      message: 'Erro interno do servidor.'
    });
  });

  app.addHook('onClose', async () => {
    await db.close();
  });

  return { app, db, aiService };
}
