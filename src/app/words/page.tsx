"use client";

import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { UNITS, WORDS } from "@/data/curriculum";
import { useApp } from "@/components/AppProvider";
import { AppShell } from "@/components/AppShell";
import { WordCard } from "@/components/WordCard";

export default function WordsPage() {
  const { progress, hydrated } = useApp();
  const [query, setQuery] = useState("");
  const [unitFilter, setUnitFilter] = useState<string>("all");
  const [levelFilter, setLevelFilter] = useState<string>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return WORDS.filter((w) => {
      if (unitFilter !== "all" && w.unitId !== unitFilter) return false;
      const lvl = hydrated ? progress.wordMastery[w.id]?.level ?? 0 : 0;
      if (levelFilter === "new" && lvl !== 0) return false;
      if (levelFilter === "learning" && (lvl < 1 || lvl > 2)) return false;
      if (levelFilter === "mastered" && lvl !== 3) return false;
      if (!q) return true;
      return (
        w.word.toLowerCase().includes(q) ||
        w.translation.toLowerCase().includes(q) ||
        w.phonetic.toLowerCase().includes(q)
      );
    });
  }, [query, unitFilter, levelFilter, hydrated, progress.wordMastery]);

  const learnedCount = hydrated
    ? Object.values(progress.wordMastery).filter((m) => m.level >= 1).length
    : 0;
  const masteredCount = hydrated
    ? Object.values(progress.wordMastery).filter((m) => m.level >= 3).length
    : 0;

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto px-4 py-6 space-y-5">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Word Bank
          </h1>
          <p className="text-sm font-semibold text-slate-500">
            First <strong className="text-slate-700">50 most used Bisaya words</strong> — tap Listen, Slow, or expand any card to record your voice.
          </p>
        </div>

        {/* Summary pills */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl bg-white border-2 border-slate-200 p-3 text-center">
            <p className="text-xl font-black text-slate-900">{WORDS.length}</p>
            <p className="text-[11px] font-extrabold uppercase text-slate-400">
              Live Words
            </p>
          </div>
          <div className="rounded-2xl bg-sky-50 border-2 border-sky-200 p-3 text-center">
            <p className="text-xl font-black text-sky-700">{learnedCount}</p>
            <p className="text-[11px] font-extrabold uppercase text-sky-600">
              Practiced
            </p>
          </div>
          <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-200 p-3 text-center">
            <p className="text-xl font-black text-emerald-700">
              {masteredCount}
            </p>
            <p className="text-[11px] font-extrabold uppercase text-emerald-600">
              Mastered
            </p>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Bisaya or English (e.g. salamat, water)..."
              className="w-full h-12 pl-11 pr-4 rounded-2xl bg-white border-2 border-slate-200 focus:border-sky-500 focus:outline-none text-sm font-bold text-slate-800 placeholder:text-slate-400"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              value={unitFilter}
              onChange={(e) => setUnitFilter(e.target.value)}
              className="h-10 px-3 rounded-xl bg-white border-2 border-slate-200 text-xs font-extrabold text-slate-700 focus:outline-none focus:border-sky-500 cursor-pointer"
            >
              <option value="all">All Units (1–5)</option>
              {UNITS.map((u) => (
                <option key={u.id} value={u.id}>
                  Unit {u.number}: {u.title}
                </option>
              ))}
            </select>

            {[
              { id: "all", label: "All" },
              { id: "new", label: "New" },
              { id: "learning", label: "Learning" },
              { id: "mastered", label: "Mastered" },
            ].map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setLevelFilter(chip.id)}
                className={[
                  "h-10 px-3.5 rounded-xl text-xs font-extrabold border-2 transition-colors cursor-pointer",
                  levelFilter === chip.id
                    ? "bg-sky-500 border-sky-600 text-white"
                    : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50",
                ].join(" ")}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        {/* Word Grid */}
        {filtered.length === 0 ? (
          <div className="rounded-3xl bg-white border-2 border-dashed border-slate-300 p-10 text-center">
            <p className="text-base font-black text-slate-700">
              No matching words found
            </p>
            <p className="text-sm font-semibold text-slate-400 mt-1">
              Try clearing your search or switching unit filters.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filtered.map((word) => (
              <WordCard key={word.id} word={word} />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
