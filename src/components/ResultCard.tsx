/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ShieldAlert, AlertTriangle, ShieldCheck, Volume2, VolumeX, RefreshCw, CheckCircle2 } from 'lucide-react';
import { ScamAnalysis } from '../types';
import { speechSpeaker } from '../utils/speechSynthesis';

interface ResultCardProps {
  analysis: ScamAnalysis;
  isMuted: boolean;
  onToggleMute: () => void;
  language: 'en-IN' | 'ta-IN';
}

export const ResultCard: React.FC<ResultCardProps> = ({
  analysis,
  isMuted,
  onToggleMute,
  language,
}) => {
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  if (analysis.threatLevel === 'IDLE') {
    return null;
  }

  const isHighRisk = analysis.threatLevel === 'HIGH_RISK';
  const isSuspicious = analysis.threatLevel === 'SUSPICIOUS';
  const isSafe = analysis.threatLevel === 'LIKELY_SAFE';

  const handleReplayWarning = () => {
    setIsPlayingAudio(true);
    speechSpeaker.speak(analysis.spokenWarningText, () => {
      setIsPlayingAudio(false);
    });
  };

  // Card themes based on threat level
  let themeStyles = {
    cardBorder: 'border-red-500/40 bg-red-950/20',
    titleColor: 'text-red-400',
    badgeBg: 'bg-red-500/20 text-red-300 border-red-500/30',
    stepNumberBg: 'bg-red-500/20 text-red-300 border-red-500/40',
    icon: <ShieldAlert className="w-6 h-6 text-red-400" />,
    label: 'HIGH RISK SCAM DETECTED',
    labelTamil: 'அதி தீவிர மோசடி எச்சரிக்கை',
  };

  if (isSuspicious) {
    themeStyles = {
      cardBorder: 'border-amber-500/40 bg-amber-950/20',
      titleColor: 'text-amber-400',
      badgeBg: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
      stepNumberBg: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
      icon: <AlertTriangle className="w-6 h-6 text-amber-400" />,
      label: 'SUSPICIOUS THREAT DETECTED',
      labelTamil: 'சந்தேகத்திற்கிடமான எச்சரிக்கை',
    };
  } else if (isSafe) {
    themeStyles = {
      cardBorder: 'border-emerald-500/40 bg-emerald-950/20',
      titleColor: 'text-emerald-400',
      badgeBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
      stepNumberBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
      icon: <ShieldCheck className="w-6 h-6 text-emerald-400" />,
      label: 'LIKELY SAFE COMMUNICATION',
      labelTamil: 'பாதுகாப்பான தகவல்',
    };
  }

  return (
    <div className={`w-full rounded-xl border p-4 sm:p-6 shadow-2xl transition-all ${themeStyles.cardBorder}`}>
      {/* Top Banner & Status Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 shrink-0">
            {themeStyles.icon}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className={`text-xs font-bold uppercase tracking-wider ${themeStyles.titleColor}`}>
                {themeStyles.label}
              </span>
              <span className="text-xs text-slate-500">·</span>
              <span className="text-xs text-slate-400 font-mono">
                {analysis.confidenceScore}% confidence
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-bold text-white mt-0.5">
              {analysis.categoryTitle}
            </h3>
            <p className="text-xs text-amber-400/90 font-medium">
              {analysis.categoryTamil}
            </p>
          </div>
        </div>

        {/* Demanded Rupee Amount in Bold Red Badge */}
        {analysis.demandedAmount && (
          <div className="flex flex-col items-end">
            <span className="text-[10px] uppercase font-semibold text-slate-400 tracking-wider">
              Demanded Rupee Sum
            </span>
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-600 text-white font-extrabold text-base sm:text-lg rounded-lg shadow-lg shadow-red-600/30 border border-red-400 font-mono">
              <span className="animate-pulse">⚠</span>
              <span>{analysis.demandedAmount}</span>
            </div>
          </div>
        )}
      </div>

      {/* Voice Warning Voice Controls */}
      <div className="flex items-center justify-between gap-3 py-3 px-3 mt-3 bg-slate-900/80 rounded-lg border border-slate-800/80 text-xs">
        <div className="flex items-center gap-2 text-slate-300">
          <Volume2 className={`w-4 h-4 ${isPlayingAudio ? 'text-amber-400 animate-bounce' : 'text-slate-400'}`} />
          <span className="font-medium">Voice Safety Warning:</span>
          <span className="text-slate-400 hidden sm:inline text-[11px] truncate max-w-xs">
            "{analysis.spokenWarningText}"
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleReplayWarning}
            disabled={isMuted}
            className={`px-2.5 py-1 rounded border text-xs font-medium flex items-center gap-1.5 transition-colors ${
              isMuted
                ? 'opacity-40 cursor-not-allowed border-slate-800 text-slate-500'
                : 'border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300'
            }`}
          >
            <RefreshCw className={`w-3 h-3 ${isPlayingAudio ? 'animate-spin' : ''}`} />
            <span>Replay Voice</span>
          </button>
          <button
            onClick={onToggleMute}
            className="p-1 rounded text-slate-400 hover:text-slate-200 transition-colors"
            title={isMuted ? 'Unmute' : 'Mute'}
          >
            {isMuted ? <VolumeX className="w-3.5 h-3.5 text-red-400" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Summary Narrative */}
      <div className="mt-4">
        <p className="text-sm text-slate-200 leading-relaxed">
          {analysis.summary}
        </p>
        <p className="text-xs text-slate-400 leading-relaxed mt-1 font-sans">
          {analysis.summaryTamil}
        </p>
      </div>

      {/* Highlight Red Flag Words */}
      {analysis.redFlags.length > 0 && (
        <div className="mt-4 pt-3 border-t border-slate-800/60">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block mb-2">
            Identified Red Flag Coercion Patterns ({analysis.redFlags.length}):
          </span>
          <div className="flex flex-wrap gap-2">
            {analysis.redFlags.map((flag, idx) => (
              <span
                key={idx}
                className="px-2.5 py-1 rounded text-xs font-semibold bg-red-950/60 border border-red-500/30 text-red-300 flex items-center gap-1.5 font-mono"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
                {flag}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Three Immediate Safety Steps */}
      <div className="mt-5 pt-4 border-t border-slate-800">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            Three Immediate Action Steps (அவசர பாதுகாப்பு நடவடிக்கைகள்)
          </span>
          <span className="text-[11px] text-slate-400">
            Critical Citizen Protocols
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5">
          {analysis.safetySteps.map((step, idx) => (
            <div
              key={idx}
              className="p-3 rounded-lg bg-slate-950/80 border border-slate-800/90 flex items-start gap-3"
            >
              <div className={`w-6 h-6 rounded-md font-mono text-xs font-bold flex items-center justify-center shrink-0 border ${themeStyles.stepNumberBg}`}>
                0{idx + 1}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs sm:text-sm font-semibold text-slate-100">
                  {step}
                </p>
                {analysis.safetyStepsTamil[idx] && (
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {analysis.safetyStepsTamil[idx]}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
