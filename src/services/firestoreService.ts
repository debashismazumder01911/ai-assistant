import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import type {
  ActivityLog,
  CalendarEvent,
  Conversation,
  ConversationMessage,
  LanguageCode,
  MemoryItem,
  NoteItem,
  ReminderItem,
  TaskItem,
  UserProfile,
} from '../types';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function clamp(value: string, maxLen: number): string {
  const trimmed = value.trim();
  return trimmed.length <= maxLen ? trimmed : trimmed.slice(0, maxLen);
}

export async function ensureUserProfile(profile: {
  uid: string;
  displayName: string;
  email: string;
  photoUrl?: string;
  preferredLanguage: LanguageCode;
  themeMode: 'light' | 'dark';
}): Promise<void> {
  const path = `users/${profile.uid}`;
  try {
    const ref = doc(db, 'users', profile.uid);
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        uid: profile.uid,
        displayName: clamp(profile.displayName || 'User', 100),
        email: clamp(profile.email, 254),
        photoUrl: clamp(profile.photoUrl || '', 1024),
        preferredLanguage: profile.preferredLanguage,
        themeMode: profile.themeMode,
        assistantName: 'জেনি',
        voiceEnabled: true,
        notificationsEnabled: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserPreferences(
  uid: string,
  updates: Partial<Pick<UserProfile, 'displayName' | 'assistantName' | 'preferredLanguage' | 'themeMode' | 'voiceEnabled' | 'notificationsEnabled'>>,
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.displayName !== undefined) payload.displayName = clamp(updates.displayName || 'User', 100);
    if (updates.assistantName !== undefined) payload.assistantName = clamp(updates.assistantName || 'জেনি', 60);
    if (updates.preferredLanguage !== undefined) payload.preferredLanguage = updates.preferredLanguage;
    if (updates.themeMode !== undefined) payload.themeMode = updates.themeMode;
    if (updates.voiceEnabled !== undefined) payload.voiceEnabled = updates.voiceEnabled;
    if (updates.notificationsEnabled !== undefined) payload.notificationsEnabled = updates.notificationsEnabled;
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeUserProfile(
  uid: string,
  onData: (profile: UserProfile | null) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = `users/${uid}`;
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      onData(snap.exists() ? (snap.data() as UserProfile) : null);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (e) {
        onError(e as Error);
      }
    },
  );
}

export function subscribeUserCollection<T extends { id: string }>(
  collectionName: string,
  uid: string,
  orderField: string,
  direction: 'asc' | 'desc',
  maxItems: number,
  onData: (items: T[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const q = query(
    collection(db, collectionName),
    where('userId', '==', uid),
    orderBy(orderField, direction),
    limit(maxItems),
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<T, 'id'>) }) as T));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, collectionName);
      } catch (e) {
        onError(e as Error);
      }
    },
  );
}

export function subscribeConversationMessages(
  conversationId: string,
  uid: string,
  onData: (messages: ConversationMessage[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = `conversations/${conversationId}/messages`;
  const q = query(
    collection(db, 'conversations', conversationId, 'messages'),
    where('userId', '==', uid),
    orderBy('createdAt', 'asc'),
    limit(100),
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ConversationMessage, 'id'>) })));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError(e as Error);
      }
    },
  );
}

