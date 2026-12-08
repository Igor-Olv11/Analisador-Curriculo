import crypto from 'crypto';
import mammoth from 'mammoth';
import { AppError } from '../../shared/errors/appError';

// Importa o entry interno para evitar o bug de self-test do pacote pdf-parse
// eslint-disable-next-line @typescript-eslint/no-var-requires
const pdfParse: (buffer: Buffer) => Promise<{ text: string }> = require('pdf-parse/lib/pdf-parse.js');

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.docx', '.txt']);
const ALLOWED_MIMES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain'
]);

export interface ExtractionLimits {
  maxUploadBytes: number;
  maxResumeChars: number;
  maxJobChars: number;
}

export function cleanExtractedText(raw: string): string {
  return raw
    .replace(/\u0000/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function computeInputHash(params: {
  versaoPrompt: string;
  curriculoLimpo: string;
  vagaLimpa: string;
}): string {
  return crypto
    .createHash('sha256')
    .update(`${params.versaoPrompt}\n---\n${params.curriculoLimpo}\n---\n${params.vagaLimpa}`)
    .digest('hex');
}

export class ExtractionService {
  constructor(private readonly limits: ExtractionLimits) {}

  async extractFromFile(params: {
    buffer: Buffer;
    filename: string;
    mimetype: string;
  }): Promise<string> {
    if (params.buffer.length === 0) {
      throw new AppError('O arquivo enviado está vazio.', 400, 'EMPTY_FILE');
    }

    if (params.buffer.length > this.limits.maxUploadBytes) {
      throw new AppError(
        `O arquivo ultrapassa o limite máximo de ${Math.round(this.limits.maxUploadBytes / (1024 * 1024))} MB.`,
        400,
        'FILE_TOO_LARGE'
      );
    }

    const lowerName = params.filename.toLowerCase();
    const ext = lowerName.includes('.') ? lowerName.slice(lowerName.lastIndexOf('.')) : '';

    if (!ALLOWED_EXTENSIONS.has(ext) && !ALLOWED_MIMES.has(params.mimetype)) {
      throw new AppError(
        'Formato não suportado. Envie um arquivo PDF, DOCX ou TXT.',
        400,
        'UNSUPPORTED_FILE_TYPE'
      );
    }

    let rawText = '';
    try {
      if (ext === '.pdf' || params.mimetype === 'application/pdf') {
        const parsed = await pdfParse(params.buffer);
        rawText = parsed.text || '';
      } else if (
        ext === '.docx' ||
        params.mimetype ===
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ) {
        const parsed = await mammoth.extractRawText({ buffer: params.buffer });
        rawText = parsed.value || '';
      } else {
        rawText = params.buffer.toString('utf-8');
      }
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw new AppError(
        'Não foi possível ler o conteúdo do arquivo enviado. Verifique se o PDF/DOCX não está corrompido ou protegido por senha.',
        400,
        'FILE_EXTRACTION_FAILED'
      );
    }

    return this.validateAndCleanResume(rawText);
  }

  validateAndCleanResume(rawText: string): string {
    const cleaned = cleanExtractedText(rawText);
    if (cleaned.length < 30) {
      throw new AppError(
        'O texto do currículo é muito curto ou não pôde ser extraído.',
        400,
        'RESUME_TOO_SHORT'
      );
    }
    if (cleaned.length > this.limits.maxResumeChars) {
      throw new AppError(
        `O currículo excede o limite de ${this.limits.maxResumeChars} caracteres.`,
        400,
        'RESUME_TOO_LONG'
      );
    }
    return cleaned;
  }

  validateAndCleanJob(rawText: string): string {
    const cleaned = cleanExtractedText(rawText);
    if (cleaned.length < 20) {
      throw new AppError(
        'A descrição da vaga deve ter pelo menos 20 caracteres.',
        400,
        'JOB_TOO_SHORT'
      );
    }
    if (cleaned.length > this.limits.maxJobChars) {
      throw new AppError(
        `A descrição da vaga excede o limite de ${this.limits.maxJobChars} caracteres.`,
        400,
        'JOB_TOO_LONG'
      );
    }
    return cleaned;
  }
}
