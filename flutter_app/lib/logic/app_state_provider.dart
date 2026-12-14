import 'dart:async';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import '../data/models/app_models.dart';
import '../data/repositories/firestore_repository.dart';
import '../services/ai_agent_service.dart';
import '../services/device_control_service.dart';
import '../services/facebook_service.dart';
import '../services/firebase_auth_service.dart';
import '../services/whatsapp_service.dart';
import '../services/youtube_service.dart';

class AppStateProvider extends ChangeNotifier {
  final FirebaseAuthService _authService;
  final FirestoreRepository _repository;
  final AiAgentService _aiService;

  User? _user;
  UserProfileModel? _profile;
  String _language = 'bn';
  ThemeMode _themeMode = ThemeMode.dark;
  int _selectedTabIndex = 0;
  bool _isBusy = false;
  String? _errorMessage;

  List<ConversationModel> conversations = [];
  String? activeConversationId;
  List<ConversationMessageModel> messages = [];
  List<MemoryItemModel> memories = [];
  List<TaskItemModel> tasks = [];
  List<ReminderItemModel> reminders = [];
  List<NoteItemModel> notes = [];
  List<CalendarEventModel> calendarEvents = [];
  List<ActivityLogModel> activityLogs = [];

  StreamSubscription<User?>? _authSub;
  final List<StreamSubscription<dynamic>> _dataSubs = [];
  StreamSubscription<List<ConversationMessageModel>>? _msgSub;

  AppStateProvider({
    FirebaseAuthService? authService,
    FirestoreRepository? repository,
    AiAgentService? aiService,
  })  : _authService = authService ?? FirebaseAuthService(),
        _repository = repository ?? FirestoreRepository(),
        _aiService = aiService ?? Phase1AiAgentService() {
    _authSub = _authService.authStateChanges.listen(_onAuthChanged);
  }

  User? get user => _user;
  UserProfileModel? get profile => _profile;
  String get language => _language;
  ThemeMode get themeMode => _themeMode;
  int get selectedTabIndex => _selectedTabIndex;
  bool get isBusy => _isBusy;
  String? get errorMessage => _errorMessage;
  bool get isEmailVerified => _user?.emailVerified ?? false;

  void setTabIndex(int index) {
    _selectedTabIndex = index;
    notifyListeners();
  }

  void goHome() {
    setTabIndex(0);
  }

  Future<bool> goToMobileHomeScreen() async {
    setTabIndex(0);
    return DeviceControlService.goToMobileHomeScreen();
  }

  Future<bool> openYouTube({String query = ''}) async {
    return YouTubeService.openYouTube(query: query);
  }

  Future<bool> openFacebook({String query = ''}) async {
    return FacebookService.openFacebook(query: query);
  }

  Future<bool> goHomeAndOpenFacebook({String query = ''}) async {
    setTabIndex(0);
    return FacebookService.openFacebook(query: query);
  }

  Future<bool> openMobileApp({required String appName, String packageName = '', String query = ''}) async {
    final lower = appName.trim().toLowerCase();
    if (lower.contains('youtube') || lower.contains('ইউটিউব')) {
      return YouTubeService.openYouTube(query: query);
    }
    if (lower.contains('facebook') || lower.contains('ফেসবুক')) {
      return FacebookService.openFacebook(query: query);
    }
    return DeviceControlService.openMobileApp(appName: appName, packageName: packageName);
  }

  Future<bool> callWhatsApp(String target) async {
    final phone = WhatsAppService.findPhoneFromMemories(target, memories);
    if (phone == null) return false;
    return WhatsAppService.openWhatsApp(phone);
  }

  void clearError() {
    _errorMessage = null;
    notifyListeners();
  }

