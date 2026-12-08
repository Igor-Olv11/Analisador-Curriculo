import { useEffect, useState } from 'react';
import { History, Trash2 } from 'lucide-react';
import { api, ApiError } from '../services/api';
import { AnalysisRecord } from '../types/api';
import { Layout } from '../components/Layout';
import { AnalysisForm } from '../components/AnalysisForm';
import { AnalysisResultView } from '../components/AnalysisResultView';

export function DashboardPage() {
  const [analyses, setAnalyses] = useState<AnalysisRecord[]>([]);
  const [selected, setSelected] = useState<AnalysisRecord | null>(null);
  const [isCachedResult, setIsCachedResult] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .listAnalyses()
      .then((res) => {
        setAnalyses(res.analyses);
        if (res.analyses.length > 0) {
          setSelected(res.analyses[0]);
        }
      })
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : 'Erro ao carregar histórico.')
      )
      .finally(() => setLoading(false));
  }, []);

  function handleAnalyzed(analysis: AnalysisRecord, cached: boolean) {
    setSelected(analysis);
    setIsCachedResult(cached);
    setAnalyses((prev) => {
      const exists = prev.some((item) => item.id === analysis.id);
      if (exists) return prev;
      return [analysis, ...prev];
    });
  }

  async function handleDelete(id: number) {
    if (!confirm('Deseja apagar esta análise permanentemente?')) return;
    try {
      await api.deleteAnalysis(id);
      const remaining = analyses.filter((item) => item.id !== id);
      setAnalyses(remaining);
      if (selected?.id === id) {
        setSelected(remaining[0] ?? null);
        setIsCachedResult(false);
      }
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Erro ao excluir análise.');
    }
  }

  return (
    <Layout>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <AnalysisForm onAnalyzed={handleAnalyzed} />

          {selected && <AnalysisResultView analysis={selected} cached={isCachedResult} />}
        </div>

        <aside className="lg:col-span-4 print:hidden">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl sticky top-24">
            <div className="flex items-center gap-2 mb-4">
              <History className="w-5 h-5 text-violet-400" />
              <h2 className="font-semibold">Histórico de análises</h2>
            </div>

            {error && <p className="text-xs text-rose-400 mb-3">{error}</p>}

            {loading ? (
              <p className="text-sm text-slate-400">Carregando...</p>
            ) : analyses.length === 0 ? (
              <p className="text-sm text-slate-500">
                Nenhuma análise salva ainda. Envie seu primeiro currículo ao lado.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
                {analyses.map((item) => {
                  const active = selected?.id === item.id;
                  return (
                    <div
                      key={item.id}
                      onClick={() => {
                        setSelected(item);
                        setIsCachedResult(false);
                      }}
                      className={`p-3.5 rounded-xl border cursor-pointer transition flex items-start justify-between gap-2 ${
                        active
                          ? 'bg-violet-500/15 border-violet-500/50'
                          : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-100 truncate">
                          {item.titulo_vaga}
                        </p>
                        <div className="flex items-center gap-2 mt-1 text-xs text-slate-400">
                          <span className="font-semibold text-violet-300">
                            {item.resultado_json.nota}/100
                          </span>
                          <span>•</span>
                          <span>{new Date(item.criado_em).toLocaleDateString('pt-BR')}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(item.id);
                        }}
                        title="Excluir análise"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>
    </Layout>
  );
}
