import { LanguageCode } from '../types';

export interface Translations {
  appName: string;
  welcomeBack: string;
  assistantSubtitle: string;
  voicePrompt: string;
  voiceListening: string;
  voiceUnsupported: string;
  commandPlaceholder: string;
  send: string;
  todaysTasks: string;
  upcomingReminders: string;
  todaysSchedule: string;
  recentActivities: string;
  quickAccess: string;
  nav: {
    home: string;
    chat: string;
    tasks: string;
    calendar: string;
    memory: string;
    settings: string;
  };
  auth: {
    signIn: string;
    register: string;
    continueGoogle: string;
    email: string;
    password: string;
    fullName: string;
    signOut: string;
    verifyTitle: string;
    verifyBody: string;
    resendVerification: string;
    refreshVerification: string;
    emailProviderNotice: string;
  };
  empty: {
    tasks: string;
    reminders: string;
    events: string;
    activities: string;
    messages: string;
    memories: string;
    notes: string;
  };
  actions: {
    addTask: string;
    addReminder: string;
    addEvent: string;
    addMemory: string;
    addNote: string;
    newChat: string;
    save: string;
    cancel: string;
    delete: string;
  };
  settings: {
    profile: string;
    language: string;
    theme: string;
    light: string;
    dark: string;
    assistantName: string;
    phase2Title: string;
    phase2Body: string;
    flutterBlueprintTitle: string;
  };
  phase1Notice: string;
}

const en: Translations = {
  appName: 'Personal AI Agent',
  welcomeBack: 'Welcome back',
  assistantSubtitle: 'Autonomous Personal Assistant · Bengali & English Voice AI',
  voicePrompt: 'Start Continuous Live Conversation with Jeni',
  voiceListening: 'Live listening — keep talking naturally, tap to stop...',
  voiceUnsupported: 'Microphone access or recording is unavailable in this browser.',
  commandPlaceholder: 'Speak or write to জেনি (e.g., Call Rahim on WhatsApp)...',
  send: 'Send',
  todaysTasks: "Today's Tasks",
  upcomingReminders: 'Upcoming Reminders',
  todaysSchedule: "Today's Schedule",
  recentActivities: 'Recent AI Activities',
  quickAccess: 'Quick Access',
  nav: {
    home: 'Home',
    chat: 'AI Chat',
    tasks: 'Tasks',
    calendar: 'Calendar',
    memory: 'Memory',
    settings: 'Settings',
  },
  auth: {
    signIn: 'Sign In',
    register: 'Create Account',
    continueGoogle: 'Continue with Google',
    email: 'Email Address',
    password: 'Password',
    fullName: 'Full Name',
    signOut: 'Sign Out',
    verifyTitle: 'Verify Your Email Address',
    verifyBody:
      'A verification email has been sent to your inbox. Open the link, then refresh your verification status to unlock Firestore sync.',
    resendVerification: 'Resend Verification Email',
    refreshVerification: 'Refresh Verification Status',
    emailProviderNotice:
      'If Email/Password sign-in returns operation-not-allowed, enable Email/Password under Firebase Console > Authentication > Sign-in method.',
  },
  empty: {
    tasks: 'No tasks created yet.',
    reminders: 'No upcoming reminders scheduled.',
    events: 'No calendar events scheduled yet.',
    activities: 'No recent activities recorded yet.',
    messages: 'Ask জেনি anything in Bengali or English. Replies are spoken aloud and saved to Cloud Firestore.',
    memories: 'No personal memories stored yet.',
    notes: 'No structured notes stored yet.',
  },
  actions: {
    addTask: 'Add Task',
    addReminder: 'Add Reminder',
    addEvent: 'Add Event',
    addMemory: 'Save Memory',
    addNote: 'Add Note',
    newChat: 'New Thread',
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
  },
  settings: {
    profile: 'Authenticated Profile',
    language: 'Interface Language',
    theme: 'Appearance Theme',
    light: 'Light',
    dark: 'Dark',
    assistantName: 'Assistant Identity',
    phase2Title: 'Active AI & Android Roadmap',
    phase2Body:
      'Server-side Gemini reasoning and Bengali Voice TTS/STT are active on web. Native Android STT/TTS, Gmail, Google Calendar OAuth, and WorkManager sync in Flutter.',
    flutterBlueprintTitle: 'Flutter Android Source & APK Build Guide',
  },
  phase1Notice: 'জেনি replies in Bengali and speaks aloud using Gemini AI.',
};

