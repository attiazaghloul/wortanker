/**
 * Compiles Netzwerk neu A2.2 vocab + images into a single data file.
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const SRC = path.join(__dirname, "..", "..", "_src_a2", "app");
const OUT_DIR = path.join(__dirname, "..");
const DATA_OUT = path.join(OUT_DIR, "js", "data.js");
const ASSETS_OUT = path.join(OUT_DIR, "assets");

const PHOTO_LIMIT = { 7: 136, 8: 49, 9: 49, 10: 52, 11: 49, 12: 52 };
const EXTRA_PHOTOS = { 7: new Set([140, 144, 145]) };

const CHAPTER_ACCENT = {
  7: { hue: 205, emoji: "🚊", tone: "steel" },
  8: { hue: 38, emoji: "📒", tone: "amber" },
  9: { hue: 148, emoji: "🏃", tone: "sport" },
  10: { hue: 18, emoji: "🏠", tone: "clay" },
  11: { hue: 268, emoji: "⏳", tone: "dusk" },
  12: { hue: 340, emoji: "🎵", tone: "rose" },
};

function loadSource() {
  const window = { BOOK1: [], BOOK2: [] };
  const ctx = vm.createContext({ window, console });
  const files = [
    "data_book1.js",
    "data_book2.js",
    "data_vocab_topics7_12.js",
    "data_lernwortschatz8.js",
    "data_lernwortschatz9.js",
    "data_lernwortschatz10.js",
    "data_lernwortschatz11.js",
    "data_lernwortschatz12.js",
    "data_enrichment.js",
  ];
  for (const file of files) {
    vm.runInContext(fs.readFileSync(path.join(SRC, file), "utf8"), ctx);
  }
  return window;
}

function slug(value) {
  return String(value)
    .toLocaleLowerCase("de")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
}

function parseLemma(raw) {
  const original = String(raw || "").trim();
  const noParen = original.replace(/\s*\(.*?\)\s*/g, " ").replace(/\s+/g, " ").trim();
  const [head, ...rest] = noParen.split(",");
  const tokens = head.trim().split(/\s+/);
  const articles = new Set(["der", "die", "das", "der/die"]);
  let article = "";
  let gender = "";
  let start = 0;
  if (tokens[0] && articles.has(tokens[0].toLowerCase())) {
    article = tokens[0].toLowerCase();
    start = 1;
    if (article === "der") gender = "m";
    else if (article === "die") gender = "f";
    else if (article === "das") gender = "n";
    else gender = "mf";
  }
  const lemma = tokens.slice(start).join(" ").replace(/[.…]+$/g, "").trim() || head.trim();
  const plural = rest.join(",").trim();
  const isPhrase = /[.?!]/.test(original) || lemma.split(" ").length >= 4;
  const isVerb =
    !article &&
    !isPhrase &&
    (/en$/.test(lemma.split(" ")[0]) || lemma.startsWith("sich ") || /,\s*er\s+\w+/.test(original));
  const pos = article ? "noun" : isPhrase ? "phrase" : isVerb ? "verb" : "other";
  return { original, lemma, article, gender, plural, pos };
}

function resolveImage(item, chapterNum, index) {
  if (item.img) {
    return item.img.replace(/^assets\//, "");
  }
  const sceneIndex = index + 1;
  const limit = PHOTO_LIMIT[chapterNum] || 0;
  const extra = EXTRA_PHOTOS[chapterNum];
  if (index < limit || extra?.has(sceneIndex)) {
    return `vocab-scenes/k${chapterNum}/${String(sceneIndex).padStart(2, "0")}.webp`;
  }
  return "";
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function copyFile(from, to) {
  ensureDir(path.dirname(to));
  fs.copyFileSync(from, to);
}

function copyImages() {
  const map = [
    ["assets/vocab-scenes", "vocab-scenes"],
    ["assets/chapters", "covers"],
  ];
  let copied = 0;
  for (const [fromRel, toRel] of map) {
    const fromRoot = path.join(SRC, fromRel);
    const toRoot = path.join(ASSETS_OUT, toRel);
    const walk = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const srcPath = path.join(dir, entry.name);
        const destPath = path.join(toRoot, path.relative(fromRoot, srcPath));
        if (entry.isDirectory()) walk(srcPath);
        else if (entry.name.endsWith(".webp")) {
          copyFile(srcPath, destPath);
          copied += 1;
        }
      }
    };
    if (fs.existsSync(fromRoot)) walk(fromRoot);
  }
  return copied;
}

