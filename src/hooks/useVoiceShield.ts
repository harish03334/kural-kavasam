/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { checkHandsFreeTrigger, isHandsFreeCommandOnly } from '../utils/scamAnalyzer';

// Declarations for browser SpeechRecognition API
interface SpeechRecognitionResultItem {
  transcript: string;
  confidence: number;
}
interface SpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionResultItem;
}
interface SpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResult;
  };
}

interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
  onresult: ((this: SpeechRecognitionInstance, ev: SpeechRecognitionEvent) => void) | null;
  onerror: ((this: SpeechRecognitionInstance, ev: Event & { error?: string }) => void) | null;
  onend: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
  onspeechend: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  }
}

interface UseVoiceShieldProps {
  onAnalyze: (transcript: string) => void;
  onHandsFreeTrigger: () => void;
  onMicBlocked?: () => void;
}

export function useVoiceShield({ onAnalyze, onHandsFreeTrigger, onMicBlocked }: UseVoiceShieldProps) {
  const [isListening, setIsListening] = useState(false);
  const [language, setLanguage] = useState<'en-IN' | 'ta-IN'>('en-IN');
  const [transcript, setTranscript] = useState('');
  const [interimText, setInterimText] = useState('');
  const [audioLevels, setAudioLevels] = useState<number[]>(new Array(16).fill(0.12));
  const [micSupported, setMicSupported] = useState(true);
  const [micBlocked, setMicBlocked] = useState(false);
  const [micBlockedMessage, setMicBlockedMessage] = useState<string | null>(null);

  // Stable refs to prevent effect recreation and premature recognition aborts
  const isListeningRef = useRef(false);
  const languageRef = useRef(language);
  const onAnalyzeRef = useRef(onAnalyze);
  const onHandsFreeTriggerRef = useRef(onHandsFreeTrigger);
  const onMicBlockedRef = useRef(onMicBlocked);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const silenceTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const simulatedWaveIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const transcriptAccumulatorRef = useRef('');

  // Keep refs in sync with props without triggering re-initialization
  useEffect(() => {
    onAnalyzeRef.current = onAnalyze;
  }, [onAnalyze]);

  useEffect(() => {
    onHandsFreeTriggerRef.current = onHandsFreeTrigger;
  }, [onHandsFreeTrigger]);

  useEffect(() => {
    onMicBlockedRef.current = onMicBlocked;
  }, [onMicBlocked]);

  useEffect(() => {
    languageRef.current = language;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.lang = language;
      } catch {
        // ignore
      }
    }
  }, [language]);

  const BLOCKED_HELP_MESSAGE =
    'Embedded preview blocked mic — click Open in New Tab (top-right) or dictate directly with Wispr Flow below';

  const handleMicError = useCallback((reason: string) => {
    console.warn('Microphone / Speech recognition error:', reason);
    const isBlocked =
      reason === 'not-allowed' ||
      reason === 'service-not-allowed' ||
      reason.toLowerCase().includes('denied') ||
      reason.toLowerCase().includes('not allowed') ||
      reason.toLowerCase().includes('security');

    if (isBlocked) {
      isListeningRef.current = false;
      setIsListening(false);
      setMicBlocked(true);
      setMicBlockedMessage(BLOCKED_HELP_MESSAGE);
      if (onMicBlockedRef.current) {
        onMicBlockedRef.current();
      }
    }
  }, []);

  // Audio waveform visualizer using Web Audio API
  const startAudioAnalyzer = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        runSimulatedWave();
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioContextRef.current = ctx;

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.8;
      source.connect(analyser);
      analyserRef.current = analyser;

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const renderFrame = () => {
        if (!analyserRef.current || !isListeningRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);

        const levels: number[] = [];
        const step = Math.max(1, Math.floor(bufferLength / 16));
        for (let i = 0; i < 16; i++) {
          const val = dataArray[i * step] || 0;
          const normalized = Math.min(1, Math.max(0.18, (val / 255) * 1.5));
          levels.push(normalized);
        }
        setAudioLevels(levels);
        animationFrameRef.current = requestAnimationFrame(renderFrame);
      };

      renderFrame();
    } catch (err: unknown) {
      const errName = err instanceof Error ? err.name : String(err);
      console.warn('getUserMedia caught in iframe/preview:', errName);
      if (
        errName === 'NotAllowedError' ||
        errName === 'SecurityError' ||
        errName === 'PermissionDeniedError'
      ) {
        handleMicError('not-allowed');
      } else {
        runSimulatedWave();
      }
    }
  };

  const runSimulatedWave = () => {
    if (simulatedWaveIntervalRef.current) clearInterval(simulatedWaveIntervalRef.current);
    let tick = 0;
    simulatedWaveIntervalRef.current = setInterval(() => {
      if (!isListeningRef.current) {
        if (simulatedWaveIntervalRef.current) clearInterval(simulatedWaveIntervalRef.current);
        return;
      }
      tick += 0.25;
      const sim = Array.from({ length: 16 }, (_, i) => {
        const base = Math.sin(tick + i * 0.45) * 0.4 + 0.5;
        return Math.max(0.18, Math.min(0.92, base));
      });
      setAudioLevels(sim);
    }, 75);
  };

  const stopAudioAnalyzer = () => {
    if (simulatedWaveIntervalRef.current) {
      clearInterval(simulatedWaveIntervalRef.current);
      simulatedWaveIntervalRef.current = null;
    }
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (mediaStreamRef.current) {
      try {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      } catch {
        // ignore
      }
      mediaStreamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      try {
        audioContextRef.current.close().catch(() => {});
      } catch {
        // ignore
      }
      audioContextRef.current = null;
    }
    setAudioLevels(new Array(16).fill(0.12));
  };

  // Instantiate SpeechRecognition ONCE on mount
  useEffect(() => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setMicSupported(false);
      return;
    }

    try {
      const recognition = new SpeechRec();
      // Keep recognition continuously active and return interim results for live screen display
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = languageRef.current;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        isListeningRef.current = true;
        setIsListening(true);
        setMicBlocked(false);
        setMicBlockedMessage(null);
      };

      recognition.onresult = (event: SpeechRecognitionEvent) => {
        let currentInterim = '';
        let currentFinal = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const text = result[0].transcript;
          if (result.isFinal) {
            currentFinal += text + ' ';
          } else {
            currentInterim += text;
          }
        }

        if (currentFinal) {
          transcriptAccumulatorRef.current = (transcriptAccumulatorRef.current + ' ' + currentFinal).trim();
          setInterimText('');

          // Check hands-free command trigger
          if (checkHandsFreeTrigger(transcriptAccumulatorRef.current)) {
            onHandsFreeTriggerRef.current();
            return;
          }

          setTranscript(transcriptAccumulatorRef.current);

          // Auto-analyze after 2.5 seconds of silence once words have been spoken
          if (silenceTimeoutRef.current) {
            clearTimeout(silenceTimeoutRef.current);
          }
          silenceTimeoutRef.current = setTimeout(() => {
            if (isListeningRef.current && transcriptAccumulatorRef.current.trim().length > 0) {
              stopListening();
            }
          }, 2500);
        } else {
          setInterimText(currentInterim);

          // Also set silence timeout on interim speech
          if (silenceTimeoutRef.current) {
            clearTimeout(silenceTimeoutRef.current);
          }
          silenceTimeoutRef.current = setTimeout(() => {
            if (isListeningRef.current && transcriptAccumulatorRef.current.trim().length > 0) {
              stopListening();
            }
          }, 2500);
        }
      };

      recognition.onerror = (ev) => {
        const errType = ev.error || 'speech_recognition_error';
        if (errType === 'no-speech') {
          // Normal silence, do NOT stop listening!
          return;
        }
        if (errType === 'not-allowed' || errType === 'service-not-allowed') {
          handleMicError(errType);
        }
      };

      recognition.onend = () => {
        // If the user did NOT click stop and listening is still expected to be active,
        // seamlessly restart recognition so it doesn't snap back to Start Shield!
        if (isListeningRef.current) {
          try {
            recognition.start();
          } catch {
            // If already started or browser rejects restart
          }
        } else {
          setIsListening(false);
          stopAudioAnalyzer();
          const trimmed = transcriptAccumulatorRef.current.trim();
          if (trimmed.length > 0 && !isHandsFreeCommandOnly(trimmed)) {
            onAnalyzeRef.current(trimmed);
          }
        }
      };

      recognitionRef.current = recognition;
    } catch (e) {
      console.warn('Speech recognition setup error:', e);
      setMicSupported(false);
      handleMicError('not-allowed');
    }

    return () => {
      isListeningRef.current = false;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
      if (silenceTimeoutRef.current) {
        clearTimeout(silenceTimeoutRef.current);
      }
      stopAudioAnalyzer();
    };
  }, [handleMicError]);

  // Start Shield trigger: immediately updates state to listening for instant feedback
  const startListening = useCallback(async () => {
    isListeningRef.current = true;
    setIsListening(true);
    setMicBlocked(false);
    setMicBlockedMessage(null);
    transcriptAccumulatorRef.current = '';
    setTranscript('');
    setInterimText('');

    try {
      if (recognitionRef.current) {
        recognitionRef.current.lang = languageRef.current;
        recognitionRef.current.start();
        await startAudioAnalyzer();
      } else {
        const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRec) {
          handleMicError('not-allowed');
          return;
        }
        await startAudioAnalyzer();
      }
    } catch (err: unknown) {
      const errName = err instanceof Error ? err.name : String(err);
      console.warn('startListening caught exception:', err);
      if (
        errName === 'NotAllowedError' ||
        errName === 'SecurityError' ||
        String(err).includes('not-allowed')
      ) {
        handleMicError('not-allowed');
      } else {
        runSimulatedWave();
      }
    }
  }, [handleMicError]);

  const stopListening = useCallback(() => {
    isListeningRef.current = false;
    setIsListening(false);
    if (silenceTimeoutRef.current) {
      clearTimeout(silenceTimeoutRef.current);
      silenceTimeoutRef.current = null;
    }

    try {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    } catch {
      // ignore
    }
    stopAudioAnalyzer();

    const trimmed = transcriptAccumulatorRef.current.trim();
    if (trimmed.length > 0 && !isHandsFreeCommandOnly(trimmed)) {
      onAnalyzeRef.current(trimmed);
    }
  }, []);

  const toggleListening = useCallback(() => {
    if (isListeningRef.current) {
      stopListening();
    } else {
      startListening();
    }
  }, [startListening, stopListening]);

  const switchLanguage = (lang: 'en-IN' | 'ta-IN') => {
    setLanguage(lang);
    languageRef.current = lang;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.lang = lang;
      } catch {
        // ignore
      }
    }
  };

  const setManualTranscript = (text: string) => {
    transcriptAccumulatorRef.current = text;
    setTranscript(text);
    setInterimText('');
  };

  return {
    isListening,
    transcript,
    interimText,
    language,
    audioLevels,
    micSupported,
    micBlocked,
    micBlockedMessage,
    toggleListening,
    startListening,
    stopListening,
    switchLanguage,
    setManualTranscript,
  };
}
