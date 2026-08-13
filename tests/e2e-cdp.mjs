import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";

const chrome =
  process.env.CHROME ||
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const base = process.env.BASE_URL || "http://127.0.0.1:8765/";
const port = 9333;
const errors = [];

const child = spawn(
  chrome,
  [
    `--remote-debugging-port=${port}`,
    "--headless=new",
    "--disable-gpu",
    "--no-first-run",
    "--no-default-browser-check",
    "--user-data-dir=" + process.env.TEMP + "\\wortanker-e2e",
    "about:blank",
  ],
  { stdio: "ignore" }
);

let id = 0;
async function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve);
    ws.addEventListener("error", reject);
  });
  const pending = new Map();
  ws.addEventListener("message", (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
    }
  });
  function send(method, params = {}) {
    const next = ++id;
    ws.send(JSON.stringify({ id: next, method, params }));
    return new Promise((resolve) => pending.set(next, resolve));
  }
  return { ws, send };
}

async function waitForTarget() {
  for (let i = 0; i < 40; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(base)}`);
      if (res.ok) return res.json();
    } catch {}
    await sleep(200);
  }
  throw new Error("chrome debug port not ready");
}

async function run(name, width, height) {
  const target = await waitForTarget();
  const { ws, send } = await connect(target.webSocketDebuggerUrl);
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: width < 600,
  });
  await send("Page.navigate", { url: base });
  await sleep(1200);

  async function evalExpr(expression) {
    const res = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    return res.result?.result?.value;
  }
  async function waitSel(sel, ms = 8000) {
    const start = Date.now();
    while (Date.now() - start < ms) {
      const ok = await evalExpr(`!!document.querySelector(${JSON.stringify(sel)})`);
      if (ok) return true;
      await sleep(120);
    }
    errors.push(`${name}: missing ${sel}`);
    return false;
  }
  async function click(sel) {
    const ok = await waitSel(sel);
    if (!ok) return false;
    await evalExpr(`document.querySelector(${JSON.stringify(sel)}).click()`);
    await sleep(180);
    return true;
  }
  async function text() {
    return evalExpr("document.querySelector('#app')?.innerText || ''");
  }
  async function type(sel, value) {
    await waitSel(sel);
    await evalExpr(`(() => { const el=document.querySelector(${JSON.stringify(sel)}); el.focus(); el.value=${JSON.stringify(value)}; el.dispatchEvent(new Event('input',{bubbles:true})); })()`);
    await sleep(280);
  }

  if (await evalExpr("!!document.querySelector('#onNext')")) {
    await click("#onNext");
    await click("#onNext");
    await click("#onNext");
    await waitSel(".hero");
  }

  if (!(await evalExpr("!!document.querySelector(\"[data-start='smart']\")"))) {
    errors.push(`${name}: home start missing`);
  }
  const homeText = await text();
  if (!/جلسة|Wortanker|A2/.test(homeText)) errors.push(`${name}: home text weak`);

  await click("[data-go='/chapters']");
  await waitSel(".chapter-grid");
  await click("[data-go='/chapter/7']");
  await waitSel(".chapter-hero, .lemma");
  const ch = await text();
  if (!/mobil|حركة|Verkehr|موصل/.test(ch)) errors.push(`${name}: chapter 7 missing`);

  await click("[data-go='/browse']");
  await waitSel("#search");
  await type("#search", "Verkehr");
  await sleep(400);
  const browseText = await text();
  if (!/Verkehr/.test(browseText)) errors.push(`${name}: search failed`);
  await click(".word-row");
  await waitSel(".lemma");

  await click("[data-go='/expressions']");
  await sleep(200);
  const expr = await text();
  if (!/تعابير|Redemittel|Wendung/.test(expr)) errors.push(`${name}: expressions missing`);

  await click("[data-go='/progress']");
  await waitSel(".heatmap");
  await click("[data-go='/settings']");
  await waitSel("[data-setting]");

  await click("[data-go='/']");
  await click("[data-start='flip']");
  await waitSel(".study-card");
  if (await evalExpr("!!document.querySelector('#readyBtn')")) await click("#readyBtn");
  if (await evalExpr("!!document.querySelector('#revealBtn')")) await click("#revealBtn");
  await waitSel("[data-grade='good']");
  await click("[data-grade='good']");
  await sleep(250);
  if (!(await evalExpr("!!document.querySelector(\"[data-go='/chapters']\")"))) {
    errors.push(`${name}: nav dead after first grade`);
  }
  await click("[data-go='/chapters']");
  await waitSel(".chapter-grid");

  await click("[data-go='/study']");
  await click("[data-start='type']");
  await waitSel(".study-card");
  if (await evalExpr("!!document.querySelector('#readyBtn')")) await click("#readyBtn");
  if (await evalExpr("!!document.querySelector('#typeInput')")) {
    await type("#typeInput", "xxxx");
    await click("#checkBtn");
    await waitSel("[data-grade='again']");
    await click("[data-grade='again']");
  }

  await click("[data-go='/study']");
  await click("[data-start='listen']");
  await waitSel(".study-card, .empty-card");
  if (await evalExpr("!!document.querySelector('.choice')")) {
    await click(".choice");
    await sleep(700);
  }

  await click("[data-go='/study']");
  await click("[data-start='article']");
  await waitSel(".study-card, .empty-card");
  if (await evalExpr("!!document.querySelector('#readyBtn')")) await click("#readyBtn");
  if (await evalExpr("!!document.querySelector(\"[data-article='der']\")")) {
    await click("[data-article='der']");
    await sleep(700);
  }

  await click("[data-go='/study']");
  await click("[data-start='match']");
  await waitSel(".match-board, .empty-card, .done-screen");
  if (await evalExpr("!!document.querySelector('[data-match]')")) {
    const mid = await evalExpr("document.querySelector('[data-match]').dataset.match");
    await click(`[data-match="${mid}"]`);
    await click(`[data-word="${mid}"]`);
    await sleep(250);
    const matched = await evalExpr(
      `const el=document.querySelector('[data-match="${mid}"]'); !el || el.disabled || el.classList.contains('ok')`
    );
    if (!matched) errors.push(`${name}: match pair did not lock`);
  }

  await click("[data-go='/']");
  await waitSel(".hero");
  ws.close();
}

try {
  await run("mobile", 390, 844);
  await run("desktop", 1280, 800);
  console.log(JSON.stringify({ errors }, null, 2));
  if (errors.length) process.exitCode = 1;
  else console.log("e2e ok");
} finally {
  child.kill();
}
