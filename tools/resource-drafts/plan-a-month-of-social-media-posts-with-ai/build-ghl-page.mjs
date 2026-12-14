// Builds the GHL page for this draft WITHOUT publishing it and without touching any other built page:
// adds the draft to a temporary copy of data/content.json, runs poc/ghl-cms-pages/build.mjs and
// article-heads.mjs on it, keeps only this article's three files and puts every other file in
// poc/ghl-cms-pages/dist and js/fw-live.js back exactly as they were (the user hand-edits dist).
// Writes:
//   poc/ghl-cms-pages/dist/resources/<slug>.html        paste into the GHL page's custom-code element
//   poc/ghl-cms-pages/dist/resources/head/<slug>.html   paste into Settings → Tracking Code → Header Code
//   poc/ghl-cms-pages/dist/test/resources/<slug>.html
//   draft-marketing-preview.html (repo root)            local preview, cover from disk
// Run: node tools/resource-drafts/plan-a-month-of-social-media-posts-with-ai/build-ghl-page.mjs
import { readFileSync, writeFileSync, cpSync, rmSync, mkdtempSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const here = dirname(fileURLToPath(import.meta.url)), ROOT = join(here, "../../..");
const POC = join(ROOT, "poc/ghl-cms-pages"), DIST = join(POC, "dist"), LIVE = join(ROOT, "js/fw-live.js");
const ESBUILD_FROM = process.env.ESBUILD_FROM || "C:/Users/ainsh/Desktop/uniform/package.json";
const m = JSON.parse(readFileSync(join(here, "record.json"), "utf8"));
const slug = m.slug;
const OWN = [`resources/${slug}.html`, `resources/head/${slug}.html`, `test/resources/${slug}.html`];

const tmp = mkdtempSync(join(tmpdir(), "fw-draft-"));
cpSync(DIST, join(tmp, "dist"), { recursive: true });
cpSync(LIVE, join(tmp, "fw-live.js"));
const kept = {};
try {
  const c = JSON.parse(readFileSync(join(ROOT, "data/content.json"), "utf8"));
  if (c.resources.some((r) => r.slug === slug)) throw new Error(`${slug} is already in data/content.json: build it the normal way`);
  const text = (f) => readFileSync(join(here, f), "utf8").replace(/\r\n/g, "\n");
  c.resources.unshift({ id: "res_draft", version: 1, title: m.title, slug, resource_type: m.resource_type, category: m.category, summary: m.summary,
    publish_date: m.publish_date, read_time: m.read_time, featured: false, file_url: "", cta_label: "", body_html: text("body.html"),
    page_layout: "site", doc_version: 2, cover_image_url: m.cover_image_url, cover_image_alt: m.cover_image_alt, cover_image_meta: null,
    seo_title: m.seo_title, meta_description: m.meta_description, social_image_url: m.social_image_url || "", byline: m.byline, tags: m.tags,
    sort_order: null, body_css: text("body.css"), published_at: `${m.publish_date}T08:00:00.000Z` });
  const content = join(tmp, "content.json");
  writeFileSync(content, JSON.stringify(c));
  const env = { ...process.env, CONTENT_FILE: content, ESBUILD_FROM };
  execFileSync(process.execPath, [join(POC, "build.mjs")], { env, stdio: "ignore" });
  execFileSync(process.execPath, [join(POC, "article-heads.mjs")], { env, stdio: "ignore" });
  for (const f of OWN) kept[f] = readFileSync(join(DIST, f), "utf8");
} finally {
  // Put everything back as it was, then add this article's files
  rmSync(DIST, { recursive: true, force: true });
  cpSync(join(tmp, "dist"), DIST, { recursive: true });
  cpSync(join(tmp, "fw-live.js"), LIVE);
  rmSync(tmp, { recursive: true, force: true });
}
for (const [f, html] of Object.entries(kept)) writeFileSync(join(DIST, f), html);
// The cover is a GHL media link once uploaded; before that it is a CDN path, shown from disk in the preview
let preview = kept[OWN[0]];
if (m.cover_image_url.startsWith("/")) {
  const path = m.cover_image_url.split("?")[0];
  preview = preview.split(`https://faithworks.vercel.app${path}`).join(`file:///${ROOT.replace(/\\/g, "/")}${path}`);
  if (!existsSync(join(ROOT, path))) console.log("WARNING: cover file missing");
}
writeFileSync(join(ROOT, "draft-marketing-preview.html"), preview);
console.log("wrote", OWN.join(", "), "+ draft-marketing-preview.html");
