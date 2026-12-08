import { z } from 'zod';
import { AppError } from '../../shared/errors/appError';

export const sectionSuggestionSchema = z.object({
  secao: z.string().min(1),
  sugestao: z.string().min(1)
});

export const analysisResultSchema = z.object({
  nota: z.number().min(0).max(100).transform((n) => Math.round(n)),
  resumo_executivo: z.string().min(5),
  pontos_fortes: z.array(z.string().min(1)).max(12),
  lacunas: z.array(z.string().min(1)).max(12),
  palavras_chave_ausentes: z.array(z.string().min(1)).max(20),
  sugestoes_por_secao: z.array(sectionSuggestionSchema).min(1).max(8)
});

export type AnalysisResult = z.infer<typeof analysisResultSchema>;

export function extractJsonCandidate(raw: string): string {
  const trimmed = raw.trim();

  // Remove cercas markdown ```json ... ```
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    return fenceMatch[1].trim();
  }

  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }

  return trimmed;
}

export function parseAndValidateAiOutput(raw: string): AnalysisResult {
  const candidate = extractJsonCandidate(raw);

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(candidate);
  } catch {
    throw new AppError(
      'A resposta da IA não veio em formato JSON válido.',
      502,
      'INVALID_AI_JSON'
    );
  }

  const validated = analysisResultSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new AppError(
      'A resposta da IA não seguiu o contrato esperado.',
      502,
      'INVALID_AI_SCHEMA'
    );
  }

  return validated.data;
}
