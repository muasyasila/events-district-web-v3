# Feature Plan: Closing the Gap to the STAR Marketing System

This file compares Events District's actual codebase against the five STAR pillars ([00-index.md](00-index.md)) and lays out what to build, fix, or start next. It's based on a direct audit of the code as of 2026-08-06, not assumptions — every gap below is something that was actually checked for and confirmed missing (or confirmed broken).

**The headline finding:** Positioning and Process are further along than they look, Presence has a solid technical spine, but Progression stops dead at the moment of booking, and People (Traffic) has almost no way to measure what's working. There's also a credibility problem worth fixing before anything else: the site currently _claims_ things (reviews, awards, social accounts) that don't have real infrastructure behind them.

---

## 0. Fix These First — Low Effort, Real Risk

These aren't new features. They're existing claims or dead code that actively work against the STAR framework's own "Congruence" and "Credibility" principles if left as-is. Fix before building anything new.

**All 5 items below fixed 2026-08-06** — see `context/06-progress-tracker.md`'s "STAR Marketing System Audit & 'Fix These First' Remediation" entry for the full detail. Left checked-but-annotated rather than deleted, since the _why_ here is still useful reference for §1-§5 below.

1. - [x] **Fabricated/placeholder structured data in `src/app/layout.tsx`**: `foundingDate: '2014'` (should be 2015, per your own `about` page and product-vision doc), `numberOfEmployees: 15` (your docs say a small team of 3), and an `award` array claiming "Best Event Design Studio - Kenya 2023" / "Wedding Planner of the Year 2023" with zero corroborating evidence anywhere. This is machine-readable data Google reads directly — inconsistent or fabricated schema is a real (not hypothetical) search-penalty risk, and it directly contradicts the framework's Congruence principle. → Fixed: dates/employee count corrected, awards removed, and `founder.name` also corrected (was the generic "Events District Team", now the real founder per `/about`).
2. - [x] **`aggregateRating` schema (4.9★, 150 reviews) has no source.** There's no review-collection flow anywhere in the code generating these numbers. Either wire up a real review pipeline (see §5) and let the number be real, or remove the schema until it is — an unverifiable rating schema is worse than none. → Fixed: removed. Re-add once §5's review-collection flow is built and the number is real.
3. - [x] **Mismatched social handles.** `Footer.tsx`'s real links (Instagram `@events_district254`, a personal TikTok account, a Facebook share-link) don't match the generic `@eventsdistrict` handles baked into `layout.tsx`'s `organizationSchemaString` (`sameAs` block) for Twitter, LinkedIn, and Pinterest — accounts that likely don't belong to this business or don't exist. Update the schema to match reality, and register (or drop the schema reference to) any platform you don't actually run. → Fixed both directions: schema now lists the real Instagram/Facebook/TikTok/YouTube accounts, and `Footer.tsx`'s actual visible TikTok/Facebook links were corrected to the real business accounts too (TikTok was pointing at a personal account). Twitter/LinkedIn/Pinterest dropped until real accounts exist.
4. - [x] **All tracking scripts are inert placeholders**: Google Analytics (`G-XXXXXXXXXX`), Meta Pixel (`YOUR-PIXEL-ID`), Microsoft Clarity (`YOUR-CLARITY-ID`), and every search-console verification code in `layout.tsx` are literal placeholder strings. Right now you cannot see which pages get traffic, which ads convert, or how people scroll/click on your own site. This is the single highest-leverage fix in this whole document — until it's done, every other traffic/conversion decision is a guess. → Removed rather than left as fake IDs (business owner confirmed no real accounts exist yet). **Still an open gap** — removing the placeholders fixed the immediate risk but §4's traffic-measurement gap is unaddressed until real accounts are set up and wired back in.
5. - [x] **Dead/fabricated testimonials.** `TestimonialsSection.tsx`'s 3 testimonials are hardcoded with generic avatar filenames and no link to a real customer or review platform. Either replace with real client quotes (you have real bookings — ask 3 of them) or clearly note internally that these are placeholder until replaced. → Business owner confirmed these are placeholder, not real. Hid the whole section from the homepage (`src/app/page.tsx`) rather than leave fabricated names/quotes/stats visible to real visitors — component file kept on disk for reuse once real testimonials exist.

