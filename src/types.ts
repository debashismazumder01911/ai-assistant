export type LanguageCode = 'en' | 'bn';
export type ThemeMode = 'light' | 'dark';
export type NavTab = 'home' | 'chat' | 'tasks' | 'calendar' | 'memory' | 'settings';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoUrl?: string;
  preferredLanguage: LanguageCode;
  themeMode: 'light' | 'dark' | 'system';
  assistantName: string;
  voiceEnabled: boolean;
  notificationsEnabled: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Conversation {
  id: string;
  userId: string;
  title: string;
  language: LanguageCode;
  lastMessagePreview: string;
  messageCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ConversationMessage {
  id: string;
  userId: string;
  conversationId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  inputMode: 'text' | 'voice';
  language: LanguageCode;
  createdAt?: unknown;
}

export interface MemoryItem {
  id: string;
  userId: string;
  title: string;
  content: string;
  category: 'preference' | 'fact' | 'routine' | 'contact' | 'goal';
  importance: 'low' | 'medium' | 'high';
  language: LanguageCode;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TaskItem {
  id: string;
  userId: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'pending' | 'in_progress' | 'completed' | 'archived';
  dueDate: string;
  category: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ReminderItem {
  id: string;
  userId: string;
  title: string;
  remindAt: string;
  repeatInterval: 'none' | 'daily' | 'weekly' | 'monthly';
  isCompleted: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NoteItem {
  id: string;
  userId: string;
  title: string;
  body: string;
  tags: string[];
  isPinned: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CalendarEvent {
  id: string;
  userId: string;
  title: string;
  description: string;
  startTime: string;
  endTime: string;
  location: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ActivityLog {
  id: string;
  userId: string;
  action: string;
  summary: string;
  module: 'auth' | 'chat' | 'voice' | 'tasks' | 'reminders' | 'calendar' | 'memory' | 'notes' | 'settings';
  status: 'success' | 'pending' | 'info' | 'error';
  createdAt?: unknown;
}

export interface PendingWhatsAppAction {
  id: string;
  contactName: string;
  phoneDigits: string | null;
  displayPhone: string | null;
  callMode: 'audio' | 'video';
  needsPhone: boolean;
}

export interface PendingYouTubeAction {
  id: string;
  query: string;
  webUrl: string;
  appUrl: string;
  intentUrl?: string;
  videoId?: string;
  videoTitle?: string;
  fallbackVideoIds?: string[];
}

export interface PendingFacebookAction {
  id: string;
  query: string;
  webUrl: string;
  appUrl: string;
  intentUrl?: string;
}

export interface PendingAppLaunchAction {
  id: string;
  appName: string;
  displayLabel: string;
  query?: string;
  appUrl: string;
  intentUrl?: string;
  webUrl: string;
}

export type AssistantThinkingMode = 'fast' | 'deep';

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface PromptAttachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  dataBase64?: string;
  textContent?: string;
  previewUrl?: string;
}