const bn: Translations = {
  appName: 'পার্সোনাল এআই এজেন্ট',
  welcomeBack: 'স্বাগতম',
  assistantSubtitle: 'জেনি · আপনার স্বয়ংক্রিয় বাংলা এআই সহকারী',
  voicePrompt: 'জেনির সাথে অনবরত লাইভ কথা বলুন',
  voiceListening: 'অনবরত শুনছি — স্বাভাবিকভাবে কথা বলুন বা থামাতে ট্যাপ করুন...',
  voiceUnsupported: 'এই ব্রাউজারে মাইক্রোফোন অ্যাক্সেস পাওয়া যায়নি; টেক্সট ব্যবহার করুন।',
  commandPlaceholder: 'জেনিকে বলুন বা লিখুন (যেমন: রহিমকে হোয়াটসঅ্যাপে কল দাও)...',
  send: 'পাঠান',
  todaysTasks: 'আজকের কাজসমূহ',
  upcomingReminders: 'আসন্ন রিমাইন্ডার',
  todaysSchedule: 'আজকের সময়সূচী',
  recentActivities: 'সাম্প্রতিক এআই কার্যক্রম',
  quickAccess: 'দ্রুত অ্যাক্সেস',
  nav: {
    home: 'হোম',
    chat: 'এআই চ্যাট',
    tasks: 'কাজ',
    calendar: 'ক্যালেন্ডার',
    memory: 'মেমোরি',
    settings: 'সেটিংস',
  },
  auth: {
    signIn: 'সাইন ইন',
    register: 'নতুন অ্যাকাউন্ট',
    continueGoogle: 'গুগল দিয়ে চালিয়ে যান',
    email: 'ইমেইল ঠিকানা',
    password: 'পাসওয়ার্ড',
    fullName: 'পূর্ণ নাম',
    signOut: 'সাইন আউট',
    verifyTitle: 'আপনার ইমেইল যাচাই করুন',
    verifyBody:
      'আপনার ইনবক্সে একটি যাচাইকরণ লিংক পাঠানো হয়েছে। লিংকে ক্লিক করে নিচের বাটনে চাপুন।',
    resendVerification: 'পুনরায় ইমেইল পাঠান',
    refreshVerification: 'যাচাই অবস্থা রিফ্রেশ করুন',
    emailProviderNotice:
      'ইমেইল/পাসওয়ার্ড চালু না থাকলে Firebase Console > Authentication > Sign-in method থেকে Email/Password সক্রিয় করুন।',
  },
  empty: {
    tasks: 'এখনও কোনো কাজ তৈরি করা হয়নি।',
    reminders: 'কোনো আসন্ন রিমাইন্ডার নেই।',
    events: 'আজকের কোনো ক্যালেন্ডার ইভেন্ট নেই।',
    activities: 'এখনও কোনো কার্যক্রম লগ করা হয়নি।',
    messages: 'জেনিকে বাংলায় কিছু জিজ্ঞাসা করুন। সে বাংলায় উত্তর দিবে এবং মুখে বলবে।',
    memories: 'কোনো ব্যক্তিগত মেমোরি সংরক্ষিত নেই।',
    notes: 'কোনো নোট সংরক্ষিত নেই।',
  },
  actions: {
    addTask: 'কাজ যোগ করুন',
    addReminder: 'রিমাইন্ডার যোগ করুন',
    addEvent: 'ইভেন্ট যোগ করুন',
    addMemory: 'মেমোরি সংরক্ষণ',
    addNote: 'নোট যোগ করুন',
    newChat: 'নতুন থ্রেড',
    save: 'সংরক্ষণ',
    cancel: 'বাতিল',
    delete: 'মুছুন',
  },
  settings: {
    profile: 'যাচাইকৃত প্রোফাইল',
    language: 'অ্যাপের ভাষা',
    theme: 'থিম মোড',
    light: 'লাইট',
    dark: 'ডার্ক',
    assistantName: 'এআই সহকারীর নাম',
    phase2Title: 'সক্রিয় এআই ও অ্যান্ড্রয়েড রোডম্যাপ',
    phase2Body:
      'বাংলায় জেমিনি এআই উত্তর এবং বাংলা ভয়েস TTS/STT সক্রিয় রয়েছে। অ্যান্ড্রয়েড অ্যাপে Gmail, Google Calendar এবং WorkManager যুক্ত হবে।',
    flutterBlueprintTitle: 'ফ্লাটার অ্যান্ড্রয়েড কোড ও APK বিল্ড গাইড',
  },
  phase1Notice: 'জেনি বাংলায় উত্তর দিবে এবং ভয়েসে শোনাবে।',
};

export function getTranslations(lang: LanguageCode): Translations {
  return lang === 'bn' ? bn : en;
}
