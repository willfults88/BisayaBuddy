"use client";

import { CheckCircle2, Cloud, ShieldCheck, X } from "lucide-react";
import { useState } from "react";
import { useApp } from "@/components/AppProvider";
import { TactileButton } from "@/components/TactileButton";

export function GoogleSignInModal() {
  const { signInModalOpen, closeSignInModal, progress, updateProfileName } =
    useApp();
  const [nameInput, setNameInput] = useState(progress.user.name);
  const [savedNotice, setSavedNotice] = useState(false);

  if (!signInModalOpen) return null;

  const handleSaveGuestName = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfileName(nameInput);
    setSavedNotice(true);
    setTimeout(() => {
      setSavedNotice(false);
      closeSignInModal();
    }, 650);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={closeSignInModal}
    >
      <div
        className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl border-2 border-slate-200 p-6 shadow-2xl animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 text-amber-800 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider mb-2">
              <Cloud className="w-3.5 h-3.5" /> Guest Mode Active
            </span>
            <h2 className="text-2xl font-black text-slate-900 leading-tight">
              Sync with Gmail
            </h2>
          </div>
          <button
            type="button"
            onClick={closeSignInModal}
            aria-label="Close modal"
            className="h-9 w-9 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm font-semibold text-slate-600 leading-relaxed mb-5">
          Your XP, streak, and learned Bisaya words are automatically saved in
          this browser. Google (Gmail) OAuth isn&apos;t connected yet—when you&apos;re
          ready to sync across devices, plug in Supabase or Auth.js credentials.
        </p>

        <div className="rounded-2xl border-2 border-slate-200 bg-slate-50 p-3.5 mb-5 flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-white border border-slate-200 flex items-center justify-center shrink-0">
            <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"
              />
              <path
                fill="#4285F4"
                d="M23 12.3c0-.8-.1-1.5-.2-2.3H12v4.4h6.2c-.3 1.4-1.1 2.7-2.3 3.5l3.6 2.8C21.6 18.7 23 15.8 23 12.3z"
              />
              <path
                fill="#FBBC05"
                d="M5.3 14.8c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3L1.6 7.4C.6 9.3 0 11.4 0 13.5s.6 4.2 1.6 6.1l3.7-2.8z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.2 0 6-1.1 8-2.9l-3.6-2.8c-1.1.7-2.5 1.2-4.4 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.8C3.5 21.4 7.4 24 12 24z"
              />
            </svg>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-extrabold text-slate-800">
              Continue with Google
            </p>
            <p className="text-xs font-semibold text-slate-500">
              Ready to wire in <code className="text-[11px] bg-white px-1 rounded">src/lib/auth.ts</code>
            </p>
          </div>
          <span className="text-[11px] font-extrabold text-slate-400 uppercase">
            Next
          </span>
        </div>

        <form onSubmit={handleSaveGuestName} className="space-y-3">
          <label className="block">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Display name (local profile)
            </span>
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              maxLength={28}
              placeholder="Bisaya Learner"
              className="mt-1.5 w-full h-12 px-4 rounded-xl border-2 border-slate-200 focus:border-emerald-500 focus:outline-none font-bold text-slate-900"
            />
          </label>
          <TactileButton type="submit" fullWidth variant="primary">
            {savedNotice ? (
              <>
                <CheckCircle2 className="w-5 h-5" /> Saved!
              </>
            ) : (
              "Keep learning as guest"
            )}
          </TactileButton>
        </form>

        <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-slate-400">
          <ShieldCheck className="w-3.5 h-3.5" />
          Voice recordings stay in your browser even after signing in.
        </div>
      </div>
    </div>
  );
}
