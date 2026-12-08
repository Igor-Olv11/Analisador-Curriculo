import fs from 'fs';
import path from 'path';

export interface PromptDefinition {
  version: string;
  temperature: number;
  system: string;
  userTemplate: string;
}

export function loadPromptDefinition(version = 'v1'): PromptDefinition {
  const filename = `resume-analysis.${version}.json`;
  const localPath = path.resolve(__dirname, filename);
  const srcPath = path.resolve(__dirname, `../../src/prompts/${filename}`);
  const target = fs.existsSync(localPath) ? localPath : srcPath;
  const raw = fs.readFileSync(target, 'utf-8');
  return JSON.parse(raw) as PromptDefinition;
}

/**
 * Neutraliza tentativas de fechar as tags delimitadoras dentro dos dados do usuário
 * (defesa em profundidade contra prompt injection).
 */
export function sanitizePromptInput(text: string): string {
  return text
    .replace(/<\/?curriculo_dados>/gi, '[TAG_REMOVIDA]')
    .replace(/<\/?vaga_dados>/gi, '[TAG_REMOVIDA]');
}

export function buildAnalysisPrompt(params: {
  curriculo: string;
  vaga: string;
  definition: PromptDefinition;
}): { system: string; user: string; temperature: number; version: string } {
  const safeResume = sanitizePromptInput(params.curriculo);
  const safeJob = sanitizePromptInput(params.vaga);

  const user = params.definition.userTemplate
    .replace('{{CURRICULO}}', safeResume)
    .replace('{{VAGA}}', safeJob);

  return {
    system: params.definition.system,
    user,
    temperature: params.definition.temperature,
    version: params.definition.version
  };
}
