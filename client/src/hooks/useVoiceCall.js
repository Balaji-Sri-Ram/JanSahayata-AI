import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { citizenApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { voiceService } from '../services/voiceService';
import { fetchGpsLocationWithAddress } from '../utils/locationUtils';
import {
  CALL_PHASES,
  HELPLINE_LANGUAGES,
  LANG_BY_CODE,
  DIALOGUES,
  STATIC_VOICE_KEYS,
  getHelplineDepartmentByKey,
  getValidKeysForPhase,
  getPreviousPhase,
  matchDepartmentFromSpeech,
  matchLanguageFromSpeech,
  WELCOME_LANGUAGE_SEGMENTS,
} from '../services/helplineStateMachine';

const RECORDING_LIMIT_SECONDS = 20;

function mergeTranscriptSegments(base = '', addition = '') {
  const b = String(base || '').trim();
  const a = String(addition || '').trim();
  if (!b) return a;
  if (!a) return b;
  return `${b} ${a}`;
}

function nowTimeLabel() {
  return new Date().toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function useVoiceCall() {
  const { user, isAuthenticated } = useAuth();
  const { currentLang } = useLanguage();
  const toast = useToast();

  const initialLang = LANG_BY_CODE[currentLang] || HELPLINE_LANGUAGES['1'];

  // Core call state machine
  const [phase, setPhase] = useState(CALL_PHASES.IDLE);
  const [orbState, setOrbState] = useState('waiting'); // waiting | listening | thinking | speaking
  const [audioLevel, setAudioLevel] = useState(0);
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [messages, setMessages] = useState([]);
  const [lastPrompt, setLastPrompt] = useState(null);

  // Device / audio state
  const [isMuted, setIsMuted] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(true);
  const [activeKey, setActiveKey] = useState(null);
  const [capabilities, setCapabilities] = useState(() => voiceService.getCapabilities());
  const [micStatus, setMicStatus] = useState('idle'); // idle | checking | ready | blocked | unsupported
  const [micCheckLevel, setMicCheckLevel] = useState(0);
  const [micCheckSecondsLeft, setMicCheckSecondsLeft] = useState(0);
  const [voiceError, setVoiceError] = useState(null);

  // Collected complaint inputs
  const [selectedLanguage, setSelectedLanguage] = useState(initialLang);
  const [selectedDepartment, setSelectedDepartment] = useState(null);
  const [grievanceText, setGrievanceText] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [manualInput, setManualInput] = useState('');
  const [recordingSecondsLeft, setRecordingSecondsLeft] = useState(RECORDING_LIMIT_SECONDS);
  const [recordingEndedReason, setRecordingEndedReason] = useState(null);

  // Metadata & enrichment
  const [departmentsDirectory, setDepartmentsDirectory] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('Other');
  const [selectedUrgency, setSelectedUrgency] = useState('Medium');
  const [aiSuggestedUrgency, setAiSuggestedUrgency] = useState(null);
  const [locationAddress, setLocationAddress] = useState('');
  const [locatingGps, setLocatingGps] = useState(false);
  const [gpsSuccess, setGpsSuccess] = useState(false);
  const [latitude, setLatitude] = useState(null);
  const [longitude, setLongitude] = useState(null);
  const [guestName, setGuestName] = useState(user?.name || '');
  const [guestPhone, setGuestPhone] = useState(user?.phone || '');
  const [aiGeneratedDescription, setAiGeneratedDescription] = useState('');

  // Submission outcome
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [submittedComplaint, setSubmittedComplaint] = useState(null);
  const [copiedRefId, setCopiedRefId] = useState(false);

  // Refs for cancellation & synchronization
  const callSessionRef = useRef(0);
  const promptTokenRef = useRef(0);
  const speakerOnRef = useRef(speakerOn);
  const isMutedRef = useRef(isMuted);
  const timerIntervalRef = useRef(null);
  const recordingCountdownRef = useRef(null);
  const keyFlashTimeoutRef = useRef(null);
  const micCheckTimerRef = useRef(null);
  const micCheckIntervalRef = useRef(null);
  const lastSubmittedSpeechRef = useRef('');
  const manualInputRef = useRef('');
  const interimTranscriptRef = useRef('');
  const baseBeforeRecordRef = useRef('');

  useEffect(() => {
    speakerOnRef.current = speakerOn;
  }, [speakerOn]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    manualInputRef.current = manualInput;
  }, [manualInput]);

  useEffect(() => {
    interimTranscriptRef.current = interimTranscript;
  }, [interimTranscript]);

  // Fetch department categories + cleanup on unmount
  useEffect(() => {
    setCapabilities(voiceService.getCapabilities());
    citizenApi
      .getDepartments()
      .then((res) => {
        if (res.data?.success && Array.isArray(res.data.data)) {
          setDepartmentsDirectory(res.data.data);
        }
      })
      .catch(() => {});

    return () => {
      callSessionRef.current += 1;
      promptTokenRef.current += 1;
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      if (recordingCountdownRef.current) clearInterval(recordingCountdownRef.current);
      if (keyFlashTimeoutRef.current) clearTimeout(keyFlashTimeoutRef.current);
      if (micCheckTimerRef.current) clearTimeout(micCheckTimerRef.current);
      if (micCheckIntervalRef.current) clearInterval(micCheckIntervalRef.current);
      voiceService.cleanup();
    };
  }, []);

  // Call timer runs while call is active
  useEffect(() => {
    const isActive =
      phase !== CALL_PHASES.IDLE && phase !== CALL_PHASES.DONE;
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
  }, [phase]);

  const categoryOptions = useMemo(() => {
    if (!selectedDepartment) return ['Other'];
    const matched = departmentsDirectory.find(
      (d) => d.id === selectedDepartment.departmentId
    );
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

  const clearRecordingCountdown = useCallback(() => {
    if (recordingCountdownRef.current) {
      clearInterval(recordingCountdownRef.current);
      recordingCountdownRef.current = null;
    }
  }, []);

  const bargeIn = useCallback(() => {
    promptTokenRef.current += 1;
    clearRecordingCountdown();
    voiceService.stopSpeaking();
    voiceService.stopListening();
    setAudioLevel(0);
  }, [clearRecordingCountdown]);

  const speakPrompt = useCallback(
    async (
      text,
      langCode = 'en',
      { staticKey = null, recordTranscript = true, onSpeechDone } = {}
    ) => {
      const mySession = callSessionRef.current;
      promptTokenRef.current += 1;
      const myToken = promptTokenRef.current;

      setLastPrompt({ text, langCode, staticKey });
      if (recordTranscript) {
        appendMessage('assistant', text);
      }

      if (!speakerOnRef.current) {
        setOrbState('waiting');
        setAudioLevel(0);
        if (onSpeechDone) {
          await onSpeechDone({ spoken: false, reason: 'speaker_off' });
        }
        return { spoken: false, reason: 'speaker_off' };
      }

      setOrbState('thinking');
      const result = await voiceService.speak(text, {
        langCode,
        staticKey,
        speakerEnabled: speakerOnRef.current,
        onFetching: () => {
          if (
            callSessionRef.current === mySession &&
            promptTokenRef.current === myToken
          ) {
            setOrbState('thinking');
          }
        },
        onStart: () => {
          if (
            callSessionRef.current === mySession &&
            promptTokenRef.current === myToken
          ) {
            setOrbState('speaking');
          }
        },
        onLevel: (lvl) => {
          if (
            callSessionRef.current === mySession &&
            promptTokenRef.current === myToken
          ) {
            setAudioLevel(lvl);
          }
        },
      });

      if (
        callSessionRef.current !== mySession ||
        promptTokenRef.current !== myToken
      ) {
        return result;
      }

      setAudioLevel(0);
      setOrbState('waiting');

      if (onSpeechDone) {
        await onSpeechDone(result);
      }
      return result;
    },
    [appendMessage]
  );

  const stopMicCheck = useCallback(() => {
    if (micCheckTimerRef.current) {
      clearTimeout(micCheckTimerRef.current);
      micCheckTimerRef.current = null;
    }
    if (micCheckIntervalRef.current) {
      clearInterval(micCheckIntervalRef.current);
      micCheckIntervalRef.current = null;
    }
    voiceService.stopMicAnalyser();
    setMicCheckLevel(0);
    setMicCheckSecondsLeft(0);
  }, []);

  const runMicCheck = useCallback(async () => {
    stopMicCheck();
    const caps = voiceService.getCapabilities();
    setCapabilities(caps);
    if (!caps.sttSupported && !caps.micApiSupported) {
      setMicStatus('unsupported');
      return { granted: false, unsupported: true };
    }
    setMicStatus('checking');
    const perm = await voiceService.startMicLevelTest((level) => {
      setMicCheckLevel(level);
    });
    if (perm.granted) {
      setMicCheckSecondsLeft(3);
      micCheckIntervalRef.current = setInterval(() => {
        setMicCheckSecondsLeft((prev) => (prev > 1 ? prev - 1 : 0));
      }, 1000);
      micCheckTimerRef.current = setTimeout(() => {
        stopMicCheck();
        setMicStatus('ready');
      }, 3000);
    } else if (perm.unsupported) {
      stopMicCheck();
      setMicStatus('unsupported');
    } else {
      stopMicCheck();
      setMicStatus('blocked');
    }
    return perm;
  }, [stopMicCheck]);

  const enterReview = useCallback(
    async (capturedText, langObj, deptObj) => {
      const cleaned = capturedText.trim();
      if (!cleaned || lastSubmittedSpeechRef.current === cleaned) return;
      lastSubmittedSpeechRef.current = cleaned;

      bargeIn();
      setInterimTranscript('');
      setVoiceError(null);
      setSubmitError(null);
      setGrievanceText(cleaned);
      setManualInput(cleaned);
      appendMessage('user', cleaned);

      setPhase(CALL_PHASES.REVIEW);
      setOrbState('thinking');

      const langCode = langObj?.code || selectedLanguage?.code || 'en';
      const activeDept = deptObj || selectedDepartment;

      try {
        const res = await citizenApi.previewAiAnalysis({
          description: cleaned,
          category: activeDept?.defaultCategory || 'Other',
          location: locationAddress.trim() || 'Voice Helpline Submission',
        });
        if (res.data?.success && res.data?.data) {
          const data = res.data.data;
          setAiGeneratedDescription(
            data.aiGeneratedDescription ||
              data.generatedProblemStatement ||
              cleaned
          );
          if (data.predictedUrgency) {
            setSelectedUrgency(data.predictedUrgency);
            setAiSuggestedUrgency(data.predictedUrgency);
          } else {
            setAiSuggestedUrgency(null);
          }
          if (
            data.predictedCategory &&
            categoryOptions.includes(data.predictedCategory)
          ) {
            setSelectedCategory(data.predictedCategory);
          }
        } else {
          setAiGeneratedDescription(cleaned);
          setAiSuggestedUrgency(null);
        }
      } catch {
        setAiGeneratedDescription(cleaned);
        setAiSuggestedUrgency(null);
      }

      await speakPrompt(
        DIALOGUES.grievanceConfirmation[langCode] ||
          DIALOGUES.grievanceConfirmation.en,
        langCode
      );
    },
    [
      appendMessage,
      bargeIn,
      categoryOptions,
      locationAddress,
      selectedDepartment,
      selectedLanguage,
      speakPrompt,
    ]
  );

  const stopProblemRecording = useCallback(
    (reason = 'manual') => {
      clearRecordingCountdown();
      voiceService.stopListening();

      const merged = (
        interimTranscriptRef.current ||
        manualInputRef.current ||
        baseBeforeRecordRef.current ||
        ''
      ).trim();

      if (merged) {
        setManualInput(merged);
        manualInputRef.current = merged;
      }
      setInterimTranscript('');
      interimTranscriptRef.current = '';
      setAudioLevel(0);
      setOrbState('waiting');
      setRecordingEndedReason(reason);

      if (reason === 'timeout') {
        voiceService.playBeepCue(speakerOnRef.current);
      }
    },
    [clearRecordingCountdown]
  );

  const beginProblemListening = useCallback(
    async (
      langObj = selectedLanguage,
      deptObj = selectedDepartment,
      { append = false } = {}
    ) => {
      const mySession = callSessionRef.current;
      const langCode = langObj?.code || 'en';
      lastSubmittedSpeechRef.current = '';
      clearRecordingCountdown();
      setVoiceError(null);
      setInterimTranscript('');
      interimTranscriptRef.current = '';
      setRecordingEndedReason(null);
      setRecordingSecondsLeft(RECORDING_LIMIT_SECONDS);

      baseBeforeRecordRef.current = append ? manualInputRef.current.trim() : '';

      if (isMutedRef.current) {
        setOrbState('waiting');
        setVoiceError('Microphone is muted. Unmute to speak or type your problem.');
        return;
      }

      const caps = voiceService.getCapabilities();
      if (!caps.sttSupported) {
        setMicStatus('unsupported');
        setOrbState('waiting');
        setVoiceError(
          'Voice recognition is not supported in this browser. Please type your problem below.'
        );
        return;
      }

      await voiceService.playBeepCue(speakerOnRef.current);
      if (callSessionRef.current !== mySession) return;

      await voiceService.startListening({
        langCode,
        muted: isMutedRef.current,
        continuous: true,
        onStart: () => {
          if (callSessionRef.current !== mySession) return;
          setMicStatus('ready');
          setOrbState('listening');
          setRecordingSecondsLeft(RECORDING_LIMIT_SECONDS);

          let remaining = RECORDING_LIMIT_SECONDS;
          clearRecordingCountdown();
          recordingCountdownRef.current = setInterval(() => {
            if (callSessionRef.current !== mySession) {
              clearRecordingCountdown();
              return;
            }
            remaining -= 1;
            setRecordingSecondsLeft(Math.max(0, remaining));
            if (remaining <= 0) {
              stopProblemRecording('timeout');
            }
          }, 1000);
        },
        onLevel: (lvl) => {
          if (callSessionRef.current === mySession) {
            setAudioLevel(lvl);
          }
        },
        onInterim: (combined, finalSoFar) => {
          if (callSessionRef.current !== mySession) return;
          const mergedPreview = mergeTranscriptSegments(
            baseBeforeRecordRef.current,
            combined
          );
          setInterimTranscript(mergedPreview);
          interimTranscriptRef.current = mergedPreview;
          if (finalSoFar) {
            const mergedFinal = mergeTranscriptSegments(
              baseBeforeRecordRef.current,
              finalSoFar
            );
            setManualInput(mergedFinal);
            manualInputRef.current = mergedFinal;
          }
        },
        onFinalTranscript: (finalText) => {
          if (callSessionRef.current !== mySession) return;
          const mergedFinal = mergeTranscriptSegments(
            baseBeforeRecordRef.current,
            finalText
          );
          setManualInput(mergedFinal);
          manualInputRef.current = mergedFinal;
        },
        onError: (errMsg, errType) => {
          if (callSessionRef.current !== mySession) return;
          clearRecordingCountdown();
          setAudioLevel(0);
          setOrbState('waiting');
          if (errType === 'permission_denied' || errType === 'not-allowed') {
            setMicStatus('blocked');
          }
          setVoiceError(errMsg);
        },
        onEnd: (finalText) => {
          if (callSessionRef.current !== mySession) return;
          clearRecordingCountdown();
          setAudioLevel(0);
          setOrbState('waiting');
          const merged = mergeTranscriptSegments(
            baseBeforeRecordRef.current,
            finalText || ''
          );
          if (merged) {
            setManualInput(merged);
            manualInputRef.current = merged;
          }
          setInterimTranscript('');
          interimTranscriptRef.current = '';
          setRecordingEndedReason('ended');
        },
      });
    },
    [
      clearRecordingCountdown,
      selectedDepartment,
      selectedLanguage,
      stopProblemRecording,
    ]
  );

  const recordMoreProblem = useCallback(() => {
    return beginProblemListening(selectedLanguage, selectedDepartment, {
      append: true,
    });
  }, [beginProblemListening, selectedDepartment, selectedLanguage]);

  const enterGreeting = useCallback(
    async (langCode = selectedLanguage?.code || 'en') => {
      const mySession = callSessionRef.current;
      bargeIn();
      setPhase(CALL_PHASES.GREETING);

      const displayPrompt = WELCOME_LANGUAGE_SEGMENTS.map((s) => s.text).join(' ');

      await speakPrompt(displayPrompt, langCode, {
        onSpeechDone: async () => {
          if (callSessionRef.current !== mySession) return;
          const caps = voiceService.getCapabilities();
          if (!caps.sttSupported || isMutedRef.current) return;

          let matchedAlready = false;
          const tryMatchLanguage = (spoken) => {
            if (matchedAlready || callSessionRef.current !== mySession) return;
            const matchedKey = matchLanguageFromSpeech(spoken);
            if (matchedKey) {
              matchedAlready = true;
              chooseLanguageRef.current?.(matchedKey);
            }
          };

          // Listen for spoken "1", "dho", "moodu", "English", "Hindi", "Telugu", etc.
          await voiceService.startListening({
            langCode,
            muted: isMutedRef.current,
            continuous: false,
            onStart: () => {
              if (callSessionRef.current === mySession) {
                setOrbState('listening');
              }
            },
            onLevel: (lvl) => {
              if (callSessionRef.current === mySession) {
                setAudioLevel(lvl);
              }
            },
            onInterim: (interim) => {
              tryMatchLanguage(interim);
            },
            onFinalTranscript: (spoken) => {
              tryMatchLanguage(spoken);
            },
            onError: () => {
              if (callSessionRef.current === mySession) {
                setAudioLevel(0);
                setOrbState('waiting');
              }
            },
            onEnd: () => {
              if (callSessionRef.current === mySession) {
                setAudioLevel(0);
                setOrbState('waiting');
              }
            },
          });
        },
      });
    },
    [bargeIn, selectedLanguage, speakPrompt]
  );

  const enterConfirmDepartment = useCallback(
    async (dept, langObj = selectedLanguage) => {
      bargeIn();
      const code = langObj?.code || 'en';
      setSelectedDepartment(dept);
      setSelectedCategory(dept.defaultCategory || 'Other');
      setPhase(CALL_PHASES.CONFIRM);
      await speakPrompt(DIALOGUES.departmentConfirmation(dept, code), code);
    },
    [bargeIn, selectedLanguage, speakPrompt]
  );

  const enterDepartment = useCallback(
    async (langObj = selectedLanguage) => {
      const mySession = callSessionRef.current;
      bargeIn();
      const code = langObj?.code || 'en';
      setPhase(CALL_PHASES.DEPARTMENT);

      await speakPrompt(
        DIALOGUES.departmentSelection[code] || DIALOGUES.departmentSelection.en,
        code,
        {
          staticKey: STATIC_VOICE_KEYS.DEPARTMENT_MENU,
          onSpeechDone: async () => {
            if (callSessionRef.current !== mySession) return;
            const caps = voiceService.getCapabilities();
            if (!caps.sttSupported || isMutedRef.current) return;

            // Let citizen speak the department name or press a number
            await voiceService.startListening({
              langCode: code,
              muted: isMutedRef.current,
              continuous: false,
              onStart: () => {
                if (callSessionRef.current === mySession) {
                  setOrbState('listening');
                }
              },
              onLevel: (lvl) => {
                if (callSessionRef.current === mySession) {
                  setAudioLevel(lvl);
                }
              },
              onFinalTranscript: (spoken) => {
                if (callSessionRef.current !== mySession) return;
                const matched = matchDepartmentFromSpeech(spoken);
                if (matched) {
                  const label = matched.labels[code] || matched.labels.en;
                  appendMessage('user', label);
                  enterConfirmDepartment(matched, langObj);
                }
              },
              onError: () => {
                if (callSessionRef.current === mySession) {
                  setAudioLevel(0);
                  setOrbState('waiting');
                }
              },
              onEnd: () => {
                if (callSessionRef.current === mySession) {
                  setAudioLevel(0);
                  setOrbState('waiting');
                }
              },
            });
          },
        }
      );
    },
    [appendMessage, bargeIn, enterConfirmDepartment, selectedLanguage, speakPrompt]
  );

  const enterListening = useCallback(
    async (
      langObj = selectedLanguage,
      deptObj = selectedDepartment,
      { preserveText = false } = {}
    ) => {
      const mySession = callSessionRef.current;
      bargeIn();
      const code = langObj?.code || 'en';
      lastSubmittedSpeechRef.current = '';
      setInterimTranscript('');
      interimTranscriptRef.current = '';
      setVoiceError(null);
      setRecordingEndedReason(null);
      setRecordingSecondsLeft(RECORDING_LIMIT_SECONDS);

      if (!preserveText) {
        setGrievanceText('');
        setManualInput('');
        manualInputRef.current = '';
        baseBeforeRecordRef.current = '';
      } else {
        const existing = (grievanceText || manualInputRef.current || '').trim();
        setManualInput(existing);
        manualInputRef.current = existing;
        baseBeforeRecordRef.current = existing;
      }

      setPhase(CALL_PHASES.LISTENING);

      if (preserveText) {
        setOrbState('waiting');
        return;
      }

      await speakPrompt(
        DIALOGUES.grievanceInput[code] || DIALOGUES.grievanceInput.en,
        code,
        {
          staticKey: STATIC_VOICE_KEYS.SPEAK_PROBLEM,
          onSpeechDone: async () => {
            if (callSessionRef.current !== mySession) return;
            await beginProblemListening(langObj, deptObj, { append: false });
          },
        }
      );
    },
    [
      bargeIn,
      beginProblemListening,
      grievanceText,
      selectedDepartment,
      selectedLanguage,
      speakPrompt,
    ]
  );

  const editProblemFromReview = useCallback(() => {
    return enterListening(selectedLanguage, selectedDepartment, {
      preserveText: true,
    });
  }, [enterListening, selectedDepartment, selectedLanguage]);

  const submitComplaint = useCallback(async () => {
    const mySession = callSessionRef.current;
    const textToSubmit = grievanceText.trim();
    const langCode = selectedLanguage?.code || 'en';

    if (!textToSubmit || textToSubmit.length < 5) {
      toast.warning('Please tell us your problem first (at least 5 characters).');
      await enterListening(selectedLanguage, selectedDepartment);
      return;
    }

    bargeIn();
    setIsSubmitting(true);
    setSubmitError(null);
    setOrbState('thinking');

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
      formData.append(
        'category',
        selectedCategory || selectedDepartment?.defaultCategory || 'Other'
      );
      formData.append(
        'departmentId',
        selectedDepartment?.departmentId || 'railway'
      );
      formData.append('urgency', selectedUrgency || 'Medium');
      formData.append(
        'locationAddress',
        locationAddress.trim() || 'Registered via Voice Helpline'
      );
      if (latitude != null) formData.append('latitude', latitude);
      if (longitude != null) formData.append('longitude', longitude);

      const citizenNameToSend =
        user?.name || guestName.trim() || 'Citizen (Voice Helpline)';
      formData.append('citizenName', citizenNameToSend);
      if (user?.email) formData.append('citizenEmail', user.email);
      const phoneToSend = user?.phone || guestPhone.trim();
      if (phoneToSend) formData.append('citizenPhone', phoneToSend);

      const res = await citizenApi.createComplaint(formData);
      if (callSessionRef.current !== mySession) return;

      if (res.data?.success && res.data?.data) {
        const created = res.data.data;
        setSubmittedComplaint(created);
        setIsSubmitting(false);
        setPhase(CALL_PHASES.DONE);
        toast.success(`Complaint ${created.complaintId} registered.`);
        await speakPrompt(
          DIALOGUES.submittedSuccess(created.complaintId, langCode),
          langCode,
          { staticKey: STATIC_VOICE_KEYS.THANK_YOU }
        );
      } else {
        throw new Error(res.data?.message || 'Could not register complaint.');
      }
    } catch (err) {
      if (callSessionRef.current !== mySession) return;
      setIsSubmitting(false);
      setOrbState('waiting');
      const errMsg =
        err.response?.data?.message ||
        err.message ||
        'Could not register your complaint. Please try again.';
      setSubmitError(errMsg);
      toast.error(errMsg);
    }
  }, [
    aiGeneratedDescription,
    bargeIn,
    enterListening,
    grievanceText,
    guestName,
    guestPhone,
    latitude,
    locationAddress,
    longitude,
    selectedCategory,
    selectedDepartment,
    selectedLanguage,
    selectedUrgency,
    speakPrompt,
    toast,
    user,
  ]);

  const startCall = useCallback(
    async (overrideLang = selectedLanguage) => {
      stopMicCheck();
      const caps = voiceService.getCapabilities();
      setCapabilities(caps);

      bargeIn();
      callSessionRef.current += 1;
      const mySession = callSessionRef.current;

      setDurationSeconds(0);
      setMessages([]);
      setLastPrompt(null);
      setVoiceError(null);
      setSubmitError(null);
      setIsSubmitting(false);
      setSelectedLanguage(overrideLang || initialLang);
      setSelectedDepartment(null);
      setGrievanceText('');
      setInterimTranscript('');
      interimTranscriptRef.current = '';
      setManualInput('');
      manualInputRef.current = '';
      baseBeforeRecordRef.current = '';
      setRecordingSecondsLeft(RECORDING_LIMIT_SECONDS);
      setRecordingEndedReason(null);
      setAiGeneratedDescription('');
      setAiSuggestedUrgency(null);
      setLocationAddress('');
      setLocatingGps(false);
      setGpsSuccess(false);
      setLatitude(null);
      setLongitude(null);
      setSubmittedComplaint(null);
      setCopiedRefId(false);
      setIsMuted(false);
      lastSubmittedSpeechRef.current = '';

      voiceService.playConnectChime(speakerOnRef.current);

      const startLangCode = (overrideLang || initialLang)?.code || 'en';
      if (callSessionRef.current !== mySession) return;
      await enterGreeting(startLangCode);
    },
    [bargeIn, enterGreeting, initialLang, selectedLanguage, stopMicCheck]
  );

  const endCall = useCallback(() => {
    callSessionRef.current += 1;
    bargeIn();
    setIsSubmitting(false);
    setSubmitError(null);
    setVoiceError(null);
    setInterimTranscript('');
    setOrbState('waiting');
    setPhase(CALL_PHASES.IDLE);
  }, [bargeIn]);

  const chooseLanguageRef = useRef(null);
  const chooseLanguage = useCallback(
    async (langKeyOrCode) => {
      const langObj =
        HELPLINE_LANGUAGES[String(langKeyOrCode)] ||
        LANG_BY_CODE[String(langKeyOrCode)];
      if (!langObj) return;
      bargeIn();
      setSelectedLanguage(langObj);

      if (phase === CALL_PHASES.IDLE) {
        return;
      }

      appendMessage('user', `${langObj.name} (${langObj.native})`);
      await enterDepartment(langObj);
    },
    [appendMessage, bargeIn, enterDepartment, phase]
  );
  chooseLanguageRef.current = chooseLanguage;

  const chooseDepartment = useCallback(
    async (dept) => {
      if (!dept) return;
      bargeIn();
      const langCode = selectedLanguage?.code || 'en';
      appendMessage('user', dept.labels[langCode] || dept.labels.en);
      await enterConfirmDepartment(dept, selectedLanguage);
    },
    [appendMessage, bargeIn, enterConfirmDepartment, selectedLanguage]
  );

  const toggleMute = useCallback(() => {
    const next = !isMutedRef.current;
    isMutedRef.current = next;
    setIsMuted(next);

    if (next) {
      if (voiceService.isListening) {
        clearRecordingCountdown();
        voiceService.stopListening();
        setAudioLevel(0);
        setOrbState('waiting');
      }
    } else if (phase === CALL_PHASES.LISTENING && orbState !== 'speaking') {
      beginProblemListening(selectedLanguage, selectedDepartment, {
        append: Boolean(manualInputRef.current.trim()),
      });
    }
  }, [
    beginProblemListening,
    clearRecordingCountdown,
    orbState,
    phase,
    selectedDepartment,
    selectedLanguage,
  ]);

  const toggleSpeaker = useCallback(() => {
    const next = !speakerOnRef.current;
    speakerOnRef.current = next;
    setSpeakerOn(next);

    if (!next) {
      bargeIn();
      if (phase === CALL_PHASES.LISTENING && !isMutedRef.current) {
        beginProblemListening();
      } else {
        setOrbState('waiting');
      }
    }
  }, [bargeIn, beginProblemListening, phase]);

  const replayLast = useCallback(async () => {
    if (!lastPrompt?.text) return;
    bargeIn();
    await speakPrompt(lastPrompt.text, lastPrompt.langCode, {
      staticKey: lastPrompt.staticKey,
      recordTranscript: false,
      onSpeechDone: async () => {
        if (phase === CALL_PHASES.LISTENING && !isMutedRef.current) {
          await beginProblemListening();
        }
      },
    });
  }, [bargeIn, beginProblemListening, lastPrompt, phase, speakPrompt]);

  const handleKeyPress = useCallback(
    async (rawDigit) => {
      const digit = String(rawDigit);
      if (phase === CALL_PHASES.IDLE || isSubmitting) return;

      // Barge-in immediately whenever user presses a key
      bargeIn();
      flashKeypadDigit(digit);
      voiceService.playDtmfTone(digit, speakerOnRef.current);

      const langCode = selectedLanguage?.code || 'en';
      const validKeys = getValidKeysForPhase(phase);

      if (!validKeys.includes(digit)) {
        await speakPrompt(
          DIALOGUES.invalidInput[langCode] || DIALOGUES.invalidInput.en,
          langCode,
          { staticKey: STATIC_VOICE_KEYS.INVALID, recordTranscript: false }
        );
        return;
      }

      if (digit === '0') {
        await replayLast();
        return;
      }

      if (digit === '#') {
        await speakPrompt(
          DIALOGUES.humanAssistance[langCode] || DIALOGUES.humanAssistance.en,
          langCode,
          {
            staticKey: STATIC_VOICE_KEYS.HELP,
            onSpeechDone: async () => {
              if (phase === CALL_PHASES.LISTENING && !isMutedRef.current) {
                await beginProblemListening();
              }
            },
          }
        );
        return;
      }

      if (digit === '*') {
        const prev = getPreviousPhase(phase);
        if (!prev) return;
        if (prev === CALL_PHASES.GREETING) {
          await enterGreeting(langCode);
        } else if (prev === CALL_PHASES.DEPARTMENT) {
          await enterDepartment(selectedLanguage);
        } else if (prev === CALL_PHASES.CONFIRM) {
          await enterConfirmDepartment(selectedDepartment, selectedLanguage);
        } else if (prev === CALL_PHASES.LISTENING) {
          await enterListening(selectedLanguage, selectedDepartment);
        }
        return;
      }

      if (phase === CALL_PHASES.GREETING) {
        await chooseLanguage(digit);
        return;
      }

      if (phase === CALL_PHASES.DEPARTMENT) {
        const dept = getHelplineDepartmentByKey(digit);
        if (dept) await chooseDepartment(dept);
        return;
      }

      if (phase === CALL_PHASES.CONFIRM) {
        if (digit === '1') {
          appendMessage('user', 'Confirmed department');
          await enterListening(selectedLanguage, selectedDepartment);
        } else if (digit === '2') {
          appendMessage('user', 'Change department');
          await enterDepartment(selectedLanguage);
        }
        return;
      }

      if (phase === CALL_PHASES.REVIEW) {
        if (digit === '1') {
          await submitComplaint();
        } else if (digit === '2') {
          await editProblemFromReview();
        } else if (digit === '3') {
          await enterDepartment(selectedLanguage);
        }
      }
    },
    [
      appendMessage,
      bargeIn,
      beginProblemListening,
      chooseDepartment,
      chooseLanguage,
      editProblemFromReview,
      enterConfirmDepartment,
      enterDepartment,
      enterGreeting,
      enterListening,
      flashKeypadDigit,
      isSubmitting,
      phase,
      replayLast,
      selectedDepartment,
      selectedLanguage,
      speakPrompt,
      submitComplaint,
    ]
  );

  // Physical keyboard support (0-9, *, #) when not typing inside inputs
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (['input', 'textarea', 'select'].includes(tag) || e.target?.isContentEditable) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key;
      if (/^[0-9]$/.test(key) || key === '*' || key === '#') {
        if (phase !== CALL_PHASES.IDLE && !isSubmitting) {
          e.preventDefault();
          handleKeyPress(key);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleKeyPress, isSubmitting, phase]);

  const stopListeningAndReview = useCallback(() => {
    stopProblemRecording('manual');
  }, [stopProblemRecording]);

  const submitTypedProblem = useCallback(
    (e) => {
      if (e) e.preventDefault();
      if (voiceService.isListening) {
        stopProblemRecording('manual');
      }
      const cleaned = (manualInputRef.current || manualInput).trim();
      if (cleaned.length < 5) {
        toast.warning('Please enter at least 5 characters.');
        return;
      }
      lastSubmittedSpeechRef.current = '';
      enterReview(cleaned, selectedLanguage, selectedDepartment);
    },
    [
      enterReview,
      manualInput,
      selectedDepartment,
      selectedLanguage,
      stopProblemRecording,
      toast,
    ]
  );

  const fetchGpsLocation = useCallback(() => {
    setLocatingGps(true);
    setGpsSuccess(false);

    fetchGpsLocationWithAddress({
      currentAddress: locationAddress,
      onSuccess: ({ latitude: lat, longitude: lon, displayAddress }) => {
        setLatitude(lat);
        setLongitude(lon);
        setGpsSuccess(true);
        setLocatingGps(false);
        if (displayAddress) {
          setLocationAddress(displayAddress);
        }
        toast.success('GPS location added.');
      },
      onError: (errMsg) => {
        setLocatingGps(false);
        toast.warning(errMsg);
      },
    });
  }, [locationAddress, toast]);

  const copyComplaintId = useCallback(async () => {
    if (!submittedComplaint?.complaintId) return;
    try {
      await navigator.clipboard.writeText(submittedComplaint.complaintId);
    } catch {
      // Fallback ignored
    }
    setCopiedRefId(true);
    toast.success('Complaint ID copied.');
    setTimeout(() => setCopiedRefId(false), 2500);
  }, [submittedComplaint, toast]);

  return {
    phase,
    orbState,
    audioLevel,
    durationSeconds,
    messages,
    lastPrompt,
    isMuted,
    speakerOn,
    activeKey,
    capabilities,
    micStatus,
    micCheckLevel,
    micCheckSecondsLeft,
    voiceError,
    selectedLanguage,
    selectedDepartment,
    grievanceText,
    setGrievanceText,
    interimTranscript,
    manualInput,
    setManualInput,
    recordingSecondsLeft,
    recordingLimitSeconds: RECORDING_LIMIT_SECONDS,
    recordingEndedReason,
    selectedCategory,
    setSelectedCategory,
    categoryOptions,
    selectedUrgency,
    setSelectedUrgency,
    aiSuggestedUrgency,
    locationAddress,
    setLocationAddress,
    locatingGps,
    gpsSuccess,
    latitude,
    longitude,
    guestName,
    setGuestName,
    guestPhone,
    setGuestPhone,
    isAuthenticated,
    isSubmitting,
    submitError,
    submittedComplaint,
    copiedRefId,
    runMicCheck,
    stopMicCheck,
    startCall,
    endCall,
    chooseLanguage,
    chooseDepartment,
    enterDepartment,
    enterListening,
    editProblemFromReview,
    beginProblemListening,
    recordMoreProblem,
    stopProblemRecording,
    stopListeningAndReview,
    submitTypedProblem,
    submitComplaint,
    toggleMute,
    toggleSpeaker,
    replayLast,
    handleKeyPress,
    fetchGpsLocation,
    copyComplaintId,
    bargeIn,
  };
}
