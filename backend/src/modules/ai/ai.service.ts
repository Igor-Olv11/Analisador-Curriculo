import { AppError } from '../../shared/errors/appError';
import { buildAnalysisPrompt, loadPromptDefinition } from '../../prompts/promptLoader';
import { AnalysisResult, parseAndValidateAiOutput } from './ai.schema';
import { runDeterministicMockAnalysis } from './mockAnalyzer';

export interface AiServiceConfig {
  provider: 'mock' | 'openai' | 'gemini';
  apiKey: string;
  model: string;
  baseUrl: string;
  timeoutMs: number;
}

export interface AiAnalysisOutput {
  result: AnalysisResult;
  versaoPrompt: string;
  providerUsed: string;
}

const RETRY_DELAYS_MS = [500, 1500];

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class AiService {
  private readonly promptDef = loadPromptDefinition('v1');

  constructor(private readonly config: AiServiceConfig) {}

  getPromptVersion(): string {
    return this.promptDef.version;
  }

  async analyzeResume(curriculo: string, vaga: string): Promise<AiAnalysisOutput> {
    if (this.config.provider === 'mock') {
      return {
        result: runDeterministicMockAnalysis(curriculo, vaga),
        versaoPrompt: this.promptDef.version,
        providerUsed: 'mock'
      };
    }

    if (!this.config.apiKey || this.config.apiKey.trim().length === 0) {
      throw new AppError(
        'Chave da API de IA (AI_API_KEY) não configurada no servidor.',
        500,
        'AI_KEY_MISSING'
      );
    }

    const prompt = buildAnalysisPrompt({
      curriculo,
      vaga,
      definition: this.promptDef
    });

    const rawOutput = await this.callProviderWithRetry(prompt.system, prompt.user, prompt.temperature);

    try {
      return {
        result: parseAndValidateAiOutput(rawOutput),
        versaoPrompt: prompt.version,
        providerUsed: this.config.provider
      };
    } catch {
      // Tentativa única de reparo se o modelo devolveu JSON fora do formato
      const repairUser = `O texto abaixo não é um JSON válido no schema exigido. Converta-o exclusivamente para o JSON válido especificado nas instruções anteriores, sem comentários:\n\n${rawOutput.slice(0, 4000)}`;
      const repairedRaw = await this.callProviderWithRetry(prompt.system, repairUser, 0);
      return {
        result: parseAndValidateAiOutput(repairedRaw),
        versaoPrompt: prompt.version,
        providerUsed: this.config.provider
      };
    }
  }

  private async callProviderWithRetry(
    systemPrompt: string,
    userPrompt: string,
    temperature: number
  ): Promise<string> {
    let lastError: unknown;

    for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
      try {
        if (this.config.provider === 'openai') {
          return await this.callOpenAi(systemPrompt, userPrompt, temperature);
        }
        return await this.callGemini(systemPrompt, userPrompt, temperature);
      } catch (err) {
        lastError = err;
        const isFinalAttempt = attempt === RETRY_DELAYS_MS.length;
        const appErr = err instanceof AppError ? err : null;

        // Não faz retry para erros definitivos de autenticação/configuração
        if (appErr && appErr.statusCode >= 400 && appErr.statusCode < 500 && appErr.statusCode !== 429) {
          throw err;
        }

        if (!isFinalAttempt) {
          await sleep(RETRY_DELAYS_MS[attempt]);
        }
      }
    }

    if (lastError instanceof AppError) {
      throw lastError;
    }

    throw new AppError(
      'O serviço de IA está temporariamente indisponível. Tente novamente em instantes.',
      504,
      'AI_PROVIDER_UNAVAILABLE'
    );
  }

  private async callOpenAi(
    systemPrompt: string,
    userPrompt: string,
    temperature: number
  ): Promise<string> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.config.timeoutMs);

    try {
      const endpoint = `${this.config.baseUrl.replace(/\/+$/, '')}/chat/completions`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.config.apiKey}`
        },
        body: JSON.stringify({
          model: this.config.model,
          temperature,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ]
        }),
        signal: controller.signal
      });

      if (response.status === 429) {
        throw new AppError('Limite de requisições da API de IA atingido.', 429, 'AI_RATE_LIMIT');
      }
      if (!response.ok) {
        throw new AppError(
          `Erro na API de IA (HTTP ${response.status}).`,
          response.status >= 500 ? 502 : 400,
          'AI_HTTP_ERROR'
        );
      }

      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = data.choices?.[0]?.message?.content;
      if (!content) {
        throw new AppError('Resposta vazia da API de IA.', 502, 'AI_EMPTY_RESPONSE');
      }
      return content;
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') {
        throw new AppError('Tempo limite excedido ao aguardar resposta da IA.', 504, 'AI_TIMEOUT');
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  private async callGemini(
    systemPrompt: string,
    userPrompt: string,
    temperature: number
  ): Promise<string> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.config.timeoutMs);

    try {
      const model = this.config.model || 'gemini-2.0-flash';
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(this.config.apiKey)}`;

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: {
            temperature,
            responseMimeType: 'application/json'
          }
        }),
        signal: controller.signal
      });

      if (response.status === 429) {
        throw new AppError('Limite de requisições da API Gemini atingido.', 429, 'AI_RATE_LIMIT');
      }
      if (!response.ok) {
        throw new AppError(
          `Erro na API Gemini (HTTP ${response.status}).`,
          response.status >= 500 ? 502 : 400,
          'AI_HTTP_ERROR'
        );
      }

      const data = (await response.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) {
        throw new AppError('Resposta vazia da API Gemini.', 502, 'AI_EMPTY_RESPONSE');
      }
      return text;
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') {
        throw new AppError('Tempo limite excedido ao aguardar resposta da IA.', 504, 'AI_TIMEOUT');
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }
}
