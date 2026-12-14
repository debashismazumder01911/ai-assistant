import { useState, type FormEvent } from 'react';
import { Calendar as CalendarIcon, Plus, Trash2, MapPin } from 'lucide-react';
import { getTranslations } from '../i18n/translations';
import type { CalendarEvent, LanguageCode } from '../types';

interface CalendarViewProps {
  language: LanguageCode;
  events: CalendarEvent[];
  onCreateEvent: (params: {
    title: string;
    description: string;
    startTime: string;
    endTime: string;
    location: string;
  }) => Promise<void>;
  onUpdateStatus: (id: string, status: CalendarEvent['status']) => Promise<void>;
  onDeleteEvent: (id: string) => Promise<void>;
}

export function CalendarView({
  language,
  events,
  onCreateEvent,
  onUpdateStatus,
  onDeleteEvent,
}: CalendarViewProps) {
  const t = getTranslations(language);
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [startTime, setStartTime] = useState('2026-12-14 10:00');
  const [endTime, setEndTime] = useState('2026-12-14 11:00');
  const [description, setDescription] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await onCreateEvent({ title, description, startTime, endTime, location });
    setTitle('');
    setLocation('');
    setDescription('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <section className="lg:col-span-5 rounded-3xl border border-slate-200 dark:border-[#1E2947] bg-white dark:bg-[#11182B] p-6 h-fit">
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50 mb-4">
          {t.actions.addEvent}
        </h2>
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
          <input
            type="text"
            required
            maxLength={200}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={language === 'bn' ? 'ইভেন্টের শিরোনাম...' : 'Event title...'}
            className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1E2947] bg-slate-50 dark:bg-[#17203A] text-sm"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              required
              maxLength={40}
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              placeholder="Start"
              className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1E2947] bg-slate-50 dark:bg-[#17203A] text-sm tabular-nums"
            />
            <input
              type="text"
              required
              maxLength={40}
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              placeholder="End"
              className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1E2947] bg-slate-50 dark:bg-[#17203A] text-sm tabular-nums"
            />
          </div>
          <input
            type="text"
            maxLength={200}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder={language === 'bn' ? 'স্থান বা মিটিং লিংক' : 'Location or meeting link'}
            className="w-full min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1E2947] bg-slate-50 dark:bg-[#17203A] text-sm"
          />
          <textarea
            rows={2}
            maxLength={1000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={language === 'bn' ? 'নোট (ঐচ্ছিক)' : 'Notes (optional)'}
            className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1E2947] bg-slate-50 dark:bg-[#17203A] text-sm"
          />
          <button
            type="submit"
            className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>{t.actions.addEvent}</span>
          </button>
        </form>
      </section>

      <section className="lg:col-span-7 rounded-3xl border border-slate-200 dark:border-[#1E2947] bg-white dark:bg-[#11182B] p-6">
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50 mb-4">{t.nav.calendar}</h2>
        {events.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-4">{t.empty.events}</p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-[#1E2947]">
            {events.map((ev) => (
              <li key={ev.id} className="py-4 flex items-start justify-between gap-4">
                <div className="flex items-start gap-3 min-w-0">
                  <CalendarIcon className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-semibold ${
                        ev.status === 'cancelled'
                          ? 'line-through text-slate-400'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {ev.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                      {ev.startTime} — {ev.endTime} · {ev.status}
                    </p>
                    {ev.location && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        <span>{ev.location}</span>
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {ev.status === 'scheduled' && (
                    <button
                      type="button"
                      onClick={() => void onUpdateStatus(ev.id, 'completed')}
                      className="min-h-[36px] px-3 py-1 rounded-lg border border-slate-200 dark:border-[#1E2947] text-xs font-medium hover:bg-slate-50 dark:hover:bg-[#17203A]"
                    >
                      Complete
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void onDeleteEvent(ev.id)}
                    aria-label={t.actions.delete}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
