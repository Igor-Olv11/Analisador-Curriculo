export interface User {
  id: number;
  email: string;
  criado_em: string;
}

export interface SectionSuggestion {
  secao: string;
  sugestao: string;
}

export interface AnalysisResultJson {
  nota: number;
  resumo_executivo: string;
  pontos_fortes: string[];
  lacunas: string[];
  palavras_chave_ausentes: string[];
  sugestoes_por_secao: SectionSuggestion[];
}

export interface AnalysisRecord {
  id: number;
  user_id: number;
  titulo_vaga: string;
  hash_entrada: string;
  resultado_json: AnalysisResultJson;
  versao_prompt: string;
  criado_em: string;
}
