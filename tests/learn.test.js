const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "..");
const memory = {};
const localStorage = {
  getItem: (k) => (k in memory ? memory[k] : null),
  setItem: (k, v) => { memory[k] = String(v); },
  removeItem: (k) => { delete memory[k]; },
};
const ctx = { window: { localStorage }, console, localStorage };
vm.createContext(ctx);
for (const file of ["js/fsrs.js", "js/store.js", "js/learn.js", "js/data.js"]) {
  vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), ctx);
}
ctx.FSRS = ctx.window.FSRS;
ctx.Store = ctx.window.Store;
ctx.Learn = ctx.window.Learn;

const { Learn, FSRS, Store, WORTANKER_DATA: data } = ctx.window;
let failed = 0;
function assert(cond, msg) {
  if (!cond) {
    failed += 1;
    console.error("FAIL", msg);
  }
}

assert(data.cards.length === 823, "823 cards");
assert(data.chapters.length === 6, "6 chapters");
assert(data.expressions.length === 36, "36 expressions");

const sample = data.cards.find((c) => c.w === "der Verkehr");
assert(!!sample, "verkehr exists");
assert(Learn.isCorrectType(sample, "der Verkehr"), "exact word");
assert(Learn.isCorrectType(sample, "Verkehr"), "lemma only");
assert(Learn.isCorrectType(sample, "DER verkehr"), "case");
assert(Learn.isCorrectType(sample, "Verkehr"), "umlaut-free");
assert(!Learn.isCorrectType(sample, "die Bahn"), "wrong word");
assert(!Learn.isCorrectType(sample, "V"), "too short");

const noun = data.cards.find((c) => c.article === "die" && c.pos === "noun");
assert(Learn.articleMatches(noun, "die"), "die matches");
assert(!Learn.articleMatches(noun, "der"), "der does not match die");

const mixed = { article: "der/die", lemma: "Freiwillige" };
assert(Learn.articleMatches(mixed, "der"), "der/die accepts der");
assert(Learn.articleMatches(mixed, "die"), "der/die accepts die");
assert(!Learn.articleMatches(mixed, "das"), "der/die rejects das");

let card = FSRS.createCard();
card = FSRS.review(card, "good");
assert(card.reps === 1 && card.due > Date.now(), "good review schedules future");
card = FSRS.review(card, "again");
assert(card.lapses === 1, "lapse counted");

const st = Store.defaults();
const reviewed = Store.applyReview(st, sample.id, "good", { chapter: 7, mode: "flip" });
assert(reviewed.state.cards[sample.id].reps === 1, "store saves review");
assert(reviewed.state.stats.reviewsToday === 1, "today counter");

const nouns = data.cards.filter((c) => c.pos === "noun" && c.article);
assert(nouns.length > 400, "enough nouns for article mode");
const imaged = data.cards.filter((c) => c.img);
assert(imaged.length >= 790, "enough images for match");

const ids = new Set(data.cards.map((c) => c.id));
assert(ids.size === data.cards.length, "unique card ids");

if (failed) {
  console.error(failed, "failed");
  process.exit(1);
}
console.log("learn.test.js ok");
