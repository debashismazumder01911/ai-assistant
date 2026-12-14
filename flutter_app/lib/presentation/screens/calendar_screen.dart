import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/l10n/app_strings.dart';
import '../../logic/app_state_provider.dart';

class CalendarScreen extends StatelessWidget {
  const CalendarScreen({super.key});

  Future<void> _showAddEventDialog(BuildContext context, AppStateProvider app, AppStrings strings) async {
    final titleCtrl = TextEditingController();
    final locationCtrl = TextEditingController();

    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(strings.addEvent),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(controller: titleCtrl, decoration: const InputDecoration(labelText: 'Event Title')),
            const SizedBox(height: 10),
            TextField(controller: locationCtrl, decoration: const InputDecoration(labelText: 'Location')),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          FilledButton(
            onPressed: () async {
              if (titleCtrl.text.trim().isEmpty) return;
              final now = DateTime.now();
              await app.addCalendarEvent(
                titleCtrl.text,
                '',
                now.toIso8601String(),
                now.add(const Duration(hours: 1)).toIso8601String(),
                locationCtrl.text,
              );
              if (ctx.mounted) Navigator.pop(ctx);
            },
            child: const Text('Save'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final app = context.watch<AppStateProvider>();
    final strings = AppStrings(app.language);

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(strings.navCalendar, style: Theme.of(context).textTheme.headlineMedium),
            FilledButton(
              onPressed: () => _showAddEventDialog(context, app, strings),
              child: Text(strings.addEvent),
            ),
          ],
        ),
        const SizedBox(height: 16),
        if (app.calendarEvents.isEmpty)
          Card(child: Padding(padding: const EdgeInsets.all(16), child: Text(strings.emptyEvents)))
        else
          ...app.calendarEvents.map(
            (e) => Card(
              margin: const EdgeInsets.only(bottom: 10),
              child: ListTile(
                leading: const Icon(Icons.event_rounded),
                title: Text(e.title),
                subtitle: Text('${e.startTime} · ${e.location.isEmpty ? e.status : e.location}'),
              ),
            ),
          ),
      ],
    );
  }
}
