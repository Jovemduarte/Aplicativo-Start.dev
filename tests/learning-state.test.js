import assert from "node:assert/strict";
import test from "node:test";
import {
  getCurrentStreak,
  getDifficulty,
  getDueReviews,
  normalizeProgress,
  scheduleReviewAfterSuccess,
} from "../static/learning-state.js";

const defaults = { completed: [], minutes: 0, xp: 0, streak: 0, lastStudy: null, weekly: {}, reviews: {}, dailyChallenges: {} };
const lessons = [
  { id: "python-1", xp: 20 },
  { id: "python-2", xp: 25 },
];
const day = 24 * 60 * 60 * 1000;
const now = Date.parse("2026-12-09T12:00:00Z");

test("normalizes saved progress and removes invalid or duplicate lesson ids", () => {
  const progress = normalizeProgress({
    completed: ["python-1", "python-1", "missing"],
    minutes: -4,
    xp: Number.NaN,
    streak: 3,
    lastStudy: "2026-12-09",
    weekly: { "2026-12-09": 7, invalid: 100, "2026-12-10": -1 },
    reviews: {
      "python-1": { stage: 2, dueAt: now + 7 * day },
      "python-2": { stage: 1, dueAt: now + 3 * day },
      missing: { stage: 1, dueAt: now + 3 * day },
    },
    dailyChallenges: {
      "2026-12-09": "python-1",
      "2026-12-10": "missing",
      invalid: "python-2",
    },
  }, defaults, lessons, now);

  assert.deepEqual(progress, {
    completed: ["python-1"],
    minutes: 0,
    xp: 20,
    streak: 3,
    lastStudy: "2026-12-09",
    weekly: { "2026-12-09": 7 },
    reviews: { "python-1": { stage: 2, dueAt: now + 7 * day } },
    dailyChallenges: { "2026-12-09": "python-1" },
  });
});

test("adds a first review for completed lessons in progress saved before review scheduling", () => {
  const progress = normalizeProgress({ completed: ["python-1", "python-2"] }, defaults, lessons, now);

  assert.deepEqual(progress.reviews, {
    "python-1": { stage: 0, dueAt: now + day },
    "python-2": { stage: 0, dueAt: now + day },
  });
});

test("returns only due reviews ordered by their due time", () => {
  const reviews = {
    "python-2": { stage: 0, dueAt: now },
    "python-1": { stage: 0, dueAt: now - day },
    future: { stage: 0, dueAt: now + day },
  };

  assert.deepEqual(getDueReviews(reviews, now), ["python-1", "python-2"]);
});

test("advances successful reviews through spaced intervals and does not advance early", () => {
  const firstSchedule = scheduleReviewAfterSuccess({}, "python-1", now);
  assert.deepEqual(firstSchedule["python-1"], { stage: 0, dueAt: now + day });
  assert.equal(scheduleReviewAfterSuccess(firstSchedule, "python-1", now), firstSchedule);

  const secondSchedule = scheduleReviewAfterSuccess(firstSchedule, "python-1", now + day);
  assert.deepEqual(secondSchedule["python-1"], { stage: 1, dueAt: now + day + 3 * day });

  const cappedSchedule = scheduleReviewAfterSuccess(
    { "python-1": { stage: 4, dueAt: now } },
    "python-1",
    now,
  );
  assert.deepEqual(cappedSchedule["python-1"], { stage: 4, dueAt: now + 30 * day });
});

test("does not show a streak before studying or after it expires", () => {
  const progress = { streak: 4, lastStudy: "2026-12-07" };
  assert.equal(getCurrentStreak({ streak: 0, lastStudy: null }, "2026-12-09", "2026-12-08"), 0);
  assert.equal(getCurrentStreak(progress, "2026-12-09", "2026-12-08"), 0);
  assert.equal(getCurrentStreak(progress, "2026-12-08", "2026-12-07"), 4);
});

test("distributes twenty lesson phases across difficulty levels", () => {
  assert.equal(getDifficulty(1, 20).label, "Fácil");
  assert.equal(getDifficulty(6, 20).label, "Básico");
  assert.equal(getDifficulty(10, 20).label, "Médio");
  assert.equal(getDifficulty(14, 20).label, "Difícil");
  assert.equal(getDifficulty(18, 20).label, "Avançado");
  assert.equal(getDifficulty(19, 20).label, "Chefão");
});
