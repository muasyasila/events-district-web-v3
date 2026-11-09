# SEO roadmap

This roadmap is intentionally evidence-led. The current dated findings are in [the baseline audit](./audits/2026-11-05-baseline.md). Items that depend on the real business or account data stay blocked until those facts are confirmed.

## Current status — parked, high priority

SEO work is paused at the owner's request so other work can take priority. Keep this as a high-priority follow-up: resume with Phase 1's remaining verified technical fixes, then complete the crawl and Search Console baseline. Do not treat the source-only fixes as live until they are deployed and checked. Bring this follow-up back up when SEO work resumes or before calling the SEO baseline complete.

## Phase 0 — Confirm the inputs

- [x] Confirm the preferred public hostname as `www.eventsdistrict.co.ke`, matching the live redirect.
- [ ] Confirm actual service areas, event types/capabilities, languages, business hours, and response-time promises before editing public copy or structured data.
- [ ] Confirm whether the owner can access the verified Google Search Console property. A dated export of the last 16 months of Queries and Pages plus the Indexing and Core Web Vitals summaries is sufficient; do not share login credentials.
- [x] Confirm the Google Business Profile is managed and review the owner-provided snapshot.
- [ ] Confirm whether the business serves customers at a staffed location or travels to event venues, plus its full service area and weekly hours.
- [ ] Run a free Screaming Frog crawl of the preferred public host, up to 500 URLs, and save dated exports for internal URLs, response codes, page titles, meta descriptions, canonicals, directives, headings, images, and structured data.

The owner-provided Google Business Profile snapshot indicates that the profile is managed and marked “Complete info,” uses the category “Event management company,” and currently shows “Nairobi and nearby areas.” It also prompts for fresh photos and replies to new reviews. Treat the service-area setting and displayed hours as evidence to reconcile—not as confirmation of the business's full capability or weekly schedule. See the [baseline audit](./audits/2026-11-05-baseline.md).

