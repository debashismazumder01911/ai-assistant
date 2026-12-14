import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:provider/provider.dart';
import 'core/theme/app_theme.dart';
import 'firebase_options.dart';
import 'logic/app_state_provider.dart';
import 'presentation/screens/auth_screen.dart';
import 'presentation/screens/main_shell.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Firebase.initializeApp(
    options: DefaultFirebaseOptions.currentPlatform,
  );
  runApp(const PersonalAiAgentApp());
}

class PersonalAiAgentApp extends StatelessWidget {
  const PersonalAiAgentApp({super.key});

  @override
  Widget build(BuildContext context) {
    return ChangeNotifierProvider(
      create: (_) => AppStateProvider(),
      child: Consumer<AppStateProvider>(
        builder: (context, app, _) {
          return MaterialApp(
            title: 'Personal AI Agent',
            debugShowCheckedModeBanner: false,
            theme: AppTheme.light(app.language),
            darkTheme: AppTheme.dark(app.language),
            themeMode: app.themeMode,
            locale: Locale(app.language),
            supportedLocales: const [
              Locale('en'),
              Locale('bn'),
            ],
            localizationsDelegates: const [
              GlobalMaterialLocalizations.delegate,
              GlobalWidgetsLocalizations.delegate,
              GlobalCupertinoLocalizations.delegate,
            ],
            home: (app.user != null && app.isEmailVerified)
                ? const MainShell()
                : const AuthScreen(),
          );
        },
      ),
    );
  }
}
