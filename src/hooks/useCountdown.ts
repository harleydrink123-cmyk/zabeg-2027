import { useEffect, useState } from 'react';

export interface CountdownValue {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  total: number;
  isFinished: boolean;
}

function calculate(target: string | null | undefined): CountdownValue {
  if (!target) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      total: 0,
      isFinished: false,
    };
  }
  const targetTime = new Date(target).getTime();
  if (Number.isNaN(targetTime)) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      total: 0,
      isFinished: false,
    };
  }
  const total = Math.max(0, targetTime - Date.now());
  return {
    days: Math.floor(total / 86_400_000),
    hours: Math.floor((total % 86_400_000) / 3_600_000),
    minutes: Math.floor((total % 3_600_000) / 60_000),
    seconds: Math.floor((total % 60_000) / 1000),
    total,
    isFinished: total <= 0,
  };
}

export function useCountdown(target: string | null | undefined): CountdownValue {
  const [value, setValue] = useState<CountdownValue>(() => calculate(target));

  useEffect(() => {
    setValue(calculate(target));
    const timer = window.setInterval(() => {
      setValue(calculate(target));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [target]);

  return value;
}
