import jwt, { SignOptions } from 'jsonwebtoken';
import { FastifyReply, FastifyRequest } from 'fastify';
import { env } from '../../config/env';
import { AppError } from '../errors/appError';

export interface AuthPayload {
  userId: number;
  email: string;
}

declare module 'fastify' {
  interface FastifyRequest {
    authUser?: AuthPayload;
  }
}

export function signAuthToken(payload: AuthPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn']
  });
}

export function verifyAuthToken(token: string): AuthPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    if (
      typeof decoded !== 'object' ||
      decoded === null ||
      typeof (decoded as AuthPayload).userId !== 'number'
    ) {
      throw new AppError('Token inválido.', 401, 'INVALID_TOKEN');
    }
    return decoded as AuthPayload;
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError('Token inválido ou expirado.', 401, 'INVALID_TOKEN');
  }
}

export async function authenticateRequest(
  request: FastifyRequest,
  _reply: FastifyReply
): Promise<void> {
  const header = request.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw new AppError('Autenticação obrigatória.', 401, 'UNAUTHORIZED');
  }

  const token = header.slice('Bearer '.length).trim();
  request.authUser = verifyAuthToken(token);
}
