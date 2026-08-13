(function (root) {
  const KEY = "wortanker-state-v1";

  function defaults() {
    return {
      version: 1,
      onboarded: false,
      settings: {
        newPerDay: 15,
        maxReviews: 60,
        sessionSize: 20,
        arabic: "always",
        tts: true,
        ttsRate: 0.92,
        haptics: true,
        theme: "auto",
        dailyGoal: 20,
      },
      cards: {},
      stats: {
        streak: 0,
        lastStudyDay: "",
        studiedDays: {},
        xp: 0,
        reviewsToday: 0,
        newToday: 0,
        todayKey: "",
      },
      history: [],
    };
  }

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || "null");
      if (!raw || typeof raw !== "object") return defaults();
      const base = defaults();
      return {
        ...base,
        ...raw,
        settings: { ...base.settings, ...(raw.settings || {}) },
        stats: { ...base.stats, ...(raw.stats || {}) },
        cards: raw.cards && typeof raw.cards === "object" ? raw.cards : {},
        history: Array.isArray(raw.history) ? raw.history.slice(-400) : [],
      };
    } catch {
      return defaults();
    }
  }

  function save(state) {
    localStorage.setItem(KEY, JSON.stringify(state));
  }

  function dayKey(date = new Date()) {
    const offset = date.getTimezoneOffset();
    const local = new Date(date.getTime() - offset * 60000);
    return local.toISOString().slice(0, 10);
  }

  function rollDay(state) {
    const today = dayKey();
    if (state.stats.todayKey === today) return state;
    const yesterday = dayKey(new Date(Date.now() - 86400000));
    if (state.stats.lastStudyDay && state.stats.lastStudyDay !== today && state.stats.lastStudyDay !== yesterday) {
      state.stats.streak = 0;
    }
    state.stats.todayKey = today;
    state.stats.reviewsToday = 0;
    state.stats.newToday = 0;
    return state;
  }

  function cardState(state, id) {
    return state.cards[id] || FSRS.createCard();
  }

  function applyReview(state, id, grade, meta = {}) {
    state = rollDay(state);
    const before = cardState(state, id);
    const wasNew = before.state === "new" || before.reps === 0;
    const next = FSRS.review(before, grade);
    state.cards[id] = next;
    state.stats.reviewsToday += 1;
    if (wasNew) state.stats.newToday += 1;
    state.stats.xp += grade === "easy" ? 12 : grade === "good" ? 8 : grade === "hard" ? 4 : 2;
    const today = dayKey();
    state.stats.studiedDays[today] = (state.stats.studiedDays[today] || 0) + 1;
    if (state.stats.lastStudyDay !== today) {
      const yesterday = dayKey(new Date(Date.now() - 86400000));
      state.stats.streak = state.stats.lastStudyDay === yesterday ? state.stats.streak + 1 : 1;
      state.stats.lastStudyDay = today;
    }
    state.history.push({
      id,
      grade,
      at: Date.now(),
      chapter: meta.chapter || 0,
      mode: meta.mode || "flip",
    });
    if (state.history.length > 400) state.history = state.history.slice(-400);
    save(state);
    return { state, card: next, wasNew };
  }

  function dueCards(state, cards, now = Date.now()) {
    return cards
      .map((card) => ({ card, s: cardState(state, card.id) }))
      .filter((row) => row.s.state !== "new" && row.s.due <= now)
      .sort((a, b) => a.s.due - b.s.due)
      .map((row) => row.card);
  }

  function newCards(state, cards) {
    return cards.filter((card) => {
      const s = cardState(state, card.id);
      return s.state === "new" || s.reps === 0;
    });
  }

  function exportState(state) {
    return JSON.stringify(state, null, 2);
  }

  function importState(raw) {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") throw new Error("invalid");
    const next = { ...defaults(), ...parsed, settings: { ...defaults().settings, ...(parsed.settings || {}) } };
    save(next);
    return next;
  }

  function reset() {
    const next = defaults();
    save(next);
    return next;
  }

  root.Store = {
    load,
    save,
    defaults,
    dayKey,
    rollDay,
    cardState,
    applyReview,
    dueCards,
    newCards,
    exportState,
    importState,
    reset,
  };
})(window);
