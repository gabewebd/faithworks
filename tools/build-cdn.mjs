// Production (main) on Vercel is a CDN for the live site on GoHighLevel, not a website: it serves
// only the files the GHL pages load from it, css/, js/ and assets/, copied as they are into dist/,
// plus the published content (data/content.json) and the newsletter feed made from it (rss.xml).
// No pages are built, so the Vercel address itself shows nothing but these files.
// The full website build (tools/build.mjs) still runs locally and on the testing-before-live
// branch, whose vercel.mjs builds every page.
import { cpSync, rmSync, mkdirSync, readdirSync, statSync, readFileSync, writeFileSync } from "node:fs";
import { checkSnapshot } from "../cms/shared/public.mjs";
import { feedConfig, feedItems, buildFeed } from "../cms/server/services/feed.mjs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "dist");
const SERVED = ["css", "js", "assets"];

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const count = (dir) => readdirSync(dir).reduce((n, f) => n + (statSync(join(dir, f)).isDirectory() ? count(join(dir, f)) : 1), 0);
for (const dir of SERVED) {
  cpSync(join(ROOT, dir), join(OUT, dir), { recursive: true });
  console.log(`dist/${dir}/  ${count(join(OUT, dir))} files`);
}
// Google Search Console ownership file for the faithworks.vercel.app property (used to remove the
// old website pages from search results). Must stay at the root address.
cpSync(join(ROOT, "google8e0d95c12a780efd.html"), join(OUT, "google8e0d95c12a780efd.html"));

// The published content (no hosted CMS): data/content.json, written by the local CMS on each
// publish (cms/server/services/public.mjs exportSnapshot). The GHL pages read it on every visit
// (js/fw-live.js, the Resources embed). Served as it is, plus the newsletter RSS feed made from it.
const snap = JSON.parse(readFileSync(join(ROOT, "data/content.json"), "utf8"));
const problems = checkSnapshot(snap);
if (snap.view !== "published") problems.push(`data/content.json holds the "${snap.view}" view, not the published one.`);
if (problems.length) throw new Error(`data/content.json: ${problems.join(" ")}`);
mkdirSync(join(OUT, "data"), { recursive: true });
cpSync(join(ROOT, "data/content.json"), join(OUT, "data/content.json"));
console.log(`dist/data/content.json  ${snap.resources.length} resources, ${snap.events.length} events, ${snap.testimonials.length} testimonials (published ${snap.generated_at})`);

// /rss.xml: the newsletter feed for GoHighLevel (cms/NEWSLETTER-GHL.md), as the CMS served it:
// newest resources and upcoming events as of this build. Links go to the website
// (PUBLIC_SITE_URL, else the Site setting "Website address"); images and icons to this host.
const self = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "";
const fc = feedConfig(
  { ...process.env, NEWSLETTER_ASSET_ORIGIN: process.env.NEWSLETTER_ASSET_ORIGIN || self },
  { publicSiteUrl: process.env.PUBLIC_SITE_URL || snap.settings?.origin || "", baseUrl: self },
);
const items = feedItems(snap, fc);
writeFileSync(join(OUT, "rss.xml"), buildFeed(items, fc));
console.log(`dist/rss.xml  ${items.filter((i) => i.kind === "event").length} events, ${items.filter((i) => i.kind === "resource").length} resources`);