Search Console export steps are in the [SEO workspace README](./README.md#export-google-search-console-data). No Google login is needed for this work; CSV/Excel exports or screenshots are enough.

## Phase 1 — Fix verified technical problems

1. [x] Align the shared SEO host, root `metadataBase`, item-list/detail canonicals, RSS links, and sitemap URLs with `www`.
2. [x] Give catalog item detail pages self-referencing canonicals and item-specific Open Graph/Twitter title and URL.
3. [ ] Repair or replace the missing root Open Graph, Twitter, and organization-logo image URLs.
4. [x] Remove the broken language alternates; only restore them when localized pages exist and reciprocal links are correct.
5. [x] Add active catalog items and published portfolio projects to the generated sitemap, alongside published blog posts.
6. [x] Remove synthetic `lastmod` dates from static routes; dynamic content uses its actual update date.
7. [ ] Consolidate `public/robots.txt` and `src/app/robots.ts` into one clearly documented source of truth.
8. [ ] Fact-check LocalBusiness/Organization/FAQ structured data and validate representative pages with Google's Rich Results Test and Schema.org Validator.
9. [ ] Deploy and then run a fresh crawl and live checks for canonical tags, sitemap, robots, and sharing images after deployment.
10. [x] Verify HTTPS access, HTTP-to-HTTPS/preferred-host redirects, TLS certificate validation, HSTS, and the production security headers on the public hosts (2026-11-05; see the dated audit).

The checked SEO source items above are **source changes only** until deployed. Other routes still need an inherited-metadata review before Phase 1 is complete. HTTPS is verified live; the Content Security Policy remains report-only, and any enforcement review is a separate security-hardening follow-up rather than an HTTPS blocker.

**Gate:** do not change unresolved business claims until Phase 0 facts are confirmed. Read the relevant Next.js 16 documentation before modifying Metadata API or route behavior.

## Phase 2 — Build search-intent and local visibility

- Use Search Console query/page data to find pages with impressions but weak CTR, relevant queries sitting near page-one positions, and pages receiving clicks that do not produce qualified inquiries.
- Create a keyword-to-page map so each important page has a distinct intent (for example: wedding decor, graduation decor, birthday decor, picnic setup, and corporate events). Treat search phrases as research inputs, not as a reason to stuff keywords into metadata.
- Improve the strongest service and portfolio pages with original project details, locations only where accurate, real images with meaningful alt text, clear service scope, FAQs that match visible content, and contextual links to the relevant quote or contact action.
- Create blog briefs from real client questions and Search Console demand. Each article should answer one useful question, show Events District expertise, link to related services/portfolio, and use a relevant quote CTA.
- Improve local visibility through a complete and accurate Google Business Profile, consistent name/address/phone details where public, real project photos, and an ethical process for requesting/responding to reviews.
- Refresh the Google Business Profile's event photos (the supplied snapshot says the last photos were added 173 days ago) and respond to any outstanding reviews; use only genuine recent work and personal, accurate replies.
- Do not create thin city landing pages, fabricated reviews, or unsupported event/service claims.

## Phase 3 — Improve performance, accessibility, and lead measurement

- Use PageSpeed Insights field data and Lighthouse lab runs on the homepage, major service pages, portfolio details, and quote entry pages. Prioritize Core Web Vitals and mobile usability issues that affect actual users.
- Crawl for missing/weak image alt text, broken internal links, redirect chains, missing or duplicated titles/descriptions, heading structure, and orphan/low-link pages; fix those that affect discovery or users.
- Define a small conversion funnel: organic landing page → relevant service/portfolio view → quote start → quote save or consultation request.
- Use Search Console for organic search outcomes and the existing Vercel Analytics for basic site traffic. Add more event analytics only after the owner chooses a provider and confirms the privacy/consent requirements; never add placeholder measurement IDs.
- Review referral/link opportunities and brand mentions using free Search Console/Bing reports and manual research. Paid link-metric subscriptions are optional, not a prerequisite.

## Monthly operating rhythm

1. Export Search Console Queries and Pages for the previous 28 days and compare with the prior period; annotate seasonality and site changes.
2. Check indexing and sitemap status, inspect unexplained drops, and validate newly published high-priority pages.
3. Run a free crawl (within 500 URLs); compare key issues and URLs with the previous saved export.
4. Check PageSpeed Insights on the most important mobile landing pages.
5. Publish or improve one useful page/article based on proven search intent and real business capability.
6. Record the change, evidence, result, and next action here and in the relevant dated audit.

## Beyond Screaming Frog

Screaming Frog is excellent for crawling URLs and inspecting page-level technical signals. The following SEO work requires other data or business activity:

| Need                                                                     | Free starting point                                                             | What we can do together                                                                                          |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Search queries, clicks, impressions, index coverage, canonical selection | Google Search Console                                                           | Analyze exports, prioritize pages/queries, spot indexing problems, and measure changes.                          |
| Local map visibility, customer reviews, service-area accuracy            | Google Business Profile                                                         | Audit completeness and consistency, create a truthful improvement checklist, and draft review-response guidance. |
| Search demand and topic planning                                         | Google Trends, Search Console, client questions                                 | Build an intent-to-page map and useful editorial briefs without buying a keyword suite.                          |
| Core Web Vitals and mobile user experience                               | PageSpeed Insights, Lighthouse                                                  | Prioritize actual field and lab issues and implement verified code improvements.                                 |
| Rich-result eligibility                                                  | Google Rich Results Test, Schema.org Validator                                  | Validate existing markup and keep it consistent with visible, accurate page content.                             |
| Organic lead conversion                                                  | Search Console plus existing Vercel Analytics; optional consent-aware analytics | Define quote/consultation funnel measures and implement approved events without exposing PII.                    |
| Reputation, citations, partnerships, and links                           | Manual research and free webmaster reports                                      | Identify relevant local relationships and improve trustworthy mentions; no paid link schemes.                    |

## Done criteria for an SEO change

- The issue and expected user/search outcome are documented with evidence.
- The relevant implementation follows project architecture and confirmed business facts.
- Lint/build (and focused tests where applicable) pass for code changes.
- The live page/crawl verifies the exact intended result after deployment.
- The dated report and this roadmap record what changed and what should be measured next.
