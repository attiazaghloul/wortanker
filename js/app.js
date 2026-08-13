(() => {
  const data = window.WORTANKER_DATA;
  const app = document.querySelector("#app");
  if (!data || !app) {
    document.body.innerHTML = '<main class="app"><h1>البيانات مش متحمّلة</h1><p class="ar">حدّث الصفحة أو تأكد إن js/data.js موجود.</p></main>';
    return;
  }

  let state = Store.rollDay(Store.load());
  let session = null;
  let lastAction = null;
  const browse = { q: "", k: "", page: 1, pageSize: 40 };
  const PAGE = 40;

  const icons = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m4 11 8-7 8 7"/><path d="M6 10.5V20h12v-9.5"/></svg>',
    layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5"/><path d="m3 16 9 5 9-5"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4V8z"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 19V9M10 19V5M16 19v-7M22 19V8"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 .6 1.7 1.7 0 0 0-.4 1V22h-4v-.1a1.7 1.7 0 0 0-.4-1 1.7 1.7 0 0 0-1-.6 1.7 1.7 0 0 0-1.9.3l-.1.1-2.8-2.8.1-.1A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-.6-1 1.7 1.7 0 0 0-1-.4H3v-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.3-1.9l-.1-.1L7 4.2l.1.1A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-.6 1.7 1.7 0 0 0 .4-1V2h4v.1a1.7 1.7 0 0 0 .4 1 1.7 1.7 0 0 0 1 .6 1.7 1.7 0 0 0 1.9-.3l.1-.1 2.8 2.8-.1.1A1.7 1.7 0 0 0 19.4 9c.2.4.4.7.6 1 .3.3.6.4 1 .4H22v4h-.1a1.7 1.7 0 0 0-1.5.6Z"/></svg>',
    speak: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 9a4 4 0 0 1 0 6"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 6l6 6-6 6"/></svg>',
  };

  const modes = [
    { id: "smart", title: "جلسة ذكية", de: "Smart Review", hint: "تكرار متباعد + استرجاع نشط" },
    { id: "flip", title: "فلاش كارد", de: "Karteikarten", hint: "اقلب الكرت وقيّم نفسك" },
    { id: "type", title: "اكتب الكلمة", de: "Aktiv schreiben", hint: "أقوى طريقة للحفظ" },
    { id: "listen", title: "اسمع وافهم", de: "Hörverstehen", hint: "تسمع الألماني وتختار المعنى" },
    { id: "article", title: "der / die / das", de: "Artikeltraining", hint: "ثبّت أداة التعريف" },
    { id: "match", title: "طابق الصورة", de: "Bilder zuordnen", hint: "صورة ↔ كلمة" },
  ];

  function $(sel, rootEl = document) {
    return rootEl.querySelector(sel);
  }
  function route() {
    return location.hash.replace(/^#/, "") || "/";
  }
  function go(path) {
    const next = path.startsWith("#") ? path : `#${path}`;
    if (location.hash === next) render();
    else location.hash = next;
  }
  function esc(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  function chapterBy(num) {
    return data.chapters.find((c) => c.num === Number(num));
  }
  function cardsFor(filter = {}) {
    return data.cards.filter((card) => {
      if (filter.chapter && card.chapter !== Number(filter.chapter)) return false;
      if (filter.topic && card.topic !== filter.topic) return false;
      if (filter.pos && card.pos !== filter.pos) return false;
      if (filter.nouns && !(card.pos === "noun" && card.article)) return false;
      if (filter.withImage && !card.img) return false;
      if (filter.q) {
        const blob = `${card.w} ${card.ar} ${card.d} ${card.lemma} ${card.cat} ${card.catAr}`.toLocaleLowerCase("de");
        if (!blob.includes(filter.q.toLocaleLowerCase("de"))) return false;
      }
      return true;
    });
  }
  function imgSrc(card) {
    return card.img ? `assets/${card.img}` : "";
  }
  function coverSrc(chapter) {
    return `assets/${chapter.cover}`;
  }
  function genderBadge(card) {
    if (!card.article) return "";
    const cls = card.gender === "m" ? "m" : card.gender === "f" ? "f" : card.gender === "n" ? "n" : "x";
    return `<span class="gender ${cls}">${esc(card.article)}</span>`;
  }
  function masteryOf(card) {
    return FSRS.mastery(Store.cardState(state, card.id));
  }
  function chapterMastery(num) {
    const list = cardsFor({ chapter: num });
    if (!list.length) return 0;
    return list.reduce((sum, card) => sum + masteryOf(card), 0) / list.length;
  }
  function counts(pool) {
    const due = Store.dueCards(state, pool);
    const fresh = Store.newCards(state, pool);
    return { due: due.length, fresh: fresh.length, total: pool.length };
  }
  function haptic(ms = 12) {
    if (state.settings.haptics && navigator.vibrate) navigator.vibrate(ms);
  }
  function speakText(text) {
    if (!state.settings.tts || !text) return;
    Speech.unlock();
    Speech.speak(text, { rate: Number(state.settings.ttsRate) || 0.92 });
  }
  function speakCard(card, extra) {
    speakText(extra || card.lemma || card.w);
  }
  function applyTheme() {
    const theme = state.settings.theme;
    const dark = theme === "dark" || (theme === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }
  function persistSettings(patch) {
    state.settings = { ...state.settings, ...patch };
    Store.save(state);
    applyTheme();
  }
  function isNewCard(card) {
    const s = Store.cardState(state, card.id);
    return s.state === "new" || s.reps === 0;
  }
  function thumb(card) {
    if (!card.img) return `<div class="thumb thumb-empty">${esc((card.lemma || "?").slice(0, 1))}</div>`;
    return `<img class="thumb" src="${esc(imgSrc(card))}" alt="" loading="lazy" decoding="async">`;
  }

  function paint(html) {
    app.innerHTML = html;
    bindGlobal();
  }

  function shell(active, body, { title = "Wortanker", subtitle = "A2.2 Wortschatz" } = {}) {
    return `
      <header class="topbar">
        <button class="brand" data-go="/" type="button">
          <div class="brand-mark"><img src="assets/icons/icon.jpg" alt=""></div>
          <div><b>${esc(title)}</b><small>${esc(subtitle)}</small></div>
        </button>
        <button class="icon-btn" data-go="/settings" aria-label="الإعدادات">${icons.gear}</button>
      </header>
      ${body}
      <nav class="bottom-nav" aria-label="التنقل">
        ${navBtn("/", "الرئيسية", icons.home, active === "home")}
        ${navBtn("/chapters", "الدروس", icons.layers, active === "chapters")}
        ${navBtn("/study", "جلسة", icons.play, active === "study")}
        ${navBtn("/browse", "الكلمات", icons.search, active === "browse")}
        ${navBtn("/progress", "تقدمك", icons.chart, active === "progress")}
      </nav>
    `;
  }
  function navBtn(path, label, icon, on) {
    return `<button type="button" data-go="${path}" ${on ? 'aria-current="page"' : ""}>${icon}<span>${label}</span></button>`;
  }

  function renderOnboarding() {
    const pages = [
      { title: "ثبّت الكلمة، متتفرّجش عليها بس.", ar: "الحفظ الحقيقي بيحصل لما تسترجع الكلمة بنفسك، مش لما تقرأها.", de: "Active recall schlägt passives Lesen." },
      { title: "التكرار المتباعد بيجيب الكلمة في وقتها.", ar: "الخوارزمية بتعيد الكلمة الصعبة بدري، والسهلة بعد أيام.", de: "FSRS statt stumpfem Wiederholen." },
      { title: "صورة + صوت + جملة + عربي.", ar: "كل كرت من دروس Netzwerk neu A2.2، بنفس الصور والشرح.", de: "Dual Coding: Bild, Klang, Kontext." },
    ];
    const i = Number(sessionStorage.getItem("wa-onboard") || 0);
    const page = pages[i] || pages[0];
    paint(`
      <section class="onboard">
        <div class="hero-kicker">Wortanker · A2.2</div>
        <h1>${esc(page.title)}</h1>
        <p class="ar">${esc(page.ar)}</p>
        <p class="muted de">${esc(page.de)}</p>
        <div class="dots">${pages.map((_, idx) => `<i class="${idx === i ? "on" : ""}"></i>`).join("")}</div>
        <div class="actions">
          <button class="btn btn-primary btn-wide" id="onNext">${i === pages.length - 1 ? "يلا نبدأ من الدرس 7" : "التالي"}</button>
          ${i > 0 ? `<button class="btn btn-ghost btn-wide" id="onBack">رجوع</button>` : ""}
        </div>
      </section>
    `);
    $("#onNext").onclick = () => {
      if (i < pages.length - 1) {
        sessionStorage.setItem("wa-onboard", String(i + 1));
        renderOnboarding();
        return;
      }
      state.onboarded = true;
      Store.save(state);
      go("/");
    };
    const back = $("#onBack");
    if (back) {
      back.onclick = () => {
        sessionStorage.setItem("wa-onboard", String(Math.max(0, i - 1)));
        renderOnboarding();
      };
    }
  }

  function renderHome() {
    const all = data.cards;
    const c = counts(all);
    const today = state.stats.reviewsToday;
    const goal = state.settings.dailyGoal;
    const newLeft = Math.max(0, Math.min(c.fresh, state.settings.newPerDay - state.stats.newToday));
    paint(shell(
      "home",
      `
      <section class="hero">
        <div class="hero-kicker">Netzwerk neu A2.2 · ${data.stats.cards} Wörter</div>
        <h1>${c.due ? "عندك مراجعة دلوقتي." : "جلسة النهاردة مستنياك."}</h1>
        <p class="ar">راجع اللي استحق، واتعلّم كلمات جديدة من غير زحمة.</p>
        <div class="stat-row">
          <div class="stat"><b>${c.due}</b><span>مستحق دلوقتي</span></div>
          <div class="stat"><b>${newLeft}</b><span>جديد متاح</span></div>
          <div class="stat"><b>${state.stats.streak}</b><span>أيام متتالية</span></div>
        </div>
        <div class="progress-bar" style="margin-top:16px"><i style="--p:${Math.min(100, (today / Math.max(1, goal)) * 100)}%"></i></div>
        <p class="muted" style="margin:8px 0 0">${today} / ${goal} مراجعة اليوم</p>
        <div class="actions">
          <button class="btn btn-primary" data-start="smart">ابدأ الجلسة الذكية</button>
          <button class="btn btn-ghost" data-go="/chapters">اختار درس</button>
        </div>
      </section>
      <div class="section-head"><div><h2>الدروس</h2><p class="ar">ستة فصول A2.2</p></div><button class="btn btn-ghost" data-go="/chapters">الكل</button></div>
      <div class="chapter-grid">${data.chapters.map(chapterCard).join("")}</div>
      <div class="section-head"><div><h2>طرق الحفظ</h2><p class="ar">اختار الصعوبة المناسبة</p></div></div>
      <div class="mode-grid">
        ${modes.map((mode) => `
          <button class="mode-card" data-start="${mode.id}">
            <b>${esc(mode.title)}</b>
            <span>${esc(mode.hint)}</span>
          </button>
        `).join("")}
      </div>
    `,
      { title: "Wortanker", subtitle: "ثبّت كلمات A2.2" }
    ));
  }

  function chapterCard(chapter) {
    const mastery = Math.round(chapterMastery(chapter.num) * 100);
    return `
      <button class="chapter-card" data-go="/chapter/${chapter.num}">
        <img src="${esc(coverSrc(chapter))}" alt="" loading="lazy" decoding="async">
        <div>
          <span class="num">Kapitel ${chapter.num} · ${mastery}%</span>
          <h3>${esc(chapter.title)}</h3>
          <p>${esc(chapter.titleAr)}</p>
        </div>
      </button>
    `;
  }

  function renderChapters() {
    paint(shell(
      "chapters",
      `
      <div class="section-head"><div><h2>دروس A2.2</h2><p class="ar">Netzwerk neu · الفصل 7 إلى 12</p></div></div>
      <div class="chapter-grid">${data.chapters.map(chapterCard).join("")}</div>
      <div class="section-head"><div><h2>تعابير جاهزة</h2><p class="ar">${data.expressions.length} جملة من الدروس</p></div></div>
      <div class="panel expr-preview">
        ${data.expressions.slice(0, 4).map((item) => `
          <div class="expr-row">
            <div><strong class="de">${esc(item.de)}</strong><em>${esc(item.ar)}</em></div>
            <button class="icon-btn" data-speak="${esc(item.de)}" aria-label="اسمع">${icons.speak}</button>
          </div>`).join("")}
        <button class="btn btn-ghost btn-wide" data-go="/expressions">عرض كل التعابير</button>
      </div>
    `,
      { title: "الدروس", subtitle: "Kapitel 7–12" }
    ));
  }

  function renderChapter(num) {
    const chapter = chapterBy(num);
    if (!chapter) return go("/chapters");
    const pool = cardsFor({ chapter: num });
    const c = counts(pool);
    paint(shell(
      "chapters",
      `
      <section class="hero chapter-hero">
        <div class="study-visual cover-wide">
          <img src="${esc(coverSrc(chapter))}" alt="">
        </div>
        <div class="study-body">
          <div class="hero-kicker">Kapitel ${chapter.num}</div>
          <h2 class="lemma chapter-title">${esc(chapter.title)}</h2>
          <p class="ar prompt-ar chapter-ar">${esc(chapter.titleAr)}</p>
          <p class="intro-de de">${esc(chapter.intro)}</p>
          <p class="ar muted">${esc(chapter.introAr)}</p>
          <div class="chips">${chapter.badges.map((b) => `<span class="chip">${esc(b)}</span>`).join("")}</div>
          <div class="stat-row">
            <div class="stat"><b>${pool.length}</b><span>كلمة</span></div>
            <div class="stat"><b>${c.due}</b><span>مستحق</span></div>
            <div class="stat"><b>${Math.round(chapterMastery(num) * 100)}%</b><span>إتقان</span></div>
          </div>
          <div class="actions">
            <button class="btn btn-primary" data-start="smart" data-chapter="${num}">ادرس الفصل</button>
            <button class="btn btn-ghost" data-start="type" data-chapter="${num}">اكتب الكلمات</button>
            <button class="btn btn-ghost" data-go="/browse?k=${num}">عرض الكلمات</button>
          </div>
        </div>
      </section>
      <div class="section-head"><div><h2>الموضوعات</h2><p class="ar">${chapter.topics.length} مجموعة</p></div></div>
      <div class="topic-grid">
        ${chapter.topics.map((topic) => `
          <button class="topic-card" data-start="smart" data-chapter="${num}" data-topic="${esc(topic.id)}">
            <b>${esc(topic.de)}</b>
            <span>${esc(topic.ar)} · ${topic.count} كلمة</span>
          </button>`).join("")}
      </div>
    `,
      { title: `Kapitel ${chapter.num}`, subtitle: chapter.title }
    ));
  }

  function renderBrowse() {
    const params = new URLSearchParams(route().split("?")[1] || "");
    if (params.has("k") && !browse.touched) browse.k = params.get("k") || "";
    const list = cardsFor({ q: browse.q, chapter: browse.k });
    const shown = list.slice(0, browse.page * browse.pageSize);
    paint(shell(
      "browse",
      `
      <label class="search-wrap">
        <span class="sr-only">بحث</span>
        <input class="search" id="search" type="search" placeholder="دور بالألماني أو بالعربي…" value="${esc(browse.q)}" dir="auto" autocomplete="off">
      </label>
      <div class="chips filter-chips">
        <button class="chip ${browse.k === "" ? "is-on" : ""}" data-filter="">الكل</button>
        ${data.chapters.map((c) => `<button class="chip ${String(browse.k) === String(c.num) ? "is-on" : ""}" data-filter="${c.num}">K${c.num}</button>`).join("")}
      </div>
      <p class="muted result-count">${list.length} كلمة</p>
      ${shown.length ? shown.map((card) => `
        <button class="word-row" data-go="/word/${encodeURIComponent(card.id)}">
          ${thumb(card)}
          <div><strong>${esc(card.w)}</strong><em>${esc(card.ar)}</em></div>
          ${genderBadge(card)}
        </button>`).join("") : `<div class="empty-card"><b>مفيش نتيجة</b><p class="ar">جرّب كلمة تانية أو امسح الفلتر.</p></div>`}
      ${shown.length < list.length ? `<button class="btn btn-ghost btn-wide" id="moreBtn">عرض المزيد (${list.length - shown.length})</button>` : ""}
    `,
      { title: "الكلمات", subtitle: `${data.stats.cards} Karte` }
    ));
    const input = $("#search");
    if (browse.focusSearch) {
      input.focus();
      const end = input.value.length;
      input.setSelectionRange(end, end);
      browse.focusSearch = false;
    }
    let timer = 0;
    input.addEventListener("input", () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        browse.q = input.value.trim();
        browse.page = 1;
        browse.touched = true;
        browse.focusSearch = true;
        renderBrowse();
      }, 180);
    });
    app.querySelectorAll("[data-filter]").forEach((btn) => {
      btn.onclick = () => {
        browse.k = btn.dataset.filter;
        browse.page = 1;
        browse.touched = true;
        renderBrowse();
      };
    });
    const more = $("#moreBtn");
    if (more) more.onclick = () => {
      browse.page += 1;
      renderBrowse();
    };
  }

  function renderWord(rawId) {
    const id = decodeURIComponent(rawId || "");
    const card = data.cards.find((item) => item.id === id);
    if (!card) return go("/browse");
    const s = Store.cardState(state, card.id);
    const chapter = chapterBy(card.chapter);
    paint(shell(
      "browse",
      `
      <section class="study-card">
        <div class="study-visual">
          ${card.img ? `<img src="${esc(imgSrc(card))}" alt="">` : `<div class="fallback">${esc((card.lemma || "?").slice(0, 1).toUpperCase())}</div>`}
          <button class="speak-fab" data-speak="${esc(card.lemma || card.w)}" aria-label="اسمع">${icons.speak}</button>
        </div>
        <div class="study-body">
          <div class="chips">${genderBadge(card)}<span class="chip">${esc(card.cat)}</span><span class="chip">K${card.chapter}</span></div>
          <h1 class="lemma">${esc(card.w)}</h1>
          <p class="ar prompt-ar">${esc(card.ar)}</p>
          <p class="def">${esc(card.d)}</p>
          ${card.ex ? `<p class="ex">„${esc(card.ex)}“</p>` : ""}
          <p class="muted">مراجعات: ${s.reps} · الفترة الجاية: ${s.interval || 0} يوم</p>
          <div class="actions">
            <button class="btn btn-primary" data-start="flip" data-word="${esc(card.id)}">راجع الكرت ده</button>
            <button class="btn btn-ghost" data-go="/chapter/${card.chapter}">${esc(chapter.title)}</button>
          </div>
        </div>
      </section>
    `,
      { title: card.lemma, subtitle: card.ar }
    ));
  }

  function renderExpressions() {
    paint(shell(
      "chapters",
      `
      <div class="section-head"><div><h2>تعابير الدروس</h2><p class="ar">جمل جاهزة تتقالي في الامتحان والحياة</p></div></div>
      ${data.expressions.map((item) => `
        <article class="panel expr-card">
          <div class="expr-top">
            <div class="chips"><span class="chip">K${item.chapter}</span><span class="chip">${esc(item.cat)}</span></div>
            <button class="icon-btn" data-speak="${esc(item.de)}" aria-label="اسمع">${icons.speak}</button>
          </div>
          <h3 class="lemma expr-de">${esc(item.de)}</h3>
          <p class="ar">${esc(item.ar)}</p>
          <p class="def">${esc(item.meaning)}</p>
          <p class="ex">„${esc(item.example)}“</p>
        </article>`).join("")}
    `,
      { title: "Redemittel", subtitle: `${data.expressions.length} Wendungen` }
    ));
  }

  function renderProgress() {
    const all = data.cards;
    const learned = all.filter((card) => Store.cardState(state, card.id).reps > 0).length;
    const mastered = all.filter((card) => masteryOf(card) >= 0.72).length;
    const due = Store.dueCards(state, all).length;
    const days = [];
    for (let i = 13; i >= 0; i -= 1) {
      const key = Store.dayKey(new Date(Date.now() - i * 86400000));
      const n = state.stats.studiedDays[key] || 0;
      days.push({ key, n: n === 0 ? 0 : n < 8 ? 1 : n < 20 ? 2 : 3 });
    }
    paint(shell(
      "progress",
      `
      <section class="hero">
        <div class="hero-kicker">Fortschritt</div>
        <h1>${Math.round((learned / all.length) * 100)}%</h1>
        <p class="ar">نسبة الكلمات اللي لمستها مرة واحدة على الأقل.</p>
        <div class="stat-row">
          <div class="stat"><b>${learned}</b><span>اتراجعت</span></div>
          <div class="stat"><b>${mastered}</b><span>ثابتة نسبيًا</span></div>
          <div class="stat"><b>${due}</b><span>مستحق دلوقتي</span></div>
        </div>
        ${learned === 0 ? `<div class="actions"><button class="btn btn-primary" data-start="smart">ابدأ أول جلسة</button></div>` : ""}
      </section>
      <div class="section-head"><div><h2>آخر أسبوعين</h2><p class="ar">خريطة الالتزام</p></div></div>
      <div class="panel"><div class="heatmap">${days.map((d) => `<i class="heat" data-n="${d.n}" title="${d.key}"></i>`).join("")}</div></div>
      <div class="section-head"><div><h2>حسب الفصل</h2></div></div>
      ${data.chapters.map((chapter) => {
        const p = Math.round(chapterMastery(chapter.num) * 100);
        return `<button class="panel chapter-progress" data-go="/chapter/${chapter.num}">
          <b class="de">${esc(chapter.title)}</b>
          <span class="ar" style="display:block">${esc(chapter.titleAr)} · ${p}%</span>
          <div class="progress-bar"><i style="--p:${p}%"></i></div>
        </button>`;
      }).join("")}
    `,
      { title: "تقدمك", subtitle: `${learned} / ${all.length}` }
    ));
  }

  function renderSettings() {
    const s = state.settings;
    paint(shell(
      "home",
      `
      <div class="section-head"><div><h2>الإعدادات</h2><p class="ar">ظبّط الجلسة على مزاجك</p></div></div>
      <div class="panel">
        ${settingRow("كلمات جديدة في اليوم", "newPerDay", s.newPerDay, [8, 12, 15, 20, 30])}
        ${settingRow("حد المراجعة", "maxReviews", s.maxReviews, [20, 40, 60, 80, 120])}
        ${settingRow("طول الجلسة", "sessionSize", s.sessionSize, [10, 15, 20, 25, 30])}
        ${settingRow("هدف اليوم", "dailyGoal", s.dailyGoal, [10, 15, 20, 30, 40])}
        ${settingRow("الشرح العربي", "arabic", s.arabic, ["always", "reveal", "off"], { always: "دايمًا", reveal: "بعد الإجابة", off: "إخفاء" })}
        ${settingRow("المظهر", "theme", s.theme, ["auto", "light", "dark"], { auto: "تلقائي", light: "فاتح", dark: "غامق" })}
        ${settingRow("النطق", "tts", s.tts, ["true", "false"], { true: "تشغيل", false: "إيقاف" })}
        ${settingRow("الاهتزاز", "haptics", s.haptics, ["true", "false"], { true: "تشغيل", false: "إيقاف" })}
      </div>
      <div class="actions wrap-actions">
        <button class="btn btn-ghost" id="exportBtn">تصدير التقدم</button>
        <button class="btn btn-ghost" id="importBtn">استيراد</button>
        <button class="btn btn-clay" id="resetBtn">تصفير التقدم</button>
      </div>
      <input id="importFile" type="file" accept="application/json" hidden>
    `,
      { title: "إعدادات", subtitle: "Wortanker" }
    ));
    app.querySelectorAll("[data-setting]").forEach((select) => {
      select.onchange = () => {
        const key = select.dataset.setting;
        let value = select.value;
        if (value === "true" || value === "false") value = value === "true";
        else if (!Number.isNaN(Number(value)) && !["arabic", "theme"].includes(key)) value = Number(value);
        persistSettings({ [key]: value });
      };
    });
    $("#exportBtn").onclick = () => {
      const blob = new Blob([Store.exportState(state)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `wortanker-${Store.dayKey()}.json`;
      a.click();
    };
    $("#importBtn").onclick = () => $("#importFile").click();
    $("#importFile").onchange = async (event) => {
      const file = event.target.files?.[0];
      if (!file) return;
      try {
        state = Store.importState(await file.text());
        render();
      } catch {
        alert("الملف مش صالح.");
      }
    };
    $("#resetBtn").onclick = () => {
      if (confirm("هتمسح كل التقدم. متأكد؟")) {
        state = Store.reset();
        session = null;
        render();
      }
    };
  }

  function settingRow(label, key, value, options, labels = {}) {
    return `<label class="settings-row"><div><b>${esc(label)}</b></div>
      <select data-setting="${key}">${options
        .map((opt) => `<option value="${opt}" ${String(opt) === String(value) ? "selected" : ""}>${esc(labels[opt] ?? opt)}</option>`)
        .join("")}</select></label>`;
  }

  function pickQueue({ mode = "smart", chapter, topic, wordId } = {}) {
    if (wordId) {
      const card = data.cards.find((item) => item.id === wordId);
      return card ? [card] : [];
    }
    const pool = cardsFor({
      chapter,
      topic,
      nouns: mode === "article",
      withImage: mode === "match",
    });
    const due = Store.dueCards(state, pool).slice(0, state.settings.maxReviews);
    const remainingNew = Math.max(0, state.settings.newPerDay - state.stats.newToday);
    const fresh = Store.newCards(state, pool).slice(0, remainingNew);
    let queue = [...due, ...fresh];
    if (!queue.length) queue = Learn.shuffle(pool).slice(0, state.settings.sessionSize);
    if (mode === "match") queue = queue.filter((card) => card.img);
    return Learn.shuffle(queue).slice(0, state.settings.sessionSize);
  }

  function startSession(opts) {
    const mode = opts.mode || "smart";
    const queue = pickQueue(opts);
    session = {
      mode,
      chapter: opts.chapter || "",
      topic: opts.topic || "",
      queue,
      i: 0,
      revealed: false,
      preview: true,
      hint: false,
      correct: 0,
      seen: 0,
      startedAt: Date.now(),
      phase: queue.length ? "card" : "empty",
      matchPairs: null,
      matchSel: null,
      listenOptions: null,
      locked: false,
    };
    if (mode === "match") prepareMatch();
    go("/study/live");
  }

  function prepareMatch() {
    const pool = session.queue.filter((card) => card.img).slice(0, 6);
    session.matchPairs = {
      images: Learn.shuffle(pool),
      words: Learn.shuffle(pool),
      done: new Set(),
    };
    if (pool.length < 2) session.phase = "empty";
  }

  function currentCard() {
    return session?.queue[session.i];
  }

  function effectiveMode(card) {
    if (session.mode !== "smart") return session.mode;
    const s = Store.cardState(state, card.id);
    if (s.state === "new" || s.reps === 0) return "type";
    if (s.interval >= 7) return ["type", "listen", "flip"][session.i % 3];
    return ["flip", "type", "listen"][session.i % 3];
  }

  function renderStudyChooser() {
    const parts = route().split("/").filter(Boolean);
    const preset = parts[1] && parts[1] !== "live" ? parts[1] : "smart";
    const label = modes.find((m) => m.id === preset)?.title || "الجلسة";
    paint(shell(
      "study",
      `
      <section class="hero">
        <div class="hero-kicker">Session</div>
        <h1>اختار شكل الجلسة.</h1>
        <p class="ar">الجلسة الذكية بتمزج المراجعة والمستجد، وبتصعّب بالتدريج.</p>
        <div class="actions">
          <button class="btn btn-primary" data-start="${esc(preset)}">ابدأ ${esc(label)}</button>
        </div>
      </section>
      <div class="mode-grid" style="margin-top:16px">
        ${modes.map((mode) => `
          <button class="mode-card" data-start="${mode.id}">
            <b>${esc(mode.title)}</b>
            <span>${esc(mode.de)} · ${esc(mode.hint)}</span>
          </button>`).join("")}
      </div>
    `,
      { title: "جلسة", subtitle: "Active Recall" }
    ));
  }

  function renderStudyLive() {
    if (!session) return renderStudyChooser();
    if (session.phase === "done") return renderDone();
    if (session.phase === "empty" || !session.queue.length) {
      paint(shell(
        "study",
        `<section class="done-screen empty-card">
          <h2>مفيش كروت مناسبة</h2>
          <p class="ar">الوضع ده محتاج كروت جاهزة. ابدأ من درس أو غيّر طريقة التدريب.</p>
          <div class="actions" style="justify-content:center">
            <button class="btn btn-primary" data-go="/chapters">افتح الدروس</button>
            <button class="btn btn-ghost" data-start="smart">جلسة ذكية</button>
          </div>
        </section>`
      ));
      return;
    }
    if (session.mode === "match") return renderMatch();

    const card = currentCard();
    if (!card) {
      session.phase = "done";
      return renderDone();
    }
    const mode = effectiveMode(card);
    const chapter = chapterBy(card.chapter);
    const showArabic = state.settings.arabic === "always" || (state.settings.arabic === "reveal" && session.revealed);
    const showPreview = session.preview && isNewCard(card) && session.mode !== "listen";
    const pct = Math.round((session.i / session.queue.length) * 100);

    let body = "";
    if (showPreview) body = previewBody(card, showArabic);
    else if (mode === "flip") body = flipBody(card, showArabic);
    else if (mode === "type") body = typeBody(card, showArabic);
    else if (mode === "listen") body = listenBody(card);
    else if (mode === "article") body = articleBody(card, showArabic);
    else body = flipBody(card, showArabic);

    const hideImage = mode === "listen" && !session.revealed && !showPreview;
    paint(`
      <div class="study-shell">
        <div class="study-meta">
          <button class="icon-btn" data-go="${session.chapter ? `/chapter/${session.chapter}` : "/study"}" aria-label="رجوع">${icons.back}</button>
          <span>${esc(chapter.title)} · ${session.i + 1} / ${session.queue.length}</span>
          ${mode === "listen" && !session.revealed && !showPreview
            ? `<button class="icon-btn" data-replay="1" aria-label="أعد السماع">${icons.speak}</button>`
            : `<button class="icon-btn" data-speak="${esc(card.lemma || card.w)}" aria-label="اسمع">${icons.speak}</button>`}
        </div>
        <div class="session-bar"><i style="--p:${pct}%"></i></div>
        <article class="study-card" style="--accent:hsl(${chapter.accent.hue} 40% 30%)">
          <div class="study-visual ${hideImage ? "is-hidden" : ""}">
            ${hideImage
              ? `<div class="listen-visual"><button class="listen-play" data-replay="1">${icons.speak}<span>اسمع تاني</span></button></div>`
              : card.img
                ? `<img src="${esc(imgSrc(card))}" alt="">`
                : `<div class="fallback">${esc((card.lemma || "?").slice(0, 1).toUpperCase())}</div>`}
            ${hideImage ? "" : `<button class="speak-fab" data-speak="${esc(card.lemma || card.w)}" aria-label="اسمع">${icons.speak}</button>`}
          </div>
          ${body}
        </article>
        ${lastAction ? `<button class="btn btn-ghost btn-wide undo-btn" id="undoBtn">تراجع عن آخر تقييم</button>` : ""}
      </div>
      <nav class="bottom-nav" aria-label="التنقل">
        ${navBtn("/", "الرئيسية", icons.home, false)}
        ${navBtn("/chapters", "الدروس", icons.layers, false)}
        ${navBtn("/study", "جلسة", icons.play, true)}
        ${navBtn("/browse", "الكلمات", icons.search, false)}
        ${navBtn("/progress", "تقدمك", icons.chart, false)}
      </nav>
    `);

    if (mode === "listen" && !session.revealed && !showPreview) speakCard(card);
    bindStudy(card, mode);
    const undo = $("#undoBtn");
    if (undo) undo.onclick = undoLast;
  }

  function previewBody(card, showArabic) {
    return `<div class="study-body">
      <p class="badge-learn">كلمة جديدة · اسمعها واتفرج كويس</p>
      <div class="chips">${genderBadge(card)}<span class="chip">${esc(card.catAr || card.cat)}</span></div>
      <h2 class="lemma">${esc(card.w)}</h2>
      ${showArabic ? `<p class="ar prompt-ar">${esc(card.ar)}</p>` : ""}
      <p class="def">${esc(card.d)}</p>
      ${card.ex ? `<p class="ex">„${esc(card.ex)}“</p>` : ""}
      <div class="actions"><button class="btn btn-primary btn-wide" id="readyBtn">جاهز أختبرها</button></div>
    </div>`;
  }

  function flipBody(card, showArabic) {
    if (!session.revealed) {
      return `<div class="study-body">
        <p class="muted">إيه الكلمة الألماني؟</p>
        ${showArabic ? `<p class="ar prompt-ar">${esc(card.ar)}</p>` : `<p class="def">${esc(card.d)}</p>`}
        <div class="actions"><button class="btn btn-primary btn-wide" id="revealBtn">اقلب الكرت</button></div>
      </div>`;
    }
    return revealBlock(card, showArabic, true);
  }

  function typeBody(card, showArabic) {
    return `<div class="study-body">
        <p class="muted">اكتب الكلمة بالألماني</p>
        ${showArabic ? `<p class="ar prompt-ar">${esc(card.ar)}</p>` : `<p class="def">${esc(card.d)}</p>`}
        ${session.hint ? `<p class="hint-line">أول حرف: <b class="de">${esc(Learn.firstHint(card))}</b></p>` : ""}
        ${session.revealed ? `<h2 class="lemma">${esc(card.w)}</h2>` : ""}
      </div>
      ${session.revealed ? revealBlock(card, showArabic, session.lastResult !== "good", session.lastResult) : `
        <div class="type-row">
          <input id="typeInput" class="type-input" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="z. B. der Verkehr" dir="ltr">
          <button class="btn btn-primary" id="checkBtn">تم</button>
        </div>
        <button class="btn btn-ghost btn-wide" id="hintBtn">تلميح بالحرف الأول</button>`}`;
  }

  function listenBody(card) {
    if (!session.listenOptions || session.listenOptions.for !== card.id) {
      const pool = data.cards.filter((item) => item.chapter === card.chapter && item.ar);
      session.listenOptions = {
        for: card.id,
        items: Learn.shuffle([card, ...Learn.sample(pool, 3, card.id)]),
      };
    }
    if (session.revealed) return revealBlock(card, true, false, session.lastResult);
    return `<div class="study-body"><p class="ar prompt-ar">اسمع واختار المعنى</p></div>
      <div class="choices">
        ${session.listenOptions.items.map((opt) => `<button class="choice" data-choice="${opt.id}">${esc(opt.ar || opt.d)}</button>`).join("")}
      </div>`;
  }

  function articleBody(card, showArabic) {
    if (session.revealed) return revealBlock(card, showArabic, false, session.lastResult);
    return `<div class="study-body">
      <p class="muted">اختار أداة التعريف</p>
      <h2 class="lemma">${esc(card.lemma)}</h2>
      ${showArabic ? `<p class="ar">${esc(card.ar)}</p>` : ""}
    </div>
    <div class="choices article-choices">
      <button class="choice" data-article="der">der</button>
      <button class="choice" data-article="die">die</button>
      <button class="choice" data-article="das">das</button>
    </div>`;
  }

  function revealBlock(card, showArabic, withGrades, result) {
    const banner = result === "good"
      ? `<div class="feedback is-good">صح. ثبّتّها.</div>`
      : result === "again"
        ? `<div class="feedback is-bad">لسة. شوف الكلمة كويس.</div>`
        : "";
    return `
      ${banner}
      <div class="reveal">
        <div class="chips">${genderBadge(card)}<span class="chip">${esc(card.catAr || card.cat)}</span></div>
        <h2 class="lemma">${esc(card.w)}</h2>
        ${showArabic || true ? `<p class="ar prompt-ar tight">${esc(card.ar)}</p>` : ""}
        <p class="def">${esc(card.d)}</p>
        ${card.ex ? `<p class="ex">„${esc(card.ex)}“</p>` : ""}
      </div>
      ${withGrades ? `<div class="grade-row">
          <button class="grade again" data-grade="again">تاني<small>Again</small></button>
          <button class="grade hard" data-grade="hard">صعب<small>Hard</small></button>
          <button class="grade good" data-grade="good">كويس<small>Good</small></button>
          <button class="grade easy" data-grade="easy">سهل<small>Easy</small></button>
        </div>` : `<div class="actions pad-side"><button class="btn btn-primary btn-wide" id="nextBtn">التالي</button></div>`}
    `;
  }

  function bindStudy(card, mode) {
    const ready = $("#readyBtn");
    if (ready) ready.onclick = () => {
      session.preview = false;
      session.revealed = false;
      speakCard(card);
      renderStudyLive();
    };
    const revealBtn = $("#revealBtn");
    if (revealBtn) revealBtn.onclick = () => {
      session.revealed = true;
      speakCard(card);
      renderStudyLive();
    };
    const hintBtn = $("#hintBtn");
    if (hintBtn) hintBtn.onclick = () => {
      session.hint = true;
      renderStudyLive();
    };
    const input = $("#typeInput");
    const check = $("#checkBtn");
    const submitType = () => {
      if (session.locked) return;
      const ok = Learn.isCorrectType(card, input.value);
      session.revealed = true;
      session.lastResult = ok ? "good" : "again";
      if (ok) session.correct += 1;
      haptic(ok ? 10 : 30);
      if (ok) {
        session.locked = true;
        renderStudyLive();
        window.setTimeout(() => {
          session.locked = false;
          gradeCurrent(card, "good");
        }, 650);
      } else {
        renderStudyLive();
      }
    };
    if (check) check.onclick = submitType;
    if (input) {
      input.focus();
      input.onkeydown = (event) => {
        if (event.key === "Enter") submitType();
      };
    }
    app.querySelectorAll("[data-choice]").forEach((btn) => {
      btn.onclick = () => {
        if (session.locked) return;
        const ok = btn.dataset.choice === card.id;
        app.querySelectorAll("[data-choice]").forEach((item) => {
          if (item.dataset.choice === card.id) item.classList.add("is-right");
          if (item === btn && !ok) item.classList.add("is-wrong");
          item.disabled = true;
        });
        session.lastResult = ok ? "good" : "again";
        if (ok) session.correct += 1;
        haptic(ok ? 10 : 30);
        window.setTimeout(() => {
          session.revealed = true;
          gradeCurrent(card, ok ? "good" : "again");
        }, ok ? 420 : 850);
      };
    });
    app.querySelectorAll("[data-article]").forEach((btn) => {
      btn.onclick = () => {
        if (session.locked) return;
        const ok = Learn.articleMatches(card, btn.dataset.article);
        app.querySelectorAll("[data-article]").forEach((item) => {
          if (Learn.articleMatches(card, item.dataset.article)) item.classList.add("is-right");
          if (item === btn && !ok) item.classList.add("is-wrong");
          item.disabled = true;
        });
        session.lastResult = ok ? "good" : "again";
        if (ok) session.correct += 1;
        haptic(ok ? 10 : 30);
        window.setTimeout(() => {
          session.revealed = true;
          gradeCurrent(card, ok ? "good" : "again");
        }, ok ? 420 : 850);
      };
    });
    app.querySelectorAll("[data-grade]").forEach((btn) => {
      btn.onclick = () => gradeCurrent(card, btn.dataset.grade);
    });
    const nextBtn = $("#nextBtn");
    if (nextBtn) nextBtn.onclick = () => gradeCurrent(card, session.lastResult === "again" ? "again" : "good");
    app.querySelectorAll("[data-replay]").forEach((btn) => {
      btn.onclick = (event) => {
        event.stopPropagation();
        speakCard(card);
      };
    });
  }

  function gradeCurrent(card, grade) {
    if (!session || session.locked || !card) return;
    session.locked = true;
    lastAction = {
      cardId: card.id,
      prevCard: state.cards[card.id] ? { ...state.cards[card.id] } : null,
      stats: JSON.parse(JSON.stringify(state.stats)),
      i: session.i,
      queueLen: session.queue.length,
      seen: session.seen,
      correct: session.correct,
    };
    const result = Store.applyReview(state, card.id, grade, { chapter: card.chapter, mode: session.mode });
    state = result.state;
    session.seen += 1;
    if (grade === "again") session.queue.push(card);
    session.i += 1;
    session.revealed = false;
    session.preview = true;
    session.hint = false;
    session.lastResult = null;
    session.listenOptions = null;
    session.locked = false;
    if (session.i >= session.queue.length) session.phase = "done";
    renderStudyLive();
  }

  function undoLast() {
    if (!lastAction || !session) return;
    if (lastAction.prevCard) state.cards[lastAction.cardId] = lastAction.prevCard;
    else delete state.cards[lastAction.cardId];
    state.stats = lastAction.stats;
    Store.save(state);
    session.i = lastAction.i;
    session.seen = lastAction.seen;
    session.correct = lastAction.correct;
    if (session.queue.length > lastAction.queueLen) session.queue.pop();
    session.phase = "card";
    session.revealed = false;
    session.locked = false;
    lastAction = null;
    renderStudyLive();
  }

  function renderMatch() {
    const { images, words, done } = session.matchPairs;
    if (!images.length) {
      session.phase = "empty";
      return renderStudyLive();
    }
    if (done.size === images.length) {
      images.forEach((card) => {
        Store.applyReview(state, card.id, "good", { mode: "match", chapter: card.chapter });
      });
      state = Store.load();
      session.phase = "done";
      session.correct = images.length;
      session.seen = images.length;
      return renderDone();
    }
    paint(`
      <div class="study-shell">
        <div class="study-meta">
          <button class="icon-btn" data-go="/study" aria-label="رجوع">${icons.back}</button>
          <span>طابق الصورة بالكلمة</span>
          <span>${done.size}/${images.length}</span>
        </div>
        <p class="ar match-help">اختار صورة، وبعدين الكلمة اللي تناسبها.</p>
        <div class="match-board">
          <div class="match-images">
            ${images.map((card) => `
              <button class="match-item img ${session.matchSel === card.id ? "sel" : ""} ${done.has(card.id) ? "ok" : ""}" data-match="${card.id}" ${done.has(card.id) ? "disabled" : ""}>
                <img src="${esc(imgSrc(card))}" alt="">
              </button>`).join("")}
          </div>
          <div class="match-words">
            ${words.map((card) => `
              <button class="match-item word ${done.has(card.id) ? "ok" : ""}" data-word="${card.id}" ${done.has(card.id) ? "disabled" : ""}>
                ${esc(card.w)}
              </button>`).join("")}
          </div>
        </div>
      </div>
      <nav class="bottom-nav" aria-label="التنقل">
        ${navBtn("/", "الرئيسية", icons.home, false)}
        ${navBtn("/chapters", "الدروس", icons.layers, false)}
        ${navBtn("/study", "جلسة", icons.play, true)}
        ${navBtn("/browse", "الكلمات", icons.search, false)}
        ${navBtn("/progress", "تقدمك", icons.chart, false)}
      </nav>
    `);
    app.querySelectorAll("[data-match]").forEach((btn) => {
      btn.onclick = () => {
        session.matchSel = btn.dataset.match;
        renderMatch();
      };
    });
    app.querySelectorAll("[data-word]").forEach((btn) => {
      btn.onclick = () => {
        if (!session.matchSel) return;
        if (session.matchSel === btn.dataset.word) {
          session.matchPairs.done.add(btn.dataset.word);
          session.matchSel = null;
          haptic(10);
        } else {
          haptic(35);
          session.matchSel = null;
        }
        renderMatch();
      };
    });
  }

  function renderDone() {
    const minutes = Math.max(1, Math.round((Date.now() - session.startedAt) / 60000));
    const seen = session.seen || session.queue.length;
    paint(shell(
      "study",
      `
      <section class="done-screen hero">
        <div class="hero-kicker">جلسة خلصت</div>
        <h2>ثبّتّ ${seen} كلمة.</h2>
        <p class="ar">الخوارزمية هترجع الكلمات الصعبة بدري، والسهلة بعدين.</p>
        <div class="stat-row">
          <div class="stat"><b>${seen}</b><span>كروت</span></div>
          <div class="stat"><b>${minutes}د</b><span>مدة</span></div>
          <div class="stat"><b>${state.stats.streak}</b><span>سلسلة</span></div>
        </div>
        <div class="actions" style="justify-content:center">
          <button class="btn btn-primary" data-start="${session.mode}" ${session.chapter ? `data-chapter="${session.chapter}"` : ""} ${session.topic ? `data-topic="${session.topic}"` : ""}>كمل جلسة</button>
          <button class="btn btn-ghost" data-go="/">الصفحة الرئيسية</button>
        </div>
      </section>
    `,
      { title: "خلصت", subtitle: `${state.stats.reviewsToday} اليوم` }
    ));
  }

  function bindGlobal() {
    app.querySelectorAll("[data-go]").forEach((btn) => {
      btn.onclick = () => {
        const path = btn.dataset.go;
        if (path.startsWith("/browse")) {
          const params = new URLSearchParams(path.split("?")[1] || "");
          browse.k = params.get("k") || "";
          browse.q = params.get("q") || browse.q;
          browse.page = 1;
          browse.touched = true;
        }
        go(path);
      };
    });
    app.querySelectorAll("[data-start]").forEach((btn) => {
      btn.onclick = () =>
        startSession({
          mode: btn.dataset.start,
          chapter: btn.dataset.chapter || undefined,
          topic: btn.dataset.topic || undefined,
          wordId: btn.dataset.word || undefined,
        });
    });
    app.querySelectorAll("[data-speak]").forEach((btn) => {
      btn.onclick = (event) => {
        event.stopPropagation();
        speakText(btn.dataset.speak);
      };
    });
  }

  function onKey(event) {
    if (!session || route() !== "/study/live") return;
    if (event.target.matches("input, textarea, select")) return;
    if (event.key === "Escape") {
      go(session.chapter ? `/chapter/${session.chapter}` : "/study");
      return;
    }
    if (event.key === " " || event.key === "Enter") {
      const reveal = $("#revealBtn") || $("#readyBtn") || $("#nextBtn");
      if (reveal) {
        event.preventDefault();
        reveal.click();
      }
    }
    const map = { 1: "again", 2: "hard", 3: "good", 4: "easy" };
    if (map[event.key]) {
      const btn = app.querySelector(`[data-grade="${map[event.key]}"]`);
      if (btn) btn.click();
    }
  }

  function render() {
    applyTheme();
    if (!state.onboarded) {
      renderOnboarding();
      return;
    }
    const path = route();
    if (path.startsWith("/chapter/")) renderChapter(path.split("/")[2]);
    else if (path.startsWith("/word/")) renderWord(path.split("/")[2]);
    else if (path.startsWith("/browse")) {
      const params = new URLSearchParams(path.split("?")[1] || "");
      if (params.has("k") && !browse.touched) {
        browse.k = params.get("k") || "";
        browse.page = 1;
      }
      renderBrowse();
    } else if (path === "/chapters") renderChapters();
    else if (path === "/expressions") renderExpressions();
    else if (path === "/progress") renderProgress();
    else if (path === "/settings") renderSettings();
    else if (path === "/study/live") renderStudyLive();
    else if (path.startsWith("/study")) renderStudyChooser();
    else renderHome();
  }

  window.addEventListener("hashchange", render);
  window.addEventListener("keydown", onKey);
  document.addEventListener("click", Speech.unlock, { once: true });
  applyTheme();
  render();
})();