  Future<void> _onAuthChanged(User? nextUser) async {
    _user = nextUser;
    _cancelDataSubs();

    if (nextUser == null) {
      _profile = null;
      conversations = [];
      messages = [];
      memories = [];
      tasks = [];
      reminders = [];
      notes = [];
      calendarEvents = [];
      activityLogs = [];
      notifyListeners();
      return;
    }

    if (nextUser.emailVerified) {
      await _repository.ensureUserProfile(
        UserProfileModel(
          uid: nextUser.uid,
          displayName: nextUser.displayName ?? nextUser.email?.split('@').first ?? 'User',
          email: nextUser.email ?? '',
          photoUrl: nextUser.photoURL ?? '',
          preferredLanguage: _language,
          themeMode: _themeMode == ThemeMode.light ? 'light' : 'dark',
          assistantName: 'জেনি',
          voiceEnabled: true,
          notificationsEnabled: true,
          createdAt: DateTime.now(),
          updatedAt: DateTime.now(),
        ),
      );
      _attachStreams(nextUser.uid);
    }
    notifyListeners();
  }

  void _attachStreams(String uid) {
    _dataSubs.add(_repository.watchUserProfile(uid).listen((p) {
      if (p != null) {
        _profile = p;
        _language = p.preferredLanguage;
        _themeMode = p.themeMode == 'light' ? ThemeMode.light : ThemeMode.dark;
        notifyListeners();
      }
    }));
    _dataSubs.add(_repository.watchTasks(uid).listen((list) {
      tasks = list;
      notifyListeners();
    }));
    _dataSubs.add(_repository.watchReminders(uid).listen((list) {
      reminders = list;
      notifyListeners();
    }));
    _dataSubs.add(_repository.watchCalendarEvents(uid).listen((list) {
      calendarEvents = list;
      notifyListeners();
    }));
    _dataSubs.add(_repository.watchMemories(uid).listen((list) {
      memories = list;
      notifyListeners();
    }));
    _dataSubs.add(_repository.watchNotes(uid).listen((list) {
      notes = list;
      notifyListeners();
    }));
    _dataSubs.add(_repository.watchActivityLogs(uid).listen((list) {
      activityLogs = list;
      notifyListeners();
    }));
    _dataSubs.add(_repository.watchConversations(uid).listen((list) {
      conversations = list;
      if (activeConversationId == null && list.isNotEmpty) {
        selectConversation(list.first.id);
      }
      notifyListeners();
    }));
  }

  void selectConversation(String conversationId) {
    final uid = _user?.uid;
    if (uid == null) return;
    activeConversationId = conversationId;
    _msgSub?.cancel();
    _msgSub = _repository.watchMessages(uid, conversationId).listen((list) {
      messages = list;
      notifyListeners();
    });
    notifyListeners();
  }

  Future<void> signInWithEmail(String email, String password) async {
    await _runBusy(() async {
      await _authService.signInWithEmail(email: email, password: password);
    });
  }

  Future<void> registerWithEmail(String name, String email, String password) async {
    await _runBusy(() async {
      await _authService.registerWithEmail(
        email: email,
        password: password,
        displayName: name,
      );
    });
  }

  Future<void> signInWithGoogle() async {
    await _runBusy(() async {
      await _authService.signInWithGoogle();
    });
  }

  Future<void> refreshVerification() async {
    await _runBusy(() async {
      final verified = await _authService.reloadAndCheckEmailVerified();
      _user = _authService.currentUser;
      if (verified && _user != null) {
        await _onAuthChanged(_user);
      }
    });
  }

  Future<void> resendVerification() async {
    await _runBusy(() => _authService.sendVerificationEmail());
  }

  Future<void> signOut() async {
    await _runBusy(() => _authService.signOut());
  }

  Future<void> setLanguage(String lang) async {
    _language = lang == 'bn' ? 'bn' : 'en';
    notifyListeners();
    final uid = _user?.uid;
    if (uid != null && isEmailVerified) {
      await _repository.updateUserPreferences(uid: uid, preferredLanguage: _language);
    }
  }

  Future<void> setThemeMode(ThemeMode mode) async {
    _themeMode = mode;
    notifyListeners();
    final uid = _user?.uid;
    if (uid != null && isEmailVerified) {
      await _repository.updateUserPreferences(
        uid: uid,
        themeMode: mode == ThemeMode.light ? 'light' : 'dark',
      );
    }
  }

