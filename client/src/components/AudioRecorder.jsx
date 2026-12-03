import React, { useState, useRef, useEffect } from 'react';
import { 
  Mic, 
  Square, 
  Trash2, 
  RotateCcw, 
  Volume2, 
  Sparkles, 
  Loader2, 
  Check, 
  Copy, 
  Languages, 
  CheckCircle2, 
  AlertCircle,
  Cpu,
  FileText
} from 'lucide-react';
import { citizenApi } from '../services/api';

export default function AudioRecorder({ 
  onAudioReady, 
  onAudioRecorded, 
  onAudioRemoved, 
  onTranscriptionAvailable 
}) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioUrl, setAudioUrl] = useState(null);
  const [currentAudioFile, setCurrentAudioFile] = useState(null);
  const [permissionError, setPermissionError] = useState(null);

  // Whisper STT & Structured Problem Statement states
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcription, setTranscription] = useState('');
  const [structuredStatement, setStructuredStatement] = useState('');
  const [activeViewMode, setActiveViewMode] = useState('structured'); // 'structured' or 'raw'
  const [transcriptionMeta, setTranscriptionMeta] = useState(null);
  const [transcriptionError, setTranscriptionError] = useState(null);
  const [copiedTranscript, setCopiedTranscript] = useState(false);
  const [autoTranscribe, setAutoTranscribe] = useState(true);

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerRef = useRef(null);
  const audioElementRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (audioUrl && audioUrl.startsWith('blob:')) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  // Pass transcription or structured statement to parent complaint form
  const triggerTranscriptionAvailable = (text, meta = null) => {
    if (onTranscriptionAvailable && text) {
      onTranscriptionAvailable(text, meta);
    }
  };

  // Perform Local OpenAI Whisper Speech-to-Text & Structured Problem Statement Generation
  const handleTranscribeWithWhisper = async (fileToTranscribe = currentAudioFile) => {
    if (!fileToTranscribe) return;

    setIsTranscribing(true);
    setTranscriptionError(null);

    try {
      const res = await citizenApi.transcribeAudio(fileToTranscribe);
      if (res.data?.success && res.data?.data) {
        const d = res.data.data;
        const raw = (d.rawText || d.text || d.transcribedText || '').trim();
        const structured = (d.structuredProblemStatement || raw).trim();

        setTranscription(raw);
        setStructuredStatement(structured);
        setTranscriptionMeta({
          language: d.language || 'en',
          model: d.model || 'openai-whisper-base',
          provider: d.provider || 'OpenAI Whisper (Local Engine)',
          translatedText: d.translatedText,
          suggestedCategory: d.suggestedCategory,
          suggestedUrgency: d.suggestedUrgency,
          suggestedDepartment: d.suggestedDepartment,
          summary: d.summary
        });

        // Automatically pass the structured problem statement to the complaint form description!
        triggerTranscriptionAvailable(structured, {
          rawText: raw,
          structuredStatement: structured,
          category: d.suggestedCategory,
          urgency: d.suggestedUrgency,
          department: d.suggestedDepartment,
          language: d.language
        });
      } else {
        throw new Error(res.data?.message || 'OpenAI Whisper could not transcribe the audio.');
      }
    } catch (err) {
      console.error('Whisper transcription error:', err);
      const msg = err.response?.data?.message || err.message || 'Whisper transcription failed. Ensure audio is clear.';
      setTranscriptionError(msg);
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleAudioAcquired = (file, url) => {
    setCurrentAudioFile(file);
    setAudioUrl(url);

    // Call parent handlers
    if (onAudioReady) onAudioReady(file, url);
    if (onAudioRecorded) onAudioRecorded(file);

    // Automatically trigger local Whisper model inference
    if (autoTranscribe) {
      handleTranscribeWithWhisper(file);
    }
  };

  const startRecording = async () => {
    setPermissionError(null);
    setTranscriptionError(null);
    setTranscription('');
    setStructuredStatement('');
    setTranscriptionMeta(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(audioBlob);
        const audioFile = new File([audioBlob], `whisper-voice-${Date.now()}.webm`, {
          type: 'audio/webm',
        });

        handleAudioAcquired(audioFile, url);

        // Stop all microphone tracks
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);

      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      console.error('Microphone access denied or error:', err);
      setPermissionError('Microphone permission was denied. Please allow microphone access in your browser settings to record your voice.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }
  };

  const deleteRecording = () => {
    if (audioUrl && audioUrl.startsWith('blob:')) {
      URL.revokeObjectURL(audioUrl);
    }
    setAudioUrl(null);
    setCurrentAudioFile(null);
    setRecordingTime(0);
    setTranscription('');
    setStructuredStatement('');
    setTranscriptionMeta(null);
    setTranscriptionError(null);

    if (onAudioRemoved) {
      onAudioRemoved();
    }
  };

  const handleCopyText = async (textToCopy) => {
    if (!textToCopy) return;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedTranscript(true);
      setTimeout(() => setCopiedTranscript(false), 2000);
    } catch {
      setCopiedTranscript(true);
      setTimeout(() => setCopiedTranscript(false), 2000);
    }
  };

  const formatSeconds = (sec) => {
    const mins = Math.floor(sec / 60);
    const secs = sec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 transition-all shadow-xs">
      {/* Header bar with Local Whisper branding */}
      <div className="flex items-center justify-between mb-3">
        <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5 uppercase tracking-wider">
          <Mic className="w-3.5 h-3.5 text-railway-600" />
          <span>Voice Grievance Recording</span>
        </label>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full">
          <Cpu className="w-3 h-3 text-emerald-600" />
          <span>OpenAI Whisper (Local Neural Engine)</span>
        </span>
      </div>

      {permissionError && (
        <div className="mb-3 p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>{permissionError}</div>
        </div>
      )}

      {/* Initial State: Record Voice Button Only (File Upload Removed) */}
      {!isRecording && !audioUrl && (
        <div className="space-y-3">
          <button
            type="button"
            onClick={startRecording}
            className="w-full flex items-center justify-center gap-3.5 py-4 px-5 rounded-xl bg-white border-2 border-dashed border-red-300 hover:border-red-500 hover:bg-red-50/40 text-slate-800 font-medium text-sm transition-all shadow-xs group"
          >
            <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center text-red-600 group-hover:bg-red-600 group-hover:text-white transition-all group-hover:scale-105 shadow-xs shrink-0">
              <Mic className="w-5 h-5" />
            </div>
            <div className="text-left">
              <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <span>Record Voice Complaint</span>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-red-100 text-red-700 px-2 py-0.5 rounded-full">
                  Click to Speak
                </span>
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                Speak in English, Hindi, or regional languages • OpenAI Whisper transcribes & converts into a structured problem statement
              </div>
            </div>
          </button>

          <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
            <label className="flex items-center gap-1.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoTranscribe}
                onChange={(e) => setAutoTranscribe(e.target.checked)}
                className="rounded border-slate-300 text-railway-600 focus:ring-railway-500 w-3.5 h-3.5"
              />
              <span>Auto-convert voice recording to structured problem statement</span>
            </label>
            <span className="text-[10px] text-slate-400 font-medium">Whisper Base Model Active</span>
          </div>
        </div>
      )}

      {/* Recording in Progress State */}
      {isRecording && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 bg-red-50/90 border border-red-200 rounded-xl animate-in fade-in duration-150">
          <div className="flex items-center gap-3">
            <span className="relative flex h-3.5 w-3.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-red-600"></span>
            </span>
            <span className="text-sm font-bold text-red-800">
              Listening & Recording... {formatSeconds(recordingTime)}
            </span>

            {/* Sound waves animation */}
            <div className="flex items-center gap-1 h-6 ml-2">
              <span className="w-1 h-3 bg-red-500 rounded-full animate-bounce"></span>
              <span className="w-1 h-5 bg-red-500 rounded-full animate-bounce delay-75"></span>
              <span className="w-1 h-6 bg-red-500 rounded-full animate-bounce delay-150"></span>
              <span className="w-1 h-4 bg-red-500 rounded-full animate-bounce delay-100"></span>
              <span className="w-1 h-2 bg-red-500 rounded-full animate-bounce"></span>
            </div>
          </div>

          <button
            type="button"
            onClick={stopRecording}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-sm transition-colors"
          >
            <Square className="w-3.5 h-3.5" />
            <span>Stop & Convert to Problem Statement</span>
          </button>
        </div>
      )}

      {/* Audio Ready State: Playback, Whisper Status & Transcription Result */}
      {audioUrl && !isRecording && (
        <div className="space-y-3 bg-white border border-slate-200 p-4 rounded-xl shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <Volume2 className="w-4 h-4 text-emerald-600" />
              <span>
                Voice Audio Recorded {recordingTime > 0 ? `(${formatSeconds(recordingTime)})` : ''}
              </span>
            </div>

            {/* Manual Transcribe Button if needed */}
            <button
              type="button"
              disabled={isTranscribing}
              onClick={() => handleTranscribeWithWhisper()}
              className="inline-flex items-center gap-1.5 text-xs font-semibold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white px-3 py-1.5 rounded-lg shadow-xs transition-all disabled:opacity-60"
            >
              {isTranscribing ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Converting with Whisper...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{structuredStatement ? 'Re-convert Voice' : 'Convert Voice with Whisper'}</span>
                </>
              )}
            </button>
          </div>

          {/* Standard Audio Player */}
          <audio
            ref={audioElementRef}
            src={audioUrl}
            className="w-full h-9"
            controls
          />

          {/* Whisper Processing Indicator */}
          {isTranscribing && (
            <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-lg flex items-center gap-3">
              <Loader2 className="w-5 h-5 text-emerald-600 animate-spin shrink-0" />
              <div className="text-xs text-emerald-900">
                <span className="font-bold block">OpenAI Whisper Neural Model Processing Audio...</span>
                <span className="text-[11px] text-emerald-700">Transcribing speech accurately and standardizing into an official problem statement.</span>
              </div>
            </div>
          )}

          {/* Error Message if any */}
          {transcriptionError && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="flex-1">
                <span>{transcriptionError}</span>
                <button
                  type="button"
                  onClick={() => handleTranscribeWithWhisper()}
                  className="block mt-1 font-semibold text-rose-800 underline hover:no-underline"
                >
                  Retry Voice Conversion
                </button>
              </div>
            </div>
          )}

          {/* Genuine Whisper Transcription & Structured Problem Statement Card */}
          {(structuredStatement || transcription) && !isTranscribing && (
            <div className="p-3.5 bg-slate-50 border border-emerald-200 rounded-xl space-y-3">
              
              {/* Header with Badges & Mode Switcher */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-slate-200/80 pb-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Voice Converted by OpenAI Whisper</span>
                </div>

                <div className="flex items-center gap-1.5">
                  {transcriptionMeta?.language && (
                    <span className="text-[10px] font-semibold bg-white text-slate-700 border border-slate-200 px-2 py-0.5 rounded-full flex items-center gap-1 uppercase">
                      <Languages className="w-3 h-3 text-slate-500" />
                      <span>{transcriptionMeta.language}</span>
                    </span>
                  )}
                  <span className="text-[10px] font-semibold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                    {transcriptionMeta?.model || 'openai-whisper-base'}
                  </span>
                </div>
              </div>

              {/* View Switcher Tabs (Structured Problem Statement vs Verbatim Spoken Words) */}
              <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-200 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setActiveViewMode('structured')}
                  className={`flex-1 py-1.5 px-2.5 rounded-md flex items-center justify-center gap-1.5 transition-colors ${
                    activeViewMode === 'structured'
                      ? 'bg-[#0b2545] text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Structured Problem Statement</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveViewMode('raw')}
                  className={`flex-1 py-1.5 px-2.5 rounded-md flex items-center justify-center gap-1.5 transition-colors ${
                    activeViewMode === 'raw'
                      ? 'bg-[#0b2545] text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>Verbatim Spoken Voice</span>
                </button>
              </div>

              {/* Display Content Box */}
              <div className="p-3 bg-white border border-slate-200 rounded-lg text-xs leading-relaxed text-slate-800 font-sans select-text whitespace-pre-line max-h-60 overflow-y-auto">
                {activeViewMode === 'structured' ? (
                  structuredStatement || transcription
                ) : (
                  <>
                    <span className="italic text-slate-600">"{transcription}"</span>
                    {transcriptionMeta?.translatedText && transcriptionMeta.translatedText !== transcription && (
                      <div className="mt-2 pt-2 border-t border-slate-100 text-slate-700">
                        <span className="font-bold text-[11px] block text-emerald-800 mb-0.5">English Translation:</span>
                        <span>"{transcriptionMeta.translatedText}"</span>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200/60">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => triggerTranscriptionAvailable(activeViewMode === 'structured' ? structuredStatement : transcription, transcriptionMeta)}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 rounded-md shadow-2xs transition-colors"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Apply to Complaint Description</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopyText(activeViewMode === 'structured' ? structuredStatement : transcription)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-700 hover:text-slate-900 bg-white border border-slate-200 hover:bg-slate-50 px-2.5 py-1.5 rounded-md transition-colors"
                  >
                    {copiedTranscript ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-600 font-semibold">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                <span className="text-[10px] text-emerald-700 font-medium">
                  ✓ Automatically inserted into description
                </span>
              </div>

            </div>
          )}

          {/* Bottom Bar: Delete & Re-record */}
          <div className="flex items-center justify-between pt-1 border-t border-slate-100">
            <button
              type="button"
              onClick={deleteRecording}
              className="inline-flex items-center gap-1 text-xs text-rose-600 hover:text-rose-700 font-medium"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Audio</span>
            </button>

            <button
              type="button"
              onClick={() => {
                deleteRecording();
                startRecording();
              }}
              className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-slate-900 font-medium"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Record Again</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