---

## 1. Positioning

You're in better shape here than the other pillars — a real tagline, documented brand voice, a founder story with named people, and a working tiered-pricing engine already exist. The gap is that none of it has been _tested against real customers_.

1. - [ ] **Run the actual Customer Feedback Call exercise** ([02-positioning.md](02-positioning.md)) — 5-15 calls with real past clients, 15-20 minutes, small incentive (an M-Pesa/voucher amount, not necessarily Amazon). Ask specifically: "have you booked an event planner before?", "if you recommended us to a friend, what would you say?" The goal is a **phrase bank** — real words your clients use — to replace the currently-authored persona copy in `context/00-product-vision.md` with language that's been validated, not guessed. → **Kit built 2026-08-06** (see [customer-feedback-call-kit.md](customer-feedback-call-kit.md)) — script, logistics, and capture template are ready; running the actual 5-15 calls is still on the business owner.
2. - [x] **Add a price-justification narrative per tier.** Essential/Signature/Luxury currently differ by item count and price, but nothing on the site explains _why_ Luxury costs more beyond "more stuff." Add 1-2 sentences per tier tying the price to an outcome (e.g., "Luxury includes a dedicated on-site coordinator so you're never the one solving problems on the day") — this is the "Luxury Price with No Justification" trap the framework warns about, and it's a copy change, not a build. → Fixed 2026-08-06: `QuoteEngineClient.tsx`'s tier cards (the wedding flow — the only quote flow with a full tier comparison) now show a `valueNote` per tier tying price to outcome.
3. - [x] **Write an explicit tone-of-voice reference sheet** (not the product-scope "What We Are NOT Building" list already in `00-product-vision.md`, which is a different thing). One page: how formal, what words to avoid, 3 example sentences in-voice and 3 examples of the wrong voice. This becomes the brief for every future email, ad, and page written — including ones I write for you. → Written 2026-08-06: `context/07-tone-of-voice.md`, marked as a best guess pending real client language from item 1.
4. - [x] **Decide what to do about the fabricated awards** (see §0.1) — if there's a real award or press mention, use it properly (with a link/date); if not, remove the claim entirely rather than leaving a placeholder-sounding one in place. → Already resolved by §0's remediation (awards removed); confirmed 2026-08-06 there's no real award/press mention to add back in.

---

## 2. Presence

The technical foundation (metadata, structured data, sitemap, robots.txt, Vercel Analytics/Speed Insights) is genuinely solid — better than most small-business sites at this stage. The gaps are: no blog, inconsistent image optimization, and (per §0) inert tracking.

