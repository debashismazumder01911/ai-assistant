import 'package:url_launcher/url_launcher.dart';

class FacebookService {
  static Future<bool> openFacebook({String query = ''}) async {
    final trimmed = query.trim();
    final webUri = Uri.parse(
      trimmed.isEmpty
          ? 'https://www.facebook.com'
          : 'https://www.facebook.com/search/top?q=${Uri.encodeComponent(trimmed)}',
    );
    final nativeUri = Uri.parse(
      trimmed.isEmpty
          ? 'fb://feed/'
          : 'fb://facewebmodal/f?href=${Uri.encodeComponent(webUri.toString())}',
    );

    if (await canLaunchUrl(nativeUri)) {
      return launchUrl(nativeUri, mode: LaunchMode.externalApplication);
    }
    if (await canLaunchUrl(webUri)) {
      return launchUrl(webUri, mode: LaunchMode.externalApplication);
    }
    return false;
  }
}
