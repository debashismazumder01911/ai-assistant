import 'dart:convert';
import 'dart:io';
import 'package:url_launcher/url_launcher.dart';

class YouTubeService {
  static Future<String?> resolveTopVideoId(String query) async {
    final trimmed = query.trim();
    if (trimmed.isEmpty) return null;

    final client = HttpClient()..connectionTimeout = const Duration(seconds: 4);
    try {
      final uri = Uri.https('www.youtube.com', '/results', {'search_query': trimmed});
      final req = await client.getUrl(uri);
      req.headers.set(
        HttpHeaders.userAgentHeader,
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      );
      final res = await req.close().timeout(const Duration(seconds: 4));
      if (res.statusCode != 200) return null;
      final body = await res.transform(utf8.decoder).join();
      final match =
          RegExp(r'"videoRenderer":\{"videoId":"([a-zA-Z0-9_-]{11})"').firstMatch(body) ??
          RegExp(r'"compactVideoRenderer":\{"videoId":"([a-zA-Z0-9_-]{11})"').firstMatch(body) ??
          RegExp(r'"videoWithContextRenderer":\{"videoId":"([a-zA-Z0-9_-]{11})"').firstMatch(body) ??
          RegExp(r'"videoId":"([a-zA-Z0-9_-]{11})"').firstMatch(body);
      return match?.group(1);
    } catch (_) {
      return null;
    } finally {
      client.close(force: true);
    }
  }

  static Future<bool> openYouTube({String query = '', String? videoId}) async {
    var targetId = videoId;
    if ((targetId == null || !RegExp(r'^[a-zA-Z0-9_-]{11}$').hasMatch(targetId)) &&
        query.trim().isNotEmpty) {
      targetId = await resolveTopVideoId(query);
    }

    if (targetId != null && RegExp(r'^[a-zA-Z0-9_-]{11}$').hasMatch(targetId)) {
      final nativeWatch = Uri.parse('vnd.youtube://watch?v=$targetId');
      if (await canLaunchUrl(nativeWatch)) {
        return launchUrl(nativeWatch, mode: LaunchMode.externalApplication);
      }
      final webWatch = Uri.parse('https://www.youtube.com/watch?v=$targetId');
      if (await canLaunchUrl(webWatch)) {
        return launchUrl(webWatch, mode: LaunchMode.externalApplication);
      }
    }

    final trimmed = query.trim();
    final encoded = Uri.encodeComponent(trimmed);

    final nativeUri = Uri.parse(
      trimmed.isEmpty ? 'vnd.youtube://' : 'vnd.youtube://results?search_query=$encoded',
    );
    if (await canLaunchUrl(nativeUri)) {
      return launchUrl(nativeUri, mode: LaunchMode.externalApplication);
    }

    final webUri = Uri.parse(
      trimmed.isEmpty
          ? 'https://www.youtube.com'
          : 'https://www.youtube.com/results?search_query=$encoded',
    );
    if (await canLaunchUrl(webUri)) {
      return launchUrl(webUri, mode: LaunchMode.externalApplication);
    }
    return false;
  }
}
