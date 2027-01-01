import assert from "node:assert/strict";
import test from "node:test";
import { blocksCandidate, intervalsOverlap, slotIsFree } from "../src/lib/overlap.ts";

test("a 30 minute booking overlaps a 40 minute appointment that started earlier", () => {
  assert.equal(intervalsOverlap(10 * 60 + 30, 30, 10 * 60, 40), true);
});

test("back to back appointments do not overlap", () => {
  assert.equal(intervalsOverlap(10 * 60 + 40, 30, 10 * 60, 40), false);
});

test("chosen professional only conflicts with that professional or an unassigned booking", () => {
  const candidate = { startsAt: "2027-01-05T10:30", durationMinutes: 30, professionalId: 2 };
  assert.equal(blocksCandidate(candidate, { startsAt: "2027-01-05T10:00", durationMinutes: 40, professionalId: 2 }), true);
  assert.equal(blocksCandidate(candidate, { startsAt: "2027-01-05T10:00", durationMinutes: 40, professionalId: 1 }), false);
  assert.equal(blocksCandidate(candidate, { startsAt: "2027-01-05T10:00", durationMinutes: 40, professionalId: null }), true);
});

test("without a professional the check is store-wide", () => {
  const candidate = { startsAt: "2027-01-05T10:30", durationMinutes: 30, professionalId: null };
  assert.equal(slotIsFree(candidate, [
    { startsAt: "2027-01-05T10:00", durationMinutes: 40, professionalId: 1 },
  ]), false);
  assert.equal(slotIsFree(candidate, [
    { startsAt: "2027-01-05T11:00", durationMinutes: 30, professionalId: 1 },
  ]), true);
});
