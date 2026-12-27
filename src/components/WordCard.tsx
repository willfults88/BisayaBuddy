"use client";

import { ChevronDown, Lightbulb, Mic } from "lucide-react";
import { useState } from "react";
import { useApp } from "@/components/AppProvider";
import { AudioButtons } from "@/components/AudioButtons";
import { VoiceRecorder } from "@/components/VoiceRecorder";
import type { VocabWord } from "@/types/curriculum";

interface WordCardProps {
  word: VocabWord;
}

const LEVEL_LABELS: Record<0 | 1 | 2 | 3, { text: string; cls: string }> = {
  0: { text: "New", cls: "bg-slate-100 text-slate-500" },
  1: { text: "Learning", cls: "bg-sky-100 text-sky-700" },
  2: { text: "Familiar", cls: "bg-amber-100 text-amber-800" },
  3: { text: "Mastered", cls: "bg-emerald-100 text-emerald-700" },
};

export function WordCard({ word }: WordCardProps) {
  const { progress, hydrated, recordWordSpoken } = useApp();
  const [expanded, setExpanded] = useState(false);

  const mastery = hydrated ? progress.wordMastery[word.id] : undefined;
  const level = mastery?.level ?? 0;
  const badge = LEVEL_LABELS[level];

  return (
    <div className="rounded-2xl bg-white border-2 border-slate-200 overflow-hidden transition-colors hover:border-slate-300">
      <div className="p-4 flex items-start justify-between gap-3">
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          className="flex-1 text-left cursor-pointer min-w-0"
        >
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-[11px] font-extrabold text-slate-400 tabular-nums">
              #{word.rank}
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${badge.cls}`}
            >
              {badge.text}
            </span>
            <span className="text-[11px] font-bold text-slate-400 capitalize">
              {word.partOfSpeech}
            </span>
          </div>

          <h3 className="text-xl font-black text-slate-900 leading-tight">
            {word.word}
          </h3>
          <p className="text-xs font-extrabold text-sky-600 mt-0.5">
            {word.phonetic}
          </p>
          <p className="text-sm font-bold text-slate-600 mt-1">
            {word.translation}
          </p>
        </button>

        <div className="flex flex-col items-end gap-2 shrink-0">
          <AudioButtons text={word.word} size="sm" showSlow />
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            className="inline-flex items-center gap-1 text-[11px] font-extrabold text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <Mic className="w-3.5 h-3.5" />
            Practice
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${
                expanded ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>
      </div>

      {expanded ? (
        <div className="border-t-2 border-slate-100 bg-slate-50/70 p-4 space-y-3 animate-pop-in">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                Example
              </p>
              <p className="text-sm font-extrabold text-slate-900">
                {word.exampleBisaya}
              </p>
              <p className="text-xs font-semibold text-slate-500">
                {word.exampleEnglish}
              </p>
            </div>
            <AudioButtons
              text={word.exampleBisaya}
              size="sm"
              showSlow={false}
            />
          </div>

          <div className="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 p-2.5 text-xs font-semibold text-amber-900">
            <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <p>{word.tip}</p>
          </div>

          <div className="pt-1">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1.5">
              Record & play back your voice
            </p>
            <VoiceRecorder
              targetText={word.word}
              compact
              onRecorded={() => recordWordSpoken(word.id)}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
