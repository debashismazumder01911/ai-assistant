import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Mic,
  MicOff,
  Send,
  MessageSquare,
  CheckSquare,
  Calendar,
  Brain,
  Bell,
  Clock,
  ArrowUpRight,
  Check,
  Volume2,
  VolumeX,
  ShieldCheck,
  Copy,
  Check as CheckIcon,
} from 'lucide-react';
import { AssistantAvatar } from './AssistantAvatar';
import { AppLaunchCard } from './AppLaunchCard';
import { FacebookActionCard } from './FacebookActionCard';
import { GeminiComposerControls } from './GeminiComposerControls';
import { RichMessageContent } from './RichMessageContent';
import { WhatsAppCallCard } from './WhatsAppCallCard';
import { YouTubeActionCard } from './YouTubeActionCard';
import type { LiveVoiceStatus } from '../hooks/useLiveVoiceSession';
import { getTranslations } from '../i18n/translations';
import {
  speakAssistantReply,
  stopSpeaking,
  unlockAudioPlayback,
} from '../services/aiAssistantService';
import {
  getBrowserPermissionsSnapshot,
  requestAllWebPermissions,
  type PermissionCheckState,
} from '../utils/permissions';
import type {
  ActivityLog,
  AssistantThinkingMode,
  CalendarEvent,
  Conversation,
  GroundingSource,
  LanguageCode,
  MemoryItem,
  NavTab,
  PendingAppLaunchAction,
  PendingFacebookAction,
  PendingWhatsAppAction,
  PendingYouTubeAction,
  PromptAttachment,
  ReminderItem,
  TaskItem,
  UserProfile,
} from '../types';

interface LiveVoiceProps {
  status: LiveVoiceStatus;
  isActive: boolean;
  micLevel: number;
  liveUserText: string;
  liveAssistantText: string;
  liveError: string | null;
  onToggleLive: () => void;
}

interface HomeDashboardProps {
  profile: UserProfile | null;
  userEmail: string;
  userName: string;
  language: LanguageCode;
  tasks: TaskItem[];
  reminders: ReminderItem[];
  events: CalendarEvent[];
  activities: ActivityLog[];
  conversations: Conversation[];
  memories: MemoryItem[];
  lastAssistantReply: string | null;
  lastReplySources?: GroundingSource[];
  attachments: PromptAttachment[];
  thinkingMode: AssistantThinkingMode;
  useSearch: boolean;
  onAddAttachments: (next: PromptAttachment[]) => void;
  onRemoveAttachment: (id: string) => void;
  onChangeThinkingMode: (mode: AssistantThinkingMode) => void;
  onToggleSearch: () => void;
  pendingWhatsAppCall: PendingWhatsAppAction | null;
  pendingYouTubeAction: PendingYouTubeAction | null;
  pendingFacebookAction?: PendingFacebookAction | null;
  pendingAppLaunch?: PendingAppLaunchAction | null;
  liveVoice: LiveVoiceProps;
  onDismissWhatsAppCall: () => void;
  onDismissYouTubeAction: () => void;
  onDismissFacebookAction?: () => void;
  onDismissAppLaunch?: () => void;
  onSaveContactAndCall: (name: string, phone: string) => Promise<void>;
  onBeforeExternalLaunch?: () => void;
  onAllowAllPermissions: () => Promise<void>;
  onNavigate: (tab: NavTab) => void;
  onSendCommand: (text: string, inputMode: 'text' | 'voice') => Promise<string | null>;
  onToggleTask: (task: TaskItem) => Promise<void>;
  onToggleReminder: (reminder: ReminderItem) => Promise<void>;
}

