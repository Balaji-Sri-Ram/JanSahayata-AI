/**
 * Web Speech API & Telephone Audio Service for JanSahayata AI Voice Helpline
 * Handles Text-to-Speech (SpeechSynthesis), Speech-to-Text (SpeechRecognition),
 * DTMF telephone tones, beep cues, conflict prevention, and clean teardown.
 */

const DTMF_FREQUENCIES = {
  '1': [697, 1209],
  '2': [697, 1336],
  '3': [697, 1477],
  '4': [770, 1209],
  '5': [770, 1336],
  '6': [770, 1477],
  '7': [852, 1209],
  '8': [852, 1336],
  '9': [852, 1477],
  '*': [941, 1209],
  '0': [941, 1336],
  '#': [941, 1477],
};

const BCP47_LOCALE_MAP = {
  en: 'en-IN',
  hi: 'hi-IN',
  te: 'te-IN',
};

class HelplineVoiceService {
  constructor() {
    this.audioCtx = null;
    this.recognition = null;
    this.activeSpeakToken = 0;
    this.speakWatchdog = null;
    this.voices = [];
    this.isListening = false;

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.loadVoices();
      window.speechSynthesis.addEventListener?.('voiceschanged', () => {
        this.loadVoices();
      });
    }
  }

  loadVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
    this.voices = window.speechSynthesis.getVoices() || [];
    return this.voices;
  }

  getCapabilities() {
    const hasWindow = typeof window !== 'undefined';
    const ttsSupported = hasWindow && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance !== 'undefined';
    const SpeechRec = hasWindow ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
    const sttSupported = Boolean(SpeechRec);
    const micApiSupported = hasWindow && Boolean(navigator?.mediaDevices?.getUserMedia);
    const audioSupported = hasWindow && Boolean(window.AudioContext || window.webkitAudioContext);

    return {
      ttsSupported,
      sttSupported,
      micApiSupported,
      audioSupported,
      hasAnyVoiceFeature: ttsSupported || sttSupported,
    };
  }

  getBcp47Lang(langCode = 'en') {
    return BCP47_LOCALE_MAP[langCode] || 'en-IN';
  }

  ensureAudioContext() {
    if (typeof window === 'undefined') return null;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!this.audioCtx || this.audioCtx.state === 'closed') {
      this.audioCtx = new AudioContextClass();
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  playDtmfTone(digit, enabled = true, durationMs = 130) {
    if (!enabled) return;
    const freqs = DTMF_FREQUENCIES[String(digit)];
    if (!freqs) return;
    const ctx = this.ensureAudioContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + durationMs / 1000);
      gain.connect(ctx.destination);

      freqs.forEach((f) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        osc.connect(gain);
        osc.start(now);
        osc.stop(now + durationMs / 1000);
      });
    } catch {
      // Ignore audio errors when autoplay/audio context is restricted
    }
  }

  playBeepCue(enabled = true, frequency = 880, durationMs = 220) {
    if (!enabled) return Promise.resolve();
    const ctx = this.ensureAudioContext();
    if (!ctx) return Promise.resolve();

    return new Promise((resolve) => {
      try {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(frequency, now);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + durationMs / 1000);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + durationMs / 1000);
        setTimeout(resolve, durationMs + 40);
      } catch {
        resolve();
      }
    });
  }

  playConnectChime(enabled = true) {
    if (!enabled) return;
    const ctx = this.ensureAudioContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const notes = [440, 554.37];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = now + idx * 0.16;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.06, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.21);
      });
    } catch {
      // Ignore audio restriction errors
    }
  }

  pickVoiceForLang(langCode) {
    const voices = this.voices.length > 0 ? this.voices : this.loadVoices();
    if (!voices.length) return null;
    const bcp47 = this.getBcp47Lang(langCode).toLowerCase();
    const shortPrefix = langCode.toLowerCase();

    return (
      voices.find((v) => v.lang.toLowerCase() === bcp47) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(`${shortPrefix}-in`)) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(shortPrefix)) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('en-in')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('en')) ||
      null
    );
  }

  stopSpeaking() {
    this.activeSpeakToken += 1;
    if (this.speakWatchdog) {
      clearTimeout(this.speakWatchdog);
      this.speakWatchdog = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancellation errors
      }
    }
  }

  /**
   * Speaks assistant dialogue via SpeechSynthesis while guaranteeing no overlap with STT.
   * Returns { spoken: boolean, reason?: string } after playback finishes or falls back.
   */
  speak(text, { langCode = 'en', speakerEnabled = true, onStart, onEnd } = {}) {
    // Always stop listening before assistant speaks to avoid mic feedback loop
    this.stopListening();
    this.stopSpeaking();

    const token = this.activeSpeakToken;
    const { ttsSupported } = this.getCapabilities();

    if (!speakerEnabled || !ttsSupported || !text) {
      if (onEnd) onEnd({ spoken: false, reason: !speakerEnabled ? 'speaker_off' : 'tts_unsupported' });
      return Promise.resolve({ spoken: false, reason: !speakerEnabled ? 'speaker_off' : 'tts_unsupported' });
    }

    return new Promise((resolve) => {
      let settled = false;
      const finish = (outcome) => {
        if (settled) return;
        settled = true;
        if (this.speakWatchdog) {
          clearTimeout(this.speakWatchdog);
          this.speakWatchdog = null;
        }
        if (token === this.activeSpeakToken && onEnd) {
          onEnd(outcome);
        }
        resolve(outcome);
      };

      try {
        const utterance = new window.SpeechSynthesisUtterance(text);
        const bcp47 = this.getBcp47Lang(langCode);
        utterance.lang = bcp47;
        utterance.rate = 0.96;
        utterance.pitch = 1.0;

        const chosenVoice = this.pickVoiceForLang(langCode);
        if (chosenVoice) {
          utterance.voice = chosenVoice;
        }

        utterance.onstart = () => {
          if (token === this.activeSpeakToken && onStart) {
            onStart();
          }
        };

        utterance.onend = () => {
          finish({ spoken: token === this.activeSpeakToken });
        };

        utterance.onerror = (event) => {
          const canceled = event?.error === 'canceled' || event?.error === 'interrupted';
          finish({
            spoken: false,
            reason: canceled ? 'canceled' : (event?.error || 'tts_error'),
          });
        };

        // Safety watchdog in case Chrome stalls on a long utterance
        const estimatedMs = Math.min(28000, Math.max(5500, text.length * 85));
        this.speakWatchdog = setTimeout(() => {
          finish({ spoken: true, reason: 'watchdog_timeout' });
        }, estimatedMs);

        if (onStart) onStart();
        window.speechSynthesis.speak(utterance);
      } catch (err) {
        finish({ spoken: false, reason: err?.message || 'tts_exception' });
      }
    });
  }

  async checkMicrophonePermission() {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      return { granted: true, note: 'mic_api_unavailable' };
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
      return { granted: true };
    } catch (err) {
      return {
        granted: false,
        errorName: err?.name || 'NotAllowedError',
        message:
          err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError'
            ? 'Microphone permission was denied. Please allow mic access or use the text input fallback below.'
            : 'No working microphone was detected. You can type your grievance using the manual text fallback.',
      };
    }
  }

  async startListening({
    langCode = 'en',
    muted = false,
    onStart,
    onInterim,
    onFinalTranscript,
    onError,
    onEnd,
  } = {}) {
    if (muted) {
      onError?.('Microphone is muted. Unmute to speak or type your complaint below.', 'muted');
      return false;
    }

    const SpeechRecognitionClass =
      typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;

    if (!SpeechRecognitionClass) {
      onError?.(
        'Speech recognition is not supported in this browser. Please use the text input fallback below.',
        'stt_unsupported'
      );
      return false;
    }

    // Ensure TTS stops before opening mic
    this.stopSpeaking();
    this.stopListening();

    const perm = await this.checkMicrophonePermission();
    if (!perm.granted) {
      onError?.(perm.message, 'permission_denied');
      return false;
    }

    try {
      const recognition = new SpeechRecognitionClass();
      recognition.lang = this.getBcp47Lang(langCode);
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      let accumulatedFinal = '';

      recognition.onstart = () => {
        this.isListening = true;
        onStart?.();
      };

      recognition.onresult = (event) => {
        let interim = '';
        let latestFinalChunk = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) {
            latestFinalChunk += `${transcript} `;
          } else {
            interim += transcript;
          }
        }

        if (latestFinalChunk.trim()) {
          accumulatedFinal = `${accumulatedFinal} ${latestFinalChunk}`.trim();
          onFinalTranscript?.(accumulatedFinal);
        }

        const combinedPreview = `${accumulatedFinal} ${interim}`.trim();
        onInterim?.(combinedPreview, accumulatedFinal);
      };

      recognition.onerror = (event) => {
        this.isListening = false;
        const errType = event?.error || 'unknown';
        if (errType === 'aborted') {
          return;
        }
        const messageMap = {
          'not-allowed': 'Microphone access was blocked. Allow permission in browser settings or type below.',
          'service-not-allowed': 'Speech recognition service is disabled in this browser. Please type your grievance below.',
          'no-speech': 'No speech detected. Try speaking closer to the microphone or use the text box below.',
          'audio-capture': 'No microphone device detected. Use the manual text fallback below.',
          network: 'Speech recognition encountered a network issue. You can type your grievance below.',
        };
        onError?.(messageMap[errType] || `Voice recognition issue (${errType}). You can use text fallback below.`, errType);
      };

      recognition.onend = () => {
        this.isListening = false;
        if (this.recognition === recognition) {
          this.recognition = null;
        }
        onEnd?.(accumulatedFinal);
      };

      this.recognition = recognition;
      recognition.start();
      return true;
    } catch (err) {
      this.isListening = false;
      onError?.(err?.message || 'Unable to start speech recognition.', 'start_failed');
      return false;
    }
  }

  stopListening() {
    this.isListening = false;
    if (this.recognition) {
      const rec = this.recognition;
      this.recognition = null;
      try {
        rec.onresult = null;
        rec.onerror = null;
        rec.onend = null;
        rec.stop();
      } catch {
        try {
          rec.abort();
        } catch {
          // Ignore abort errors
        }
      }
    }
  }

  cleanup() {
    this.stopSpeaking();
    this.stopListening();
    if (this.audioCtx && this.audioCtx.state !== 'closed') {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
  }
}

export const voiceService = new HelplineVoiceService();
