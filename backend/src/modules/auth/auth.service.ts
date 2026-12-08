import { AppError } from '../../shared/errors/appError';
import { signAuthToken } from '../../shared/auth/jwt';
import { hashPassword, verifyPassword } from '../../shared/auth/password';
import { AuthRepository } from './auth.repository';
import { LoginInput, RegisterInput } from './auth.schema';

export class AuthService {
  constructor(private readonly authRepo: AuthRepository) {}

  async register(input: RegisterInput) {
    const existing = await this.authRepo.findByEmail(input.email);
    if (existing) {
      throw new AppError('E-mail já cadastrado.', 409, 'EMAIL_ALREADY_EXISTS');
    }

    const senhaHash = await hashPassword(input.senha);
    const user = await this.authRepo.createUser(input.email, senhaHash);
    const token = signAuthToken({ userId: user.id, email: user.email });

    return {
      user: {
        id: user.id,
        email: user.email,
        criado_em: user.criado_em
      },
      token
    };
  }

  async login(input: LoginInput) {
    const user = await this.authRepo.findByEmail(input.email);
    if (!user) {
      throw new AppError('Credenciais inválidas.', 401, 'INVALID_CREDENTIALS');
    }

    const valid = await verifyPassword(input.senha, user.senha_hash);
    if (!valid) {
      throw new AppError('Credenciais inválidas.', 401, 'INVALID_CREDENTIALS');
    }

    const token = signAuthToken({ userId: user.id, email: user.email });
    return {
      user: {
        id: user.id,
        email: user.email,
        criado_em: user.criado_em
      },
      token
    };
  }

  async getMe(userId: number) {
    const user = await this.authRepo.findById(userId);
    if (!user) {
      throw new AppError('Usuário não encontrado.', 404, 'USER_NOT_FOUND');
    }
    return user;
  }
}
