# Arquitetura e Especificação — MatchCV IA (Analisador de Currículos)

## 1. Escopo (5 linhas)
1. **Problema:** Candidatos enviam currículos sem saber quais competências ou palavras-chave da vaga estão ausentes para recrutadores e sistemas ATS.
2. **Público:** Candidatos em busca de feedback objetivo e recrutadores técnicos realizando triagem inicial.
3. **MVP:** Upload de currículo (PDF/DOCX/TXT) ou texto colado + descrição da vaga, extração segura no backend, análise estruturada em JSON via API de IA (nota 0–100, pontos fortes, lacunas, palavras-chave ausentes e sugestões por seção) e histórico de análises.
4. **Segurança & Privacidade:** Chave da API de IA protegida no backend, defesa contra *prompt injection* por delimitação e sanitização, zero log de conteúdo pessoal e exclusão sob demanda (`DELETE /api/analyses/:id`).
5. **Diferenciais:** Prompts versionados (`v1.0.0`), cache por hash SHA-256 da entrada, rate limiting por usuário, retries com backoff e suíte de avaliação automatizada (`eval/`).

---

## 2. User Stories e Critérios de Aceite

- **US01 — Autenticação:** Como usuário, quero me cadastrar e fazer login para manter meu histórico privado.
  - *Aceite:* Senha com hash `bcryptjs`, JWT nas rotas `/api/analyses*`, isolamento estrito por `user_id`.
- **US02 — Envio de Currículo e Vaga:** Como usuário, quero enviar PDF/DOCX ou colar texto e receber o diagnóstico de aderência.
  - *Aceite:* Valida tipo/tamanho do arquivo, limpa texto, gera `hash_entrada` e retorna JSON validado contra schema Zod.
- **US03 — Cache de Custo e Rate Limit:** Como operador do sistema, quero evitar chamadas redundantes à API de IA.
  - *Aceite:* Mesma entrada + mesma `versao_prompt` retorna resultado cacheado (`200`, `cached: true`) sem nova chamada à IA; máximo de 15 análises/minuto por usuário.
- **US04 — Privacidade e Exclusão:** Como usuário, quero poder apagar análises antigas.
  - *Aceite:* `DELETE /api/analyses/:id` remove definitivamente o registro do banco; texto bruto do currículo nunca é persistido nem logado.

---

## 3. Modelo Entidade-Relacionamento (DER)

```mermaid
erDiagram
    USERS ||--o{ ANALYSES : possui

    USERS {
        serial id PK
        varchar email UK
        varchar senha_hash
        timestamptz criado_em
    }

    ANALYSES {
        serial id PK
        int user_id FK
        varchar titulo_vaga
        varchar hash_entrada
        jsonb resultado_json
        varchar versao_prompt
        timestamptz criado_em
    }
```

---

## 4. Pipeline do Backend

```mermaid
flowchart LR
    Front[Frontend React] -->|POST /api/analyses| Val[1. Valida arquivo/limites]
    Val --> Ext[2. Extrai texto PDF/DOCX/TXT]
    Ext --> Hash{3. Cache por hash_entrada + versao_prompt?}
    Hash -- Hit --> Resp[Retorna JSON salvo]
    Hash -- Miss --> Prompt[4. Monta prompt delimitado e sanitizado]
    Prompt --> AI[5. Chama API de IA com timeout e backoff]
    AI --> Schema[6. Valida/repara JSON contra Zod]
    Schema --> DB[(7. Salva em analyses)] --> Resp
```
