import { useCallback, useEffect, useRef, useState } from 'react';
import { transcribeAudioBlob, unlockAudioPlayback } from '../services/aiAssistantService';
import type { LanguageCode } from '../types';

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface UseVoiceCaptureOptions {
  language: LanguageCode;
  onTranscript: (text: string) => Promise<void>;
}

export function useVoiceCapture({ language, onTranscript }: UseVoiceCaptureOptions) {
  const [listening, setListening] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const speechRecRef = useRef<SpeechRecognitionLike | null>(null);

  const cleanupAudioGraph = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setMicLevel(0);
  }, []);

  useEffect(() => {
    return () => {
      cleanupAudioGraph();
    };
  }, [cleanupAudioGraph]);

  const stopRecording = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      recorderRef.current.stop();
    }
    if (speechRecRef.current) {
      speechRecRef.current.stop();
      setListening(false);
    }
  }, []);

  const startWebSpeechFallback = useCallback((): boolean => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike }).webkitSpeechRecognition;

    if (!SpeechRec) return false;

    const recognition = new SpeechRec();
    recognition.lang = language === 'bn' ? 'bn-BD' : 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    speechRecRef.current = recognition;

    setListening(true);
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      setListening(false);
      if (transcript) {
        setTranscribing(true);
        void onTranscript(transcript)
          .catch((err) => setVoiceError(err instanceof Error ? err.message : String(err)))
          .finally(() => setTranscribing(false));
      }
    };
    recognition.onerror = (ev) => {
      setListening(false);
      setVoiceError(
        language === 'bn'
          ? `মাইক্রোফোন ত্রুটি (${ev.error})। ব্রাউজারে মাইক্রোফোন অনুমতি দিন।`
          : `Microphone error (${ev.error}). Please allow microphone access.`,
      );
    };
    recognition.onend = () => {
      setListening(false);
    };
    recognition.start();
    return true;
  }, [language, onTranscript]);

  const toggleVoice = useCallback(async () => {
    setVoiceError(null);
    unlockAudioPlayback();

    if (listening) {
      stopRecording();
      return;
    }

    if (typeof navigator.mediaDevices?.getUserMedia !== 'function' || typeof MediaRecorder === 'undefined') {
      if (!startWebSpeechFallback()) {
        setVoiceError(
          language === 'bn'
            ? 'এই ব্রাউজারে মাইক্রোফোন রেকর্ড সমর্থিত নয়।'
            : 'Microphone recording is unavailable in this browser.',
        );
      }
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : '';
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      recorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        cleanupAudioGraph();
        setListening(false);
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size < 400) {
          setVoiceError(
            language === 'bn'
              ? 'কোনো শব্দ রেকর্ড হয়নি, আবার চেষ্টা করুন।'
              : 'No audio captured, please try again.',
          );
          return;
        }
        setTranscribing(true);
        try {
          const transcript = await transcribeAudioBlob(blob);
          await onTranscript(transcript);
        } catch (err) {
          setVoiceError(err instanceof Error ? err.message : String(err));
        } finally {
          setTranscribing(false);
        }
      };

      // Voice Activity Detection (auto-stop after 1.6s of silence following speech)
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const audioCtx = new AudioCtx();
        audioCtxRef.current = audioCtx;
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 1024;
        source.connect(analyser);

        const data = new Uint8Array(analyser.fftSize);
        let heardSpeech = false;
        let lastSpeechAt = Date.now();
        const startedAt = Date.now();

        const monitor = () => {
          if (recorder.state !== 'recording') return;
          analyser.getByteTimeDomainData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i += 1) {
            const norm = (data[i] - 128) / 128;
            sum += norm * norm;
          }
          const rms = Math.sqrt(sum / data.length);
          setMicLevel(Math.min(100, Math.round(rms * 350)));

          const now = Date.now();
          if (rms > 0.025) {
            heardSpeech = true;
            lastSpeechAt = now;
          }

          // Auto-stop 0.85s after user stops speaking, or after 15s max clip
          if ((heardSpeech && now - lastSpeechAt > 850) || now - startedAt > 15000) {
            recorder.stop();
            return;
          }
          rafRef.current = requestAnimationFrame(monitor);
        };
        rafRef.current = requestAnimationFrame(monitor);
      }

      recorder.start(250);
      setListening(true);
    } catch (err) {
      cleanupAudioGraph();
      if (!startWebSpeechFallback()) {
        const msg = err instanceof Error ? err.message : String(err);
        setVoiceError(
          language === 'bn'
            ? `মাইক্রোফোন চালু করা যায়নি (${msg})। অনুগ্রহ করে ব্রাউজারে মাইক্রোফোন অনুমতি দিন।`
            : `Could not access microphone (${msg}). Please allow microphone permission.`,
        );
      }
    }
  }, [cleanupAudioGraph, language, listening, onTranscript, startWebSpeechFallback, stopRecording]);

  return {
    listening,
    transcribing,
    micLevel,
    voiceError,
    setVoiceError,
    toggleVoice,
  };
}
