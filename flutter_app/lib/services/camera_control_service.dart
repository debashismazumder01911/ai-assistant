import 'package:camera/camera.dart';

class CameraControlService {
  CameraController? _controller;
  List<CameraDescription> _cameras = [];
  CameraLensDirection _currentDirection = CameraLensDirection.back;

  CameraController? get controller => _controller;
  CameraLensDirection get currentDirection => _currentDirection;
  bool get isInitialized => _controller?.value.isInitialized ?? false;

  Future<void> openCamera({CameraLensDirection direction = CameraLensDirection.back}) async {
    if (_cameras.isEmpty) {
      _cameras = await availableCameras();
    }
    if (_cameras.isEmpty) return;

    final target = _cameras.firstWhere(
      (c) => c.lensDirection == direction,
      orElse: () => _cameras.first,
    );

    await closeCamera();
    _currentDirection = target.lensDirection;
    final nextController = CameraController(
      target,
      ResolutionPreset.high,
      enableAudio: false,
    );
    await nextController.initialize();
    _controller = nextController;
  }

  Future<void> switchCamera() async {
    final next = _currentDirection == CameraLensDirection.front
        ? CameraLensDirection.back
        : CameraLensDirection.front;
    await openCamera(direction: next);
  }

  Future<XFile?> capturePhoto() async {
    final ctrl = _controller;
    if (ctrl == null || !ctrl.value.isInitialized || ctrl.value.isTakingPicture) {
      return null;
    }
    return ctrl.takePicture();
  }

  Future<void> closeCamera() async {
    final prev = _controller;
    _controller = null;
    if (prev != null) {
      await prev.dispose();
    }
  }
}