  Future<AiCommandReceipt?> sendCommand(String text, {String inputMode = 'text'}) async {
    final uid = _user?.uid;
    if (uid == null || !isEmailVerified || text.trim().isEmpty) return null;

    var convId = activeConversationId;
    final isNew = convId == null;
    convId ??= await _repository.createConversation(
      uid: uid,
      title: text.trim().length > 48 ? text.trim().substring(0, 48) : text.trim(),
      language: _language,
    );

    await _repository.addMessage(
      uid: uid,
      conversationId: convId,
      role: 'user',
      content: text,
      inputMode: inputMode,
      language: _language,
      nextMessageCount: isNew ? 1 : messages.length + 1,
    );
    if (isNew) {
      selectConversation(convId);
    }

    await _repository.logActivity(
      uid: uid,
      action: inputMode == 'voice' ? 'Voice command recorded' : 'Command stored',
      summary: text.trim(),
      module: inputMode == 'voice' ? 'voice' : 'chat',
    );

    return _aiService.submitCommand(
      command: text,
      language: _language,
      inputMode: inputMode,
    );
  }

  Future<void> addTask(String title, String description, String priority, String dueDate, String category) async {
    final uid = _user?.uid;
    if (uid == null || !isEmailVerified) return;
    await _repository.createTask(
      uid: uid,
      title: title,
      description: description,
      priority: priority,
      dueDate: dueDate,
      category: category,
    );
    await _repository.logActivity(
      uid: uid,
      action: 'Task created',
      summary: title,
      module: 'tasks',
    );
  }

  Future<void> toggleTaskCompleted(TaskItemModel task) async {
    final uid = _user?.uid;
    if (uid == null) return;
    final nextStatus = task.status == 'completed' ? 'pending' : 'completed';
    await _repository.updateTaskStatus(task.id, nextStatus);
    await _repository.logActivity(
      uid: uid,
      action: nextStatus == 'completed' ? 'Task completed' : 'Task reopened',
      summary: task.title,
      module: 'tasks',
    );
  }

  Future<void> addReminder(String title, String remindAt, String repeatInterval) async {
    final uid = _user?.uid;
    if (uid == null || !isEmailVerified) return;
    await _repository.createReminder(
      uid: uid,
      title: title,
      remindAt: remindAt,
      repeatInterval: repeatInterval,
    );
    await _repository.logActivity(
      uid: uid,
      action: 'Reminder scheduled',
      summary: title,
      module: 'reminders',
    );
  }

  Future<void> addCalendarEvent(String title, String description, String startTime, String endTime, String location) async {
    final uid = _user?.uid;
    if (uid == null || !isEmailVerified) return;
    await _repository.createCalendarEvent(
      uid: uid,
      title: title,
      description: description,
      startTime: startTime,
      endTime: endTime,
      location: location,
    );
    await _repository.logActivity(
      uid: uid,
      action: 'Event scheduled',
      summary: title,
      module: 'calendar',
    );
  }

  Future<void> addMemory(String title, String content, String category, String importance) async {
    final uid = _user?.uid;
    if (uid == null || !isEmailVerified) return;
    await _repository.createMemory(
      uid: uid,
      title: title,
      content: content,
      category: category,
      importance: importance,
      language: _language,
    );
    await _repository.logActivity(
      uid: uid,
      action: 'Memory stored',
      summary: title,
      module: 'memory',
    );
  }

  Future<void> addNote(String title, String body, List<String> tags) async {
    final uid = _user?.uid;
    if (uid == null || !isEmailVerified) return;
    await _repository.createNote(uid: uid, title: title, body: body, tags: tags);
    await _repository.logActivity(
      uid: uid,
      action: 'Note saved',
      summary: title,
      module: 'notes',
    );
  }

  Future<void> _runBusy(Future<void> Function() fn) async {
    _isBusy = true;
    _errorMessage = null;
    notifyListeners();
    try {
      await fn();
    } catch (e) {
      _errorMessage = e.toString();
    } finally {
      _isBusy = false;
      notifyListeners();
    }
  }

  void _cancelDataSubs() {
    for (final sub in _dataSubs) {
      sub.cancel();
    }
    _dataSubs.clear();
    _msgSub?.cancel();
    _msgSub = null;
  }

  @override
  void dispose() {
    _authSub?.cancel();
    _cancelDataSubs();
    super.dispose();
  }
}
