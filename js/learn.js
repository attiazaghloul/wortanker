(function (root) {
  function normalize(value) {
    return String(value || "")
      .toLocaleLowerCase("de")
      .replace(/ä/g, "ae")
      .replace(/ö/g, "oe")
      .replace(/ü/g, "ue")
      .replace(/ß/g, "ss")
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function answersFor(card) {
    const extra = [];
    if (card.article && card.lemma) extra.push(`${card.article} ${card.lemma}`);
    if (card.plural && card.lemma) extra.push(`${card.lemma} ${card.plural}`);
    return new Set(
      [card.w, card.lemma, ...extra]
        .map(normalize)
        .filter(Boolean)
    );
  }

  function distance(a, b) {
    if (a === b) return 0;
    const m = a.length;
    const n = b.length;
    if (!m) return n;
    if (!n) return m;
    const row = Array.from({ length: n + 1 }, (_, i) => i);
    for (let i = 1; i <= m; i += 1) {
      let prev = i - 1;
      row[0] = i;
      for (let j = 1; j <= n; j += 1) {
        const cur = row[j];
        row[j] = a[i - 1] === b[j - 1] ? prev : 1 + Math.min(prev, row[j], row[j - 1]);
        prev = cur;
      }
    }
    return row[n];
  }

  function isCorrectType(card, input) {
    const guess = normalize(input);
    if (!guess) return false;
    const accepted = [...answersFor(card)];
    if (accepted.includes(guess)) return true;
    return accepted.some((item) => {
      if (item.length < 5) return false;
      const allow = item.length >= 10 ? 2 : 1;
      return distance(guess, item) <= allow;
    });
  }

  function articleMatches(card, choice) {
    if (!card.article) return false;
    if (card.article === choice) return true;
    if (card.article === "der/die") return choice === "der" || choice === "die";
    return false;
  }

  function shuffle(list) {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function sample(list, n, excludeId) {
    return shuffle(list.filter((item) => item.id !== excludeId)).slice(0, n);
  }

  function firstHint(card) {
    const text = card.lemma || card.w || "";
    return text.slice(0, 1).toUpperCase();
  }

  root.Learn = {
    normalize,
    answersFor,
    isCorrectType,
    articleMatches,
    shuffle,
    sample,
    firstHint,
    distance,
  };
})(window);
