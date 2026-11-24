import type { GlucoseReading } from "../clients/glucoseClient";

export type Summary = {
  count: number;
  average: number;
  min: number;
  max: number;
};

export type Streak = {
  streakDays: number;
};

function roundOne(value: number): number {
  return Math.round(value * 10) / 10;
}

function utcDayKey(iso: string): string {
  return iso.slice(0, 10);
}

export function summarize(readings: GlucoseReading[]): Summary {
  if (readings.length === 0) {
    return { count: 0, average: 0, min: 0, max: 0 };
  }

  const values = readings.map((reading) => reading.value);
  const sum = values.reduce((total, value) => total + value, 0);
  return {
    count: values.length,
    average: roundOne(sum / values.length),
    min: roundOne(Math.min(...values)),
    max: roundOne(Math.max(...values)),
  };
}

export function streakDays(readings: GlucoseReading[]): Streak {
  if (readings.length === 0) {
    return { streakDays: 0 };
  }

  const days = [...new Set(readings.map((reading) => utcDayKey(reading.measuredAt)))].sort().reverse();
  let count = 1;
  for (let i = 1; i < days.length; i += 1) {
    const newer = new Date(`${days[i - 1]}T00:00:00.000Z`).getTime();
    const older = new Date(`${days[i]}T00:00:00.000Z`).getTime();
    const diffDays = (newer - older) / 86_400_000;
    if (diffDays !== 1) {
      break;
    }
    count += 1;
  }

  return { streakDays: count };
}
