// Local preview for the draft "Something Broke? How to Troubleshoot Tech Problems Like a Developer".
// Reuses the site shell of draft-knowledge-assistant-preview.html (header, footer, file:/// assets)
// and swaps in this draft's meta, scoped CSS, article, table of contents and cover.
// Run: node tools/resource-drafts/troubleshoot-tech-problems-like-a-developer/preview.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "../../..");
const rec = JSON.parse(readFileSync(join(here, "record.json"), "utf8"));
const shell = readFileSync(join(root, "draft-knowledge-assistant-preview.html"), "utf8");
const body = readFileSync(join(here, "body.html"), "utf8");
const css = readFileSync(join(here, "body.css"), "utf8");
const FILE = "file:///C:/Users/ainsh/Desktop/fw";
const scope = ".cms-body--draft";

// Prefix every selector with the page scope (handles @media blocks one level deep).
function scopeCss(src) {
  src = src.replace(/\/\*[\s\S]*?\*\//g, "");
  let out = "", i = 0;
  while (i < src.length) {
    const open = src.indexOf("{", i);
    if (open < 0) break;
    const sel = src.slice(i, open).trim();
    if (sel.startsWith("@media")) {
      let depth = 1, j = open + 1;
      while (depth && j < src.length) { if (src[j] === "{") depth++; else if (src[j] === "}") depth--; j++; }
      out += `${sel}{ ${scopeCss(src.slice(open + 1, j - 1))} }\n`;
      i = j;
    } else {
      const close = src.indexOf("}", open);
      const pre = sel.split(",").map((s) => `${scope} ${s.trim()}`).join(", ");
      out += `${pre}{${src.slice(open + 1, close)}}\n`;
      i = close + 1;
    }
  }
  return out;
}

const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const toc = [...body.matchAll(/<h2 id="([^"]+)">([^<]+)<\/h2>/g)]
  .map(([, id, t]) => `<li><a class="toc__link" href="#${id}">${t}</a></li>`).join("");
const cover = `<picture><img src="${FILE}${rec.cover_image_url.split("?")[0]}" alt="${esc(rec.cover_image_alt)}" loading="lazy" decoding="async"></picture>`;
const date = new Date(rec.publish_date + "T00:00:00Z").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

let article = body
  .replace('<p class="article__meta" data-cms-component="article-meta"></p>',
    `<p class="article__meta" data-cms-component="article-meta">Faith Works · <time datetime="${rec.publish_date}">${date}</time> · ${rec.read_time}</p>`)
  .replace('<div class="article__cover wrap" data-cms-component="featured-image"></div>',
    `<div class="article__cover wrap" data-cms-component="featured-image">${cover}</div>`)
  .replace('<div class="article__body">',
    `<div class="article__layout wrap"><aside class="article__aside"><details class="toc" open data-toc>
      <summary class="toc__label">On this page</summary>
      <nav class="toc__nav" aria-label="On this page"><ol class="toc__list">${toc}</ol></nav>
      <div class="toc__progress" aria-hidden="true"><span data-toc-progress></span></div>
    </details></aside><div class="article__body">`)
  .replace(/\n  <\/div>\n<\/article>/, "\n  </div></div>\n</article>")
  .replace(/(href|src)="\/(assets|css|js)\//g, `$1="${FILE}/$2/`);

// Keep the knowledge-assistant preview's "Keep reading" cards as stand-ins.
const related = shell.slice(shell.indexOf('<section class="section wrap" aria-labelledby="related-title">'), shell.indexOf("</section>", shell.indexOf("related-title")) + 10);
article = article.replace(/<section class="section wrap" aria-labelledby="related-title">[\s\S]*<\/section>/, related);

const start = shell.indexOf("<style>.cms-body--");
const end = shell.indexOf("</main>");
let page = shell.slice(0, start) + `<style>${scopeCss(css)}</style><div class="cms-page cms-body--draft">${article}\n</div>\n  ` + shell.slice(end);

const slug = rec.slug, url = `https://faithworks.vercel.app/resources/${slug}`;
page = page
  .replace(/<title>[^<]*<\/title>/, `<title>${esc(rec.seo_title)}</title>`)
  .replace(/(<meta (?:name|property)="(?:description|og:description|twitter:description)" content=")[^"]*"/g, `$1${esc(rec.meta_description)}"`)
  .replace(/(<meta (?:property|name)="(?:og:title|twitter:title)" content=")[^"]*"/g, `$1${esc(rec.seo_title)}"`)
  .replace(/build-ai-business-knowledge-assistant/g, slug);
writeFileSync(join(root, "draft-troubleshooting-preview.html"), page);
console.log("wrote draft-troubleshooting-preview.html");
