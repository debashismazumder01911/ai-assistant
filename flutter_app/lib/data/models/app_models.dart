import 'package:cloud_firestore/cloud_firestore.dart';

DateTime _parseTimestamp(dynamic value) {
  if (value is Timestamp) return value.toDate();
  if (value is DateTime) return value;
  return DateTime.now();
}

String _clamp(String value, int max) {
  final trimmed = value.trim();
  return trimmed.length <= max ? trimmed : trimmed.substring(0, max);
}

class UserProfileModel {
  final String uid;
  final String displayName;
  final String email;
  final String photoUrl;
  final String preferredLanguage; // 'en' | 'bn'
  final String themeMode; // 'light' | 'dark' | 'system'
  final String assistantName;
  final bool voiceEnabled;
  final bool notificationsEnabled;
  final DateTime createdAt;
  final DateTime updatedAt;

  const UserProfileModel({
    required this.uid,
    required this.displayName,
    required this.email,
    required this.photoUrl,
    required this.preferredLanguage,
    required this.themeMode,
    required this.assistantName,
    required this.voiceEnabled,
    required this.notificationsEnabled,
    required this.createdAt,
    required this.updatedAt,
  });

  factory UserProfileModel.fromMap(Map<String, dynamic> map) {
    return UserProfileModel(
      uid: (map['uid'] ?? '') as String,
      displayName: (map['displayName'] ?? 'User') as String,
      email: (map['email'] ?? '') as String,
      photoUrl: (map['photoUrl'] ?? '') as String,
      preferredLanguage: (map['preferredLanguage'] ?? 'bn') as String,
      themeMode: (map['themeMode'] ?? 'dark') as String,
      assistantName: (map['assistantName'] ?? 'জেনি') as String,
      voiceEnabled: (map['voiceEnabled'] ?? true) as bool,
      notificationsEnabled: (map['notificationsEnabled'] ?? true) as bool,
      createdAt: _parseTimestamp(map['createdAt']),
      updatedAt: _parseTimestamp(map['updatedAt']),
    );
  }

  Map<String, dynamic> toCreateMap() => {
        'uid': uid,
        'displayName': _clamp(displayName.isEmpty ? 'User' : displayName, 100),
        'email': _clamp(email, 254),
        'photoUrl': _clamp(photoUrl, 1024),
        'preferredLanguage': preferredLanguage == 'en' ? 'en' : 'bn',
        'themeMode': ['light', 'dark', 'system'].contains(themeMode) ? themeMode : 'dark',
        'assistantName': _clamp(assistantName.isEmpty ? 'জেনি' : assistantName, 60),
        'voiceEnabled': voiceEnabled,
        'notificationsEnabled': notificationsEnabled,
        'createdAt': FieldValue.serverTimestamp(),
        'updatedAt': FieldValue.serverTimestamp(),
      };
}

class ConversationModel {
  final String id;
  final String userId;
  final String title;
  final String language;
  final String lastMessagePreview;
  final int messageCount;
  final DateTime createdAt;
  final DateTime updatedAt;

  const ConversationModel({
    required this.id,
    required this.userId,
    required this.title,
    required this.language,
    required this.lastMessagePreview,
    required this.messageCount,
    required this.createdAt,
    required this.updatedAt,
  });

  factory ConversationModel.fromDoc(DocumentSnapshot<Map<String, dynamic>> doc) {
    final data = doc.data() ?? {};
    return ConversationModel(
      id: doc.id,
      userId: (data['userId'] ?? '') as String,
      title: (data['title'] ?? 'Conversation') as String,
      language: (data['language'] ?? 'en') as String,
      lastMessagePreview: (data['lastMessagePreview'] ?? '') as String,
      messageCount: (data['messageCount'] ?? 0) as int,
      createdAt: _parseTimestamp(data['createdAt']),
      updatedAt: _parseTimestamp(data['updatedAt']),
    );
  }
}

