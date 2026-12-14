import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/l10n/app_strings.dart';
import '../../logic/app_state_provider.dart';

class MemoryScreen extends StatelessWidget {
  const MemoryScreen({super.key});

  Future<void> _showAddMemoryDialog(BuildContext context, AppStateProvider app, AppStrings strings) async {
    final titleCtrl = TextEditingController();
    final contentCtrl = TextEditingController();

    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(strings.addMemory),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(controller: titleCtrl, decoration: const InputDecoration(labelText: 'Memory Title')),
            const SizedBox(height: 10),
            TextField(controller: contentCtrl, maxLines: 3, decoration: const InputDecoration(labelText: 'Details')),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          FilledButton(
            onPressed: () async {
              if (titleCtrl.text.trim().isEmpty || contentCtrl.text.trim().isEmpty) return;
              await app.addMemory(titleCtrl.text, contentCtrl.text, 'preference', 'medium');
              if (ctx.mounted) Navigator.pop(ctx);
            },
            child: const Text('Save'),
          ),
        ],
      ),
    );
  }

  Future<void> _showAddNoteDialog(BuildContext context, AppStateProvider app, AppStrings strings) async {
    final titleCtrl = TextEditingController();
    final bodyCtrl = TextEditingController();

    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(strings.addNote),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(controller: titleCtrl, decoration: const InputDecoration(labelText: 'Note Title')),
            const SizedBox(height: 10),
            TextField(controller: bodyCtrl, maxLines: 4, decoration: const InputDecoration(labelText: 'Body')),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          FilledButton(
            onPressed: () async {
              if (titleCtrl.text.trim().isEmpty) return;
              await app.addNote(titleCtrl.text, bodyCtrl.text, ['personal']);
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
            Text(strings.navMemory, style: Theme.of(context).textTheme.headlineMedium),
            Row(
              children: [
                OutlinedButton(
                  onPressed: () => _showAddNoteDialog(context, app, strings),
                  child: Text(strings.addNote),
                ),
                const SizedBox(width: 8),
                FilledButton(
                  onPressed: () => _showAddMemoryDialog(context, app, strings),
                  child: Text(strings.addMemory),
                ),
              ],
            ),
          ],
        ),
        const SizedBox(height: 16),
        if (app.memories.isEmpty)
          Card(child: Padding(padding: const EdgeInsets.all(16), child: Text(strings.emptyMemories)))
        else
          ...app.memories.map(
            (m) => Card(
              margin: const EdgeInsets.only(bottom: 10),
              child: ListTile(
                title: Text(m.title),
                subtitle: Text('${m.content}\n${m.category} · ${m.importance}'),
                isThreeLine: true,
              ),
            ),
          ),
        const SizedBox(height: 20),
        Text('Notes', style: Theme.of(context).textTheme.titleMedium),
        const SizedBox(height: 8),
        if (app.notes.isEmpty)
          Card(child: Padding(padding: const EdgeInsets.all(16), child: Text(strings.emptyNotes)))
        else
          ...app.notes.map(
            (n) => Card(
              margin: const EdgeInsets.only(bottom: 8),
              child: ListTile(
                title: Text(n.title),
                subtitle: Text(n.body, maxLines: 2, overflow: TextOverflow.ellipsis),
              ),
            ),
          ),
      ],
    );
  }
}
