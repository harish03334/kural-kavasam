/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { History, X, Copy, Check, Trash2, ArrowUpRight, ShieldAlert, ShieldCheck } from 'lucide-react';
import { HistoryItem } from '../types';
import { analyzeVoiceText } from '../utils/scamAnalyzer';

interface RecentChecksDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  history: HistoryItem[];
  onSelectHistoryItem: (item: HistoryItem) => void;
  onClearHistory: () => void;
}

export const RecentChecksDrawer: React.FC<RecentChecksDrawerProps> = ({
  isOpen,
  onClose,
  history,
  onSelectHistoryItem,
  onClearHistory,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCopyComplaint = (item: HistoryItem) => {
    const analysis = analyzeVoiceText(item.text);
    navigator.clipboard.writeText(analysis.policeComplaintDraft.fullReportText);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Drawer Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-amber-400" />
            <h3 className="text-base font-bold text-white">
              Recent Voice Checks & Local Audit History
            </h3>
          </div>
          <div className="flex items-center gap-3">
            {history.length > 0 && (
              <button
                onClick={onClearHistory}
                className="text-xs text-red-400 hover:text-red-300 transition-colors flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear All</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content list */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {history.length === 0 ? (
            <div className="py-12 text-center text-slate-500">
              <History className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="text-sm">No recent voice checks saved in local storage.</p>
              <p className="text-xs text-slate-600 mt-1">
                Your scanned voice messages and complaints will be safely cached here.
              </p>
            </div>
          ) : (
            history.map((item) => {
              const isHigh = item.threatLevel === 'HIGH_RISK';
              const isSafe = item.threatLevel === 'LIKELY_SAFE';

              return (
                <div
                  key={item.id}
                  className="p-4 rounded-xl border border-slate-800 bg-slate-950/70 hover:border-slate-700 transition-all space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {isHigh ? (
                        <ShieldAlert className="w-4 h-4 text-red-400" />
                      ) : isSafe ? (
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <ShieldAlert className="w-4 h-4 text-amber-400" />
                      )}
                      <span
                        className={`text-xs font-bold uppercase tracking-wider ${
                          isHigh ? 'text-red-400' : isSafe ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                      >
                        {item.categoryTitle}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {item.demandedAmount && (
                        <span className="px-2 py-0.5 rounded bg-red-600/90 text-white font-mono text-[11px] font-bold">
                          {item.demandedAmount}
                        </span>
                      )}
                      <span className="text-[11px] text-slate-500 font-mono">
                        {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed bg-slate-900/60 p-2 rounded border border-slate-800/40">
                    "{item.text}"
                  </p>

                  <div className="flex items-center justify-between pt-1 text-xs">
                    <button
                      onClick={() => {
                        onSelectHistoryItem(item);
                        onClose();
                      }}
                      className="text-amber-400 hover:text-amber-300 font-medium flex items-center gap-1 transition-colors"
                    >
                      <span>Load in Dictation Shield</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => handleCopyComplaint(item)}
                      className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors flex items-center gap-1.5 font-medium"
                    >
                      {copiedId === item.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-emerald-400">Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-slate-400" />
                          <span>Copy Police Complaint</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer info */}
        <div className="px-5 py-3 border-t border-slate-800 bg-slate-950/80 text-[11px] text-slate-500 flex items-center justify-between">
          <span>Saved securely on your device (localStorage)</span>
          <span>Zero server telemetry</span>
        </div>
      </div>
    </div>
  );
};
