/// Voice Recognition (STT) & Text-to-Speech (TTS) service contract.
/// Prepared for Phase 2 integration with `speech_to_text` and `flutter_tts`
/// supporting both `bn-BD` (Bengali) and `en-US` (English) locales.
abstract class VoiceService {
  Future<bool> isAvailable();
  Future<void> startListening({required String localeId, required void Function(String text) onResult});
  Future<void> stopListening();
  Future<void> speak({required String text, required String localeId});
}

class Phase1VoiceService implements VoiceService {
  @override
  Future<bool> isAvailable() async => false;

  @override
  Future<void> startListening({
    required String localeId,
    required void Function(String text) onResult,
  }) async {
    throw UnsupportedError('Voice recognition plugin connects in Phase 2.');
  }

  @override
  Future<void> stopListening() async {}

  @override
  Future<void> speak({required String text, required String localeId}) async {
    throw UnsupportedError('Text-to-speech plugin connects in Phase 2.');
  }
}
