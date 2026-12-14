import { useState, type FormEvent } from 'react';
import { Moon, Sun, MailCheck, RefreshCw, LogOut, ArrowRight } from 'lucide-react';
import type { User } from 'firebase/auth';
import { AssistantAvatar } from './AssistantAvatar';
import { getTranslations } from '../i18n/translations';
import type { LanguageCode, ThemeMode } from '../types';

interface AuthScreenProps {
  user: User | null;
  language: LanguageCode;
  theme: ThemeMode;
  busy: boolean;
  error: string | null;
  onLanguageChange: (lang: LanguageCode) => void;
  onThemeToggle: () => void;
  onEmailSignIn: (email: string, password: string) => Promise<void>;
  onEmailRegister: (name: string, email: string, password: string) => Promise<void>;
  onGoogleSignIn: () => Promise<void>;
  onResendVerification: () => Promise<void>;
  onRefreshVerification: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function AuthScreen({
  user,
  language,
  theme,
  busy,
  error,
  onLanguageChange,
  onThemeToggle,
  onEmailSignIn,
  onEmailRegister,
  onGoogleSignIn,
  onResendVerification,
  onRefreshVerification,
  onSignOut,
}: AuthScreenProps) {
  const t = getTranslations(language);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [verificationNotice, setVerificationNotice] = useState<string | null>(null);

  if (user && !user.emailVerified) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFF] dark:bg-[#090D1A] px-4 py-8">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-[#1E2947] bg-white dark:bg-[#11182B] p-7 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <AssistantAvatar size="sm" />
            <div className="flex items-center gap-2">
              <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-[#17203A]">
                <button
                  type="button"
                  onClick={() => onLanguageChange('en')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    language === 'en'
                      ? 'bg-white dark:bg-[#11182B] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => onLanguageChange('bn')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    language === 'bn'
                      ? 'bg-white dark:bg-[#11182B] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  বাংলা
                </button>
              </div>
              <button
                type="button"
                onClick={onThemeToggle}
                aria-label={t.settings.theme}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-[#1E2947] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#17203A] transition-colors"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-4">
            <MailCheck className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">{t.auth.verifyTitle}</h1>
          <p className="mt-1 text-sm font-medium text-blue-600 dark:text-blue-400">{user.email}</p>
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{t.auth.verifyBody}</p>

          {verificationNotice && (
            <p className="mt-3 text-xs text-emerald-700 dark:text-emerald-400">{verificationNotice}</p>
          )}
          {error && <p className="mt-3 text-xs text-rose-600 dark:text-rose-400">{error}</p>}

          <div className="mt-6 flex flex-col gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={() => void onRefreshVerification()}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
            >
              <RefreshCw className="w-4 h-4" />
              <span>{t.auth.refreshVerification}</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                await onResendVerification();
                setVerificationNotice(
                  language === 'bn'
                    ? 'যাচাইকরণ ইমেইল পাঠানো হয়েছে।'
                    : 'Verification link sent to your inbox.',
                );
              }}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 dark:border-[#1E2947] text-slate-800 dark:text-slate-100 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-[#17203A] transition-colors"
            >
              {t.auth.resendVerification}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void onSignOut()}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 text-sm font-medium hover:text-slate-900 dark:hover:text-white flex items-center justify-center gap-2 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>{t.auth.signOut}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (mode === 'register') {
      await onEmailRegister(name, email, password);
    } else {
      await onEmailSignIn(email, password);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFF] dark:bg-[#090D1A] flex flex-col">
      <header className="w-full max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
        <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0">
          {t.appName}
        </span>

        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center p-1 rounded-xl bg-slate-200/70 dark:bg-[#17203A]">
            <button
              type="button"
              onClick={() => onLanguageChange('en')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                language === 'en'
                  ? 'bg-white dark:bg-[#11182B] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onLanguageChange('bn')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                language === 'bn'
                  ? 'bg-white dark:bg-[#11182B] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              বাংলা
            </button>
          </div>
          <button
            type="button"
            onClick={onThemeToggle}
            aria-label={t.settings.theme}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-[#1E2947] bg-white dark:bg-[#11182B] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#17203A] transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <section className="lg:col-span-6 space-y-6">
          <div className="rounded-3xl p-8 bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-700 text-white shadow-sm">
            <div className="flex items-center gap-4">
              <AssistantAvatar size="lg" />
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{t.appName}</h1>
                <p className="mt-1 text-sm text-blue-100">{t.assistantSubtitle}</p>
              </div>
            </div>
            <p className="mt-6 text-sm sm:text-base text-white/90 leading-relaxed">
              {language === 'bn'
                ? 'বাংলা ও ইংরেজি ভাষায় ভয়েস এবং টেক্সট কমান্ড, ফায়ারবেস অথেনটিকেশন, ক্লাউড ফায়ারস্টোর সিঙ্ক এবং অ্যান্ড্রয়েড APK ফাউন্ডেশন আর্কিটেকচার।'
                : 'Bilingual Bengali and English personal assistant foundation featuring Firebase Authentication, user-isolated Cloud Firestore sync, and production Android Flutter architecture.'}
            </p>
            <div className="mt-6 pt-5 border-t border-white/15 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-blue-100">
              <span>Flutter & Dart</span>
              <span aria-hidden="true">·</span>
              <span>Firebase Auth</span>
              <span aria-hidden="true">·</span>
              <span>Cloud Firestore</span>
              <span aria-hidden="true">·</span>
              <span>Phase 2 Gemini Ready</span>
            </div>
          </div>
        </section>

        <section className="lg:col-span-6">
          <div className="rounded-3xl border border-slate-200 dark:border-[#1E2947] bg-white dark:bg-[#11182B] p-6 sm:p-8 shadow-sm">
            <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-[#17203A] mb-6">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`min-h-[40px] px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'login'
                    ? 'bg-white dark:bg-[#11182B] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t.auth.signIn}
              </button>
              <button
                type="button"
                onClick={() => setMode('register')}
                className={`min-h-[40px] px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'register'
                    ? 'bg-white dark:bg-[#11182B] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t.auth.register}
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                    {t.auth.fullName}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Debashis Roy"
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 dark:border-[#1E2947] bg-slate-50 dark:bg-[#17203A] text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  {t.auth.email}
                </label>
                <input
                  type="email"
                  required
                  maxLength={254}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 dark:border-[#1E2947] bg-slate-50 dark:bg-[#17203A] text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  {t.auth.password}
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 dark:border-[#1E2947] bg-slate-50 dark:bg-[#17203A] text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300 leading-relaxed">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                <span>{mode === 'register' ? t.auth.register : t.auth.signIn}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200 dark:bg-[#1E2947]" />
              <span className="text-xs text-slate-400">or</span>
              <div className="h-px flex-1 bg-slate-200 dark:bg-[#1E2947]" />
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() => void onGoogleSignIn()}
              className="w-full min-h-[46px] px-5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1E2947] bg-white dark:bg-[#17203A] hover:bg-slate-50 dark:hover:bg-[#1E2947] text-slate-800 dark:text-slate-100 text-sm font-semibold flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
              <span>{t.auth.continueGoogle}</span>
            </button>

            <p className="mt-4 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {t.auth.emailProviderNotice}
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
