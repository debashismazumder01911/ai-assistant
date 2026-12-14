class AppStrings {
  final String lang;

  const AppStrings(this.lang);

  bool get isBn => lang == 'bn';

  String get appTitle => isBn ? 'পার্সোনাল এআই এজেন্ট' : 'Personal AI Agent';
  String get welcomeBack => isBn ? 'স্বাগতম' : 'Welcome back';
  String get assistantRole =>
      isBn ? 'জেনি · আপনার স্বয়ংক্রিয় বাংলা এআই সহকারী' : 'Jeni · Autonomous Bengali & English Assistant';
  String get voiceCommandLabel => isBn ? 'জেনির সাথে বাংলায় কথা বলুন' : 'Speak with Jeni (বাংলা / EN)';
  String get voicePhaseNotice => isBn
      ? 'অ্যান্ড্রয়েড স্পিচ রিকগনিশন (bn-BD) ও বাংলা ভয়েস উত্তর ফেজ ২ প্লাগইন দিয়ে সক্রিয় হবে।'
      : 'Native Android Speech-to-Text (bn-BD) & TTS connects in Phase 2.';
  String get commandPlaceholder =>
      isBn ? 'জেনিকে বাংলায় কিছু বলুন বা লিখুন...' : 'Speak or write to Jeni in Bengali or English...';
  String get send => isBn ? 'পাঠান' : 'Send';

  // Dashboard Sections
  String get todaysTasks => isBn ? 'আজকের কাজসমূহ' : "Today's Tasks";
  String get upcomingReminders => isBn ? 'আসন্ন রিমাইন্ডার' : 'Upcoming Reminders';
  String get todaysSchedule => isBn ? 'আজকের সময়সূচী' : "Today's Schedule";
  String get recentActivities => isBn ? 'সাম্প্রতিক এআই কার্যক্রম' : 'Recent AI Activities';
  String get quickAccess => isBn ? 'দ্রুত অ্যাক্সেস' : 'Quick Access';

  // Bottom Navigation (6 items)
  String get navHome => isBn ? 'হোম' : 'Home';
  String get navChat => isBn ? 'এআই চ্যাট' : 'AI Chat';
  String get navTasks => isBn ? 'কাজ' : 'Tasks';
  String get navCalendar => isBn ? 'ক্যালেন্ডার' : 'Calendar';
  String get navMemory => isBn ? 'মেমোরি' : 'Memory';
  String get navSettings => isBn ? 'সেটিংস' : 'Settings';

  // Auth
  String get signIn => isBn ? 'সাইন ইন' : 'Sign In';
  String get createAccount => isBn ? 'নতুন অ্যাকাউন্ট' : 'Create Account';
  String get signInWithGoogle => isBn ? 'গুগল দিয়ে চালিয়ে যান' : 'Continue with Google';
  String get emailLabel => isBn ? 'ইমেইল ঠিকানা' : 'Email Address';
  String get passwordLabel => isBn ? 'পাসওয়ার্ড' : 'Password';
  String get fullNameLabel => isBn ? 'পূর্ণ নাম' : 'Full Name';
  String get signOut => isBn ? 'সাইন আউট' : 'Sign Out';
  String get verifyEmailTitle => isBn ? 'আপনার ইমেইল যাচাই করুন' : 'Verify Your Email';
  String get verifyEmailBody => isBn
      ? 'ডেটা সুরক্ষার জন্য আপনার ইমেইলে পাঠানো যাচাইকরণ লিংকে ক্লিক করুন এবং পুনরায় যাচাই করুন।'
      : 'Please click the verification link sent to your email address, then refresh your status.';
  String get resendVerification => isBn ? 'ইমেইল পুনরায় পাঠান' : 'Resend Email';
  String get refreshStatus => isBn ? 'যাচাই অবস্থা দেখুন' : 'Refresh Status';

  // Empty States & Actions
  String get emptyTasks => isBn ? 'আজকের জন্য কোনো কাজ নেই' : 'No tasks scheduled yet';
  String get emptyReminders => isBn ? 'কোনো রিমাইন্ডার নেই' : 'No upcoming reminders';
  String get emptyEvents => isBn ? 'আজকের কোনো ইভেন্ট নেই' : 'No events on today’s schedule';
  String get emptyActivities => isBn ? 'এখনও কোনো কার্যক্রম লগ হয়নি' : 'No recent activities logged';
  String get emptyMemories => isBn ? 'সংরক্ষিত মেমোরি নেই' : 'No memories saved yet';
  String get emptyNotes => isBn ? 'সংরক্ষিত নোট নেই' : 'No notes saved yet';
  String get addTask => isBn ? 'নতুন কাজ যোগ করুন' : 'Add Task';
  String get addReminder => isBn ? 'রিমাইন্ডার যোগ করুন' : 'Add Reminder';
  String get addEvent => isBn ? 'ইভেন্ট যোগ করুন' : 'Add Event';
  String get addMemory => isBn ? 'মেমোরি সংরক্ষণ' : 'Save Memory';
  String get addNote => isBn ? 'নোট তৈরি করুন' : 'Create Note';

  // Settings
  String get languageLabel => isBn ? 'অ্যাপের ভাষা' : 'App Language';
  String get themeLabel => isBn ? 'থিম মোড' : 'Theme Mode';
  String get lightMode => isBn ? 'লাইট' : 'Light';
  String get darkMode => isBn ? 'ডার্ক' : 'Dark';
  String get assistantProfile => isBn ? 'এআই সহকারীর নাম' : 'Assistant Name';
  String get phase2Modules => isBn ? 'ফেজ ২ সংযোগ প্রস্তুতি' : 'Phase 2 Integration Architecture';
}
