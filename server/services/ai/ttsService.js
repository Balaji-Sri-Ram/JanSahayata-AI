/**
 * Gemini Text-to-Speech (TTS) Service
 * Synthesizes calm, natural Indian-accent speech (en-IN, hi-IN, te-IN) via Gemini TTS API,
 * caches audio on disk by sha256(lang + text), and converts 24kHz PCM to MP3 via ffmpeg
 * (with a pure-JS WAV container fallback if ffmpeg is unavailable).
 */

import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execFile } from 'child_process';
import { promisify } from 'util';
import dotenv from 'dotenv';

dotenv.config();

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const TTS_CACHE_DIR = path.join(__dirname, '..', '..', 'uploads', 'tts');
const MAX_TTS_TEXT_LENGTH = 400;

const SUPPORTED_LANG_MAP = {
  en: 'en-IN',
  'en-in': 'en-IN',
  hi: 'hi-IN',
  'hi-in': 'hi-IN',
  te: 'te-IN',
  'te-in': 'te-IN',
};

const LANG_STYLE_INSTRUCTION = {
  'en-IN':
    'Read the exact text below aloud in a calm, polite, clear Indian English government helpline voice at a steady, easy-to-follow pace. Speak only the text provided, without adding extra words:',
  'hi-IN':
    'Read the exact Hindi text below aloud in a calm, polite, clear natural Indian Hindi helpline voice at a steady, easy-to-follow pace. Speak only the text provided, without adding extra words:',
  'te-IN':
    'Read the exact Telugu text below aloud in a calm, polite, clear natural Indian Telugu helpline voice at a steady, easy-to-follow pace. Speak only the text provided, without adding extra words:',
};

// In-memory cache index: cacheKey -> { filePath, contentType }
const memoryCacheIndex = new Map();

function ensureCacheDir() {
  if (!fs.existsSync(TTS_CACHE_DIR)) {
    fs.mkdirSync(TTS_CACHE_DIR, { recursive: true });
  }
}

export function normalizeTtsLang(lang = 'en-IN') {
  const key = String(lang || 'en-IN').trim().toLowerCase();
  return SUPPORTED_LANG_MAP[key] || null;
}

export function validateTtsInput({ text, lang }) {
  if (typeof text !== 'string') {
    return { valid: false, message: 'Text is required for voice synthesis.' };
  }
  const trimmed = text.trim().replace(/\s+/g, ' ');
  if (!trimmed) {
    return { valid: false, message: 'Text cannot be empty.' };
  }
  if (trimmed.length > MAX_TTS_TEXT_LENGTH) {
    return {
      valid: false,
      message: `Text is too long. Maximum ${MAX_TTS_TEXT_LENGTH} characters allowed.`,
    };
  }

  const normalizedLang = lang ? normalizeTtsLang(lang) : 'en-IN';
  if (!normalizedLang) {
    return {
      valid: false,
      message: 'Unsupported language. Supported languages are en-IN, hi-IN, and te-IN.',
    };
  }

  return { valid: true, text: trimmed, lang: normalizedLang };
}

function buildCacheKey(text, normalizedLang) {
  return crypto
    .createHash('sha256')
    .update(`${normalizedLang}::${text}`)
    .digest('hex');
}

function parseSampleRateFromMime(mimeType = '') {
  const match = String(mimeType).match(/rate=(\d+)/i);
  const parsed = match ? Number(match[1]) : 24000;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 24000;
}

function wrapPcmAsWav(pcmBuffer, sampleRate = 24000, channels = 1, bitsPerSample = 16) {
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;
  const dataSize = pcmBuffer.length;
  const header = Buffer.alloc(44);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // PCM subchunk size
  header.writeUInt16LE(1, 20); // PCM format
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBuffer]);
}

async function encodePcmToMp3(pcmBuffer, sampleRate = 24000, baseTempPath) {
  const rawPath = `${baseTempPath}.pcm`;
  const mp3Path = `${baseTempPath}.mp3`;
  fs.writeFileSync(rawPath, pcmBuffer);

  try {
    await execFileAsync(
      'ffmpeg',
      [
        '-y',
        '-f',
        's16le',
        '-ar',
        String(sampleRate),
        '-ac',
        '1',
        '-i',
        rawPath,
        '-codec:a',
        'libmp3lame',
        '-qscale:a',
        '4',
        mp3Path,
      ],
      { timeout: 15000 }
    );
    const mp3Buffer = fs.readFileSync(mp3Path);
    return { buffer: mp3Buffer, ext: 'mp3', contentType: 'audio/mpeg' };
  } finally {
    if (fs.existsSync(rawPath)) {
      fs.unlinkSync(rawPath);
    }
  }
}

