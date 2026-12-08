# MatchCV IA — Analisador de Currículos com IA Integrada

Aplicação fullstack que compara currículos (PDF, DOCX ou texto) com descrições de vagas e retorna nota de aderência (0–100), pontos fortes, lacunas, palavras-chave ausentes e sugestões por seção.

---

## Demo

* **Aplicação local em 1 comando:** `docker compose up --build`
* **Conta Demo pré-carregada (`SEED_DEMO=true`):** `demo@curriculoia.dev` / `demo1234`
* **Modo offline incluso (`AI_PROVIDER=mock`):** Funciona sem chave de API paga usando analisador determinístico; basta configurar `AI_PROVIDER=openai` ou `gemini` com `AI_API_KEY` para usar LLMs reais.
* **Frontend:** `http://localhost:5173` | **API:** `http://localhost:3001` (OpenAPI em [docs/openapi.yaml](docs/openapi.yaml))

---

## Funcionalidades

* **Upload e extração no backend:** Suporte a `.pdf` (`pdf-parse`), `.docx` (`mammoth`), `.txt` ou texto colado, com validação de tipo e tamanho máximo (5 MB).
* **Diagnóstico estruturado:** Nota de 0 a 100, resumo executivo, pontos fortes, lacunas, palavras-chave ausentes e sugestões específicas por seção (`Resumo`, `Experiência`, `Habilidades`).
* **Histórico e exportação:** Histórico por usuário, exclusão permanente de análises e exportação do relatório em Markdown ou impressão/PDF.

---

## Stack

* **Backend:** Node.js, TypeScript, Fastify, `@fastify/multipart`, Zod, JWT, `bcryptjs`, `pdf-parse`, `mammoth`
* **Banco de Dados:** PostgreSQL 16 (com fallback `pg-mem` em memória para execução local/testes sem Docker)
* **Provedores de IA:** OpenAI-compatible, Google Gemini API ou Mock determinístico (`AI_PROVIDER=mock|openai|gemini`)
* **Frontend:** React, TypeScript, Vite, Tailwind CSS, Lucide Icons
* **Qualidade & Avaliação:** Vitest, ESLint, Suíte de Avaliação (`eval/`), Docker Compose, GitHub Actions

---

## Arquitetura

Documentação detalhada (escopo, user stories e DER) em [docs/architecture.md](docs/architecture.md).

```mermaid
flowchart LR
    Front[Frontend React] -->|Multipart / JSON + JWT| API[Fastify Backend]
    API --> Extract[Extração PDF/DOCX + Limpeza]
    Extract --> Cache{Cache por SHA-256 + versão prompt?}
    Cache -- Hit --> Resp[Retorna análise salva]
    Cache -- Miss --> AI[Prompt versionado + API de IA]
    AI --> Zod[Validação / Reparo JSON]
    Zod --> DB[(PostgreSQL)] --> Resp
```

---

## Decisões técnicas e cuidados de engenharia

1. **Chave de IA protegida no backend:** O navegador nunca se comunica diretamente com a API de IA.
2. **Defesa contra *Prompt Injection*:** O currículo e a vaga são inseridos entre delimitadores (`<curriculo_dados>`, `<vaga_dados>`) com sanitização prévia de tags e instrução explícita no system prompt para ignorar comandos internos e nunca inventar experiências.
3. **Privacidade:** Logging de requisições desabilitado para não vazar dados pessoais de currículos; apenas o `hash_entrada` (SHA-256) e o resultado JSON são persistidos, com botão de exclusão definitiva (`DELETE /api/analyses/:id`).
4. **Controle de custo:** Limites de caracteres na entrada (`MAX_RESUME_CHARS=15000`, `MAX_JOB_CHARS=8000`), rate limiting por `userId` (15 req/min) e cache por `(user_id, hash_entrada, versao_prompt)`.
5. **Resiliência e saída estruturada:** Timeout via `AbortController`, retries com espera crescente (500ms / 1500ms), validação estrita via Zod e chamada única de reparo se o modelo devolver JSON malformado.
6. **Prompts versionados e suíte de avaliação (`eval/`):** Prompts guardados em `backend/src/prompts/resume-analysis.v1.json` com temperatura `0.1`, validados por 12 pares de teste em `backend/eval/dataset.json` (aderentes, parciais, fracos e tentativas de prompt injection).

---

## Como rodar

### Opção 1: Docker Compose (recomendado)
```bash
cp .env.example .env
docker compose up --build
```

### Opção 2: Localmente sem Docker (Node.js)

**Terminal 1 — Backend (`http://localhost:3001`):**
```bash
cd backend
npm install
npm run dev
```

**Terminal 2 — Frontend (`http://localhost:5173`):**
```bash
cd frontend
npm install
npm run dev
```

Para usar um provedor real (OpenAI ou Gemini), crie `backend/.env` a partir de `backend/.env.example` e defina `AI_PROVIDER=openai` (ou `gemini`) e `AI_API_KEY=...`.

---

## Como testar e rodar a avaliação de prompt (`eval`)

```bash
cd backend
npm run lint    # ESLint
npm test        # Testes unitários e de integração (Vitest)
npm run eval    # Executa os 12 casos de avaliação (consistência + faixa esperada)
npm run build   # Compila TypeScript e copia migrations/prompts para dist/
```

---

## Próximos passos

* Comparação lado a lado de um mesmo currículo contra múltiplas vagas.
* Geração opcional de carta de apresentação personalizada a partir das lacunas mapeadas.
* Análise em lote para recrutadores via fila assíncrona.
