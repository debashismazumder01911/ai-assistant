import 'package:permission_handler/permission_handler.dart';

class PermissionsService {
  static Future<Map<Permission, PermissionStatus>> requestAllAssistantPermissions() async {
    return [
      Permission.microphone,
      Permission.camera,
      Permission.contacts,
      Permission.phone,
      Permission.locationWhenInUse,
      Permission.notification,
      Permission.photos,
      Permission.audio,
    ].request();
  }

  static Future<bool> hasCorePermissions() async {
    final mic = await Permission.microphone.isGranted;
    final contacts = await Permission.contacts.isGranted;
    final camera = await Permission.camera.isGranted;
    return mic && contacts && camera;
  }

  static Future<bool> openSystemAppSettings() async {
    return openAppSettings();
  }
}