async function requestGeminiTtsAudio(apiKey, text, normalizedLang) {
  const models = ['gemini-2.5-flash-preview-tts', 'gemini-2.5-pro-preview-tts'];
  const voiceName = process.env.GEMINI_TTS_VOICE?.trim() || 'Kore';
  const stylePrompt = LANG_STYLE_INSTRUCTION[normalizedLang] || LANG_STYLE_INSTRUCTION['en-IN'];
  let lastError = null;

  for (const model of models) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 20000);

      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [{ text: `${stylePrompt}\n\n"${text}"` }],
            },
          ],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName,
                },
              },
            },
          },
        }),
      });
      clearTimeout(timeout);

      if (!response.ok) {
        const errBody = await response.text();
        throw new Error(`Gemini TTS (${model}) HTTP ${response.status}: ${errBody}`);
      }

      const data = await response.json();
      const parts = data?.candidates?.[0]?.content?.parts || [];
      const audioPart = parts.find((p) => p?.inlineData?.data);
      if (!audioPart) {
        throw new Error(`Gemini TTS (${model}) returned no audio data`);
      }

      return {
        pcmBuffer: Buffer.from(audioPart.inlineData.data, 'base64'),
        mimeType: audioPart.inlineData.mimeType || 'audio/L16;codec=pcm;rate=24000',
        model,
      };
    } catch (err) {
      lastError = err;
      console.warn(`[ttsService] Model ${model} failed:`, err.message);
    }
  }

  throw lastError || new Error('Gemini TTS synthesis failed');
}

export async function synthesizeTts({ text, lang = 'en-IN' }) {
  dotenv.config();

  const validation = validateTtsInput({ text, lang });
  if (!validation.valid) {
    const err = new Error(validation.message);
    err.statusCode = 400;
    throw err;
  }

  const cleanText = validation.text;
  const normalizedLang = validation.lang;
  const cacheKey = buildCacheKey(cleanText, normalizedLang);

  ensureCacheDir();

  // 1. Check in-memory and disk cache first
  const memHit = memoryCacheIndex.get(cacheKey);
  if (memHit && fs.existsSync(memHit.filePath)) {
    return {
      audioBuffer: fs.readFileSync(memHit.filePath),
      contentType: memHit.contentType,
      cached: true,
      cacheKey,
      lang: normalizedLang,
    };
  }

  const mp3CachePath = path.join(TTS_CACHE_DIR, `${cacheKey}.mp3`);
  if (fs.existsSync(mp3CachePath)) {
    memoryCacheIndex.set(cacheKey, { filePath: mp3CachePath, contentType: 'audio/mpeg' });
    return {
      audioBuffer: fs.readFileSync(mp3CachePath),
      contentType: 'audio/mpeg',
      cached: true,
      cacheKey,
      lang: normalizedLang,
    };
  }

  const wavCachePath = path.join(TTS_CACHE_DIR, `${cacheKey}.wav`);
  if (fs.existsSync(wavCachePath)) {
    memoryCacheIndex.set(cacheKey, { filePath: wavCachePath, contentType: 'audio/wav' });
    return {
      audioBuffer: fs.readFileSync(wavCachePath),
      contentType: 'audio/wav',
      cached: true,
      cacheKey,
      lang: normalizedLang,
    };
  }

  // 2. Generate live via Gemini TTS API
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (!geminiKey) {
    const err = new Error('GEMINI_API_KEY is not configured on the server.');
    err.statusCode = 503;
    throw err;
  }

  const { pcmBuffer, mimeType } = await requestGeminiTtsAudio(geminiKey, cleanText, normalizedLang);
  const sampleRate = parseSampleRateFromMime(mimeType);
  const baseTempPath = path.join(TTS_CACHE_DIR, cacheKey);

  try {
    const encoded = await encodePcmToMp3(pcmBuffer, sampleRate, baseTempPath);
    memoryCacheIndex.set(cacheKey, { filePath: mp3CachePath, contentType: encoded.contentType });
    return {
      audioBuffer: encoded.buffer,
      contentType: encoded.contentType,
      cached: false,
      cacheKey,
      lang: normalizedLang,
    };
  } catch (ffmpegErr) {
    console.warn('[ttsService] ffmpeg MP3 encode failed, storing WAV fallback:', ffmpegErr.message);
    const wavBuffer = wrapPcmAsWav(pcmBuffer, sampleRate);
    fs.writeFileSync(wavCachePath, wavBuffer);
    memoryCacheIndex.set(cacheKey, { filePath: wavCachePath, contentType: 'audio/wav' });
    return {
      audioBuffer: wavBuffer,
      contentType: 'audio/wav',
      cached: false,
      cacheKey,
      lang: normalizedLang,
    };
  }
}

export { MAX_TTS_TEXT_LENGTH, TTS_CACHE_DIR };
