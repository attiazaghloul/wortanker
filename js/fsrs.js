/* FSRS-4.5 — Free Spaced Repetition Scheduler */
(function (root) {
  const W = [
    0.4072, 1.1829, 3.1262, 15.4722, 7.2102, 0.5316, 1.0651, 0.0234, 1.616,
    0.1544, 1.0824, 1.9813, 0.0953, 0.2975, 2.2042, 0.2407, 2.9466, 0.5034, 0.6567,
  ];
  const DECAY = -0.5;
  const FACTOR = 19 / 81;
  const MIN_STABILITY = 0.1;
  const GRADES = { again: 1, hard: 2, good: 3, easy: 4 };

  function clamp(n, min, max) {
    return Math.min(max, Math.max(min, n));
  }

  function daysBetween(from, to) {
    return Math.max(0, (to - from) / 86400000);
  }

  function initDifficulty(grade) {
    return clamp(W[4] - Math.exp(W[5] * (grade - 1)) + 1, 1, 10);
  }

  function initStability(grade) {
    return Math.max(W[grade - 1], MIN_STABILITY);
  }

  function nextDifficulty(d, grade) {
    const delta = -W[6] * (grade - 3);
    const next = d + delta * ((10 - d) / 9);
    const reverted = W[7] * initDifficulty(4) + (1 - W[7]) * next;
    return clamp(reverted, 1, 10);
  }

  function retrievability(elapsedDays, stability) {
    return Math.pow(1 + (FACTOR * elapsedDays) / Math.max(stability, MIN_STABILITY), DECAY);
  }

  function nextRecallStability(d, s, r, grade) {
    const hardPenalty = grade === 2 ? W[15] : 1;
    const easyBonus = grade === 4 ? W[16] : 1;
    return (
      s *
      (1 +
        Math.exp(W[8]) *
          (11 - d) *
          Math.pow(s, -W[9]) *
          (Math.exp((1 - r) * W[10]) - 1) *
          hardPenalty *
          easyBonus)
    );
  }

  function nextForgetStability(d, s, r) {
    return (
      W[11] *
      Math.pow(d, -W[12]) *
      (Math.pow(s + 1, W[13]) - 1) *
      Math.exp((1 - r) * W[14])
    );
  }

  function nextInterval(stability, requestRetention = 0.9) {
    const interval =
      (stability / FACTOR) * (Math.pow(requestRetention, 1 / DECAY) - 1);
    return Math.min(365, Math.max(1, Math.round(interval)));
  }

  function createCard(now = Date.now()) {
    return {
      due: now,
      stability: 0,
      difficulty: 0,
      reps: 0,
      lapses: 0,
      state: "new",
      last: 0,
      interval: 0,
    };
  }

  function review(card, gradeKey, now = Date.now()) {
    const grade = GRADES[gradeKey] || 3;
    const next = { ...card };
    const elapsed = next.last ? daysBetween(next.last, now) : 0;

    if (next.state === "new" || next.reps === 0) {
      next.difficulty = initDifficulty(grade);
      next.stability = initStability(grade);
    } else {
      const r = retrievability(elapsed, next.stability);
      next.difficulty = nextDifficulty(next.difficulty, grade);
      next.stability =
        grade === 1
          ? Math.max(MIN_STABILITY, nextForgetStability(next.difficulty, next.stability, r))
          : Math.max(MIN_STABILITY, nextRecallStability(next.difficulty, next.stability, r, grade));
    }

    if (grade === 1) {
      next.lapses += 1;
      next.state = "learning";
      next.interval = 0;
      next.due = now + 10 * 60 * 1000;
    } else {
      next.state = next.reps < 2 ? "learning" : "review";
      next.interval = nextInterval(next.stability);
      next.due = now + next.interval * 86400000;
    }

    next.reps += 1;
    next.last = now;
    return next;
  }

  function mastery(card) {
    if (!card || card.state === "new" || card.reps === 0) return 0;
    if (card.interval >= 21) return 1;
    if (card.interval >= 7) return 0.72;
    if (card.reps >= 3) return 0.48;
    return 0.24;
  }

  root.FSRS = { createCard, review, retrievability, mastery, GRADES };
})(window);
