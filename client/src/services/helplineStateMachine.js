/**
 * Voice Helpline State Machine
 * Defines conversation phases (idle, greeting, department, confirm, listening, review, done),
 * 6-step progress definitions, multilingual prompts (en, hi, te),
 * department directory (1-9), speech matching, and keypad rules.
 */

export const CALL_PHASES = {
  IDLE: 'idle',
  GREETING: 'greeting',
  DEPARTMENT: 'department',
  CONFIRM: 'confirm',
  LISTENING: 'listening',
  REVIEW: 'review',
  DONE: 'done',
};

export const CALL_PROGRESS_STEPS = [
  { key: CALL_PHASES.GREETING, stepNumber: 1, titleKey: 'vhStep1Label', fallbackLabel: 'Choose language' },
  { key: CALL_PHASES.DEPARTMENT, stepNumber: 2, titleKey: 'vhStep2Label', fallbackLabel: 'Choose department' },
  { key: CALL_PHASES.CONFIRM, stepNumber: 3, titleKey: 'vhStep3Label', fallbackLabel: 'Confirm department' },
  { key: CALL_PHASES.LISTENING, stepNumber: 4, titleKey: 'vhStep4Label', fallbackLabel: 'Speak your problem' },
  { key: CALL_PHASES.REVIEW, stepNumber: 5, titleKey: 'vhStep5Label', fallbackLabel: 'Review and confirm' },
  { key: CALL_PHASES.DONE, stepNumber: 6, titleKey: 'vhStep6Label', fallbackLabel: 'Complaint registered' },
];

export const HELPLINE_LANGUAGES = {
  '1': { code: 'en', name: 'English', native: 'English', bcp47: 'en-IN' },
  '2': { code: 'hi', name: 'Hindi', native: 'हिन्दी', bcp47: 'hi-IN' },
  '3': { code: 'te', name: 'Telugu', native: 'తెలుగు', bcp47: 'te-IN' },
};

export const LANG_BY_CODE = {
  en: HELPLINE_LANGUAGES['1'],
  hi: HELPLINE_LANGUAGES['2'],
  te: HELPLINE_LANGUAGES['3'],
};

