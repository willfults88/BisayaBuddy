"use client";

import { useCallback, useEffect, useState } from "react";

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
  const { preferredVoiceURI = null, defaultRate = 0.95 } = options;
  const [supported, setSupported] = useState(true);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [speakingText, setSpeakingText] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setSupported(false);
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
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    setSpeakingText(null);
  }, []);

  const speak = useCallback(
    (text: string, customRate?: number) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setSupported(false);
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
      utterance.rate = customRate ?? defaultRate;
      utterance.pitch = 1.0;

      utterance.onstart = () => setSpeakingText(text);
      utterance.onend = () => setSpeakingText(null);
      utterance.onerror = () => setSpeakingText(null);

      setSpeakingText(text);
      window.speechSynthesis.speak(utterance);
    },
    [voices, preferredVoiceURI, defaultRate]
  );

  return {
    supported,
    voices,
    activeVoice,
    voiceQualityLabel: getVoiceQualityLabel(activeVoice),
    speakingText,
    speak,
    stop,
  };
}
