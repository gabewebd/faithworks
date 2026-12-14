// Creates this guide in the local CMS (JSON store, cms/.data/store.json) from record.json + body.html/body.css and
// publishes it with the CMS's own create/publish code, which rewrites data/content.json. Push main afterwards.
// If the record already exists it is updated from the same files and published again.
// Run: node tools/resource-drafts/plan-a-month-of-social-media-posts-with-ai/publish.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const CMS = join(here, "../../../cms");
process.chdir(CMS);
const url = (p) => `file:///${join(CMS, p)}`.replace(/\\/g, "/");
const { loadEnv } = await import(url("scripts/env.mjs"));
loadEnv(join(CMS, ".env"));
process.env.CMS_STORE ||= "json";
process.env.CMS_EXPORT_PATH ||= "../data/content.json";
const { createApp } = await import(url("server/app.mjs"));
const { services, store } = createApp();
if (store.kind !== "json") throw new Error("local JSON store only");
const admin = (await store.list("users")).find((u) => u.active && u.email);
if (!admin) throw new Error("no active user in the local user list");
const user = { email: admin.email, name: "Claude (CLI)", role: "super_admin" };
const R = services.records;

const m = JSON.parse(readFileSync(join(here, "record.json"), "utf8"));
const text = (f) => readFileSync(join(here, f), "utf8").replace(/\r\n/g, "\n");
const data = {
  title: m.title, slug: m.slug, resource_type: m.resource_type, category: m.category, summary: m.summary,
  body_html: text("body.html"), body_css: text("body.css"), page_layout: "site", doc_version: m.doc_version,
  read_time: m.read_time, byline: m.byline, author: m.byline, tags: m.tags, featured: !!m.featured,
  cover_image_url: m.cover_image_url, cover_image_alt: m.cover_image_alt, social_image_url: m.social_image_url,
  seo_title: m.seo_title, meta_description: m.meta_description, publish_date: m.publish_date,
};
let rec = (await store.list("resources")).find((r) => r.slug === m.slug && !r.deleted_at);
if (!rec) {
  const made = await R.create(user, "resources", data);
  rec = await store.get("resources", made.record.id);
  console.log("created", rec.id, "v" + rec.version);
} else {
  await R.save(user, "resources", rec.id, { version: rec.version, data: { ...rec, ...data } });
  rec = await store.get("resources", rec.id);
  console.log("updated", rec.id, "v" + rec.version);
}
const out = await R.publish(user, "resources", rec.id, { version: rec.version });
const done = await store.get("resources", rec.id);
console.log("published", done.id, "v" + done.version, done.status, done.read_time, "|", JSON.stringify(out.live ?? out.deploy ?? ""));