export const HELPLINE_DEPARTMENTS = [
  {
    key: '1',
    departmentId: 'railway',
    defaultCategory: 'Passenger Facility Problem',
    iconName: 'TrainFront',
    labels: {
      en: 'Railways',
      hi: 'रेलवे',
      te: 'రైల్వే',
    },
    keywords: ['rail', 'railway', 'railways', 'train', 'coach', 'station', 'platform', 'ticket', 'रेल', 'रेलवे', 'ट्रेन', 'రైల్వే', 'రైలు'],
  },
  {
    key: '2',
    departmentId: 'municipality',
    defaultCategory: 'Garbage / Waste',
    iconName: 'Building2',
    labels: {
      en: 'Municipality',
      hi: 'नगर निगम',
      te: 'మునిసిపాలిటీ',
    },
    keywords: ['municipal', 'municipality', 'garbage', 'waste', 'trash', 'drain', 'park', 'clean', 'नगर', 'निगम', 'कचरा', 'మునిసిపాలిటీ', 'చెత్త'],
  },
  {
    key: '3',
    departmentId: 'water_supply',
    defaultCategory: 'Water Leakage',
    iconName: 'Droplets',
    labels: {
      en: 'Water Supply',
      hi: 'जल आपूर्ति',
      te: 'నీటి సరఫరా',
    },
    keywords: ['water', 'pipe', 'leak', 'sewage', 'tap', 'supply', 'जल', 'पानी', 'పానీ', 'నీరు', 'నీటి'],
  },
  {
    key: '4',
    departmentId: 'electricity',
    defaultCategory: 'Broken Streetlight',
    iconName: 'Zap',
    labels: {
      en: 'Electricity',
      hi: 'विद्युत विभाग',
      te: 'విద్యుత్ శాఖ',
    },
    keywords: ['electric', 'electricity', 'power', 'current', 'light', 'streetlight', 'wire', 'transformer', 'बिजली', 'विद्युत', 'కరెంట్', 'విద్యుత్'],
  },
  {
    key: '5',
    departmentId: 'roads_infra',
    defaultCategory: 'Pothole / Road Damage',
    iconName: 'Construction',
    labels: {
      en: 'Roads (PWD)',
      hi: 'सड़क व पुल',
      te: 'రోడ్లు (PWD)',
    },
    keywords: ['road', 'roads', 'pothole', 'bridge', 'footpath', 'pwd', 'public works', 'सड़क', 'गड्ढा', 'రోడ్డు', 'గుంత'],
  },
  {
    key: '6',
    departmentId: 'health_sanitation',
    defaultCategory: 'PHC / Government Hospital Facility Issue',
    iconName: 'HeartPulse',
    labels: {
      en: 'Healthcare',
      hi: 'स्वास्थ्य',
      te: 'ఆరోగ్యం',
    },
    keywords: ['health', 'healthcare', 'hospital', 'clinic', 'doctor', 'sanitation', 'medicine', 'स्वास्थ्य', 'अस्पताल', 'ఆరోగ్యం', 'ఆసుపత్రి'],
  },
  {
    key: '7',
    departmentId: 'education',
    defaultCategory: 'Government School Building Damage',
    iconName: 'GraduationCap',
    labels: {
      en: 'Education',
      hi: 'शिक्षा',
      te: 'విద్య',
    },
    keywords: ['education', 'school', 'college', 'teacher', 'student', 'शिक्षा', 'स्कूल', 'విద్య', 'పాఠశాల'],
  },
  {
    key: '8',
    departmentId: 'police',
    defaultCategory: 'Public Safety Hazard',
    iconName: 'ShieldAlert',
    labels: {
      en: 'Police',
      hi: 'पुलिस',
      te: 'పోలీసు',
    },
    keywords: ['police', 'safety', 'theft', 'crime', 'traffic', 'security', 'पुलिस', 'పోలీసు'],
  },
  {
    key: '9',
    departmentId: 'other_services',
    defaultCategory: 'General Civic Facility Issue',
    iconName: 'Landmark',
    labels: {
      en: 'Other Services',
      hi: 'अन्य सेवाएं',
      te: 'ఇతర సేవలు',
    },
    keywords: ['other', 'general', 'others', 'अन्य', 'ఇతర'],
  },
];

export const getHelplineDepartmentByKey = (key) =>
  HELPLINE_DEPARTMENTS.find((d) => d.key === String(key)) || null;

/**
 * Matches spoken transcript or number word against the 9 helpline departments.
 */
export function matchDepartmentFromSpeech(transcript = '') {
  const text = String(transcript || '').trim().toLowerCase();
  if (!text) return null;

  const digitMatch = text.match(/\b([1-9])\b/);
  if (digitMatch) {
    return getHelplineDepartmentByKey(digitMatch[1]);
  }

  const wordDigitMap = {
    one: '1',
    two: '2',
    three: '3',
    four: '4',
    five: '5',
    six: '6',
    seven: '7',
    eight: '8',
    nine: '9',
    एक: '1',
    दो: '2',
    तीन: '3',
    चार: '4',
    पांच: '5',
    छह: '6',
    सात: '7',
    आठ: '8',
    नौ: '9',
    ఒకటి: '1',
    రెండు: '2',
    మూడు: '3',
    నాలుగు: '4',
    ఐదు: '5',
    ఆరు: '6',
    ఏడు: '7',
    ఎనిమిది: '8',
    తొమ్మిది: '9',
  };

  for (const [word, key] of Object.entries(wordDigitMap)) {
    if (text.includes(word)) {
      return getHelplineDepartmentByKey(key);
    }
  }

  for (const dept of HELPLINE_DEPARTMENTS) {
    for (const kw of dept.keywords) {
      if (text.includes(kw)) {
        return dept;
      }
    }
  }

  return null;
}

export const STATIC_VOICE_KEYS = {
  WELCOME: 'welcome',
  DEPARTMENT_MENU: 'department_menu',
  SPEAK_PROBLEM: 'speak_problem',
  CONFIRM_PROBLEM: 'confirm_problem',
  THANK_YOU: 'thank_you',
  INVALID: 'invalid',
  HELP: 'help',
};

