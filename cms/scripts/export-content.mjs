// node cms/scripts/export-content.mjs   (or: cd cms && npm run export)
// Writes the published content of the local CMS (JSON store, cms/.data/store.json) to
// CMS_EXPORT_PATH, normally data/content.json: the file the asset CDN serves and the GHL pages read.
// Publishing in the local CMS already does this; run it by hand after restoring or editing the store.
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv } from "./env.mjs";
import { createApp } from "../server/app.mjs";

const CMS = join(dirname(fileURLToPath(import.meta.url)), "..");
loadEnv(join(CMS, ".env"));
process.env.CMS_STORE ||= "json";
process.env.CMS_EXPORT_PATH ||= "../data/content.json";
const { cfg, services, store } = createApp();
if (cfg.errors?.length) { console.error(cfg.errors.join("\n")); process.exit(1); }
if (store.kind !== "json") { console.error("Export works on the local JSON store only (CMS_STORE=json)."); process.exit(1); }
const snap = await services.pub.exportSnapshot();
console.log(`${cfg.exportPath}: ${snap.resources.length} resources, ${snap.events.length} events, ${snap.testimonials.length} testimonials, ${snap.programs.length} programs`);
