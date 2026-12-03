/**
 * AI Voice Assistance / Interactive Helpline State Machine
 * Defines conversation states, multilingual prompts (en, hi, te),
 * department keypad directory (1-9), valid key rules, and transitions.
 */

export const CALL_STATES = {
  IDLE: 'IDLE',
  CONNECTING: 'CONNECTING',
  WELCOME: 'WELCOME',
  LANGUAGE_SELECTION: 'LANGUAGE_SELECTION',
  DEPARTMENT_SELECTION: 'DEPARTMENT_SELECTION',
  DEPARTMENT_CONFIRMATION: 'DEPARTMENT_CONFIRMATION',
  GRIEVANCE_INPUT: 'GRIEVANCE_INPUT',
  GRIEVANCE_CONFIRMATION: 'GRIEVANCE_CONFIRMATION',
  SUBMITTING: 'SUBMITTING',
  COMPLETED: 'COMPLETED',
  ERROR: 'ERROR',
};

export const CALL_PROGRESS_STEPS = [
  { key: 'LANGUAGE_SELECTION', label: 'Language', short: '1' },
  { key: 'DEPARTMENT_SELECTION', label: 'Department', short: '2' },
  { key: 'DEPARTMENT_CONFIRMATION', label: 'Confirm Dept', short: '3' },
  { key: 'GRIEVANCE_INPUT', label: 'Speak Issue', short: '4' },
  { key: 'GRIEVANCE_CONFIRMATION', label: 'Review', short: '5' },
  { key: 'COMPLETED', label: 'Registered', short: '6' },
];

export const HELPLINE_LANGUAGES = {
  '1': { code: 'en', name: 'English', native: 'English', bcp47: 'en-IN' },
  '2': { code: 'hi', name: 'Hindi', native: 'हिन्दी', bcp47: 'hi-IN' },
  '3': { code: 'te', name: 'Telugu', native: 'తెలుగు', bcp47: 'te-IN' },
};

export const HELPLINE_DEPARTMENTS = [
  {
    key: '1',
    departmentId: 'railway',
    defaultCategory: 'Passenger Facility Problem',
    labels: {
      en: 'Railways',
      hi: 'रेलवे विभाग',
      te: 'రైల్వే శాఖ',
    },
    confirmScope: {
      en: 'railway services',
      hi: 'रेलवे सेवाओं',
      te: 'రైల్వే సేవలకు',
    },
  },
  {
    key: '2',
    departmentId: 'municipality',
    defaultCategory: 'Garbage / Waste',
    labels: {
      en: 'Municipality',
      hi: 'नगर निगम',
      te: 'మునిసిపాలిటీ',
    },
    confirmScope: {
      en: 'municipal civic services',
      hi: 'नगर निगम नागरिक सेवाओं',
      te: 'మున్సిపల్ పౌర సేవలకు',
    },
  },
  {
    key: '3',
    departmentId: 'water_supply',
    defaultCategory: 'Water Leakage',
    labels: {
      en: 'Water Supply',
      hi: 'जल आपूर्ति विभाग',
      te: 'నీటి సరఫరా శాఖ',
    },
    confirmScope: {
      en: 'water supply and sewerage services',
      hi: 'जल आपूर्ति और सीवरेज सेवाओं',
      te: 'నీటి సరఫరా మరియు డ్రైనేజీ సేవలకు',
    },
  },
  {
    key: '4',
    departmentId: 'electricity',
    defaultCategory: 'Broken Streetlight',
    labels: {
      en: 'Electricity',
      hi: 'विद्युत विभाग',
      te: 'విద్యుత్ శాఖ',
    },
    confirmScope: {
      en: 'electricity and power services',
      hi: 'बिजली और विद्युत सेवाओं',
      te: 'విద్యుత్ మరియు పవర్ సేవలకు',
    },
  },
  {
    key: '5',
    departmentId: 'roads_infra',
    defaultCategory: 'Pothole / Road Damage',
    labels: {
      en: 'Public Works Department',
      hi: 'लोक निर्माण विभाग (PWD)',
      te: 'ప్రజా పనుల శాఖ (PWD)',
    },
    confirmScope: {
      en: 'public works, roads, and bridges',
      hi: 'लोक निर्माण, सड़कों और पुलों',
      te: 'రోడ్లు, వంతెనలు మరియు ప్రజా పనులకు',
    },
  },
  {
    key: '6',
    departmentId: 'health_sanitation',
    defaultCategory: 'PHC / Government Hospital Facility Issue',
    labels: {
      en: 'Healthcare',
      hi: 'स्वास्थ्य सेवाएं',
      te: 'ఆరోగ్య శాఖ',
    },
    confirmScope: {
      en: 'public healthcare and sanitation services',
      hi: 'सार्वजनिक स्वास्थ्य और स्वच्छता सेवाओं',
      te: 'ప్రజా ఆరోగ్యం మరియు పారిశుధ్య సేవలకు',
    },
  },
  {
    key: '7',
    departmentId: 'education',
    defaultCategory: 'Government School Building Damage',
    labels: {
      en: 'Education',
      hi: 'शिक्षा विभाग',
      te: 'విద్యా శాఖ',
    },
    confirmScope: {
      en: 'government education and school services',
      hi: 'सरकारी शिक्षा और विद्यालय सेवाओं',
      te: 'ప్రభుత్వ విద్య మరియు పాఠశాల సేవలకు',
    },
  },
  {
    key: '8',
    departmentId: 'police',
    defaultCategory: 'Public Safety Hazard',
    labels: {
      en: 'Police Department',
      hi: 'पुलिस विभाग',
      te: 'పోలీసు శాఖ',
    },
    confirmScope: {
      en: 'police and public safety services',
      hi: 'पुलिस और जन सुरक्षा सेवाओं',
      te: 'పోలీసు మరియు ప్రజా భద్రతా సేవలకు',
    },
  },
  {
    key: '9',
    departmentId: 'other_services',
    defaultCategory: 'General Civic Facility Issue',
    labels: {
      en: 'Other Government Services',
      hi: 'अन्य सरकारी सेवाएं',
      te: 'ఇతర ప్రభుత్వ సేవలు',
    },
    confirmScope: {
      en: 'other government services',
      hi: 'अन्य सरकारी सेवाओं',
      te: 'ఇతర ప్రభుత్వ సేవలకు',
    },
  },
];

