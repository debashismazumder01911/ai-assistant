import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/l10n/app_strings.dart';
import '../../logic/app_state_provider.dart';
import '../../services/permissions_service.dart';

class SettingsScreen extends StatelessWidget {
  const SettingsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final app = context.watch<AppStateProvider>();
    final strings = AppStrings(app.language);

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Text(strings.navSettings, style: Theme.of(context).textTheme.headlineMedium),
        const SizedBox(height: 16),
        Card(
          child: ListTile(
            leading: const CircleAvatar(child: Icon(Icons.person_rounded)),
            title: Text(app.profile?.displayName ?? app.user?.displayName ?? 'User'),
            subtitle: Text(app.user?.email ?? ''),
          ),
        ),
        const SizedBox(height: 12),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(strings.languageLabel, style: Theme.of(context).textTheme.titleMedium),
                const SizedBox(height: 10),
                SegmentedButton<String>(
                  segments: const [
                    ButtonSegment(value: 'en', label: Text('English')),
                    ButtonSegment(value: 'bn', label: Text('বাংলা (Bengali)')),
                  ],
                  selected: {app.language},
                  onSelectionChanged: (sel) => app.setLanguage(sel.first),
                ),
                const SizedBox(height: 18),
                Text(strings.themeLabel, style: Theme.of(context).textTheme.titleMedium),
                const SizedBox(height: 10),
                SegmentedButton<ThemeMode>(
                  segments: [
                    ButtonSegment(value: ThemeMode.light, label: Text(strings.lightMode)),
                    ButtonSegment(value: ThemeMode.dark, label: Text(strings.darkMode)),
                  ],
                  selected: {app.themeMode == ThemeMode.light ? ThemeMode.light : ThemeMode.dark},
                  onSelectionChanged: (sel) => app.setThemeMode(sel.first),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  app.language == 'bn' ? 'অ্যাপ পারমিশন' : 'App Permissions',
                  style: Theme.of(context).textTheme.titleMedium,
                ),
                const SizedBox(height: 6),
                Text(
                  app.language == 'bn'
                      ? 'মাইক্রোফোন, কন্টাক্ট, ফোন কল, ক্যামেরা, লোকেশন, মিডিয়া, নোটিফিকেশন ও মোবাইলের সব অ্যাপ চালানোর পারমিশন চালু করুন।'
                      : 'Allow Microphone, Contacts, Phone, Camera, Location, Media, Notifications & All Mobile App Access.',
                ),
                const SizedBox(height: 12),
                Wrap(
                  spacing: 10,
                  runSpacing: 8,
                  children: [
                    FilledButton.icon(
                      onPressed: () async {
                        await PermissionsService.requestAllAssistantPermissions();
                        if (context.mounted) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(
                              content: Text(
                                app.language == 'bn'
                                    ? 'সব প্রয়োজনীয় পারমিশন অনুরোধ সম্পন্ন হয়েছে।'
                                    : 'All assistant permissions requested.',
                              ),
                            ),
                          );
                        }
                      },
                      icon: const Icon(Icons.verified_user_rounded),
                      label: Text(app.language == 'bn' ? 'সকল পারমিশন Allow করুন' : 'Allow All Permissions'),
                    ),
                    OutlinedButton.icon(
                      onPressed: () => PermissionsService.openSystemAppSettings(),
                      icon: const Icon(Icons.settings_applications_rounded),
                      label: Text(app.language == 'bn' ? 'সিস্টেম পারমিশন সেটিংস' : 'System App Settings'),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(strings.phase2Modules, style: Theme.of(context).textTheme.titleMedium),
                const SizedBox(height: 8),
                const Text('Gemini Live & Function Calling · WhatsApp · YouTube · Voice STT/TTS · Gmail · Calendar'),
              ],
            ),
          ),
        ),
        const SizedBox(height: 20),
        FilledButton.icon(
          onPressed: app.signOut,
          icon: const Icon(Icons.logout_rounded),
          label: Text(strings.signOut),
        ),
      ],
    );
  }
}
