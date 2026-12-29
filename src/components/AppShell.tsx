"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Flame,
  Home,
  Mic,
  User,
  Zap,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { GoogleSignInModal } from "@/components/GoogleSignInModal";

const NAV_ITEMS = [
  { href: "/", label: "Learn", icon: Home },
  { href: "/words", label: "Words", icon: BookOpen },
  { href: "/practice", label: "Speak", icon: Mic },
  { href: "/profile", label: "Profile", icon: User },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { progress, hydrated, displayStreak, openSignInModal } = useApp();

  const xp = hydrated ? progress.xp : 0;
  const streak = hydrated ? displayStreak : 0;
  const dailyXp = hydrated ? progress.dailyXp : 0;
  const dailyGoal = hydrated ? progress.dailyGoalXp : 40;

  return (
    <div className="min-h-dvh flex flex-col lg:flex-row bg-slate-50">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-white border-r-2 border-slate-200 px-4 py-6 z-30">
        <Link href="/" className="flex items-center gap-3 px-2 mb-8">
          <img
            src="/icon.svg"
            alt="BisayaBuddy logo"
            className="w-10 h-10 rounded-xl shadow-sm"
          />
          <div>
            <span className="text-xl font-black tracking-tight text-emerald-600 block leading-none">
              BisayaBuddy
            </span>
            <span className="text-[11px] font-bold text-slate-400">
              Top 500 Cebuano
            </span>
          </div>
        </Link>

        <nav className="flex flex-col gap-1.5 flex-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active =
              href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={[
                  "flex items-center gap-3.5 px-4 py-3 rounded-2xl font-extrabold text-[15px] tracking-wide transition-colors border-2",
                  active
                    ? "bg-sky-50 border-sky-200 text-sky-600"
                    : "border-transparent text-slate-600 hover:bg-slate-100",
                ].join(" ")}
              >
                <Icon className="w-5 h-5" strokeWidth={2.5} />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto space-y-3">
          <div className="rounded-2xl border-2 border-slate-200 bg-slate-50 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs font-extrabold">
              <span className="text-slate-500 uppercase tracking-wider">
                Daily Goal
              </span>
              <span className="text-amber-600">
                {dailyXp}/{dailyGoal} XP
              </span>
            </div>
            <div className="h-3 rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full rounded-full bg-amber-400 transition-all duration-500"
                style={{
                  width: `${Math.min(100, Math.round((dailyXp / dailyGoal) * 100))}%`,
                }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={openSignInModal}
            className="w-full flex items-center justify-center gap-2 rounded-2xl border-2 border-slate-200 border-b-4 bg-white hover:bg-slate-50 px-3 py-2.5 text-sm font-extrabold text-slate-700 cursor-pointer active:translate-y-[2px] active:border-b-2 transition-all"
          >
            {progress.user.provider === "google" && progress.user.avatarUrl ? (
              <img
                src={progress.user.avatarUrl}
                alt={progress.user.name}
                className="w-5 h-5 rounded-full object-cover shrink-0"
                referrerPolicy="no-referrer"
              />
            ) : (
              <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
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
            )}
            <span className="truncate">
              {progress.user.provider === "google"
                ? progress.user.name
                : "Sign in with Gmail"}
            </span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur border-b-2 border-slate-200 px-4 h-14 flex items-center justify-between pt-safe">
        <Link href="/" className="flex items-center gap-2">
          <img
            src="/icon.svg"
            alt="BisayaBuddy"
            className="w-8 h-8 rounded-lg"
          />
          <span className="font-black text-lg text-emerald-600 tracking-tight">
            BisayaBuddy
          </span>
        </Link>

        <div className="flex items-center gap-3">
          <div className="inline-flex items-center gap-1 text-orange-500 font-black text-sm">
            <Flame className="w-5 h-5 fill-orange-400 text-orange-500" />
            <span>{streak}</span>
          </div>
          <div className="inline-flex items-center gap-1 text-amber-500 font-black text-sm">
            <Zap className="w-5 h-5 fill-amber-400 text-amber-500" />
            <span>{xp}</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 lg:pl-64 pb-24 lg:pb-12">{children}</main>

      {/* Mobile Bottom Tab Bar */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t-2 border-slate-200 px-2 pt-1.5 pb-safe">
        <div className="grid grid-cols-4 gap-1 max-w-md mx-auto">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active =
              href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={[
                  "flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl font-extrabold text-[11px] transition-colors",
                  active
                    ? "text-sky-600 bg-sky-50"
                    : "text-slate-500 hover:bg-slate-50",
                ].join(" ")}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.8 : 2.2} />
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      <GoogleSignInModal />
    </div>
  );
}
