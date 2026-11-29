
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { Header } from './components/Header';
import { VoiceController } from './components/VoiceController';
import { DictationBox } from './components/DictationBox';
import { ResultCard } from './components/ResultCard';
import { PoliceComplaintCard } from './components/PoliceComplaintCard';
import { RecentChecksDrawer } from './components/RecentChecksDrawer';
import { useVoiceShield } from './hooks/useVoiceShield';
import { useUserLocation } from './hooks/useUserLocation';
import {
  analyzeVoiceText,
  isHandsFreeCommandOnly,
} from './utils/scamAnalyzer';
import { speechSpeaker } from './utils/speechSynthesis';
import { ScamAnalysis, HistoryItem } from './types';
import {
  ShieldCheck,
  Info,
  X,
  Copy,
  Mail,
  MapPin,
  Phone,
  FileText,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

export default function App() {
  const [analysis, setAnalysis] = useState<ScamAnalysis | null>(null);
  const [complaintAnalysis, setComplaintAnalysis] =
    useState<ScamAnalysis | null>(null);

  const [isComplaintOpen, setIsComplaintOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(speechSpeaker.getIsMuted());
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isHandsFreeTriggered, setIsHandsFreeTriggered] = useState(false);
  const [isCopiedNotice, setIsCopiedNotice] = useState(false);

  const lastSpokenAnalysisRef = useRef<string | null>(null);
  const activeTranscriptRef = useRef('');
  const currentLanguageRef = useRef<'en-IN' | 'ta-IN'>('en-IN');
  const wisprTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const {
    location,
    permissionPromptNotice,
    requestLocation,
    getNearestPoliceMapsUrl,
  } = useUserLocation();

  // Load history
  useEffect(() => {
    try {
      const stored = localStorage.getItem('kural_kavasam_history');
      if (stored) {
        setHistory(JSON.parse(stored));
      }
    } catch (error) {
      console.warn('History loading error:', error);
    }
  }, []);

  // Save analysis history
  const saveToHistory = useCallback(
    (
      text: string,
      result: ScamAnalysis,
      lang: 'en-IN' | 'ta-IN'
    ) => {
      if (
        result.threatLevel === 'IDLE' ||
        !text.trim() ||
        isHandsFreeCommandOnly(text)
      ) {
        return;
      }

      const newItem: HistoryItem = {
        id: Date.now().toString(),
        timestamp: Date.now(),
        text,
        threatLevel: result.threatLevel,
        categoryTitle: result.categoryTitle,
        demandedAmount: result.demandedAmount,
        redFlagsCount: result.redFlags.length,
        language: lang,
      };

      setHistory((previous) => {
        const filtered = previous.filter(
          (item) => item.text !== text
        );

        const updated = [newItem, ...filtered].slice(0, 15);

        try {
          localStorage.setItem(
            'kural_kavasam_history',
            JSON.stringify(updated)
          );
        } catch (error) {
          console.warn('History saving error:', error);
        }

        return updated;
      });
    },
    []
  );

  // Analyze incoming speech or manual text
  const handleAnalyze = useCallback(
    (textToAnalyze: string) => {
      if (!textToAnalyze?.trim()) return;

      if (isHandsFreeCommandOnly(textToAnalyze)) {
        return;
      }

      activeTranscriptRef.current = textToAnalyze;

      const result = analyzeVoiceText(textToAnalyze, location);

      setAnalysis(result);

      if (result.isHandsFreeTrigger) {
        setIsHandsFreeTriggered(true);

        window.setTimeout(() => {
          setIsHandsFreeTriggered(false);
        }, 6000);
      }

      if (
        result.threatLevel !== 'IDLE' &&
        lastSpokenAnalysisRef.current !== textToAnalyze
      ) {
        lastSpokenAnalysisRef.current = textToAnalyze;
        speechSpeaker.speak(result.spokenWarningText);
      }

      saveToHistory(
        textToAnalyze,
        result,
        currentLanguageRef.current
      );
    },
    [location, saveToHistory]
  );

  // NEW: Open an actual police complaint popup
  const handleHandsFreeTrigger = useCallback(() => {
    let currentAnalysis = analysis;

    if (!currentAnalysis || currentAnalysis.threatLevel === 'IDLE') {
      const fallbackText =
        activeTranscriptRef.current.trim() ||
        'Urgent incident: suspected cyber fraud reported by the user.';

      currentAnalysis = analyzeVoiceText(fallbackText, location);
      setAnalysis(currentAnalysis);
    }

    // Keep a separate snapshot for the complaint popup
    setComplaintAnalysis(currentAnalysis);

    // Open popup immediately
    setIsComplaintOpen(true);
    setIsHandsFreeTriggered(true);
    setIsCopiedNotice(false);

    // Request GPS if not already available
    if (!location.isLiveGps) {
      try {
        requestLocation();
      } catch (error) {
        console.warn('GPS request error:', error);
      }
    }

    speechSpeaker.speak(
      'Your complaint details are ready. Review the complaint and choose copy or email. If money has been lost, call 1930 immediately.'
    );

    window.setTimeout(() => {
      setIsHandsFreeTriggered(false);
    }, 8000);
  }, [analysis, location, requestLocation]);

  // Voice command hook
  const handleMicBlocked = useCallback(() => {
    window.setTimeout(() => {
      wisprTextareaRef.current?.focus();
    }, 120);
  }, []);

  const voiceShield = useVoiceShield({
    onAnalyze: handleAnalyze,
    onHandsFreeTrigger: handleHandsFreeTrigger,
    onMicBlocked: handleMicBlocked,
  });

  // Start and stop voice shield
  const handleToggleVoiceShield = () => {
    if (!voiceShield.isListening) {
      window.setTimeout(() => {
        try {
          requestLocation();
        } catch (error) {
          console.warn('GPS safely unavailable:', error);
        }
      }, 0);
    }

    voiceShield.toggleListening();
  };

  // Keep selected language updated
  useEffect(() => {
    currentLanguageRef.current = voiceShield.language;
  }, [voiceShield.language]);

  // Keep latest transcript updated
  useEffect(() => {
    if (voiceShield.transcript) {
      activeTranscriptRef.current = voiceShield.transcript;
    }
  }, [voiceShield.transcript]);

  // Update analysis after GPS arrives
  useEffect(() => {
    if (
      activeTranscriptRef.current &&
      analysis &&
      analysis.threatLevel !== 'IDLE'
    ) {
      const updated = analyzeVoiceText(
        activeTranscriptRef.current,
        location
      );

      setAnalysis(updated);
    }
  }, [
    location.lat,
    location.lng,
    location.area,
    location.city,
  ]);

  // Also refresh complaint snapshot with updated location
  useEffect(() => {
    if (
      isComplaintOpen &&
      complaintAnalysis &&
      activeTranscriptRef.current
    ) {
      const updated = analyzeVoiceText(
        activeTranscriptRef.current,
        location
      );

      setComplaintAnalysis(updated);
    }
  }, [
    location.lat,
    location.lng,
    location.area,
    location.city,
    isComplaintOpen,
  ]);

  // Copy complaint
  const handleCopyComplaint = async () => {
    if (!complaintAnalysis) return;

    const complaintText =
      complaintAnalysis.policeComplaintDraft.fullReportText;

    try {
      await navigator.clipboard.writeText(complaintText);
      setIsCopiedNotice(true);

      window.setTimeout(() => {
        setIsCopiedNotice(false);
      }, 3000);
    } catch (error) {
      console.error('Clipboard failed:', error);
      alert(
        'Clipboard access failed. Please select and copy the complaint manually.'
      );
    }
  };

  // Email complaint only after user presses the email button
  const handleEmailComplaint = () => {
    if (!complaintAnalysis) return;

    const complaintText =
      complaintAnalysis.policeComplaintDraft.fullReportText;

    const subject = encodeURIComponent(
      `Cybercrime complaint - ${complaintAnalysis.categoryTitle}`
    );

    const body = encodeURIComponent(complaintText);

    const to = 'sp-cybercrime.tnpolice@gov.in';
    const cc = 'cwc-cybercrime.tnpolice@gov.in';

    window.location.href =
      `mailto:${to}?cc=${cc}&subject=${subject}&body=${body}`;
  };

  const handleToggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    speechSpeaker.setMuted(next);
  };

  const handleClearHistory = () => {
    setHistory([]);
    localStorage.removeItem('kural_kavasam_history');
  };

  const handleSelectHistoryItem = (item: HistoryItem) => {
    voiceShield.setManualTranscript(item.text);
    handleAnalyze(item.text);
  };

  const closeComplaint = () => {
    setIsComplaintOpen(false);
    setIsCopiedNotice(false);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-amber-500/30 selection:text-amber-200">

      <Header
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        onOpenHistory={() => setIsHistoryOpen(true)}
        historyCount={history.length}
      />

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">

        {/* Branding */}
        <div className="text-center space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-[11px] text-amber-400 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            kural kavasam · everyday access for all
          </div>

          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
            Voice Anti-Scam & Digital Arrest Shield
          </h1>

          <p className="text-xs sm:text-sm text-slate-400 max-w-xl mx-auto leading-relaxed">
            Real-time voice protection against digital arrest threats,
            UPI QR traps, CBI extortion, and banking phishing across India.
          </p>
        </div>

        {/* Voice controller */}
        <VoiceController
          isListening={voiceShield.isListening}
          language={voiceShield.language}
          audioLevels={voiceShield.audioLevels}
          micSupported={voiceShield.micSupported}
          micBlockedMessage={voiceShield.micBlockedMessage}
          onToggleListening={handleToggleVoiceShield}
          onSwitchLanguage={voiceShield.switchLanguage}
          threatLevel={analysis?.threatLevel || 'IDLE'}
        />

        {/* Transcript */}
        <DictationBox
          transcript={voiceShield.transcript}
          interimText={voiceShield.interimText}
          isListening={voiceShield.isListening}
          textareaRef={wisprTextareaRef}
          onTranscriptChange={voiceShield.setManualTranscript}
          onAnalyze={handleAnalyze}
          onClear={() => {
            voiceShield.setManualTranscript('');
            setAnalysis(null);
          }}
        />

        {/* Analysis results */}
        {analysis && (
          <ResultCard
            analysis={analysis}
            isMuted={isMuted}
            onToggleMute={handleToggleMute}
            language={voiceShield.language}
          />
        )}

        {/* Complaint information for suspicious/high-risk calls */}
        {analysis &&
          (analysis.threatLevel === 'HIGH_RISK' ||
            analysis.threatLevel === 'SUSPICIOUS') && (
            <PoliceComplaintCard
              analysis={analysis}
              location={location}
              permissionPromptNotice={permissionPromptNotice}
              onRequestLocation={requestLocation}
              getNearestPoliceMapsUrl={getNearestPoliceMapsUrl}
              isHandsFreeTriggered={isHandsFreeTriggered}
            />
          )}

        {/* Manual complaint popup button */}
        {analysis &&
          (analysis.threatLevel === 'HIGH_RISK' ||
            analysis.threatLevel === 'SUSPICIOUS') && (
            <button
              onClick={() => {
                setComplaintAnalysis(analysis);
                setIsComplaintOpen(true);
              }}
              className="w-full rounded-xl border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 p-4 flex items-center justify-center gap-2 text-amber-300 font-semibold transition"
            >
              <FileText size={19} />
              View Police Complaint
            </button>
          )}

        {/* Citizen awareness */}
        <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800/80 text-xs text-slate-400 space-y-2">
          <div className="flex items-center gap-2 text-slate-300 font-semibold">
            <Info className="w-4 h-4 text-amber-400" />
            <span>Understanding Digital Arrest & UPI Traps in India</span>
          </div>

          <p className="leading-relaxed">
            Scammers frequently disguise themselves as police officers,
            use forged CBI credentials, or send fraudulent QR codes.
            Police do not conduct arrests over Skype or WhatsApp.
            Never scan a QR code or enter your UPI PIN to receive money.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px] text-slate-400 font-mono">
            <span className="flex items-center gap-1 text-emerald-400">
              <ShieldCheck className="w-3.5 h-3.5" />
              National Cybercrime Helpline: 1930
            </span>
            <span>·</span>
            <span>Emergency Police: 112</span>
            <span>·</span>
            <span>Official Portal: cybercrime.gov.in</span>
          </div>
        </div>
      </main>

      {/* POLICE COMPLAINT MODAL */}
      {isComplaintOpen && complaintAnalysis && (
        <div
          className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
          onClick={closeComplaint}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="complaint-title"
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-slate-900 border border-amber-500/40 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            {/* Modal header */}
            <div className="sticky top-0 z-10 bg-slate-900 border-b border-slate-800 p-4 sm:p-5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-amber-500/15">
                  <ShieldCheck className="text-amber-400" size={25} />
                </div>

                <div>
                  <h2
                    id="complaint-title"
                    className="font-bold text-white text-lg"
                  >
                    Police Complaint Assistant
                  </h2>
                  <p className="text-xs text-slate-400">
                    Kural Kavasam · Cyber Safety
                  </p>
                </div>
              </div>

              <button
                onClick={closeComplaint}
                aria-label="Close complaint"
                className="p-2 rounded-lg hover:bg-slate-800 text-slate-400"
              >
                <X size={22} />
              </button>
            </div>

            <div className="p-4 sm:p-6 space-y-5">

              {/* Risk information */}
              <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <AlertTriangle className="text-red-400" size={20} />
                  <span className="text-red-300 font-bold">
                    Detected Risk: {complaintAnalysis.threatLevel}
                  </span>
                </div>

                <h3 className="text-white font-semibold">
                  {complaintAnalysis.categoryTitle}
                </h3>

                <p className="text-sm text-slate-300 mt-1">
                  Review the detected risk and complaint information
                  before contacting the authorities.
                </p>
              </div>

              {/* GPS information */}
              <div className="rounded-xl bg-slate-800/70 p-4 space-y-2">
                <div className="flex items-center gap-2 text-amber-300 font-semibold">
                  <MapPin size={18} />
                  Location Information
                </div>

                <p className="text-sm text-slate-300">
                  Area: {location.area || location.city || 'Not detected'}
                </p>

                <p className="text-sm text-slate-300">
                  Latitude: {location.lat ?? 'Not available'}
                </p>

                <p className="text-sm text-slate-300">
                  Longitude: {location.lng ?? 'Not available'}
                </p>

                <p className="text-xs text-slate-400">
                  {location.isLiveGps
                    ? 'Live GPS location available'
                    : 'Live GPS location not yet verified'}
                </p>

                {!location.isLiveGps && (
                  <button
                    onClick={requestLocation}
                    className="text-xs text-amber-300 underline"
                  >
                    Request location permission
                  </button>
                )}
              </div>

              {/* Complaint report */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-white font-semibold">
                  <FileText size={19} className="text-amber-400" />
                  Complaint Report
                </div>

                <textarea
                  readOnly
                  value={
                    complaintAnalysis.policeComplaintDraft.fullReportText
                  }
                  rows={12}
                  className="w-full resize-y rounded-xl bg-slate-950 border border-slate-700 p-4 text-xs sm:text-sm text-slate-300 leading-relaxed focus:outline-none focus:border-amber-500"
                />

                <p className="text-xs text-slate-500">
                  This is an AI-generated draft. Verify all details,
                  add any missing incident information, and review it
                  before submitting an official complaint.
                </p>
              </div>

              {/* Action buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

                <button
                  onClick={handleCopyComplaint}
                  className="rounded-xl p-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center justify-center gap-2 transition"
                >
                  {isCopiedNotice ? (
                    <>
                      <CheckCircle2 size={19} />
                      Copied Successfully
                    </>
                  ) : (
                    <>
                      <Copy size={19} />
                      Copy Complaint
                    </>
                  )}
                </button>

                <button
                  onClick={handleEmailComplaint}
                  className="rounded-xl p-3 bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center justify-center gap-2 transition"
                >
                  <Mail size={19} />
                  Prepare Email
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <a
                  href="tel:1930"
                  className="rounded-xl p-3 bg-emerald-600/20 border border-emerald-500/30 text-emerald-300 font-semibold text-center flex items-center justify-center gap-2"
                >
                  <Phone size={18} />
                  Call 1930
                </a>

                <a
                  href="https://cybercrime.gov.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl p-3 bg-slate-800 border border-slate-700 text-white font-semibold text-center flex items-center justify-center gap-2"
                >
                  <ShieldCheck size={18} />
                  Cybercrime Portal
                </a>
              </div>

              <button
                onClick={closeComplaint}
                className="w-full rounded-xl border border-slate-700 p-3 text-slate-400 hover:bg-slate-800 transition"
              >
                Close Complaint
              </button>

            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="border-t border-slate-900 py-6 px-4 text-center text-xs text-slate-400 bg-slate-950">
        <div className="max-w-4xl mx-auto flex items-center justify-center gap-2">
          <span className="font-semibold text-slate-300">
            kural kavasam
          </span>
          <span>·</span>
          <span>everyday access for all</span>
        </div>
      </footer>

      {/* History drawer */}
      <RecentChecksDrawer
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        history={history}
        onSelectHistoryItem={handleSelectHistoryItem}
        onClearHistory={handleClearHistory}
      />

    </div>
  );
}
