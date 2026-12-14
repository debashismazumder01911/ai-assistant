import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/l10n/app_strings.dart';
import '../../logic/app_state_provider.dart';

class TasksScreen extends StatelessWidget {
  const TasksScreen({super.key});

  Future<void> _showAddTaskDialog(BuildContext context, AppStateProvider app, AppStrings strings) async {
    final titleCtrl = TextEditingController();
    final descCtrl = TextEditingController();
    String priority = 'medium';

    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(strings.addTask),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(controller: titleCtrl, decoration: const InputDecoration(labelText: 'Title')),
            const SizedBox(height: 10),
            TextField(controller: descCtrl, decoration: const InputDecoration(labelText: 'Description')),
            const SizedBox(height: 10),
            DropdownButtonFormField<String>(
              initialValue: priority,
              items: const [
                DropdownMenuItem(value: 'low', child: Text('Low')),
                DropdownMenuItem(value: 'medium', child: Text('Medium')),
                DropdownMenuItem(value: 'high', child: Text('High')),
                DropdownMenuItem(value: 'urgent', child: Text('Urgent')),
              ],
              onChanged: (v) => priority = v ?? 'medium',
            ),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          FilledButton(
            onPressed: () async {
              if (titleCtrl.text.trim().isEmpty) return;
              await app.addTask(
                titleCtrl.text,
                descCtrl.text,
                priority,
                DateTime.now().toIso8601String(),
                'Personal',
              );
              if (ctx.mounted) Navigator.pop(ctx);
            },
            child: const Text('Save'),
          ),
        ],
      ),
    );
  }

  Future<void> _showAddReminderDialog(BuildContext context, AppStateProvider app, AppStrings strings) async {
    final titleCtrl = TextEditingController();
    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(strings.addReminder),
        content: TextField(controller: titleCtrl, decoration: const InputDecoration(labelText: 'Reminder')),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          FilledButton(
            onPressed: () async {
              if (titleCtrl.text.trim().isEmpty) return;
              await app.addReminder(
                titleCtrl.text,
                DateTime.now().add(const Duration(hours: 1)).toIso8601String(),
                'none',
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
            Text(strings.navTasks, style: Theme.of(context).textTheme.headlineMedium),
            Row(
              children: [
                OutlinedButton(
                  onPressed: () => _showAddReminderDialog(context, app, strings),
                  child: Text(strings.addReminder),
                ),
                const SizedBox(width: 8),
                FilledButton(
                  onPressed: () => _showAddTaskDialog(context, app, strings),
                  child: Text(strings.addTask),
                ),
              ],
            ),
          ],
        ),
        const SizedBox(height: 16),
        if (app.tasks.isEmpty)
          Card(child: Padding(padding: const EdgeInsets.all(16), child: Text(strings.emptyTasks)))
        else
          ...app.tasks.map(
            (t) => Card(
              margin: const EdgeInsets.only(bottom: 10),
              child: CheckboxListTile(
                value: t.status == 'completed',
                onChanged: (_) => app.toggleTaskCompleted(t),
                title: Text(t.title),
                subtitle: Text('${t.priority} · ${t.category}'),
              ),
            ),
          ),
        const SizedBox(height: 20),
        Text(strings.upcomingReminders, style: Theme.of(context).textTheme.titleMedium),
        const SizedBox(height: 8),
        if (app.reminders.isEmpty)
          Card(child: Padding(padding: const EdgeInsets.all(16), child: Text(strings.emptyReminders)))
        else
          ...app.reminders.map(
            (r) => Card(
              margin: const EdgeInsets.only(bottom: 8),
              child: ListTile(
                leading: const Icon(Icons.alarm_rounded),
                title: Text(r.title),
                subtitle: Text('${r.remindAt} · ${r.repeatInterval}'),
              ),
            ),
          ),
      ],
    );
  }
}
