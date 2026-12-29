"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import audioMapJson from "@/data/audioMap.json";
import audioMetaJson from "@/data/audioMeta.json";

const AUDIO_MAP: Record<string, string> = audioMapJson;
const AUDIO_META = audioMetaJson;

export interface UseSpeechOptions {
  preferredVoiceURI?: string | null;
  defaultRate?: number;
}

const PREFERRED_LANG_PREFIXES = ["ceb", "fil", "tl", "id", "ms", "es"];

function pickBestVoice(
  voices: SpeechSynthesisVoice[],
  preferredURI?: string | null
): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;
  if (preferredURI) {
    const exact = voices.find((v) => v.voiceURI === preferredURI);
    if (exact) return exact;
  }
  for (const prefix of PREFERRED_LANG_PREFIXES) {
    const match = voices.find((v) =>
      v.lang.toLowerCase().startsWith(prefix)
    );
    if (match) return match;
  }
  const enPh = voices.find((v) => v.lang.toLowerCase() === "en-ph");
  if (enPh) return enPh;
  return voices.find((v) => v.lang.toLowerCase().startsWith("en")) ?? voices[0];
}

export function getClipUrl(text: string): string | null {
  const key = text.trim().toLowerCase();
  return AUDIO_MAP[key] ?? null;
}

export function getVoiceQualityLabel(voice: SpeechSynthesisVoice | null): string {
  if (!voice) return "Default device voice";
  const lang = voice.lang.toLowerCase();
  if (lang.startsWith("ceb")) return `Cebuano voice (${voice.name})`;
  if (lang.startsWith("fil") || lang.startsWith("tl"))
    return `Filipino voice (${voice.name}) — close match`;
  if (lang.startsWith("id") || lang.startsWith("ms"))
    return `Malay/Indonesian voice (${voice.name}) — vowel match`;
  return `${voice.name} (${voice.lang}) — approximate`;
}

export function useSpeech(options: UseSpeechOptions = {}) {
  const { preferredVoiceURI = null, defaultRate = 1.0 } = options;
  const [supported, setSupported] = useState(true);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [speakingText, setSpeakingText] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("speechSynthesis" in window)) {
      // MP3 clips still work even without Web Speech API
      setSupported(true);
      return;
    }

    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      setVoices(list);
    };

    loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
    };
  }, []);

  const activeVoice = pickBestVoice(voices, preferredVoiceURI);

  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingText(null);
  }, []);

  const speakWithWebSpeech = useCallback(
    (text: string, rate: number) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setSupported(false);
        setSpeakingText(null);
        return;
      }
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const voice = pickBestVoice(voices, preferredVoiceURI);
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      } else {
        utterance.lang = "fil-PH";
      }
      utterance.rate = rate;
      utterance.pitch = 1.0;

      utterance.onstart = () => setSpeakingText(text);
      utterance.onend = () => setSpeakingText(null);
      utterance.onerror = () => setSpeakingText(null);

      setSpeakingText(text);
      window.speechSynthesis.speak(utterance);
    },
    [voices, preferredVoiceURI]
  );

  const speak = useCallback(
    (text: string, customRate?: number) => {
      if (typeof window === "undefined") return;

      const rate = customRate ?? defaultRate;
      const clipUrl = getClipUrl(text);

      // Stop any active playback before starting new clip
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }

      if (clipUrl) {
        const audio = audioRef.current ?? new Audio();
        audioRef.current = audio;

        // Preserve natural pitch when playing slower (turtle button)
        const pitchAudio = audio as HTMLAudioElement & {
          preservesPitch?: boolean;
          webkitPreservesPitch?: boolean;
          mozPreservesPitch?: boolean;
        };
        audio.src = clipUrl;
        audio.preload = "auto";
        if ("preservesPitch" in pitchAudio) pitchAudio.preservesPitch = true;
        if ("webkitPreservesPitch" in pitchAudio)
          pitchAudio.webkitPreservesPitch = true;
        if ("mozPreservesPitch" in pitchAudio)
          pitchAudio.mozPreservesPitch = true;
        audio.playbackRate = Math.min(2.0, Math.max(0.5, rate));

        audio.onended = () => setSpeakingText(null);
        audio.onerror = () => {
          setSpeakingText(null);
        };

        setSpeakingText(text);
        audio.play().catch(() => {
          // Autoplay blocked before first tap on some mobile browsers — fail silently
          setSpeakingText(null);
        });
        return;
      }

      // Fallback to browser Web Speech API only when no stored MP3 exists
      speakWithWebSpeech(text, rate);
    },
    [defaultRate, speakWithWebSpeech]
  );

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  return {
    supported,
    clipCount: Object.keys(AUDIO_MAP).length,
    audioMeta: AUDIO_META,
    voices,
    activeVoice,
    voiceQualityLabel: `Stored MP3s (${AUDIO_META.provider} — ${AUDIO_META.voiceLabel})`,
    fallbackVoiceLabel: getVoiceQualityLabel(activeVoice),
    hasClip: (text: string) => Boolean(getClipUrl(text)),
    speakingText,
    speak,
    stop,
  };
}
