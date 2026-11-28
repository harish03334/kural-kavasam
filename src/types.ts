/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ThreatLevel = 'HIGH_RISK' | 'SUSPICIOUS' | 'LIKELY_SAFE' | 'IDLE';

export type ScamCategory = 
  | 'DIGITAL_ARREST'
  | 'UPI_QR_PIN_RECEIVE_TRAP'
  | 'BANKING_KYC_PHISHING'
  | 'TAMIL_COERCION'
  | 'COURIER_CUSTOMS_FRAUD'
  | 'UTILITY_BILL_SCAM'
  | 'LOTTERY_PRIZE_FRAUD'
  | 'SAFE_COMMUNICATION'
  | 'UNKNOWN';

export interface ScamAnalysis {
  threatLevel: ThreatLevel;
  category: ScamCategory;
  categoryTitle: string;
  categoryTamil: string;
  demandedAmount: string | null;
  rawAmountNumber: number | null;
  confidenceScore: number; // 0 - 100
  summary: string;
  summaryTamil: string;
  redFlags: string[];
  safetySteps: string[];
  safetyStepsTamil: string[];
  policeComplaintDraft: PoliceComplaint;
  spokenWarningText: string;
  isHandsFreeTrigger: boolean;
}

export interface PoliceComplaint {
  title: string;
  timestamp: string;
  victimLocation: string;
  coordinates: {
    lat: number;
    lng: number;
    accuracy?: number;
  } | null;
  demandedAmount: string | null;
  scamCategory: string;
  suspectedOffenses: string[];
  fullReportText: string;
}

export interface HistoryItem {
  id: string;
  timestamp: number;
  text: string;
  threatLevel: ThreatLevel;
  categoryTitle: string;
  demandedAmount: string | null;
  redFlagsCount: number;
  language: 'en-IN' | 'ta-IN' | 'mixed';
}

export interface UserLocation {
  lat: number | null;
  lng: number | null;
  accuracy: number | null;
  area?: string;
  city?: string;
  state?: string;
  address?: string;
  loading: boolean;
  error?: string;
  isLiveGps: boolean;
}

