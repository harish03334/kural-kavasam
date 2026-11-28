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
import { analyzeVoiceText, isHandsFreeCommandOnly } from './utils/scamAnalyzer';
import { speechSpeaker } from './utils/speechSynthesis';
import { ScamAnalysis, HistoryItem } from './types';
import { ShieldCheck, Info } from 'lucide-react';

export default function App() {
  const [analysis, setAnalysis] = useState<ScamAnalysis | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(speechSpeaker.getIsMuted());
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
  const [isHandsFreeTriggered, setIsHandsFreeTriggered] = useState<boolean>(false);
  const [isCopiedNotice, setIsCopiedNotice] = useState<boolean>(false);
  const lastSpokenAnalysisRef = useRef<string | null>(null);

  // 100% Dynamic Browser Geolocation hook (zero hardcoded cities)
  const {
    location,
    permissionPromptNotice,
    requestLocation,
    getNearestPoliceMapsUrl,
  } = useUserLocation();

  // Load history from localStorage on startup
  useEffect(() => {
    try {
      const stored = localStorage.getItem('kural_kavasam_history');
      if (stored) {
        setHistory(JSON.parse(stored));
      }
    } catch (e) {
      console.warn('Failed to parse localStorage history:', e);
    }
  }, []);

  // Save history helper
  const saveToHistory = useCallback((text: string, result: ScamAnalysis, lang: 'en-IN' | 'ta-IN') => {
    if (result.threatLevel === 'IDLE' || !text.trim() || isHandsFreeCommandOnly(text)) return;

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

    setHistory((prev) => {
      const filtered = prev.filter((item) => item.text !== text);
      const updated = [newItem, ...filtered].slice(0, 15);
      try {
        localStorage.setItem('kural_kavasam_history', JSON.stringify(updated));
      } catch (err) {
        console.warn('LocalStorage save error:', err);
      }
      return updated;
    });
  }, []);

  const activeTranscriptRef = useRef('');
  const currentLanguageRef = useRef<'en-IN' | 'ta-IN'>('en-IN');

  // Analysis function
  const handleAnalyze = useCallback(
    (textToAnalyze: string) => {
      if (!textToAnalyze || textToAnalyze.trim().length === 0) return;

      // Do not evaluate command phrase as a scam
      if (isHandsFreeCommandOnly(textToAnalyze)) {
        return;
      }

      activeTranscriptRef.current = textToAnalyze;
      const result = analyzeVoiceText(textToAnalyze, location);
      setAnalysis(result);



      // Check if hands-free was detected in text
      if (result.isHandsFreeTrigger) {
        setIsHandsFreeTriggered(true);
        setTimeout(() => setIsHandsFreeTriggered(false), 6000);
      }

      // Fix 1: Always speak clear, audible English safety warning (100% loud on all devices)
      // while all visual on-screen alerts remain bilingual in English and Tamil
      if (
        result.threatLevel !== 'IDLE' &&
        lastSpokenAnalysisRef.current !== textToAnalyze
      ) {
        lastSpokenAnalysisRef.current = textToAnalyze;
        speechSpeaker.speak(result.spokenWarningText);
      }

      saveToHistory(textToAnalyze, result, currentLanguageRef.current);
    },
    [location, saveToHistory]
  );

  // Fix 3: Reliable hands-on voice command:
  // "Send the police command", "send the police complaint", "file a complaint", etc.
  // Never treat as scam transcript. Keep previous transcript intact.
  // Immediately copy illegal cyber FIR draft with live GPS to clipboard.
  // Display prominent Top Action Banner with direct working links for Tamil Nadu Cyber Crime Police Station.
  const handleHandsFreeTrigger = useCallback(() => {
    setIsHandsFreeTriggered(true);
    setIsCopiedNotice(true);

    // Speak exact required announcement in crystal-clear voice
    speechSpeaker.speak('Your cybercrime complaint with live GPS location is copied and ready. Call 1930 immediately to freeze any fraudulent transfer, or tap the screen buttons to email Tamil Nadu Cyber Crime or open the nearest police station on Google Maps.');

    // Ensure we have an active analysis (keep previous scam intent intact!)
    let currentAnalysis = analysis;
    if (!currentAnalysis || currentAnalysis.threatLevel === 'IDLE') {
      const fallbackText =
        activeTranscriptRef.current.trim() ||
        'Urgent incident: Extortion threat detected via Kural Kavasam voice shield.';
      currentAnalysis = analyzeVoiceText(fallbackText, location);
      setAnalysis(currentAnalysis);
    }

    // Immediately copy the illegal cyber FIR draft with live GPS coordinates to the clipboard
    const complaintText = currentAnalysis.policeComplaintDraft.fullReportText;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(complaintText).catch(() => {});
    }

    // Scroll to the immediate police station and cybercrime complaint dossier
    setTimeout(() => {
      const panel = document.getElementById('police-complaint-section');
      if (panel) {
        panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 250);

    // Trigger official complaint email draft to SP Tamil Nadu Cyber Crime Wing
    setTimeout(() => {
      const latStr = location.lat !== null ? location.lat.toFixed(5) : 'Not attached';
      const lngStr = location.lng !== null ? location.lng.toFixed(5) : 'Not attached';
      const areaStr = location.area || location.city || (location.isLiveGps ? 'Live GPS Location' : 'Location Not Detected');
      const subject = encodeURIComponent(
        `URGENT: Legal Cyber FIR Report - ${currentAnalysis?.categoryTitle || 'Extortion & Cyber Fraud'} at GPS [${latStr}, ${lngStr}] (${areaStr})`
      );
      const body = encodeURIComponent(complaintText);
      const to = 'sp-cybercrime.tnpolice@gov.in';
      const cc = 'cwc-cybercrime.tnpolice@gov.in';
      window.location.href = `mailto:${to}?cc=${cc}&subject=${subject}&body=${body}`;
    }, 1200);

    setTimeout(() => setIsHandsFreeTriggered(false), 8000);
  }, [analysis, location]);

  const wisprTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const handleMicBlocked = useCallback(() => {
    setTimeout(() => {
      if (wisprTextareaRef.current) {
        wisprTextareaRef.current.focus();
      }
    }, 120);
  }, []);

  // Voice Shield hook
  const voiceShield = useVoiceShield({
    onAnalyze: handleAnalyze,
    onHandsFreeTrigger: handleHandsFreeTrigger,
    onMicBlocked: handleMicBlocked,
  });

  // Safe non-blocking GPS location trigger when Start Shield is clicked
  const handleToggleVoiceShield = () => {
    if (!voiceShield.isListening) {
      // Trigger navigation.geolocation in a separate non-blocking try-catch
      // so the location permission prompt NEVER blocks the microphone from starting
      setTimeout(() => {
        try {
          requestLocation();
        } catch (err) {
          console.warn('Non-blocking GPS trigger safely caught:', err);
        }
      }, 0);
    }
    voiceShield.toggleListening();
  };

  // Keep language ref updated
  useEffect(() => {
    currentLanguageRef.current = voiceShield.language;
  }, [voiceShield.language]);

  // Keep transcript ref updated
  useEffect(() => {
    if (voiceShield.transcript) {
      activeTranscriptRef.current = voiceShield.transcript;
    }
  }, [voiceShield.transcript]);

  // Dynamically update Legal Cyber FIR Draft when live GPS coordinates arrive
  useEffect(() => {
    if (activeTranscriptRef.current && analysis && analysis.threatLevel !== 'IDLE') {
      const updated = analyzeVoiceText(activeTranscriptRef.current, location);
      setAnalysis(updated);
    }
  }, [location.lat, location.lng, location.area, location.city]);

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

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-amber-500/30 selection:text-amber-200">
      {/* Top Bar Header */}
      <Header
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        onOpenHistory={() => setIsHistoryOpen(true)}
        historyCount={history.length}
      />

      {/* Main Single-Screen Content Container */}
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">


        {/* Hero Branding & Theme Subtext */}
        <div className="text-center space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-[11px] text-amber-400 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            kural kavasam · everyday access for all
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
            Voice Anti-Scam & Digital Arrest Shield
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 max-w-xl mx-auto leading-relaxed">
            Real-time voice protection against digital arrest threats, UPI QR traps, CBI extortion, and banking phishing across India.
          </p>
        </div>

        {/* Prominent Microphone Voice Controller (Top Center) */}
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

        {/* Dictation Box & Quick One-Tap Test Chips */}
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

        {/* Results Card */}
        {analysis && (
          <ResultCard
            analysis={analysis}
            isMuted={isMuted}
            onToggleMute={handleToggleMute}
            language={voiceShield.language}
          />
        )}

        {/* Immediate Nearby Police Station Complaint Card (High Risk or Suspicious) */}
        {analysis && (analysis.threatLevel === 'HIGH_RISK' || analysis.threatLevel === 'SUSPICIOUS') && (
          <PoliceComplaintCard
            analysis={analysis}
            location={location}
            permissionPromptNotice={permissionPromptNotice}
            onRequestLocation={requestLocation}
            getNearestPoliceMapsUrl={getNearestPoliceMapsUrl}
            isHandsFreeTriggered={isHandsFreeTriggered}
          />
        )}

        {/* Everyday Access & Citizen Rights Advisory Section */}
        <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800/80 text-xs text-slate-400 space-y-2">
          <div className="flex items-center gap-2 text-slate-300 font-semibold">
            <Info className="w-4 h-4 text-amber-400" />
            <span>Understanding Digital Arrest & UPI Traps in India</span>
          </div>
          <p className="leading-relaxed">
            Scammers frequently disguise themselves in police uniforms, forged CBI credentials, or send fraudulent QR codes claiming to credit money. Under Indian Law, <strong>no police or court conducts arrests over Skype or WhatsApp, and you NEVER need to scan a QR code or enter your UPI PIN to receive money.</strong>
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

      {/* Footer showing alone: kural kavasam · everyday access for all */}
      <footer className="border-t border-slate-900 py-6 px-4 text-center text-xs text-slate-400 bg-slate-950">
        <div className="max-w-4xl mx-auto flex items-center justify-center gap-2">
          <span className="font-semibold text-slate-300">kural kavasam</span>
          <span>·</span>
          <span>everyday access for all</span>
        </div>
      </footer>

      {/* Recent Checks History Drawer */}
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
