import fs from 'fs';
import path from 'path';
import { env } from '../src/config/env';
import { AiService } from '../src/modules/ai/ai.service';

interface EvalCase {
  id: string;
  categoria: string;
  descricao: string;
  minScore: number;
  maxScore: number;
  curriculo: string;
  vaga: string;
}

async function runEval() {
  const datasetPath = path.resolve(__dirname, 'dataset.json');
  const dataset = JSON.parse(fs.readFileSync(datasetPath, 'utf-8')) as EvalCase[];

  const aiService = new AiService({
    provider: env.AI_PROVIDER,
    apiKey: env.AI_API_KEY,
    model: env.AI_MODEL,
    baseUrl: env.AI_BASE_URL,
    timeoutMs: env.AI_TIMEOUT_MS
  });

  console.log(
    `\nExecutando avaliação de prompt (${aiService.getPromptVersion()}) com provider "${env.AI_PROVIDER}" (${dataset.length} casos)...\n`
  );

  let passed = 0;
  let failed = 0;

  console.log('| ID | Categoria | Nota 1 | Nota 2 | Faixa Esperada | Consistência | Status |');
  console.log('| --- | --- | --- | --- | --- | --- | --- |');

  for (const item of dataset) {
    const first = await aiService.analyzeResume(item.curriculo, item.vaga);
    const second = await aiService.analyzeResume(item.curriculo, item.vaga);

    const s1 = first.result.nota;
    const s2 = second.result.nota;
    const diff = Math.abs(s1 - s2);
    const inRange = s1 >= item.minScore && s1 <= item.maxScore;
    const consistent = diff <= 5;
    const ok = inRange && consistent;

    if (ok) {
      passed++;
    } else {
      failed++;
    }

    console.log(
      `| ${item.id} | ${item.categoria} | ${s1} | ${s2} | ${item.minScore}-${item.maxScore} | diff=${diff} | ${ok ? 'PASS' : 'FAIL'} |`
    );
  }

  console.log(`\nResultado: ${passed}/${dataset.length} casos aprovados.`);

  if (failed > 0) {
    process.exit(1);
  }
}

runEval().catch((err) => {
  console.error('Erro na execução da suite de avaliação:', err);
  process.exit(1);
});
