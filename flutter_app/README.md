# Personal AI Agent — Flutter Android Foundation (Phase 1)

Production-ready Flutter Android architecture with bilingual **English & Bengali** support, **Firebase Authentication** (Email/Password + Google Sign-In), and **Cloud Firestore** across 8 user-isolated collections.

---

## 1. Project Architecture

```text
flutter_app/
├── android/
│   ├── app/
│   │   ├── build.gradle.kts        # com.personalai.agent, minSdk 24, targetSdk 35
│   │   ├── proguard-rules.pro      # Firestore model ProGuard retention
│   │   └── src/main/
│   │       ├── AndroidManifest.xml # Internet, Record Audio, Notifications, Exact Alarms
│   │       └── kotlin/.../MainActivity.kt
│   ├── build.gradle.kts
│   └── settings.gradle.kts         # Google Services Gradle plugin 4.4.2
├── lib/
│   ├── core/
│   │   ├── constants/firestore_collections.dart
│   │   ├── l10n/app_strings.dart   # Complete English & Bengali strings
│   │   └── theme/app_theme.dart    # Light & Dark themes + Noto Sans Bengali
│   ├── data/
│   │   ├── models/app_models.dart
│   │   └── repositories/firestore_repository.dart
│   ├── logic/
│   │   └── app_state_provider.dart
│   ├── presentation/screens/
│   │   ├── auth_screen.dart
│   │   ├── main_shell.dart         # 6-tab bottom navigation
│   │   ├── home_dashboard_screen.dart # All 10 dashboard sections
│   │   ├── ai_chat_screen.dart
│   │   ├── tasks_screen.dart
│   │   ├── calendar_screen.dart
│   │   ├── memory_screen.dart
│   │   └── settings_screen.dart
│   ├── services/
│   │   ├── firebase_auth_service.dart
│   │   ├── ai_agent_service.dart
│   │   ├── voice_service.dart
│   │   ├── notification_service.dart
│   │   └── workspace_integration_service.dart
│   ├── firebase_options.dart
│   └── main.dart
└── pubspec.yaml
```

---

## 2. Firebase Integration Instructions

1. **Firebase Project**: `inlaid-truck-6jkjx`
2. **Named Firestore Database ID**: `ai-studio-e92867c0-4051-40be-a935-e931b23ff91a`
3. **Enable Sign-in Providers in Firebase Console**:
   - Open **Authentication -> Sign-in method**
   - Ensure **Google** is enabled
   - Enable **Email/Password** (since Phase 1 includes Email/Password registration and login)
4. **Register Android App & Generate `google-services.json`**:
   - Add an Android app in Firebase Console with package name `com.personalai.agent`
   - Add your debug and release **SHA-1** and **SHA-256** fingerprints (`./gradlew signingReport` inside `flutter_app/android`) so Google Sign-In works on Android
   - Download `google-services.json` into `flutter_app/android/app/google-services.json`
   - Run `flutterfire configure --project=inlaid-truck-6jkjx` inside `flutter_app/` to populate Android `apiKey` and `appId` in `lib/firebase_options.dart` (keep `firestoreDatabaseId = 'ai-studio-e92867c0-4051-40be-a935-e931b23ff91a'`)
5. **Deploy Firestore Security Rules & Composite Indexes**:
   - Deploy `../firestore.rules` to your Firebase project
   - Create Firestore composite indexes requested by `where('userId', '==', uid).orderBy(...)` queries (Firestore logs the direct one-click index creation URL on first query)

---

## 3. Working Android APK Build Procedure

Prerequisites: Flutter SDK (`>= 3.24`), Android Studio / Android SDK 35, JDK 17.

```bash
# 1. Enter the Flutter project directory
cd flutter_app

# 2. Fetch Dart/Flutter packages
flutter pub get

# 3. Verify static analysis
flutter analyze

# 4. Build debug APK for quick device testing
flutter build apk --debug

# 5. Build optimized release APKs (per ABI for smaller download size)
flutter build apk --release --split-per-abi
# Output:
# build/app/outputs/flutter-apk/app-arm64-v8a-release.apk
# build/app/outputs/flutter-apk/app-armeabi-v7a-release.apk

# 6. Install onto a connected Android device via ADB
adb install build/app/outputs/flutter-apk/app-arm64-v8a-release.apk
```

For Play Store distribution, generate an upload keystore (`keytool -genkey -v ...`), place `key.properties` in `android/` (gitignored), and update `signingConfig` in `android/app/build.gradle.kts`, then run `flutter build appbundle --release`.

---

## 4. Phase 2 Development Roadmap

1. **Gemini API & Function Calling**: Implement `GeminiAiAgentService` calling a secure Cloud Run / Express `/api/agent` endpoint (keep `GEMINI_API_KEY` server-side—never in APK source) using tool schemas declared in `AiAgentService.registeredToolNames`.
2. **Voice Recognition & TTS**: Implement `VoiceService` using `speech_to_text` and `flutter_tts` configured with `bn_BD` and `en_US` locales.
3. **Android Notifications & Background Scheduling**: Implement `NotificationService` with `flutter_local_notifications` + `timezone` and register periodic sync jobs with `workmanager`.
4. **Gmail & Google Calendar Integration**: Implement `WorkspaceIntegrationService` with `google_sign_in` incremental scopes (`gmail.readonly`, `calendar.events`) and autonomous multi-step workflows.
