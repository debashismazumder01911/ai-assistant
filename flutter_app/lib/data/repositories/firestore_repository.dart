import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_core/firebase_core.dart';
import '../../core/constants/firestore_collections.dart';
import '../../firebase_options.dart';
import '../models/app_models.dart';

class FirestoreRepository {
  final FirebaseFirestore _db;

  FirestoreRepository({FirebaseFirestore? firestore})
      : _db = firestore ??
            FirebaseFirestore.instanceFor(
              app: Firebase.app(),
              databaseId: DefaultFirebaseOptions.firestoreDatabaseId,
            );

  String _clamp(String value, int maxLen) {
    final trimmed = value.trim();
    return trimmed.length <= maxLen ? trimmed : trimmed.substring(0, maxLen);
  }

  // ---------------------------------------------------------------------------
  // 1. User Profile
  // ---------------------------------------------------------------------------
  Stream<UserProfileModel?> watchUserProfile(String uid) {
    return _db
        .collection(FirestoreCollections.users)
        .doc(uid)
        .snapshots()
        .map((snap) => snap.exists && snap.data() != null
            ? UserProfileModel.fromMap(snap.data()!)
            : null);
  }

  Future<void> ensureUserProfile(UserProfileModel profile) async {
    final ref = _db.collection(FirestoreCollections.users).doc(profile.uid);
    final existing = await ref.get();
    if (!existing.exists) {
      await ref.set(profile.toCreateMap());
    }
  }

  Future<void> updateUserPreferences({
    required String uid,
    String? displayName,
    String? assistantName,
    String? preferredLanguage,
    String? themeMode,
    bool? voiceEnabled,
    bool? notificationsEnabled,
  }) async {
    final updates = <String, dynamic>{
      'updatedAt': FieldValue.serverTimestamp(),
    };
    if (displayName != null) updates['displayName'] = _clamp(displayName, 100);
    if (assistantName != null) updates['assistantName'] = _clamp(assistantName, 60);
    if (preferredLanguage != null) updates['preferredLanguage'] = preferredLanguage;
    if (themeMode != null) updates['themeMode'] = themeMode;
    if (voiceEnabled != null) updates['voiceEnabled'] = voiceEnabled;
    if (notificationsEnabled != null) updates['notificationsEnabled'] = notificationsEnabled;

    await _db.collection(FirestoreCollections.users).doc(uid).update(updates);
  }

  // ---------------------------------------------------------------------------
  // 2. Conversations & Messages
  // ---------------------------------------------------------------------------
  Stream<List<ConversationModel>> watchConversations(String uid) {
    return _db
        .collection(FirestoreCollections.conversations)
        .where('userId', isEqualTo: uid)
        .orderBy('updatedAt', descending: true)
        .limit(25)
        .snapshots()
        .map((snap) => snap.docs.map(ConversationModel.fromDoc).toList());
  }

  Stream<List<ConversationMessageModel>> watchMessages(String uid, String conversationId) {
    return _db
        .collection(FirestoreCollections.conversations)
        .doc(conversationId)
        .collection(FirestoreCollections.messagesSubcollection)
        .where('userId', isEqualTo: uid)
        .orderBy('createdAt', descending: false)
        .limit(100)
        .snapshots()
        .map((snap) => snap.docs.map(ConversationMessageModel.fromDoc).toList());
  }

  Future<String> createConversation({
    required String uid,
    required String title,
    required String language,
  }) async {
    final docRef = _db.collection(FirestoreCollections.conversations).doc();
    await docRef.set({
      'userId': uid,
      'title': _clamp(title.isEmpty ? 'New Conversation' : title, 160),
      'language': language == 'bn' ? 'bn' : 'en',
      'lastMessagePreview': '',
      'messageCount': 0,
      'createdAt': FieldValue.serverTimestamp(),
      'updatedAt': FieldValue.serverTimestamp(),
    });
    return docRef.id;
  }

