import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "sky" | "amber" | "rose" | "ghost";
type Size = "sm" | "md" | "lg";

interface TactileButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<Variant, string> = {
  primary:
    "bg-emerald-500 text-white border-emerald-600 hover:bg-emerald-400 disabled:bg-slate-200 disabled:text-slate-400 disabled:border-slate-300",
  secondary:
    "bg-white text-slate-700 border-slate-200 hover:bg-slate-50 border-t-2 border-x-2 disabled:opacity-60",
  sky: "bg-sky-500 text-white border-sky-600 hover:bg-sky-400 disabled:bg-slate-200 disabled:text-slate-400 disabled:border-slate-300",
  amber:
    "bg-amber-400 text-amber-950 border-amber-500 hover:bg-amber-300 disabled:bg-slate-200 disabled:text-slate-400 disabled:border-slate-300",
  rose: "bg-rose-500 text-white border-rose-600 hover:bg-rose-400 disabled:bg-slate-200 disabled:text-slate-400 disabled:border-slate-300",
  ghost:
    "bg-transparent text-slate-600 border-transparent hover:bg-slate-100 active:translate-y-0",
};

const SIZE_CLASSES: Record<Size, string> = {
  sm: "min-h-10 px-3.5 py-2 text-sm rounded-xl border-b-[3px] active:border-b-0 active:translate-y-[3px]",
  md: "min-h-12 px-5 py-2.5 text-[15px] rounded-2xl border-b-4 active:border-b-0 active:translate-y-1",
  lg: "min-h-14 px-6 py-3 text-base rounded-2xl border-b-4 active:border-b-0 active:translate-y-1",
};

export function TactileButton({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className = "",
  type = "button",
  ...props
}: TactileButtonProps) {
  return (
    <button
      type={type}
      className={[
        "inline-flex items-center justify-center gap-2 font-extrabold tracking-wide transition-all cursor-pointer select-none disabled:cursor-not-allowed disabled:active:translate-y-0",
        VARIANT_CLASSES[variant],
        variant === "ghost" ? "min-h-10 px-3 py-2 text-sm rounded-xl" : SIZE_CLASSES[size],
        fullWidth ? "w-full" : "",
        className,
      ].join(" ")}
      {...props}
    />
  );
}
