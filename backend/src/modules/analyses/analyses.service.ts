import { AppError } from '../../shared/errors/appError';
import { AiService } from '../ai/ai.service';
import { ExtractionService, computeInputHash } from '../extraction/extraction.service';
import { AnalysesRepository, AnalysisRecord } from './analyses.repository';

export interface AnalyzeInput {
  userId: number;
  tituloVaga?: string;
  vagaTexto: string;
  curriculoTexto?: string;
  arquivo?: {
    buffer: Buffer;
    filename: string;
    mimetype: string;
  };
}

function inferJobTitle(vagaTexto: string, provided?: string): string {
  if (provided && provided.trim().length > 0) {
    return provided.trim().slice(0, 160);
  }
  const firstLine = vagaTexto
    .split('\n')
    .map((l) => l.trim())
    .find((l) => l.length > 0);
  return (firstLine || 'Análise de aderência').slice(0, 80);
}

export class AnalysesService {
  constructor(
    private readonly analysesRepo: AnalysesRepository,
    private readonly extractionService: ExtractionService,
    private readonly aiService: AiService
  ) {}

  async createAnalysis(input: AnalyzeInput): Promise<{
    analysis: AnalysisRecord;
    cached: boolean;
  }> {
    let curriculoLimpo = '';
    if (input.arquivo) {
      curriculoLimpo = await this.extractionService.extractFromFile(input.arquivo);
    } else if (input.curriculoTexto) {
      curriculoLimpo = this.extractionService.validateAndCleanResume(input.curriculoTexto);
    } else {
      throw new AppError(
        'Envie um arquivo PDF/DOCX ou cole o texto do currículo.',
        400,
        'RESUME_REQUIRED'
      );
    }

    const vagaLimpa = this.extractionService.validateAndCleanJob(input.vagaTexto);
    const versaoPrompt = this.aiService.getPromptVersion();

    const hashEntrada = computeInputHash({
      versaoPrompt,
      curriculoLimpo,
      vagaLimpa
    });

    // Cache por hash de conteúdo: evita gasto duplicado na API de IA
    const cachedRecord = await this.analysesRepo.findByHash(
      input.userId,
      hashEntrada,
      versaoPrompt
    );
    if (cachedRecord) {
      return { analysis: cachedRecord, cached: true };
    }

    const aiOutput = await this.aiService.analyzeResume(curriculoLimpo, vagaLimpa);
    const tituloVaga = inferJobTitle(vagaLimpa, input.tituloVaga);

    const saved = await this.analysesRepo.create({
      userId: input.userId,
      tituloVaga,
      hashEntrada,
      resultadoJson: aiOutput.result,
      versaoPrompt: aiOutput.versaoPrompt
    });

    return { analysis: saved, cached: false };
  }

  async list(userId: number) {
    return this.analysesRepo.listByUser(userId);
  }

  async getById(userId: number, analysisId: number) {
    const record = await this.analysesRepo.findByIdAndUser(analysisId, userId);
    if (!record) {
      throw new AppError('Análise não encontrada.', 404, 'ANALYSIS_NOT_FOUND');
    }
    return record;
  }

  async remove(userId: number, analysisId: number) {
    const deleted = await this.analysesRepo.deleteByIdAndUser(analysisId, userId);
    if (!deleted) {
      throw new AppError('Análise não encontrada.', 404, 'ANALYSIS_NOT_FOUND');
    }
    return { deleted: true, id: analysisId };
  }
}