1. - [x] **Start a blog** (`src/app/blog`, doesn't exist yet). This is the single biggest missing piece of the whole Presence pillar and it's also the foundation for the People/Traffic content strategy in §4 — they should be planned together, not separately. Even 1 post/month targeting a real awareness-stage question ("how much does a wedding cost in Nairobi," "how far in advance should I book a decorator") starts compounding SEO value that paid ads never will. → Built 2026-08-06: `blog_posts` table + RLS, `/admin/blog` CRUD with a full rich editor (Tiptap, SEO preview panel, draft/publish/schedule, tags, view counter), and the public `/blog`/`/blog/[slug]` pages with OG/Twitter/JSON-LD, RSS, and a reading-progress/ToC/related-posts/share-row treatment. See `context/06-progress-tracker.md`'s "Public Blog" and "Admin Blog CRUD" entries. Still needs a first real post published and a live click-through.
2. - [x] **Convert `sitemap.xml` from a static file to a generated route** (`src/app/sitemap.ts`, Next.js supports this natively) so newly published portfolio projects (now Supabase-backed) and future blog posts are included automatically instead of depending on someone remembering to hand-edit XML. → Done 2026-08-06 as part of the blog build — replaces `public/sitemap.xml`, includes every published post automatically.
3. - [x] **Finish the `next/image` migration** — per your own progress tracker, only 3 of 36 `<img>` usages are on the optimized path. Every unconverted image is slower to load and worse for Core Web Vitals (which Google uses as a ranking signal) than it needs to be. → Partially closed 2026-08-06: converted 4 more (services page + homepage EventShowcase), verified in-browser. 29 remain, mostly admin-only screens (not a Core Web Vitals/SEO concern) plus `PortfolioClient.tsx`'s watermark-protected images (deliberately left alone — see progress tracker).
4. - [ ] **Add real heat-mapping** (Hotjar has a free tier) once the tracking-script fix in §0.4 is done. You cannot know if your quote-builder CTA is below the fold on mobile, or if people are confused by navigation, without watching real sessions. → Still blocked, no real account exists — unchanged.
5. - [x] **Wire `sharp` into the actual admin upload path**, or accept and document that it isn't — right now it's a dependency doing nothing for live uploads, which means every admin-uploaded portfolio/service image ships unoptimized. → Wired in 2026-08-06: `/api/upload` now resizes + converts to webp via `sharp` before every Storage write.

---

## 3. Process

This is your strongest pillar in practice — social proof is placed correctly (next to the CTA), the quote builder is a genuinely strong "representative result" lure by the framework's own definition, and CTAs aren't buried. The gap is credibility depth: no verifiable before/afters, no client logos, thin objection-handling copy.

1. - [ ] **Build 3-5 real before/after case studies** using actual past events (you have portfolio data in Supabase already) — "Here's the raw venue, here's what we delivered, here's what the client said" with a named client (first name + event type is enough, per the framework's "Tim, a 50-year-old fireman" pattern). This is more persuasive than the current portfolio-only gallery because it shows the _transformation_, not just the result.
2. - [ ] **Add explicit objection-handling copy** somewhere in the quote flow or FAQ: are you insured, what happens if it rains (for outdoor setups), what's your cancellation/refund policy, how far in advance do you need to book. Right now a genuine search for "insured/guarantee/licensed" across the codebase returns almost nothing outside vague `about` copy — write the list of 20 reasons someone _wouldn't_ book (per [04-process.md](04-process.md)) and answer the real ones.
3. - [ ] **If you've worked with any recognizable venue, hotel, or corporate client — get their logo on the site** (with permission). This is the cheapest credibility lever in the whole framework and currently unused entirely.
4. - [ ] **Replace the 3 hardcoded testimonials with real ones tied to actual bookings**, ideally with a photo (see §0.5 — this is the same fix, listed here because it's specifically a Process/credibility fix, not just a Positioning integrity one).
5. - [ ] **Audit every lead-capture form for the same class of bug already found and fixed once** (`ContactAtelier.tsx` posting to a dead route, `alert()`-only stub handlers) — this already happened in production undetected; a periodic manual "submit every form on the site and confirm it actually reaches the admin dashboard" check is worth doing after any deploy that touches forms.

---

## 4. People (Traffic)

This is the pillar with the least built. You have solid on-page local SEO (real geo-targeting, real keyword-rich metadata) but almost no way to _measure_ traffic, no content engine, and no attribution.

1. - [ ] **Fix tracking first** (§0.4) — nothing else in this section matters until you can actually see channel performance.
2. - [ ] **Add UTM parameters to every outbound link you control** — social bio links, WhatsApp click-to-chat, any paid ad — and confirm Google Analytics (once real) is capturing `utm_source`/`utm_medium`/`utm_campaign`. Right now a repo-wide search for `utm_` returns nothing; you have no way to know if Instagram or Google is driving your bookings.
3. - [ ] **Do the competitor research exercise from [05-people-traffic.md](05-people-traffic.md)** — pick 2-3 real local competitors, check their Facebook Ad Library presence and (if budget allows) a SEMrush trial for their ranking keywords. This is a one-afternoon exercise, not a build, and it tells you where the actual opportunity is before you spend on ads.
4. - [ ] **Plan the blog (§2.1 above) around AIDA-stage keywords**, not just "what we want to say" — awareness-stage content (planning-cost guides, "how far in advance" timing questions) is what escapes the expensive, competitive bottom-of-funnel keywords the framework specifically calls out.
5. - [ ] **Survey new customers on "where did you hear about us?"** — even a single question added to the post-booking flow (once one exists, see §5) gives you attribution data no analytics tool can, because it captures word-of-mouth and offline referrals that no pixel ever will.

---

## 5. Progression — the biggest structural gap

Everything currently built (the 6-stage quote drip, the newsletter system, admin notifications) fires **before** a booking is confirmed. There is nothing — no email, no automation, no data model — for what happens _after_ someone books or after an event happens. This is the framework's whole "turn customers into fans and advocates" leg, and it's a clean slate.

1. - [ ] **Build a `bookings` table and a minimal post-booking status flow** — right now `/admin/bookings` is a "Coming Soon" placeholder per your own progress tracker, which means there's no data model yet to attach any of the below to. This is the prerequisite for everything else in this section, and probably the single most valuable build in this entire document — it's the foundation Phase 2 (Operational Depth) and Phase 3 (Client Relationship Continuity) both depend on, per your own `00-product-vision.md` roadmap.
2. - [ ] **Add a post-event "how did we do" email**, sent automatically some days after the event date — this is the trigger for real reviews (see next item) and the natural point to ask for feedback while the event is still fresh.
3. - [ ] **Build a real review-request flow**: automated email/WhatsApp message linking to your actual Google Business Profile, sent after the post-event check-in. This is what finally makes the "4.9★ / 150+ reviews" claim (§0.2) true instead of asserted.
4. - [ ] **Build a simple referral-request email**: "who are the 3 people you know planning an event?" sent to happy past clients (gate it on a positive review-flow response if you want to only ask people who are already glowing). This is a template, not a system — the framework's version of this is literally one email.
5. - [ ] **Add a win-back sequence for lapsed leads**, distinct from the pre-booking drip that already ends at Day 15. Someone whose quote expired 90+ days ago and never booked is a different audience than someone mid-decision — a seasonal "still planning something?" email with a fresh offer is cheap to build on top of the existing `email_queue`/Resend infrastructure you already have working.
6. - [ ] **Track repeat clients.** Right now there's no link between a past booking and a new one from the same person — no way to recognize "this is their second event with us" for a loyalty touch (a discount, a priority booking slot, a personal note). This depends on the `bookings` table in item 1.
7. - [ ] **Consider a simple NPS check-in** (one email, one number, sent a few weeks after the event) once the above exists — it's low effort once the automation infrastructure is there, and gives you an ongoing health metric instead of only ever finding out something's wrong when a client complains directly.

---

## Suggested Order of Operations

Not everything here is equal effort or equal value. If it were me prioritizing:

1. **Week 1 — Fix These First (§0).** All five items are hours, not days, and they remove active risk (fabricated schema, broken tracking) rather than adding anything new.
2. **Weeks 2-4 — Progression foundation (§5.1-5.3).** The `bookings` table, a post-event email, and a real review-request flow. This is the highest-leverage build in the whole plan: it's what makes your existing "4.9★" claim true, starts compounding real reviews, and unblocks the referral/loyalty work.
3. **Month 2 — Traffic measurement (§4.1-4.2) + Process credibility (§3.1-3.3).** Once tracking is real, start measuring; in parallel, build 3-5 real case studies and chase any client-logo permissions — both are content work, not engineering, and can happen alongside anything else.
4. **Month 3+ — Content engine (§2.1 blog, §4.3-4.4).** This is the slow-compounding piece — start it once the more urgent fixes are live, not before, since a blog with no review/referral backbone behind it is just traffic with nowhere good to land.
5. **Ongoing — Positioning validation (§1.1) and everything else** — the customer feedback calls, tone-of-voice sheet, and remaining polish items can run continuously in the background alongside all of the above.

---

Back to [index](00-index.md).
