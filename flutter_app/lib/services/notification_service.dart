/// Android Notification & Background Scheduling service contract.
/// Prepared for Phase 2 integration with `flutter_local_notifications` and `workmanager`.
abstract class NotificationService {
  Future<void> initialize();
  Future<void> scheduleReminderNotification({
    required String reminderId,
    required String title,
    required DateTime scheduledAt,
  });
  Future<void> cancelReminderNotification(String reminderId);
}

class Phase1NotificationService implements NotificationService {
  @override
  Future<void> initialize() async {}

  @override
  Future<void> scheduleReminderNotification({
    required String reminderId,
    required String title,
    required DateTime scheduledAt,
  }) async {}

  @override
  Future<void> cancelReminderNotification(String reminderId) async {}
}
