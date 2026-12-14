import { useState, type FormEvent } from 'react';
import { Check, Plus, Trash2, Bell } from 'lucide-react';
import { getTranslations } from '../i18n/translations';
import type { LanguageCode, ReminderItem, TaskItem } from '../types';

interface TasksViewProps {
  language: LanguageCode;
  tasks: TaskItem[];
  reminders: ReminderItem[];
  onCreateTask: (params: {
    title: string;
    description: string;
    priority: TaskItem['priority'];
    dueDate: string;
    category: string;
  }) => Promise<void>;
  onToggleTask: (task: TaskItem) => Promise<void>;
  onDeleteTask: (id: string) => Promise<void>;
  onCreateReminder: (params: {
    title: string;
    remindAt: string;
    repeatInterval: ReminderItem['repeatInterval'];
  }) => Promise<void>;
  onToggleReminder: (reminder: ReminderItem) => Promise<void>;
  onDeleteReminder: (id: string) => Promise<void>;
}

export function TasksView({
  language,
  tasks,
  reminders,
  onCreateTask,
  onToggleTask,
  onDeleteTask,
  onCreateReminder,
  onToggleReminder,
  onDeleteReminder,
}: TasksViewProps) {
  const t = getTranslations(language);
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed'>('all');

  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskPriority, setTaskPriority] = useState<TaskItem['priority']>('medium');
  const [taskCategory, setTaskCategory] = useState('Personal');

  const [remTitle, setRemTitle] = useState('');
  const [remAt, setRemAt] = useState('2026-12-14 09:00');
  const [remRepeat, setRemRepeat] = useState<ReminderItem['repeatInterval']>('none');

  const handleAddTask = async (e: FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    await onCreateTask({
      title: taskTitle,
      description: taskDesc,
      priority: taskPriority,
      dueDate: new Date().toISOString().slice(0, 10),
      category: taskCategory,
    });
    setTaskTitle('');
    setTaskDesc('');
  };

  const handleAddReminder = async (e: FormEvent) => {
    e.preventDefault();
    if (!remTitle.trim()) return;
    await onCreateReminder({
      title: remTitle,
      remindAt: remAt,
      repeatInterval: remRepeat,
    });
    setRemTitle('');
  };

  const visibleTasks = tasks.filter((item) => {
    if (filter === 'pending') return item.status !== 'completed';
    if (filter === 'completed') return item.status === 'completed';
    return true;
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <section className="lg:col-span-7 space-y-5">
        <div className="rounded-3xl border border-slate-200 dark:border-[#1E2947] bg-white dark:bg-[#11182B] p-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50 mb-4">
            {t.actions.addTask}
          </h2>
          <form onSubmit={(e) => void handleAddTask(e)} className="space-y-3">
            <input
              type="text"
              required
              maxLength={200}
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder={language === 'bn' ? 'কাজের শিরোনাম লিখুন...' : 'Task title...'}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1E2947] bg-slate-50 dark:bg-[#17203A] text-sm"
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                maxLength={1000}
                value={taskDesc}
                onChange={(e) => setTaskDesc(e.target.value)}
                placeholder={language === 'bn' ? 'বিবরণ (ঐচ্ছিক)' : 'Details (optional)'}
                className="sm:col-span-1 min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1E2947] bg-slate-50 dark:bg-[#17203A] text-sm"
              />
              <select
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value as TaskItem['priority'])}
                className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1E2947] bg-slate-50 dark:bg-[#17203A] text-sm"
              >
                <option value="low">Low Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="high">High Priority</option>
                <option value="urgent">Urgent</option>
              </select>
              <input
                type="text"
                maxLength={60}
                value={taskCategory}
                onChange={(e) => setTaskCategory(e.target.value)}
                placeholder="Category"
                className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1E2947] bg-slate-50 dark:bg-[#17203A] text-sm"
              />
            </div>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{t.actions.addTask}</span>
            </button>
          </form>
        </div>

        <div className="rounded-3xl border border-slate-200 dark:border-[#1E2947] bg-white dark:bg-[#11182B] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">{t.nav.tasks}</h2>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#17203A]">
              {(['all', 'pending', 'completed'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg capitalize transition-colors ${
                    filter === tab
                      ? 'bg-white dark:bg-[#11182B] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {visibleTasks.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-4">{t.empty.tasks}</p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-[#1E2947]">
              {visibleTasks.map((task) => {
                const done = task.status === 'completed';
                return (
                  <li key={task.id} className="py-3.5 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => void onToggleTask(task)}
                        className={`mt-0.5 w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                          done
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : 'border-slate-300 dark:border-slate-600 hover:border-blue-500'
                        }`}
                      >
                        {done && <Check className="w-3.5 h-3.5" />}
                      </button>
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-semibold ${
                            done
                              ? 'line-through text-slate-400'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {task.title}
                        </p>
                        {task.description && (
                          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                            {task.description}
                          </p>
                        )}
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                          {task.priority} · {task.category} · {task.dueDate}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void onDeleteTask(task.id)}
                      aria-label={t.actions.delete}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      <section className="lg:col-span-5 space-y-5">
        <div className="rounded-3xl border border-slate-200 dark:border-[#1E2947] bg-white dark:bg-[#11182B] p-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50 mb-4">
            {t.upcomingReminders}
          </h2>
          <form onSubmit={(e) => void handleAddReminder(e)} className="space-y-3 mb-5">
            <input
              type="text"
              required
              maxLength={200}
              value={remTitle}
              onChange={(e) => setRemTitle(e.target.value)}
              placeholder={language === 'bn' ? 'রিমাইন্ডার শিরোনাম...' : 'Reminder title...'}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1E2947] bg-slate-50 dark:bg-[#17203A] text-sm"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                maxLength={40}
                value={remAt}
                onChange={(e) => setRemAt(e.target.value)}
                className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1E2947] bg-slate-50 dark:bg-[#17203A] text-sm tabular-nums"
              />
              <select
                value={remRepeat}
                onChange={(e) => setRemRepeat(e.target.value as ReminderItem['repeatInterval'])}
                className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1E2947] bg-slate-50 dark:bg-[#17203A] text-sm"
              >
                <option value="none">One-time</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <Bell className="w-4 h-4" />
              <span>{t.actions.addReminder}</span>
            </button>
          </form>

          {reminders.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-2">{t.empty.reminders}</p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-[#1E2947]">
              {reminders.map((rem) => (
                <li key={rem.id} className="py-3 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => void onToggleReminder(rem)}
                    className="text-left min-w-0 flex-1"
                  >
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
                      {rem.remindAt} · {rem.repeatInterval}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDeleteReminder(rem.id)}
                    aria-label={t.actions.delete}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 transition-colors"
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
