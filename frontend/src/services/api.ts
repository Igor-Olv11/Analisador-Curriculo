import { AnalysisRecord, User } from '../types/api';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3001').replace(/\/+$/, '');

export class ApiError extends Error {
  public readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('matchcv_token');
  const isFormData = options.body instanceof FormData;

  const headers: Record<string, string> = {
    ...(options.body && !isFormData ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers as Record<string, string> | undefined)
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers
  });

  if (!res.ok) {
    let message = 'Erro inesperado na requisição.';
    try {
      const data = await res.json();
      if (data?.message) message = data.message;
    } catch {
      // ignora erro de JSON
    }
    throw new ApiError(message, res.status);
  }

  return res.json() as Promise<T>;
}

export const api = {
  register(email: string, senha: string) {
    return request<{ user: User; token: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, senha })
    });
  },

  login(email: string, senha: string) {
    return request<{ user: User; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, senha })
    });
  },

  getMe() {
    return request<{ user: User }>('/api/auth/me');
  },

  listAnalyses() {
    return request<{ analyses: AnalysisRecord[] }>('/api/analyses');
  },

  getAnalysis(id: number) {
    return request<{ analysis: AnalysisRecord }>(`/api/analyses/${id}`);
  },

  createAnalysis(params: {
    tituloVaga?: string;
    vagaTexto: string;
    curriculoTexto?: string;
    arquivo?: File | null;
  }) {
    if (params.arquivo) {
      const formData = new FormData();
      if (params.tituloVaga) formData.append('titulo_vaga', params.tituloVaga);
      formData.append('vaga_texto', params.vagaTexto);
      formData.append('curriculo', params.arquivo);
      return request<{ analysis: AnalysisRecord; cached: boolean }>('/api/analyses', {
        method: 'POST',
        body: formData
      });
    }

    return request<{ analysis: AnalysisRecord; cached: boolean }>('/api/analyses', {
      method: 'POST',
      body: JSON.stringify({
        titulo_vaga: params.tituloVaga,
        vaga_texto: params.vagaTexto,
        curriculo_texto: params.curriculoTexto
      })
    });
  },

  deleteAnalysis(id: number) {
    return request<{ deleted: boolean; id: number }>(`/api/analyses/${id}`, {
      method: 'DELETE'
    });
  }
};
