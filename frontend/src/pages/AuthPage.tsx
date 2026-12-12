import { FormEvent, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { ApiError } from '../services/api';

export function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email, senha);
      } else {
        await register(email, senha);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao autenticar.');
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoLogin() {
    setError(null);
    setLoading(true);
    try {
      await login('demo@curriculoia.dev', 'demo1234');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Conta demo indisponível.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex flex-col">
      <div className="h-1.5 bg-[#0047FF] w-full" />

      <div className="flex-1 flex items-center justify-center p-4">
        <div className="max-w-3xl w-full grid grid-cols-1 md:grid-cols-12 dossier-frame bg-white">
          {/* Coluna editorial sólida */}
          <div className="md:col-span-5 bg-[#0047FF] text-white p-8 flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 bg-white notch-tr mb-8 flex items-center justify-center">
                <div className="w-3 h-3 bg-[#0047FF]" />
              </div>
              <h1 className="text-2xl font-bold tracking-tight uppercase">MatchCV IA</h1>
              <p className="text-sm text-white/85 mt-3 leading-relaxed">
                Compare currículos (PDF ou DOCX) com a descrição da vaga. Receba nota objetiva,
                lacunas e ajustes por seção.
              </p>
            </div>

            <div className="mt-10 pt-4 border-t border-white/25 text-[11px] tabular-mono text-white/80 space-y-1">
              <p>SCHEMA VALIDADO · ZOD</p>
              <p>ANTI-INJECTION · CACHE SHA-256</p>
            </div>
          </div>

          {/* Formulário direto */}
          <div className="md:col-span-7 p-8">
            <div className="grid grid-cols-2 border-[1.5px] border-[#0E1116] mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`py-2 text-xs font-bold uppercase tracking-wider transition-colors ${
                  mode === 'login'
                    ? 'bg-[#0E1116] text-white'
                    : 'bg-white text-[#555B66] hover:text-[#0E1116]'
                }`}
              >
                Entrar
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`py-2 text-xs font-bold uppercase tracking-wider border-l-[1.5px] border-[#0E1116] transition-colors ${
                  mode === 'register'
                    ? 'bg-[#0E1116] text-white'
                    : 'bg-white text-[#555B66] hover:text-[#0E1116]'
                }`}
              >
                Criar conta
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#555B66] mb-1">
                  E-mail
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@exemplo.com"
                  className="w-full px-3 py-2.5 bg-[#FAF9F6] border-[1.5px] border-[#0E1116] text-sm text-[#0E1116] placeholder-[#8C919C] focus:outline-none focus:bg-white focus:border-[#0047FF]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#555B66] mb-1">
                  Senha
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="w-full px-3 py-2.5 bg-[#FAF9F6] border-[1.5px] border-[#0E1116] text-sm text-[#0E1116] placeholder-[#8C919C] focus:outline-none focus:bg-white focus:border-[#0047FF]"
                />
              </div>

              {error && (
                <p className="text-xs font-medium text-white bg-[#C81E1E] px-3 py-2">{error}</p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 bg-[#0047FF] hover:bg-[#0E1116] disabled:opacity-50 text-xs font-bold uppercase tracking-wider text-white notch-tr transition-colors"
              >
                {loading ? 'Aguarde...' : mode === 'login' ? 'Acessar painel' : 'Cadastrar e entrar'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-[#DCD8CE]">
              <button
                type="button"
                onClick={handleDemoLogin}
                disabled={loading}
                className="w-full py-2.5 border-[1.5px] border-[#0E1116] bg-[#EFECE6] hover:bg-[#E2DFD6] text-[#0E1116] text-xs font-bold uppercase tracking-wider transition-colors"
              >
                Entrar direto com conta Demo
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
