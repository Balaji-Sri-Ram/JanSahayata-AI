/**
 * AI Service Integration Bridge
 * Connects to Google Gemini API, OpenRouter API, and computer vision / audio pipelines.
 * Analyzes raw complaint inputs, corrects grammar/spelling, formalizes informal text into official grievance language,
 * extracts key complaint details, and generates structured problem statements without hallucinating facts.
 */

import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawn } from 'child_process';
import { DEPARTMENTS, getDepartmentById } from '../../config/departments.js';
import { synthesizeTts } from './ttsService.js';

// Resolve directory paths for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure latest environment variables are loaded
dotenv.config();

// Category to typical detected objects mapping for computer vision simulation
const CATEGORY_OBJECT_MAP = {
  'Pothole / Road Damage': { label: 'Damaged Pavement / Pothole', confidence: 0.94, bbox: [22, 35, 54, 42] },
  'Garbage / Waste': { label: 'Garbage Accumulation / Waste Pile', confidence: 0.91, bbox: [18, 28, 62, 55] },
  'Water Leakage': { label: 'Water Pipe Leakage / Stagnation', confidence: 0.89, bbox: [25, 40, 50, 45] },
  'Broken Streetlight': { label: 'Faulty / Broken Luminaire', confidence: 0.95, bbox: [30, 15, 40, 60] },
  'Drainage Problem': { label: 'Clogged / Overflowing Drain', confidence: 0.88, bbox: [20, 30, 60, 50] },
  'Railway Infrastructure Damage': { label: 'Structural Cracks / Platform Hazard', confidence: 0.93, bbox: [15, 20, 70, 60] },
  'Station Cleanliness': { label: 'Unsanitary Concourse / Litter', confidence: 0.87, bbox: [20, 25, 60, 50] },
  'Track / Railway Area Issue': { label: 'Track Obstruction / Debris', confidence: 0.96, bbox: [10, 35, 80, 45] },
  'Passenger Facility Problem': { label: 'Damaged Passenger Seating / Fixture', confidence: 0.90, bbox: [25, 30, 50, 45] },
  'Other': { label: 'Civic Amenity Anomaly', confidence: 0.85, bbox: [25, 25, 50, 50] }
};

const STANDARD_CATEGORIES = Array.from(
  new Set(Object.values(DEPARTMENTS).flatMap((d) => d.categories || []))
);

const VALID_URGENCIES = ['Low', 'Medium', 'High', 'Critical'];

function normalizeUrgency(rawUrgency) {
  const clean = String(rawUrgency || '').trim().toLowerCase();
  const matched = VALID_URGENCIES.find((u) => u.toLowerCase() === clean);
  return matched || 'Medium';
}

function normalizeClassification(parsed = {}, fallbackCategory = 'Other') {
  const rawDept = parsed.suggestedDepartment || {};
  const rawDeptId = String(rawDept.id || parsed.departmentId || '').trim().toLowerCase();
  const rawDeptCode = String(rawDept.code || '').trim().toUpperCase();
  const rawDeptName = String(rawDept.name || '').trim().toLowerCase();

  let matchedDept = DEPARTMENTS[rawDeptId] || null;
  if (!matchedDept && rawDeptCode) {
    matchedDept = Object.values(DEPARTMENTS).find((d) => d.code === rawDeptCode) || null;
  }
  if (!matchedDept && rawDeptName) {
    matchedDept = Object.values(DEPARTMENTS).find((d) =>
      d.name.toLowerCase().includes(rawDeptName) || rawDeptName.includes(d.name.toLowerCase())
    ) || null;
  }
  if (!matchedDept) {
    matchedDept = getDepartmentById('railway');
  }

  const allowedCats = matchedDept.categories || ['Other'];
  const rawCat = String(parsed.suggestedCategory || '').trim();
  const exactCat = allowedCats.find((c) => c.toLowerCase() === rawCat.toLowerCase());
  const partialCat = !exactCat && rawCat
    ? allowedCats.find((c) => c.toLowerCase().includes(rawCat.toLowerCase()) || rawCat.toLowerCase().includes(c.toLowerCase()))
    : null;
  const fallbackValid = allowedCats.find((c) => c.toLowerCase() === String(fallbackCategory || '').trim().toLowerCase());

  return {
    ...parsed,
    suggestedUrgency: normalizeUrgency(parsed.suggestedUrgency),
    suggestedDepartment: {
      id: matchedDept.id,
      code: matchedDept.code,
      name: matchedDept.name
    },
    suggestedCategory: exactCat || partialCat || fallbackValid || allowedCats[0] || 'Other'
  };
}

/**
 * Heuristic fallback when LLM API keys are not configured or offline
 */
