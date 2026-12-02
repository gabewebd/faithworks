// Builds body.html from body.src.html, inserting each recipe file (escaped) where
// {{code:<file>}} appears, so the article always shows the exact tested code.
// Run: node tools/resource-drafts/google-sheets-automation-apps-script-recipes/build.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const src = readFileSync(join(here, "body.src.html"), "utf8");
const out = src.replace(/\{\{code:([^}]+)\}\}/g, (_, f) => {
  const code = readFileSync(join(here, "templates", f), "utf8").replace(/\r\n/g, "\n").trimEnd();
  return `<pre class="gs-code" aria-label="Apps Script code"><code>${esc(code)}</code></pre>`;
});
writeFileSync(join(here, "body.html"), out);
console.log("wrote body.html");
