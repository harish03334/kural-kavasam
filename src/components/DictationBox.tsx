/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Play, RotateCcw, Copy, Check, ShieldCheck, AlertTriangle, FileText } from 'lucide-react';

interface DictationBoxProps {
  transcript: string;
  interimText: string;
  isListening: boolean;
  onTranscriptChange: (text: string) => void;
  onAnalyze: (text: string) => void;
  onClear: () => void;
  textareaRef?: React.RefObject<HTMLTextAreaElement | null>;
}

export const DictationBox: React.FC<DictationBoxProps> = ({
  transcript,
  interimText,
  isListening,
  onTranscriptChange,
  onAnalyze,
  onClear,
  textareaRef,
}) => {
  const [copied, setCopied] = React.useState(false);

  // The 4 test chips requested in the brief
  const testChips = [
    {
      id: 'police-jail',
      title: 'Police Jail Threat (₹25,000)',
      labelTamil: 'போலி போலீஸ் மிரட்டல்',
      tag: 'Digital Arrest',
      color: 'hover:border-red-500/50 hover:bg-red-950/20 text-red-300',
      text: 'This is Crime Branch Cyber Crime Police Mumbai. A courier package under your name containing 16 fake passports and MDMA narcotics has been seized by Customs. An arrest warrant has been issued under Section 420. You will be sent to jail immediately unless you pay ₹25,000 clearance penalty to verify your bank account.',
    },
    {
      id: 'bank-otp',
      title: 'Bank Scam: Password & 6-Digit OTP',
      labelTamil: 'வங்கி OTP திருட்டு',
      tag: 'Phishing',
      color: 'hover:border-amber-500/50 hover:bg-amber-950/20 text-amber-300',
      text: 'Dear Customer, your State Bank of India YONO account will be blocked today due to pending KYC verification. Please click the link, enter your net banking password and share the six-digit OTP immediately to avoid account suspension.',
    },
    {
      id: 'tamil-jail',
      title: 'Tamil Tanglish: "jail poduvom 2000 nannu"',
      labelTamil: 'தமிழ் மிரட்டல்',
      tag: 'Tamil Extortion',
      color: 'hover:border-orange-500/50 hover:bg-orange-950/20 text-orange-300',
      text: 'Ungal peyaril illegal narcotics courier pudichirukkom. CBI case file aagiduchu. Jail poduvom 2000 nannu roobai udane Google Pay anupunga illana digital arrest panniduvom.',
    },
    {
      id: 'upi-qr-trap',
      title: 'UPI QR Trap: Scan to Receive ₹15,000 & Enter PIN',
      labelTamil: 'UPI QR கோட் பொறி',
      tag: 'UPI QR Fraud',
      color: 'hover:border-rose-500/50 hover:bg-rose-950/20 text-rose-300',
      text: 'Hello, I want to send you ₹15,000 for your item on OLX. Please scan this GPay QR code on WhatsApp and enter your UPI PIN immediately so the ₹15,000 money gets credited to your account.',
    },
    {
      id: 'safety-electricity',
      title: 'Safe Electricity Bill Payment Notice',
      labelTamil: 'பாதுகாப்பான மின் ரசீது',
      tag: 'Safe Utility',
      color: 'hover:border-emerald-500/50 hover:bg-emerald-950/20 text-emerald-300',
      text: 'Dear consumer, your electricity bill payment of ₹1,420 for consumer number 04-21-9876 has been received successfully on 24-Nov-2026. Transaction ID: TNEB-893421. Power supply is active. Thank you, Tamil Nadu Electricity Board.',
    },
  ];

  const handleSelectChip = (sampleText: string) => {
    onTranscriptChange(sampleText);
    onAnalyze(sampleText);
  };

  const handleCopy = () => {
    const fullText = (transcript + (interimText ? ' ' + interimText : '')).trim();
    if (!fullText) return;
    navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const displayText = transcript + (interimText ? (transcript ? ' ' : '') + interimText : '');

  return (
    <div className="w-full bg-slate-900/90 border border-slate-800 rounded-xl p-4 sm:p-5 shadow-xl">
      {/* Box Header */}
      <div className="flex items-center justify-between gap-4 mb-3">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-amber-400" />
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Wispr Flow Voice Dictation & Input
          </span>
          {isListening && (
            <span className="text-[11px] font-mono text-red-400 animate-pulse flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
              Recording
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {displayText && (
            <>
              <button
                onClick={handleCopy}
                className="p-1.5 text-xs text-slate-400 hover:text-slate-200 transition-colors rounded hover:bg-slate-800"
                title="Copy spoken text"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={onClear}
                className="p-1.5 text-xs text-slate-400 hover:text-red-400 transition-colors rounded hover:bg-slate-800"
                title="Clear input"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Dictation Text Area */}
      <div className="relative">
        <textarea
          ref={textareaRef}
          id="wispr-flow-input"
          rows={3}
          readOnly
          value={displayText}
          placeholder="Speak into your microphone or click test chips above..."
          className="w-full bg-slate-950/90 border border-slate-800 rounded-lg p-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/30 resize-none transition-all leading-relaxed font-sans cursor-default"
        />
        {interimText && (
          <span className="absolute bottom-3 right-3 text-[11px] text-amber-400/80 font-mono italic pointer-events-none">
            transcribing...
          </span>
        )}
      </div>

      {/* Manual Trigger & Character Count */}
      <div className="flex items-center justify-between gap-4 mt-2 mb-4 text-xs text-slate-500">
        <span>
          {displayText.length > 0 ? `${displayText.split(/\s+/).filter(Boolean).length} words · ${displayText.length} characters` : 'Zero cloud API keys required · 100% private in-browser analysis'}
        </span>
        {displayText.trim().length > 0 && (
          <button
            onClick={() => onAnalyze(displayText)}
            className="flex items-center gap-1.5 px-3 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold rounded text-xs transition-colors shrink-0"
          >
            <Play className="w-3 h-3 fill-current" />
            Analyze Now
          </button>
        )}
      </div>

      {/* Four Quick One-Tap Test Chips */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            Quick One-Tap Test Chips (Click to test instantly):
          </span>
          <span className="text-[10px] text-slate-500">
            Real Indian scam scenarios
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {testChips.map((chip, idx) => (
            <button
              key={chip.id}
              onClick={() => handleSelectChip(chip.text)}
              className={`p-2.5 rounded-lg border border-slate-800 bg-slate-950/60 transition-all text-left group flex items-start gap-2.5 ${chip.color}`}
            >
              <div className="mt-0.5 shrink-0">
                {idx === 0 && <AlertTriangle className="w-4 h-4 text-red-400 group-hover:scale-110 transition-transform" />}
                {idx === 1 && <AlertTriangle className="w-4 h-4 text-amber-400 group-hover:scale-110 transition-transform" />}
                {idx === 2 && <AlertTriangle className="w-4 h-4 text-orange-400 group-hover:scale-110 transition-transform" />}
                {idx === 3 && <ShieldCheck className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-200 group-hover:text-white truncate">
                    {chip.title}
                  </span>
                  <span className="text-[10px] font-mono text-slate-500 shrink-0">
                    {chip.tag}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">
                  {chip.text}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