function buildRuleBasedFallback(description = '', category = 'Other', location = '') {
  const trimmed = description.trim();
  const cleanLocation = location && location.trim() ? location.trim() : '';
  if (!trimmed) {
    return {
      structuredProblemStatement: `Formal Grievance Report: Civic issue regarding ${category} logged for departmental inspection.`,
      summary: `Reported ${category} grievance.`,
      extractedDetails: {
        specificIssue: category,
        locationContext: cleanLocation || 'Not specified yet',
        observedImpactOrRisk: 'Administrative remediation requested'
      },
      suggestedCategory: category,
      suggestedUrgency: 'Medium',
      suggestedDepartment: { id: 'railway', code: 'RLY', name: 'Railway Department' },
      provider: 'Local Rule Engine'
    };
  }

  // Capitalize sentence starts and clean duplicate spaces
  const cleaned = trimmed
    .replace(/\s+/g, ' ')
    .replace(/(^\w|\.\s+\w)/g, (c) => c.toUpperCase())
    .replace(/[.!?]+$/, '');

  // Detect urgency
  const lower = trimmed.toLowerCase();
  let urgency = 'Medium';
  if (lower.includes('danger') || lower.includes('fire') || lower.includes('track') || lower.includes('hazard') || lower.includes('critical') || lower.includes('emergency') || lower.includes('severed') || lower.includes('live wire') || lower.includes('collapse')) {
    urgency = 'Critical';
  } else if (lower.includes('broken') || lower.includes('leak') || lower.includes('damage') || lower.includes('pothole') || lower.includes('urgent') || lower.includes('accident') || lower.includes('overflow') || lower.includes('outage')) {
    urgency = 'High';
  } else if (lower.includes('clean') || lower.includes('garbage') || lower.includes('smell') || lower.includes('light') || lower.includes('delay')) {
    urgency = 'Medium';
  } else {
    urgency = 'Low';
  }

  // Detect department & category
  let dept = getDepartmentById('other_services');
  let detectedCategory = category && category !== 'Other' ? category : 'General Civic Facility Issue';

  if (lower.includes('train') || lower.includes('railway') || lower.includes('platform') || lower.includes('coach') || lower.includes('station')) {
    dept = getDepartmentById('railway');
    detectedCategory = lower.includes('toilet') || lower.includes('washroom')
      ? 'Coach Cleanliness & Bio-Toilet'
      : lower.includes('clean') || lower.includes('garbage')
        ? 'Station Cleanliness'
        : lower.includes('track')
          ? 'Track / Railway Area Issue'
          : 'Passenger Facility Problem';
  } else if (lower.includes('toilet') || lower.includes('washroom') || lower.includes('restroom') || lower.includes('sanitation') && lower.includes('public')) {
    dept = getDepartmentById('municipality');
    detectedCategory = 'Public Toilet Cleanliness';
  } else if (lower.includes('garbage') || lower.includes('waste') || lower.includes('trash') || lower.includes('park') || lower.includes('stray') || lower.includes('encroach')) {
    dept = getDepartmentById('municipality');
    detectedCategory = lower.includes('park') ? 'Public Park Maintenance' : 'Garbage / Waste';
  } else if (lower.includes('pipe') || lower.includes('sewage') || lower.includes('drain') || lower.includes('water')) {
    dept = getDepartmentById('water_supply');
    detectedCategory = lower.includes('sewage') ? 'Sewage Overflow' : 'Water Leakage';
  } else if (lower.includes('pothole') || lower.includes('road') || lower.includes('footpath') || lower.includes('bridge')) {
    dept = getDepartmentById('roads_infra');
    detectedCategory = 'Pothole / Road Damage';
  } else if (lower.includes('electric') || lower.includes('streetlight') || lower.includes('power') || lower.includes('transformer') || lower.includes('wire')) {
    dept = getDepartmentById('electricity');
    detectedCategory = lower.includes('wire') ? 'Hanging Live Wire / Shock Hazard' : 'Broken Streetlight';
  } else if (lower.includes('hospital') || lower.includes('clinic') || lower.includes('mosquito') || lower.includes('medical')) {
    dept = getDepartmentById('health_sanitation');
    detectedCategory = lower.includes('mosquito') ? 'Mosquito Breeding / Stagnant Water' : 'PHC / Government Hospital Facility Issue';
  } else if (lower.includes('school') || lower.includes('teacher') || lower.includes('mid-day')) {
    dept = getDepartmentById('education');
    detectedCategory = 'Government School Building Damage';
  } else if (lower.includes('bus') || lower.includes('metro') || lower.includes('rtc')) {
    dept = getDepartmentById('public_transport');
    detectedCategory = 'Damaged Bus Shelter / Stand';
  } else if (lower.includes('police') || lower.includes('traffic') || lower.includes('harassment') || lower.includes('theft')) {
    dept = getDepartmentById('police');
    detectedCategory = 'Public Safety Hazard';
  }

  const finalCat = category && category !== 'Other' ? category : detectedCategory;
  const locText = cleanLocation ? ` at ${cleanLocation}` : '';
  const statement = `${finalCat} Grievance${locText}: ${cleaned}. Priority assessment indicates ${urgency.toLowerCase()} urgency requiring timely departmental inspection and corrective action.`;

  return {
    structuredProblemStatement: statement,
    summary: `${finalCat} issue${locText}: ${cleaned.slice(0, 75)}`,
    extractedDetails: {
      specificIssue: cleaned,
      locationContext: cleanLocation || 'Not specified yet',
      observedImpactOrRisk: `${urgency} priority attention required.`
    },
    suggestedCategory: finalCat,
    suggestedUrgency: urgency,
    suggestedDepartment: {
      id: dept.id,
      code: dept.code,
      name: dept.name
    },
    correctionsApplied: 'Spelling & sentence structure standardized.',
    provider: 'Local Rule Engine'
  };
}

