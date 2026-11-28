/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Mic, MicOff, Radio, Sparkles, ExternalLink, AlertCircle } from 'lucide-react';
import { AudioWaveform } from './AudioWaveform';

interface VoiceControllerProps {
  isListening: boolean;
  language: 'en-IN' | 'ta-IN';
  audioLevels: number[];
  micSupported: boolean;
  micBlockedMessage?: string | null;
  onToggleListening: () => void;
  onSwitchLanguage: (lang: 'en-IN' | 'ta-IN') => void;
  threatLevel?: 'HIGH_RISK' | 'SUSPICIOUS' | 'LIKELY_SAFE' | 'IDLE';
}

export const VoiceController: React.FC<VoiceControllerProps> = ({
  isListening,
  language,
  audioLevels,
  micSupported,
  micBlockedMessage,
  onToggleListening,
  onSwitchLanguage,
  threatLevel = 'IDLE',
}) => {
  // Determine waveform & glow colors
  let activeColor = 'rgb(245, 158, 11)'; // amber
  if (threatLevel === 'HIGH_RISK') activeColor = 'rgb(239, 68, 68)'; // red
  if (threatLevel === 'LIKELY_SAFE') activeColor = 'rgb(16, 185, 129)'; // emerald

  const handleOpenNewTab = () => {
    try {
      window.open(window.location.href, '_blank', 'noopener,noreferrer');
    } catch {
      // ignore
    }
  };

  return (
    <div className="flex flex-col items-center justify-center text-center max-w-xl mx-auto pt-2 pb-4">
      {/* Microphone Blocked / Iframe Warning Notice */}
      {micBlockedMessage && (
        <div className="w-full mb-5 p-3 rounded-xl bg-amber-950/80 border border-amber-500/50 text-amber-200 text-xs flex flex-col sm:flex-row items-center justify-between gap-3 shadow-lg animate-fadeIn text-left">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
            <p className="leading-relaxed">
              Embedded preview blocked mic — click{' '}
              <button
                onClick={handleOpenNewTab}
                className="underline font-bold text-amber-300 hover:text-white inline-flex items-center gap-0.5"
              >
                Open in New Tab <ExternalLink className="w-3 h-3 inline" />
              </button>{' '}
              (top-right) or dictate directly with Wispr Flow below
            </p>
          </div>
          <button
            onClick={handleOpenNewTab}
            className="px-3 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded text-xs shrink-0 transition-colors shadow"
          >
            Open in New Tab
          </button>
        </div>
      )}

      {/* Language Segmented Control */}
      <div className="inline-flex items-center p-1 bg-slate-900 border border-slate-800 rounded-lg mb-6 shadow-inner">
        <button
          onClick={() => onSwitchLanguage('en-IN')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all whitespace-nowrap ${
            language === 'en-IN'
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Indian English (en-IN)
        </button>
        <button
          onClick={() => onSwitchLanguage('ta-IN')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all whitespace-nowrap ${
            language === 'ta-IN'
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          தமிழ் / Tanglish (ta-IN)
        </button>
      </div>

      {/* Prominent Glowing Microphone Action Button */}
      <div className="relative group">
        {/* Background glow when listening */}
        {isListening && (
          <div
            className="absolute -inset-4 rounded-full blur-2xl opacity-80 animate-pulse-glow"
            style={{
              background: `radial-gradient(circle, ${activeColor} 0%, rgba(245, 158, 11, 0) 70%)`,
            }}
          />
        )}

        {/* Pulse ripple rings when active */}
        {isListening && (
          <>
            <span
              className="absolute -inset-2 rounded-full border border-amber-400/40 animate-ping opacity-75 pointer-events-none"
              style={{ animationDuration: '2s' }}
            />
            <span className="absolute -inset-6 rounded-full border border-red-500/30 animate-pulse pointer-events-none" />
          </>
        )}

        <button
          onClick={onToggleListening}
          className={`relative z-10 w-28 h-28 sm:w-32 sm:h-32 rounded-full flex flex-col items-center justify-center transition-all duration-300 transform active:scale-95 shadow-2xl focus:outline-none focus:ring-4 focus:ring-amber-500/40 ${
            isListening
              ? 'bg-gradient-to-b from-red-600 to-amber-600 text-white shadow-red-500/50 border-4 border-amber-300'
              : 'bg-gradient-to-b from-slate-800 to-slate-900 text-amber-400 border-2 border-amber-500/40 hover:border-amber-400 hover:shadow-amber-500/20'
          }`}
        >
          {isListening ? (
            <>
              <Radio className="w-9 h-9 animate-pulse text-white mb-1" />
              <span className="text-[10px] sm:text-[11px] font-bold tracking-tight uppercase text-amber-100 text-center px-2 leading-tight">
                Stop & Analyze Speech
              </span>
            </>
          ) : (
            <>
              <Mic className="w-10 h-10 text-amber-400 mb-1 group-hover:scale-110 transition-transform" />
              <span className="text-[11px] font-bold tracking-wide uppercase text-slate-200">
                Start Voice Shield
              </span>
            </>
          )}
        </button>
      </div>

      {/* Live Audio Waveform */}
      <div className="w-full mt-4">
        <AudioWaveform
          levels={audioLevels}
          isListening={isListening}
          threatColor={activeColor}
        />
      </div>

      {/* Immediate Voice Status Banner */}
      <div className="mt-1 flex items-center justify-center gap-2 text-xs">
        {isListening ? (
          <span className="text-amber-400 font-medium flex items-center gap-1.5 animate-pulse bg-slate-900/90 px-3 py-1 rounded-full border border-amber-500/30">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            Speak now — Dictate via Wispr Flow · Parsing audio in real-time...
          </span>
        ) : (
          <span className="text-slate-400 flex items-center gap-1.5">
            <MicOff className="w-3.5 h-3.5 text-slate-500" />
            Tap Start Shield to listen live, or paste suspicious messages into Wispr Flow below
          </span>
        )}
      </div>

      {/* Hands-free Voice Command Hint */}
      <div className="mt-2 text-[11px] text-slate-500 flex items-center justify-center gap-1">
        <Sparkles className="w-3 h-3 text-amber-400/80" />
        <span>
          Hands-free shortcut: Say{' '}
          <strong className="text-slate-300 font-mono">"Send the police command"</strong> anytime
        </span>
      </div>
    </div>
  );
};
