import { useCallback, useEffect, useRef, useState } from 'react';
import type { LanguageCode } from '../types';

export type LiveVoiceStatus = 'idle' | 'connecting' | 'listening' | 'speaking';

export interface LiveToolCallPayload {
  name: string;
  args: Record<string, unknown>;
}

interface UseLiveVoiceSessionOptions {
  language: LanguageCode;
  assistantName: string;
  buildSessionConfig: () => {
    assistantName: string;
    language: LanguageCode;
    history: Array<{ role: string; content: string }>;
    context: Record<string, unknown>;
  };
  onTurnComplete: (userText: string, assistantText: string) => void;
  onToolCall: (call: LiveToolCallPayload) => void;
}

function downsampleTo16k(input: Float32Array, inputRate: number): Float32Array {
  if (inputRate === 16000) return input;
  const ratio = inputRate / 16000;
  const outLength = Math.max(1, Math.round(input.length / ratio));
  const result = new Float32Array(outLength);
  for (let i = 0; i < outLength; i += 1) {
    const srcIdx = i * ratio;
    const low = Math.floor(srcIdx);
    const high = Math.min(input.length - 1, low + 1);
    const frac = srcIdx - low;
    result[i] = input[low] * (1 - frac) + input[high] * frac;
  }
  return result;
}