class ConversationMessageModel {
  final String id;
  final String userId;
  final String conversationId;
  final String role; // 'user' | 'assistant' | 'system'
  final String content;
  final String inputMode; // 'text' | 'voice'
  final String language;
  final DateTime createdAt;

  const ConversationMessageModel({
    required this.id,
    required this.userId,
    required this.conversationId,
    required this.role,
    required this.content,
    required this.inputMode,
    required this.language,
    required this.createdAt,
  });

  factory ConversationMessageModel.fromDoc(DocumentSnapshot<Map<String, dynamic>> doc) {
    final data = doc.data() ?? {};
    return ConversationMessageModel(
      id: doc.id,
      userId: (data['userId'] ?? '') as String,
      conversationId: (data['conversationId'] ?? '') as String,
      role: (data['role'] ?? 'user') as String,
      content: (data['content'] ?? '') as String,
      inputMode: (data['inputMode'] ?? 'text') as String,
      language: (data['language'] ?? 'en') as String,
      createdAt: _parseTimestamp(data['createdAt']),
    );
  }
}

class MemoryItemModel {
  final String id;
  final String userId;
  final String title;
  final String content;
  final String category; // 'preference' | 'fact' | 'routine' | 'contact' | 'goal'
  final String importance; // 'low' | 'medium' | 'high'
  final String language;
  final DateTime createdAt;
  final DateTime updatedAt;

  const MemoryItemModel({
    required this.id,
    required this.userId,
    required this.title,
    required this.content,
    required this.category,
    required this.importance,
    required this.language,
    required this.createdAt,
    required this.updatedAt,
  });

  factory MemoryItemModel.fromDoc(DocumentSnapshot<Map<String, dynamic>> doc) {
    final data = doc.data() ?? {};
    return MemoryItemModel(
      id: doc.id,
      userId: (data['userId'] ?? '') as String,
      title: (data['title'] ?? '') as String,
      content: (data['content'] ?? '') as String,
      category: (data['category'] ?? 'fact') as String,
      importance: (data['importance'] ?? 'medium') as String,
      language: (data['language'] ?? 'en') as String,
      createdAt: _parseTimestamp(data['createdAt']),
      updatedAt: _parseTimestamp(data['updatedAt']),
    );
  }
}

class TaskItemModel {
  final String id;
  final String userId;
  final String title;
  final String description;
  final String priority; // 'low' | 'medium' | 'high' | 'urgent'
  final String status; // 'pending' | 'in_progress' | 'completed' | 'archived'
  final String dueDate;
  final String category;
  final DateTime createdAt;
  final DateTime updatedAt;

  const TaskItemModel({
    required this.id,
    required this.userId,
    required this.title,
    required this.description,
    required this.priority,
    required this.status,
    required this.dueDate,
    required this.category,
    required this.createdAt,
    required this.updatedAt,
  });

  factory TaskItemModel.fromDoc(DocumentSnapshot<Map<String, dynamic>> doc) {
    final data = doc.data() ?? {};
    return TaskItemModel(
      id: doc.id,
      userId: (data['userId'] ?? '') as String,
      title: (data['title'] ?? '') as String,
      description: (data['description'] ?? '') as String,
      priority: (data['priority'] ?? 'medium') as String,
      status: (data['status'] ?? 'pending') as String,
      dueDate: (data['dueDate'] ?? '') as String,
      category: (data['category'] ?? 'General') as String,
      createdAt: _parseTimestamp(data['createdAt']),
      updatedAt: _parseTimestamp(data['updatedAt']),
    );
  }
}

class ReminderItemModel {
  final String id;
  final String userId;
  final String title;
  final String remindAt;
  final String repeatInterval; // 'none' | 'daily' | 'weekly' | 'monthly'
  final bool isCompleted;
  final DateTime createdAt;
  final DateTime updatedAt;

  const ReminderItemModel({
    required this.id,
    required this.userId,
    required this.title,
    required this.remindAt,
    required this.repeatInterval,
    required this.isCompleted,
    required this.createdAt,
    required this.updatedAt,
  });

