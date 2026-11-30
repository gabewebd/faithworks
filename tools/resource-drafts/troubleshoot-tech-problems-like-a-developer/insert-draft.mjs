// Inserts the troubleshooting resource into the live CMS (Supabase) as a DRAFT, the same way
// records.create() does, as system:import. Prints no secrets.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const FW = "C:/Users/ainsh/Desktop/fw", CMS = FW + "/cms";
const imp = (p) => import(pathToFileURL(`${CMS}/${p}`).href);
const { loadEnv } = await imp("scripts/env.mjs");
loadEnv(`${CMS}/.env`);
const { loadConfig } = await imp("server/config.mjs");
const { createSupabaseStore } = await imp("server/store/supabase-store.mjs");
const { createLog } = await imp("server/services/log.mjs");
const { blankRecord } = await imp("shared/schema.mjs");
const { normalize, validate } = await imp("shared/validate.mjs");
const { randomId, now } = await imp("server/http.mjs");

const cfgOut = loadConfig(process.env); const cfg = cfgOut.cfg || cfgOut.config || cfgOut;
const url = cfg.supabaseUrl || process.env.SUPABASE_URL, key = cfg.supabaseServiceKey || process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const store = createSupabaseStore({ url, serviceKey: key });
const log = createLog({ store });
const user = { email: "system:import", name: "Import", role: "super_admin" };

const D = `${FW}/tools/resource-drafts/troubleshoot-tech-problems-like-a-developer`;
const meta = JSON.parse(readFileSync(`${D}/record.json`, "utf8"));
const existing = (await store.list("resources")).filter((r) => r.slug === meta.slug);
if (existing.length) { console.log("ALREADY EXISTS:", existing.map((r) => `${r.id} v${r.version} ${r.status}`).join(", ")); process.exit(0); }

const input = { ...blankRecord("resources") };
for (const k of Object.keys(input)) if (k in meta) input[k] = meta[k];
input.body_html = readFileSync(`${D}/body.html`, "utf8").replace(/\r\n/g, "\n");
input.body_css = readFileSync(`${D}/body.css`, "utf8").replace(/\r\n/g, "\n");
const data = normalize("resources", input);
data.doc_version = 2; data.page_layout = "site";
const errors = validate("resources", { ...data, id: "" }, { strict: false });
delete errors.authors;
if (Object.keys(errors).length) { console.log("VALIDATION:", JSON.stringify(errors)); process.exit(1); }
const stamp = now();
const rec = { ...data, id: randomId("res", 6), status: "draft", version: 1, write_id: randomId("w", 6),
  created_at: stamp, created_by: user.email, updated_at: stamp, updated_by: user.email,
  published_at: "", published_by: "", published_version: "", published_slug: "", previous_slugs: "", deleted_at: "", deleted_by: "" };
const saved = await store.insert("resources", rec);
await log.snapshot(user, "resources", saved, "create");
await log.log(user, "create", "resources", saved.id, 1, "draft from tools/resource-drafts (troubleshooting guide)");
console.log("INSERTED", saved.id, "v" + saved.version, saved.status, saved.slug, "doc_version", saved.doc_version, "layout", saved.page_layout, "type", saved.resource_type, "category", saved.category);
