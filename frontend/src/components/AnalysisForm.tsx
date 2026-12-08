import { ChangeEvent, FormEvent, useState } from 'react';
import { FileText, ShieldAlert, Sparkles, Upload } from 'lucide-react';
import { api, ApiError } from '../services/api';
import { AnalysisRecord } from '../types/api';

interface AnalysisFormProps {
  onAnalyzed: (analysis: AnalysisRecord, cached: boolean) => void;
}

export function AnalysisForm({ onAnalyzed }: AnalysisFormProps) {
  const [inputMode, setInputMode] = useState<'file' | 'text'>('file');
  const [tituloVaga, setTituloVaga] = useState('');
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [curriculoTexto, setCurriculoTexto] = useState('');
  const [vagaTexto, setVagaTexto] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setArquivo(file);
    setError(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (inputMode === 'file' && !arquivo) {
      setError('Selecione um arquivo PDF, DOCX ou TXT do currículo.');
      return;
    }

    if (inputMode === 'text' && curriculoTexto.trim().length < 30) {
      setError('Cole o texto do currículo (mínimo 30 caracteres).');
      return;
    }

    setLoading(true);
    try {
      const res = await api.createAnalysis({
        tituloVaga: tituloVaga.trim() || undefined,
        vagaTexto: vagaTexto.trim(),
        curriculoTexto: inputMode === 'text' ? curriculoTexto.trim() : undefined,
        arquivo: inputMode === 'file' ? arquivo : undefined
      });
      onAnalyzed(res.analysis, res.cached);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Erro ao analisar o currículo. Tente novamente.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5 print:hidden"
    >
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-violet-400" />
          <h2 className="text-lg font-semibold">Nova análise de aderência</h2>
        </div>

        <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
          <button
            type="button"
            onClick={() => setInputMode('file')}
            className={`px-3 py-1.5 rounded-lg font-medium transition ${
              inputMode === 'file' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Enviar PDF / DOCX
          </button>
          <button
            type="button"
            onClick={() => setInputMode('text')}
            className={`px-3 py-1.5 rounded-lg font-medium transition ${
              inputMode === 'text' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Colar texto
          </button>
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-400 mb-1.5">
          Título da vaga (opcional)
        </label>
        <input
          type="text"
          placeholder="Ex: Pessoa Desenvolvedora Backend Pleno (Node.js)"
          value={tituloVaga}
          onChange={(e) => setTituloVaga(e.target.value)}
          maxLength={160}
          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-violet-500"
        />
      </div>

      {inputMode === 'file' ? (
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1.5">
            Arquivo do currículo (PDF, DOCX ou TXT — até 5 MB)
          </label>
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-700 hover:border-violet-500/70 rounded-xl p-6 cursor-pointer bg-slate-950/60 transition">
            <Upload className="w-6 h-6 text-violet-400 mb-2" />
            <span className="text-sm text-slate-300 font-medium">
              {arquivo ? arquivo.name : 'Clique para selecionar o currículo'}
            </span>
            <span className="text-xs text-slate-500 mt-1">
              O texto é extraído no backend e nunca armazenado em logs
            </span>
            <input
              type="file"
              accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>
      ) : (
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1.5">
            Texto do currículo *
          </label>
          <textarea
            rows={6}
            placeholder="Cole aqui as experiências, habilidades e formação do currículo..."
            value={curriculoTexto}
            onChange={(e) => setCurriculoTexto(e.target.value)}
            maxLength={15000}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-violet-500 text-sm"
          />
        </div>
      )}

      <div>
        <label className="block text-xs font-medium text-slate-400 mb-1.5">
          Descrição da vaga *
        </label>
        <textarea
          rows={5}
          required
          placeholder="Cole aqui os requisitos, stack técnica e responsabilidades da vaga..."
          value={vagaTexto}
          onChange={(e) => setVagaTexto(e.target.value)}
          maxLength={8000}
          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-violet-500 text-sm"
        />
      </div>

      <div className="flex items-start gap-2.5 text-xs text-slate-400 bg-slate-950/70 border border-slate-800 rounded-xl p-3">
        <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <p>
          <strong>Privacidade:</strong> Apenas o hash da entrada e o relatório JSON são salvos no
          seu histórico. Você pode excluir qualquer análise permanentemente quando quiser.
        </p>
      </div>

      {error && (
        <p className="text-sm text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2">
          {error}
        </p>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-medium text-sm transition"
        >
          <FileText className="w-4 h-4" />
          {loading ? 'Analisando com IA...' : 'Analisar aderência'}
        </button>
      </div>
    </form>
  );
}
