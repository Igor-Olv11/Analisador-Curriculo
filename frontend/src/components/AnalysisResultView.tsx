import { Download, Printer } from 'lucide-react';
import { AnalysisRecord } from '../types/api';

interface AnalysisResultViewProps {
  analysis: AnalysisRecord;
  cached?: boolean;
}

export function AnalysisResultView({ analysis, cached }: AnalysisResultViewProps) {
  const res = analysis.resultado_json;

  const scoreBg =
    res.nota >= 75
      ? 'bg-[#0D7A4E] text-white'
      : res.nota >= 45
        ? 'bg-[#B45309] text-white'
        : 'bg-[#C81E1E] text-white';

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
    <div className="bg-white dossier-frame p-6 space-y-6">
      {/* Cabeçalho estilo dossiê com selo de nota chanfrado */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b-[1.5px] border-[#0E1116] pb-5">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-bold uppercase tracking-widest px-2 py-0.5 bg-[#0E1116] text-white tabular-mono">
              {analysis.versao_prompt}
            </span>
            {cached && (
              <span className="text-[11px] font-bold uppercase tracking-widest px-2 py-0.5 bg-[#0047FF] text-white tabular-mono">
                Cache Hit
              </span>
            )}
            <span className="text-xs tabular-mono text-[#555B66]">
              {new Date(analysis.criado_em).toLocaleString('pt-BR')}
            </span>
          </div>
          <h2 className="text-xl font-bold tracking-tight mt-2">{analysis.titulo_vaga}</h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className={`px-4 py-2 notch-tr text-center ${scoreBg}`}>
            <span className="block text-[10px] font-bold uppercase tracking-widest opacity-85">
              Aderência
            </span>
            <span className="text-2xl font-extrabold tabular-mono">{res.nota}/100</span>
          </div>

          <div className="flex flex-col gap-1 print:hidden">
            <button
              type="button"
              onClick={handleExportMarkdown}
              title="Exportar Markdown"
              className="p-2 border-[1.5px] border-[#0E1116] text-[#0E1116] hover:bg-[#0E1116] hover:text-white transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              title="Imprimir / Salvar PDF"
              className="p-2 border-[1.5px] border-[#0E1116] text-[#0E1116] hover:bg-[#0E1116] hover:text-white transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Resumo com barra sólida esquerda */}
      <div className="border-l-4 border-[#0047FF] bg-[#FAF9F6] px-4 py-3 text-sm text-[#0E1116] leading-relaxed">
        {res.resumo_executivo}
      </div>

      {/* Comparativo lado a lado com divisória sólida */}
      <div className="grid grid-cols-1 md:grid-cols-2 border-[1.5px] border-[#0E1116] divide-y-[1.5px] md:divide-y-0 md:divide-x-[1.5px] divide-[#0E1116]">
        <div className="p-4">
          <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0D7A4E] mb-3">
            + Pontos fortes
          </h3>
          <ul className="space-y-2 text-sm text-[#0E1116]">
            {res.pontos_fortes.map((item, idx) => (
              <li key={idx} className="flex gap-2">
                <span className="tabular-mono text-xs text-[#0D7A4E] font-bold">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="p-4">
          <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B45309] mb-3">
            - Lacunas identificadas
          </h3>
          <ul className="space-y-2 text-sm text-[#0E1116]">
            {res.lacunas.map((item, idx) => (
              <li key={idx} className="flex gap-2">
                <span className="tabular-mono text-xs text-[#B45309] font-bold">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Palavras-chave ausentes */}
      <div>
        <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#555B66] mb-2.5">
          Palavras-chave ausentes (ATS)
        </h3>
        {res.palavras_chave_ausentes.length === 0 ? (
          <p className="text-xs text-[#555B66]">Nenhuma palavra-chave técnica ausente.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {res.palavras_chave_ausentes.map((kw) => (
              <span
                key={kw}
                className="px-2.5 py-1 text-xs font-semibold tabular-mono bg-[#EFECE6] text-[#0E1116] border border-[#0E1116]"
              >
                {kw}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Sugestões numeradas */}
      <div>
        <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#555B66] mb-3">
          Sugestões por seção
        </h3>
        <div className="divide-y divide-[#DCD8CE] border-[1.5px] border-[#0E1116]">
          {res.sugestoes_por_secao.map((item, idx) => (
            <div key={idx} className="p-4 bg-[#FAF9F6] flex flex-col sm:flex-row sm:gap-4 text-sm">
              <span className="w-32 shrink-0 text-xs font-bold uppercase tracking-wider text-[#0047FF] mb-1 sm:mb-0">
                {String(idx + 1).padStart(2, '0')} · {item.secao}
              </span>
              <p className="text-[#0E1116]">{item.sugestao}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