  factory ReminderItemModel.fromDoc(DocumentSnapshot<Map<String, dynamic>> doc) {
    final data = doc.data() ?? {};
    return ReminderItemModel(
      id: doc.id,
      userId: (data['userId'] ?? '') as String,
      title: (data['title'] ?? '') as String,
      remindAt: (data['remindAt'] ?? '') as String,
      repeatInterval: (data['repeatInterval'] ?? 'none') as String,
      isCompleted: (data['isCompleted'] ?? false) as bool,
      createdAt: _parseTimestamp(data['createdAt']),
      updatedAt: _parseTimestamp(data['updatedAt']),
    );
  }
}

class NoteItemModel {
  final String id;
  final String userId;
  final String title;
  final String body;
  final List<String> tags;
  final bool isPinned;
  final DateTime createdAt;
  final DateTime updatedAt;

  const NoteItemModel({
    required this.id,
    required this.userId,
    required this.title,
    required this.body,
    required this.tags,
    required this.isPinned,
    required this.createdAt,
    required this.updatedAt,
  });

  factory NoteItemModel.fromDoc(DocumentSnapshot<Map<String, dynamic>> doc) {
    final data = doc.data() ?? {};
    final rawTags = (data['tags'] as List<dynamic>? ?? []);
    return NoteItemModel(
      id: doc.id,
      userId: (data['userId'] ?? '') as String,
      title: (data['title'] ?? '') as String,
      body: (data['body'] ?? '') as String,
      tags: rawTags.map((e) => e.toString()).toList(),
      isPinned: (data['isPinned'] ?? false) as bool,
      createdAt: _parseTimestamp(data['createdAt']),
      updatedAt: _parseTimestamp(data['updatedAt']),
    );
  }
}

class CalendarEventModel {
  final String id;
  final String userId;
  final String title;
  final String description;
  final String startTime;
  final String endTime;
  final String location;
  final String status; // 'scheduled' | 'completed' | 'cancelled'
  final DateTime createdAt;
  final DateTime updatedAt;

  const CalendarEventModel({
    required this.id,
    required this.userId,
    required this.title,
    required this.description,
    required this.startTime,
    required this.endTime,
    required this.location,
    required this.status,
    required this.createdAt,
    required this.updatedAt,
  });

  factory CalendarEventModel.fromDoc(DocumentSnapshot<Map<String, dynamic>> doc) {
    final data = doc.data() ?? {};
    return CalendarEventModel(
      id: doc.id,
      userId: (data['userId'] ?? '') as String,
      title: (data['title'] ?? '') as String,
      description: (data['description'] ?? '') as String,
      startTime: (data['startTime'] ?? '') as String,
      endTime: (data['endTime'] ?? '') as String,
      location: (data['location'] ?? '') as String,
      status: (data['status'] ?? 'scheduled') as String,
      createdAt: _parseTimestamp(data['createdAt']),
      updatedAt: _parseTimestamp(data['updatedAt']),
    );
  }
}

class ActivityLogModel {
  final String id;
  final String userId;
  final String action;
  final String summary;
  final String module;
  final String status;
  final DateTime createdAt;

  const ActivityLogModel({
    required this.id,
    required this.userId,
    required this.action,
    required this.summary,
    required this.module,
    required this.status,
    required this.createdAt,
  });

  factory ActivityLogModel.fromDoc(DocumentSnapshot<Map<String, dynamic>> doc) {
    final data = doc.data() ?? {};
    return ActivityLogModel(
      id: doc.id,
      userId: (data['userId'] ?? '') as String,
      action: (data['action'] ?? '') as String,
      summary: (data['summary'] ?? '') as String,
      module: (data['module'] ?? 'chat') as String,
      status: (data['status'] ?? 'info') as String,
      createdAt: _parseTimestamp(data['createdAt']),
    );
  }
}
