const reviewIntervalsDays = [1, 3, 7, 14, 30];
const millisecondsPerDay = 24 * 60 * 60 * 1000;

function isValidDayKey(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isNonNegativeNumber(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

export function normalizeProgress(saved, defaultProgress, lessons, now = Date.now()) {
  const fallback = {
    ...defaultProgress,
    completed: [...defaultProgress.completed],
    weekly: { ...defaultProgress.weekly },
    reviews: { ...(defaultProgress.reviews || {}) },
    dailyChallenges: { ...(defaultProgress.dailyChallenges || {}) },
  };
  if (!saved || typeof saved !== "object" || Array.isArray(saved)) return fallback;

  const validLessonIds = new Set(lessons.map((lesson) => lesson.id));
  const completed = Array.isArray(saved.completed)
    ? [...new Set(saved.completed.filter((id) => typeof id === "string" && validLessonIds.has(id)))]
    : [];
  const completedIds = new Set(completed);
  const computedXp = completed.reduce((total, id) => {
    const lesson = lessons.find((item) => item.id === id);
    return total + (lesson ? lesson.xp : 0);
  }, 0);
  const lastStudy = isValidDayKey(saved.lastStudy) ? saved.lastStudy : null;
  const weekly = {};
  const reviews = {};
  const dailyChallenges = {};

  if (saved.weekly && typeof saved.weekly === "object" && !Array.isArray(saved.weekly)) {
    Object.entries(saved.weekly).forEach(([date, minutes]) => {
      if (isValidDayKey(date) && isNonNegativeNumber(minutes)) weekly[date] = minutes;
    });
  }

  if (saved.reviews && typeof saved.reviews === "object" && !Array.isArray(saved.reviews)) {
    Object.entries(saved.reviews).forEach(([lessonId, review]) => {
      if (!completedIds.has(lessonId) || !review || typeof review !== "object" || Array.isArray(review)) return;
      if (!Number.isSafeInteger(review.stage) || review.stage < 0 || review.stage >= reviewIntervalsDays.length) return;
      if (!Number.isSafeInteger(review.dueAt) || review.dueAt < 0) return;
      reviews[lessonId] = { stage: review.stage, dueAt: review.dueAt };
    });
  }

  if (saved.dailyChallenges && typeof saved.dailyChallenges === "object" && !Array.isArray(saved.dailyChallenges)) {
    Object.entries(saved.dailyChallenges).forEach(([date, lessonId]) => {
      if (isValidDayKey(date) && typeof lessonId === "string" && validLessonIds.has(lessonId)) {
        dailyChallenges[date] = lessonId;
      }
    });
  }

  completed.forEach((lessonId) => {
    if (!reviews[lessonId]) reviews[lessonId] = { stage: 0, dueAt: now + millisecondsPerDay };
  });

  return {
    completed,
    minutes: isNonNegativeNumber(saved.minutes) ? saved.minutes : 0,
    xp: isNonNegativeNumber(saved.xp) ? saved.xp : computedXp,
    streak: lastStudy && Number.isSafeInteger(saved.streak) && saved.streak >= 0 ? saved.streak : 0,
    lastStudy,
    weekly,
    reviews,
    dailyChallenges,
  };
}

export function getDueReviews(reviews, now = Date.now()) {
  if (!reviews || typeof reviews !== "object" || Array.isArray(reviews)) return [];
  return Object.entries(reviews)
    .filter(([, review]) => review && Number.isSafeInteger(review.dueAt) && review.dueAt <= now)
    .sort(([lessonA, reviewA], [lessonB, reviewB]) => reviewA.dueAt - reviewB.dueAt || lessonA.localeCompare(lessonB))
    .map(([lessonId]) => lessonId);
}

export function scheduleReviewAfterSuccess(reviews, lessonId, now = Date.now()) {
  const savedReviews = reviews && typeof reviews === "object" && !Array.isArray(reviews) ? reviews : {};
  const current = savedReviews[lessonId];
  if (!current) {
    return { ...savedReviews, [lessonId]: { stage: 0, dueAt: now + millisecondsPerDay } };
  }
  if (!Number.isSafeInteger(current.stage) || current.stage < 0 || current.stage >= reviewIntervalsDays.length
    || !Number.isSafeInteger(current.dueAt) || current.dueAt < 0 || current.dueAt > now) return savedReviews;

  const stage = Math.min(current.stage + 1, reviewIntervalsDays.length - 1);
  return {
    ...savedReviews,
    [lessonId]: {
      stage,
      dueAt: now + reviewIntervalsDays[stage] * millisecondsPerDay,
    },
  };
}

export function getCurrentStreak(progress, today, yesterday) {
  if (!progress.lastStudy || (progress.lastStudy !== today && progress.lastStudy !== yesterday)) return 0;
  return progress.streak;
}

export function getDifficulty(lessonNumber, totalLessons = 10) {
  if (totalLessons >= 20) {
    if (lessonNumber <= 3) return { label: "Fácil", className: "easy" };
    if (lessonNumber <= 6) return { label: "Básico", className: "basic" };
    if (lessonNumber <= 10) return { label: "Médio", className: "medium" };
    if (lessonNumber <= 14) return { label: "Difícil", className: "hard" };
    if (lessonNumber <= 18) return { label: "Avançado", className: "hard" };
    return { label: "Chefão", className: "boss" };
  }
  if (totalLessons <= 5) {
    if (lessonNumber === 1) return { label: "Fácil", className: "easy" };
    if (lessonNumber === 2) return { label: "Básico", className: "basic" };
    if (lessonNumber === 3) return { label: "Médio", className: "medium" };
    if (lessonNumber === 4) return { label: "Difícil", className: "hard" };
    return { label: "Chefão", className: "boss" };
  }
  if (totalLessons >= 15) {
    if (lessonNumber <= 3) return { label: "Fácil", className: "easy" };
    if (lessonNumber <= 5) return { label: "Básico", className: "basic" };
    if (lessonNumber <= 8) return { label: "Médio", className: "medium" };
    if (lessonNumber <= 11) return { label: "Difícil", className: "hard" };
    if (lessonNumber <= 14) return { label: "Avançado", className: "hard" };
    return { label: "Chefão", className: "boss" };
  }
  if (lessonNumber <= 2) return { label: "Fácil", className: "easy" };
  if (lessonNumber <= 4) return { label: "Básico", className: "basic" };
  if (lessonNumber <= 6) return { label: "Médio", className: "medium" };
  if (lessonNumber <= 8) return { label: "Difícil", className: "hard" };
  if (lessonNumber === 9) return { label: "Avançado", className: "hard" };
  return { label: "Chefão", className: "boss" };
}
