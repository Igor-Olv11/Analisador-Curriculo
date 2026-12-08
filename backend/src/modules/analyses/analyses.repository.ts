import { DbClient } from '../../db/client';
import { AnalysisResult } from '../ai/ai.schema';

export interface AnalysisRecord {
  id: number;
  user_id: number;
  titulo_vaga: string;
  hash_entrada: string;
  resultado_json: AnalysisResult;
  versao_prompt: string;
  criado_em: string | Date;
}

function normalizeRow(
  row: Omit<AnalysisRecord, 'resultado_json'> & { resultado_json: AnalysisResult | string }
): AnalysisRecord {
  return {
    ...row,
    resultado_json:
      typeof row.resultado_json === 'string'
        ? (JSON.parse(row.resultado_json) as AnalysisResult)
        : row.resultado_json
  };
}

export class AnalysesRepository {
  constructor(private readonly db: DbClient) {}

  async findByHash(
    userId: number,
    hashEntrada: string,
    versaoPrompt: string
  ): Promise<AnalysisRecord | null> {
    const res = await this.db.query<
      Omit<AnalysisRecord, 'resultado_json'> & { resultado_json: AnalysisResult | string }
    >(
      `SELECT id, user_id, titulo_vaga, hash_entrada, resultado_json, versao_prompt, criado_em
       FROM analyses
       WHERE user_id = $1 AND hash_entrada = $2 AND versao_prompt = $3
       ORDER BY criado_em DESC
       LIMIT 1`,
      [userId, hashEntrada, versaoPrompt]
    );
    return res.rows[0] ? normalizeRow(res.rows[0]) : null;
  }

  async create(params: {
    userId: number;
    tituloVaga: string;
    hashEntrada: string;
    resultadoJson: AnalysisResult;
    versaoPrompt: string;
  }): Promise<AnalysisRecord> {
    const res = await this.db.query<
      Omit<AnalysisRecord, 'resultado_json'> & { resultado_json: AnalysisResult | string }
    >(
      `INSERT INTO analyses (user_id, titulo_vaga, hash_entrada, resultado_json, versao_prompt)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, user_id, titulo_vaga, hash_entrada, resultado_json, versao_prompt, criado_em`,
      [
        params.userId,
        params.tituloVaga,
        params.hashEntrada,
        JSON.stringify(params.resultadoJson),
        params.versaoPrompt
      ]
    );
    return normalizeRow(res.rows[0]);
  }

  async listByUser(userId: number): Promise<AnalysisRecord[]> {
    const res = await this.db.query<
      Omit<AnalysisRecord, 'resultado_json'> & { resultado_json: AnalysisResult | string }
    >(
      `SELECT id, user_id, titulo_vaga, hash_entrada, resultado_json, versao_prompt, criado_em
       FROM analyses
       WHERE user_id = $1
       ORDER BY criado_em DESC`,
      [userId]
    );
    return res.rows.map(normalizeRow);
  }

  async findByIdAndUser(id: number, userId: number): Promise<AnalysisRecord | null> {
    const res = await this.db.query<
      Omit<AnalysisRecord, 'resultado_json'> & { resultado_json: AnalysisResult | string }
    >(
      `SELECT id, user_id, titulo_vaga, hash_entrada, resultado_json, versao_prompt, criado_em
       FROM analyses
       WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );
    return res.rows[0] ? normalizeRow(res.rows[0]) : null;
  }

  async deleteByIdAndUser(id: number, userId: number): Promise<boolean> {
    const res = await this.db.query<{ id: number }>(
      `DELETE FROM analyses
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [id, userId]
    );
    return res.rows.length > 0;
  }
}
