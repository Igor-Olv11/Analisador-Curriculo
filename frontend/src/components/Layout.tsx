import { ReactNode } from 'react';
import { LogOut } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#0E1116] flex flex-col">
      <div className="h-1.5 bg-[#0047FF] w-full print:hidden" />
      <header className="border-b-[1.5px] border-[#0E1116] bg-white sticky top-0 z-20 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="w-6 h-6 bg-[#0047FF] notch-tr flex items-center justify-center">
              <span className="w-2 h-2 bg-white" />
            </span>
            <span className="font-bold text-base tracking-tight uppercase">MatchCV</span>
            <span className="text-[11px] tabular-mono px-1.5 py-0.5 bg-[#EFECE6] border border-[#0E1116] text-[#0E1116] hidden sm:inline">
              IA · ATS
            </span>
          </div>

          {user && (
            <div className="flex items-center gap-4">
              <span className="text-xs tabular-mono text-[#555B66] hidden sm:inline">
                {user.email}
              </span>
              <button
                onClick={logout}
                className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider font-semibold px-3 py-1.5 border-[1.5px] border-[#0E1116] bg-[#FAF9F6] hover:bg-[#0E1116] hover:text-white transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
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
