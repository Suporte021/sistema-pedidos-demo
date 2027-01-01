export type BusyBlock = {
  startsAt: string;
  durationMinutes: number;
  professionalId: number | null;
};

export function minutesOf(startsAt: string): number {
  const time = startsAt.includes("T") ? startsAt.slice(startsAt.indexOf("T") + 1, startsAt.indexOf("T") + 6) : startsAt;
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute;
}

export function intervalsOverlap(startA: number, durationA: number, startB: number, durationB: number): boolean {
  return startA < startB + durationB && startB < startA + durationA;
}

export function blocksCandidate(
  candidate: { startsAt: string; durationMinutes: number; professionalId: number | null },
  existing: BusyBlock,
): boolean {
  if (!intervalsOverlap(
    minutesOf(candidate.startsAt),
    candidate.durationMinutes,
    minutesOf(existing.startsAt),
    existing.durationMinutes,
  )) {
    return false;
  }
  if (candidate.professionalId) {
    return existing.professionalId === candidate.professionalId || existing.professionalId == null;
  }
  return true;
}

export function slotIsFree(
  candidate: { startsAt: string; durationMinutes: number; professionalId: number | null },
  taken: BusyBlock[],
): boolean {
  return !taken.some((row) => blocksCandidate(candidate, row));
}
