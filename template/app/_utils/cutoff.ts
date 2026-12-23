"use client";

import { useEffect, useState } from "react";

export function changeStillOpen(
  start: string,
  cutoffMinutes: number,
  now: number,
) {
  const startMs = Date.parse(start);
  return (
    Number.isFinite(startMs) &&
    Number.isFinite(now) &&
    now <= startMs - cutoffMinutes * 60_000
  );
}

export function useNow(intervalMs = 15_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);
  return now;
}