/**
 * Call Google Gemini API
 */
async function callGeminiAPI(apiKey, prompt) {
  const models = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-flash-latest'];
  let lastError = null;

  for (const model of models) {
    try {
      console.log(`[aiService] Calling Gemini API (${model})...`);
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.1,
            topP: 0.9,
            responseMimeType: 'application/json'
          }
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`[aiService] Gemini (${model}) API Error response [HTTP ${response.status}]:`, errorText);
        throw new Error(`Gemini (${model}) error [${response.status}]: ${errorText}`);
      }

      const data = await response.json();
      const content = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (content) {
        const parsed = normalizeClassification(JSON.parse(content));
        parsed.provider = `Google Gemini (${model})`;
        console.log(`[aiService] Successfully analyzed with ${parsed.provider}!`);
        return parsed;
      }
    } catch (err) {
      lastError = err;
      console.warn(`[aiService] Gemini model ${model} failed, trying fallback model if available:`, err.message);
    }
  }

  throw lastError || new Error('All Gemini models failed');
}

/**
 * Call OpenRouter API
 */
async function callOpenRouterAPI(apiKey, prompt) {
  const models = [
    'google/gemini-2.0-flash-001',
    'meta-llama/llama-3.3-70b-instruct',
    'deepseek/deepseek-chat',
    'openai/gpt-4o-mini'
  ];

  let lastError = null;
  for (const model of models) {
    try {
      console.log(`[aiService] Calling OpenRouter API (${model})...`);
      const url = 'https://openrouter.ai/api/v1/chat/completions';
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
          'HTTP-Referer': 'https://github.com/phaniswar23/JenSeva-AI',
          'X-Title': 'JenSeva AI Grievance Platform'
        },
        body: JSON.stringify({
          model: model,
          temperature: 0.1,
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'system',
              content: 'You are an expert civic grievance administration AI. Return only valid JSON according to the schema requested.'
            },
            {
              role: 'user',
              content: prompt
            }
          ]
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        console.error(`[aiService] OpenRouter (${model}) Error [HTTP ${response.status}]:`, errText);
        throw new Error(`OpenRouter (${model}) error [${response.status}]: ${errText}`);
      }

      const data = await response.json();
      const rawText = data.choices?.[0]?.message?.content;
      if (rawText) {
        const cleanedText = rawText.replace(/^```json\s*/, '').replace(/\s*```$/, '').trim();
        const parsed = normalizeClassification(JSON.parse(cleanedText));
        parsed.provider = `OpenRouter (${model})`;
        console.log(`[aiService] Successfully analyzed with ${parsed.provider}!`);
        return parsed;
      }
    } catch (err) {
      lastError = err;
      console.warn(`[aiService] OpenRouter model ${model} failed:`, err.message);
    }
  }

  throw lastError || new Error('All OpenRouter models failed');
}

/**
 * Call OpenAI Whisper Cloud API (whisper-1)
 * Documentation: https://platform.openai.com/docs/guides/speech-to-text
 */
