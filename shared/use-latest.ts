import { useState } from "react";

/** The last value that loaded, so a list doesn't blink while the next one does. */
export function useLatest<T>(value: T | undefined) {
  const [last, setLast] = useState(value);
  if (value !== undefined && value !== last) {
    setLast(value);
  }
  return value ?? last;
}
