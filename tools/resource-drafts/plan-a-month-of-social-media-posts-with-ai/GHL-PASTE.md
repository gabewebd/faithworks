# Plan a Month of Social Media Posts With AI: everything to paste into GHL

Status: draft. Not in the CMS (data/content.json), not committed or pushed.

## 1. Upload to GHL Media

| File | On this computer | Folder in GHL Media |
|---|---|---|
| Cover (1920×1080) | `assets/images/resources/plan-a-month-of-social-media-posts-with-ai.png` | Resources › faith-works-covers-and-link-previews › covers |
| Link preview (1200×630) | `tools/resource-drafts/plan-a-month-of-social-media-posts-with-ai/link-preview.jpg` (rename it to `plan-a-month-of-social-media-posts-with-ai.jpg`) | Resources › faith-works-covers-and-link-previews › link-preview |
| Starter kit PDF | `tools/worksheets/Faith-Works-AI-Marketing-Starter-Kit.pdf` | wherever the other kit PDFs are |

Uploaded and verified (byte-identical), already in the built page and header code:

- Cover: https://files.leadconnectorhq.com/file/6b1fffb190e1a6aac9ec4b33/plan-a-month-of-social-media-posts-with-ai.png
- Link preview: https://files.leadconnectorhq.com/file/6b1fffcffab100c120d5fee8/plan-a-month-of-social-media-posts-with-ai.jpg
- PDF: not uploaded yet. Its link goes in the workflow branch (step 3).

## 2. The article page

- Duplicate an existing article page (e.g. the SEO basics one)
- Page name: Plan a Month of Social Media Posts With AI
- Path: `resources/plan-a-month-of-social-media-posts-with-ai`
- Custom code element: paste all of `poc/ghl-cms-pages/dist/resources/plan-a-month-of-social-media-posts-with-ai.html`
- Settings → Tracking Code → Header Code: paste all of `poc/ghl-cms-pages/dist/resources/head/plan-a-month-of-social-media-posts-with-ai.html`

SEO settings:

- SEO title: How to Plan a Month of Social Media Posts With AI
- SEO description: A simple AI marketing system for small businesses: find your voice, sort posts into four pillars and plan 30 ideas in one afternoon. Free starter kit.
- Keywords: plan social media posts with ai, ai marketing for small business, social media content plan, content pillars small business, chatgpt prompts for social media posts
- Social image: https://files.leadconnectorhq.com/file/6b1fffcffab100c120d5fee8/plan-a-month-of-social-media-posts-with-ai.jpg

## 3. The form (already in the page)

The page already includes the shared resource download form (`6tevJJiALsUG7VexbHDT`) inside the
"Get the AI Marketing Starter Kit" card, with:

```html
<iframe class="getlist__form" title="Get the AI Marketing Starter Kit" width="100%" height="146" src="https://api.faithph.ai/widget/form/6tevJJiALsUG7VexbHDT?resource_id=ai-marketing-starter-kit" id="inline-6tevJJiALsUG7VexbHDT" data-fw-size scrolling="no" loading="eager"></iframe>
```

Nothing to change on the form itself. Add a new branch to the resource download workflow:

| Field | Value |
|---|---|
| Resource ID (if/else condition) | `ai-marketing-starter-kit` |
| Resource Title | The AI Marketing Starter Kit |
| Resource Link | the GHL Media link of the PDF |
| Resource Copy | 30 post ideas, 10 copy-paste prompts and a one-page worksheet to plan a month of posts in one afternoon. |
| Tag | download-ai-marketing-starter-kit |

Prompt for GHL's AI Workflow Builder, if you'd rather build the branch that way:

```
In the existing resource download workflow (trigger: Form Submitted, form "Resource Download"), add a new
If/Else branch where the contact field Resource ID equals ai-marketing-starter-kit. In that branch:
1. Update Contact Field: Resource Title = "The AI Marketing Starter Kit"
2. Update Contact Field: Resource Link = [PASTE THE GHL MEDIA LINK OF THE PDF]
3. Update Contact Field: Resource Copy = "30 post ideas, 10 copy-paste prompts and a one-page worksheet to plan a month of posts in one afternoon."
4. Add Tag: download-ai-marketing-starter-kit
5. Send the same resource email the other branches send (it uses the Resource Title, Resource Link and Resource Copy merge fields).
Allow contacts to re-enter the workflow.
```

## 4. Rebuild after changes

```
node tools/resource-drafts/plan-a-month-of-social-media-posts-with-ai/build-ghl-page.mjs   (the page + header code)
node tools/worksheets/build-marketing-kit.mjs                                                (the PDF)
```

The page build doesn't touch any other page in dist/ or js/fw-live.js.