export async function createConversation(
  uid: string,
  title: string,
  language: LanguageCode,
): Promise<string> {
  const path = 'conversations';
  try {
    const docRef = await addDoc(collection(db, path), {
      userId: uid,
      title: clamp(title || 'নতুন আলোচনা', 160),
      language,
      lastMessagePreview: '',
      messageCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function addConversationMessage(params: {
  uid: string;
  conversationId: string;
  role?: 'user' | 'assistant' | 'system';
  content: string;
  inputMode: 'text' | 'voice';
  language: LanguageCode;
  nextCount: number;
}): Promise<void> {
  const safeContent = clamp(params.content, 4000);
  const path = `conversations/${params.conversationId}/messages`;
  try {
    await addDoc(collection(db, 'conversations', params.conversationId, 'messages'), {
      userId: params.uid,
      conversationId: params.conversationId,
      role: params.role || 'user',
      content: safeContent,
      inputMode: params.inputMode,
      language: params.language,
      createdAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'conversations', params.conversationId), {
      lastMessagePreview: clamp(safeContent, 500),
      messageCount: Math.min(params.nextCount, 10000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createTask(params: {
  uid: string;
  title: string;
  description: string;
  priority: TaskItem['priority'];
  dueDate: string;
  category: string;
}): Promise<void> {
  const path = 'tasks';
  try {
    await addDoc(collection(db, path), {
      userId: params.uid,
      title: clamp(params.title, 200),
      description: clamp(params.description, 1000),
      priority: params.priority,
      status: 'pending',
      dueDate: clamp(params.dueDate, 40),
      category: clamp(params.category || 'Personal', 60),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTaskStatus(taskId: string, status: TaskItem['status']): Promise<void> {
  const path = `tasks/${taskId}`;
  try {
    await updateDoc(doc(db, 'tasks', taskId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteDocumentById(collectionName: string, id: string): Promise<void> {
  const path = `${collectionName}/${id}`;
  try {
    await deleteDoc(doc(db, collectionName, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createReminder(params: {
  uid: string;
  title: string;
  remindAt: string;
  repeatInterval: ReminderItem['repeatInterval'];
}): Promise<void> {
  const path = 'reminders';
  try {
    await addDoc(collection(db, path), {
      userId: params.uid,
      title: clamp(params.title, 200),
      remindAt: clamp(params.remindAt, 40),
      repeatInterval: params.repeatInterval,
      isCompleted: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleReminder(reminderId: string, isCompleted: boolean): Promise<void> {
  const path = `reminders/${reminderId}`;
  try {
    await updateDoc(doc(db, 'reminders', reminderId), {
      isCompleted,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createCalendarEvent(params: {
  uid: string;
  title: string;
  description: string;
  startTime: string;
  endTime: string;
  location: string;
}): Promise<void> {
  const path = 'calendar_events';
  try {
    await addDoc(collection(db, path), {
      userId: params.uid,
      title: clamp(params.title, 200),
      description: clamp(params.description, 1000),
      startTime: clamp(params.startTime, 40),
      endTime: clamp(params.endTime, 40),
      location: clamp(params.location, 200),
      status: 'scheduled',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCalendarEventStatus(
  eventId: string,
  status: CalendarEvent['status'],
): Promise<void> {
  const path = `calendar_events/${eventId}`;
  try {
    await updateDoc(doc(db, 'calendar_events', eventId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createMemory(params: {
  uid: string;
  title: string;
  content: string;
  category: MemoryItem['category'];
  importance: MemoryItem['importance'];
  language: LanguageCode;
}): Promise<void> {
  const path = 'memories';
  try {
    await addDoc(collection(db, path), {
      userId: params.uid,
      title: clamp(params.title, 160),
      content: clamp(params.content, 2000),
      category: params.category,
      importance: params.importance,
      language: params.language,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createNote(params: {
  uid: string;
  title: string;
  body: string;
  tags: string[];
}): Promise<void> {
  const path = 'notes';
  try {
    const cleanTags = params.tags
      .map((t) => clamp(t, 32))
      .filter((t) => t.length > 0)
      .slice(0, 10);
    await addDoc(collection(db, path), {
      userId: params.uid,
      title: clamp(params.title, 200),
      body: clamp(params.body, 4000),
      tags: cleanTags,
      isPinned: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleNotePin(noteId: string, isPinned: boolean): Promise<void> {
  const path = `notes/${noteId}`;
  try {
    await updateDoc(doc(db, 'notes', noteId), {
      isPinned,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function logActivity(params: {
  uid: string;
  action: string;
  summary: string;
  module: ActivityLog['module'];
  status?: ActivityLog['status'];
}): Promise<void> {
  const path = 'activity_logs';
  try {
    await addDoc(collection(db, path), {
      userId: params.uid,
      action: clamp(params.action, 100),
      summary: clamp(params.summary, 400),
      module: params.module,
      status: params.status || 'success',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
