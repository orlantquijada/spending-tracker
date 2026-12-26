import { useEffect, useState } from "react";
import { today } from "./dates";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Today, kept current. It turns over at midnight in Manila, and is read again
 * on resume, because timers stall in the background. Keep `onResume` stable. */
export function useToday(onResume: (refresh: () => void) => () => void) {
  const [date, setDate] = useState(today);
  useEffect(() => {
    const refresh = () => setDate(today());
    const midnight = Date.parse(`${date}T00:00:00+08:00`) + DAY_MS;
    const timer = setTimeout(refresh, midnight - Date.now());
    const stop = onResume(refresh);
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [date, onResume]);
  return date;
}
