"use client";

import { Turtle, Volume2 } from "lucide-react";
import { useApp } from "@/components/AppProvider";

interface AudioButtonsProps {
  text: string;
  size?: "sm" | "md" | "lg";
  label?: string;
  showSlow?: boolean;
  className?: string;
}

export function AudioButtons({
  text,
  size = "md",
  label,
  showSlow = true,
  className = "",
}: AudioButtonsProps) {
  const { speech } = useApp();
  const isSpeaking = speech.speakingText === text;

  const btnSize =
    size === "lg"
      ? "h-14 min-w-14 px-5 text-base rounded-2xl border-b-4 active:border-b-0 active:translate-y-1"
      : size === "sm"
      ? "h-9 min-w-9 px-2.5 text-xs rounded-xl border-b-2 active:border-b-0 active:translate-y-[2px]"
      : "h-11 min-w-11 px-3.5 text-sm rounded-xl border-b-[3px] active:border-b-0 active:translate-y-[3px]";

  const iconSize = size === "lg" ? "w-6 h-6" : size === "sm" ? "w-4 h-4" : "w-5 h-5";

  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      <button
        type="button"
        onClick={() => speech.speak(text)}
        aria-label={`Listen to ${text}`}
        title={speech.supported ? "Listen" : "Speech not supported in this browser"}
        className={[
          "inline-flex items-center justify-center gap-2 font-extrabold bg-sky-500 text-white border-sky-600 hover:bg-sky-400 transition-all cursor-pointer select-none",
          isSpeaking ? "ring-4 ring-sky-200 scale-[1.03]" : "",
          btnSize,
        ].join(" ")}
      >
        <Volume2 className={`${iconSize} ${isSpeaking ? "animate-pulse" : ""}`} />
        {label ? <span>{label}</span> : null}
      </button>

      {showSlow ? (
        <button
          type="button"
          onClick={() => speech.speak(text, 0.65)}
          aria-label={`Listen slowly to ${text}`}
          title="Play slowly (0.65x)"
          className={[
            "inline-flex items-center justify-center gap-1.5 font-extrabold bg-sky-50 text-sky-700 border-sky-200 border-t border-x hover:bg-sky-100 transition-all cursor-pointer select-none",
            btnSize,
          ].join(" ")}
        >
          <Turtle className={iconSize} />
          {size !== "sm" ? <span>Slow</span> : null}
        </button>
      ) : null}
    </div>
  );
}
