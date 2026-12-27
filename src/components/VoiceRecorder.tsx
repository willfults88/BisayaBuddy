"use client";

import { Mic, Play, RotateCcw, Square, Volume2 } from "lucide-react";
import { useEffect } from "react";
import { useRecorder } from "@/hooks/useRecorder";
import { useApp } from "@/components/AppProvider";

interface VoiceRecorderProps {
  targetText: string;
  compact?: boolean;
  onRecorded?: () => void;
  resetKey?: string;
}

export function VoiceRecorder({
  targetText,
  compact = false,
  onRecorded,
  resetKey,
}: VoiceRecorderProps) {
  const { speech } = useApp();
  const recorder = useRecorder();

  useEffect(() => {
    if (resetKey !== undefined) {
      recorder.clearRecording();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey]);

  useEffect(() => {
    if (recorder.state === "recorded" && onRecorded) {
      onRecorded();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recorder.state]);

  const bars = [0.35, 0.65, 1.0, 0.8, 0.5];

  if (compact) {
    return (
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          {recorder.state === "recording" ? (
            <button
              type="button"
              onClick={recorder.stopRecording}
              className="inline-flex items-center gap-2 h-9 px-3 rounded-xl bg-rose-500 text-white border-b-2 border-rose-600 font-extrabold text-xs cursor-pointer active:translate-y-[2px] active:border-b-0"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              Stop ({recorder.elapsedSeconds}s)
            </button>
          ) : (
            <button
              type="button"
              onClick={recorder.startRecording}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 border-b-2 border-b-emerald-300 font-extrabold text-xs hover:bg-emerald-100 cursor-pointer active:translate-y-[2px] active:border-b-0"
            >
              <Mic className="w-3.5 h-3.5" />
              {recorder.state === "recorded" ? "Re-record" : "Record"}
            </button>
          )}

          {recorder.state === "recorded" && recorder.audioUrl ? (
            <>
              <button
                type="button"
                onClick={recorder.togglePlayback}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-amber-400 text-amber-950 border-b-2 border-amber-500 font-extrabold text-xs hover:bg-amber-300 cursor-pointer active:translate-y-[2px] active:border-b-0"
              >
                {recorder.isPlaying ? (
                  <>
                    <Square className="w-3 h-3 fill-current" /> Stop
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" /> Play mine
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={recorder.clearRecording}
                aria-label="Clear recording"
                className="inline-flex items-center justify-center h-9 w-9 rounded-xl bg-slate-100 text-slate-500 hover:bg-slate-200 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </>
          ) : null}
        </div>

        {recorder.state === "error" && recorder.errorMessage ? (
          <p className="text-xs font-semibold text-rose-600">
            {recorder.errorMessage}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="w-full rounded-2xl border-2 border-slate-200 bg-white p-4 sm:p-5 flex flex-col items-center gap-4">
      <div className="flex flex-col items-center gap-2">
        {recorder.state === "recording" ? (
          <button
            type="button"
            onClick={recorder.stopRecording}
            aria-label="Stop recording"
            className="relative h-20 w-20 rounded-full bg-rose-500 text-white border-b-4 border-rose-600 flex items-center justify-center shadow-lg cursor-pointer active:translate-y-1 active:border-b-0 transition-transform"
          >
            <span className="absolute -inset-2 rounded-full bg-rose-400/30 animate-ping" />
            <Square className="w-7 h-7 fill-current relative z-10" />
          </button>
        ) : (
          <button
            type="button"
            onClick={recorder.startRecording}
            aria-label={
              recorder.state === "recorded"
                ? "Record again"
                : "Start recording"
            }
            className="h-20 w-20 rounded-full bg-emerald-500 hover:bg-emerald-400 text-white border-b-4 border-emerald-600 flex items-center justify-center shadow-md cursor-pointer active:translate-y-1 active:border-b-0 transition-all"
          >
            <Mic className="w-8 h-8" />
          </button>
        )}

        {recorder.state === "idle" ? (
          <p className="text-sm font-bold text-slate-600">
            Tap mic & say{" "}
            <span className="text-emerald-700 font-black">
              &ldquo;{targetText}&rdquo;
            </span>
          </p>
        ) : null}

        {recorder.state === "recording" ? (
          <div className="flex flex-col items-center gap-1.5">
            <div className="flex items-end gap-1.5 h-6">
              {bars.map((mult, idx) => {
                const height = Math.max(
                  6,
                  Math.round(6 + recorder.level * 18 * mult)
                );
                return (
                  <span
                    key={idx}
                    className="w-1.5 rounded-full bg-rose-500 transition-all duration-75"
                    style={{ height }}
                  />
                );
              })}
            </div>
            <p className="text-xs font-extrabold text-rose-600 uppercase tracking-wider">
              Listening… {recorder.elapsedSeconds}s (tap to stop)
            </p>
          </div>
        ) : null}

        {recorder.state === "recorded" ? (
          <p className="text-sm font-extrabold text-emerald-700">
            Recorded locally! Compare your pronunciation:
          </p>
        ) : null}
      </div>

      {recorder.state === "recorded" && recorder.audioUrl ? (
        <div className="flex flex-wrap items-center justify-center gap-2.5 w-full">
          <button
            type="button"
            onClick={recorder.togglePlayback}
            className="inline-flex items-center justify-center gap-2 min-h-11 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 border-b-[3px] border-amber-500 font-extrabold text-sm cursor-pointer active:translate-y-[3px] active:border-b-0"
          >
            {recorder.isPlaying ? (
              <>
                <Square className="w-4 h-4 fill-current" /> Stop
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" /> Play my voice
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => speech.speak(targetText, 0.85)}
            className="inline-flex items-center justify-center gap-2 min-h-11 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 text-white border-b-[3px] border-sky-600 font-extrabold text-sm cursor-pointer active:translate-y-[3px] active:border-b-0"
          >
            <Volume2 className="w-4 h-4" /> Compare word
          </button>

          <button
            type="button"
            onClick={recorder.clearRecording}
            className="inline-flex items-center justify-center gap-1.5 min-h-11 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border-b-[3px] border-slate-200 font-extrabold text-sm cursor-pointer active:translate-y-[3px] active:border-b-0"
          >
            <RotateCcw className="w-4 h-4" /> Retry
          </button>
        </div>
      ) : null}

      {recorder.state === "error" && recorder.errorMessage ? (
        <div className="w-full rounded-xl bg-rose-50 border border-rose-200 p-3 text-center">
          <p className="text-xs font-bold text-rose-700">
            {recorder.errorMessage}
          </p>
        </div>
      ) : null}

      <p className="text-[11px] font-semibold text-slate-400 text-center">
        Stays privately in your browser — never uploaded.
      </p>
    </div>
  );
}
