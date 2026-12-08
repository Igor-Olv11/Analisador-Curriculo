import { FastifyInstance } from 'fastify';
import { authenticateRequest } from '../../shared/auth/jwt';
import { AuthController } from './auth.controller';

export function registerAuthRoutes(app: FastifyInstance, controller: AuthController) {
  app.post('/api/auth/register', {
    config: {
      rateLimit: {
        max: 20,
        timeWindow: '1 minute'
      }
    },
    handler: controller.register
  });

  app.post('/api/auth/login', {
    config: {
      rateLimit: {
        max: 30,
        timeWindow: '1 minute'
      }
    },
    handler: controller.login
  });

  app.get('/api/auth/me', {
    preHandler: [authenticateRequest],
    handler: controller.me
  });
}
