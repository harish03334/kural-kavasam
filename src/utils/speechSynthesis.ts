/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

class SpeechSpeaker {
  private isMuted: boolean = false;
  private currentUtterance: SpeechSynthesisUtterance | null = null;

  constructor() {
    const saved = localStorage.getItem('kural_kavasam_muted');
    if (saved !== null) {
      this.isMuted = saved === 'true';
    }
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    localStorage.setItem('kural_kavasam_muted', String(muted));
    if (muted) {
      this.stop();
    }
  }

  public getIsMuted(): boolean {
    return this.isMuted;
  }

  public stop(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  /**
   * Always speaks in clear, loud, natural English voice so the safety warning
   * is 100% intelligent, audible, and reliable across all phones, tablets, and laptops
   * without browser gravel or missing Tamil voice pack failures.
   */
  public speak(text: string, onEnd?: () => void): void {
    if (this.isMuted) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    this.stop();

    // Clean text: convert rupee symbol and remove special markdown or emojis for clean phonetic TTS
    const cleanedText = text
      .replace(/₹\s*([\d,]+)/g, '$1 rupees')
      .replace(/[⚠️🚨🛑⚡📢]/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (!cleanedText) return;

    const utterance = new SpeechSynthesisUtterance(cleanedText);
    utterance.volume = 1.0; // Max volume for emergency alert clarity
    utterance.rate = 0.95; // Crisp, measured emergency cadence
    utterance.pitch = 1.0;

    // Pick the most reliable English voice:
    // Prefer Indian English (en-IN), otherwise high-quality English (en-US / en-GB), or system default
    const voices = window.speechSynthesis.getVoices();
    if (voices && voices.length > 0) {
      const indianVoice = voices.find(
        (v) =>
          v.lang === 'en-IN' ||
          v.lang.toLowerCase().includes('en-in') ||
          v.name.toLowerCase().includes('india')
      );
      const englishVoice = voices.find(
        (v) =>
          v.lang.startsWith('en') &&
          (v.name.toLowerCase().includes('natural') ||
            v.name.toLowerCase().includes('siri') ||
            v.name.toLowerCase().includes('google') ||
            v.name.toLowerCase().includes('neural'))
      );
      const defaultEnglish = voices.find((v) => v.lang.startsWith('en'));

      utterance.voice = indianVoice || englishVoice || defaultEnglish || voices[0];
      utterance.lang = utterance.voice?.lang || 'en-US';
    } else {
      utterance.lang = 'en-US';
    }

    utterance.onend = () => {
      this.currentUtterance = null;
      if (onEnd) onEnd();
    };

    utterance.onerror = (e) => {
      console.warn('SpeechSynthesis error:', e);
      this.currentUtterance = null;
      if (onEnd) onEnd();
    };

    this.currentUtterance = utterance;
    window.speechSynthesis.speak(utterance);
  }
}

export const speechSpeaker = new SpeechSpeaker();
