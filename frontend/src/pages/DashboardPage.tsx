import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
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
          <div className="bg-white dossier-frame sticky top-20">
            <div className="px-4 py-3 border-b-[1.5px] border-[#0E1116] bg-[#EFECE6] flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-[#0E1116]">
                Histórico
              </h2>
              <span className="text-[11px] tabular-mono font-bold text-[#555B66]">
                {analyses.length}
              </span>
            </div>

            {error && <p className="text-xs text-white bg-[#C81E1E] p-3">{error}</p>}

            {loading ? (
              <p className="text-xs uppercase tracking-widest text-[#555B66] p-5">Carregando...</p>
            ) : analyses.length === 0 ? (
              <p className="text-xs text-[#555B66] p-5">
                Nenhuma análise salva ainda. Envie um currículo ao lado.
              </p>
            ) : (
              <div className="divide-y divide-[#DCD8CE] max-h-[620px] overflow-y-auto">
                {analyses.map((item) => {
                  const active = selected?.id === item.id;
                  return (
                    <div
                      key={item.id}
                      onClick={() => {
                        setSelected(item);
                        setIsCachedResult(false);
                      }}
                      className={`p-3.5 cursor-pointer transition-colors flex items-start justify-between gap-2 ${
                        active
                          ? 'bg-[#EFECE6] border-l-4 border-l-[#0047FF]'
                          : 'bg-white hover:bg-[#FAF9F6]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0E1116] truncate">
                          {item.titulo_vaga}
                        </p>
                        <div className="flex items-center gap-2 mt-1 text-[11px] tabular-mono text-[#555B66]">
                          <span className="font-bold text-[#0047FF]">
                            {item.resultado_json.nota}/100
                          </span>
                          <span>·</span>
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
                        className="p-1.5 text-[#555B66] hover:text-[#C81E1E] shrink-0"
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
