/**
 * Voice Helpline Audio Service
 * - Plays pre-generated static MP3 prompts (/voice/<key>_<lang>.mp3)
 * - Calls POST /api/ai/tts for dynamic text (department name, complaint ID)
 * - Drives real-time Web Audio AnalyserNode audio levels for VoiceOrb
 * - Falls back to browser speechSynthesis (en-IN / hi-IN / te-IN, rate 0.92, one sentence at a time)
 * - Supports instant barge-in and complete cleanup of timers, audio, and mic streams
 */

import { citizenApi } from './api';
import { getStaticPromptUrl } from './helplineStateMachine';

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

function splitIntoSentences(text = '') {
  return String(text || '')
    .split(/(?<=[.!?।])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

class HelplineVoiceService {
  constructor() {
    this.audioCtx = null;
    this.activeAudio = null;
    this.activeObjectUrl = null;
    this.activeAbortController = null;
    this.audioSourceNode = null;
    this.ttsAnalyser = null;
    this.ttsRafId = null;

    this.micStream = null;
    this.micSourceNode = null;
    this.micAnalyser = null;
    this.micRafId = null;

    this.recognition = null;
    this.activeSpeakToken = 0;
    this.speakWatchdog = null;
    this.voices = [];
    this.isListening = false;
    this.ttsBlobCache = new Map();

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
    const ttsSupported =
      hasWindow &&
      'speechSynthesis' in window &&
      typeof window.SpeechSynthesisUtterance !== 'undefined';
    const SpeechRec = hasWindow
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;
    const sttSupported = Boolean(SpeechRec);
    const micApiSupported =
      hasWindow && Boolean(navigator?.mediaDevices?.getUserMedia);
    const audioSupported =
      hasWindow && Boolean(window.AudioContext || window.webkitAudioContext);

    return {
      ttsSupported,
      sttSupported,
      micApiSupported,
      audioSupported,
      hasAnyVoiceFeature: ttsSupported || sttSupported || audioSupported,
    };
  }

  getBcp47Lang(langCode = 'en') {
    return BCP47_LOCALE_MAP[langCode] || 'en-IN';
  }

  ensureAudioContext() {
    if (typeof window === 'undefined') return null;
    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!this.audioCtx || this.audioCtx.state === 'closed') {
      this.audioCtx = new AudioContextClass();
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  playDtmfTone(digit, enabled = true, durationMs = 110) {
    if (!enabled) return;
    const freqs = DTMF_FREQUENCIES[String(digit)];
    if (!freqs) return;
    const ctx = this.ensureAudioContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.05, now);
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
      // Ignore audio restriction errors
    }
  }

  playBeepCue(enabled = true, frequency = 880, durationMs = 200) {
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
        gain.gain.setValueAtTime(0.07, now);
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
        const start = now + idx * 0.14;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.05, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.19);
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

  stopAudioElementPlayback() {
    if (this.ttsRafId) {
      cancelAnimationFrame(this.ttsRafId);
      this.ttsRafId = null;
    }
    if (this.audioSourceNode) {
      try {
        this.audioSourceNode.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      this.audioSourceNode = null;
    }
    if (this.ttsAnalyser) {
      try {
        this.ttsAnalyser.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      this.ttsAnalyser = null;
    }
    if (this.activeAudio) {
      try {
        this.activeAudio.onended = null;
        this.activeAudio.onerror = null;
        this.activeAudio.pause();
        this.activeAudio.src = '';
      } catch {
        // Ignore cleanup errors
      }
      this.activeAudio = null;
    }
    if (this.activeObjectUrl) {
      URL.revokeObjectURL(this.activeObjectUrl);
      this.activeObjectUrl = null;
    }
  }

  stopSpeaking() {
    this.activeSpeakToken += 1;
    if (this.activeAbortController) {
      try {
        this.activeAbortController.abort();
      } catch {
        // Ignore abort errors
      }
      this.activeAbortController = null;
    }
    if (this.speakWatchdog) {
      clearTimeout(this.speakWatchdog);
      this.speakWatchdog = null;
    }
    this.stopAudioElementPlayback();

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancellation errors
      }
    }
  }

  startAnalyserMeter(analyser, onLevel, isTts = true) {
    if (!analyser || typeof onLevel !== 'function') return;
    const dataArray = new Uint8Array(analyser.fftSize);
    let smoothedLevel = 0;
    let lastReported = -1;

    const tick = () => {
      const active = isTts ? Boolean(this.ttsAnalyser === analyser) : Boolean(this.micAnalyser === analyser);
      if (!active) {
        onLevel(0);
        return;
      }

      analyser.getByteTimeDomainData(dataArray);
      let sumSquares = 0;
      for (let i = 0; i < dataArray.length; i++) {
        const normalized = (dataArray[i] - 128) / 128;
        sumSquares += normalized * normalized;
      }
      const rms = Math.sqrt(sumSquares / dataArray.length);
      // Filter out ambient background hum (< 0.008) and scale human speech smoothly
      const raw = rms <= 0.008 ? 0 : Math.min(1, Math.pow((rms - 0.008) / 0.13, 0.8));

      // Balanced attack & release so the meter tracks real-time voice smoothly without jitter
      smoothedLevel =
        raw >= smoothedLevel
          ? smoothedLevel + (raw - smoothedLevel) * 0.38
          : smoothedLevel * 0.88;
      if (smoothedLevel < 0.01 && raw === 0) smoothedLevel = 0;

      if (Math.abs(smoothedLevel - lastReported) > 0.006 || (smoothedLevel === 0 && lastReported !== 0)) {
        lastReported = smoothedLevel;
        onLevel(smoothedLevel);
      }

      const rafId = requestAnimationFrame(tick);
      if (isTts) {
        this.ttsRafId = rafId;
      } else {
        this.micRafId = rafId;
      }
    };

    const rafId = requestAnimationFrame(tick);
    if (isTts) {
      this.ttsRafId = rafId;
    } else {
      this.micRafId = rafId;
    }
  }

  async playAudioBlob(blob, token, { onStart, onLevel }) {
    if (token !== this.activeSpeakToken) {
      return { spoken: false, reason: 'canceled' };
    }

    return new Promise((resolve, reject) => {
      try {
        const objectUrl = URL.createObjectURL(blob);
        this.activeObjectUrl = objectUrl;
        const audio = new Audio(objectUrl);
        audio.preload = 'auto';
        this.activeAudio = audio;

        // Wire HTMLAudioElement -> Web Audio AnalyserNode for real audio levels
        const ctx = this.ensureAudioContext();
        if (ctx) {
          try {
            const source = ctx.createMediaElementSource(audio);
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 256;
            analyser.smoothingTimeConstant = 0.75;
            source.connect(analyser);
            analyser.connect(ctx.destination);
            this.audioSourceNode = source;
            this.ttsAnalyser = analyser;
            this.startAnalyserMeter(analyser, onLevel, true);
          } catch {
            // Audio still plays cleanly even if MediaElementSource fails
          }
        }

        audio.onplay = () => {
          if (token === this.activeSpeakToken) {
            onStart?.();
          }
        };

        audio.onended = () => {
          const isSame = token === this.activeSpeakToken;
          this.stopAudioElementPlayback();
          onLevel?.(0);
          resolve({ spoken: isSame, mode: 'audio' });
        };

        audio.onerror = () => {
          this.stopAudioElementPlayback();
          onLevel?.(0);
          reject(new Error('Audio element playback failed'));
        };

        const playPromise = audio.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch((err) => {
            this.stopAudioElementPlayback();
            onLevel?.(0);
            reject(err);
          });
        }
      } catch (err) {
        this.stopAudioElementPlayback();
        onLevel?.(0);
        reject(err);
      }
    });
  }

  async fetchStaticPromptBlob(staticKey, langCode, signal) {
    const url = getStaticPromptUrl(staticKey, langCode);
    const res = await fetch(url, { signal });
    if (!res.ok) {
      throw new Error(`Static audio missing (${res.status})`);
    }
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('audio')) {
      throw new Error('Static prompt did not return audio');
    }
    return await res.blob();
  }

  /**
   * Fallback Web Speech API: picks en-IN / hi-IN / te-IN, rate 0.92, one sentence at a time.
   */
  speakWithSpeechSynthesis(text, { langCode = 'en', token, onStart, onLevel }) {
    const { ttsSupported } = this.getCapabilities();
    if (!ttsSupported || !text) {
      return Promise.resolve({ spoken: false, reason: 'tts_unsupported' });
    }

    const sentences = splitIntoSentences(text);
    const queue = sentences.length ? sentences : [text];
    const bcp47 = this.getBcp47Lang(langCode);
    const chosenVoice = this.pickVoiceForLang(langCode);

    return new Promise((resolve) => {
      let index = 0;

      const speakNextSentence = () => {
        if (token !== this.activeSpeakToken) {
          onLevel?.(0);
          resolve({ spoken: false, reason: 'canceled' });
          return;
        }
        if (index >= queue.length) {
          onLevel?.(0);
          resolve({ spoken: true, mode: 'speechSynthesis' });
          return;
        }

        const sentence = queue[index++];
        try {
          const utterance = new window.SpeechSynthesisUtterance(sentence);
          utterance.lang = bcp47;
          utterance.rate = 0.92;
          utterance.pitch = 1.0;
          if (chosenVoice) {
            utterance.voice = chosenVoice;
          }

          let settled = false;
          const finishSentence = (ok = true) => {
            if (settled) return;
            settled = true;
            if (this.speakWatchdog) {
              clearTimeout(this.speakWatchdog);
              this.speakWatchdog = null;
            }
            if (!ok || token !== this.activeSpeakToken) {
              onLevel?.(0);
              resolve({ spoken: false, reason: 'canceled' });
              return;
            }
            speakNextSentence();
          };

          utterance.onstart = () => {
            if (token === this.activeSpeakToken) {
              onStart?.();
              onLevel?.(0.35);
            }
          };

          utterance.onend = () => finishSentence(true);
          utterance.onerror = (event) => {
            const canceled =
              event?.error === 'canceled' || event?.error === 'interrupted';
            if (canceled) {
              finishSentence(false);
            } else {
              // Continue next sentence or finish cleanly
              finishSentence(true);
            }
          };

          const estimatedMs = Math.min(18000, Math.max(4500, sentence.length * 95));
          this.speakWatchdog = setTimeout(() => finishSentence(true), estimatedMs);

          window.speechSynthesis.speak(utterance);
        } catch {
          onLevel?.(0);
          resolve({ spoken: false, reason: 'tts_exception' });
        }
      };

      onStart?.();
      speakNextSentence();
    });
  }

  /**
   * Speaks dialogue:
   * 1. Plays pre-generated static MP3 (/voice/<staticKey>_<lang>.mp3) when staticKey is provided
   * 2. Otherwise requests POST /api/ai/tts (Gemini TTS, server-cached)
   * 3. Falls back to SpeechSynthesis (en-IN/hi-IN/te-IN, rate 0.92, sentence-by-sentence)
   */
  async speak(
    text,
    {
      langCode = 'en',
      staticKey = null,
      speakerEnabled = true,
      onFetching,
      onStart,
      onLevel,
      onEnd,
    } = {}
  ) {
    this.stopListening();
    this.stopSpeaking();

    const token = this.activeSpeakToken;

    if (!speakerEnabled || !text) {
      const outcome = { spoken: false, reason: 'speaker_off' };
      onEnd?.(outcome);
      return outcome;
    }

    const abortController = new AbortController();
    this.activeAbortController = abortController;

    try {
      let blob = null;

      if (staticKey) {
        try {
          blob = await this.fetchStaticPromptBlob(
            staticKey,
            langCode,
            abortController.signal
          );
        } catch {
          blob = null;
        }
      }

      const cacheKey = `${langCode}::${text}`;
      if (!blob && this.ttsBlobCache.has(cacheKey)) {
        blob = this.ttsBlobCache.get(cacheKey);
      }

      if (!blob && token === this.activeSpeakToken) {
        onFetching?.();
        const bcp47 = this.getBcp47Lang(langCode);
        const res = await citizenApi.synthesizeTtsAudio(
          text,
          bcp47,
          abortController.signal
        );
        if (res?.data instanceof Blob && res.data.size > 100) {
          blob = res.data;
          this.ttsBlobCache.set(cacheKey, blob);
        }
      }

      if (token !== this.activeSpeakToken) {
        const outcome = { spoken: false, reason: 'canceled' };
        onEnd?.(outcome);
        return outcome;
      }

      if (blob) {
        const outcome = await this.playAudioBlob(blob, token, {
          onStart,
          onLevel,
        });
        onEnd?.(outcome);
        return outcome;
      }
    } catch (err) {
      if (err?.name === 'CanceledError' || err?.name === 'AbortError' || token !== this.activeSpeakToken) {
        const outcome = { spoken: false, reason: 'canceled' };
        onEnd?.(outcome);
        return outcome;
      }
      // Fall through cleanly to SpeechSynthesis fallback
    } finally {
      if (this.activeAbortController === abortController) {
        this.activeAbortController = null;
      }
    }

    if (token !== this.activeSpeakToken) {
      const outcome = { spoken: false, reason: 'canceled' };
      onEnd?.(outcome);
      return outcome;
    }

    const fallbackOutcome = await this.speakWithSpeechSynthesis(text, {
      langCode,
      token,
      onStart,
      onLevel,
    });
    onEnd?.(fallbackOutcome);
    return fallbackOutcome;
  }

  async checkMicrophonePermission() {
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      return { granted: false, unsupported: true, message: 'Microphone access is not available in this browser. You can type your problem.' };
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
      return { granted: true };
    } catch (err) {
      return {
        granted: false,
        errorName: err?.name || 'NotAllowedError',
        message: 'We could not hear you. Please allow microphone access or type your problem.',
      };
    }
  }

  async startMicLevelTest(onLevel) {
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      return { granted: false, unsupported: true };
    }
    this.stopMicAnalyser();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.micStream = stream;
      const ctx = this.ensureAudioContext();
      if (ctx && typeof onLevel === 'function') {
        if (ctx.state === 'suspended') {
          await ctx.resume().catch(() => {});
        }
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 1024;
        analyser.smoothingTimeConstant = 0.5;
        // Route through a 0-gain node to destination so Chrome/Safari always pulls mic frames
        const silentGain = ctx.createGain();
        silentGain.gain.value = 0;
        source.connect(analyser);
        analyser.connect(silentGain);
        silentGain.connect(ctx.destination);
        this.micSourceNode = source;
        this.micAnalyser = analyser;
        this.micSilentGainNode = silentGain;
        this.startAnalyserMeter(analyser, onLevel, false);
      }
      return { granted: true };
    } catch (err) {
      this.stopMicAnalyser();
      return {
        granted: false,
        errorName: err?.name || 'NotAllowedError',
      };
    }
  }

  stopMicAnalyser() {
    if (this.micRafId) {
      cancelAnimationFrame(this.micRafId);
      this.micRafId = null;
    }
    if (this.micSourceNode) {
      try {
        this.micSourceNode.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      this.micSourceNode = null;
    }
    if (this.micAnalyser) {
      try {
        this.micAnalyser.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      this.micAnalyser = null;
    }
    if (this.micSilentGainNode) {
      try {
        this.micSilentGainNode.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      this.micSilentGainNode = null;
    }
    if (this.micStream) {
      try {
        this.micStream.getTracks().forEach((t) => t.stop());
      } catch {
        // Ignore stream stop errors
      }
      this.micStream = null;
    }
  }

  async startListening({
    langCode = 'en',
    muted = false,
    continuous = true,
    onStart,
    onLevel,
    onInterim,
    onFinalTranscript,
    onError,
    onEnd,
  } = {}) {
    if (muted) {
      onError?.('Microphone is muted. Unmute to speak or type your problem.', 'muted');
      return false;
    }

    const SpeechRecognitionClass =
      typeof window !== 'undefined'
        ? window.SpeechRecognition || window.webkitSpeechRecognition
        : null;

    if (!SpeechRecognitionClass) {
      onError?.(
        'Voice recognition is not supported in this browser. Please type your problem.',
        'stt_unsupported'
      );
      return false;
    }

    this.stopSpeaking();
    this.stopListening();

    // Acquire live mic stream for real Web Audio AnalyserNode level metering
    if (navigator?.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        this.micStream = stream;
        const ctx = this.ensureAudioContext();
        if (ctx && typeof onLevel === 'function') {
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          analyser.smoothingTimeConstant = 0.7;
          source.connect(analyser);
          this.micSourceNode = source;
          this.micAnalyser = analyser;
          this.startAnalyserMeter(analyser, onLevel, false);
        }
      } catch {
        this.stopMicAnalyser();
        onError?.(
          'We could not hear you. Please allow microphone access or type your problem.',
          'permission_denied'
        );
        return false;
      }
    }

    try {
      const recognition = new SpeechRecognitionClass();
      recognition.lang = this.getBcp47Lang(langCode);
      recognition.continuous = continuous;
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
        this.stopMicAnalyser();
        onLevel?.(0);
        const errType = event?.error || 'unknown';
        if (errType === 'aborted') {
          return;
        }
        onError?.(
          'We could not hear you. Please try again or type your problem.',
          errType
        );
      };

      recognition.onend = () => {
        this.isListening = false;
        this.stopMicAnalyser();
        onLevel?.(0);
        if (this.recognition === recognition) {
          this.recognition = null;
        }
        onEnd?.(accumulatedFinal);
      };

      this.recognition = recognition;
      recognition.start();
      return true;
    } catch {
      this.isListening = false;
      this.stopMicAnalyser();
      onLevel?.(0);
      onError?.('We could not hear you. Please try again or type your problem.', 'start_failed');
      return false;
    }
  }

  stopListening() {
    this.isListening = false;
    this.stopMicAnalyser();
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
