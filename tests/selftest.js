(() => {
  if (!/selftest=1/.test(location.search)) return;
  const report = [];
  const ok = (name, pass, extra = "") => {
    report.push({ name, pass: !!pass, extra });
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const text = () => document.querySelector("#app")?.innerText || "";
  const exists = (sel) => !!document.querySelector(sel);
  const click = (sel) => {
    const el = document.querySelector(sel);
    if (!el) return false;
    el.click();
    return true;
  };

  async function run() {
    document.documentElement.dataset.selftest = "running";
    await sleep(200);
    if (exists("#onNext")) {
      click("#onNext");
      await sleep(80);
      click("#onNext");
      await sleep(80);
      click("#onNext");
      await sleep(200);
    }
    ok("home", exists("[data-start='smart']") && /جلسة|A2/.test(text()));

    click("[data-go='/chapters']");
    await sleep(120);
    ok("chapters", exists(".chapter-grid") && document.querySelectorAll(".chapter-card").length === 6);

    click("[data-go='/chapter/7']");
    await sleep(160);
    ok("chapter7", /mobil|حركة/.test(text()));

    location.hash = "#/chapter/12";
    await sleep(200);
    ok("chapter12", /Unterhaltung|ترفيه/.test(text()));

    click("[data-go='/browse']");
    await sleep(160);
    ok("browse", exists("#search"));
    const search = document.querySelector("#search");
    search.value = "Verkehr";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    await sleep(400);
    ok("search", /Verkehr/.test(text()));
    click(".word-row");
    await sleep(160);
    ok("word", exists(".lemma") && /Verkehr|مرور/.test(text()));

    location.hash = "#/expressions";
    await sleep(200);
    ok("expressions", /تعابير|Redemittel|Wendung/.test(text()));

    click("[data-go='/progress']");
    await sleep(160);
    ok("progress", exists(".heatmap"));

    click("[data-go='/settings']");
    await sleep(160);
    ok("settings", exists("[data-setting]"));

    click("[data-go='/']");
    await sleep(120);
    click("[data-start='flip']");
    await sleep(200);
    if (exists("#readyBtn")) {
      click("#readyBtn");
      await sleep(160);
    }
    ok("flip-start", exists(".study-card"));
    if (exists("#revealBtn")) {
      click("#revealBtn");
      await sleep(160);
    }
    ok("flip-reveal", exists("[data-grade='good']"));
    click("[data-grade='good']");
    await sleep(220);
    ok("nav-after-grade", exists("[data-go='/chapters']") && exists(".study-card, .done-screen"));
    click("[data-go='/chapters']");
    await sleep(160);
    ok("nav-works", exists(".chapter-grid"));

    click("[data-go='/study']");
    await sleep(100);
    click("[data-start='type']");
    await sleep(200);
    if (exists("#readyBtn")) {
      click("#readyBtn");
      await sleep(160);
    }
    if (exists("#typeInput")) {
      const input = document.querySelector("#typeInput");
      input.value = "xxxx";
      click("#checkBtn");
      await sleep(180);
      ok("type-wrong", exists("[data-grade='again']") && /لسة|Again/.test(text()));
      click("[data-grade='again']");
      await sleep(180);
    } else {
      ok("type-wrong", false, "no type input");
    }

    click("[data-go='/study']");
    await sleep(100);
    click("[data-start='listen']");
    await sleep(220);
    ok("listen", exists(".choice") || exists(".empty-card"));
    if (exists(".choice")) {
      click(".choice");
      await sleep(900);
      ok("listen-answer", exists(".study-card") || exists(".done-screen"));
    }

    click("[data-go='/study']");
    await sleep(100);
    click("[data-start='article']");
    await sleep(200);
    if (exists("#readyBtn")) {
      click("#readyBtn");
      await sleep(160);
    }
    ok("article", exists("[data-article='der']") || exists(".empty-card"));
    if (exists("[data-article='der']")) {
      click("[data-article='der']");
      await sleep(900);
    }

    click("[data-go='/study']");
    await sleep(100);
    click("[data-start='match']");
    await sleep(240);
    ok("match", exists(".match-board") || exists(".empty-card"));
    if (exists("[data-match]")) {
      const id = document.querySelector("[data-match]").dataset.match;
      click(`[data-match="${id}"]`);
      await sleep(80);
      click(`[data-word="${id}"]`);
      await sleep(200);
      const el = document.querySelector(`[data-match="${id}"]`);
      ok("match-pair", !el || el.disabled || el.classList.contains("ok"));
    }

    click("[data-go='/']");
    await sleep(160);
    ok("back-home", exists(".hero"));

    const failed = report.filter((r) => !r.pass);
    const box = document.createElement("pre");
    box.id = "selftest-report";
    box.style.cssText = "white-space:pre-wrap;padding:12px;background:#111;color:#fff;position:relative;z-index:99";
    box.textContent = JSON.stringify({ failed: failed.length, report }, null, 2);
    document.body.appendChild(box);
    document.documentElement.dataset.selftest = failed.length ? "failed" : "passed";
    window.__TEST_RESULT__ = { failed: failed.length, report };
  }

  window.addEventListener("load", () => {
    run().catch((err) => {
      document.documentElement.dataset.selftest = "failed";
      window.__TEST_RESULT__ = { failed: 1, error: String(err) };
    });
  });
})();
