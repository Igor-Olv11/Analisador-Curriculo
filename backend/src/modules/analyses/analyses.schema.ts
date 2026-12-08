import { z } from 'zod';

export const createAnalysisBodySchema = z.object({
  titulo_vaga: z
    .string()
    .trim()
    .max(160, 'O título da vaga não pode ultrapassar 160 caracteres.')
    .optional(),
  curriculo_texto: z.string().optional(),
  vaga_texto: z.string().min(1, 'A descrição da vaga é obrigatória.')
});

export const analysisIdParamSchema = z.object({
  id: z.coerce.number().int().positive('ID de análise inválido.')
});

export type CreateAnalysisBody = z.infer<typeof createAnalysisBodySchema>;
