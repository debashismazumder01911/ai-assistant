import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/l10n/app_strings.dart';
import '../../core/theme/app_theme.dart';
import '../../logic/app_state_provider.dart';

class AuthScreen extends StatefulWidget {
  const AuthScreen({super.key});

  @override
  State<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends State<AuthScreen> {
  bool _isRegister = false;
  final _formKey = GlobalKey<FormState>();
  final _nameCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _passwordCtrl = TextEditingController();

  @override
  void dispose() {
    _nameCtrl.dispose();
    _emailCtrl.dispose();
    _passwordCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final app = context.watch<AppStateProvider>();
    final strings = AppStrings(app.language);
    final user = app.user;

    if (user != null && !app.isEmailVerified) {
      return Scaffold(
        body: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(24),
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 440),
                child: Card(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        const Icon(Icons.mark_email_read_outlined, size: 48, color: AppColors.primaryBlue),
                        const SizedBox(height: 16),
                        Text(strings.verifyEmailTitle, style: Theme.of(context).textTheme.titleLarge),
                        const SizedBox(height: 8),
                        Text('${user.email ?? ""}\n\n${strings.verifyEmailBody}'),
                        const SizedBox(height: 24),
                        FilledButton(
                          onPressed: app.isBusy ? null : app.refreshVerification,
                          child: Text(strings.refreshStatus),
                        ),
                        const SizedBox(height: 10),
                        OutlinedButton(
                          onPressed: app.isBusy ? null : app.resendVerification,
                          child: Text(strings.resendVerification),
                        ),
                        const SizedBox(height: 10),
                        TextButton(
                          onPressed: app.isBusy ? null : app.signOut,
                          child: Text(strings.signOut),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      );
    }

    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 440),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      SegmentedButton<String>(
                        segments: const [
                          ButtonSegment(value: 'en', label: Text('EN')),
                          ButtonSegment(value: 'bn', label: Text('বাংলা')),
                        ],
                        selected: {app.language},
                        onSelectionChanged: (sel) => app.setLanguage(sel.first),
                      ),
                      IconButton(
                        onPressed: () => app.setThemeMode(
                          app.themeMode == ThemeMode.dark ? ThemeMode.light : ThemeMode.dark,
                        ),
                        icon: Icon(app.themeMode == ThemeMode.dark ? Icons.light_mode : Icons.dark_mode),
                      ),
                    ],
                  ),
                  const SizedBox(height: 28),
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
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Icon(Icons.auto_awesome_mosaic_rounded, color: Colors.white, size: 36),
                        const SizedBox(height: 12),
                        Text(
                          strings.appTitle,
                          style: Theme.of(context).textTheme.headlineMedium?.copyWith(color: Colors.white),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          strings.assistantRole,
                          style: Theme.of(context).textTheme.bodyMedium?.copyWith(color: Colors.white70),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 24),
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(20),
                      child: Form(
                        key: _formKey,
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            SegmentedButton<bool>(
                              segments: [
                                ButtonSegment(value: false, label: Text(strings.signIn)),
                                ButtonSegment(value: true, label: Text(strings.createAccount)),
                              ],
                              selected: {_isRegister},
                              onSelectionChanged: (s) => setState(() => _isRegister = s.first),
                            ),
                            const SizedBox(height: 16),
                            if (_isRegister) ...[
                              TextFormField(
                                controller: _nameCtrl,
                                decoration: InputDecoration(labelText: strings.fullNameLabel),
                                validator: (v) => (v == null || v.trim().isEmpty) ? 'Required' : null,
                              ),
                              const SizedBox(height: 12),
                            ],
                            TextFormField(
                              controller: _emailCtrl,
                              keyboardType: TextInputType.emailAddress,
                              decoration: InputDecoration(labelText: strings.emailLabel),
                              validator: (v) => (v == null || !v.contains('@')) ? 'Valid email required' : null,
                            ),
                            const SizedBox(height: 12),
                            TextFormField(
                              controller: _passwordCtrl,
                              obscureText: true,
                              decoration: InputDecoration(labelText: strings.passwordLabel),
                              validator: (v) => (v == null || v.length < 6) ? 'Min 6 characters' : null,
                            ),
                            if (app.errorMessage != null) ...[
                              const SizedBox(height: 12),
                              Text(
                                app.errorMessage!,
                                style: const TextStyle(color: AppColors.danger, fontSize: 13),
                              ),
                            ],
                            const SizedBox(height: 18),
                            FilledButton(
                              onPressed: app.isBusy
                                  ? null
                                  : () {
                                      if (!_formKey.currentState!.validate()) return;
                                      if (_isRegister) {
                                        app.registerWithEmail(
                                          _nameCtrl.text,
                                          _emailCtrl.text,
                                          _passwordCtrl.text,
                                        );
                                      } else {
                                        app.signInWithEmail(_emailCtrl.text, _passwordCtrl.text);
                                      }
                                    },
                              child: Padding(
                                padding: const EdgeInsets.symmetric(vertical: 14),
                                child: Text(_isRegister ? strings.createAccount : strings.signIn),
                              ),
                            ),
                            const SizedBox(height: 12),
                            OutlinedButton.icon(
                              onPressed: app.isBusy ? null : app.signInWithGoogle,
                              icon: const Icon(Icons.login_rounded),
                              label: Padding(
                                padding: const EdgeInsets.symmetric(vertical: 12),
                                child: Text(strings.signInWithGoogle),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
