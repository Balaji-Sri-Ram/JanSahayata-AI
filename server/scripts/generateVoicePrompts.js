/**
 * Pre-generates fixed Voice Helpline prompt MP3 files in client/public/voice/
 * using Gemini TTS API (en-IN, hi-IN, te-IN).
 * Run once (or whenever fixed prompts change): node server/scripts/generateVoicePrompts.js
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { synthesizeTts } from '../services/ai/ttsService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serverDir = path.resolve(__dirname, '..');
const outputDir = path.resolve(serverDir, '..', 'client', 'public', 'voice');

dotenv.config({ path: path.join(serverDir, '.env') });

const FIXED_PROMPTS = [
  {
    key: 'welcome',
    texts: {
      en: 'Namaste. Welcome to JanSahayata Voice Helpline. Choose your language: press 1 for English, 2 for Hindi, or 3 for Telugu.',
      hi: 'नमस्ते। जनसहायता वॉइस हेल्पलाइन में आपका स्वागत है। अपनी भाषा चुनें: अंग्रेज़ी के लिए 1, हिंदी के लिए 2, या तेलुगु के लिए 3 दबाएं।',
      te: 'నమస్తే. జనసహాయత వాయిస్ హెల్ప్‌లైన్‌కు స్వాగతం. మీ భాషను ఎంచుకోండి: ఇంగ్లీష్ కోసం 1, హిందీ కోసం 2, లేదా తెలుగు కోసం 3 నొక్కండి.',
    },
  },
  {
    key: 'department_menu',
    texts: {
      en: 'Which department is your problem about? Say it, or press a number.',
      hi: 'आपकी समस्या किस विभाग से जुड़ी है? बोलें, या नंबर दबाएं।',
      te: 'మీ సమస్య ఏ విభాగానికి సంబంధించినది? చెప్పండి, లేదా నంబర్ నొక్కండి.',
    },
  },
  {
    key: 'speak_problem',
    texts: {
      en: 'Please speak your problem clearly after the beep.',
      hi: 'कृपया बीप के बाद अपनी समस्या साफ-साफ बोलें।',
      te: 'దయచేసి బీప్ తర్వాత మీ సమస్యను స్పష్టంగా చెప్పండి.',
    },
  },
  {
    key: 'confirm_problem',
    texts: {
      en: 'Thank you. Please check what I understood on your screen, then choose Confirm or Edit.',
      hi: 'धन्यवाद। कृपया स्क्रीन पर विवरण जांचें, फिर पुष्टि करें या बदलें चुनें।',
      te: 'ధన్యవాదాలు. దయచేసి స్క్రీన్‌పై వివరాలు చూసి, నిర్ధారించండి లేదా మార్చండి ఎంచుకోండి.',
    },
  },
  {
    key: 'thank_you',
    texts: {
      en: 'Thank you. Your complaint is registered. You can copy or track your complaint ID on the screen.',
      hi: 'धन्यवाद। आपकी शिकायत दर्ज हो गई है। आप स्क्रीन पर अपनी शिकायत संख्या देख सकते हैं और ट्रैक कर सकते हैं।',
      te: 'ధన్యవాదాలు. మీ ఫిర్యాదు నమోదైంది. మీరు స్క్రీన్‌పై మీ ఫిర్యాదు సంఖ్యను కాపీ చేసి ట్రాక్ చేయవచ్చు.',
    },
  },
  {
    key: 'invalid',
    texts: {
      en: 'That key does not work here. Please try another key, or press 0 to hear this step again.',
      hi: 'यह कुंजी यहां काम नहीं करती। कृपया सही कुंजी दबाएं, या दोबारा सुनने के लिए 0 दबाएं।',
      te: 'ఈ బటన్ ఇక్కడ పనిచేయదు. దయచేసి సరైన బటన్ నొక్కండి, లేదా మళ్ళీ వినడానికి 0 నొక్కండి.',
    },
  },
  {
    key: 'help',
    texts: {
      en: 'For human assistance, call toll-free 1800 11 4000. Press 0 to hear this step again.',
      hi: 'मानव सहायता के लिए टोल-फ्री नंबर 1800 11 4000 पर कॉल करें। दोबारा सुनने के लिए 0 दबाएं।',
      te: 'ప్రతినిధి సహాయం కోసం టోల్-ఫ్రీ నంబర్ 1800 11 4000 కు కాల్ చేయండి. మళ్ళీ వినడానికి 0 నొక్కండి.',
    },
  },
];

const LANG_CODE_TO_BCP47 = {
  en: 'en-IN',
  hi: 'hi-IN',
  te: 'te-IN',
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function generateWithRetry(text, lang) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      return await synthesizeTts({ text, lang });
    } catch (err) {
      if (attempt === 4) throw err;
      const waitMs = 25000;
      console.warn(`[retry ${attempt}] Waiting ${waitMs / 1000}s after error: ${err.message.slice(0, 120)}`);
      await sleep(waitMs);
    }
  }
}

async function main() {
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  let generatedCount = 0;
  for (const prompt of FIXED_PROMPTS) {
    for (const [lang, text] of Object.entries(prompt.texts)) {
      const fileName = `${prompt.key}_${lang}.mp3`;
      const targetPath = path.join(outputDir, fileName);

      if (fs.existsSync(targetPath) && fs.statSync(targetPath).size > 1000) {
        console.log(`[skip] ${fileName} already exists`);
        continue;
      }

      if (generatedCount > 0) {
        // Free-tier Gemini TTS limit is 3 RPM; space requests by 22s
        await sleep(22000);
      }

      console.log(`[gen] Generating ${fileName}...`);
      const res = await generateWithRetry(text, LANG_CODE_TO_BCP47[lang]);
      fs.writeFileSync(targetPath, res.audioBuffer);
      generatedCount += 1;
      console.log(`[done] Saved ${fileName} (${res.audioBuffer.length} bytes, ${res.contentType})`);
    }
  }

  console.log('All static voice prompts generated in:', outputDir);
}

main().catch((err) => {
  console.error('Failed to generate static voice prompts:', err);
  process.exit(1);
});
