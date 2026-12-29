"use client";

import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  Loader2,
  LogOut,
  ShieldCheck,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { TactileButton } from "@/components/TactileButton";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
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
  );
}

export function GoogleSignInModal() {
  const {
    signInModalOpen,
    closeSignInModal,
    progress,
    updateProfileName,
    isSupabaseConfigured,
    syncStatus,
    authError,
    signInWithGoogle,
    signOut,
  } = useApp();
  const [nameInput, setNameInput] = useState(progress.user.name);
  const [savedNotice, setSavedNotice] = useState(false);
  const [redirecting, setRedirecting] = useState(false);

  useEffect(() => {
    setNameInput(progress.user.name);
  }, [progress.user.name, signInModalOpen]);

  if (!signInModalOpen) return null;

  const isSignedIn = progress.user.provider === "google";

  const handleGoogleClick = async () => {
    setRedirecting(true);
    await signInWithGoogle();
    setRedirecting(false);
  };

  const handleSaveName = (e: React.FormEvent) => {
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
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider mb-2 ${
                isSignedIn
                  ? "bg-emerald-100 text-emerald-800"
                  : isSupabaseConfigured
                  ? "bg-sky-100 text-sky-800"
                  : "bg-amber-100 text-amber-800"
              }`}
            >
              <Cloud className="w-3.5 h-3.5" />
              {isSignedIn
                ? syncStatus === "synced"
                  ? "Synced with Google"
                  : syncStatus === "syncing"
                  ? "Syncing…"
                  : "Signed in"
                : isSupabaseConfigured
                ? "Cloud Sync Ready"
                : "Guest Mode Active"}
            </span>
            <h2 className="text-2xl font-black text-slate-900 leading-tight">
              {isSignedIn ? "Your Account" : "Sign in with Gmail"}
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

        {authError ? (
          <div className="mb-4 rounded-2xl border-2 border-rose-200 bg-rose-50 p-3 flex items-start gap-2.5 text-xs font-bold text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{authError}</span>
          </div>
        ) : null}

        {isSignedIn ? (
          <div className="space-y-4">
            <div className="rounded-2xl border-2 border-slate-200 bg-slate-50 p-3.5 flex items-center gap-3">
              {progress.user.avatarUrl ? (
                <img
                  src={progress.user.avatarUrl}
                  alt={progress.user.name}
                  className="h-11 w-11 rounded-full object-cover shrink-0 border border-slate-200"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="h-11 w-11 rounded-full bg-emerald-500 text-white font-black text-lg flex items-center justify-center shrink-0">
                  {progress.user.name.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-black text-slate-900 truncate">
                  {progress.user.name}
                </p>
                <p className="text-xs font-semibold text-slate-500 truncate">
                  {progress.user.email}
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveName} className="space-y-3">
              <label className="block">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Display name
                </span>
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  maxLength={28}
                  className="mt-1.5 w-full h-12 px-4 rounded-xl border-2 border-slate-200 focus:border-emerald-500 focus:outline-none font-bold text-slate-900"
                />
              </label>
              <TactileButton type="submit" fullWidth variant="primary">
                {savedNotice ? (
                  <>
                    <CheckCircle2 className="w-5 h-5" /> Saved!
                  </>
                ) : (
                  "Save Name"
                )}
              </TactileButton>
            </form>

            <TactileButton
              type="button"
              fullWidth
              variant="secondary"
              onClick={async () => {
                await signOut();
                closeSignInModal();
              }}
            >
              <LogOut className="w-4 h-4" /> Sign out
            </TactileButton>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm font-semibold text-slate-600 leading-relaxed">
              Sign in with your Gmail account to back up your XP, streak, and
              mastered Bisaya words across phones and computers. Any progress you
              already earned as a guest will automatically merge in.
            </p>

            {isSupabaseConfigured ? (
              <TactileButton
                type="button"
                fullWidth
                size="lg"
                variant="secondary"
                disabled={redirecting}
                onClick={handleGoogleClick}
              >
                {redirecting ? (
                  <Loader2 className="w-5 h-5 animate-spin text-slate-500" />
                ) : (
                  <GoogleIcon />
                )}
                <span>
                  {redirecting ? "Connecting to Google…" : "Continue with Google"}
                </span>
              </TactileButton>
            ) : (
              <div className="rounded-2xl border-2 border-amber-200 bg-amber-50 p-3.5 space-y-1.5">
                <p className="text-xs font-black text-amber-900">
                  One quick setup step remaining
                </p>
                <p className="text-xs font-semibold text-amber-800/90 leading-relaxed">
                  Add <code className="bg-white px-1 rounded">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
                  <code className="bg-white px-1 rounded">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{" "}
                  <code className="bg-white px-1 rounded">.env.local</code> and Vercel Environment Variables, then redeploy. See{" "}
                  <strong>README.md</strong> for exact steps.
                </p>
              </div>
            )}

            <div className="relative py-1">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-white px-3 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                  or continue as guest
                </span>
              </div>
            </div>

            <form onSubmit={handleSaveName} className="space-y-3">
              <label className="block">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Local display name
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
          </div>
        )}

        <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-slate-400">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          Voice recordings always stay private in your browser.
        </div>
      </div>
    </div>
  );
}