  Future<void> addMessage({
    required String uid,
    required String conversationId,
    required String role,
    required String content,
    required String inputMode,
    required String language,
    required int nextMessageCount,
  }) async {
    final safeContent = _clamp(content, 4000);
    final convRef = _db.collection(FirestoreCollections.conversations).doc(conversationId);
    final msgRef = convRef.collection(FirestoreCollections.messagesSubcollection).doc();

    await msgRef.set({
      'userId': uid,
      'conversationId': conversationId,
      'role': role,
      'content': safeContent,
      'inputMode': inputMode == 'voice' ? 'voice' : 'text',
      'language': language == 'bn' ? 'bn' : 'en',
      'createdAt': FieldValue.serverTimestamp(),
    });

    await convRef.update({
      'lastMessagePreview': _clamp(safeContent, 500),
      'messageCount': nextMessageCount,
      'updatedAt': FieldValue.serverTimestamp(),
    });
  }

  // ---------------------------------------------------------------------------
  // 3. Memories
  // ---------------------------------------------------------------------------
  Stream<List<MemoryItemModel>> watchMemories(String uid) {
    return _db
        .collection(FirestoreCollections.memories)
        .where('userId', isEqualTo: uid)
        .orderBy('updatedAt', descending: true)
        .limit(50)
        .snapshots()
        .map((snap) => snap.docs.map(MemoryItemModel.fromDoc).toList());
  }

  Future<void> createMemory({
    required String uid,
    required String title,
    required String content,
    required String category,
    required String importance,
    required String language,
  }) async {
    await _db.collection(FirestoreCollections.memories).add({
      'userId': uid,
      'title': _clamp(title, 160),
      'content': _clamp(content, 2000),
      'category': category,
      'importance': importance,
      'language': language == 'bn' ? 'bn' : 'en',
      'createdAt': FieldValue.serverTimestamp(),
      'updatedAt': FieldValue.serverTimestamp(),
    });
  }

  Future<void> deleteMemory(String memoryId) async {
    await _db.collection(FirestoreCollections.memories).doc(memoryId).delete();
  }

  // ---------------------------------------------------------------------------
  // 4. Tasks
  // ---------------------------------------------------------------------------
  Stream<List<TaskItemModel>> watchTasks(String uid) {
    return _db
        .collection(FirestoreCollections.tasks)
        .where('userId', isEqualTo: uid)
        .orderBy('createdAt', descending: true)
        .limit(50)
        .snapshots()
        .map((snap) => snap.docs.map(TaskItemModel.fromDoc).toList());
  }

  Future<void> createTask({
    required String uid,
    required String title,
    required String description,
    required String priority,
    required String dueDate,
    required String category,
  }) async {
    await _db.collection(FirestoreCollections.tasks).add({
      'userId': uid,
      'title': _clamp(title, 200),
      'description': _clamp(description, 1000),
      'priority': priority,
      'status': 'pending',
      'dueDate': _clamp(dueDate, 40),
      'category': _clamp(category.isEmpty ? 'General' : category, 60),
      'createdAt': FieldValue.serverTimestamp(),
      'updatedAt': FieldValue.serverTimestamp(),
    });
  }

  Future<void> updateTaskStatus(String taskId, String status) async {
    await _db.collection(FirestoreCollections.tasks).doc(taskId).update({
      'status': status,
      'updatedAt': FieldValue.serverTimestamp(),
    });
  }

  Future<void> deleteTask(String taskId) async {
    await _db.collection(FirestoreCollections.tasks).doc(taskId).delete();
  }

  // ---------------------------------------------------------------------------
  // 5. Reminders
  // ---------------------------------------------------------------------------
  Stream<List<ReminderItemModel>> watchReminders(String uid) {
    return _db
        .collection(FirestoreCollections.reminders)
        .where('userId', isEqualTo: uid)
        .orderBy('remindAt', descending: false)
        .limit(50)
        .snapshots()
        .map((snap) => snap.docs.map(ReminderItemModel.fromDoc).toList());
  }

