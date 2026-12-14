import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/l10n/app_strings.dart';
import '../../core/theme/app_theme.dart';
import '../../logic/app_state_provider.dart';

class HomeDashboardScreen extends StatefulWidget {
  const HomeDashboardScreen({super.key});

  @override
  State<HomeDashboardScreen> createState() => _HomeDashboardScreenState();
}

class _HomeDashboardScreenState extends State<HomeDashboardScreen> {
  final _commandCtrl = TextEditingController();
  bool _sending = false;

  @override
  void dispose() {
    _commandCtrl.dispose();
    super.dispose();
  }

  Future<void> _submitTextCommand(AppStateProvider app, AppStrings strings) async {
    final text = _commandCtrl.text.trim();
    if (text.isEmpty) return;
    setState(() => _sending = true);
    final receipt = await app.sendCommand(text, inputMode: 'text');
    if (mounted) {
      _commandCtrl.clear();
      setState(() => _sending = false);
      if (receipt != null) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(receipt.notice)));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final app = context.watch<AppStateProvider>();
    final strings = AppStrings(app.language);
    final userName = app.profile?.displayName ?? app.user?.displayName ?? 'User';
    final assistantName = app.profile?.assistantName ?? 'জেনি';

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
      children: [
        // 1. Welcome Header
        Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '${strings.welcomeBack}, $userName',
                    style: Theme.of(context).textTheme.headlineMedium,
                  ),
                  const SizedBox(height: 4),
                  Text(
                    app.user?.email ?? '',
                    style: Theme.of(context).textTheme.bodyMedium,
                  ),
                ],
              ),
            ),
            IconButton(
              tooltip: strings.themeLabel,
              onPressed: () => app.setThemeMode(
                app.themeMode == ThemeMode.dark ? ThemeMode.light : ThemeMode.dark,
              ),
              icon: Icon(app.themeMode == ThemeMode.dark ? Icons.light_mode : Icons.dark_mode),
            ),
          ],
        ),
        const SizedBox(height: 16),

        // 2. AI Assistant Profile
        Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            gradient: const LinearGradient(
              colors: [AppColors.primaryBlue, AppColors.primaryPurple],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
            borderRadius: BorderRadius.circular(24),
          ),
          child: Row(
            children: [
              Container(
                width: 56,
                height: 56,
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.16),
                  borderRadius: BorderRadius.circular(18),
                ),
                child: const Icon(Icons.hub_rounded, color: Colors.white, size: 30),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      assistantName,
                      style: Theme.of(context).textTheme.titleLarge?.copyWith(color: Colors.white),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      strings.assistantRole,
                      style: Theme.of(context).textTheme.bodyMedium?.copyWith(color: Colors.white70),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),

        // 3. Large Voice Command Button
        InkWell(
          borderRadius: BorderRadius.circular(22),
          onTap: () {
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(content: Text(strings.voicePhaseNotice)),
            );
          },
          child: Ink(
            padding: const EdgeInsets.symmetric(vertical: 20, horizontal: 20),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(22),
              color: Theme.of(context).colorScheme.surface,
              border: Border.all(color: AppColors.primaryBlue.withValues(alpha: 0.35), width: 1.5),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Container(
                  width: 48,
                  height: 48,
                  decoration: const BoxDecoration(
                    shape: BoxShape.circle,
                    gradient: LinearGradient(
                      colors: [AppColors.primaryBlue, AppColors.primaryPurple],
                    ),
                  ),
                  child: const Icon(Icons.mic_rounded, color: Colors.white, size: 26),
                ),
                const SizedBox(width: 14),
                Text(
                  strings.voiceCommandLabel,
                  style: Theme.of(context).textTheme.titleMedium,
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),

        // 4. Text Command Input & 5. Send Button
        Row(
          children: [
            Expanded(
              child: TextField(
                controller: _commandCtrl,
                textInputAction: TextInputAction.send,
                onSubmitted: (_) => _submitTextCommand(app, strings),
                decoration: InputDecoration(
                  hintText: strings.commandPlaceholder,
                  contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                ),
              ),
            ),
            const SizedBox(width: 10),
            FilledButton.icon(
              onPressed: _sending ? null : () => _submitTextCommand(app, strings),
              icon: const Icon(Icons.send_rounded, size: 18),
              label: Text(strings.send),
              style: FilledButton.styleFrom(
                padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 16),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
              ),
            ),
          ],
        ),
        const SizedBox(height: 22),

        // 10. Quick Access Cards
        Text(strings.quickAccess, style: Theme.of(context).textTheme.titleMedium),
        const SizedBox(height: 10),
        GridView.count(
          crossAxisCount: 2,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          mainAxisSpacing: 10,
          crossAxisSpacing: 10,
          childAspectRatio: 2.1,
          children: [
            _QuickCard(
              icon: Icons.chat_rounded,
              title: strings.navChat,
              subtitle: '${app.conversations.length}',
              onTap: () => app.setTabIndex(1),
            ),
            _QuickCard(
              icon: Icons.task_alt_rounded,
              title: strings.navTasks,
              subtitle: '${app.tasks.length}',
              onTap: () => app.setTabIndex(2),
            ),
            _QuickCard(
              icon: Icons.calendar_month_rounded,
              title: strings.navCalendar,
              subtitle: '${app.calendarEvents.length}',
              onTap: () => app.setTabIndex(3),
            ),
            _QuickCard(
              icon: Icons.psychology_rounded,
              title: strings.navMemory,
              subtitle: '${app.memories.length}',
              onTap: () => app.setTabIndex(4),
            ),
          ],
        ),
        const SizedBox(height: 22),

        // 6. Today's Tasks
        _SectionHeader(title: strings.todaysTasks, onSeeAll: () => app.setTabIndex(2)),
        const SizedBox(height: 8),
        if (app.tasks.isEmpty)
          _EmptyCard(message: strings.emptyTasks)
        else
          ...app.tasks.take(4).map(
                (t) => Card(
                  margin: const EdgeInsets.only(bottom: 8),
                  child: CheckboxListTile(
                    value: t.status == 'completed',
                    onChanged: (_) => app.toggleTaskCompleted(t),
                    title: Text(t.title),
                    subtitle: Text('${t.priority} · ${t.category}'),
                  ),
                ),
              ),
        const SizedBox(height: 18),

        // 7. Upcoming Reminders
        _SectionHeader(title: strings.upcomingReminders, onSeeAll: () => app.setTabIndex(2)),
        const SizedBox(height: 8),
        if (app.reminders.isEmpty)
          _EmptyCard(message: strings.emptyReminders)
        else
          ...app.reminders.take(4).map(
                (r) => Card(
                  margin: const EdgeInsets.only(bottom: 8),
                  child: ListTile(
                    leading: const Icon(Icons.notifications_active_outlined, color: AppColors.primaryPurple),
                    title: Text(r.title),
                    subtitle: Text('${r.remindAt} · ${r.repeatInterval}'),
                  ),
                ),
              ),
        const SizedBox(height: 18),

        // 8. Today's Schedule
        _SectionHeader(title: strings.todaysSchedule, onSeeAll: () => app.setTabIndex(3)),
        const SizedBox(height: 8),
        if (app.calendarEvents.isEmpty)
          _EmptyCard(message: strings.emptyEvents)
        else
          ...app.calendarEvents.take(4).map(
                (e) => Card(
                  margin: const EdgeInsets.only(bottom: 8),
                  child: ListTile(
                    leading: const Icon(Icons.event_note_rounded, color: AppColors.primaryBlue),
                    title: Text(e.title),
                    subtitle: Text('${e.startTime} · ${e.location}'),
                  ),
                ),
              ),
        const SizedBox(height: 18),

        // 9. Recent AI Activities
        Text(strings.recentActivities, style: Theme.of(context).textTheme.titleMedium),
        const SizedBox(height: 8),
        if (app.activityLogs.isEmpty)
          _EmptyCard(message: strings.emptyActivities)
        else
          ...app.activityLogs.take(5).map(
                (a) => Card(
                  margin: const EdgeInsets.only(bottom: 8),
                  child: ListTile(
                    leading: const Icon(Icons.history_rounded),
                    title: Text(a.action),
                    subtitle: Text(a.summary, maxLines: 2, overflow: TextOverflow.ellipsis),
                  ),
                ),
              ),
      ],
    );
  }
}

class _SectionHeader extends StatelessWidget {
  final String title;
  final VoidCallback onSeeAll;

  const _SectionHeader({required this.title, required this.onSeeAll});

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(title, style: Theme.of(context).textTheme.titleMedium),
        IconButton(onPressed: onSeeAll, icon: const Icon(Icons.arrow_forward_rounded, size: 18)),
      ],
    );
  }
}

class _EmptyCard extends StatelessWidget {
  final String message;
  const _EmptyCard({required this.message});

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Text(message, style: Theme.of(context).textTheme.bodyMedium),
      ),
    );
  }
}

class _QuickCard extends StatelessWidget {
  final IconData icon;
  final String title;
  final String subtitle;
  final VoidCallback onTap;

  const _QuickCard({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Card(
      child: InkWell(
        borderRadius: BorderRadius.circular(20),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
          child: Row(
            children: [
              Icon(icon, color: AppColors.primaryBlue),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(title, maxLines: 1, overflow: TextOverflow.ellipsis),
                    Text(subtitle, style: Theme.of(context).textTheme.labelMedium),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
