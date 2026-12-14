export type PermissionCheckState = 'granted' | 'prompt' | 'denied' | 'unsupported';

export interface AppPermissionSnapshot {
  microphone: PermissionCheckState;
  camera: PermissionCheckState;
  notifications: PermissionCheckState;
  location: PermissionCheckState;
}

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

async function queryBrowserPermission(
  name: 'microphone' | 'camera' | 'geolocation',
): Promise<PermissionCheckState> {
  if (typeof navigator === 'undefined' || !navigator.permissions?.query) {
    if (name === 'geolocation') {
      return typeof navigator?.geolocation?.getCurrentPosition === 'function'
        ? 'prompt'
        : 'unsupported';
    }
    return typeof navigator?.mediaDevices?.getUserMedia === 'function' ? 'prompt' : 'unsupported';
  }
  try {
    const res = await navigator.permissions.query({ name: name as PermissionName });
    return res.state as PermissionCheckState;
  } catch {
    if (name === 'geolocation') {
      return typeof navigator?.geolocation?.getCurrentPosition === 'function'
        ? 'prompt'
        : 'unsupported';
    }
    return typeof navigator?.mediaDevices?.getUserMedia === 'function' ? 'prompt' : 'unsupported';
  }
}

export async function getBrowserPermissionsSnapshot(): Promise<AppPermissionSnapshot> {
  const [microphone, camera, location] = await Promise.all([
    queryBrowserPermission('microphone'),
    queryBrowserPermission('camera'),
    queryBrowserPermission('geolocation'),
  ]);

  let notifications: PermissionCheckState = 'unsupported';
  if (typeof window !== 'undefined' && 'Notification' in window) {
    notifications =
      Notification.permission === 'default'
        ? 'prompt'
        : (Notification.permission as PermissionCheckState);
  }

  return { microphone, camera, notifications, location };
}

export async function requestMicrophonePermission(): Promise<PermissionCheckState> {
  if (typeof navigator?.mediaDevices?.getUserMedia !== 'function') return 'unsupported';
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((t) => t.stop());
    return 'granted';
  } catch {
    return await queryBrowserPermission('microphone');
  }
}

export async function requestCameraPermission(): Promise<PermissionCheckState> {
  if (typeof navigator?.mediaDevices?.getUserMedia !== 'function') return 'unsupported';
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    stream.getTracks().forEach((t) => t.stop());
    return 'granted';
  } catch {
    return await queryBrowserPermission('camera');
  }
}

export async function requestNotificationPermission(): Promise<PermissionCheckState> {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  try {
    const res = await Notification.requestPermission();
    return res === 'default' ? 'prompt' : (res as PermissionCheckState);
  } catch {
    return 'denied';
  }
}

export async function requestLocationPermission(): Promise<PermissionCheckState> {
  if (typeof navigator?.geolocation?.getCurrentPosition !== 'function') return 'unsupported';
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      () => resolve('granted'),
      () => {
        void queryBrowserPermission('geolocation').then(resolve);
      },
      { timeout: 4500, maximumAge: 60000 },
    );
  });
}

export async function requestAllWebPermissions(): Promise<AppPermissionSnapshot> {
  await requestMicrophonePermission();
  await requestCameraPermission();
  await requestNotificationPermission();
  await requestLocationPermission();
  return getBrowserPermissionsSnapshot();
}
