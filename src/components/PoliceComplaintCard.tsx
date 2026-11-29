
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
  AlertTriangle,
} from 'lucide-react';
import { ScamAnalysis, UserLocation } from '../types';

interface PoliceComplaintCardProps {
  analysis: ScamAnalysis;
  location: UserLocation;
  permissionPromptNotice: string | null;
  onRequestLocation: () => void;
  nearestPoliceMapsUrl?: string;
  getNearestPoliceMapsUrl?: () => string;
  isHandsFreeTriggered?: boolean;
}

export const PoliceComplaintCard: React.FC<PoliceComplaintCardProps> = ({
  analysis,
  location,
  permissionPromptNotice,
  onRequestLocation,
  isHandsFreeTriggered = false,
}) => {
  const [copied, setCopied] = useState(false);
  const [portalCopied, setPortalCopied] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [trustedPhone, setTrustedPhone] = useState('');
  const [userTypedArea, setUserTypedArea] = useState('');

  useEffect(() => {
    onRequestLocation();
  }, [onRequestLocation]);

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
  const mapsUrl = 'https://google.com';

  const hasCoords = location.lat !== null && location.lng !== null;
  const mapsLink = 'https://google.com';
  const locDescription = hasCoords
    ? `Approximate location: ${location.lat!.toFixed(5)}° N, ${location.lng!.toFixed(5)}° E (${mapsLink})`
    : userTypedArea.trim()
    ? `Location unavailable (User typed area: ${userTypedArea})`
    : 'Location unavailable';

  const dynamicReportText = complaint.fullReportText
    .replace(
      /Victim Real-Time Location:[\s\S]*?(?=2\. PERPETRATOR)/,
      `Victim Real-Time Location: ${locDescription}\n\n`
    )
    .replace(
      /Generated with Real GPS Coordinates:[\s\S]*$/,
      `Google Maps Link: ${mapsLink}`
    );

  const handleCopyComplaint = () => {
    navigator.clipboard.writeText(dynamicReportText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleFileOnNationalPortal = () => {
    navigator.clipboard.writeText(dynamicReportText);
    setPortalCopied(true);
    setTimeout(() => setPortalCopied(false), 3000);
    window.open('https://cybercrime.gov.in', '_blank');
  };

  const handleWhatsAppSend = () => {
    const message = `*URGENT: CYBER EXTORTION INCIDENT REPORT*\n\nI encountered a suspected cyber scam / digital extortion attempt.\n\n*Incident Details:*\n- Threat: ${analysis.categoryTitle}\n- Demanded Amount: ${analysis.demandedAmount || 'None specified'}\n- Location: ${locDescription}\n- Google Maps: ${mapsLink}\n\n*Statement / Transcript:*\n"${complaint.fullReportText.slice(0, 900)}..."\n\n_Protected via Kural Kavasam Voice Anti-Scam Shield_`;
    const encoded = encodeURIComponent(message);

    const cleaned = trustedPhone.replace(/\D/g, '');
    if (cleaned.length >= 10) {
      const phoneWithCountry = cleaned.length === 10 ? `91${cleaned}` : cleaned;
      window.open(`https://wa.me{phoneWithCountry}?text=${encoded}`, '_blank');
    } else {
      window.open(`https://wa.me{encoded}`, '_blank');
    }
  };

  const subject = encodeURIComponent(
    `URGENT: Legal Cyber FIR Report - ${analysis.categoryTitle}`
  );
  const body = encodeURIComponent(dynamicReportText);
  const mailtoLink = `mailto:sp-cybercrime.tnpolice@gov.in?cc=cwc-cybercrime.tnpolice@gov.in&subject=${subject}&body=${body}`;

  return (
    <div
      id="police-complaint-section"
      className="w-full bg-slate-900 border-2 border-red-500/60 rounded-xl p-4 sm:p-6 shadow-2xl space-y-5 transition-all scroll-mt-24"
    >
      {isHandsFreeTriggered && (
        <div className="p-3.5 bg-gradient-to-r from-amber-500/20 via-red-500/20 to-amber-500/20 border border-amber-500/50 rounded-lg flex items-center gap-3 text-xs text-amber-200 animate-pulse shadow-lg">
          <Sparkles className="w-5 h-5 text-amber-400 shrink-0" />
          <div className="flex-1">
            <strong>Hands-Free Command Triggered:</strong> "Send the police command" detected.
            Preserved previous scam intent, copied legal FIR to clipboard, and prepared dispatch.
          </div>
        </div>
      )}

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
            <p className="text-xs text-slate-400 mt-1">Report this scam</p>
            <p className="text-[11px] text-amber-300 font-medium mt-0.5">
              This tool prepares your complaint. You send it from your own phone or email.
            </p>
          </div>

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
              <LocateFixed
                className={`w-4 h-4 ${location.loading ? 'animate-spin text-amber-400' : ''}`}
              />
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

        {permissionPromptNotice && (
          <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300 flex items-center gap-2">
            <span className="animate-ping w-2 h-2 rounded-full bg-amber-400 shrink-0" />
            <span>{permissionPromptNotice}</span>
          </div>
        )}

        <div className="p-3.5 bg-slate-950/90 rounded-lg border border-slate-800 text-xs space-y-2">
          {hasCoords ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 mt-0.5 text-emerald-400 shrink-0 animate-pulse" />
                <div className="space-y-0.5">
                  <div className="font-bold text-emerald-300">
                    Approximate location: {location.lat!.toFixed(5)}° N,{' '}
                    {location.lng!.toFixed(5)}° E
                  </div>
                  <p className="text-[11px] text-slate-300">
                    Google Maps:{' '}
                    <a
                      href={mapsLink}
                      target="_blank"
                      rel="noreferrer"
                      className="text-amber-400 underline"
                    >
                      {mapsLink}
                    </a>
                  </p>
                </div>
              </div>
              <button
                onClick={onRequestLocation}
                className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-slate-200 border border-slate-700 shrink-0"
              >
                Refresh
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-amber-300 font-semibold">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{location.address}</span>
              </div>
              <input
                type="text"
                value={userTypedArea}
                onChange={(e) => setUserTypedArea(e.target.value)}
                placeholder="Optional: Type your city or area for the FIR draft..."
                className="w-full px-3 py-1.5 rounded bg-slate-900 border border-slate-700 text-slate-200 text-xs focus:outline-none focus:border-amber-500"
              />
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <a
          href="tel:1930"
          className="flex items-center justify-between p-3.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold shadow-lg transition-all"
        >
          <div className="flex items-center gap-2.5">
            <PhoneCall className="w-5 h-5 shrink-0" />
            <div>
              <div className="text-sm">Dial 1930 Cybercrime Helpline</div>
              <div className="text-[11px] text-red-100 font-normal">
                Immediate Financial Account &amp; UPI Freeze
              </div>
            </div>
          </div>
Use code with caution.
Toll-Free

Dial 112 Police Emergency

Immediate Police Intervention & Protection




24/7 ERSS


Nearest Station

{portalCopied ? 'Draft Copied! Opening...' : 'National Portal'}

Alert Family

Optional Trusted WhatsApp Number (Family / Lawyer / Friend):

<input
type="tel"
value={trustedPhone}
onChange={(e) => handlePhoneChange(e.target.value)}
placeholder="e.g. 9840123456 (or leave empty to pick)"
className="flex-1 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
/>
Legal Cyber FIR Draft (BNS & IT Act 2000)


<button
onClick={() => setIsExpanded(!isExpanded)}
className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-slate-300 transition-colors"
>
{isExpanded ? 'Collapse' : 'Expand Full Draft'}


{copied ?  : }
{copied ? 'Copied!' : 'Copy Police Complaint'}



Email SP Cyber Crime


<pre
className={text-[11px] font-mono text-slate-300 whitespace-pre-wrap bg-slate-900/90 p-3 rounded-lg border border-slate-800/80 overflow-x-auto leading-relaxed ${ isExpanded ? '' : 'max-h-48 overflow-y-hidden' }}
>
{dynamicReportText}



);
};

<FollowUp>
Click **Copy** on the code block above, paste it into **`src/components/PoliceComplaintCard.tsx`** on GitHub, and click **Commit changes**—then record your **2.5-minute YouTube walkthrough** on your live Vercel link and paste your **YouTube URL** here!
</FollowUp>
