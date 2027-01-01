import type { Hours } from "./types";

const DAY_KEYS = ["0", "1", "2", "3", "4", "5", "6"];
const DAY_NAMES = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

function bahiaNow(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Bahia",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const weekday = parts.find((p) => p.type === "weekday")?.value ?? "Sun";
  const hour = parts.find((p) => p.type === "hour")?.value ?? "00";
  const minute = parts.find((p) => p.type === "minute")?.value ?? "00";
  const map: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return { day: map[weekday] ?? 0, minutes: Number(hour) * 60 + Number(minute) };
}

function toMinutes(value: string | undefined): number | null {
  if (!value || !/^\d{2}:\d{2}$/.test(value)) return null;
  const [h, m] = value.split(":").map(Number);
  return h * 60 + m;
}

export function isWithinHours(hours: Hours, date = new Date()): boolean {
  const now = bahiaNow(date);
  const today = hours[String(now.day)];
  if (!today || today.closed) return false;
  const open = toMinutes(today.open);
  const close = toMinutes(today.close);
  if (open === null || close === null) return false;
  const inFirst = close > open ? now.minutes >= open && now.minutes < close : now.minutes >= open || now.minutes < close;
  if (inFirst) return true;
  const open2 = toMinutes(today.open2);
  const close2 = toMinutes(today.close2);
  if (open2 === null || close2 === null) return false;
  if (close2 > open2) return now.minutes >= open2 && now.minutes < close2;
  return now.minutes >= open2 || now.minutes < close2;
}

export function hoursLabel(hours: Hours, date = new Date()): string {
  const now = bahiaNow(date);
  const today = hours[String(now.day)];
  if (!today || today.closed) return `Fechado ${DAY_NAMES[now.day]}`;
  if (today.open && today.close && today.open2 && today.close2) {
    return `Hoje, ${today.open} às ${today.close} e ${today.open2} às ${today.close2}`;
  }
  if (today.open && today.close) return `Hoje, ${today.open} às ${today.close}`;
  return "Horário não informado";
}

export function defaultHours(): Hours {
  const hours: Hours = {};
  for (const key of DAY_KEYS) {
    hours[key] = { open: "11:00", close: "22:00", closed: false };
  }
  return hours;
}
