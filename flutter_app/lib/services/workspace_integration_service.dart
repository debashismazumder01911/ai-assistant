/// Google Workspace & Multi-Step Automation service contract for Phase 2.
/// Covers Gmail integration, Google Calendar sync, and background automation workflows.
abstract class WorkspaceIntegrationService {
  bool get isGmailConnected;
  bool get isGoogleCalendarConnected;

  Future<void> connectGoogleWorkspaceScopes();
  Future<void> triggerBackgroundSync();
}

class Phase1WorkspaceIntegrationService implements WorkspaceIntegrationService {
  @override
  bool get isGmailConnected => false;

  @override
  bool get isGoogleCalendarConnected => false;

  @override
  Future<void> connectGoogleWorkspaceScopes() async {
    throw UnsupportedError('Gmail & Google Calendar OAuth scopes connect in Phase 2.');
  }

  @override
  Future<void> triggerBackgroundSync() async {}
}