export function getStaticPromptUrl(staticKey, langCode = 'en') {
  const safeLang = ['en', 'hi', 'te'].includes(langCode) ? langCode : 'en';
  return `/voice/${staticKey}_${safeLang}.mp3`;
}

export const DIALOGUES = {
  welcome: {
    en: 'Namaste. Welcome to JanSahayata Voice Helpline. Choose your language: press 1 for English, 2 for Hindi, or 3 for Telugu.',
    hi: 'नमस्ते। जनसहायता वॉइस हेल्पलाइन में आपका स्वागत है। अपनी भाषा चुनें: अंग्रेज़ी के लिए 1, हिंदी के लिए 2, या तेलुगु के लिए 3 दबाएं।',
    te: 'నమస్తే. జనసహాయత వాయిస్ హెల్ప్‌లైన్‌కు స్వాగతం. మీ భాషను ఎంచుకోండి: ఇంగ్లీష్ కోసం 1, హిందీ కోసం 2, లేదా తెలుగు కోసం 3 నొక్కండి.',
  },
  departmentSelection: {
    en: 'Which department is your problem about? Say it, or press a number.',
    hi: 'आपकी समस्या किस विभाग से जुड़ी है? बोलें, या नंबर दबाएं।',
    te: 'మీ సమస్య ఏ విభాగానికి సంబంధించినది? చెప్పండి, లేదా నంబర్ నొక్కండి.',
  },
  departmentConfirmation: (dept, lang = 'en') => {
    const name = dept.labels[lang] || dept.labels.en;
    if (lang === 'hi') {
      return `आपने ${name} चुना है। पुष्टि के लिए 1, या बदलने के लिए 2 दबाएं।`;
    }
    if (lang === 'te') {
      return `మీరు ${name} ఎంచుకున్నారు. నిర్ధారించడానికి 1, లేదా మార్చడానికి 2 నొక్కండి.`;
    }
    return `You chose ${name}. Press 1 to confirm, or 2 to change.`;
  },
  grievanceInput: {
    en: 'Please speak your problem clearly after the beep.',
    hi: 'कृपया बीप के बाद अपनी समस्या साफ-साफ बोलें।',
    te: 'దయచేసి బీప్ తర్వాత మీ సమస్యను స్పష్టంగా చెప్పండి.',
  },
  grievanceConfirmation: {
    en: 'Thank you. I have noted your problem statement. Please add more information like your location and priority details below, then choose Confirm or Edit.',
    hi: 'धन्यवाद। मैंने आपकी समस्या दर्ज कर ली है। कृपया नीचे अपना स्थान और प्राथमिकता विवरण जोड़ें, फिर पुष्टि करें या बदलें चुनें।',
    te: 'ధన్యవాదాలు. మీ సమస్యను నమోదు చేశాను. దయచేసి క్రింద మీ ప్రదేశం మరియు ప్రాధాన్యత వివరాలను జోడించి, నిర్ధారించండి లేదా మార్చండి ఎంచుకోండి.',
  },
  submittedSuccess: (complaintId, lang = 'en') => {
    const spacedId = String(complaintId || '').split('').join(' ');
    if (lang === 'hi') {
      return `धन्यवाद। आपकी शिकायत दर्ज हो गई है। आपकी शिकायत संख्या ${spacedId} है।`;
    }
    if (lang === 'te') {
      return `ధన్యవాదాలు. మీ ఫిర్యాదు నమోదైంది. మీ ఫిర్యాదు సంఖ్య ${spacedId}.`;
    }
    return `Thank you. Your complaint is registered. Your complaint ID is ${spacedId}.`;
  },
  invalidInput: {
    en: 'That key does not work here. Please try another key, or press 0 to hear this step again.',
    hi: 'यह कुंजी यहां काम नहीं करती। कृपया सही कुंजी दबाएं, या दोबारा सुनने के लिए 0 दबाएं।',
    te: 'ఈ బటన్ ఇక్కడ పనిచేయదు. దయచేసి సరైన బటన్ నొక్కండి, లేదా మళ్ళీ వినడానికి 0 నొక్కండి.',
  },
  humanAssistance: {
    en: 'For human assistance, call toll-free 1800 11 4000. Press 0 to hear this step again.',
    hi: 'मानव सहायता के लिए टोल-फ्री नंबर 1800 11 4000 पर कॉल करें। दोबारा सुनने के लिए 0 दबाएं।',
    te: 'ప్రతినిధి సహాయం కోసం టోల్-ఫ్రీ నంబర్ 1800 11 4000 కు కాల్ చేయండి. మళ్ళీ వినడానికి 0 నొక్కండి.',
  },
};

