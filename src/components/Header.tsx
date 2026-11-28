/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ShieldAlert, Volume2, VolumeX, History, PhoneCall } from 'lucide-react';

interface HeaderProps {
  isMuted: boolean;
  onToggleMute: () => void;
  onOpenHistory: () => void;
  historyCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  isMuted,
  onToggleMute,
  onOpenHistory,
  historyCount,
}) => {
  return (
    <header className="flex items-center justify-between gap-8 px-4 sm:px-8 py-4 border-b border-slate-800 bg-slate-950/80 backdrop-blur-md sticky top-0 z-40">
      {/* Zone 1: Brand wordmark */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-red-600 via-amber-500 to-emerald-400 p-[1.5px] flex items-center justify-center shadow-lg shadow-amber-500/10">
          <div className="w-full h-full bg-slate-950 rounded-[7px] flex items-center justify-center">
            <ShieldAlert className="w-5 h-5 text-amber-400" />
          </div>
        </div>
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold tracking-tight text-white whitespace-nowrap">
              Kural Kavasam
            </span>
            <span className="text-xs font-medium text-amber-400 font-mono">
              குரல் கவசம்
            </span>
          </div>
        </div>
      </div>

      {/* Zone 2: 4 single-line text links */}
      <nav className="hidden lg:flex items-center gap-6 text-xs sm:text-sm font-medium text-slate-400">
        <span className="text-slate-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0">
          Voice Shield
        </span>
        <a
          href="https://cybercrime.gov.in"
          target="_blank"
          rel="noreferrer"
          className="hover:text-amber-400 transition-colors whitespace-nowrap shrink-0"
        >
          National Cybercrime Portal
        </a>
        <a
          href="tel:1903"
          className="hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
        >
          <PhoneCall className="w-3.5 h-3.5 text-emerald-400" />
          Helpline 1903 / 1930
        </a>
        <span className="text-slate-500 text-xs whitespace-nowrap shrink-0">
          everyday access for all
        </span>
      </nav>

      {/* Zone 3: Primary action & controls */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <button
          onClick={onToggleMute}
          title={isMuted ? 'Unmute voice warnings' : 'Mute voice warnings'}
          className={`p-2 rounded-lg border transition-all text-xs font-medium flex items-center gap-1.5 ${
            isMuted
              ? 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
              : 'border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
          }`}
        >
          {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          <span className="hidden sm:inline whitespace-nowrap">
            {isMuted ? 'Muted' : 'Voice Alerts'}
          </span>
        </button>

        <button
          onClick={onOpenHistory}
          className="px-3 py-2 rounded-lg border border-slate-800 bg-slate-900 hover:bg-slate-800 text-slate-300 transition-colors text-xs font-medium flex items-center gap-1.5 whitespace-nowrap"
        >
          <History className="w-4 h-4 text-slate-400" />
          <span className="hidden sm:inline">Recent Checks</span>
          {historyCount > 0 && (
            <span className="px-1.5 py-0.2 text-[10px] bg-slate-800 rounded font-mono text-amber-400">
              {historyCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
};
