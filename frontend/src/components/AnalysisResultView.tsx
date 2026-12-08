import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Printer,
  Sparkles,
  Tag
} from 'lucide-react';
import { AnalysisRecord } from '../types/api';

interface AnalysisResultViewProps {
  analysis: AnalysisRecord;
  cached?: boolean;
}

export function AnalysisResultView({ analysis, cached }: AnalysisResultViewProps) {
  const res = analysis.resultado_json;

  const scoreColor =
    res.nota >= 75
      ? 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10'
      : res.nota >= 45
        ? 'text-amber-400 border-amber-500/40 bg-amber-500/10'
        : 'text-rose-400 border-rose-500/40 bg-rose-500/10';

  function handleExportMarkdown() {
    const md = [
      `# Relatório de Aderência — ${analysis.titulo_vaga}`,
      `**Nota:** ${res.nota}/100 | **Prompt:** ${analysis.versao_prompt}`,
      '',
      `## Resumo Executivo`,
      res.resumo_executivo,
      '',
      `## Pontos Fortes`,
      ...res.pontos_fortes.map((p) => `- ${p}`),
      '',
      `## Lacunas`,
      ...res.lacunas.map((l) => `- ${l}`),
      '',
      `## Palavras-chave Ausentes`,
      res.palavras_chave_ausentes.length > 0 ? res.palavras_chave_ausentes.join(', ') : 'Nenhuma',
      '',
      `## Sugestões por Seção`,
      ...res.sugestoes_por_secao.map((s) => `- **${s.secao}:** ${s.sugestao}`)
    ].join('\n');

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analise-${analysis.id}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-xl font-bold">{analysis.titulo_vaga}</h2>
            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
              {analysis.versao_prompt}
            </span>
            {cached && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30">
                Cache por hash
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Analisado em {new Date(analysis.criado_em).toLocaleString('pt-BR')}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className={`px-4 py-2 rounded-2xl border text-center ${scoreColor}`}>
            <span className="block text-[11px] uppercase tracking-wider opacity-80">Nota</span>
            <span className="text-2xl font-extrabold">{res.nota}/100</span>
          </div>

          <div className="flex gap-1.5 print:hidden">
            <button
              type="button"
              onClick={handleExportMarkdown}
              title="Exportar relatório Markdown"
              className="p-2.5 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              <Download className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              title="Imprimir / Salvar PDF"
              className="p-2.5 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              <Printer className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <p className="text-sm text-slate-200 leading-relaxed bg-slate-950/60 border border-slate-800 rounded-xl p-4">
        {res.resumo_executivo}
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-4">
          <h3 className="text-sm font-semibold flex items-center gap-2 text-emerald-400 mb-3">
            <CheckCircle2 className="w-4 h-4" />
            Pontos fortes
          </h3>
          <ul className="space-y-2 text-sm text-slate-300 list-disc list-inside">
            {res.pontos_fortes.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-4">
          <h3 className="text-sm font-semibold flex items-center gap-2 text-amber-400 mb-3">
            <AlertTriangle className="w-4 h-4" />
            Lacunas identificadas
          </h3>
          <ul className="space-y-2 text-sm text-slate-300 list-disc list-inside">
            {res.lacunas.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold flex items-center gap-2 text-slate-200 mb-2.5">
          <Tag className="w-4 h-4 text-violet-400" />
          Palavras-chave ausentes
        </h3>
        {res.palavras_chave_ausentes.length === 0 ? (
          <p className="text-xs text-slate-400">Nenhuma palavra-chave técnica ausente detectada.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {res.palavras_chave_ausentes.map((kw) => (
              <span
                key={kw}
                className="px-3 py-1 rounded-full text-xs font-medium bg-rose-500/10 text-rose-300 border border-rose-500/25"
              >
                {kw}
              </span>
            ))}
          </div>
        )}
      </div>

      <div>
        <h3 className="text-sm font-semibold flex items-center gap-2 text-slate-200 mb-3">
          <Sparkles className="w-4 h-4 text-violet-400" />
          Sugestões de melhoria por seção
        </h3>
        <div className="space-y-3">
          {res.sugestoes_por_secao.map((item, idx) => (
            <div
              key={idx}
              className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 text-sm"
            >
              <span className="inline-block text-xs font-semibold uppercase tracking-wide text-violet-300 mb-1">
                {item.secao}
              </span>
              <p className="text-slate-300">{item.sugestao}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