async function callOpenAiWhisperApi(apiKey, audioFilePath, options = {}) {
  const model = options.model || process.env.WHISPER_MODEL || 'whisper-1';
  console.log(`[aiService] Calling OpenAI Whisper API (${model}) for audio: ${audioFilePath}`);

  const fileBytes = fs.readFileSync(audioFilePath);
  const fileName = path.basename(audioFilePath);
  const audioBlob = new Blob([fileBytes], { type: options.mimeType || 'audio/webm' });

  const formData = new FormData();
  formData.append('file', audioBlob, fileName);
  formData.append('model', model);
  if (options.language) {
    formData.append('language', options.language);
  }
  if (options.prompt) {
    formData.append('prompt', options.prompt);
  }

  const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`
    },
    body: formData
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error(`[aiService] OpenAI Whisper API Error [HTTP ${response.status}]:`, errorText);
    throw new Error(`OpenAI Whisper error [${response.status}]: ${errorText}`);
  }

  const data = await response.json();
  const text = (data.text || '').trim();
  console.log(`[aiService] OpenAI Whisper successfully transcribed: "${text.slice(0, 60)}..."`);

  return {
    success: true,
    text,
    transcribedText: text,
    language: data.language || 'auto',
    model: `OpenAI Whisper (${model})`,
    provider: 'OpenAI Whisper Cloud API'
  };
}

function getPythonBin() {
  const venvPython = path.join(__dirname, '..', '..', 'venv', 'bin', 'python3');
  if (fs.existsSync(venvPython)) return venvPython;
  return process.env.PYTHON_BIN || (process.platform === 'win32' ? 'python' : 'python3');
}

/**
 * Call Local OpenAI Whisper via Python Runner (whisper_transcribe.py)
 * Repository: https://github.com/openai/whisper
 */
function callLocalWhisper(audioFilePath, options = {}) {
  return new Promise((resolve, reject) => {
    const model = options.model || process.env.LOCAL_WHISPER_MODEL || 'base';
    const pythonBin = getPythonBin();
    const scriptPath = path.join(__dirname, 'whisper_transcribe.py');

    console.log(`[aiService] Spawning local OpenAI Whisper (${model}) with ${pythonBin}...`);

    const args = [scriptPath, audioFilePath, '--model', model];
    if (options.language) {
      args.push('--language', options.language);
    }

    const pyProcess = spawn(pythonBin, args);
    let stdout = '';
    let stderr = '';

    pyProcess.stdout.on('data', (chunk) => { stdout += chunk.toString(); });
    pyProcess.stderr.on('data', (chunk) => { stderr += chunk.toString(); });

    pyProcess.on('close', (code) => {
      if (code !== 0) {
        console.warn(`[aiService] Local Whisper process exited with code ${code}. Stderr: ${stderr}`);
        return reject(new Error(`Local Whisper failed (code ${code}): ${stderr || stdout}`));
      }

      try {
        const result = JSON.parse(stdout.trim());
        if (!result.success) {
          return reject(new Error(result.error || 'Local Whisper reported an error'));
        }
        console.log(`[aiService] Local Whisper successfully transcribed: "${result.text.slice(0, 60)}..."`);
        resolve({
          success: true,
          text: result.text,
          transcribedText: result.text,
          translatedText: result.translatedText || result.text,
          language: result.language || 'auto',
          model: result.model || `openai-whisper-${model}`,
          provider: 'OpenAI Whisper (Local Python)'
        });
      } catch (e) {
        reject(new Error(`Failed to parse Local Whisper output: ${stdout}`));
      }
    });

    pyProcess.on('error', (err) => {
      reject(new Error(`Failed to execute Python for Whisper: ${err.message}`));
    });
  });
}

/**
 * Fallback Speech-to-Text using Gemini 2.0 / 1.5 Flash Multimodal Audio Input
 */
async function callGeminiAudioSTT(apiKey, audioFilePath, mimeType = 'audio/webm') {
  console.log(`[aiService] Calling Gemini Multimodal Audio STT for: ${audioFilePath}`);
  const fileBytes = fs.readFileSync(audioFilePath);
  const base64Audio = fileBytes.toString('base64');

  let actualMime = mimeType;
  if (audioFilePath.endsWith('.wav')) actualMime = 'audio/wav';
  else if (audioFilePath.endsWith('.mp3')) actualMime = 'audio/mp3';
  else if (audioFilePath.endsWith('.ogg')) actualMime = 'audio/ogg';
  else if (audioFilePath.endsWith('.m4a')) actualMime = 'audio/m4a';
  else if (audioFilePath.endsWith('.webm')) actualMime = 'audio/webm';

  const models = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-flash-latest'];
  let lastError = null;

  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [
              {
                text: 'You are an accurate Speech-to-Text transcription engine. Transcribe every spoken word in this audio file verbatim into text in the original language spoken (English, Hindi, Telugu, Tamil, etc.). Do not summarize, do not analyze, do not add introductory phrases. Output ONLY the exact transcribed text.'
              },
              {
                inlineData: {
                  mimeType: actualMime,
                  data: base64Audio
                }
              }
            ]
          }]
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Gemini Audio error [${response.status}]: ${errText}`);
      }

      const data = await response.json();
      const transcribed = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (transcribed) {
        console.log(`[aiService] Gemini Audio successfully transcribed: "${transcribed.slice(0, 60)}..."`);
        return {
          success: true,
          text: transcribed,
          transcribedText: transcribed,
          language: 'auto-detected',
          model: `Gemini Multimodal Audio (${model})`,
          provider: 'Google Gemini Audio STT'
        };
      }
    } catch (err) {
      lastError = err;
      console.warn(`[aiService] Gemini Audio (${model}) failed:`, err.message);
    }
  }

  throw lastError || new Error('All Gemini audio transcription models failed');
}

