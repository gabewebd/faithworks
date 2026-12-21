// Real Chrome DevTools screenshots for the guide, on the made-up Little Kettle Café site (demo/, served from disk at
// https://littlekettlecafe.com via request interception; nothing goes online).
// Headless Chrome opens its own docked DevTools (--auto-open-devtools-for-tabs). DevTools and the page are captured
// separately and compose.py puts the page into DevTools' page area, as Chrome does on screen.
// Run: node tools/resource-drafts/chrome-devtools-for-beginners/shoot.mjs [name …]
import { spawn, execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { HERE, connect, routeDemo, sleep } from "./cdp.mjs";

const OUT = join(HERE, "../../../assets/images/resources/chrome-devtools-for-beginners");
const TMP = mkdtempSync(join(tmpdir(), "fw-shots-"));
mkdirSync(OUT, { recursive: true });
const only = process.argv.slice(2);
const want = (n) => !only.length || only.includes(n);
const SCALE = 1.5, port = 9374;

const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${port}`, "--remote-allow-origins=*",
  "--auto-open-devtools-for-tabs", "--window-size=1440,900", `--force-device-scale-factor=${SCALE}`, "--hide-scrollbars", "--lang=en-US",
  `--user-data-dir=${mkdtempSync(join(tmpdir(), "fw-devtools-"))}`, "about:blank"], { stdio: "ignore" });

const DEEP = `const deep = (root, f, out = []) => { for (const el of root.querySelectorAll('*')) { if (f(el)) out.push(el); if (el.shadowRoot) deep(el.shadowRoot, f, out); } return out; };`;
let page, dt;
const dev = (body) => dt.evaluate(`(async () => { const L = await import('./ui/legacy/legacy.js'); ${DEEP} ${body} })()`);
const panel = (name) => dev(`await L.InspectorView.InspectorView.instance().showPanel('${name}'); return 1;`);
const action = (id) => dev(`await L.ActionRegistry.ActionRegistry.instance().getAction('${id}').execute(); return 1;`);
const clickText = (text) => dev(`const b = deep(document, (el) => el.childElementCount === 0 && el.textContent.trim() === ${JSON.stringify(text)} && el.getBoundingClientRect().width > 0)[0]; b.click(); return 1;`);
const reveal = (selector, highlight = false) => dev(`const highlight = ${highlight}; const SDK = await import('./core/sdk/sdk.js'); const C = await import('./core/common/common.js');
  const dm = SDK.TargetManager.TargetManager.instance().primaryPageTarget().model(SDK.DOMModel.DOMModel);
  const doc = await dm.requestDocument(); const id = await dm.querySelector(doc.id, ${JSON.stringify(selector)});
  await C.Revealer.reveal(dm.nodeForId(id)); if (highlight) dm.nodeForId(id).highlight(); return 1;`);
async function clickInPage(selector) {
  const r = await page.evaluate(`(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
  for (const type of ["mousePressed", "mouseReleased"]) await page.send("Input.dispatchMouseEvent", { type, x: r[0], y: r[1], button: "left", clickCount: 1 });
}
async function shot(name, crop) {
  await sleep(1500);
  const box = JSON.parse(await dt.evaluate(`(() => { ${DEEP} const a = deep(document, (el) => el.classList?.contains('device-mode-page-area'))[0];
    if (a && a.getBoundingClientRect().width) { const r = a.getBoundingClientRect(); return JSON.stringify([r.x, r.y, r.width, r.height]); }
    return JSON.stringify(null); })()`)) || [0, 0, ...JSON.parse(await page.evaluate("JSON.stringify([innerWidth, innerHeight])"))];
  const files = {};
  for (const [k, s] of [["dt", dt], ["pg", page]]) {
    const { data } = await s.send("Page.captureScreenshot", { format: "png" });
    writeFileSync((files[k] = join(TMP, `${name}-${k}.png`)), Buffer.from(data, "base64"));
  }
  execFileSync("python", ["-I", join(HERE, "compose.py"), files.dt, files.pg, ...box.map((v) => String(v * SCALE)), join(OUT, `${name}.png`), ...(crop || []).map((v) => String(v * SCALE))]);
  console.log("saved", name, box.map(Math.round).join(","));
}

try {
  await sleep(4000);
  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  page = await connect(list.find((t) => t.type === "page" && t.url === "about:blank").webSocketDebuggerUrl);
  dt = await connect(list.find((t) => t.url.startsWith("devtools://")).webSocketDebuggerUrl);
  await dt.evaluate(`(async () => { const C = await import('./core/common/common.js'); C.Settings.Settings.instance().moduleSetting('ui-theme').set('default'); return 1; })()`);
  await page.send("Page.enable");
  await routeDemo(page);
  await page.send("Page.navigate", { url: "https://littlekettlecafe.com/" });
  await sleep(6500);

  if (want("elements")) { await panel("elements"); await reveal(".hero__copy", true); await shot("elements"); await page.send("Overlay.enable").catch(() => {}); await page.send("Overlay.hideHighlight").catch(() => {}); }
  if (want("broken-image")) {
    await panel("network"); await sleep(400); await clickText("Img");
    await page.evaluate(`document.querySelector('#menu').scrollIntoView(); 1`);
    await shot("broken-image", [560, 0, 864, 600]);
    await clickText("All");
  }
  if (want("slow-page")) { await page.evaluate("scrollTo(0, 0), 1"); await panel("network"); await shot("slow-page", [560, 0, 864, 470]); }
  if (want("console-error")) {
    await panel("console"); await action("console.clear");
    await page.evaluate(`document.querySelector('#classes').scrollIntoView(); 1`); await sleep(300);
    await clickInPage("#booking button");
    await shot("console-error", [560, 0, 864, 300]);
  }
  if (want("edit-text")) {
    await page.evaluate(`scrollTo(0, 0); document.querySelector('h1').textContent = 'Fresh coffee, slow mornings.'; 1`);
    await reveal("h1"); await panel("elements"); await shot("edit-text", [0, 0, 1424, 440]);
    await page.evaluate(`document.querySelector('h1').textContent = 'Good coffee, made slowly.'; 1`);
  }
  if (want("device")) {
    await page.evaluate("scrollTo(0, 0), 1"); await panel("elements");
    await action("emulation.toggle-device-mode"); await sleep(800);
    await dev(`const E = await import('./models/emulation/emulation.js');
      const d = E.EmulatedDevices.EmulatedDevicesList.instance().standard().find((x) => x.title === 'iPhone 12 Pro');
      E.DeviceModeModel.DeviceModeModel.instance().emulate(E.DeviceModeModel.Type.Device, d, d.modes[0]); return 1;`);
    await shot("device", [90, 0, 779, 805]);
  }
} finally { chrome.kill(); }
