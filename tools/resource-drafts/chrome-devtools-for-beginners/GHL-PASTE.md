# Chrome DevTools for Beginners: everything to paste into GHL

Status: draft. Not in the CMS (data/content.json), not committed or pushed.
Rebuild the page after any change: `ESBUILD_FROM=C:/Users/ainsh/AppData/Roaming/npm/node_modules/netlify-cli/package.json node tools/resource-drafts/chrome-devtools-for-beginners/build-ghl-page.mjs`
(the old esbuild source, Desktop/uniform, no longer has esbuild).

## 1. Upload to GHL Media

Everything is ready in `ghl-upload/chrome-devtools-for-beginners/`:

| Files | Folder in GHL Media |
|---|---|
| `covers/chrome-devtools-for-beginners.png` (1920×1080) | Resources › faith-works-covers-and-link-previews › covers |
| `link-preview/chrome-devtools-for-beginners.jpg` (1200×630) | Resources › faith-works-covers-and-link-previews › link-preview |
| `article-images/*.png` (6 screenshots) | Resources › faith-works-article-images › faith-works-article-images › chrome-devtools-for-beginners |

Uploaded by the user and verified byte-identical (2026-12-21); already in the built page, header code, record.json and ghl-media.json:

- Cover: https://files.leadconnectorhq.com/file/6b28ac11b5461a1d58f9892e/chrome-devtools-for-beginners.png
- Link preview: https://files.leadconnectorhq.com/file/6b28abfc9e14be218e2b0641/chrome-devtools-for-beginners.jpg
- Screenshots (body.html): elements, device, broken-image, console-error, slow-page, edit-text in the chrome-devtools-for-beginners folder

## 2. The article page

- Duplicate an existing article page (e.g. the SEO basics one)
- Page name: Chrome DevTools for Beginners
- Path: `resources/chrome-devtools-for-beginners`
- Custom code element: paste all of `poc/ghl-cms-pages/dist/resources/chrome-devtools-for-beginners.html`
- Settings → Tracking Code → Header Code: paste all of `poc/ghl-cms-pages/dist/resources/head/chrome-devtools-for-beginners.html`

SEO settings:

- SEO title: Chrome DevTools for Beginners: 5 Checks for Your Website or Landing Page
- SEO description: Use Chrome DevTools without coding to check your website or landing page: phone view, broken images, failing forms, slow photos and new wording.
- Keywords: chrome devtools for beginners, check landing page on mobile, how to use chrome devtools, check website on mobile chrome, find broken images on website, why is my website slow, inspect element chrome
- Social image: https://files.leadconnectorhq.com/file/6b28abfc9e14be218e2b0641/chrome-devtools-for-beginners.jpg

No form on this page (no download kit).
