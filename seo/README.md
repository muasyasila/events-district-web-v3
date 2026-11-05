# SEO workspace

This folder is the living record of Events District's search-engine optimization work. It keeps verified findings, decisions, and progress together so audits do not need to be reconstructed from chat history.

## What this covers

- Technical SEO: crawlability, indexability, canonicals, redirects, sitemaps, metadata, structured data, and broken assets.
- On-page and content SEO: search intent, page titles, headings, useful copy, internal links, and image descriptions.
- Local SEO: accurate business details, Google Business Profile, service-area relevance, reviews, and local discovery.
- Performance and accessibility: mobile usability, Core Web Vitals, image performance, and inclusive page content.
- Measurement and conversion: Google Search Console trends and organic visits that become quote requests or consultations.

Screaming Frog is a crawler, not a complete SEO program. It can expose technical page-level issues; it does not replace Search Console, customer research, local reputation work, accurate business information, or conversion measurement.

## Current documents

- [Baseline audit](./audits/2026-11-05-baseline.md) — dated, evidence-based review of source code and publicly reachable production pages.
- [Roadmap](./roadmap.md) — prioritized fixes and ongoing work, including no-cost ways to go beyond a crawler.
- Reusable audit instructions: [SEO audit skill](../.claude/skills/seo-audit/SKILL.md).

## No-cost toolset

No paid SEO subscription is required to begin:

- **Screaming Frog SEO Spider Free** — desktop crawl capped at 500 URLs. The current official pricing page describes the free edition and its limit; check it again before each audit because feature entitlements and prices can change. A site crawl and saved CSV exports are enough for the first technical passes.
- **Google Search Console** — query impressions, clicks, click-through rate, average position, indexing reports, URL inspection, and sitemap submission. A Google verification HTML file is present in `public/`, but access to the actual Search Console property has not been confirmed.
- **Google Business Profile** — local business details, service information, photos, and review management, if the business has/qualifies for a profile.
- **PageSpeed Insights and Lighthouse** — performance and mobile checks.
- **Google Rich Results Test and Schema.org Validator** — structured-data validation.
- **Google Trends and Bing Webmaster Tools** — supplementary free topic and search diagnostics.

We can crawl and analyze Screaming Frog exports here; this does not require the paid licence or sharing account passwords. Do not send passwords, API keys, or customer data. Share a limited CSV/export or screenshots when account-only data is needed.

## Export Google Search Console data

1. Open [Google Search Console](https://search.google.com/search-console) while signed in to the Google account that manages the website.
2. Use the property selector at the upper left. Choose the **Domain** property for `eventsdistrict.co.ke` if available; otherwise choose the URL-prefix property matching the confirmed canonical host, currently `https://www.eventsdistrict.co.ke/`.
3. Open **Performance → Search results**, set the date range to **Last 16 months**, and apply it.
4. Select the **Queries** tab and use **Export** at the top of the report. Repeat with the **Pages** tab. CSV, Excel, or Google Sheets exports are all fine.
5. Also share screenshots or exports of **Indexing → Pages**, **Sitemaps**, and **Experience → Core Web Vitals**. For a specific URL, use **URL inspection** and include the indexing result plus Google's selected canonical.
6. Attach the exports here. Do not share your Google password or grant access to personal accounts. If the property is missing, ask an existing owner to add your Google account under **Settings → Users and permissions**.

The Queries and Pages exports are the most useful first step. They show actual search performance; the codebase and a crawler cannot supply this data.

## Repeatable audit process

1. Read the latest baseline and roadmap; check the current project instructions and relevant application code.
2. Crawl the public preferred host only. Exclude admin/API routes and private quote links. Respect robots rules and use a modest crawl speed.
3. Use the free crawler to inspect status codes, redirects, page titles/descriptions, canonicals, robots directives, headings, duplicate content, internal links, image alt text, and structured data. Stay within the 500-URL free limit; save crawl settings and CSV exports with the audit date.
4. Separately inspect the live `robots.txt` and XML sitemap, and test a small sample of important pages, including dynamically generated item, portfolio, and blog pages.
5. Use Search Console for actual query, page, indexing, and click data. Use PageSpeed Insights for field performance and Lighthouse for repeatable lab checks. Never infer rankings, traffic, or conversions from source code alone.
6. Record each observation as one of:
   - **Verified in source** — present in tracked application files.
   - **Verified live** — observed on the production URL on the audit date.
   - **Needs owner confirmation** — depends on real services, service areas, hours, languages, or other business facts.
   - **Needs account data** — requires Search Console, Business Profile, or analytics access/export.
7. Prioritize user/business impact, not tool warnings alone. Give each finding an owner, evidence, status, and next action in the roadmap.
8. Re-crawl after changes and compare exports. Keep old dated reports; update the roadmap status rather than erasing completed work.

## Guardrails

- Do not invent awards, event counts, reviews, business hours, service areas, response-time promises, or language support.
- Do not create thin city pages for places the business does not genuinely serve.
- Do not add keyword lists, tracking IDs, or structured data as a substitute for useful page content.
- Do not change the canonical host, business facts, or schema claims without confirming them with the owner.
- Keep saved-quote pages noindex; never expose or publish customer quote URLs in public SEO reports.
- Do not add paid dependencies or tracking scripts with placeholder IDs. Confirm privacy/consent requirements before adding analytics.
- For any Next.js metadata or routing change, read the matching Next.js 16 guide under `node_modules/next/dist/docs/` first.

## Official references

- [Screaming Frog SEO Spider pricing](https://www.screamingfrog.co.uk/seo-spider/pricing/)
- [Screaming Frog SEO Spider feature overview](https://www.screamingfrog.co.uk/seo-spider/)
- [Google Search Console](https://search.google.com/search-console/about)
- [Google sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview)
- [Google canonical URL guidance](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls)
- [Google localized-version guidance](https://developers.google.com/search/docs/specialty/international/localized-versions)
- [Google LocalBusiness structured data](https://developers.google.com/search/docs/appearance/structured-data/local-business)
- [Google's note on the keywords meta tag](https://developers.google.com/search/blog/2009/09/google-does-not-use-keywords-meta-tag)
