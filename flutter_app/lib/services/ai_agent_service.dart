/// Phase 2 AI Agent Service Interface.
///
/// Phase 1 stores user commands in Cloud Firestore (`conversations` + `activity_logs`)
/// without fabricating fake AI responses. Phase 2 connects Gemini API + Function Calling
/// via a secure backend proxy (never embedding API keys in the Android client).
abstract class AiAgentService {
  bool get isAutonomousAiEnabled;

  /// Tool schema identifiers prepared for Phase 2 Gemini Function Calling.
  List<String> get registeredToolNames;

  Future<AiCommandReceipt> submitCommand({
    required String command,
    required String language,
    required String inputMode,
  });
}

class AiCommandReceipt {
  final bool acceptedForStorage;
  final bool processedByLlm;
  final String notice;

  const AiCommandReceipt({
    required this.acceptedForStorage,
    required this.processedByLlm,
    required this.notice,
  });
}

class Phase1AiAgentService implements AiAgentService {
  @override
  bool get isAutonomousAiEnabled => false;

  @override
  List<String> get registeredToolNames => const [
        'whatsapp_call',
        'save_contact',
        'open_youtube',
        'open_facebook',
        'open_app',
        'navigate_tab',
        'go_to_mobile_home',
        'camera_control',
        'create_task',
        'schedule_reminder',
        'add_calendar_event',
        'save_memory',
        'create_note',
        'read_gmail_summary',
      ];

  @override
  Future<AiCommandReceipt> submitCommand({
    required String command,
    required String language,
    required String inputMode,
  }) async {
    final notice = language == 'bn'
        ? 'বার্তাটি ফায়ারস্টোরে সংরক্ষিত হয়েছে। জেমিনি এআই ফাংশন কলিং ফেজ ২-এ সক্রিয় হবে।'
        : 'Saved to Firestore conversation history. Gemini AI reasoning & function calling will connect in Phase 2.';
    return AiCommandReceipt(
      acceptedForStorage: true,
      processedByLlm: false,
      notice: notice,
    );
  }
}
