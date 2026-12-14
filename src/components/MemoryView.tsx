import { useState, type FormEvent } from 'react';
import { Brain, StickyNote, Plus, Trash2, PhoneCall, UserPlus } from 'lucide-react';
import { getTranslations } from '../i18n/translations';
import type { LanguageCode, MemoryItem, NoteItem } from '../types';
import { buildWhatsAppUrls, normalizeWhatsAppPhone } from '../utils/whatsapp';

interface MemoryViewProps {
  language: LanguageCode;
  memories: MemoryItem[];
  notes: NoteItem[];
  onCreateMemory: (params: {
    title: string;
    content: string;
    category: MemoryItem['category'];
    importance: MemoryItem['importance'];
  }) => Promise<void>;
  onDeleteMemory: (id: string) => Promise<void>;
  onCreateNote: (params: { title: string; body: string; tags: string[] }) => Promise<void>;
  onDeleteNote: (id: string) => Promise<void>;
}

export function MemoryView({
  language,
  memories,
  notes,
  onCreateMemory,
  onDeleteMemory,
  onCreateNote,
  onDeleteNote,
}: MemoryViewProps) {
  const t = getTranslations(language);

  const [memTitle, setMemTitle] = useState('');
  const [memContent, setMemContent] = useState('');
  const [memCategory, setMemCategory] = useState<MemoryItem['category']>('preference');
  const [memImportance, setMemImportance] = useState<MemoryItem['importance']>('medium');

  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactError, setContactError] = useState<string | null>(null);

  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [noteTags, setNoteTags] = useState('personal');

  const handleAddContact = async (e: FormEvent) => {
    e.preventDefault();
    const norm = normalizeWhatsAppPhone(contactPhone);
    if (!contactName.trim() || !norm.isValid) {
      setContactError(
        language === 'bn'
          ? 'নাম এবং সঠিক মোবাইল নম্বর দিন (যেমন: 01712345678)।'
          : 'Enter a contact name and valid phone number (e.g., 01712345678).',
      );
      return;
    }
    setContactError(null);
    await onCreateMemory({
      title: contactName.trim(),
      content: norm.displayPhone,
      category: 'contact',
      importance: 'high',
    });
    setContactName('');
    setContactPhone('');
  };

  const handleAddMemory = async (e: FormEvent) => {
    e.preventDefault();
    if (!memTitle.trim() || !memContent.trim()) return;
    await onCreateMemory({
      title: memTitle,
      content: memContent,
      category: memCategory,
      importance: memImportance,
    });
    setMemTitle('');
    setMemContent('');
  };

  const handleAddNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim()) return;
    await onCreateNote({
      title: noteTitle,
      body: noteBody,
      tags: noteTags.split(',').map((s) => s.trim()).filter(Boolean),
    });
    setNoteTitle('');
    setNoteBody('');
  };

  const contacts = memories.filter((m) => m.category === 'contact');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <section className="space-y-5">
        <div className="rounded-3xl border border-emerald-200 dark:border-emerald-900/60 bg-white dark:bg-[#11182B] p-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50 mb-2 flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <span>{language === 'bn' ? 'WhatsApp পরিচিতি (Contacts)' : 'WhatsApp Contacts'}</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            {language === 'bn'
              ? 'এখানে নাম ও নম্বর সেভ রাখলে জেনিকে শুধু নাম বললেই সে WhatsApp-এ কল দিতে পারবে।'
              : 'Save contacts here so Jeni can open WhatsApp calls by spoken name.'}
          </p>
          <form onSubmit={(e) => void handleAddContact(e)} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              required
              maxLength={120}
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder={language === 'bn' ? 'নাম (যেমন: রহিম)' : 'Name (e.g., Rahim)'}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[#1E2947] bg-slate-50 dark:bg-[#17203A] text-sm"
            />
            <input
              type="tel"
              required
              maxLength={24}
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder={language === 'bn' ? 'নম্বর (017...)' : 'Phone (+88017...)'}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[#1E2947] bg-slate-50 dark:bg-[#17203A] text-sm"
            />
            <button
              type="submit"
              className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{language === 'bn' ? 'সেভ করুন' : 'Save Contact'}</span>
            </button>
          </form>
          {contactError && <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">{contactError}</p>}

          {contacts.length > 0 && (
            <ul className="mt-4 divide-y divide-slate-100 dark:divide-[#1E2947]">
              {contacts.map((contact) => {
                const phone = normalizeWhatsAppPhone(contact.content);
                const urls = phone.isValid ? buildWhatsAppUrls(phone.digits) : null;
                return (
                  <li key={contact.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {contact.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {contact.content}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {urls && (
                        <a
                          href={urls.waWebUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[34px] px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          <PhoneCall className="w-3.5 h-3.5" />
                          <span>{language === 'bn' ? 'কল' : 'Call'}</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => void onDeleteMemory(contact.id)}
                        aria-label={t.actions.delete}
                        className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="rounded-3xl border border-slate-200 dark:border-[#1E2947] bg-white dark:bg-[#11182B] p-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50 mb-4 flex items-center gap-2">
            <Brain className="w-5 h-5 text-violet-600 dark:text-violet-400" />
            <span>{t.actions.addMemory}</span>
          </h2>
          <form onSubmit={(e) => void handleAddMemory(e)} className="space-y-3">
            <input
              type="text"
              required
              maxLength={160}
              value={memTitle}
              onChange={(e) => setMemTitle(e.target.value)}
              placeholder={language === 'bn' ? 'মেমোরির বিষয়...' : 'Memory title (e.g., Morning routine)...'}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1E2947] bg-slate-50 dark:bg-[#17203A] text-sm"
            />
            <textarea
              rows={3}
              required
              maxLength={2000}
              value={memContent}
              onChange={(e) => setMemContent(e.target.value)}
              placeholder={language === 'bn' ? 'সহকারীর মনে রাখার তথ্য লিখুন...' : 'Fact, preference, or goal for the assistant...'}
              className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1E2947] bg-slate-50 dark:bg-[#17203A] text-sm"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={memCategory}
                onChange={(e) => setMemCategory(e.target.value as MemoryItem['category'])}
                className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1E2947] bg-slate-50 dark:bg-[#17203A] text-sm"
              >
                <option value="preference">Preference</option>
                <option value="fact">Fact</option>
                <option value="routine">Routine</option>
                <option value="contact">Contact</option>
                <option value="goal">Goal</option>
              </select>
              <select
                value={memImportance}
                onChange={(e) => setMemImportance(e.target.value as MemoryItem['importance'])}
                className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1E2947] bg-slate-50 dark:bg-[#17203A] text-sm"
              >
                <option value="low">Low Importance</option>
                <option value="medium">Medium Importance</option>
                <option value="high">High Importance</option>
              </select>
            </div>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{t.actions.addMemory}</span>
            </button>
          </form>
        </div>

        <div className="rounded-3xl border border-slate-200 dark:border-[#1E2947] bg-white dark:bg-[#11182B] p-6">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-50 mb-3">{t.nav.memory}</h3>
          {memories.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">{t.empty.memories}</p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-[#1E2947]">
              {memories.map((mem) => (
                <li key={mem.id} className="py-3.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{mem.title}</p>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{mem.content}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {mem.category} · {mem.importance} · {mem.language.toUpperCase()}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onDeleteMemory(mem.id)}
                    aria-label={t.actions.delete}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="space-y-5">
        <div className="rounded-3xl border border-slate-200 dark:border-[#1E2947] bg-white dark:bg-[#11182B] p-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50 mb-4 flex items-center gap-2">
            <StickyNote className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <span>{t.actions.addNote}</span>
          </h2>
          <form onSubmit={(e) => void handleAddNote(e)} className="space-y-3">
            <input
              type="text"
              required
              maxLength={200}
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder={language === 'bn' ? 'নোটের শিরোনাম...' : 'Note title...'}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1E2947] bg-slate-50 dark:bg-[#17203A] text-sm"
            />
            <textarea
              rows={3}
              maxLength={4000}
              value={noteBody}
              onChange={(e) => setNoteBody(e.target.value)}
              placeholder={language === 'bn' ? 'বিস্তারিত লিখুন...' : 'Note content...'}
              className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1E2947] bg-slate-50 dark:bg-[#17203A] text-sm"
            />
            <input
              type="text"
              value={noteTags}
              onChange={(e) => setNoteTags(e.target.value)}
              placeholder="Tags (comma separated, max 10)"
              className="w-full min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1E2947] bg-slate-50 dark:bg-[#17203A] text-sm"
            />
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{t.actions.addNote}</span>
            </button>
          </form>
        </div>

        <div className="rounded-3xl border border-slate-200 dark:border-[#1E2947] bg-white dark:bg-[#11182B] p-6">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-50 mb-3">Notes</h3>
          {notes.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">{t.empty.notes}</p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-[#1E2947]">
              {notes.map((note) => (
                <li key={note.id} className="py-3.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{note.title}</p>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 whitespace-pre-wrap">
                      {note.body}
                    </p>
                    {note.tags.length > 0 && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {note.tags.join(' · ')}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => void onDeleteNote(note.id)}
                    aria-label={t.actions.delete}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
