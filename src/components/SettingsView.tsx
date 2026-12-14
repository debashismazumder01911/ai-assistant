import { useEffect, useState, type FormEvent } from 'react';
import { LogOut, Moon, Sun, Smartphone, Layers, ShieldCheck, Mic, Bell, Volume2, Camera, MapPin, Home } from 'lucide-react';
import { activeFirebaseProjectId, activeFirestoreDatabaseId } from '../firebase';
import { getTranslations } from '../i18n/translations';
import { unlockAudioPlayback } from '../services/aiAssistantService';
import {
  getBrowserPermissionsSnapshot,
  requestAllWebPermissions,
  type AppPermissionSnapshot,
  type PermissionCheckState,
} from '../utils/permissions';
import type { LanguageCode, ThemeMode, UserProfile } from '../types';

interface SettingsViewProps {
  profile: UserProfile | null;
  userEmail: string;
  language: LanguageCode;
  theme: ThemeMode;
  canInstallHomeScreen?: boolean;
  onInstallHomeScreen?: () => Promise<void>;
  onLanguageChange: (lang: LanguageCode) => Promise<void>;
  onThemeChange: (theme: ThemeMode) => Promise<void>;
  onUpdateAssistantName: (name: string) => Promise<void>;
  onAllowAllPermissions: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function SettingsView({
  profile,
  userEmail,
  language,
  theme,
  canInstallHomeScreen = false,
  onInstallHomeScreen,
  onLanguageChange,
  onThemeChange,
  onUpdateAssistantName,
  onAllowAllPermissions,
  onSignOut,
}: SettingsViewProps) {
  const t = getTranslations(language);
  const [assistantName, setAssistantName] = useState(profile?.assistantName || 'জেনি');
  const [savedNotice, setSavedNotice] = useState(false);
  const [permState, setPermState] = useState<AppPermissionSnapshot>({
    microphone: 'prompt',
    camera: 'prompt',
    notifications: 'prompt',
    location: 'prompt',
  });
  const [requestingPerms, setRequestingPerms] = useState(false);
  const [permMessage, setPermMessage] = useState<string | null>(null);

  useEffect(() => {
    void getBrowserPermissionsSnapshot().then(setPermState);
  }, []);

  const handleGrantAllPermissions = async () => {
    setRequestingPerms(true);
    setPermMessage(null);
    unlockAudioPlayback();
    try {
      const next = await requestAllWebPermissions();
      setPermState(next);
      await onAllowAllPermissions();
      setPermMessage(
        next.microphone === 'granted'
          ? language === 'bn'
            ? 'মাইক্রোফোন ও অ্যাপ পারমিশন চালু করা হয়েছে।'
            : 'Microphone and assistant permissions enabled.'
          : language === 'bn'
            ? 'ব্রাউজার অ্যাড্রেস বার থেকে মাইক্রোফোন Allow করুন।'
            : 'Please allow Microphone from your browser address bar.',
      );
    } finally {
      setRequestingPerms(false);
    }
  };

  const formatPermLabel = (state: PermissionCheckState) => {
    if (state === 'granted') return language === 'bn' ? 'অনুমোদিত' : 'Allowed';
    if (state === 'denied') return language === 'bn' ? 'ব্লক করা' : 'Blocked';
    if (state === 'unsupported') return language === 'bn' ? 'সাপোর্ট নেই' : 'Unavailable';
    return language === 'bn' ? 'অনুমতি বাকি' : 'Needs Allow';
  };

  const handleSaveName = async (e: FormEvent) => {
    e.preventDefault();
    if (!assistantName.trim()) return;
    await onUpdateAssistantName(assistantName.trim());
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <section className="lg:col-span-6 space-y-6">
        <div className="rounded-3xl border border-slate-200 dark:border-[#1E2947] bg-white dark:bg-[#11182B] p-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50 mb-4">
            {t.settings.profile}
          </h2>
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {profile?.displayName || 'User'}
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">{userEmail}</p>

          <form onSubmit={(e) => void handleSaveName(e)} className="mt-5 flex gap-2.5">
            <input
              type="text"
              maxLength={60}
              value={assistantName}
              onChange={(e) => setAssistantName(e.target.value)}
              placeholder={t.settings.assistantName}
              className="flex-1 min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1E2947] bg-slate-50 dark:bg-[#17203A] text-sm"
            />
            <button
              type="submit"
              className="min-h-[42px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
            >
              {t.actions.save}
            </button>
          </form>
          {savedNotice && (
            <p className="mt-2 text-xs text-emerald-600 dark:text-emerald-400">Saved</p>
          )}
        </div>

        <div className="rounded-3xl border border-slate-200 dark:border-[#1E2947] bg-white dark:bg-[#11182B] p-6 space-y-5">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50 mb-2.5">
              {t.settings.language}
            </h3>
            <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-[#17203A]">
              <button
                type="button"
                onClick={() => void onLanguageChange('en')}
                className={`min-h-[40px] rounded-lg text-sm font-semibold transition-colors ${
                  language === 'en'
                    ? 'bg-white dark:bg-[#11182B] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => void onLanguageChange('bn')}
                className={`min-h-[40px] rounded-lg text-sm font-semibold transition-colors ${
                  language === 'bn'
                    ? 'bg-white dark:bg-[#11182B] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                বাংলা (Bengali)
              </button>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50 mb-2.5">
              {t.settings.theme}
            </h3>
            <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-[#17203A]">
              <button
                type="button"
                onClick={() => void onThemeChange('light')}
                className={`min-h-[40px] rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                  theme === 'light'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Sun className="w-4 h-4" />
                <span>{t.settings.light}</span>
              </button>
              <button
                type="button"
                onClick={() => void onThemeChange('dark')}
                className={`min-h-[40px] rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                  theme === 'dark'
                    ? 'bg-[#11182B] text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Moon className="w-4 h-4" />
                <span>{t.settings.dark}</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void onSignOut()}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>{t.auth.signOut}</span>
          </button>
        </div>
      </section>

      <section className="lg:col-span-6 space-y-6">
        <div className="rounded-3xl border border-emerald-200 dark:border-emerald-900/60 bg-white dark:bg-[#11182B] p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
              {language === 'bn' ? 'অ্যাপ পারমিশন (Permissions)' : 'App Permissions'}
            </h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {language === 'bn'
              ? 'ভয়েস কমান্ড, ক্যামেরা, লোকেশন, ইউটিউব ও ফেসবুকসহ মোবাইলের সব অ্যাপ চালু করার পারমিশন এখান থেকে এক ক্লিকে সক্রিয় করুন।'
              : 'Enable Microphone, Camera, Location, Notifications, and All Mobile App Launch permissions.'}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#17203A] flex items-center gap-2.5">
              <Mic className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <div className="min-w-0">
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  {language === 'bn' ? 'মাইক্রোফোন' : 'Microphone'}
                </p>
                <p className="text-slate-500 dark:text-slate-400">{formatPermLabel(permState.microphone)}</p>
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#17203A] flex items-center gap-2.5">
              <Camera className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
              <div className="min-w-0">
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  {language === 'bn' ? 'ক্যামেরা' : 'Camera'}
                </p>
                <p className="text-slate-500 dark:text-slate-400">{formatPermLabel(permState.camera)}</p>
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#17203A] flex items-center gap-2.5">
              <MapPin className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <div className="min-w-0">
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  {language === 'bn' ? 'লোকেশন' : 'Location'}
                </p>
                <p className="text-slate-500 dark:text-slate-400">{formatPermLabel(permState.location)}</p>
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#17203A] flex items-center gap-2.5">
              <Bell className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
              <div className="min-w-0">
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  {language === 'bn' ? 'নোটিফিকেশন' : 'Notifications'}
                </p>
                <p className="text-slate-500 dark:text-slate-400">{formatPermLabel(permState.notifications)}</p>
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#17203A] flex items-center gap-2.5 col-span-2 sm:col-span-2">
              <Volume2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  {language === 'bn' ? 'সকল মোবাইল অ্যাপ ও ভয়েস অ্যাক্সেস' : 'All Mobile Apps & Voice'}
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  {profile?.voiceEnabled !== false
                    ? language === 'bn'
                      ? 'সক্রিয় (সব অ্যাপ চালানো যাবে)'
                      : 'Active (All apps enabled)'
                    : language === 'bn'
                      ? 'বন্ধ'
                      : 'Off'}
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={requestingPerms}
            onClick={() => void handleGrantAllPermissions()}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>
              {requestingPerms
                ? language === 'bn'
                  ? 'অনুমতি নেওয়া হচ্ছে...'
                  : 'Requesting Permissions...'
                : language === 'bn'
                  ? 'সকল পারমিশন Allow করুন'
                  : 'Allow All Permissions'}
            </span>
          </button>

          {canInstallHomeScreen && onInstallHomeScreen && (
            <button
              type="button"
              onClick={() => void onInstallHomeScreen()}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-blue-300 dark:border-blue-800/70 bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-blue-100 dark:hover:bg-blue-950/50 transition-colors"
            >
              <Home className="w-4 h-4" />
              <span>
                {language === 'bn'
                  ? 'মোবাইল হোম স্ক্রিনে শর্টকাট যোগ করুন'
                  : 'Add App to Mobile Home Screen'}
              </span>
            </button>
          )}

          {permMessage && (
            <p className="text-xs text-emerald-700 dark:text-emerald-300">{permMessage}</p>
          )}
        </div>

        <div className="rounded-3xl border border-slate-200 dark:border-[#1E2947] bg-white dark:bg-[#11182B] p-6">
          <div className="flex items-center gap-2.5 mb-3">
            <Layers className="w-5 h-5 text-violet-600 dark:text-violet-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
              {t.settings.phase2Title}
            </h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {t.settings.phase2Body}
          </p>
          <ul className="mt-4 space-y-2 text-xs text-slate-600 dark:text-slate-400">
            <li>1. Gemini Live & Function Calling (WhatsApp, YouTube, Tasks, Reminders)</li>
            <li>2. Android Speech-to-Text (`bn-BD` / `en-US`) & Text-to-Speech (`VoiceService`)</li>
            <li>3. Gmail & Google Calendar OAuth integration (`WorkspaceIntegrationService`)</li>
            <li>4. Android Runtime Permissions (`PermissionsService`) & WorkManager</li>
          </ul>
        </div>

        <div className="rounded-3xl border border-slate-200 dark:border-[#1E2947] bg-white dark:bg-[#11182B] p-6">
          <div className="flex items-center gap-2.5 mb-3">
            <Smartphone className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
              {t.settings.flutterBlueprintTitle}
            </h2>
          </div>
          <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300 font-mono bg-slate-50 dark:bg-[#17203A] p-4 rounded-2xl overflow-x-auto">
            <p>Project Root: /flutter_app</p>
            <p>Firebase Project: {activeFirebaseProjectId}</p>
            <p>Firestore DB: {activeFirestoreDatabaseId}</p>
            <p className="pt-2 text-slate-900 dark:text-slate-100">cd flutter_app</p>
            <p className="text-slate-900 dark:text-slate-100">flutter pub get</p>
            <p className="text-slate-900 dark:text-slate-100">
              flutterfire configure --project={activeFirebaseProjectId}
            </p>
            <p className="text-slate-900 dark:text-slate-100">
              flutter build apk --release --split-per-abi
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