export const getHelplineDepartmentByKey = (key) =>
  HELPLINE_DEPARTMENTS.find((d) => d.key === String(key)) || null;

export const DIALOGUES = {
  welcome: {
    en: 'Namaste! Welcome to JanSahayata AI Assistance. I am your virtual government assistance representative. I can help you register your grievances and connect you with the appropriate department. Please follow my instructions.',
    hi: 'नमस्ते! जनसहायता एआई हेल्पलाइन में आपका स्वागत है। मैं आपकी आभासी सरकारी सहायता प्रतिनिधि हूं। मैं आपकी शिकायत दर्ज करने और आपको सही विभाग से जोड़ने में मदद कर सकती हूं। कृपया मेरे निर्देशों का पालन करें।',
    te: 'నమస్తే! జనసహాయత AI హెల్ప్‌లైన్‌కు స్వాగతం. నేను మీ వర్చువల్ ప్రభుత్వ సహాయ ప్రతినిధిని. మీ ఫిర్యాదులను నమోదు చేయడానికి మరియు సంబంధిత శాఖకు చేరవేయడానికి నేను సహాయం చేస్తాను. దయచేసి నా సూచనలను అనుసరించండి.',
  },
  languageSelection: {
    en: 'Please select your preferred language. Press 1 for English, 2 for Hindi, and 3 for Telugu.',
    hi: 'Please select your preferred language. Press 1 for English, 2 for Hindi, and 3 for Telugu.',
    te: 'Please select your preferred language. Press 1 for English, 2 for Hindi, and 3 for Telugu.',
  },
  departmentSelection: {
    en: 'Please select the department related to your problem. Press 1 for Railways, 2 for Municipality, 3 for Water Supply, 4 for Electricity, 5 for Public Works Department, 6 for Healthcare, 7 for Education, 8 for Police Department, and 9 for Other Government Services.',
    hi: 'कृपया अपनी समस्या से संबंधित विभाग चुनें। रेलवे के लिए 1, नगर निगम के लिए 2, जल आपूर्ति के लिए 3, बिजली के लिए 4, लोक निर्माण विभाग के लिए 5, स्वास्थ्य सेवाओं के लिए 6, शिक्षा के लिए 7, पुलिस विभाग के लिए 8, और अन्य सरकारी सेवाओं के लिए 9 दबाएं।',
    te: 'దయచేసి మీ సమస్యకు సంబంధించిన శాఖను ఎంచుకోండి. రైల్వే కోసం 1, మునిసిపాలిటీ కోసం 2, నీటి సరఫరా కోసం 3, విద్యుత్ కోసం 4, ప్రజా పనుల శాఖ కోసం 5, ఆరోగ్య సేవల కోసం 6, విద్య కోసం 7, పోలీసు శాఖ కోసం 8, మరియు ఇతర ప్రభుత్వ సేవల కోసం 9 నొక్కండి.',
  },
  departmentConfirmation: (dept, lang) => {
    const name = dept.labels[lang] || dept.labels.en;
    const scope = dept.confirmScope[lang] || dept.confirmScope.en;
    if (lang === 'hi') {
      return `आपने ${name} चुना है। क्या आपकी शिकायत ${scope} से संबंधित है? जारी रखने के लिए 1 दबाएं या दूसरा विभाग चुनने के लिए 2 दबाएं।`;
    }
    if (lang === 'te') {
      return `మీరు ${name} ఎంచుకున్నారు. మీ ఫిర్యాదు ${scope} సంబంధించినదా? కొనసాగడానికి 1 నొక్కండి లేదా మరో శాఖను ఎంచుకోవడానికి 2 నొక్కండి.`;
    }
    return `You have selected ${name}. Is your complaint related to ${scope}? Press 1 to continue or 2 to select another department.`;
  },
  grievanceInput: {
    en: 'Please briefly explain your problem after the beep. You can describe your issue in your preferred supported language.',
    hi: 'कृपया बीप के बाद संक्षेप में अपनी समस्या बताएं। आप अपनी पसंदीदा समर्थित भाषा में अपनी समस्या का वर्णन कर सकते हैं।',
    te: 'దయచేసి బీప్ శబ్దం తర్వాత మీ సమస్యను క్లుప్తంగా వివరించండి. మీరు ఎంచుకున్న భాషలో మీ సమస్యను చెప్పవచ్చు.',
  },
  grievanceConfirmation: {
    en: 'Thank you. I have understood your complaint. Please review the details before proceeding. Press 1 to confirm and submit, 2 to record complaint again, or 3 to change department.',
    hi: 'धन्यवाद। मैंने आपकी शिकायत समझ ली है। आगे बढ़ने से पहले विवरण जांच लें। पुष्टि कर सबमिट करने के लिए 1, शिकायत दोबारा रिकॉर्ड करने के लिए 2, या विभाग बदलने के लिए 3 दबाएं।',
    te: 'ధన్యవాదాలు. మీ ఫిర్యాదు నాకు అర్థమైంది. కొనసాగే ముందు వివరాలను పరిశీలించండి. నిర్ధారించి సమర్పించడానికి 1, మళ్ళీ రికార్డ్ చేయడానికి 2, లేదా శాఖను మార్చడానికి 3 నొక్కండి.',
  },
  submittedSuccess: (complaintId, lang) => {
    const spacedId = String(complaintId || '').split('').join(' ');
    if (lang === 'hi') {
      return `आपकी शिकायत सफलतापूर्वक दर्ज हो गई है। आपका शिकायत संदर्भ नंबर ${spacedId} है। आप इस नंबर से जनसहायता पर अपनी शिकायत ट्रैक कर सकते हैं।`;
    }
    if (lang === 'te') {
      return `మీ ఫిర్యాదు విజయవంతంగా నమోదైంది. మీ ఫిర్యాదు రిఫరెన్స్ నంబర్ ${spacedId}. జనసహాయతలో మీ ఫిర్యాదును ట్రాక్ చేయడానికి ఈ నంబర్‌ను ఉపయోగించవచ్చు.`;
    }
    return `Your grievance has been successfully registered. Your grievance reference number is ${spacedId}. You can use this reference number to track your complaint through JanSahayata.`;
  },
  invalidInput: {
    en: 'Invalid selection for this step. Please press a highlighted valid key, or press 0 to repeat instructions.',
    hi: 'इस चरण के लिए यह विकल्प मान्य नहीं है। कृपया मान्य कुंजी दबाएं या निर्देश दोबारा सुनने के लिए 0 दबाएं।',
    te: 'ఈ దశకు ఇది సరైన ఎంపిక కాదు. దయచేసి చెల్లుబాటు అయ్యే బటన్‌ను నొక్కండి లేదా సూచనలను మళ్ళీ వినడానికి 0 నొక్కండి.',
  },
  humanAssistance: {
    en: 'Connecting you to citizen assistance details: Our toll-free CPGRAMS national helpline desk is 1800-11-4000, available 24 by 7. Press 0 to repeat your current AI helpline step.',
    hi: 'नागरिक सहायता जानकारी: हमारा टोल-फ्री सीपीग्राम्स हेल्पलाइन नंबर 1800-11-4000 चौबीसों घंटे उपलब्ध है। वर्तमान चरण दोबारा सुनने के लिए 0 दबाएं।',
    te: 'పౌర సహాయ వివరాలు: మా టోల్-ఫ్రీ CPGRAMS హెల్ప్‌లైన్ నంబర్ 1800-11-4000 24 గంటలూ అందుబాటులో ఉంది. ప్రస్తుత దశను మళ్ళీ వినడానికి 0 నొక్కండి.',
  },
};

