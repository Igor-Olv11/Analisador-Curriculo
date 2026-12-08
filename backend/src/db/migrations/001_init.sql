CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  senha_hash VARCHAR(255) NOT NULL,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS analyses (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  titulo_vaga VARCHAR(160) NOT NULL DEFAULT 'Análise de aderência',
  hash_entrada VARCHAR(64) NOT NULL,
  resultado_json JSONB NOT NULL,
  versao_prompt VARCHAR(32) NOT NULL,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_analyses_user_criado ON analyses(user_id, criado_em);
CREATE INDEX IF NOT EXISTS idx_analyses_hash ON analyses(user_id, hash_entrada, versao_prompt);