  Future<void> createReminder({
    required String uid,
    required String title,
    required String remindAt,
    required String repeatInterval,
  }) async {
    await _db.collection(FirestoreCollections.reminders).add({
      'userId': uid,
      'title': _clamp(title, 200),
      'remindAt': _clamp(remindAt, 40),
      'repeatInterval': repeatInterval,
      'isCompleted': false,
      'createdAt': FieldValue.serverTimestamp(),
      'updatedAt': FieldValue.serverTimestamp(),
    });
  }

  Future<void> toggleReminder(String reminderId, bool isCompleted) async {
    await _db.collection(FirestoreCollections.reminders).doc(reminderId).update({
      'isCompleted': isCompleted,
      'updatedAt': FieldValue.serverTimestamp(),
    });
  }

  // ---------------------------------------------------------------------------
  // 6. Notes
  // ---------------------------------------------------------------------------
  Stream<List<NoteItemModel>> watchNotes(String uid) {
    return _db
        .collection(FirestoreCollections.notes)
        .where('userId', isEqualTo: uid)
        .orderBy('updatedAt', descending: true)
        .limit(50)
        .snapshots()
        .map((snap) => snap.docs.map(NoteItemModel.fromDoc).toList());
  }

  Future<void> createNote({
    required String uid,
    required String title,
    required String body,
    required List<String> tags,
  }) async {
    final boundedTags = tags.take(10).map((t) => _clamp(t, 32)).where((t) => t.isNotEmpty).toList();
    await _db.collection(FirestoreCollections.notes).add({
      'userId': uid,
      'title': _clamp(title, 200),
      'body': _clamp(body, 4000),
      'tags': boundedTags,
      'isPinned': false,
      'createdAt': FieldValue.serverTimestamp(),
      'updatedAt': FieldValue.serverTimestamp(),
    });
  }

  Future<void> deleteNote(String noteId) async {
    await _db.collection(FirestoreCollections.notes).doc(noteId).delete();
  }

  // ---------------------------------------------------------------------------
  // 7. Calendar Events
  // ---------------------------------------------------------------------------
  Stream<List<CalendarEventModel>> watchCalendarEvents(String uid) {
    return _db
        .collection(FirestoreCollections.calendarEvents)
        .where('userId', isEqualTo: uid)
        .orderBy('startTime', descending: false)
        .limit(50)
        .snapshots()
        .map((snap) => snap.docs.map(CalendarEventModel.fromDoc).toList());
  }

  Future<void> createCalendarEvent({
    required String uid,
    required String title,
    required String description,
    required String startTime,
    required String endTime,
    required String location,
  }) async {
    await _db.collection(FirestoreCollections.calendarEvents).add({
      'userId': uid,
      'title': _clamp(title, 200),
      'description': _clamp(description, 1000),
      'startTime': _clamp(startTime, 40),
      'endTime': _clamp(endTime, 40),
      'location': _clamp(location, 200),
      'status': 'scheduled',
      'createdAt': FieldValue.serverTimestamp(),
      'updatedAt': FieldValue.serverTimestamp(),
    });
  }

  Future<void> cancelCalendarEvent(String eventId) async {
    await _db.collection(FirestoreCollections.calendarEvents).doc(eventId).update({
      'status': 'cancelled',
      'updatedAt': FieldValue.serverTimestamp(),
    });
  }

  // ---------------------------------------------------------------------------
  // 8. Activity Logs
  // ---------------------------------------------------------------------------
  Stream<List<ActivityLogModel>> watchActivityLogs(String uid) {
    return _db
        .collection(FirestoreCollections.activityLogs)
        .where('userId', isEqualTo: uid)
        .orderBy('createdAt', descending: true)
        .limit(30)
        .snapshots()
        .map((snap) => snap.docs.map(ActivityLogModel.fromDoc).toList());
  }

  Future<void> logActivity({
    required String uid,
    required String action,
    required String summary,
    required String module,
    String status = 'success',
  }) async {
    await _db.collection(FirestoreCollections.activityLogs).add({
      'userId': uid,
      'action': _clamp(action, 100),
      'summary': _clamp(summary, 400),
      'module': module,
      'status': status,
      'createdAt': FieldValue.serverTimestamp(),
    });
  }
}
