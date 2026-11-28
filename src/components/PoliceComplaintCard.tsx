/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  MapPin, 
  ExternalLink, 
  Copy, 
  Check, 
  Share2, 
  Mail, 
  PhoneCall, 
  ShieldAlert, 
  LocateFixed, 
  FileText,
  Sparkles,
  Globe,
  UserCheck,
  AlertTriangle
} from 'lucide-react';
import { ScamAnalysis, UserLocation } from '../types';

interface PoliceComplaintCardProps {
  analysis: ScamAnalysis;
  location: UserLocation;
  permissionPromptNotice: string | null;
  onRequestLocation: () => void;
  getNearestPoliceMapsUrl: () => string;
  isHandsFreeTriggered: boolean;
}

export const PoliceComplaintCard: React.FC<PoliceComplaintCardProps> = ({
  analysis,
  location,
  permissionPromptNotice,
  onRequestLocation,
  isHandsFreeTriggered,
}) => {
  const [copied, setCopied] = useState(false);
  const [portalCopied, setPortalCopied] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [trustedPhone, setTrustedPhone] = useState('');
  const [userTypedArea, setUserTypedArea] = useState('');

  // Automatically call navigator.geolocation when popup opens
  useEffect(() => {
    onRequestLocation();
  }, [onRequestLocation]);

  // Load saved trusted contact number
  useEffect(() => {
    try {
      const savedPhone = localStorage.getItem('kural_kavasam_trusted_phone');
      if (savedPhone) {
        setTrustedPhone(savedPhone);
      }
    } catch {
      // ignore
    }
  }, []);

  const handlePhoneChange = (val: string) => {
    setTrustedPhone(val);
    try {
      localStorage.setItem('kural_kavasam_trusted_phone', val);
    } catch {
      // ignore
    }
  };

  if (analysis.threatLevel === 'LIKELY_SAFE' || analysis.threatLevel === 'IDLE') {
    return null;
  }

  const complaint = analysis.policeComplaintDraft;
  const mapsUrl = 'https://www.google.com/maps/search/cyber+crime+police+station+near+me';

  const hasCoords = location.lat !== null && location.lng !== null;
  const mapsLink = hasCoords ? `https://www.google.com/maps?q=${location.lat},${location.lng}` : '';
  const locDescription = hasCoords
    ? `Approximate location: ${location.lat!.toFixed(5)}° N, ${location.lng!.toFixed(5)}° E (${mapsLink})`
    : userTypedArea.trim()
    ? `Location unavailable (User typed area: ${userTypedArea})`
    : 'Location unavailable';

  const dynamicReportText = complaint.fullReportText
    .replace(/Victim Real-Time Location:[\s\S]*?(?=2\. PERPETRATOR)/, `Victim Real-Time Location: ${locDescription}\n\n`)
    .replace(/Generated with Real GPS Coordinates:[\s\S]*$/, `Google Maps Link: ${mapsLink || 'Location unavailable'}`);

  const handleCopyComplaint = () => {
    navigator.clipboard.writeText(dynamicReportText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  // Direct button to file on the National Portal (cybercrime.gov.in)
  const handleFileOnNationalPortal = () => {
    navigator.clipboard.writeText(dynamicReportText);
    setPortalCopied(true);
    setTimeout(() => setPortalCopied(false), 3000);
    window.open('https://cybercrime.gov.in', '_blank');
  };

  // WhatsApp Alert for Family / Trusted Contact
  const handleWhatsAppSend = () => {
    const message = `*URGENT: CYBER EXTORTION INCIDENT REPORT*\n\nI encountered a suspected cyber scam / digital extortion attempt.\n\n*Incident Details:*\n- Threat: ${analysis.categoryTitle}\n- Demanded Amount: ${analysis.demandedAmount || 'None specified'}\n- Location: ${locDescription}${mapsLink ? '\n- Google Maps: ' + mapsLink : ''}\n\n*Statement / Transcript:*\n"${complaint.fullReportText.slice(0, 900)}..."\n\n_Protected via Kural Kavasam Voice Anti-Scam Shield_`;
    const encoded = encodeURIComponent(message);

    const cleaned = trustedPhone.replace(/\D/g, '');
    if (cleaned.length >= 10) {
      const phoneWithCountry = cleaned.length === 10 ? `91${cleaned}` : cleaned;
      window.open(`https://wa.me/${phoneWithCountry}?text=${encoded}`, '_blank');
    } else {
      window.open(`https://wa.me/?text=${encoded}`, '_blank');
    }
  };

  return (
    <div
      id="police-complaint-section"
      className="w-full bg-slate-900 border-2 border-red-500/60 rounded-xl p-4 sm:p-6 shadow-2xl space-y-5 transition-all scroll-mt-24"
    >
      {/* Hands-Free Voice Trigger Banner if fired */}
      {isHandsFreeTriggered && (
        <div className="p-3.5 bg-gradient-to-r from-amber-500/20 via-red-500/20 to-amber-500/20 border border-amber-500/50 rounded-lg flex items-center gap-3 text-xs text-amber-200 animate-pulse shadow-lg">
          <Sparkles className="w-5 h-5 text-amber-400 shrink-0" />
          <div className="flex-1">
            <strong>Hands-Free Command Triggered:</strong> "Send the police command" detected. Preserved previous scam intent, copied legal FIR to clipboard, and prepared dispatch.
          </div>
        </div>
      )}

      {/* Header and Live GPS Controls */}
      <div className="flex flex-col gap-4 pb-4 border-b border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1 rounded bg-red-500/20 text-red-400">
                <ShieldAlert className="w-4 h-4" />
              </span>
              <h3 className="text-sm sm:text-base font-bold text-white uppercase tracking-wider">
                Cybercrime Complaint Helper
              </h3>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Report this scam
            </p>
            <p className="text-[11px] text-amber-300 font-medium mt-0.5">
              This tool prepares your complaint. You send it from your own phone or email.
            </p>
          </div>

          {/* Live GPS Location Action Button */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={onRequestLocation}
              disabled={location.loading}
              className={`px-3.5 py-2 rounded-lg border text-xs font-bold flex items-center gap-2 transition-all shadow-md ${
                hasCoords
                  ? 'bg-emerald-950/80 border-emerald-500/60 text-emerald-300 hover:bg-emerald-900/60'
                  : location.error
                  ? 'bg-red-950/80 border-red-500/60 text-red-300 hover:bg-red-900/60'
                  : 'bg-amber-500/20 border-amber-500/50 text-amber-300 hover:bg-amber-500/30'
              }`}
            >
              <LocateFixed className={`w-4 h-4 ${location.loading ? 'animate-spin text-amber-400' : ''}`} />
              <span>
                {location.loading
                  ? 'Detecting GPS...'
                  : hasCoords
                  ? 'Location Active'
                  : 'Detect Location'}
              </span>
            </button>
          </div>
        </div>

        {/* Browser Geolocation Prompt Notice */}
        {permissionPromptNotice && (
          <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300 flex items-center gap-2">
            <span className="animate-ping w-2 h-2 rounded-full bg-amber-400 shrink-0" />
            <span>{permissionPromptNotice}</span>
          </div>
        )}

        {/* Dynamic Location Status Card & Fallback Text Input */}
        <div className="p-3.5 bg-slate-950/90 rounded-lg border border-slate-800 text-xs space-y-2">
          {hasCoords ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 mt-0.5 text-emerald-400 shrink-0 animate-pulse" />
                <div className="space-y-0.5">
                  <div className="font-bold text-emerald-300">
                    Approximate location: {location.lat!.toFixed(5)}° N, {location.lng!.toFixed(5)}° E
                  </div>
                  <p className="text-[11px] text-slate-300">
                    Google Maps: <a href={mapsLink} target="_blank" rel="noreferrer" className="text-amber-400 underline">{mapsLink}</a>
                  </p>
                </div>
              </div>
              <button
                onClick={onRequestLocation}
                disabled={location.loading}
                className="self-start sm:self-center px-2.5 py-1 text-[11px] rounded bg-slate-900 border border-slate-700 text-slate-300 hover:text-white transition-colors"
              >
                Refresh
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="font-bold text-red-300">Location unavailable</div>
              <p className="text-[11px] text-slate-400">Please type your area or location below to include it in your complaint:</p>
              <input
                type="text"
                value={userTypedArea}
                onChange={(e) => setUserTypedArea(e.target.value)}
                placeholder="Type your area (e.g. Mylapore, Chennai)..."
                className="bg-slate-900 border border-slate-700 rounded px-3 py-1.5 text-slate-200 placeholder-slate-500 text-xs w-full focus:outline-none focus:border-amber-400"
              />
            </div>
          )}
        </div>
      </div>

      {/* Emergency Helpline Dials (1903 / 1930 & 112) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <a
          href="tel:1903"
          className="flex items-center justify-between p-3 rounded-lg bg-red-600 hover:bg-red-500 text-white font-semibold text-xs sm:text-sm transition-all shadow-lg shadow-red-600/20 group"
        >
          <div className="flex items-center gap-2.5">
            <PhoneCall className="w-4 h-4 group-hover:animate-bounce" />
            <div>
              <div className="font-bold">Dial 1903 / 1930 Cybercrime Helpline</div>
              <div className="text-[10px] text-red-100 font-normal">Immediate Financial Account & UPI Freeze</div>
            </div>
          </div>
          <span className="text-xs font-mono bg-red-700 px-2 py-0.5 rounded">
            Toll-Free
          </span>
        </a>

        <a
          href="tel:112"
          className="flex items-center justify-between p-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs sm:text-sm border border-slate-700 transition-all group"
        >
          <div className="flex items-center gap-2.5">
            <PhoneCall className="w-4 h-4 text-amber-400 group-hover:animate-bounce" />
            <div>
              <div className="font-bold">Dial 112 Police Emergency</div>
              <div className="text-[10px] text-slate-300 font-normal">Immediate Police Intervention & Protection</div>
            </div>
          </div>
          <span className="text-xs font-mono bg-slate-700 px-2 py-0.5 rounded text-amber-300">
            24/7 ERSS
          </span>
        </a>
      </div>

      {/* Action Row: Nearest Police Station on Google Maps & National Portal File & Alert Family */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Nearest Police Station Google Maps */}
        <a
          href={mapsUrl}
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold shadow-md transition-all text-center"
        >
          <MapPin className="w-4 h-4 shrink-0" />
          <span className="truncate">Nearest Station</span>
          <ExternalLink className="w-3.5 h-3.5 opacity-75 shrink-0" />
        </a>

        {/* Direct Button to file on National Portal (cybercrime.gov.in) */}
        <button
          onClick={handleFileOnNationalPortal}
          className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-semibold shadow-md transition-all text-center"
        >
          <Globe className="w-4 h-4 shrink-0" />
          <span className="truncate">{portalCopied ? 'Copied & Opening...' : 'National Portal'}</span>
          <ExternalLink className="w-3.5 h-3.5 opacity-75 shrink-0" />
        </button>

        {/* Alert Family / Trusted Contact via WhatsApp */}
        <button
          onClick={handleWhatsAppSend}
          className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-green-700 hover:bg-green-600 text-white text-xs sm:text-sm font-semibold shadow-md transition-all text-center"
        >
          <Share2 className="w-4 h-4 shrink-0" />
          <span className="truncate">Alert Family</span>
        </button>
      </div>

      {/* Trusted Contact WhatsApp Number Input */}
      <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-slate-300">
          <UserCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Optional Trusted WhatsApp Number (Family / Lawyer / Friend):</span>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="tel"
            value={trustedPhone}
            onChange={(e) => handlePhoneChange(e.target.value)}
            placeholder="e.g. 9840123456 (or leave empty to pick)"
            className="bg-slate-900 border border-slate-700 rounded px-2.5 py-1 text-slate-200 placeholder-slate-500 font-mono text-xs focus:outline-none focus:border-amber-400 w-full sm:w-56"
          />
        </div>
      </div>

      {/* Pre-filled Legal Cyber FIR Preview Block */}
      <div className="border border-slate-800 rounded-lg bg-slate-950 p-3 sm:p-4">
        <div className="flex items-center justify-between gap-3 mb-2">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-amber-400" />
            <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
              Legal Cyber FIR Draft (BNS & IT Act 2000)
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-xs text-amber-400 hover:text-amber-300 font-medium transition-colors"
            >
              {isExpanded ? 'Collapse' : 'Expand Full Draft'}
            </button>
            <button
              onClick={handleCopyComplaint}
              className="flex items-center gap-1.5 px-3 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded text-xs transition-colors shadow-sm"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied to Clipboard!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Police Complaint</span>
                </>
              )}
            </button>
          </div>
        </div>

        <pre
          className={`font-mono text-[11px] sm:text-xs text-slate-300 bg-slate-950/80 p-3 rounded border border-slate-800/80 overflow-x-auto whitespace-pre-wrap leading-relaxed select-all transition-all ${
            isExpanded ? 'max-h-96' : 'max-h-36 overflow-y-hidden'
          }`}
        >
          {complaint.fullReportText}
        </pre>
        {!isExpanded && (
          <div className="text-center mt-1">
            <button
              onClick={() => setIsExpanded(true)}
              className="text-[11px] text-slate-500 hover:text-slate-300"
            >
              ··· Click to preview full legal sections, coordinates & evidence ···
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
