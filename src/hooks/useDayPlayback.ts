import { useEffect, useState } from 'react';

const FIRST_HOUR = 5;
const LAST_HOUR = 24;
/** Milliseconds for the whole day. */
const DURATION = 10000;

/** An hour that is set by hand or runs through the day by itself. */
export function useDayPlayback(initialHour: number) {
  const [hour, setHour] = useState(initialHour);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    if (!isPlaying) return;
    let last = performance.now();
    let request = requestAnimationFrame(function tick(now) {
      const passed = (Math.max(0, now - last) / DURATION) * (LAST_HOUR - FIRST_HOUR);
      last = now;
      setHour((current) => Math.min(LAST_HOUR, current + passed));
      request = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(request);
  }, [isPlaying]);

  if (isPlaying && hour >= LAST_HOUR) setIsPlaying(false);

  return {
    hour,
    isPlaying,
    chooseHour: (next: number) => {
      setIsPlaying(false);
      setHour(next);
    },
    togglePlaying: () => {
      if (!isPlaying && hour > LAST_HOUR - 0.5) setHour(FIRST_HOUR);
      setIsPlaying(!isPlaying);
    },
  };
}