function build() {
  const window = loadSource();
  const sourceChapters = [...window.BOOK1, ...window.BOOK2].filter(
    (chapter) => chapter.num >= 7 && chapter.num <= 12
  );

  const cards = [];
  const chapters = sourceChapters.map((chapter) => {
    const topics = [];
    const topicMap = new Map();
    chapter.vocab.forEach((item, index) => {
      const parsed = parseLemma(item.w);
      const topic = item.cat || "Weitere Wörter";
      const topicAr = item.catAr || "كلمات أخرى";
      if (!topicMap.has(topic)) {
        topicMap.set(topic, { id: `k${chapter.num}-${slug(topic)}`, de: topic, ar: topicAr, count: 0 });
        topics.push(topicMap.get(topic));
      }
      topicMap.get(topic).count += 1;
      const image = resolveImage(item, chapter.num, index);
      const id = `k${chapter.num}-${String(index + 1).padStart(3, "0")}-${slug(parsed.lemma || item.w)}`;
      cards.push({
        id,
        chapter: chapter.num,
        topic: topicMap.get(topic).id,
        w: item.w,
        lemma: parsed.lemma,
        article: parsed.article,
        gender: parsed.gender,
        plural: parsed.plural,
        pos: parsed.pos,
        d: item.d || "",
        ex: item.ex || "",
        ar: item.ar || "",
        cat: topic,
        catAr: topicAr,
        img: image,
        source: item.img ? "lernwortschatz" : image ? "scene" : "text",
      });
    });

    const visual = chapter.visual?.src
      ? chapter.visual.src.replace("assets/chapters/", "covers/")
      : `covers/chapter-${chapter.num}.webp`;

    return {
      num: chapter.num,
      title: chapter.title,
      titleAr: chapter.titleAr,
      subtitle: chapter.subtitle,
      intro: chapter.intro,
      introAr: chapter.introAr,
      badges: chapter.badges || [],
      cover: visual,
      accent: CHAPTER_ACCENT[chapter.num],
      topics,
      cardCount: chapter.vocab.length,
      imageCount: cards.filter((card) => card.chapter === chapter.num && card.img).length,
    };
  });

  const expressions = (window.READY_EXPRESSIONS || [])
    .filter((item) => item.chapter >= 7 && item.chapter <= 12)
    .map((item, index) => ({
      id: `expr-${item.chapter}-${String(index + 1).padStart(2, "0")}-${slug(item.de)}`,
      chapter: item.chapter,
      cat: item.cat,
      de: item.de,
      meaning: item.meaning,
      ar: item.ar,
      example: item.example,
    }));

  const payload = {
    version: 1,
    level: "A2.2",
    book: "Netzwerk neu A2.2",
    generatedAt: new Date().toISOString(),
    chapters,
    cards,
    expressions,
    stats: {
      cards: cards.length,
      withImage: cards.filter((card) => card.img).length,
      expressions: expressions.length,
      chapters: chapters.length,
    },
  };

  ensureDir(path.dirname(DATA_OUT));
  const body = `/* Auto-generated from deutsch-a2-learning A2.2. Do not edit by hand. */\nwindow.WORTANKER_DATA = ${JSON.stringify(payload)};\n`;
  fs.writeFileSync(DATA_OUT, body);

  const copied = copyImages();
  console.log(
    JSON.stringify(
      {
        cards: payload.stats.cards,
        withImage: payload.stats.withImage,
        expressions: payload.stats.expressions,
        imagesCopied: copied,
        dataBytes: Buffer.byteLength(body),
        chapters: chapters.map((chapter) => ({
          num: chapter.num,
          title: chapter.title,
          cards: chapter.cardCount,
          images: chapter.imageCount,
        })),
      },
      null,
      2
    )
  );
}

build();
