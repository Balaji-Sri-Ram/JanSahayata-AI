import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { citizenApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { voiceService } from '../../services/voiceService';
import { fetchGpsLocationWithAddress } from '../../utils/locationUtils';
import {
  CALL_STATES,
  CALL_PROGRESS_STEPS,
  HELPLINE_LANGUAGES,
  DIALOGUES,
  getHelplineDepartmentByKey,
  getValidKeysForState,
  getPreviousState,
} from '../../services/helplineStateMachine';
import CallTopBar, { AssistantHero, BottomCallControls } from '../../components/helpline/CallStatusPanel';
import HelplineTranscript from '../../components/helpline/HelplineTranscript';
import TelephoneKeypad from '../../components/helpline/TelephoneKeypad';

function nowTimeLabel() {
  return new Date().toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function VoiceHelpline() {
  const { user, isAuthenticated } = useAuth();
  const { currentLang } = useLanguage();
  const toast = useToast();

  // Core Call & State Machine State
  const [callState, setCallState] = useState(CALL_STATES.IDLE);
  const [activityStatus, setActivityStatus] = useState('idle'); // idle | connecting | speaking | listening | processing | completed | error
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [messages, setMessages] = useState([]);
  const [lastAssistantPrompt, setLastAssistantPrompt] = useState(null);

  // Audio Controls
  const [isMuted, setIsMuted] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(true);
  const [activeKey, setActiveKey] = useState(null);
  const [capabilities, setCapabilities] = useState(() => voiceService.getCapabilities());
  const [voiceError, setVoiceError] = useState(null);

  // Collected Session Selections
  const [selectedLanguage, setSelectedLanguage] = useState(null);
  const [selectedDepartment, setSelectedDepartment] = useState(null);
  const [grievanceText, setGrievanceText] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [manualInput, setManualInput] = useState('');

  // Grievance Metadata & Enrichment
  const [departmentsDirectory, setDepartmentsDirectory] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('Other');
  const [selectedUrgency, setSelectedUrgency] = useState('Medium');
  const [locationAddress, setLocationAddress] = useState('');
  const [locatingGps, setLocatingGps] = useState(false);
  const [gpsSuccess, setGpsSuccess] = useState(false);
  const [latitude, setLatitude] = useState(null);
  const [longitude, setLongitude] = useState(null);
  const [guestName, setGuestName] = useState(user?.name || '');
  const [guestPhone, setGuestPhone] = useState(user?.phone || '');
  const [aiGeneratedDescription, setAiGeneratedDescription] = useState('');
  const [aiPreviewLoading, setAiPreviewLoading] = useState(false);

  // Submission & Post-Call Review Outcome
  const [submittedComplaint, setSubmittedComplaint] = useState(null);
  const [copiedRefId, setCopiedRefId] = useState(false);
  const [callRating, setCallRating] = useState(0);
  const [callFeedbackText, setCallFeedbackText] = useState('');
  const [callFeedbackSubmitted, setCallFeedbackSubmitted] = useState(false);

  // Async cancellation / synchronization refs
  const callSessionRef = useRef(0);
  const promptTokenRef = useRef(0);
  const speakerOnRef = useRef(speakerOn);
  const isMutedRef = useRef(isMuted);
  const timerIntervalRef = useRef(null);
  const connectTimeoutRef = useRef(null);
  const keyFlashTimeoutRef = useRef(null);
  const lastSubmittedSpeechRef = useRef('');

  useEffect(() => {
    speakerOnRef.current = speakerOn;
  }, [speakerOn]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  // Fetch department directory from backend for accurate category options
  useEffect(() => {
    setCapabilities(voiceService.getCapabilities());
    citizenApi
      .getDepartments()
      .then((res) => {
        if (res.data?.success && Array.isArray(res.data.data)) {
          setDepartmentsDirectory(res.data.data);
        }
      })
      .catch(() => {
        // Fallback categories will still work seamlessly
      });

    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      if (connectTimeoutRef.current) clearTimeout(connectTimeoutRef.current);
      if (keyFlashTimeoutRef.current) clearTimeout(keyFlashTimeoutRef.current);
      voiceService.cleanup();
    };
  }, []);

  // Call duration timer runs while call is active
  useEffect(() => {
    const isActive = ![CALL_STATES.IDLE, CALL_STATES.COMPLETED].includes(callState);
    if (isActive) {
      if (!timerIntervalRef.current) {
        timerIntervalRef.current = setInterval(() => {
          setDurationSeconds((prev) => prev + 1);
        }, 1000);
      }
    } else if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
  }, [callState]);

  const categoryOptions = useMemo(() => {
    if (!selectedDepartment) return ['Other'];
    const matched = departmentsDirectory.find((d) => d.id === selectedDepartment.departmentId);
    if (matched?.categories?.length) return matched.categories;
    return [selectedDepartment.defaultCategory, 'Other'];
  }, [departmentsDirectory, selectedDepartment]);

  const appendMessage = useCallback((sender, text, extra = {}) => {
    setMessages((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        sender,
        text,
        time: nowTimeLabel(),
        ...extra,
      },
    ]);
  }, []);

  const flashKeypadDigit = useCallback((digit) => {
    setActiveKey(digit);
    if (keyFlashTimeoutRef.current) clearTimeout(keyFlashTimeoutRef.current);
    keyFlashTimeoutRef.current = setTimeout(() => setActiveKey(null), 180);
  }, []);

  const speakDialogue = useCallback(
    async (text, langCode = 'en', { recordTranscript = true, onSpeechDone } = {}) => {
      const myCallSession = callSessionRef.current;
      promptTokenRef.current += 1;
      const myPromptToken = promptTokenRef.current;

      setLastAssistantPrompt({ text, langCode });
      if (recordTranscript) {
        appendMessage('assistant', text);
      }

      const caps = voiceService.getCapabilities();
      const shouldSpeak = speakerOnRef.current && caps.ttsSupported;

      if (shouldSpeak) {
        setActivityStatus('speaking');
      }

      const result = await voiceService.speak(text, {
        langCode,
        speakerEnabled: shouldSpeak,
      });

      if (
        callSessionRef.current !== myCallSession ||
        promptTokenRef.current !== myPromptToken
      ) {
        return result;
      }

      setActivityStatus('idle');
      if (onSpeechDone) {
        await onSpeechDone(result);
      }
      return result;
    },
    [appendMessage]
  );

  // Move to Grievance Confirmation & run existing AI preview analysis
  const proceedToGrievanceConfirmation = useCallback(
    async (capturedText, langObj, deptObj) => {
      const cleaned = capturedText.trim();
      if (!cleaned || lastSubmittedSpeechRef.current === cleaned) return;
      lastSubmittedSpeechRef.current = cleaned;

      voiceService.stopListening();
      setInterimTranscript('');
      setVoiceError(null);
      setGrievanceText(cleaned);
      setManualInput(cleaned);
      appendMessage('user', cleaned, { tag: 'speech' });

      setCallState(CALL_STATES.GRIEVANCE_CONFIRMATION);
      setActivityStatus('processing');

      const langCode = langObj?.code || 'en';
      const activeDept = deptObj || selectedDepartment;

      // Enrich with existing AI analysis endpoint
      setAiPreviewLoading(true);
      try {
        const res = await citizenApi.previewAiAnalysis({
          description: cleaned,
          category: activeDept?.defaultCategory || 'Other',
          location: locationAddress.trim() || 'Voice Helpline Submission',
        });
        if (res.data?.success && res.data?.data) {
          const data = res.data.data;
          setAiGeneratedDescription(
            data.aiGeneratedDescription || data.generatedProblemStatement || cleaned
          );
          if (data.predictedUrgency) {
            setSelectedUrgency(data.predictedUrgency);
          }
          if (data.predictedCategory && categoryOptions.includes(data.predictedCategory)) {
            setSelectedCategory(data.predictedCategory);
          }
        } else {
          setAiGeneratedDescription(cleaned);
        }
      } catch {
        setAiGeneratedDescription(cleaned);
      } finally {
        setAiPreviewLoading(false);
      }

      await speakDialogue(DIALOGUES.grievanceConfirmation[langCode] || DIALOGUES.grievanceConfirmation.en, langCode);
    },
    [appendMessage, categoryOptions, locationAddress, selectedDepartment, speakDialogue]
  );

  // Start Web Speech API listening inside GRIEVANCE_INPUT
  const beginVoiceCapture = useCallback(
    async (langObj = selectedLanguage, deptObj = selectedDepartment) => {
      const myCallSession = callSessionRef.current;
      const langCode = langObj?.code || 'en';
      lastSubmittedSpeechRef.current = '';
      setVoiceError(null);
      setInterimTranscript('');

      if (isMutedRef.current) {
        setVoiceError('Microphone is muted. Click "Unmute" to speak or type in the manual fallback box.');
        setActivityStatus('idle');
        return;
      }

      const caps = voiceService.getCapabilities();
      if (!caps.sttSupported) {
        const msg = 'Live voice recognition is unsupported in this browser. Please type your grievance in the text box below.';
        setVoiceError(msg);
        appendMessage('system', msg, { variant: 'warning' });
        setActivityStatus('idle');
        return;
      }

      await voiceService.playBeepCue(speakerOnRef.current);
      if (callSessionRef.current !== myCallSession) return;

      await voiceService.startListening({
        langCode,
        muted: isMutedRef.current,
        onStart: () => {
          if (callSessionRef.current === myCallSession) {
            setActivityStatus('listening');
          }
        },
        onInterim: (combined, finalSoFar) => {
          if (callSessionRef.current !== myCallSession) return;
          setInterimTranscript(combined);
          if (finalSoFar) {
            setManualInput(finalSoFar);
          }
        },
        onFinalTranscript: (finalText) => {
          if (callSessionRef.current !== myCallSession) return;
          setManualInput(finalText);
        },
        onError: (errMsg) => {
          if (callSessionRef.current !== myCallSession) return;
          setVoiceError(errMsg);
          setActivityStatus('idle');
        },
        onEnd: (finalText) => {
          if (callSessionRef.current !== myCallSession) return;
          setActivityStatus('idle');
          const textReady = (finalText || '').trim();
          if (textReady && textReady.length >= 5) {
            proceedToGrievanceConfirmation(textReady, langObj, deptObj);
          }
        },
      });
    },
    [appendMessage, proceedToGrievanceConfirmation, selectedDepartment, selectedLanguage]
  );

  // Stage transition helpers
  const enterLanguageSelection = useCallback(async () => {
    setCallState(CALL_STATES.LANGUAGE_SELECTION);
    await speakDialogue(DIALOGUES.languageSelection.en, 'en');
  }, [speakDialogue]);

  const enterDepartmentSelection = useCallback(
    async (langObj = selectedLanguage) => {
      const code = langObj?.code || 'en';
      setCallState(CALL_STATES.DEPARTMENT_SELECTION);
      await speakDialogue(DIALOGUES.departmentSelection[code] || DIALOGUES.departmentSelection.en, code);
    },
    [selectedLanguage, speakDialogue]
  );

  const enterDepartmentConfirmation = useCallback(
    async (dept, langObj = selectedLanguage) => {
      const code = langObj?.code || 'en';
      setSelectedDepartment(dept);
      setSelectedCategory(dept.defaultCategory || 'Other');
      setCallState(CALL_STATES.DEPARTMENT_CONFIRMATION);
      await speakDialogue(DIALOGUES.departmentConfirmation(dept, code), code);
    },
    [selectedLanguage, speakDialogue]
  );

  const enterGrievanceInput = useCallback(
    async (langObj = selectedLanguage, deptObj = selectedDepartment) => {
      const myCallSession = callSessionRef.current;
      const code = langObj?.code || 'en';
      lastSubmittedSpeechRef.current = '';
      setGrievanceText('');
      setManualInput('');
      setInterimTranscript('');
      setVoiceError(null);
      setCallState(CALL_STATES.GRIEVANCE_INPUT);

      await speakDialogue(DIALOGUES.grievanceInput[code] || DIALOGUES.grievanceInput.en, code, {
        onSpeechDone: async () => {
          if (callSessionRef.current !== myCallSession) return;
          await beginVoiceCapture(langObj, deptObj);
        },
      });
    },
    [beginVoiceCapture, selectedDepartment, selectedLanguage, speakDialogue]
  );

  const submitHelplineGrievance = useCallback(async () => {
    const myCallSession = callSessionRef.current;
    const textToSubmit = grievanceText.trim();
    const langCode = selectedLanguage?.code || 'en';

    if (!textToSubmit || textToSubmit.length < 5) {
      toast.warning('Please describe your complaint before submitting.');
      await enterGrievanceInput(selectedLanguage, selectedDepartment);
      return;
    }

    voiceService.stopListening();
    voiceService.stopSpeaking();
    setCallState(CALL_STATES.SUBMITTING);
    setActivityStatus('processing');
    setVoiceError(null);
    appendMessage('system', 'Submitting grievance to JanSahayata portal...');

    try {
      const formData = new FormData();
      formData.append('description', textToSubmit);
      formData.append(
        'aiGeneratedDescription',
        (aiGeneratedDescription || textToSubmit).trim()
      );
      formData.append(
        'generatedProblemStatement',
        (aiGeneratedDescription || textToSubmit).trim()
      );
      formData.append('category', selectedCategory || selectedDepartment?.defaultCategory || 'Other');
      formData.append('departmentId', selectedDepartment?.departmentId || 'railway');
      formData.append('urgency', selectedUrgency || 'Medium');
      formData.append(
        'locationAddress',
        locationAddress.trim() || 'Registered via AI Voice Helpline'
      );
      if (latitude != null) formData.append('latitude', latitude);
      if (longitude != null) formData.append('longitude', longitude);

      const citizenNameToSend = user?.name || guestName.trim() || 'Citizen (Voice Helpline)';
      formData.append('citizenName', citizenNameToSend);
      if (user?.email) formData.append('citizenEmail', user.email);
      const phoneToSend = user?.phone || guestPhone.trim();
      if (phoneToSend) formData.append('citizenPhone', phoneToSend);

      const res = await citizenApi.createComplaint(formData);
      if (callSessionRef.current !== myCallSession) return;

      if (res.data?.success && res.data?.data) {
        const created = res.data.data;
        setSubmittedComplaint(created);
        setCallState(CALL_STATES.COMPLETED);
        setActivityStatus('completed');
        toast.success(`Grievance ${created.complaintId} registered successfully!`);
        await speakDialogue(DIALOGUES.submittedSuccess(created.complaintId, langCode), langCode);
        setActivityStatus('completed');
      } else {
        throw new Error(res.data?.message || 'Could not register grievance.');
      }
    } catch (err) {
      if (callSessionRef.current !== myCallSession) return;
      const errMsg = err.response?.data?.message || err.message || 'Server error while submitting complaint.';
      setVoiceError(errMsg);
      setCallState(CALL_STATES.ERROR);
      setActivityStatus('error');
      appendMessage('system', `Submission failed: ${errMsg}`, { variant: 'error' });
      toast.error(errMsg);
    }
  }, [
    aiGeneratedDescription,
    appendMessage,
    enterGrievanceInput,
    grievanceText,
    guestName,
    guestPhone,
    locationAddress,
    latitude,
    longitude,
    selectedCategory,
    selectedDepartment,
    selectedLanguage,
    selectedUrgency,
    speakDialogue,
    toast,
    user,
  ]);

  // Start Call lifecycle: IDLE -> CONNECTING -> WELCOME -> LANGUAGE_SELECTION
  const handleStartCall = useCallback(() => {
    const caps = voiceService.getCapabilities();
    setCapabilities(caps);

    if (connectTimeoutRef.current) clearTimeout(connectTimeoutRef.current);
    voiceService.cleanup();

    callSessionRef.current += 1;
    promptTokenRef.current += 1;
    const myCallSession = callSessionRef.current;

    // Reset session state cleanly
    setDurationSeconds(0);
    setMessages([]);
    setLastAssistantPrompt(null);
    setVoiceError(null);
    setSelectedLanguage(null);
    setSelectedDepartment(null);
    setGrievanceText('');
    setInterimTranscript('');
    setManualInput('');
    setAiGeneratedDescription('');
    setLocationAddress('');
    setLocatingGps(false);
    setGpsSuccess(false);
    setLatitude(null);
    setLongitude(null);
    setSubmittedComplaint(null);
    setCopiedRefId(false);
    setCallRating(0);
    setCallFeedbackText('');
    setCallFeedbackSubmitted(false);
    setIsMuted(false);
    lastSubmittedSpeechRef.current = '';

    setCallState(CALL_STATES.CONNECTING);
    setActivityStatus('connecting');
    appendMessage('system', 'Connecting to JanSahayata 24x7 AI Voice Assistance...');
    voiceService.playConnectChime(speakerOnRef.current);

    if (!caps.hasAnyVoiceFeature) {
      const notice =
        'Voice synthesis and recognition are not supported by this browser. Visual IVR and manual text mode are active instead.';
      setVoiceError(notice);
      appendMessage('system', notice, { variant: 'warning' });
    }

    // Default initial welcome language from existing portal LanguageContext if en/hi/te
    const initialWelcomeLang = ['en', 'hi', 'te'].includes(currentLang) ? currentLang : 'en';

    connectTimeoutRef.current = setTimeout(async () => {
      if (callSessionRef.current !== myCallSession) return;
      setCallState(CALL_STATES.WELCOME);
      await speakDialogue(DIALOGUES.welcome[initialWelcomeLang] || DIALOGUES.welcome.en, initialWelcomeLang, {
        onSpeechDone: async () => {
          if (callSessionRef.current !== myCallSession) return;
          await enterLanguageSelection();
        },
      });
    }, 850);
  }, [appendMessage, currentLang, enterLanguageSelection, speakDialogue]);

  const handleEndCall = useCallback(() => {
    if (connectTimeoutRef.current) {
      clearTimeout(connectTimeoutRef.current);
      connectTimeoutRef.current = null;
    }
    callSessionRef.current += 1;
    promptTokenRef.current += 1;
    voiceService.cleanup();
    setActivityStatus('idle');
    setInterimTranscript('');
    setCallState(CALL_STATES.IDLE);
    appendMessage('system', 'Call ended. Microphone and speech resources released.');
  }, [appendMessage]);

  const handleToggleMute = useCallback(() => {
    const next = !isMutedRef.current;
    isMutedRef.current = next;
    setIsMuted(next);

    if (next) {
      if (voiceService.isListening) {
        voiceService.stopListening();
        setActivityStatus('idle');
      }
      appendMessage('system', 'Microphone muted.');
    } else {
      appendMessage('system', 'Microphone unmuted.');
      if (callState === CALL_STATES.GRIEVANCE_INPUT && activityStatus !== 'speaking') {
        beginVoiceCapture();
      }
    }
  }, [activityStatus, appendMessage, beginVoiceCapture, callState]);

  const handleToggleSpeaker = useCallback(() => {
    const next = !speakerOnRef.current;
    speakerOnRef.current = next;
    setSpeakerOn(next);

    if (!next) {
      voiceService.stopSpeaking();
      if (activityStatus === 'speaking') {
        setActivityStatus('idle');
        if (callState === CALL_STATES.WELCOME) {
          enterLanguageSelection();
        } else if (callState === CALL_STATES.GRIEVANCE_INPUT) {
          beginVoiceCapture();
        }
      }
      appendMessage('system', 'Speaker muted (visual transcript remains active).');
    } else {
      appendMessage('system', 'Speaker turned on.');
    }
  }, [activityStatus, appendMessage, beginVoiceCapture, callState, enterLanguageSelection]);

  const handleReplayLast = useCallback(async () => {
    if (!lastAssistantPrompt?.text) return;
    if (!speakerOnRef.current) {
      toast.info('Turn Speaker On to hear the replayed message aloud.');
    }
    await speakDialogue(lastAssistantPrompt.text, lastAssistantPrompt.langCode, {
      recordTranscript: false,
      onSpeechDone: async () => {
        if (callState === CALL_STATES.GRIEVANCE_INPUT && !isMutedRef.current) {
          await beginVoiceCapture();
        }
      },
    });
  }, [beginVoiceCapture, callState, lastAssistantPrompt, speakDialogue, toast]);

  // Central Keypad Handler (0-9, *, #)
  const handleKeyPress = useCallback(
    async (rawDigit) => {
      const digit = String(rawDigit);
      if ([CALL_STATES.IDLE, CALL_STATES.CONNECTING, CALL_STATES.SUBMITTING].includes(callState)) {
        return;
      }

      flashKeypadDigit(digit);
      voiceService.playDtmfTone(digit, speakerOnRef.current);

      const activeLangCode = selectedLanguage?.code || 'en';
      const validKeys = getValidKeysForState(callState);

      if (!validKeys.includes(digit)) {
        appendMessage('system', `Invalid key "${digit}" for this step.`, { variant: 'warning' });
        await speakDialogue(DIALOGUES.invalidInput[activeLangCode] || DIALOGUES.invalidInput.en, activeLangCode, {
          recordTranscript: false,
        });
        return;
      }

      // 0 -> Repeat current step instructions
      if (digit === '0') {
        appendMessage('user', 'Pressed 0 • Repeat Instructions', { tag: 'keypad' });
        await handleReplayLast();
        return;
      }

      // # -> Human Assistance Info
      if (digit === '#') {
        appendMessage('user', 'Pressed # • Request Human Assistance', { tag: 'keypad' });
        await speakDialogue(DIALOGUES.humanAssistance[activeLangCode] || DIALOGUES.humanAssistance.en, activeLangCode, {
          onSpeechDone: async () => {
            if (callState === CALL_STATES.GRIEVANCE_INPUT && !isMutedRef.current) {
              await beginVoiceCapture();
            }
          },
        });
        return;
      }

      // * -> Return to previous menu
      if (digit === '*') {
        const prev = getPreviousState(callState);
        if (!prev) return;
        voiceService.stopListening();
        appendMessage('user', 'Pressed * • Previous Menu', { tag: 'keypad' });
        if (prev === CALL_STATES.LANGUAGE_SELECTION) {
          await enterLanguageSelection();
        } else if (prev === CALL_STATES.DEPARTMENT_SELECTION) {
          await enterDepartmentSelection(selectedLanguage);
        } else if (prev === CALL_STATES.DEPARTMENT_CONFIRMATION) {
          await enterDepartmentConfirmation(selectedDepartment, selectedLanguage);
        } else if (prev === CALL_STATES.GRIEVANCE_INPUT) {
          await enterGrievanceInput(selectedLanguage, selectedDepartment);
        } else if (prev === CALL_STATES.GRIEVANCE_CONFIRMATION) {
          setCallState(CALL_STATES.GRIEVANCE_CONFIRMATION);
          await speakDialogue(DIALOGUES.grievanceConfirmation[activeLangCode], activeLangCode);
        }
        return;
      }

      // State-specific digit transitions
      if (callState === CALL_STATES.LANGUAGE_SELECTION) {
        const langObj = HELPLINE_LANGUAGES[digit];
        if (!langObj) return;
        setSelectedLanguage(langObj);
        appendMessage('user', `Pressed ${digit} • ${langObj.name} (${langObj.native})`, { tag: 'keypad' });
        await enterDepartmentSelection(langObj);
        return;
      }

      if (callState === CALL_STATES.DEPARTMENT_SELECTION) {
        const dept = getHelplineDepartmentByKey(digit);
        if (!dept) return;
        const label = dept.labels[activeLangCode] || dept.labels.en;
        appendMessage('user', `Pressed ${digit} • ${label}`, { tag: 'keypad' });
        await enterDepartmentConfirmation(dept, selectedLanguage);
        return;
      }

      if (callState === CALL_STATES.DEPARTMENT_CONFIRMATION) {
        if (digit === '1') {
          appendMessage('user', 'Pressed 1 • Confirm Department', { tag: 'keypad' });
          await enterGrievanceInput(selectedLanguage, selectedDepartment);
        } else if (digit === '2') {
          appendMessage('user', 'Pressed 2 • Select Another Department', { tag: 'keypad' });
          await enterDepartmentSelection(selectedLanguage);
        }
        return;
      }

      if (callState === CALL_STATES.GRIEVANCE_CONFIRMATION) {
        if (digit === '1') {
          appendMessage('user', 'Pressed 1 • Confirm and Submit Grievance', { tag: 'keypad' });
          await submitHelplineGrievance();
        } else if (digit === '2') {
          appendMessage('user', 'Pressed 2 • Record Complaint Again', { tag: 'keypad' });
          await enterGrievanceInput(selectedLanguage, selectedDepartment);
        } else if (digit === '3') {
          appendMessage('user', 'Pressed 3 • Change Department', { tag: 'keypad' });
          await enterDepartmentSelection(selectedLanguage);
        }
        return;
      }

      if (callState === CALL_STATES.ERROR && digit === '1') {
        appendMessage('user', 'Pressed 1 • Retry Submission', { tag: 'keypad' });
        await submitHelplineGrievance();
      }
    },
    [
      appendMessage,
      beginVoiceCapture,
      callState,
      enterDepartmentConfirmation,
      enterDepartmentSelection,
      enterGrievanceInput,
      enterLanguageSelection,
      flashKeypadDigit,
      handleReplayLast,
      selectedDepartment,
      selectedLanguage,
      speakDialogue,
      submitHelplineGrievance,
    ]
  );

  // Physical Keyboard Support (0-9, *, #) when not typing inside a form input
  useEffect(() => {
    const onKeyDown = (e) => {
      const targetTag = e.target?.tagName?.toLowerCase();
      if (['input', 'textarea', 'select'].includes(targetTag) || e.target?.isContentEditable) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key;
      if (/^[0-9]$/.test(key) || key === '*' || key === '#') {
        if (![CALL_STATES.IDLE, CALL_STATES.CONNECTING, CALL_STATES.SUBMITTING].includes(callState)) {
          e.preventDefault();
          handleKeyPress(key);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [callState, handleKeyPress]);

  const handleStopListeningAndReview = () => {
    const candidate = (interimTranscript || manualInput || '').trim();
    voiceService.stopListening();
    setActivityStatus('idle');
    if (candidate.length >= 5) {
      proceedToGrievanceConfirmation(candidate, selectedLanguage, selectedDepartment);
    } else {
      setVoiceError('Please speak a short description of your issue or type it below (minimum 5 characters).');
    }
  };

  const handleManualSubmit = (e) => {
    if (e) e.preventDefault();
    const cleaned = manualInput.trim();
    if (cleaned.length < 5) {
      toast.warning('Please enter at least 5 characters describing your grievance.');
      return;
    }
    proceedToGrievanceConfirmation(cleaned, selectedLanguage, selectedDepartment);
  };

  const handleCopyRefId = async () => {
    if (!submittedComplaint?.complaintId) return;
    try {
      await navigator.clipboard.writeText(submittedComplaint.complaintId);
    } catch {
      // Clipboard fallback
    }
    setCopiedRefId(true);
    toast.success('Grievance Reference ID copied!');
    setTimeout(() => setCopiedRefId(false), 2500);
  };

  const handleFetchGpsLocation = useCallback(() => {
    setLocatingGps(true);
    setGpsSuccess(false);

    fetchGpsLocationWithAddress({
      currentAddress: locationAddress,
      onSuccess: ({ latitude: lat, longitude: lon, accuracy, resolvedAddress, displayAddress }) => {
        setLatitude(lat);
        setLongitude(lon);
        setGpsSuccess(true);
        setLocatingGps(false);
        if (displayAddress) {
          setLocationAddress(displayAddress);
        }
        if (resolvedAddress) {
          toast.success(`Location detected: ${resolvedAddress.split(',')[0]} (±${accuracy || 15}m)`, {
            title: 'GPS Located',
          });
        } else {
          toast.success('GPS coordinates captured for review.', { title: 'GPS Verified' });
        }
      },
      onError: (errMsg, title) => {
        setLocatingGps(false);
        toast.warning(errMsg, { title });
      },
    });
  }, [locationAddress, toast]);

  const handleSubmitCallFeedback = useCallback(() => {
    if (!callRating) return;
    setCallFeedbackSubmitted(true);
    toast.success('Thank you for reviewing the JanSahayata AI Voice Helpline!');
  }, [callRating, toast]);

  // Determine step progress highlight index
  const activeStepIdx = useMemo(() => {
    const order = {
      [CALL_STATES.LANGUAGE_SELECTION]: 0,
      [CALL_STATES.DEPARTMENT_SELECTION]: 1,
      [CALL_STATES.DEPARTMENT_CONFIRMATION]: 2,
      [CALL_STATES.GRIEVANCE_INPUT]: 3,
      [CALL_STATES.GRIEVANCE_CONFIRMATION]: 4,
      [CALL_STATES.SUBMITTING]: 4,
      [CALL_STATES.COMPLETED]: 5,
    };
    return order[callState] ?? -1;
  }, [callState]);

  return (
    <div className="max-w-6xl mx-auto space-y-5 pb-16">
      {/* Compact Stepper Strip */}
      <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 shadow-xs">
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
          {CALL_PROGRESS_STEPS.map((step, idx) => {
            const isCompleted = activeStepIdx > idx || callState === CALL_STATES.COMPLETED;
            const isCurrent = activeStepIdx === idx && callState !== CALL_STATES.COMPLETED;
            return (
              <div
                key={step.key}
                className={`px-2 py-1.5 rounded-lg border text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  isCompleted
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                    : isCurrent
                    ? 'bg-white border-emerald-500 text-emerald-800 font-bold ring-2 ring-emerald-500/10'
                    : 'bg-slate-50 border-slate-200 text-slate-400'
                }`}
              >
                {isCompleted ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                ) : (
                  <span className="font-mono font-bold">{step.short}.</span>
                )}
                <span className="truncate">{step.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Browser Voice Capability Notice (Honest warning if Web Speech APIs are limited) */}
      {(!capabilities.ttsSupported || !capabilities.sttSupported) && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <strong>Voice Compatibility Notice:</strong>{' '}
            {!capabilities.ttsSupported && !capabilities.sttSupported
              ? 'Your current browser does not support Web Speech synthesis or recognition. Visual prompts, telephone keypad navigation, and manual text submission remain fully functional.'
              : !capabilities.sttSupported
              ? 'Live microphone speech-to-text is unavailable in this browser (recommended: Chrome or Edge). Voice assistant prompts will still speak aloud, and you can type your complaint in Step 5.'
              : 'Text-to-Speech synthesis is unavailable in this browser; prompts will appear cleanly in the live transcript.'}
          </div>
        </div>
      )}

      {/* White Reference Telephone Console + Side Number Pad */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Main White Voice Assistant Console Card (Reference Image Layout) */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <CallTopBar
            callState={callState}
            durationSeconds={durationSeconds}
            selectedLanguage={selectedLanguage}
            selectedDepartment={selectedDepartment}
            capabilities={capabilities}
          />

          <AssistantHero callState={callState} activityStatus={activityStatus} />

          <HelplineTranscript
            callState={callState}
            messages={messages}
            lastAssistantPrompt={lastAssistantPrompt}
            activityStatus={activityStatus}
            interimTranscript={interimTranscript}
            manualInput={manualInput}
            onManualInputChange={setManualInput}
            onManualSubmit={handleManualSubmit}
            onStartListening={() => beginVoiceCapture()}
            onStopListeningAndReview={handleStopListeningAndReview}
            isMuted={isMuted}
            voiceError={voiceError}
            selectedLanguage={selectedLanguage}
            selectedDepartment={selectedDepartment}
            grievanceText={grievanceText}
            onGrievanceTextChange={setGrievanceText}
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
            categoryOptions={categoryOptions}
            selectedUrgency={selectedUrgency}
            onUrgencyChange={setSelectedUrgency}
            locationAddress={locationAddress}
            onLocationAddressChange={setLocationAddress}
            locatingGps={locatingGps}
            gpsSuccess={gpsSuccess}
            latitude={latitude}
            longitude={longitude}
            onFetchGpsLocation={handleFetchGpsLocation}
            guestName={guestName}
            onGuestNameChange={setGuestName}
            guestPhone={guestPhone}
            onGuestPhoneChange={setGuestPhone}
            isAuthenticated={isAuthenticated}
            aiPreviewLoading={aiPreviewLoading}
            submittedComplaint={submittedComplaint}
            copiedRefId={copiedRefId}
            onCopyRefId={handleCopyRefId}
            callRating={callRating}
            onCallRatingChange={setCallRating}
            callFeedbackText={callFeedbackText}
            onCallFeedbackTextChange={setCallFeedbackText}
            callFeedbackSubmitted={callFeedbackSubmitted}
            onSubmitCallFeedback={handleSubmitCallFeedback}
            onStartCall={handleStartCall}
            onRetrySubmit={submitHelplineGrievance}
          />
        </div>

        {/* Right White Telephone Keypad + Call Controller */}
        <div className="lg:col-span-4 space-y-4">
          <TelephoneKeypad
            callState={callState}
            activeKey={activeKey}
            selectedLanguageCode={selectedLanguage?.code || 'en'}
            onKeyPress={handleKeyPress}
            controlsFooter={
              <BottomCallControls
                callState={callState}
                isMuted={isMuted}
                speakerOn={speakerOn}
                hasLastMessage={Boolean(lastAssistantPrompt?.text)}
                onStartCall={handleStartCall}
                onEndCall={handleEndCall}
                onToggleMute={handleToggleMute}
                onToggleSpeaker={handleToggleSpeaker}
                onReplayLast={handleReplayLast}
              />
            }
          />
        </div>
      </div>
    </div>
  );
}
