import React, { useState } from 'react';
import { BookOpenCheck, Sparkles, CheckCircle2, ArrowRight } from 'lucide-react';

interface LoginScreenProps {
  isSupabaseConfigured: boolean;
  loading: boolean;
  error: string | null;
  onGoogleLogin: () => void;
  onEmailLogin: (email: string, password: string, isSignUp: boolean) => Promise<void>;
  onDemoLogin: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  isSupabaseConfigured,
  loading,
  error,
  onGoogleLogin,
  onEmailLogin,
  onDemoLogin,
}) => {
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) return;
    void onEmailLogin(email.trim(), password, isSignUp);
  };
  return (
    <div className="min-h-screen bg-studydo-mesh flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md clay-white rounded-[32px] overflow-hidden">
        {/* Top playful illustration area */}
        <div className="relative px-6 pt-8 pb-10 clay-sky overflow-hidden">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-2xl bg-[#2563EB] flex items-center justify-center text-white shadow-md">
                <BookOpenCheck className="w-5 h-5" />
              </div>
              <span className="font-extrabold text-xl tracking-tight text-[#181A20]">StudyDo</span>
            </div>
            <span className="px-3 py-1 rounded-full bg-white/80 text-xs font-bold text-[#2563EB] shadow-sm">
              5-Sem Vault
            </span>
          </div>

          {/* Speech bubble card + floating accent */}
          <div className="relative mx-auto max-w-[290px] my-2">
            <div className="absolute -right-3 -top-4 w-16 h-16 rounded-full bg-[#FACC15] opacity-90 blur-[1px]" />
            <div className="absolute -left-4 bottom-2 w-12 h-12 rounded-2xl rotate-12 bg-[#FF9F68]/80" />

            <div className="relative bg-gradient-to-br from-[#3B82F6] to-[#2563EB] text-white rounded-3xl p-5 shadow-lg border-2 border-white">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/20 text-[11px] font-bold mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                AI Syllabus Scanner
              </div>
              <h2 className="text-2xl font-extrabold leading-tight">
                Study Smart.
                <br />
                Track Every Topic.
              </h2>
              <p className="text-xs text-blue-100 mt-2 leading-relaxed">
                Turn any syllabus PDF into an interactive checklist, and keep notes, PPTs, and practicals in one place.
              </p>
            </div>
          </div>

          {/* Mini floating checklist preview */}
          <div className="mt-5 mx-auto max-w-[260px] bg-white rounded-2xl px-4 py-3 shadow-soft flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
              <div>
                <p className="text-xs font-bold text-[#181A20]">DBMS Unit 1</p>
                <p className="text-[11px] text-slate-400">3-tier architecture</p>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-bold">
              Done
            </span>
          </div>
        </div>

        {/* Bottom white CTA sheet */}
        <div className="px-7 pt-7 pb-8 bg-white text-center">
          <h1 className="text-2xl font-extrabold text-[#181A20] tracking-tight">
            Clear View in 10 Seconds
          </h1>
          <p className="text-sm text-slate-500 mt-2 leading-relaxed">
            See what is done, what is left, and where every file lives — synced across phone and laptop.
          </p>

          {error && (
            <div className="mt-4 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700 text-left">
              {error}
            </div>
          )}

          <div className="mt-6 space-y-3">
            <button
              type="button"
              disabled={loading || !isSupabaseConfigured}
              onClick={onGoogleLogin}
              className="w-full flex items-center justify-between px-5 py-3.5 rounded-full bg-[#181A20] text-white font-bold text-sm shadow-nav hover:bg-slate-800 active:scale-[0.99] transition disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <span className="flex items-center gap-3">
                <span className="w-7 h-7 rounded-full bg-white flex items-center justify-center">
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                </span>
                <span>{loading ? 'Signing in...' : 'Continue with Google'}</span>
              </span>
              <ArrowRight className="w-4 h-4 text-slate-300" />
            </button>

            <button
              type="button"
              onClick={onDemoLogin}
              className="w-full py-3 rounded-full bg-[#F1F5F9] hover:bg-slate-200 text-[#181A20] font-bold text-sm transition"
            >
              {isSupabaseConfigured ? 'Try Demo Mode (Offline)' : 'Open StudyDo (Local Demo Mode)'}
            </button>

            {isSupabaseConfigured && (
              <div className="pt-1">
                {!showEmailForm ? (
                  <button
                    type="button"
                    onClick={() => setShowEmailForm(true)}
                    className="text-xs font-bold text-[#2563EB] hover:underline"
                  >
                    Sign in with Email &amp; Password instead
                  </button>
                ) : (
                  <form onSubmit={handleEmailSubmit} className="mt-3 space-y-2.5 text-left bg-[#F6F8FC] p-3.5 rounded-2xl">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-[#181A20]">
                        {isSignUp ? 'Create Account' : 'Email Sign In'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsSignUp((v) => !v)}
                        className="text-[11px] font-bold text-[#2563EB] hover:underline"
                      >
                        {isSignUp ? 'Have an account? Sign in' : 'New user? Sign up'}
                      </button>
                    </div>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2 rounded-xl bg-white text-xs font-semibold border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Password (min 6 chars)"
                      className="w-full px-3.5 py-2 rounded-xl bg-white text-xs font-semibold border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-2.5 rounded-full bg-[#2563EB] text-white text-xs font-bold hover:bg-blue-700 disabled:opacity-50"
                    >
                      {loading ? 'Please wait...' : isSignUp ? 'Sign Up' : 'Sign In'}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
