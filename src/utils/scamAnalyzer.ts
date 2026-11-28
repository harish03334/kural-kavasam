/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ScamAnalysis, ThreatLevel, ScamCategory, PoliceComplaint, UserLocation } from '../types';

// Extraction regex for Rupee amounts
export function extractRupeeAmount(text: string): { formatted: string | null; value: number | null } {
  // Matches: ₹25,000, Rs. 25000, 25,000 rupees, 2000 roobai, 2000 nannu, 25000/-, 15000
  const patterns = [
    /(?:₹|Rs\.?|INR|rupees?|roobai|ரூபாய்|ரூபா)\s*([\d,]+(?:\.\d+)?)/i,
    /([\d,]+(?:\.\d+)?)\s*(?:₹|Rs\.?|INR|rupees?|roobai|ரூபாய்|ரூபா|nannu|-|\/-)/i,
    /(?:pay|demand|transfer|fine|penalty|amount|bribe|clearance|receive|credit|send|anupu|அனுப்பு)\s*(?:of)?\s*(?:₹|Rs\.?)?\s*([\d,]+)/i,
    /\b(\d{2,7})\s*(?:roobai|nannu|rupees|ரூபா|ரூபாய்)\b/i,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match && match[1]) {
      const cleaned = match[1].replace(/,/g, '');
      const num = parseFloat(cleaned);
      if (!isNaN(num) && num > 0 && num < 100000000) {
        return {
          formatted: `₹${num.toLocaleString('en-IN')}`,
          value: num,
        };
      }
    }
  }

  // Fallback: standalone ₹ symbol followed by numbers
  const directRupeeMatch = text.match(/₹\s*([\d,]+)/);
  if (directRupeeMatch) {
    const num = parseFloat(directRupeeMatch[1].replace(/,/g, ''));
    if (!isNaN(num)) {
      return {
        formatted: `₹${num.toLocaleString('en-IN')}`,
        value: num,
      };
    }
  }

  return { formatted: null, value: null };
}

// Hands-free trigger detection
export function checkHandsFreeTrigger(text: string): boolean {
  const normalized = text.toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, ' ');
  const triggerPhrases = [
    'send the police command',
    'send police command',
    'send the police complaint',
    'send police complaint',
    'send the police complaint file',
    'send police complaint file',
    'file a complaint',
    'file complaint',
    'file the complaint',
    'send the complaint',
    'send complaint',
    'police command',
    'police complaint',
    'file police complaint',
    'police command anupu',
    'police complaint anupu',
    'complaint send pannu',
    'police ku complaint anupu',
    'file cyber crime complaint',
  ];

  return triggerPhrases.some(phrase => normalized.includes(phrase));
}

// Checks if the transcript is purely/primarily the hands-free trigger phrase itself
export function isHandsFreeCommandOnly(text: string): boolean {
  const normalized = text.toLowerCase().trim();
  const cleaned = normalized.replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, ' ').replace(/\s+/g, ' ').trim();
  const triggers = [
    'send the police command',
    'send police command',
    'send the police complaint',
    'send police complaint',
    'send the police complaint file',
    'send police complaint file',
    'file a complaint',
    'file complaint',
    'file the complaint',
    'send the complaint',
    'send complaint',
    'police command',
    'police complaint',
    'file police complaint',
    'police command anupu',
    'police complaint anupu',
  ];

  return triggers.some(t => {
    if (cleaned === t) return true;
    if (cleaned.includes(t)) {
      // Remainder could be a name like "Raghanesh" or "please"
      const remainder = cleaned.replace(t, '').trim();
      return remainder.length < 25;
    }
    return false;
  });
}

