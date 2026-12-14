import 'package:firebase_core/firebase_core.dart' show FirebaseOptions;
import 'package:flutter/foundation.dart' show defaultTargetPlatform, TargetPlatform;

/// Firebase configuration for Personal AI Agent.
///
/// Project ID: inlaid-truck-6jkjx
/// Firestore Named Database ID: ai-studio-e92867c0-4051-40be-a935-e931b23ff91a
///
/// Before building the Android APK:
/// 1. Run `flutterfire configure --project=inlaid-truck-6jkjx` in `/flutter_app`
///    OR register your Android app (`com.personalai.agent`) in Firebase Console
///    and place `google-services.json` inside `android/app/google-services.json`.
/// 2. Replace `androidApiKey` and `androidAppId` below if not using `flutterfire configure`.
class DefaultFirebaseOptions {
  static const String firestoreDatabaseId =
      'ai-studio-e92867c0-4051-40be-a935-e931b23ff91a';

  static FirebaseOptions get currentPlatform {
    switch (defaultTargetPlatform) {
      case TargetPlatform.android:
        return android;
      default:
        return android;
    }
  }

  static const FirebaseOptions android = FirebaseOptions(
    apiKey: String.fromEnvironment(
      'FIREBASE_ANDROID_API_KEY',
      defaultValue: 'REPLACE_WITH_FLUTTERFIRE_CONFIGURE',
    ),
    appId: String.fromEnvironment(
      'FIREBASE_ANDROID_APP_ID',
      defaultValue: 'REPLACE_WITH_ANDROID_APP_ID',
    ),
    messagingSenderId: '137508846970',
    projectId: 'inlaid-truck-6jkjx',
    storageBucket: 'inlaid-truck-6jkjx.firebasestorage.app',
  );
}
