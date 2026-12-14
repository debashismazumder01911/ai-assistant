import 'package:url_launcher/url_launcher.dart';
import '../data/models/app_models.dart';

class WhatsAppService {
  static const Map<String, String> _bnDigits = {
    '০': '0',
    '১': '1',
    '২': '2',
    '৩': '3',
    '৪': '4',
    '৫': '5',
    '৬': '6',
    '৭': '7',
    '৮': '8',
    '৯': '9',
  };

  static String normalizePhone(String raw) {
    final ascii = raw.split('').map((c) => _bnDigits[c] ?? c).join();
    final match = RegExp(r'(\+?\d[\d\s\-()]{6,20}\d)').firstMatch(ascii);
    final candidate = match?.group(1) ?? ascii;
    var digits = candidate.replaceAll(RegExp(r'\D'), '');
    if (digits.startsWith('00') && digits.length > 10) {
      digits = digits.substring(2);
    }
    if ((digits.startsWith('01') || digits.startsWith('0')) && digits.length == 11) {
      digits = '88$digits';
    }
    return digits;
  }

  static String? findPhoneFromMemories(String target, List<MemoryItemModel> memories) {
    final direct = normalizePhone(target);
    if (direct.length >= 8 && direct.length <= 15) return direct;

    final needle = target.trim().toLowerCase();
    if (needle.isEmpty) return null;

    final ordered = [
      ...memories.where((m) => m.category == 'contact'),
      ...memories.where((m) => m.category != 'contact'),
    ];
    for (final mem in ordered) {
      final t = mem.title.toLowerCase();
      final c = mem.content.toLowerCase();
      if (t == needle || t.contains(needle) || needle.contains(t) || c.contains(needle)) {
        final phone = normalizePhone(mem.content);
        if (phone.length >= 8 && phone.length <= 15) return phone;
      }
    }
    return null;
  }

  static Future<bool> openWhatsApp(String phoneDigits) async {
    final clean = phoneDigits.replaceAll(RegExp(r'\D'), '');
    if (clean.length < 8) return false;

    final nativeUri = Uri.parse('whatsapp://send?phone=$clean');
    if (await canLaunchUrl(nativeUri)) {
      return launchUrl(nativeUri, mode: LaunchMode.externalApplication);
    }
    final webUri = Uri.parse('https://wa.me/$clean');
    if (await canLaunchUrl(webUri)) {
      return launchUrl(webUri, mode: LaunchMode.externalApplication);
    }
    return false;
  }
}