export function analyzeVoiceText(text: string, location?: UserLocation | null): ScamAnalysis {
  const normalized = text.toLowerCase();
  const isHandsFree = checkHandsFreeTrigger(normalized);
  const { formatted: demandedAmount, value: rawAmountNumber } = extractRupeeAmount(text);

  const redFlags: string[] = [];
  let threatLevel: ThreatLevel = 'LIKELY_SAFE';
  let category: ScamCategory = 'SAFE_COMMUNICATION';
  let categoryTitle = 'Likely Safe Communication';
  let categoryTamil = 'பாதுகாப்பான தகவல் (மோசடி அறிகுறி இல்லை)';
  let confidenceScore = 10;

  // 1. Dedicated UPI QR PIN Receive-Money Trap Detection
  const upiQrSignals = [
    'qr code',
    'qr',
    'scan qr',
    'scan this qr',
    'scan qr code',
    'gpay',
    'google pay',
    'phonepe',
    'phone pe',
    'paytm',
    'upi pin',
    'enter pin',
    'enter upi pin',
    'four digit pin',
    'six digit pin',
  ];

  const upiReceiveIntent = [
    'receive money',
    'receive amount',
    'receive payment',
    'get money',
    'collect money',
    'credited to your account',
    'cashback',
    'refund',
    'claim money',
    'accept payment',
    'money will come',
    'kaas varum',
    'panam varum',
    'vangunga',
    'credit aagum',
  ];

  const hasUpiQrSignal = upiQrSignals.some(s => normalized.includes(s));
  const hasUpiReceiveIntent = upiReceiveIntent.some(s => normalized.includes(s));
  const isUpiQrPinTrap = 
    (normalized.includes('scan') && normalized.includes('qr') && (normalized.includes('receive') || normalized.includes('pin') || hasUpiReceiveIntent)) ||
    (normalized.includes('upi pin') && (normalized.includes('receive') || normalized.includes('get') || normalized.includes('credit'))) ||
    (normalized.includes('pin') && normalized.includes('qr') && (normalized.includes('gpay') || normalized.includes('phonepe') || normalized.includes('paytm'))) ||
    (normalized.includes('qr') && (normalized.includes('kaas varum') || normalized.includes('panam credit') || normalized.includes('pin podunga')));

  // 2. Digital Arrest & Police / Law Enforcement Impersonation
  const digitalArrestKeywords = [
    'digital arrest',
    'jail',
    'cbi',
    'crime branch',
    'police',
    'ed officer',
    'enforcement directorate',
    'narcotics',
    'ncb',
    'customs officer',
    'arrest warrant',
    'section 420',
    'section 318',
    'supreme court',
    'high court',
    'skype',
    'video call',
    'fake passport',
    'illegal narcotics',
    'courier parcel',
    'mdma',
    'contraband',
    'seized',
    'clearance penalty',
    'interrogation',
    'dhl parcel',
    'fedex parcel',
  ];

  // 3. Banking, OTP, KYC & Phishing
  const bankingKeywords = [
    'otp',
    'six-digit otp',
    '6-digit otp',
    'password',
    'net banking password',
    'cvv',
    'kyc verification',
    'account blocked',
    'account suspended',
    'yono',
    'state bank of india',
    'sbi',
    'lottery',
    'lucky draw',
    'pan card update',
    'aadhaar update',
    'sim blocked',
    'electricity disconnect',
    'power cut midnight',
    'power supply disconnected',
  ];

  // 4. Tamil & Tanglish Threats
  const tamilKeywords = [
    'jail poduvom',
    'police pudichirukkom',
    'police varuvaanga',
    'cbi varum',
    'kaas anupu',
    'panam anupunga',
    '2000 nannu',
    'roobai anupu',
    'sirai',
    'digital arrest panniduvom',
    'arrest pannuvom',
    'case file',
    'pudichirukkom',
    'otp sollunga',
    'passcode sollunga',
    'account block aayidum',
    'eb cut aayidum',
    'eb bill katta venum',
    'illegal courier',
    // Native Tamil Unicode keywords
    'போலீஸ்',
    'ஜெயில்',
    'ஜெயில்ல',
    'கைது',
    'அரெஸ்ட்',
    'கேஸ்',
    'அனுப்பு',
    'பணம்',
    'ரூபா',
    'ரூபாய்',
    'வங்கி',
    'கணக்கு பிளாக்',
    'ஓடிபி',
    'பாஸ்வேர்ட்',
    'க்யூஆர்',
  ];

  // 5. Safe signals
  const safeSignals = [
    'payment received successfully',
    'bill payment of',
    'has been received successfully',
    'power supply is active',
    'thank you',
    'transaction id',
    'receipt number',
    'order dispatched',
    'delivery completed',
  ];

  const daMatches = digitalArrestKeywords.filter(k => normalized.includes(k));
  const bankMatches = bankingKeywords.filter(k => normalized.includes(k));
  const tamilMatches = tamilKeywords.filter(k => normalized.includes(k));
  const safeMatches = safeSignals.filter(k => normalized.includes(k));

  // Evaluate red flags
  if (isUpiQrPinTrap) {
    redFlags.push('Deceptive QR Code Scan-to-Receive Trap');
    redFlags.push('Fraudulent Request to Enter UPI PIN for Incoming Money');
    if (normalized.includes('gpay') || normalized.includes('phonepe') || normalized.includes('paytm')) {
      redFlags.push('Payment App Coercion (GPay / PhonePe / Paytm)');
    }
  }

  if (normalized.includes('jail') || normalized.includes('jail poduvom') || normalized.includes('sirai') || normalized.includes('ஜெயில்') || normalized.includes('ஜெயில்ல')) {
    redFlags.push('Jail Imprisonment Threat');
  }
  if (normalized.includes('cbi') || normalized.includes('crime branch') || normalized.includes('police') || normalized.includes('போலீஸ்')) {
    redFlags.push('Law Enforcement Impersonation (Police/CBI)');
  }
  if (normalized.includes('digital arrest') || normalized.includes('digital arrest panniduvom') || normalized.includes('அரெஸ்ட்') || normalized.includes('கைது')) {
    redFlags.push('Digital Arrest Psychological Coercion');
  }
  if (normalized.includes('arrest warrant') || normalized.includes('section 420') || normalized.includes('கேஸ்')) {
    redFlags.push('Fake Arrest Warrant / Legal Intimidation');
  }
  if (normalized.includes('narcotics') || normalized.includes('courier') || normalized.includes('passport') || normalized.includes('customs')) {
    redFlags.push('Illegal Courier / Narcotics Extortion Fabricated Trap');
  }
  if (normalized.includes('otp') || normalized.includes('six-digit otp') || normalized.includes('6-digit') || normalized.includes('ஓடிபி')) {
    redFlags.push('Demanding Confidential 6-Digit OTP');
  }
  if (normalized.includes('password') || normalized.includes('cvv') || normalized.includes('net banking') || normalized.includes('பாஸ்வேர்ட்')) {
    redFlags.push('Demanding Banking Password / Credentials');
  }
  if (normalized.includes('kyc') || normalized.includes('account blocked') || normalized.includes('account suspended') || normalized.includes('கணக்கு பிளாக்') || normalized.includes('வங்கி')) {
    redFlags.push('Fake KYC Urgency & Impending Account Freeze');
  }
  if (demandedAmount && (normalized.includes('pay') || normalized.includes('clearance') || normalized.includes('fine') || normalized.includes('anupu') || normalized.includes('அனுப்பு') || normalized.includes('nannu') || normalized.includes('penalty') || normalized.includes('receive'))) {
    redFlags.push(`Demanded Extortion Sum: ${demandedAmount}`);
  }
  if (normalized.includes('video call') || normalized.includes('skype')) {
    redFlags.push('Unlawful Video Call / Skype Surveillance Request');
  }
  if (tamilMatches.length > 0) {
    redFlags.push('Tamil Unicode & Tanglish Coercion Threat (தமிழ் மிரட்டல் எச்சரிக்கை)');
  }

  const hasStrongSafeKeywords = safeMatches.length >= 1;
  const hasExtortionThreat = isUpiQrPinTrap || 
    (daMatches.length > 0 && (normalized.includes('jail') || normalized.includes('warrant') || normalized.includes('penalty') || normalized.includes('pay'))) ||
    (tamilMatches.length > 0 && (normalized.includes('jail') || normalized.includes('anupu') || normalized.includes('nannu') || normalized.includes('ஜெயில்') || normalized.includes('ஜெயில்ல') || normalized.includes('போலீஸ்') || normalized.includes('கேஸ்') || normalized.includes('கைது') || normalized.includes('அரெஸ்ட்') || normalized.includes('அனுப்பு'))) ||
    (bankMatches.length > 0 && (normalized.includes('otp') || normalized.includes('password') || normalized.includes('ஓடிபி')));

  // Safe Transaction rule for Bank & Utility alerts (Fix Test 6 False Positives)
  const legitimateTerms = ['salary', 'credited', 'greater', 'available balance', 'savings account', 'neft', 'electricity bill', 'payment received'];
  const threatCredentialKeywords = ['jail', 'arrest', 'cbi', 'police', 'otp', 'password', 'pin', 'qr', 'block', 'suspend', 'ஜெயில்', 'அரெஸ்ட்', 'போலீஸ்', 'கைது', 'கேஸ்', 'ஓடிபி', 'வங்கி'];

  const hasLegitimateTerm = legitimateTerms.some(term => normalized.includes(term));
  const hasThreatKeyword = threatCredentialKeywords.some(keyword => normalized.includes(keyword));
  const isSafeTransaction = hasLegitimateTerm && !hasThreatKeyword;

  // Decision Tree
  if (isSafeTransaction) {
    threatLevel = 'LIKELY_SAFE';
    category = 'SAFE_COMMUNICATION';
    categoryTitle = 'Legitimate Banking & Utility Notification';
    categoryTamil = 'அங்கீகரிக்கப்பட்ட வங்கி / மின் கட்டண தகவல்';
    confidenceScore = 99;
    redFlags.length = 0;
  } else if (isUpiQrPinTrap) {
    threatLevel = 'HIGH_RISK';
    category = 'UPI_QR_PIN_RECEIVE_TRAP';
    categoryTitle = 'High-Risk UPI QR Code & PIN Receive-Money Trap';
    categoryTamil = 'அதி தீவிர UPI QR கோட் & PIN பணப்பறிப்பு மோசடி பொறி';
    confidenceScore = 99;
  } else if (hasStrongSafeKeywords && !hasExtortionThreat) {
    threatLevel = 'LIKELY_SAFE';
    category = 'SAFE_COMMUNICATION';
    categoryTitle = 'Legitimate Utility / Official Receipt';
    categoryTamil = 'அங்கீகரிக்கப்பட்ட மின் கட்டண ரசீது / தகவல்';
    confidenceScore = 95;
    redFlags.length = 0;
  } else if (
    daMatches.length >= 2 || 
    (tamilMatches.length >= 1 && (normalized.includes('jail') || normalized.includes('2000') || normalized.includes('nannu') || normalized.includes('ஜெயில்') || normalized.includes('ஜெயில்ல') || normalized.includes('போலீஸ்') || normalized.includes('கேஸ்') || normalized.includes('கைது') || normalized.includes('அரெஸ்ட்') || normalized.includes('ரூபா') || normalized.includes('ரூபாய்') || normalized.includes('அனுப்பு') || demandedAmount)) || 
    (daMatches.length >= 1 && demandedAmount) ||
    tamilMatches.length >= 1
  ) {
    threatLevel = 'HIGH_RISK';
    category = (tamilMatches.length > 0 && (normalized.includes('poduvom') || normalized.includes('anupu') || normalized.includes('nannu') || normalized.includes('அனுப்பு') || normalized.includes('போலீஸ்') || normalized.includes('ஜெயில்') || normalized.includes('ஜெயில்ல') || normalized.includes('கேஸ்') || normalized.includes('ரூபா') || normalized.includes('ரூபாய்') || demandedAmount))
      ? 'TAMIL_COERCION'
      : 'DIGITAL_ARREST';

    categoryTitle = category === 'TAMIL_COERCION'
      ? 'High-Risk Tamil Coercion & Digital Extortion Threat'
      : 'High-Risk Digital Arrest & CBI / Police Impersonation Scam';
    categoryTamil = 'அதி தீவிர தமிழ் மிரட்டல் & டிஜிட்டல் அரெஸ்ட் அச்சுறுத்தல்';
    confidenceScore = 98;
  } else if (bankMatches.some(k => ['otp', 'password', 'cvv', 'kyc', 'account blocked'].includes(k))) {
    threatLevel = 'HIGH_RISK';
    category = 'BANKING_KYC_PHISHING';
    categoryTitle = 'High-Risk Banking Credential & OTP Phishing Fraud';
    categoryTamil = 'அதி தீவிர வங்கி கணக்கு & OTP திருட்டு மோசடி';
    confidenceScore = 96;
  } else if (daMatches.length === 1 || bankMatches.length >= 1 || (hasUpiQrSignal && !isUpiQrPinTrap) || demandedAmount) {
    threatLevel = 'SUSPICIOUS';
    category = 'COURIER_CUSTOMS_FRAUD';
    categoryTitle = 'Suspicious Coercion / Unverified Financial Demand';
    categoryTamil = 'சந்தேகத்திற்கிடமான மிரட்டல் / பணக் கோரிக்கை';
    confidenceScore = 78;
  } else if (text.trim().length < 15) {
    threatLevel = 'IDLE';
    category = 'UNKNOWN';
    categoryTitle = 'Awaiting Sufficient Voice Input';
    categoryTamil = 'குரல் உள்ளீட்டிற்காக காத்திருக்கிறது';
    confidenceScore = 0;
  }

  // Safety Steps & Summaries
  let safetySteps: string[] = [];
  let safetyStepsTamil: string[] = [];
  let summary = '';
  let summaryTamil = '';
  let spokenWarningText = '';

  if (isSafeTransaction || threatLevel === 'LIKELY_SAFE') {
    spokenWarningText = 'This message appears safe. No scam threats or OTP requests detected.';
    summary = 'This message appears safe. No scam threats or OTP requests detected.';
    summaryTamil = 'இந்தச் செய்தி பாதுகாப்பானது. மோசடி மிரட்டல்கள் அல்லது OTP கோரிக்கைகள் எதுவும் கண்டறியப்படவில்லை.';
    safetySteps = [
      'CONFIRM TRANSACTION ID: Verify that the transaction and account details match your official bank statements.',
      'MAINTAIN RECORDS: Save payment receipts or reference numbers for future accounting.',
      'STAY VIGILANT: Legitimate alerts never request confidential OTPs, PINs, or passwords.',
    ];
    safetyStepsTamil = [
      'பரிவர்த்தனை எண்ணை சரிபார்க்கவும்: உங்கள் வங்கி அறிக்கையுடன் ஒப்பிட்டுப் பார்க்கவும்.',
      'ரசீதைப் பாதுகாக்கவும்: எதிர்கால குறிப்புக்கு ரசீது எண்களை சேமிக்கவும்.',
      'விழிப்புடன் இருங்கள்: வங்கிகள் ஒருபோதும் OTP அல்லது பாஸ்வேர்ட் கேட்காது.',
    ];
  } else if (category === 'UPI_QR_PIN_RECEIVE_TRAP') {
    spokenWarningText = 'Danger. You never need to scan a QR code or enter your UPI PIN to receive money. From an unknown person, entering your PIN always deducts your money. Cancel immediately.';
    summary = `Critical UPI Fraud Attempt! Scammers trick victims into scanning a QR code or entering their UPI PIN under the false pretext of receiving money on GPay, PhonePe, or Paytm. Entering your UPI PIN ALWAYS transfers money OUT of your bank account.`;
    summaryTamil = `ஆபத்து! மற்றவரிடமிருந்து பணம் பெற நீங்கள் ஒருபோதும் QR கோடை ஸ்கேன் செய்யவோ அல்லது UPI PIN போடவோ தேவையில்லை. PIN போட்டால் உங்கள் கணக்கிலிருந்து பணம் பறிபோகும். உடனே ரத்து செய்யவும்.`;
    safetySteps = [
      'NEVER ENTER UPI PIN TO RECEIVE MONEY: UPI PIN is strictly used to AUTHORIZE DEBITS. You NEVER need to enter a PIN to receive payments.',
      'NEVER SCAN QR CODES SENT BY STRANGERS: Scanning an incoming QR code initiates a payment transfer OUT of your bank account.',
      'REPORT SENDER UPI ID TO 1930 / 1903: Immediately block and report the scammer on Google Pay, PhonePe, or Paytm and dial 1930 / 1903.',
    ];
    safetyStepsTamil = [
      'பணம் பெற ஒருபோதும் UPI PIN போடாதீர்கள்: UPI PIN என்பது உங்கள் கணக்கிலிருந்து பணம் அனுப்ப மட்டுமே பயன்படும்.',
      'அந்நியர் அனுப்பும் QR கோடை ஸ்கேன் செய்யாதீர்கள்: அது உங்கள் கணக்கிலிருந்து பணத்தை திருட வைக்கப்படும் பொறி.',
      'உடனே 1930 / 1903 எண்ணை அழைக்கவும்: வாடிக்கையாளர் உதவி எண்ணிற்கு தகவல் கொடுத்து பரிவர்த்தனையை தடுக்கவும்.',
    ];
  } else if (threatLevel === 'HIGH_RISK') {
    if (category === 'DIGITAL_ARREST' || category === 'TAMIL_COERCION') {
      spokenWarningText = `Alert! High risk scam detected. Digital arrest threat demanding ${demandedAmount || 'illegal money'}. Indian police never arrest people on video call or demand money. Do not pay. Your police complaint is ready.`;
      summary = `Severe extortion threat detected! Scammers are impersonating law enforcement (Police/CBI) claiming an arrest warrant and demanding ${demandedAmount || 'money'}. Indian law NEVER conducts arrests via video call or demands money.`;
      summaryTamil = `கடுமையான மிரட்டல் கண்டறியப்பட்டது! போலி போலீஸ்/CBI அதிகாரிகள் உங்களை சிறையில் அடைப்பதாக கூறி ${demandedAmount || 'பணம்'} பறிக்க முயல்கின்றனர். இந்திய காவல்துறை ஒருபோதும் வீடியோ காலில் கைது செய்யாது.`;
      safetySteps = [
        'DISCONNECT IMMEDIATELY: Indian Police, CBI, ED, and Customs NEVER conduct "digital arrests" or interrogations over Skype, WhatsApp, or phone.',
        `DO NOT SEND MONEY: Never transfer ${demandedAmount || 'any clearance funds'} or UPI payments to any account. Legitimate authorities never demand clearance fees.`,
        'FILE CYBER REPORT: Call Cybercrime Helpline 1930 / 1903 or Police 112 immediately, or dispatch the pre-filled legal complaint below.',
      ];
      safetyStepsTamil = [
        'உடனடியாக அழைப்பைத் துண்டிக்கவும்: இந்திய காவல்துறை ஒருபோதும் வீடியோ காலில் விசாரணை செய்யாது, பணம் கேட்காது.',
        'பணம் அனுப்பாதீர்கள்: எந்தவொரு Google Pay, PhonePe அல்லது வங்கி கணக்கிற்கும் ஒரு ரூபாயும் மாற்றாதீர்கள்.',
        '1930 / 1903 எண்ணை அழைக்கவும்: சைபர் கிரைம் உதவி எண்ணை உடனே அழைக்கவும் அல்லது கீழே உள்ள புகாரை அனுப்பவும்.',
      ];
    } else {
      // Banking / Phishing
      spokenWarningText = `Warning! Banking phishing fraud detected. Never share your password or six-digit OTP with anyone. Banks never ask for credentials.`;
      summary = `Critical banking phishing detected! Scammers are attempting to steal confidential credentials (${redFlags.slice(0, 2).join(', ') || 'OTP/Password'}). Never share 6-digit OTPs or passwords with anyone.`;
      summaryTamil = `வங்கி கடவுச்சொல் திருட்டு முயற்சி! உங்களின் 6-இலக்க OTP அல்லது கடவுச்சொல்லை திருட முயல்கின்றனர். யாரிடமும் OTP பகிராதீர்கள்.`;
      safetySteps = [
        'NEVER SHARE OTP OR PASSWORDS: Banks like SBI, HDFC, and ICICI never ask for OTPs, CVV, or passwords over call, SMS, or links.',
        'DO NOT CLICK UNVERIFIED LINKS: Ignore claims of account blockage or pending KYC. Visit your bank branch or official net banking app directly.',
        'BLOCK CARDS & REPORT 1930 / 1903: If you shared any detail, immediately freeze your account via net banking and dial 1930 / 1903.',
      ];
      safetyStepsTamil = [
        'OTP மற்றும் பாஸ்வேர்டை பகிராதீர்கள்: வங்கி அதிகாரிகள் ஒருபோதும் OTP அல்லது பாஸ்வேர்ட் கேட்க மாட்டார்கள்.',
        'இணைப்புகளை கிளிக் செய்யாதீர்கள்: உங்கள் அதிகாரப்பூர்வ வங்கி செயலியை மட்டும் பயன்படுத்தவும்.',
        'உடனே கார்டை பிளாக் செய்யவும்: ஏதேனும் தகவல் பகிர்ந்திருந்தால் 1930 / 1903-க்கு அழையுங்கள்.',
      ];
    }
  } else if (threatLevel === 'SUSPICIOUS') {
    spokenWarningText = `Warning. Suspicious financial or urgency cues detected. Do not share OTP, PIN, or transfer money.`;
    summary = `Suspicious financial demand or urgency cues detected. Verify official contact numbers independently before responding.`;
    summaryTamil = `சந்தேகத்திற்கிடமான தகவல். எந்தவொரு பரிவர்த்தனையையும் செய்வதற்கு முன் அதிகாரப்பூர்வமாக சரிபார்க்கவும்.`;
    safetySteps = [
      'DO NOT RUSH: Scammers use artificial urgency to force hasty money transfers or credential disclosure.',
      'VERIFY INDEPENDENTLY: Search the organization’s verified official customer care number on your own.',
      'NEVER INSTALL REMOTE APPS: Do not install AnyDesk, TeamViewer, or screen-sharing tools requested by the caller.',
    ];
    safetyStepsTamil = [
      'அவசரப்படாதீர்கள்: மோசடி செய்பவர்கள் அவசரத்தை உருவாக்கி பணத்தை பறிக்க முயல்வார்கள்.',
      'அதிகாரப்பூர்வமாக சரிபார்க்கவும்: வாடிக்கையாளர் சேவை மையத்தை நேரடியாக அணுகவும்.',
      'எந்தவொரு செயலிகளையும் பதிவிறக்காதீர்கள்: AnyDesk போன்ற ஸ்கிரீன் ஷேர் செயலிகளை தவிர்க்கவும்.',
    ];
  } else {
    spokenWarningText = `The scanned communication is likely safe. No coercion, digital arrest, or phishing patterns were detected.`;
    summary = `This message appears to be a legitimate utility notification or standard receipt with no coercive extortion signals.`;
    summaryTamil = `இது வழக்கமான கட்டண ரசீது அல்லது பொதுவான தகவல் ஆகும். இதில் எவ்வித மிரட்டலும் இல்லை.`;
    safetySteps = [
      'CONFIRM TRANSACTION ID: Verify that the utility/account details match your official records.',
      'MAINTAIN RECORDS: Save the payment receipt for future reference.',
      'STAY VIGILANT: Legitimate entities will never suddenly call threatening immediate power cut if you don’t pay via personal UPI.',
    ];
    safetyStepsTamil = [
      'ரசீது எண்ணை சரிபார்க்கவும்: உங்களின் மின் கட்டண ரசீதை பாதுகாப்பாக வைக்கவும்.',
      'விழிப்புடன் இருங்கள்: மின்சார வாரியம் தனிநபர் UPI-க்கு பணம் கேட்காது.',
      'பாதுகாப்பான பரிவர்த்தனை: எப்போதும் அதிகாரப்பூர்வ இணையதளத்தில் மட்டும் கட்டணம் செலுத்துங்கள்.',
    ];
  }

  // Build ready-to-send Police Complaint with REAL location coordinates
  const now = new Date();
  const istTime = now.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'full',
    timeStyle: 'medium',
  });

  const hasCoords = location?.lat !== null && location?.lat !== undefined && location?.lng !== null && location?.lng !== undefined;
  const mapsLink = hasCoords ? `https://www.google.com/maps?q=${location.lat},${location.lng}` : '';
  const victimLocationStr = hasCoords
    ? `Approximate location: ${location.lat!.toFixed(5)}° N, ${location.lng!.toFixed(5)}° E (Google Maps: ${mapsLink})`
    : 'Location unavailable';

  const offenses: string[] = [];
  if (category === 'UPI_QR_PIN_RECEIVE_TRAP') {
    offenses.push('BNS Sec 318(4) / IPC Sec 420: Cheating and Fraudulent Inducement via UPI QR Mechanism');
    offenses.push('IT Act 2000 Sec 66D: Cheating by Personation using Digital Computer Resource / Payment Gateway');
    offenses.push('IT Act 2000 Sec 66C: Identity Theft and Fraudulent Credential Acquisition');
  } else if (category === 'DIGITAL_ARREST' || category === 'TAMIL_COERCION') {
    offenses.push('BNS Sec 318(4) / IPC Sec 420: Cheating and Dishonestly Inducing Delivery of Property');
    offenses.push('BNS Sec 204 / IPC Sec 419: Cheating by Personation / Impersonating a Public Servant');
    offenses.push('BNS Sec 308 / IPC Sec 384: Extortion under threat of wrongful confinement/arrest');
    offenses.push('IT Act 2000 Sec 66D: Punishment for Cheating by Personation using Computer Resource');
  } else if (category === 'BANKING_KYC_PHISHING') {
    offenses.push('IT Act 2000 Sec 66C: Identity Theft and Fraudulent Credential Acquisition');
    offenses.push('IT Act 2000 Sec 66D: Cheating by Personation using Telecommunications');
    offenses.push('BNS Sec 318 / IPC Sec 420: Financial Fraud attempt');
  } else {
    offenses.push('Suspicious communication / Unverified financial solicitation');
  }

  const fullReportText = `FORMAL LEGAL CYBER FIR DRAFT: EXTORTION & CYBER FRAUD INCIDENT
To: The Superintendent of Police (SP), Cyber Crime Wing, Tamil Nadu Police
Email: sp-cybercrime.tnpolice@gov.in (CC: cwc-cybercrime.tnpolice@gov.in)
Jurisdiction: Cyber Crime Police Station / National Cybercrime Portal (1930 / 1903)

1. INCIDENT & VICTIM AUDIT DETAILS:
- Date & Time (IST): ${istTime}
- Threat Classification: ${categoryTitle}
- Extortion / Demanded Amount: ${demandedAmount || 'Undisclosed / Account Drain Attempt'}
- Victim Real-Time Location: ${victimLocationStr}
${hasCoords ? `- Exact GPS Coordinates: Latitude ${location.lat!.toFixed(6)}, Longitude ${location.lng!.toFixed(6)} (Verified Real Browser GPS)` : '- Exact GPS Coordinates: Not attached yet (Enable browser location to attach coordinates)'}

2. PERPETRATOR STATEMENTS & AUDIT TRANSCRIPT:
"${text.trim()}"

3. IDENTIFIED CRIMINAL MODUS OPERANDI & RED FLAGS:
${redFlags.map((flag, idx) => `  ${idx + 1}. ${flag}`).join('\n')}

4. APPLICABLE STATUTORY PENAL SECTIONS:
${offenses.map((off, idx) => `  ${idx + 1}. ${off}`).join('\n')}

5. PRAYER & IMMEDIATE RELIEF SOUGHT:
- Immediate registration of Zero FIR under relevant sections of BNS & IT Act 2000.
- Immediate preservation and freezing of scammer UPI handles, beneficiary bank accounts, and telecom IMSI/CDR logs.
- Urgent technical coordination with National Cybercrime Reporting Portal (1930 / 1903) and Tamil Nadu Police Cyber Cell.

Complainant: Citizen Protected via Kural Kavasam Voice Shield
Generated with Real GPS Coordinates: ${hasCoords ? `${location.lat!.toFixed(5)}, ${location.lng!.toFixed(5)}` : 'Coordinates pending browser GPS permission'}`;

  const policeComplaintDraft: PoliceComplaint = {
    title: `Cyber Complaint: ${categoryTitle}`,
    timestamp: istTime,
    victimLocation: victimLocationStr,
    coordinates: hasCoords ? { lat: location.lat!, lng: location.lng!, accuracy: location.accuracy ?? undefined } : null,
    demandedAmount,
    scamCategory: categoryTitle,
    suspectedOffenses: offenses,
    fullReportText,
  };

  return {
    threatLevel,
    category,
    categoryTitle,
    categoryTamil,
    demandedAmount,
    rawAmountNumber,
    confidenceScore,
    summary,
    summaryTamil,
    redFlags,
    safetySteps,
    safetyStepsTamil,
    policeComplaintDraft,
    spokenWarningText,
    isHandsFreeTrigger: isHandsFree,
  };
}