export const STEP_INSTRUCTIONS = {
  [CALL_STATES.IDLE]: 'Click "Start Call" to connect to JanSahayata 24x7 AI Voice Assistance.',
  [CALL_STATES.CONNECTING]: 'Establishing secure interactive helpline session and checking audio devices...',
  [CALL_STATES.WELCOME]: 'Listening to the welcome greeting. Please wait or press 0 to replay.',
  [CALL_STATES.LANGUAGE_SELECTION]: 'Press 1 for English, 2 for Hindi, or 3 for Telugu.',
  [CALL_STATES.DEPARTMENT_SELECTION]: 'Press 1–9 on the keypad (or keyboard) to choose the relevant government department.',
  [CALL_STATES.DEPARTMENT_CONFIRMATION]: 'Press 1 to confirm and proceed, or Press 2 (or *) to pick another department.',
  [CALL_STATES.GRIEVANCE_INPUT]: 'Speak clearly after the beep, or use the manual text box below. Press * to go back.',
  [CALL_STATES.GRIEVANCE_CONFIRMATION]: 'Review your grievance details and fetch or enter your GPS location. Press 1 to Submit, 2 to Record Again, or 3 to Change Department.',
  [CALL_STATES.SUBMITTING]: 'Registering your grievance in JanSahayata portal. Please wait...',
  [CALL_STATES.COMPLETED]: 'Grievance registered! Copy your Reference ID or click Track Complaint below.',
  [CALL_STATES.ERROR]: 'An issue occurred. Check details below and retry or restart your call.',
};

