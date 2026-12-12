import { ChangeEvent, FormEvent, useState } from 'react';
import { ArrowRight, Upload } from 'lucide-react';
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
      className="bg-white dossier-frame p-6 space-y-5 print:hidden"
    >
      <div className="flex items-center justify-between flex-wrap gap-3 border-b border-[#DCD8CE] pb-3">
        <h2 className="text-xs font-bold uppercase tracking-[0.15em] text-[#0E1116]">
          Nova comparação currículo × vaga
        </h2>

        <div className="flex border-[1.5px] border-[#0E1116] text-[11px] font-bold uppercase tracking-wider">
          <button
            type="button"
            onClick={() => setInputMode('file')}
            className={`px-3 py-1.5 transition-colors ${
              inputMode === 'file'
                ? 'bg-[#0E1116] text-white'
                : 'bg-white text-[#555B66] hover:text-[#0E1116]'
            }`}
          >
            Arquivo PDF / DOCX
          </button>
          <button
            type="button"
            onClick={() => setInputMode('text')}
            className={`px-3 py-1.5 border-l-[1.5px] border-[#0E1116] transition-colors ${
              inputMode === 'text'
                ? 'bg-[#0E1116] text-white'
                : 'bg-white text-[#555B66] hover:text-[#0E1116]'
            }`}
          >
            Texto
          </button>
        </div>
      </div>

      <div>
        <label className="block text-[11px] font-bold uppercase tracking-wider text-[#555B66] mb-1">
          Título da vaga (opcional)
        </label>
        <input
          type="text"
          placeholder="Ex: Desenvolvedor Backend Pleno (Node.js)"
          value={tituloVaga}
          onChange={(e) => setTituloVaga(e.target.value)}
          maxLength={160}
          className="w-full px-3 py-2.5 bg-[#FAF9F6] border-[1.5px] border-[#0E1116] text-sm text-[#0E1116] placeholder-[#8C919C] focus:outline-none focus:bg-white focus:border-[#0047FF]"
        />
      </div>

      {inputMode === 'file' ? (
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-[#555B66] mb-1">
            Currículo (PDF, DOCX ou TXT · máx. 5 MB)
          </label>
          <label className="flex items-center justify-between gap-4 border-[1.5px] border-[#0E1116] bg-[#EFECE6] hover:bg-[#E5E1D8] p-4 cursor-pointer transition-colors">
            <div className="min-w-0">
              <span className="block text-sm font-semibold text-[#0E1116] truncate">
                {arquivo ? arquivo.name : 'Selecionar arquivo do currículo'}
              </span>
              <span className="block text-xs text-[#555B66] mt-0.5">
                Texto extraído no backend, sem gravação em logs
              </span>
            </div>
            <span className="px-3 py-1.5 bg-[#0E1116] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 shrink-0">
              <Upload className="w-3.5 h-3.5" />
              Arquivo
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
          <label className="block text-[11px] font-bold uppercase tracking-wider text-[#555B66] mb-1">
            Texto do currículo *
          </label>
          <textarea
            rows={5}
            placeholder="Cole experiências, habilidades e formação..."
            value={curriculoTexto}
            onChange={(e) => setCurriculoTexto(e.target.value)}
            maxLength={15000}
            className="w-full px-3 py-2.5 bg-[#FAF9F6] border-[1.5px] border-[#0E1116] text-sm text-[#0E1116] placeholder-[#8C919C] focus:outline-none focus:bg-white focus:border-[#0047FF]"
          />
        </div>
      )}

      <div>
        <label className="block text-[11px] font-bold uppercase tracking-wider text-[#555B66] mb-1">
          Descrição da vaga *
        </label>
        <textarea
          rows={4}
          required
          placeholder="Cole requisitos técnicos e responsabilidades da vaga..."
          value={vagaTexto}
          onChange={(e) => setVagaTexto(e.target.value)}
          maxLength={8000}
          className="w-full px-3 py-2.5 bg-[#FAF9F6] border-[1.5px] border-[#0E1116] text-sm text-[#0E1116] placeholder-[#8C919C] focus:outline-none focus:bg-white focus:border-[#0047FF]"
        />
      </div>

      {error && (
        <p className="text-xs font-medium text-white bg-[#C81E1E] px-3 py-2">{error}</p>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <p className="text-[11px] text-[#555B66]">
          Privacidade: apenas o hash SHA-256 e o JSON de resultado são salvos.
        </p>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#0047FF] hover:bg-[#0E1116] disabled:opacity-50 text-white font-bold text-xs uppercase tracking-wider notch-tr transition-colors shrink-0"
        >
          {loading ? 'Analisando...' : 'Analisar aderência'}
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </form>
  );
}
