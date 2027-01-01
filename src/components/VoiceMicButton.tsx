import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff } from 'lucide-react';

interface SpeechRecognitionResultItem {
  transcript: string;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<SpeechRecognitionResultItem>>;
}

interface SpeechRecognitionErrorEventLike {
  error?: string;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

interface VoiceMicButtonProps {
  langLocale: string;
  onResult: (text: string) => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'error') => void;
  label?: string;
}

export const VoiceMicButton: React.FC<VoiceMicButtonProps> = ({
  langLocale,
  onResult,
  onNotify,
  label = 'Speak using Google Mic',
}) => {
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore cleanup errors
        }
      }
    };
  }, []);

  const handleToggle = () => {
    if (listening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      setListening(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      onNotify(
        'Voice input is unavailable in this browser. Tap the keyboard mic icon or allow microphone permission.',
        'info'
      );
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.lang = langLocale || 'en-IN';
      recognition.interimResults = false;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          onResult(transcript);
        }
      };

      recognition.onerror = (event) => {
        const err = event.error;
        if (err === 'not-allowed' || err === 'service-not-allowed') {
          onNotify(
            'Microphone blocked. Enable Microphone permission for RD Mobile Repair Pro in Android Settings.',
            'error'
          );
        } else if (err === 'no-speech') {
          onNotify('No voice detected. Please speak again.', 'info');
        } else if (err !== 'aborted') {
          onNotify('Could not start voice input. Try again or use keyboard mic.', 'error');
        }
        setListening(false);
      };

      recognition.onend = () => {
        setListening(false);
      };

      recognitionRef.current = recognition;
      setListening(true);
      recognition.start();
    } catch {
      setListening(false);
      onNotify(
        'Please allow Microphone permission in Android Settings to use Google Mic.',
        'error'
      );
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={listening ? 'Stop voice input' : label}
      title={listening ? 'Listening... tap to stop' : `${label} (${langLocale})`}
      className={`min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border transition-colors shrink-0 cursor-pointer ${
        listening
          ? 'bg-rose-600 border-rose-400 text-white animate-pulse'
          : 'bg-[#131E36] hover:bg-[#1A2947] border-slate-700/70 text-blue-300 hover:text-white'
      }`}
    >
      {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
    </button>
  );
};