export function HomeDashboard({
  profile,
  userEmail,
  userName,
  language,
  tasks,
  reminders,
  events,
  activities,
  conversations,
  memories,
  lastAssistantReply,
  lastReplySources = [],
  attachments,
  thinkingMode,
  useSearch,
  onAddAttachments,
  onRemoveAttachment,
  onChangeThinkingMode,
  onToggleSearch,
  pendingWhatsAppCall,
  pendingYouTubeAction,
  pendingFacebookAction,
  pendingAppLaunch,
  liveVoice,
  onDismissWhatsAppCall,
  onDismissYouTubeAction,
  onDismissFacebookAction,
  onDismissAppLaunch,
  onSaveContactAndCall,
  onBeforeExternalLaunch,
  onAllowAllPermissions,
  onNavigate,
  onSendCommand,
  onToggleTask,
  onToggleReminder,
}: HomeDashboardProps) {
  const t = getTranslations(language);
  const assistantName = profile?.assistantName || 'জেনি';
  const [commandText, setCommandText] = useState('');
  const [sending, setSending] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [copiedReply, setCopiedReply] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [micPerm, setMicPerm] = useState<PermissionCheckState>('granted');

  useEffect(() => {
    void getBrowserPermissionsSnapshot().then((snap) => {
      setMicPerm(snap.microphone);
    });
  }, [liveVoice.isActive]);

  const handleQuickAllowPermissions = async () => {
    unlockAudioPlayback();
    const snap = await requestAllWebPermissions();
    setMicPerm(snap.microphone);
    await onAllowAllPermissions();
  };

  const submitCommand = useCallback(
    async (rawText: string, mode: 'text' | 'voice') => {
      const trimmed = rawText.trim();
      if (!trimmed && attachments.length === 0) return;
      setSending(true);
      setErrorBanner(null);
      try {
        await onSendCommand(trimmed, mode);
        if (mode === 'text') setCommandText('');
      } catch (err) {
        setErrorBanner(err instanceof Error ? err.message : String(err));
      } finally {
        setSending(false);
      }
    },
    [attachments.length, onSendCommand],
  );

  const handleSpeakReply = async (text: string) => {
    if (!text) return;
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    try {
      await speakAssistantReply(text);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : String(err));
    } finally {
      setSpeaking(false);
    }
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    unlockAudioPlayback();
    void submitCommand(commandText, 'text');
  };

  const pendingTasks = tasks.filter((item) => item.status !== 'archived');
  const activeReminders = reminders.slice(0, 4);
  const todayEvents = events.filter((e) => e.status !== 'cancelled').slice(0, 4);
  const busy = sending;

  return (
    <div className="space-y-6">
      {/* 1. Welcome Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            {t.welcomeBack}, {profile?.displayName || userName}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {userEmail}
            <span className="mx-2" aria-hidden="true">·</span>
            <span className="tabular-nums">
              {pendingTasks.filter((item) => item.status !== 'completed').length}{' '}
              {language === 'bn' ? 'সক্রিয় কাজ' : 'active tasks'}
            </span>
          </p>
        </div>
      </section>

      {/* Top Grid: AI Assistant Profile + Voice & Text Command Hub */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* 2. AI Assistant Profile */}
        <section className="lg:col-span-5 rounded-3xl p-6 bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-700 text-white flex flex-col justify-between shadow-sm">
          <div className="flex items-center gap-4">
            <AssistantAvatar size="lg" alt={assistantName} />
            <div className="min-w-0">
              <h2 className="text-xl font-bold truncate">{assistantName}</h2>
              <p className="text-sm text-blue-100 mt-0.5">{t.assistantSubtitle}</p>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-white/15 grid grid-cols-3 gap-4 tabular-nums">
            <div>
              <p className="text-xs text-blue-100">{t.nav.tasks}</p>
              <p className="text-xl font-bold mt-0.5">{tasks.length}</p>
            </div>
            <div>
              <p className="text-xs text-blue-100">{t.nav.memory}</p>
              <p className="text-xl font-bold mt-0.5">{memories.length}</p>
            </div>
            <div>
              <p className="text-xs text-blue-100">{t.nav.chat}</p>
              <p className="text-xl font-bold mt-0.5">{conversations.length}</p>
            </div>
          </div>
        </section>

        {/* 3. Large Continuous Live Voice Button + 4. Text Command Input + 5. Send Button */}
        <section className="lg:col-span-7 rounded-3xl border border-slate-200 dark:border-[#1E2947] bg-white dark:bg-[#11182B] p-6 flex flex-col justify-between gap-4 shadow-sm">
          <button
            type="button"
            onClick={liveVoice.onToggleLive}
            className={`w-full min-h-[84px] rounded-2xl px-6 py-4 flex flex-col items-center justify-center gap-2.5 border transition-all ${
              liveVoice.isActive
                ? 'bg-gradient-to-r from-violet-600 to-blue-600 border-violet-400 text-white'
                : 'bg-slate-50 dark:bg-[#17203A] border-blue-200 dark:border-blue-900/60 hover:border-blue-500 text-slate-900 dark:text-slate-50'
            }`}
          >
            <div className="flex items-center gap-4">
              <span
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                  liveVoice.isActive
                    ? 'bg-white/20 text-white'
                    : 'bg-gradient-to-br from-blue-600 to-violet-600 text-white'
                }`}
              >
                {liveVoice.isActive ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </span>
              <span className="text-base font-semibold text-left">
                {liveVoice.status === 'connecting'
                  ? language === 'bn'
                    ? 'লাইভ ভয়েস সংযুক্ত হচ্ছে...'
                    : 'Connecting live voice...'
                  : liveVoice.status === 'speaking'
                    ? language === 'bn'
                      ? `${assistantName} কথা বলছে — থামাতে ট্যাপ করুন বা কথা বলে থামান`
                      : `${assistantName} is speaking — tap to stop or speak to interrupt`
                    : liveVoice.status === 'listening'
                      ? t.voiceListening
                      : t.voicePrompt}
              </span>
            </div>

            {liveVoice.isActive && (
              <div className="w-full max-w-xs h-1.5 rounded-full bg-white/25 overflow-hidden">
                <div
                  className="h-full bg-white transition-transform duration-75 origin-left"
                  style={{ transform: `scaleX(${Math.max(0.08, liveVoice.micLevel / 100)})` }}
                />
              </div>
            )}
          </button>

          {liveVoice.isActive && (liveVoice.liveUserText || liveVoice.liveAssistantText) && (
            <div className="rounded-2xl border border-violet-200 dark:border-violet-900/50 bg-violet-50/70 dark:bg-violet-950/25 p-3.5 space-y-1.5 text-sm">
              {liveVoice.liveUserText && (
                <p className="text-slate-700 dark:text-slate-200">
                  <span className="font-semibold text-blue-600 dark:text-blue-400">
                    {language === 'bn' ? 'আপনি: ' : 'You: '}
                  </span>
                  {liveVoice.liveUserText}
                </p>
              )}
              {liveVoice.liveAssistantText && (
                <p className="text-slate-900 dark:text-slate-50">
                  <span className="font-semibold text-violet-600 dark:text-violet-400">
                    {assistantName}:{' '}
                  </span>
                  {liveVoice.liveAssistantText}
                </p>
              )}
            </div>
          )}

          {liveVoice.liveError && (
            <p className="text-xs text-rose-600 dark:text-rose-400">{liveVoice.liveError}</p>
          )}

          <form onSubmit={handleFormSubmit} className="space-y-2.5">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={commandText}
                maxLength={8000}
                onChange={(e) => setCommandText(e.target.value)}
                placeholder={t.commandPlaceholder}
                className="flex-1 min-h-[48px] px-4 py-2.5 rounded-xl border border-slate-200 dark:border-[#1E2947] bg-slate-50 dark:bg-[#17203A] text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                disabled={busy || (!commandText.trim() && attachments.length === 0)}
                className="min-h-[48px] px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <Send className="w-4 h-4" />
                <span>{sending ? (language === 'bn' ? 'ভাবছি...' : 'Thinking...') : t.send}</span>
              </button>
            </div>
            <GeminiComposerControls
              language={language}
              attachments={attachments}
              thinkingMode={thinkingMode}
              useSearch={useSearch}
              onAddAttachments={onAddAttachments}
              onRemoveAttachment={onRemoveAttachment}
              onChangeThinkingMode={onChangeThinkingMode}
              onToggleSearch={onToggleSearch}
            />
          </form>

          {errorBanner && (
            <p className="text-xs text-rose-600 dark:text-rose-400">{errorBanner}</p>
          )}

          {lastAssistantReply && (
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#17203A] border border-slate-200 dark:border-[#1E2947] flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 mb-1">
                  {assistantName}
                </p>
                <RichMessageContent
                  content={lastAssistantReply}
                  sources={lastReplySources}
                  language={language}
                />
              </div>
              <div className="flex flex-col gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleSpeakReply(lastAssistantReply)}
                  aria-label={language === 'bn' ? 'শুনুন' : 'Listen'}
                  className="min-h-[38px] min-w-[38px] rounded-xl border border-slate-200 dark:border-[#1E2947] flex items-center justify-center text-blue-600 dark:text-blue-400 hover:bg-white dark:hover:bg-[#11182B]"
                >
                  {speaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(lastAssistantReply).then(() => {
                      setCopiedReply(true);
                      window.setTimeout(() => setCopiedReply(false), 1800);
                    });
                  }}
                  aria-label={language === 'bn' ? 'কপি করুন' : 'Copy'}
                  className="min-h-[38px] min-w-[38px] rounded-xl border border-slate-200 dark:border-[#1E2947] flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-[#11182B]"
                >
                  {copiedReply ? (
                    <CheckIcon className="w-4 h-4 text-emerald-500" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          )}

          {micPerm !== 'granted' && (
            <button
              type="button"
              onClick={() => void handleQuickAllowPermissions()}
              className="w-full min-h-[42px] px-4 py-2 rounded-xl border border-emerald-300 dark:border-emerald-800/70 bg-emerald-50/80 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200 text-xs font-semibold flex items-center justify-center gap-2 hover:bg-emerald-100 dark:hover:bg-emerald-950/50 transition-colors"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>
                {language === 'bn'
                  ? 'মাইক্রোফোন, ক্যামেরা, লোকেশন, নোটিফিকেশন ও সকল অ্যাপ পারমিশন Allow করুন'
                  : 'Allow Microphone, Camera, Location, Notifications & All App Permissions'}
              </span>
            </button>
          )}

          {pendingWhatsAppCall && (
            <WhatsAppCallCard
              language={language}
              action={pendingWhatsAppCall}
              onDismiss={onDismissWhatsAppCall}
              onSaveContactAndCall={onSaveContactAndCall}
              onBeforeExternalLaunch={onBeforeExternalLaunch}
            />
          )}

          {pendingYouTubeAction && (
            <YouTubeActionCard
              language={language}
              action={pendingYouTubeAction}
              onDismiss={onDismissYouTubeAction}
              onBeforeExternalLaunch={onBeforeExternalLaunch}
            />
          )}

          {pendingFacebookAction && (
            <FacebookActionCard
              language={language}
              action={pendingFacebookAction}
              onDismiss={() => onDismissFacebookAction?.()}
              onBeforeExternalLaunch={onBeforeExternalLaunch}
            />
          )}

          {pendingAppLaunch && (
            <AppLaunchCard
              language={language}
              action={pendingAppLaunch}
              onDismiss={() => onDismissAppLaunch?.()}
              onBeforeExternalLaunch={onBeforeExternalLaunch}
            />
          )}
        </section>
      </div>

      {/* 10. Quick Access Cards */}
      <section>
        <h2 className="text-sm font-semibold text-slate-600 dark:text-slate-400 mb-3">
          {t.quickAccess}
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { tab: 'chat' as NavTab, label: t.nav.chat, count: conversations.length, icon: MessageSquare },
            { tab: 'tasks' as NavTab, label: t.nav.tasks, count: tasks.length, icon: CheckSquare },
            { tab: 'calendar' as NavTab, label: t.nav.calendar, count: events.length, icon: Calendar },
            { tab: 'memory' as NavTab, label: t.nav.memory, count: memories.length, icon: Brain },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.tab}
                type="button"
                onClick={() => onNavigate(card.tab)}
                className="min-h-[72px] p-4 rounded-2xl border border-slate-200 dark:border-[#1E2947] bg-white dark:bg-[#11182B] hover:border-blue-400 dark:hover:border-blue-600 transition-colors flex items-center justify-between text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-[#17203A] text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {card.label}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {card.count}
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-3xl border border-slate-200 dark:border-[#1E2947] bg-white dark:bg-[#11182B] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">{t.todaysTasks}</h2>
            <button
              type="button"
              onClick={() => onNavigate('tasks')}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              {t.actions.addTask}
            </button>
          </div>
          {pendingTasks.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-4">{t.empty.tasks}</p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-[#1E2947]">
              {pendingTasks.slice(0, 5).map((task) => {
                const done = task.status === 'completed';
                return (
                  <li key={task.id} className="py-3 flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => void onToggleTask(task)}
                      aria-label={`Toggle ${task.title}`}
                      className={`mt-0.5 w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                        done
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'border-slate-300 dark:border-slate-600 hover:border-blue-500'
                      }`}
                    >
                      {done && <Check className="w-3.5 h-3.5" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-medium ${
                          done
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {task.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {task.priority}
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        {task.category}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="rounded-3xl border border-slate-200 dark:border-[#1E2947] bg-white dark:bg-[#11182B] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">{t.upcomingReminders}</h2>
            <button
              type="button"
              onClick={() => onNavigate('tasks')}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              {t.actions.addReminder}
            </button>
          </div>
          {activeReminders.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-4">{t.empty.reminders}</p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-[#1E2947]">
              {activeReminders.map((rem) => (
                <li key={rem.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Bell className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium truncate ${
                          rem.isCompleted
                            ? 'line-through text-slate-400'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {rem.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {rem.remindAt}
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        {rem.repeatInterval}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onToggleReminder(rem)}
                    className="min-h-[36px] px-3 py-1 rounded-lg border border-slate-200 dark:border-[#1E2947] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#17203A] shrink-0"
                  >
                    {rem.isCompleted ? 'Done' : 'Mark'}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-3xl border border-slate-200 dark:border-[#1E2947] bg-white dark:bg-[#11182B] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">{t.todaysSchedule}</h2>
            <button
              type="button"
              onClick={() => onNavigate('calendar')}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              {t.actions.addEvent}
            </button>
          </div>
          {todayEvents.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-4">{t.empty.events}</p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-[#1E2947]">
              {todayEvents.map((ev) => (
                <li key={ev.id} className="py-3 flex items-start gap-3">
                  <Calendar className="w-4 h-4 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{ev.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                      {ev.startTime}
                      {ev.location ? ` · ${ev.location}` : ''}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-3xl border border-slate-200 dark:border-[#1E2947] bg-white dark:bg-[#11182B] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">{t.recentActivities}</h2>
          </div>
          {activities.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-4">{t.empty.activities}</p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-[#1E2947]">
              {activities.slice(0, 5).map((act) => (
                <li key={act.id} className="py-3 flex items-start gap-3">
                  <Clock className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {act.action}
                      <span className="mx-1.5 text-slate-400" aria-hidden="true">·</span>
                      <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                        {act.module}
                      </span>
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {act.summary}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
