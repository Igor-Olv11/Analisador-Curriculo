import { DbClient } from '../../db/client';

export interface UserRecord {
  id: number;
  email: string;
  senha_hash: string;
  criado_em: string | Date;
}

export class AuthRepository {
  constructor(private readonly db: DbClient) {}

  async findByEmail(email: string): Promise<UserRecord | null> {
    const result = await this.db.query<UserRecord>(
      'SELECT id, email, senha_hash, criado_em FROM users WHERE email = $1',
      [email]
    );
    return result.rows[0] ?? null;
  }

  async findById(id: number): Promise<Omit<UserRecord, 'senha_hash'> | null> {
    const result = await this.db.query<Omit<UserRecord, 'senha_hash'>>(
      'SELECT id, email, criado_em FROM users WHERE id = $1',
      [id]
    );
    return result.rows[0] ?? null;
  }

  async createUser(email: string, senhaHash: string): Promise<Omit<UserRecord, 'senha_hash'>> {
    const result = await this.db.query<Omit<UserRecord, 'senha_hash'>>(
      'INSERT INTO users (email, senha_hash) VALUES ($1, $2) RETURNING id, email, criado_em',
      [email, senhaHash]
    );
    return result.rows[0];
  }
}
