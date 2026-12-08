import { FastifyReply, FastifyRequest } from 'fastify';
import { AuthService } from './auth.service';
import { loginSchema, registerSchema } from './auth.schema';
import { AppError } from '../../shared/errors/appError';

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (request: FastifyRequest, reply: FastifyReply) => {
    const parsed = registerSchema.parse(request.body);
    const result = await this.authService.register(parsed);
    return reply.status(201).send(result);
  };

  login = async (request: FastifyRequest, reply: FastifyReply) => {
    const parsed = loginSchema.parse(request.body);
    const result = await this.authService.login(parsed);
    return reply.status(200).send(result);
  };

  me = async (request: FastifyRequest, reply: FastifyReply) => {
    if (!request.authUser) {
      throw new AppError('Autenticação obrigatória.', 401, 'UNAUTHORIZED');
    }
    const user = await this.authService.getMe(request.authUser.userId);
    return reply.status(200).send({ user });
  };
}
