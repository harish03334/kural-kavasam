/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { 
  ShieldAlert, 
  Mail, 
  MapPin, 
  PhoneCall, 
  Share2, 
  Globe, 
  Check, 
  X,
  ExternalLink 
} from 'lucide-react';
import { ScamAnalysis, UserLocation } from '../types';

interface TopActionBannerProps {
  analysis: ScamAnalysis;
  location: UserLocation;
  isCopiedNotice: boolean;
  onDismiss: () => void;
  getNearestPoliceMapsUrl: () => string;
}

export const TopActionBanner: React.FC<TopActionBannerProps> = ({
  analysis,
  location,
  isCopiedNotice,
  onDismiss,
  getNearestPoliceMapsUrl,
}) => {
  const complaint = analysis.policeComplaintDraft;
  const latStr = location.lat !== null ? location.lat.toFixed(5) : 'Not attached';
  const lngStr = location.lng !== null ? location.lng.toFixed(5) : 'Not attached';
  const areaStr = location.area || location.city || (location.isLiveGps ? 'Live GPS Location' : (location.error ? 'GPS Permission Needed' : 'Location Not Detected'));

  const emailSubject = encodeURIComponent(
    `URGENT: Legal Cyber FIR Report - ${analysis.categoryTitle} at GPS [${latStr}, ${lngStr}] (${areaStr})`
  );
  const emailBody = encodeURIComponent(complaint.fullReportText);
  const emailHref = `mailto:sp-cybercrime.tnpolice@gov.in?cc=cwc-cybercrime.tnpolice@gov.in&subject=${emailSubject}&body=${emailBody}`;

  const mapsUrl = getNearestPoliceMapsUrl();

  const handleCopyAgain = () => {
    navigator.clipboard.writeText(complaint.fullReportText);
  };

  const handleWhatsApp = () => {
    const savedPhone = localStorage.getItem('kural_kavasam_trusted_phone') || '';
    const cleaned = savedPhone.replace(/\D/g, '');
    const message = `*URGENT: CYBER EXTORTION INCIDENT REPORT*\n\nThreat: ${analysis.categoryTitle}\nLocation: ${areaStr} (GPS: ${latStr}, ${lngStr})\n\n${complaint.fullReportText.slice(0, 900)}...`;
    const encoded = encodeURIComponent(message);
    if (cleaned.length >= 10) {
      const phone = cleaned.length === 10 ? `91${cleaned}` : cleaned;
      window.open(`https://wa.me/${phone}?text=${encoded}`, '_blank');
    } else {
      window.open(`https://wa.me/?text=${encoded}`, '_blank');
    }
  };

  return (
    <div className="w-full bg-gradient-to-r from-red-950 via-slate-900 to-red-950 border-2 border-red-500 rounded-xl p-4 shadow-2xl relative overflow-hidden animate-fadeIn">
      {/* Background glowing indicator */}
      <div className="absolute top-0 right-0 w-72 h-72 bg-red-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Dismiss Button */}
      <button
        onClick={onDismiss}
        className="absolute top-3 right-3 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
        title="Dismiss banner"
      >
        <X className="w-4 h-4" />
      </button>

      {/* Header and Live Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pr-8 mb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-red-600 text-white rounded-lg shrink-0 shadow-lg shadow-red-600/30">
            <ShieldAlert className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black uppercase tracking-wider text-red-400">
                OFFICIAL CYBERCRIME ACTION PROTOCOL ACTIVE
              </span>
              <span className="text-[10px] bg-red-500/20 text-red-300 border border-red-500/40 px-1.5 py-0.2 rounded font-mono font-bold">
                HIGH PRIORITY
              </span>
            </div>
            <h4 className="text-sm sm:text-base font-bold text-white mt-0.5">
              Tamil Nadu Cyber Crime Police Station Emergency Dispatch
            </h4>
          </div>
        </div>

        {/* Live GPS Stamp */}
        <div className="flex items-center gap-2 bg-slate-950/80 border border-slate-800 px-2.5 py-1 rounded text-[11px] font-mono text-emerald-400 shrink-0">
          <MapPin className="w-3.5 h-3.5 text-emerald-400" />
          <span>
            {location.isLiveGps
              ? `GPS: ${latStr}, ${lngStr} (${areaStr})`
              : location.error
              ? 'GPS Permission Needed'
              : location.loading
              ? 'Detecting GPS...'
              : 'GPS Not Attached'}
          </span>
        </div>
      </div>

      {/* Clipboard Copy Confirmation Notice */}
      {isCopiedNotice && (
        <div className="mb-3.5 p-2.5 rounded-lg bg-emerald-950/60 border border-emerald-500/40 flex items-center justify-between gap-2 text-xs text-emerald-300">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              <strong>FIR Draft Copied to Clipboard!</strong> Complete legal incident draft with live GPS coordinates is ready to paste.
            </span>
          </div>
          <button
            onClick={handleCopyAgain}
            className="text-[11px] underline hover:text-emerald-200 shrink-0"
          >
            Copy Again
          </button>
        </div>
      )}

      {/* Direct Working Action Links Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {/* Email SP Tamil Nadu Cyber Crime Wing */}
        <a
          href={emailHref}
          className="flex flex-col items-center justify-center p-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-center transition-all shadow-md group"
        >
          <Mail className="w-4 h-4 mb-1 group-hover:scale-110 transition-transform" />
          <span className="text-[11px] font-bold leading-tight">Email SP TN Police</span>
          <span className="text-[9px] text-red-100 font-mono mt-0.5">sp-cybercrime</span>
        </a>

        {/* Nearest Police Station Google Maps */}
        <a
          href={mapsUrl}
          target="_blank"
          rel="noreferrer"
          className="flex flex-col items-center justify-center p-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-center transition-all shadow-md group"
        >
          <MapPin className="w-4 h-4 mb-1 group-hover:scale-110 transition-transform" />
          <span className="text-[11px] font-bold leading-tight">Nearest Station</span>
          <span className="text-[9px] text-emerald-100 mt-0.5 flex items-center gap-0.5">
            Google Maps <ExternalLink className="w-2.5 h-2.5" />
          </span>
        </a>

        {/* Dial 1903 / 1930 Cyber Helpline */}
        <a
          href="tel:1903"
          className="flex flex-col items-center justify-center p-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-center transition-all shadow-md group"
        >
          <PhoneCall className="w-4 h-4 mb-1 group-hover:bounce" />
          <span className="text-[11px] font-bold leading-tight">Call 1903 / 1930</span>
          <span className="text-[9px] text-amber-100 font-mono mt-0.5">Freeze Fraud</span>
        </a>

        {/* Dial 112 Police Emergency */}
        <a
          href="tel:112"
          className="flex flex-col items-center justify-center p-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-center transition-all shadow-md group"
        >
          <PhoneCall className="w-4 h-4 mb-1 text-red-400 group-hover:animate-bounce" />
          <span className="text-[11px] font-bold leading-tight">Call 112 Emergency</span>
          <span className="text-[9px] text-slate-300 mt-0.5">24/7 Police</span>
        </a>

        {/* National Portal cybercrime.gov.in */}
        <a
          href="https://cybercrime.gov.in"
          target="_blank"
          rel="noreferrer"
          className="flex flex-col items-center justify-center p-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-center transition-all shadow-md group"
        >
          <Globe className="w-4 h-4 mb-1 group-hover:scale-110 transition-transform" />
          <span className="text-[11px] font-bold leading-tight">National Portal</span>
          <span className="text-[9px] text-indigo-100 mt-0.5 flex items-center gap-0.5">
            cybercrime.gov.in <ExternalLink className="w-2.5 h-2.5" />
          </span>
        </a>

        {/* Alert Trusted WhatsApp Contact */}
        <button
          onClick={handleWhatsApp}
          className="flex flex-col items-center justify-center p-2.5 rounded-lg bg-green-700 hover:bg-green-600 text-white text-center transition-all shadow-md group"
        >
          <Share2 className="w-4 h-4 mb-1 group-hover:scale-110 transition-transform" />
          <span className="text-[11px] font-bold leading-tight">Alert Family</span>
          <span className="text-[9px] text-green-100 mt-0.5">WhatsApp</span>
        </button>
      </div>
    </div>
  );
};
