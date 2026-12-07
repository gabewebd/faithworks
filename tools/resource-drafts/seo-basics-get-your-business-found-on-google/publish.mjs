// Saves cover URL/alt from record.json onto the CMS record, then publishes it (records.publish, as
// system:import) and fires the website deploy hook the same way the dashboard does. Prints no secrets.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const CMS = "C:/Users/ainsh/Desktop/fw/cms";
const imp = (p) => import(pathToFileURL(`${CMS}/${p}`).href);
const { loadEnv } = await imp("scripts/env.mjs"); loadEnv(`${CMS}/.env`);
const { loadConfig } = await imp("server/config.mjs");
const { createSupabaseStore } = await imp("server/store/supabase-store.mjs");
const { withMigrations } = await imp("server/store/migrate.mjs");
const { createLog } = await imp("server/services/log.mjs");
const { createPublic } = await imp("server/services/public.mjs");
const { createRecords } = await imp("server/services/records.mjs");
const { fieldsOf } = await imp("shared/schema.mjs");
const cfg = loadConfig(process.env);
if (cfg.errors?.length) { console.log("CONFIG ERRORS:", cfg.errors.length); process.exit(1); }
const store = withMigrations(createSupabaseStore({ url: cfg.supabaseUrl, serviceKey: cfg.supabaseServiceKey }));
const log = createLog({ store });
const pub = createPublic({ store, cfg, log: console, fetchImpl: globalThis.fetch });
const records = createRecords({ store, cfg, log, onPublicChange: (why) => pub.triggerDeploy(why) });
const user = { email: "system:import", name: "Import", role: "super_admin" };
const meta = JSON.parse(readFileSync(new URL("./record.json", import.meta.url), "utf8"));
let rec = (await store.list("resources")).find((r) => r.slug === meta.slug && !r.deleted_at);
// Everything editable comes from record.json + body.html/body.css; other fields keep their CMS values.
const SYNC = ["title", "summary", "seo_title", "meta_description", "category", "resource_type", "read_time", "cover_image_url", "cover_image_alt"];
const body_html = readFileSync(new URL("./body.html", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const body_css = readFileSync(new URL("./body.css", import.meta.url), "utf8").replace(/\r\n/g, "\n");
if (SYNC.some((k) => rec[k] !== meta[k]) || rec.body_html !== body_html || rec.body_css !== body_css) {
  const data = {}; for (const fd of fieldsOf("resources")) if (fd.key in rec) data[fd.key] = rec[fd.key];
  for (const k of SYNC) data[k] = meta[k];
  data.body_html = body_html; data.body_css = body_css;
  rec = (await records.save(user, "resources", rec.id, { version: rec.version, data })).record;
  console.log("SAVED v" + rec.version, rec.read_time);
}
const out = await records.publish(user, "resources", rec.id, { version: rec.version });
console.log("PUBLISHED", out.record?.id, "v" + out.record?.version, out.record?.status, "deploy:", JSON.stringify(out.deploy ?? out.public ?? null));