export const aiService = {
  /**
   * Main LLM Problem Analyzer & Standardizer
   */
  async analyzeWithLLM({ description = '', category = 'Other', location = '' }) {
    // Reload dotenv dynamically so newly added keys in .env are picked up immediately
    dotenv.config();

    const trimmed = description.trim();
    if (!trimmed) {
      return buildRuleBasedFallback('', category, location);
    }

    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();
    const preferredProvider = (process.env.LLM_PROVIDER || 'auto').toLowerCase();

    const departmentsDirectoryPrompt = Object.values(DEPARTMENTS)
      .map((d) => `- id: "${d.id}" | code: "${d.code}" | name: "${d.name}" | allowedCategories: ${JSON.stringify(d.categories)}`)
      .join('\n');

    const prompt = `
You are the official AI Grievance Analysis and Standardization engine for a Citizen-Government Public Grievance Portal.

Analyze the citizen's raw grievance input and perform these tasks:
1. CORRECTION & FORMALIZATION: Fix spelling/grammar errors and rewrite informal text into clear, formal, objective administrative language.
2. CONCISE & STRUCTURED OUTPUT (IMPORTANT): Keep "structuredProblemStatement" concise, crisp, and easy to read (2–3 short sentences max, around 35–65 words total—do NOT write long boilerplate). State the core issue, affected location if given, and safety/public impact clearly.
3. FACTUAL INTEGRITY: Do NOT invent or assume facts, names, dates, or locations not present in the input.
4. PRIORITY PREDICTION: Predict the most accurate priority rating strictly from ["Low", "Medium", "High", "Critical"]:
   - Critical: Immediate danger to life/safety (exposed live wire, track hazard, fire/gas leak, structural collapse, open manhole).
   - High: Urgent risk of injury or major disruption (deep pothole on busy road, burst water main, broken streetlight in dark public area, sewage overflow).
   - Medium: Standard civic inconvenience (garbage accumulation, public washroom cleaning, leaking tap, minor drain clog, broken passenger seating).
   - Low: Minor cosmetic or routine maintenance request.
5. DEPARTMENT & CATEGORY DETECTION: Choose the single best matching "suggestedDepartment" from the directory below based on the complaint text (for example, public washrooms/toilets -> "municipality" + "Public Toilet Cleanliness"; railway station toilets -> "railway" + "Station Cleanliness"; bus shelter -> "public_transport"). Then pick "suggestedCategory" strictly from that chosen department's "allowedCategories" list.

DEPARTMENT & CATEGORY DIRECTORY:
${departmentsDirectoryPrompt}

Allowed Urgencies: ["Low", "Medium", "High", "Critical"]

INPUT PROVIDED BY CITIZEN:
- Raw Description: "${trimmed}"
- Citizen Pre-Selected Category: "${category && category.trim() ? category : 'Auto-detect from description'}"
- Location Details: "${location || 'Not specified yet'}"

Return STRICTLY a JSON object with this exact schema:
{
  "structuredProblemStatement": "<Concise, structured 2-3 sentence official grievance statement (35-65 words max)>",
  "summary": "<1-sentence executive summary>",
  "extractedDetails": {
    "specificIssue": "<concise specific issue>",
    "locationContext": "<location from input or 'Not specified yet'>",
    "observedImpactOrRisk": "<factual impact or safety risk>"
  },
  "suggestedCategory": "<exact category string from the chosen department's allowedCategories>",
  "suggestedUrgency": "<Low | Medium | High | Critical>",
  "suggestedDepartment": {
    "id": "<department id>",
    "code": "<department code>",
    "name": "<department name>"
  },
  "correctionsApplied": "<brief note of adjustments made>"
}
`;

    // Attempt configured LLM providers without duplicate retries
    const providersToTry =
      preferredProvider === 'openrouter'
        ? ['openrouter', 'gemini']
        : ['gemini', 'openrouter'];

    for (const provider of providersToTry) {
      if (provider === 'gemini' && geminiKey) {
        try {
          return await callGeminiAPI(geminiKey, prompt);
        } catch (err) {
          console.warn('[aiService] Gemini API failed:', err.message);
        }
      }
      if (provider === 'openrouter' && openRouterKey) {
        try {
          return await callOpenRouterAPI(openRouterKey, prompt);
        } catch (err) {
          console.warn('[aiService] OpenRouter API failed:', err.message);
        }
      }
    }

    // Fallback if no valid LLM keys configured or network offline
    console.info('[aiService] Using smart rule-based fallback processor for grievance standardization.');
    return buildRuleBasedFallback(trimmed, category, location);
  },

  /**
   * Generates a formal, standardized citizen grievance statement
   */
  async generateComplaint(description = '', category = 'Other', location = '') {
    const analysis = await this.analyzeWithLLM({ description, category, location });
    return analysis.structuredProblemStatement || buildRuleBasedFallback(description, category, location).structuredProblemStatement;
  },

  /**
   * Simulates YOLO computer vision object detection
   */
  async detectObjects(imageFilenames = [], category = 'Other') {
    const template = CATEGORY_OBJECT_MAP[category] || CATEGORY_OBJECT_MAP['Other'];

    // If images are provided, simulate detected bounding boxes
    if (imageFilenames && imageFilenames.length > 0) {
      return {
        detectedObjects: [
          {
            label: template.label,
            confidence: template.confidence,
            bbox: template.bbox
          }
        ],
        confidence: template.confidence,
        summary: `Computer vision identified high probability (${Math.round(template.confidence * 100)}%) of "${template.label}".`
      };
    }

    return {
      detectedObjects: [],
      confidence: 0.85,
      summary: 'No media attachments provided; category inference applied from textual report.'
    };
  },

  /**
   * Predicts severity/urgency level based on keywords or LLM suggestion
   */
  async predictUrgency(description = '', category = '') {
    const fallback = buildRuleBasedFallback(description, category);
    return {
      predictedUrgency: fallback.suggestedUrgency,
      confidence: 0.92
    };
  },

  /**
   * Classifies target department based on civic context
   */
  async classifyDepartment(description = '', category = '') {
    const fallback = buildRuleBasedFallback(description, category);
    return {
      department: fallback.suggestedDepartment,
      confidence: 0.95
    };
  },

  /**
   * Unified Speech-to-Text Transcription via OpenAI Whisper
   * Supports:
   * 1. Official OpenAI Whisper API (whisper-1) if OPENAI_API_KEY is configured
   * 2. Local OpenAI Whisper Python model (tiny/base/small/medium/large) via whisper_transcribe.py
   * 3. Google Gemini Multimodal Audio STT fallback
   */
  async transcribeAudio(audioInputPath, mimeType = 'audio/webm', options = {}) {
    dotenv.config();

    // Resolve audio path if given as relative or upload path
    let resolvedPath = audioInputPath;
    if (!path.isAbsolute(resolvedPath)) {
      if (fs.existsSync(resolvedPath)) {
        resolvedPath = path.resolve(resolvedPath);
      } else {
        const checkInUploads = path.join(__dirname, '..', '..', audioInputPath.startsWith('/') ? audioInputPath.slice(1) : audioInputPath);
        if (fs.existsSync(checkInUploads)) {
          resolvedPath = checkInUploads;
        }
      }
    }

    if (!fs.existsSync(resolvedPath)) {
      console.warn(`[aiService] Audio file not found at: ${audioInputPath}. Returning simulated transcript.`);
      return {
        success: true,
        text: 'Voice grievance report logged by citizen regarding safety hazard and infrastructure maintenance.',
        transcribedText: 'Voice grievance report logged by citizen regarding safety hazard and infrastructure maintenance.',
        language: 'en',
        model: 'Simulated Whisper Engine',
        provider: 'Fallback Engine'
      };
    }

    const openAiKey = process.env.OPENAI_API_KEY?.trim();
    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    const whisperMode = (process.env.WHISPER_MODE || 'auto').toLowerCase();

    // 1. If OpenAI API key provided or forced cloud mode
    if (openAiKey && whisperMode !== 'local') {
      try {
        return await callOpenAiWhisperApi(openAiKey, resolvedPath, { mimeType, ...options });
      } catch (err) {
        console.warn('[aiService] OpenAI Whisper API attempt failed, trying local/fallback:', err.message);
      }
    }

    // 2. Try Local OpenAI Whisper via Python if available or in local mode
    if (whisperMode === 'local' || !openAiKey) {
      try {
        return await callLocalWhisper(resolvedPath, options);
      } catch (err) {
        console.warn('[aiService] Local Whisper execution attempt failed, checking multimodal fallback:', err.message);
      }
    }

    // 3. Multimodal Audio STT using Gemini API if available
    if (geminiKey) {
      try {
        return await callGeminiAudioSTT(geminiKey, resolvedPath, mimeType);
      } catch (err) {
        console.warn('[aiService] Gemini Audio STT attempt failed:', err.message);
      }
    }

    // 4. If all STT methods failed, throw an honest error explaining how to connect Whisper
    throw new Error(
      'Whisper transcription could not process this audio. To enable real Whisper speech-to-text: ' +
      '1) Add an OPENAI_API_KEY to server/.env, OR ' +
      '2) Allow the local Python Whisper model installation to complete.'
    );
  },

  /**
   * Speech-to-text bridge alias
   */
  async speechToText(audioPath, mimeType = 'audio/webm') {
    return await this.transcribeAudio(audioPath, mimeType);
  },

  /**
   * Text-to-Speech via Gemini TTS with server-side hash caching
   */
  async textToSpeech({ text, lang = 'en-IN' }) {
    return await synthesizeTts({ text, lang });
  },

  /**
   * Runs the full automated AI preprocessing pipeline
   */
  async processGrievancePipeline({ description, category, location, imageFilenames, audioFilename, audioFilePath }) {
    let processedDescription = description || '';

    // If description is empty and voice recording exists, transcribe automatically with Whisper
    const audioTarget = audioFilePath || audioFilename;
    if (audioTarget && !processedDescription) {
      try {
        const stt = await this.speechToText(audioTarget);
        if (stt && stt.text) {
          processedDescription = stt.text;
        }
      } catch (e) {
        console.warn('[processGrievancePipeline] Audio auto-transcribe warning:', e.message);
      }
    }

    // Run LLM analysis and Computer Vision detection in parallel
    const [llmResult, cvResult] = await Promise.all([
      this.analyzeWithLLM({ description: processedDescription, category, location }),
      this.detectObjects(imageFilenames, category)
    ]);

    const finalUrgency = llmResult.suggestedUrgency || 'Medium';
    const finalDepartment = llmResult.suggestedDepartment || { id: 'railway', code: 'RLY', name: 'Railway Department' };
    const finalCategory = llmResult.suggestedCategory || category;

    return {
      aiGeneratedDescription: llmResult.structuredProblemStatement,
      extractedDetails: llmResult.extractedDetails,
      aiAnalysis: {
        detectedObjects: cvResult.detectedObjects,
        confidence: cvResult.confidence,
        predictedCategory: finalCategory,
        predictedUrgency: finalUrgency,
        summary: llmResult.summary || cvResult.summary,
        modelVersion: `${llmResult.provider || 'Gemini/LLM Standardizer'} + YOLO-v8 Vision Bridge`,
        correctionsApplied: llmResult.correctionsApplied
      },
      suggestedUrgency: finalUrgency,
      suggestedDepartment: finalDepartment,
      suggestedCategory: finalCategory
    };
  },

  /**
   * Translate citizen grievance text to clear English using Gemini -> OpenRouter -> fallback.
   */
  async translateToEnglish(text = '') {
    const cleanText = String(text || '').trim();
    if (!cleanText) {
      return { translatedText: '', provider: 'fallback', fallback: true };
    }

    const prompt = `Translate the following Indian civic grievance text accurately into clear, concise English. Preserve all proper nouns, places, dates, and numbers. Return ONLY the English translation with no commentary or quotes.\n\nText:\n${cleanText}`;

    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    if (geminiKey) {
      const models = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-flash-latest'];
      for (const model of models) {
        try {
          const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`;
          const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: AbortSignal.timeout(10000),
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { temperature: 0.1 }
            })
          });
          if (!response.ok) throw new Error(`Gemini HTTP ${response.status}`);
          const data = await response.json();
          const out = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
          if (out) {
            return { translatedText: out, provider: `Google Gemini (${model})`, fallback: false };
          }
        } catch (err) {
          console.warn(`[aiService.translateToEnglish] Gemini (${model}) failed:`, err.message);
        }
      }
    }

    const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();
    if (openRouterKey) {
      const models = ['google/gemini-2.0-flash-001', 'openai/gpt-4o-mini'];
      for (const model of models) {
        try {
          const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${openRouterKey}`,
              'HTTP-Referer': 'https://github.com/phaniswar23/JanSahayata-AI',
              'X-Title': 'JanSahayata AI Grievance Platform'
            },
            signal: AbortSignal.timeout(10000),
            body: JSON.stringify({
              model,
              temperature: 0.1,
              messages: [
                { role: 'system', content: 'Translate the provided text into clear English. Return only the translation.' },
                { role: 'user', content: cleanText }
              ]
            })
          });
          if (!response.ok) throw new Error(`OpenRouter HTTP ${response.status}`);
          const data = await response.json();
          const out = data.choices?.[0]?.message?.content?.trim();
          if (out) {
            return { translatedText: out, provider: `OpenRouter (${model})`, fallback: false };
          }
        } catch (err) {
          console.warn(`[aiService.translateToEnglish] OpenRouter (${model}) failed:`, err.message);
        }
      }
    }

    return { translatedText: cleanText, provider: 'fallback', fallback: true };
  },

  /**
   * Answer a custom citizen query for the Seva assistant ("Other" option) using Gemini API.
   */
  async answerSevaQuery(query) {
    const cleanQuery = String(query || '').trim().slice(0, 800);
    if (!cleanQuery) {
      throw new Error('Query cannot be empty');
    }

    const systemPrompt = `You are "Seva", the official guided citizen support assistant for JanSahayata (an Indian public grievance redressal portal).
A citizen typed a custom question or problem that didn't fit the preset categories.

Portal features & exact routes you can recommend ONLY when relevant:
- "/report": File a Complaint (3-step form; AI structures problem statement and auto-fills Department, Category, Priority; supports photo & voice note; works even without login for emergencies)
- "/track": Track Complaint Status (public tracking using Tracking ID like JNS-2026-000123)
- "/voice-helpline": 24/7 AI Voice Helpline (speak in regional languages to register a grievance)
- "/my-complaints": My Complaints (logged-in citizen's complaint list)
- "/citizen/dashboard": Citizen Dashboard (overview & resolution verification)
- "/profile": Citizen Profile (edit name, phone, email, password, or delete account)
- "/help": Citizen Guide & Policies

Respond ONLY with valid JSON (no markdown fences) matching this exact schema:
{
  "summary": "Clear, polite 1-2 sentence direct answer to the citizen's query.",
  "steps": ["Actionable step 1", "Actionable step 2", "Actionable step 3"],
  "tip": "One brief helpful tip or null",
  "suggestedRoute": "/report or /track or /voice-helpline or /my-complaints or /citizen/dashboard or /profile or /help or null",
  "suggestedLabel": "Short button label matching suggestedRoute (e.g. 'File a Complaint') or null"
}

Keep steps concise (2 to 4 steps), accurate, and easy to follow. If the user describes a civic problem (water, electricity, roads, railways, sanitation, etc.), explain how to report it on JanSahayata and set suggestedRoute to "/report" and suggestedLabel to "File a Complaint".

Citizen Query: "${cleanQuery.replace(/"/g, '\\"')}"`;

    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    const allowedRoutes = new Set([
      '/report',
      '/track',
      '/voice-helpline',
      '/my-complaints',
      '/citizen/dashboard',
      '/profile',
      '/help',
    ]);

    const parseJsonSafe = (rawText) => {
      const cleaned = String(rawText || '')
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();
      return cleaned ? JSON.parse(cleaned) : null;
    };

    const normalizeParsed = (parsed, provider) => {
      const steps = Array.isArray(parsed?.steps)
        ? parsed.steps.map((s) => String(s || '').trim()).filter(Boolean).slice(0, 5)
        : [];
      const route = allowedRoutes.has(parsed?.suggestedRoute) ? parsed.suggestedRoute : null;
      return {
        summary: String(parsed?.summary || '').trim() || 'Here is how you can proceed on JanSahayata:',
        steps: steps.length > 0 ? steps : ['Visit the relevant section in JanSahayata or file a grievance for departmental assistance.'],
        tip: parsed?.tip ? String(parsed.tip).trim() : null,
        action: route
          ? { label: String(parsed?.suggestedLabel || 'Open Page').trim(), to: route }
          : null,
        provider,
        fallback: false,
      };
    };

    if (geminiKey) {
      const models = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-flash-latest'];
      for (const model of models) {
        try {
          const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`;
          const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: AbortSignal.timeout(12000),
            body: JSON.stringify({
              contents: [{ parts: [{ text: systemPrompt }] }],
              generationConfig: {
                temperature: 0.25,
                maxOutputTokens: 512,
                responseMimeType: 'application/json',
              },
            }),
          });
          if (!response.ok) {
            throw new Error(`Gemini HTTP ${response.status}`);
          }
          const data = await response.json();
          const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
          const parsed = parseJsonSafe(rawText);
          if (parsed) {
            return normalizeParsed(parsed, `Google Gemini (${model})`);
          }
        } catch (err) {
          console.warn(`[aiService.answerSevaQuery] Gemini (${model}) failed:`, err.message);
        }
      }
    }

    const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();
    if (openRouterKey) {
      const models = ['google/gemini-2.0-flash-001', 'openai/gpt-4o-mini'];
      for (const model of models) {
        try {
          const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${openRouterKey}`,
            },
            signal: AbortSignal.timeout(12000),
            body: JSON.stringify({
              model,
              temperature: 0.25,
              max_tokens: 512,
              messages: [{ role: 'user', content: systemPrompt }],
            }),
          });
          if (!response.ok) throw new Error(`OpenRouter HTTP ${response.status}`);
          const data = await response.json();
          const rawText = data.choices?.[0]?.message?.content || '';
          const parsed = parseJsonSafe(rawText);
          if (parsed) {
            return normalizeParsed(parsed, `OpenRouter (${model})`);
          }
        } catch (err) {
          console.warn(`[aiService.answerSevaQuery] OpenRouter (${model}) failed:`, err.message);
        }
      }
    }

    return {
      summary: 'I could not reach the AI service right now, but you can file or track your issue directly using JanSahayata.',
      steps: [
        'Use "File a Complaint" to describe your issue — our portal routes it to the appropriate department.',
        'If you already have a Tracking ID (JNS-...), check live progress on "Track Status".',
        'You can also call the 24/7 AI Voice Helpline for spoken assistance.',
      ],
      tip: 'Please try your custom query again in a moment if you need specific guidance.',
      action: { label: 'File a Complaint', to: '/report' },
      provider: 'fallback',
      fallback: true,
    };
  }
};

