import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, Download, RefreshCw, Sparkles, Trash2, X } from 'lucide-react';
import type { LanguageCode } from '../types';

export type CameraFacingMode = 'user' | 'environment';

export interface CameraControllerState {
  isOpen: boolean;
  facingMode: CameraFacingMode;
  captureNonce: number;
  pendingAutoCapture: boolean;
}

export interface CapturedPhotoItem {
  id: string;
  dataUrl: string;
  facingMode: CameraFacingMode;
  capturedAt: string;
}

interface CameraCapturePanelProps {
  language: LanguageCode;
  state: CameraControllerState;
  isLiveVoiceActive?: boolean;
  onStreamVideoFrame?: (base64Jpeg: string) => void;
  onAskWithPhoto?: (dataUrl: string) => void;
  onSwitchLens: (next: CameraFacingMode) => void;
  onRequestCapture: () => void;
  onClearAutoCapture: () => void;
  onCloseCamera: () => void;
  onPhotoCaptured?: (facingMode: CameraFacingMode) => void;
}

export function CameraCapturePanel({
  language,
  state,
  isLiveVoiceActive = false,
  onStreamVideoFrame,
  onAskWithPhoto,
  onSwitchLens,
  onRequestCapture,
  onClearAutoCapture,
  onCloseCamera,
  onPhotoCaptured,
}: CameraCapturePanelProps) {
  const isBn = language === 'bn';
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const lastCaptureNonceRef = useRef(0);
  const autoCaptureTimerRef = useRef<number | null>(null);

  const [streamReady, setStreamReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [flashActive, setFlashActive] = useState(false);
  const [photos, setPhotos] = useState<CapturedPhotoItem[]>([]);

  const stopStream = useCallback(() => {
    if (autoCaptureTimerRef.current !== null) {
      window.clearTimeout(autoCaptureTimerRef.current);
      autoCaptureTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setStreamReady(false);
  }, []);

  const captureFrameNow = useCallback(() => {
    const video = videoRef.current;
    if (!video || video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
      return false;
    }

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;

    if (state.facingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    const nowLabel = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

    setPhotos((prev) => [
      {
        id: `${Date.now()}`,
        dataUrl,
        facingMode: state.facingMode,
        capturedAt: nowLabel,
      },
      ...prev.slice(0, 7),
    ]);

    setFlashActive(true);
    window.setTimeout(() => setFlashActive(false), 160);
    onPhotoCaptured?.(state.facingMode);
    return true;
  }, [onPhotoCaptured, state.facingMode]);

  useEffect(() => {
    if (!state.isOpen) {
      stopStream();
      setCameraError(null);
      return;
    }

    let cancelled = false;
    setCameraError(null);
    setStreamReady(false);

    const openCameraStream = async () => {
      stopStream();

      if (typeof navigator?.mediaDevices?.getUserMedia !== 'function') {
        setCameraError(
          isBn
            ? 'এই ব্রাউজারে ক্যামেরা সাপোর্ট নেই।'
            : 'Camera access is not supported in this browser.',
        );
        return;
      }

      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { exact: state.facingMode },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
            audio: false,
          });
        } catch {
          // Fallback to ideal constraint on single-camera laptops/devices
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: state.facingMode },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
            audio: false,
          });
        }

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
      } catch (err) {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : String(err);
          setCameraError(
            isBn
              ? `ক্যামেরা চালু করা যায়নি (${msg})। অনুগ্রহ করে ক্যামেরা পারমিশন Allow করুন।`
              : `Could not open camera (${msg}). Please allow camera permission.`,
          );
        }
      }
    };

    void openCameraStream();

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [isBn, state.facingMode, state.isOpen, stopStream]);

  useEffect(() => {
    if (!state.isOpen || !streamReady) return;

    if (state.pendingAutoCapture) {
      autoCaptureTimerRef.current = window.setTimeout(() => {
        captureFrameNow();
        onClearAutoCapture();
      }, 380);
      return () => {
        if (autoCaptureTimerRef.current !== null) {
          window.clearTimeout(autoCaptureTimerRef.current);
          autoCaptureTimerRef.current = null;
        }
      };
    }
  }, [captureFrameNow, onClearAutoCapture, state.isOpen, state.pendingAutoCapture, streamReady]);

  useEffect(() => {
    if (state.captureNonce > 0 && state.captureNonce !== lastCaptureNonceRef.current) {
      if (state.isOpen && streamReady) {
        lastCaptureNonceRef.current = state.captureNonce;
        captureFrameNow();
      }
    }
  }, [captureFrameNow, state.captureNonce, state.isOpen, streamReady]);

  useEffect(() => {
    if (!state.isOpen || !streamReady || !isLiveVoiceActive || !onStreamVideoFrame) {
      return;
    }
    const intervalId = window.setInterval(() => {
      const video = videoRef.current;
      if (!video || video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
        return;
      }
      const targetW = Math.min(640, video.videoWidth);
      const targetH = Math.round((video.videoHeight / video.videoWidth) * targetW);
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, targetW, targetH);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.68);
      const base64 = dataUrl.split(',')[1];
      if (base64) {
        onStreamVideoFrame(base64);
      }
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [isLiveVoiceActive, onStreamVideoFrame, state.isOpen, streamReady]);

  if (!state.isOpen && photos.length === 0) {
    return null;
  }

  const nextFacing: CameraFacingMode =
    state.facingMode === 'user' ? 'environment' : 'user';

  return (
    <section className="mb-6 rounded-3xl border border-blue-200 dark:border-[#1E2947] bg-white dark:bg-[#11182B] p-4 sm:p-5 space-y-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
            <Camera className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50 truncate">
              {state.isOpen
                ? state.facingMode === 'user'
                  ? isBn
                    ? 'সামনের ক্যামেরা (Front Camera)'
                    : 'Front Camera'
                  : isBn
                    ? 'পেছনের ক্যামেরা (Back Camera)'
                    : 'Back Camera'
                : isBn
                  ? 'ক্যাপচার করা ছবি'
                  : 'Captured Photos'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {state.isOpen
                ? isBn
                  ? 'ভয়েসে বলুন: "ক্যাপচার কর", "সামনের ক্যামেরা", "ব্যাক ক্যামেরা" বা "ক্যামেরা বন্ধ কর"'
                  : 'Say: "Capture photo", "Front camera", "Back camera", or "Close camera"'
                : isBn
                  ? 'ছবি ডাউনলোড করতে পারেন বা আবার ক্যামেরা চালু করতে বলুন'
                  : 'Download your photo or ask Jeni to reopen the camera'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (state.isOpen) {
              onCloseCamera();
            } else {
              setPhotos([]);
            }
          }}
          aria-label={isBn ? 'বন্ধ করুন' : 'Close'}
          className="p-2 rounded-xl border border-slate-200 dark:border-[#1E2947] text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {state.isOpen && (
        <div className="space-y-3">
          <div className="relative overflow-hidden rounded-2xl bg-slate-950 border border-slate-200 dark:border-[#1E2947] max-w-xl mx-auto">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              onLoadedData={() => setStreamReady(true)}
              onCanPlay={() => setStreamReady(true)}
              className={`w-full aspect-video object-cover ${
                state.facingMode === 'user' ? 'scale-x-[-1]' : ''
              }`}
            />
            {flashActive && (
              <div className="absolute inset-0 bg-white/85 pointer-events-none transition-opacity" />
            )}
            {!streamReady && !cameraError && (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-950/75 text-white text-xs">
                {isBn ? 'ক্যামেরা প্রস্তুত হচ্ছে...' : 'Starting camera...'}
              </div>
            )}
          </div>

          {cameraError && (
            <p className="text-xs text-rose-600 dark:text-rose-400 text-center">{cameraError}</p>
          )}

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => onSwitchLens(nextFacing)}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1E2947] bg-slate-50 dark:bg-[#17203A] text-slate-800 dark:text-slate-100 text-sm font-semibold inline-flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-[#1E2947] transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              <span>
                {nextFacing === 'user'
                  ? isBn
                    ? 'সামনের ক্যামেরা'
                    : 'Front Camera'
                  : isBn
                    ? 'পেছনের ক্যামেরা'
                    : 'Back Camera'}
              </span>
            </button>

            <button
              type="button"
              disabled={!streamReady}
              onClick={onRequestCapture}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors disabled:opacity-50"
            >
              <Camera className="w-4 h-4" />
              <span>{isBn ? 'ছবি তুলুন (Capture)' : 'Capture Photo'}</span>
            </button>
          </div>
        </div>
      )}

      {photos.length > 0 && (
        <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-[#1E2947]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              {isBn ? `ক্যাপচার করা ছবি (${photos.length})` : `Captured Photos (${photos.length})`}
            </p>
            <button
              type="button"
              onClick={() => setPhotos([])}
              className="text-xs text-rose-600 dark:text-rose-400 hover:underline inline-flex items-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isBn ? 'সব মুছুন' : 'Clear all'}</span>
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {photos.map((photo) => (
              <div
                key={photo.id}
                className="rounded-2xl overflow-hidden border border-slate-200 dark:border-[#1E2947] bg-slate-50 dark:bg-[#17203A]"
              >
                <img
                  src={photo.dataUrl}
                  alt={photo.facingMode === 'user' ? 'Front camera capture' : 'Back camera capture'}
                  className="w-full aspect-video object-cover"
                />
                <div className="p-2.5 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {photo.facingMode === 'user'
                      ? isBn
                        ? 'Front'
                        : 'Front'
                      : isBn
                        ? 'Back'
                        : 'Back'}{' '}
                    · {photo.capturedAt}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {onAskWithPhoto && (
                      <button
                        type="button"
                        onClick={() => onAskWithPhoto(photo.dataUrl)}
                        className="min-h-[32px] px-2.5 py-1 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{isBn ? 'বিশ্লেষণ' : 'Ask'}</span>
                      </button>
                    )}
                    <a
                      href={photo.dataUrl}
                      download={`jeni-${photo.facingMode}-${photo.id}.jpg`}
                      className="min-h-[32px] px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{isBn ? 'সেভ' : 'Save'}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        setPhotos((curr) => curr.filter((item) => item.id !== photo.id))
                      }
                      aria-label="Delete photo"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