export function getValidKeysForPhase(phase) {
  switch (phase) {
    case CALL_PHASES.GREETING:
      return ['1', '2', '3', '0', '#'];
    case CALL_PHASES.DEPARTMENT:
      return ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '*', '#'];
    case CALL_PHASES.CONFIRM:
      return ['1', '2', '0', '*', '#'];
    case CALL_PHASES.LISTENING:
      return ['0', '*', '#'];
    case CALL_PHASES.REVIEW:
      return ['1', '2', '3', '0', '*', '#'];
    case CALL_PHASES.DONE:
      return ['0', '#'];
    default:
      return [];
  }
}

export function getPreviousPhase(phase) {
  switch (phase) {
    case CALL_PHASES.DEPARTMENT:
      return CALL_PHASES.GREETING;
    case CALL_PHASES.CONFIRM:
      return CALL_PHASES.DEPARTMENT;
    case CALL_PHASES.LISTENING:
      return CALL_PHASES.CONFIRM;
    case CALL_PHASES.REVIEW:
      return CALL_PHASES.LISTENING;
    default:
      return null;
  }
}

const LANGUAGE_SPEECH_ALIASES = [
  {
    key: '1',
    terms: [
      '1', 'one', 'won', 'first',
      'ek', 'aik', 'एक',
      'okati', 'okhati', 'oka', 'ఒకటి',
      'english', 'angrezi', 'inglish', 'अंग्रेजी', 'इंग्लिश', 'ఇంగ్లీష్',
    ],
  },
  {
    key: '2',
    terms: [
      '2', 'two', 'too', 'second',
      'do', 'dho', 'dhoh', 'though', 'dough', 'tho', 'दो',
      'rendu', 'rendo', 'రెండు',
      'hindi', 'hindee', 'हिन्दी', 'हिंदी', 'హిందీ',
    ],
  },
  {
    key: '3',
    terms: [
      '3', 'three', 'tree', 'third',
      'teen', 'theen', 'तीन',
      'muudu', 'moodu', 'mudu', 'mudo', 'modu', 'modo', 'mood', 'మూడు',
      'telugu', 'telgu', 'तेलुगु', 'తెలుగు',
    ],
  },
];

export const WELCOME_LANGUAGE_SEGMENTS = [
  {
    langCode: 'en',
    text: 'Namaste. Welcome to JanSahayata Voice Helpline. Say or press 1 for English.',
  },
  {
    langCode: 'hi',
    text: 'हिंदी के लिए दो बोलें या दबाएं।',
  },
  {
    langCode: 'te',
    text: 'తెలుగు కోసం మూడు చెప్పండి లేదా నొక్కండి.',
  },
];

/**
 * Matches spoken language choice (digits, English/Hindi/Telugu number words, or language names).
 * Returns '1' (English), '2' (Hindi), '3' (Telugu), or null.
 */
export function matchLanguageFromSpeech(transcript = '') {
  const normalized = String(transcript || '')
    .toLowerCase()
    .replace(/[.,!?।]/g, ' ')
    .trim();
  if (!normalized) return null;

  const tokens = normalized.split(/\s+/);
  for (const entry of LANGUAGE_SPEECH_ALIASES) {
    for (const term of entry.terms) {
      if (tokens.includes(term) || normalized === term) {
        return entry.key;
      }
    }
  }
  return null;
}