/**
 * Defines which keypad buttons are active and meaningful for each state.
 */
export function getValidKeysForState(state) {
  switch (state) {
    case CALL_STATES.LANGUAGE_SELECTION:
      return ['1', '2', '3', '0', '#'];
    case CALL_STATES.DEPARTMENT_SELECTION:
      return ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '*', '#'];
    case CALL_STATES.DEPARTMENT_CONFIRMATION:
      return ['1', '2', '0', '*', '#'];
    case CALL_STATES.GRIEVANCE_INPUT:
      return ['0', '*', '#'];
    case CALL_STATES.GRIEVANCE_CONFIRMATION:
      return ['1', '2', '3', '0', '*', '#'];
    case CALL_STATES.WELCOME:
      return ['0', '#'];
    case CALL_STATES.COMPLETED:
      return ['0', '#'];
    case CALL_STATES.ERROR:
      return ['1', '0', '*', '#'];
    default:
      return [];
  }
}

export function getPreviousState(currentState) {
  switch (currentState) {
    case CALL_STATES.DEPARTMENT_SELECTION:
      return CALL_STATES.LANGUAGE_SELECTION;
    case CALL_STATES.DEPARTMENT_CONFIRMATION:
      return CALL_STATES.DEPARTMENT_SELECTION;
    case CALL_STATES.GRIEVANCE_INPUT:
      return CALL_STATES.DEPARTMENT_CONFIRMATION;
    case CALL_STATES.GRIEVANCE_CONFIRMATION:
      return CALL_STATES.GRIEVANCE_INPUT;
    case CALL_STATES.ERROR:
      return CALL_STATES.GRIEVANCE_CONFIRMATION;
    default:
      return null;
  }
}
