import { FastifyInstance } from 'fastify';
import { authenticateRequest } from '../../shared/auth/jwt';
import { AnalysesController } from './analyses.controller';

export function registerAnalysesRoutes(app: FastifyInstance, controller: AnalysesController) {
  app.post('/api/analyses', {
    preHandler: [authenticateRequest],
    config: {
      rateLimit: {
        max: 15,
        timeWindow: '1 minute',
        keyGenerator: (req) => String(req.authUser?.userId ?? req.ip)
      }
    },
    handler: controller.create
  });

  app.get('/api/analyses', {
    preHandler: [authenticateRequest],
    handler: controller.list
  });

  app.get('/api/analyses/:id', {
    preHandler: [authenticateRequest],
    handler: controller.getById
  });

  app.delete('/api/analyses/:id', {
    preHandler: [authenticateRequest],
    handler: controller.remove
  });
}
