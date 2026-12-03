#!/usr/bin/env python3
"""
OpenAI Whisper Local Audio Transcription Runner
Reference: https://github.com/openai/whisper

Usage:
  python3 whisper_transcribe.py <audio_path> [--model base] [--language en]

Returns a JSON object on stdout:
{
  "success": true,
  "text": "Transcribed text...",
  "language": "en",
  "model": "openai-whisper-base"
}
"""

import sys
import os
import json
import argparse

def transcribe(audio_path, model_name="base", language=None):
    if not os.path.exists(audio_path):
        return {
            "success": False,
            "error": f"Audio file not found: {audio_path}"
        }

    try:
        import whisper
    except ImportError:
        return {
            "success": False,
            "error": "OpenAI Whisper library is not installed in Python. Install with: pip install openai-whisper (and ensure ffmpeg is installed)."
        }

    try:
        try:
            model = whisper.load_model(model_name)
            used_model = model_name
        except Exception:
            # Fallback to locally cached tiny model if requested model is offline
            model = whisper.load_model("tiny")
            used_model = "tiny"

        transcribe_args = {"fp16": False}
        if language and language.lower() not in ["auto", "detect", "none", ""]:
            transcribe_args["language"] = language

        result = model.transcribe(audio_path, **transcribe_args)
        raw_text = (result.get("text") or "").strip()
        detected_lang = result.get("language", "en")
        translated_text = raw_text

        # If spoken in a non-English language (e.g. Hindi, Telugu, Tamil), run Whisper translation to English
        if detected_lang not in ["en", "auto", ""]:
            try:
                trans_args = {"task": "translate", "fp16": False}
                trans_res = model.transcribe(audio_path, **trans_args)
                translated = (trans_res.get("text") or "").strip()
                if translated:
                    translated_text = translated
            except Exception:
                pass

        return {
            "success": True,
            "text": raw_text,
            "translatedText": translated_text,
            "language": detected_lang,
            "model": f"openai-whisper-{used_model}",
            "segmentsCount": len(result.get("segments", []))
        }
    except Exception as e:
        return {
            "success": False,
            "error": f"Whisper processing error: {str(e)}"
        }

def main():
    parser = argparse.ArgumentParser(description="Transcribe audio with OpenAI Whisper")
    parser.add_argument("audio_path", help="Path to audio file (.webm, .wav, .mp3, etc.)")
    parser.add_argument("--model", default=os.getenv("LOCAL_WHISPER_MODEL", "base"), help="Whisper model (tiny, base, small, medium, large)")
    parser.add_argument("--language", default=None, help="Optional language code (e.g. en, hi, te)")
    args = parser.parse_args()

    result = transcribe(args.audio_path, model_name=args.model, language=args.language)
    print(json.dumps(result))

if __name__ == "__main__":
    main()

