// Tiny DevTools Protocol helper: a demo-site server, headless Chrome with littlekettlecafe.com mapped to it,
// and per-target sessions. No dependencies.
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdtempSync, readFileSync, existsSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
export const HERE = dirname(fileURLToPath(import.meta.url));
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".png": "image/png", ".jpg": "image/jpeg" };

export async function startDemo() {
  const root = join(HERE, "demo");
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (path.startsWith("/api/")) { res.writeHead(404, { "content-type": "text/plain" }); return res.end("Not found"); }
    const file = join(root, path === "/" ? "index.html" : path);
    if (!existsSync(file) || !statSync(file).isFile()) { res.writeHead(404, { "content-type": "text/html" }); return res.end("<h1>404 Not Found</h1>"); }
    const body = readFileSync(file);
    res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream", "content-length": body.length, "cache-control": "no-store" });
    if (body.length > 1e6) { // stream big files slowly, like a phone on mobile data
      for (let i = 0; i < body.length; i += 256 * 1024) { res.write(body.subarray(i, i + 256 * 1024)); await sleep(110); }
      return res.end();
    }
    res.end(body);
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  return { server, port: server.address().port };
}

export async function startChrome(demoPort, port = 9361) {
  const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${port}`, "--remote-allow-origins=*", "--hide-scrollbars", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "--force-color-profile=srgb", "--lang=en-US", "--disable-features=LocalNetworkAccessChecks,LocalNetworkAccessChecksWebSockets,BlockInsecurePrivateNetworkRequests,PrivateNetworkAccessSendPreflights,HttpsUpgrades,HttpsFirstModeV2ForTypicallySecureUsers",
    `--user-data-dir=${mkdtempSync(join(tmpdir(), "fw-devtools-"))}`, "about:blank"], { stdio: "ignore" });
  let version;
  for (let i = 0; i < 80 && !version; i++) { await sleep(250); try { version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch {} }
  if (!version) throw new Error("Chrome did not start");
  return { chrome, port };
}

export async function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let seq = 0; const waiting = new Map(); const listeners = [];
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && waiting.has(d.id)) { waiting.get(d.id)(d); waiting.delete(d.id); } else if (d.method) listeners.forEach((f) => f(d)); };
  const send = (method, params = {}) => new Promise((r, j) => { const n = ++seq; waiting.set(n, (d) => d.error ? j(new Error(method + ": " + d.error.message)) : r(d.result)); ws.send(JSON.stringify({ id: n, method, params })); });
  const evaluate = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result?.value;
  };
  return { ws, send, evaluate, on: (f) => listeners.push(f), close: () => ws.close() };
}

export async function newTab(port, url = "about:blank") {
  const t = await (await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(url)}`, { method: "PUT" })).json();
  return { id: t.id, session: await connect(t.webSocketDebuggerUrl) };
}

// Opens a tab in its own window so every tab counts as visible (the screencast needs an active page).
export async function newWindow(port, url = "about:blank") {
  const v = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  const b = await connect(v.webSocketDebuggerUrl);
  const { targetId } = await b.send("Target.createTarget", { url, newWindow: true });
  b.close();
  const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const t = list.find((x) => x.id === targetId);
  return { id: targetId, session: await connect(t.webSocketDebuggerUrl) };
}

// Answers every littlekettlecafe.com request from the demo folder (the page and DevTools see the public address).
// Big files are held back for a few seconds, like a heavy photo on mobile data.
export async function routeDemo(session) {
  const root = join(HERE, "demo");
  session.on(async (m) => {
    if (m.method !== "Fetch.requestPaused") return;
    const path = decodeURIComponent(new URL(m.params.request.url).pathname);
    const file = join(root, path === "/" ? "index.html" : path);
    let code = 200, body, type = TYPES[extname(file)] || "text/plain";
    if (path.startsWith("/api/") || !existsSync(file) || !statSync(file).isFile()) { code = 404; body = Buffer.from("Not found"); type = "text/plain"; }
    else body = readFileSync(file);
    if (body.length > 1e6) await sleep(4200);
    await session.send("Fetch.fulfillRequest", { requestId: m.params.requestId, responseCode: code, responseHeaders: [{ name: "Content-Type", value: type }, { name: "Content-Length", value: String(body.length) }, { name: "Cache-Control", value: "no-store" }], body: body.toString("base64") }).catch(() => {});
  });
  await session.send("Fetch.enable", { patterns: [{ urlPattern: "*://littlekettlecafe.com/*" }] });
}
