import { ReactNode } from 'react';
import { FileSearch, LogOut } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <header className="border-b border-slate-800/80 bg-slate-900/70 backdrop-blur sticky top-0 z-20 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5 font-semibold text-lg tracking-tight">
            <span className="p-2 rounded-lg bg-violet-500/20 text-violet-400 border border-violet-500/30">
              <FileSearch className="w-5 h-5" />
            </span>
            <span>MatchCV IA</span>
          </div>

          {user && (
            <div className="flex items-center gap-4">
              <span className="text-sm text-slate-400 hidden sm:inline">{user.email}</span>
              <button
                onClick={logout}
                className="inline-flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white transition"
              >
                <LogOut className="w-4 h-4" />
                Sair
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">{children}</main>
    </div>
  );
}
