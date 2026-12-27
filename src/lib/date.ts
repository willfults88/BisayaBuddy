export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getYesterdayDateKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getLocalDateKey(d);
}

export function computeNextStreak(
  currentStreak: number,
  lastActiveDate: string | null,
  todayKey: string = getLocalDateKey()
): number {
  if (!lastActiveDate) return 1;
  if (lastActiveDate === todayKey) return Math.max(1, currentStreak);
  if (lastActiveDate === getYesterdayDateKey()) return currentStreak + 1;
  return 1;
}

export function effectiveStreak(
  currentStreak: number,
  lastActiveDate: string | null
): number {
  if (!lastActiveDate) return 0;
  const today = getLocalDateKey();
  if (lastActiveDate === today || lastActiveDate === getYesterdayDateKey()) {
    return currentStreak;
  }
  return 0;
}