function float32ToPcm16Base64(samples: Float32Array): string {
  const bytes = new Uint8Array(samples.length * 2);
  const view = new DataView(bytes.buffer);
  for (let i = 0; i < samples.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(i * 2, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
  }
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.byteLength; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function decodePcm24kBase64(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const sampleCount = Math.floor(bytes.byteLength / 2);
  const view = new DataView(bytes.buffer);
  const out = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i += 1) {
    out[i] = view.getInt16(i * 2, true) / 32768;
  }
  return out;
}

export function useLiveVoiceSession({
  language,
  buildSessionConfig,
  onTurnComplete,
  onToolCall,
}: UseLiveVoiceSessionOptions) {
  const [status, setStatus] = useState<LiveVoiceStatus>('idle');
  const [micLevel, setMicLevel] = useState(0);
  const [liveUserText, setLiveUserText] = useState('');
  const [liveAssistantText, setLiveAssistantText] = useState('');
  const [liveError, setLiveError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const nextStartTimeRef = useRef(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const sessionReadyRef = useRef(false);
  const releaseAfterTurnRef = useRef(false);
  const releaseTimerRef = useRef<number | null>(null);

  const userTurnBufferRef = useRef('');
  const assistantTurnBufferRef = useRef('');

  const buildConfigRef = useRef(buildSessionConfig);
  const onTurnCompleteRef = useRef(onTurnComplete);
  const onToolCallRef = useRef(onToolCall);
  const languageRef = useRef(language);

  useEffect(() => {
    buildConfigRef.current = buildSessionConfig;
  }, [buildSessionConfig]);

  useEffect(() => {
    onTurnCompleteRef.current = onTurnComplete;
  }, [onTurnComplete]);

  useEffect(() => {
    onToolCallRef.current = onToolCall;
  }, [onToolCall]);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  const clearPlaybackQueue = useCallback(() => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // already stopped
      }
    }
    activeSourcesRef.current.clear();
    nextStartTimeRef.current = 0;
  }, []);

  const stopSession = useCallback(() => {
    sessionReadyRef.current = false;
    releaseAfterTurnRef.current = false;
    if (releaseTimerRef.current !== null) {
      window.clearTimeout(releaseTimerRef.current);
      releaseTimerRef.current = null;
    }
    clearPlaybackQueue();

    if (processorRef.current) {
      processorRef.current.onaudioprocess = null;
      try {
        processorRef.current.disconnect();
      } catch {
        // ignore
      }
      processorRef.current = null;
    }

    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.disconnect();
      } catch {
        // ignore
      }
      sourceNodeRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }

    if (inputCtxRef.current) {
      void inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }

    if (outputCtxRef.current) {
      void outputCtxRef.current.close().catch(() => {});
      outputCtxRef.current = null;
    }

    if (wsRef.current) {
      try {
        if (wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: 'stop' }));
        }
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }

    userTurnBufferRef.current = '';
    assistantTurnBufferRef.current = '';
    setMicLevel(0);
    setStatus('idle');
  }, [clearPlaybackQueue]);

  const scheduleReleaseAfterTurn = useCallback(() => {
    releaseAfterTurnRef.current = true;
    if (releaseTimerRef.current !== null) {
      window.clearTimeout(releaseTimerRef.current);
    }
    releaseTimerRef.current = window.setTimeout(() => {
      stopSession();
    }, 1800);
  }, [stopSession]);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && status !== 'idle') {
        stopSession();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [status, stopSession]);

  useEffect(() => {
    return () => {
      stopSession();
    };
  }, [stopSession]);

  const schedulePcmPlayback = useCallback((base64Audio: string) => {
    const outputCtx = outputCtxRef.current;
    if (!outputCtx) return;

    const floatSamples = decodePcm24kBase64(base64Audio);
    if (floatSamples.length === 0) return;

    const buffer = outputCtx.createBuffer(1, floatSamples.length, 24000);
    buffer.getChannelData(0).set(floatSamples);

    const source = outputCtx.createBufferSource();
    source.buffer = buffer;
    source.connect(outputCtx.destination);

    const startAt = Math.max(outputCtx.currentTime + 0.015, nextStartTimeRef.current);
    nextStartTimeRef.current = startAt + buffer.duration;

    activeSourcesRef.current.add(source);
    setStatus('speaking');

    source.onended = () => {
      activeSourcesRef.current.delete(source);
      if (activeSourcesRef.current.size === 0) {
        if (releaseAfterTurnRef.current) {
          stopSession();
          return;
        }
        if (wsRef.current?.readyState === WebSocket.OPEN) {
          setStatus('listening');
        }
      }
    };

    source.start(startAt);
  }, [stopSession]);

  const startSession = useCallback(async () => {
    if (status !== 'idle') {
      stopSession();
      return;
    }

    setLiveError(null);
    setLiveUserText('');
    setLiveAssistantText('');
    userTurnBufferRef.current = '';
    assistantTurnBufferRef.current = '';

    if (typeof navigator.mediaDevices?.getUserMedia !== 'function') {
      setLiveError(
        languageRef.current === 'bn'
          ? 'এই ব্রাউজারে মাইক্রোফোন অ্যাক্সেস সমর্থিত নয়।'
          : 'Microphone access is unavailable in this browser.',
      );
      return;
    }

    setStatus('connecting');

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

      const outputCtx = new AudioCtx({ sampleRate: 24000 });
      await outputCtx.resume();
      outputCtxRef.current = outputCtx;

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      const inputCtx = new AudioCtx({ sampleRate: 16000 });
      await inputCtx.resume();
      inputCtxRef.current = inputCtx;

      const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${wsProtocol}//${window.location.host}/api/live`);
      wsRef.current = ws;

      ws.onopen = () => {
        const cfg = buildConfigRef.current();
        ws.send(
          JSON.stringify({
            type: 'start',
            ...cfg,
          }),
        );
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data)) as {
            type?: string;
            data?: string;
            text?: string;
            name?: string;
            args?: Record<string, unknown>;
            message?: string;
          };

          if (msg.type === 'ready') {
            sessionReadyRef.current = true;
            setStatus('listening');
            return;
          }

          if (msg.type === 'audio' && msg.data) {
            schedulePcmPlayback(msg.data);
            return;
          }

          if (msg.type === 'inputTranscript' && msg.text) {
            userTurnBufferRef.current += msg.text;
            setLiveUserText(userTurnBufferRef.current.trim());
            return;
          }

          if (msg.type === 'outputTranscript' && msg.text) {
            assistantTurnBufferRef.current += msg.text;
            setLiveAssistantText(assistantTurnBufferRef.current.trim());
            return;
          }

          if (msg.type === 'interrupted') {
            clearPlaybackQueue();
            const u = userTurnBufferRef.current.trim();
            const a = assistantTurnBufferRef.current.trim();
            if (u || a) {
              onTurnCompleteRef.current(u, a);
            }
            userTurnBufferRef.current = '';
            assistantTurnBufferRef.current = '';
            setStatus('listening');
            return;
          }

          if (msg.type === 'turnComplete') {
            const u = userTurnBufferRef.current.trim();
            const a = assistantTurnBufferRef.current.trim();
            if (u || a) {
              onTurnCompleteRef.current(u, a);
            }
            userTurnBufferRef.current = '';
            assistantTurnBufferRef.current = '';
            if (activeSourcesRef.current.size === 0) {
              if (releaseAfterTurnRef.current) {
                stopSession();
                return;
              }
              setStatus('listening');
            }
            return;
          }

          if (msg.type === 'toolCall' && msg.name) {
            onToolCallRef.current({
              name: msg.name,
              args: msg.args || {},
            });
            return;
          }

          if (msg.type === 'error') {
            setLiveError(msg.message || 'Live voice session error.');
            stopSession();
            return;
          }

          if (msg.type === 'closed') {
            stopSession();
          }
        } catch {
          // ignore malformed frame
        }
      };

      ws.onerror = () => {
        setLiveError(
          languageRef.current === 'bn'
            ? 'লাইভ ভয়েস সংযোগে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।'
            : 'Live voice connection failed. Please try again.',
        );
        stopSession();
      };

      ws.onclose = () => {
        if (sessionReadyRef.current) {
          stopSession();
        }
      };

      const source = inputCtx.createMediaStreamSource(stream);
      sourceNodeRef.current = source;

      const processor = inputCtx.createScriptProcessor(2048, 1, 1);
      processorRef.current = processor;

      const silentGain = inputCtx.createGain();
      silentGain.gain.value = 0;

      source.connect(processor);
      processor.connect(silentGain);
      silentGain.connect(inputCtx.destination);

      processor.onaudioprocess = (ev) => {
        const channel = ev.inputBuffer.getChannelData(0);
        let sum = 0;
        for (let i = 0; i < channel.length; i += 1) {
          sum += channel[i] * channel[i];
        }
        const rms = Math.sqrt(sum / channel.length);
        setMicLevel(Math.min(100, Math.round(rms * 380)));

        if (!sessionReadyRef.current || ws.readyState !== WebSocket.OPEN) return;

        const pcm16k = downsampleTo16k(channel, inputCtx.sampleRate);
        const base64 = float32ToPcm16Base64(pcm16k);
        ws.send(JSON.stringify({ type: 'audio', data: base64 }));
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setLiveError(
        languageRef.current === 'bn'
          ? `মাইক্রোফোন চালু করা যায়নি (${msg})।`
          : `Could not start microphone (${msg}).`,
      );
      stopSession();
    }
  }, [clearPlaybackQueue, schedulePcmPlayback, status, stopSession]);

  const sendVideoFrame = useCallback((base64Jpeg: string) => {
    const ws = wsRef.current;
    if (!sessionReadyRef.current || !ws || ws.readyState !== WebSocket.OPEN || !base64Jpeg) {
      return;
    }
    ws.send(JSON.stringify({ type: 'video', data: base64Jpeg }));
  }, []);

  return {
    status,
    isActive: status !== 'idle',
    micLevel,
    liveUserText,
    liveAssistantText,
    liveError,
    toggleLiveSession: startSession,
    stopSession,
    scheduleReleaseAfterTurn,
    sendVideoFrame,
  };
}
