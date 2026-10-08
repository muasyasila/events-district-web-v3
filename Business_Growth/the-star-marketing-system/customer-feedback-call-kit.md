# Customer Feedback Call Kit

Supports [08-feature-plan-recommendations.md §1.1](08-feature-plan-recommendations.md) and the Customer Feedback Call Strategy in [02-positioning.md](02-positioning.md).

## Goal

Right now, the persona copy in `context/00-product-vision.md` and the tone-of-voice guesses in `context/07-tone-of-voice.md` are authored - written by inference from the brand and the site, not from anything a real client has said. This kit exists to close that gap. Run 5-15 short calls with real past clients and capture their **exact words** - not a summary, not a paraphrase - for how they describe Events District, why they booked, what almost stopped them, and how they'd recommend it. That collection of exact phrases is the "phrase bank," and it's the whole point of the exercise. The output is copy input, not a customer-satisfaction survey - don't sell anything on these calls, and don't treat a soft complaint as something to fix live.

Incentive should be a small M-Pesa transfer or a local voucher (a printing shop, a supermarket, a fuel voucher) - not an Amazon gift card, which isn't practically redeemable in Nairobi.

---

## Logistics

- **How many calls:** 5-15. Stop once answers to "how would you describe us to a friend" start repeating each other - that's the signal you've found the real phrase bank, not that you've hit a quota.
- **Call length:** 15-20 minutes. Don't run over - most people gave you a booking's worth of trust, not an hour.
- **Who to call:** Pick a spread, not just the easiest or happiest clients to reach:
  - Mix of event types: at least one wedding, one birthday, one graduation, one picnic client if you have enough delivered events across all four.
  - Mix of tiers: at least one Essential, one Signature, one Luxury (or whatever mix you actually have booked) - pricing perception differs by tier and that's exactly what the "price-justification" gap in §1.2 of the feature plan needs.
  - Mix of recency: a couple of recent bookings (fresh memory) and a couple from further back (do they still remember you positively months later?).
  - Include at least one client you'd consider a harder sell or a mixed experience, not only your best relationships - a phrase bank built only from your happiest clients will overstate how universal that language is.
- **Suggested incentive:** KES 500-1,000 M-Pesa, or an equivalent local voucher. Scale up toward the top of that range for clients you're asking to spend a full 20 minutes with, or for a repeat/higher-tier client whose time is worth more to you to protect the relationship.
- **Who runs it:** The business owner or founder, ideally - clients are more likely to speak candidly to someone they already trust, and the founder is best placed to hear nuance that a phrase bank alone won't capture.

---

## Call Script

### Opening (how to ask for the call)

Ask by WhatsApp or a short call first, not cold - something like:

> "Hi [Name], it's Rodah from Events District. We're working on making things even better for future clients, and honestly the most useful thing for us right now is hearing directly from people who've actually booked with us - not a sales call, we're not asking you to buy anything. Would you have 15-20 minutes sometime this week for a quick call? We'd like to say thank you for your time with [a small M-Pesa amount / voucher]."

Framing notes:

- Say explicitly that this is **not a sales call** and **not a complaint-fixing call** - you want their honest read, not a pitch opportunity.
- If they raise something they were unhappy with, thank them for it and let it sit - don't get defensive or start solving it live. Write it down for later follow-up outside this call.

### Core Questions

Ask these in order, in a normal conversational tone - don't read them like a form.

1. **"Have you booked an event planner or event decorator before?"** (Verbatim - this is intentionally depersonalizing; it tells you if they're comparing you to a real alternative or if you were their first experience with anyone in this category.)
2. "What almost stopped you from booking with us? Was there a moment you hesitated?"
3. "Which package or tier did you go with - Essential, Signature, or Luxury - and what made you choose that one over the others?"
4. "In your own words, how would you describe Events District to someone who's never heard of us?"
5. **"If you had to recommend us to a friend, what would you say?"** (Verbatim - this is the single most valuable answer on the call; let them talk, don't fill the silence.)
6. "Is there anything you'd tell someone who's considering booking us, good or bad, that we haven't asked about?"

### Closing Question - Rating Features

Ask them to rate the importance of each of these to their own decision, on a simple 1-5 scale (1 = didn't matter, 5 = mattered a lot):

- The quote builder (being able to build and price their own event online before talking to anyone)
- The portfolio/gallery (seeing past work before reaching out)
- Pricing transparency (knowing the real cost upfront, not an estimate)
- The tiered packages (Essential / Signature / Luxury as a way to choose)
- Communication and responsiveness (how quickly/clearly the team replied once they reached out)

If they rate something a 1 or 2, ask a quick "why not" - that's often more useful than the number itself.

---

## Phrase Bank Capture Template

Copy this block once per call. Log **exact words** in quotes wherever the client speaks - if you paraphrase, mark it clearly as paraphrase, don't blend it in with real quotes.

```
### Call [n] - [Client Name]

- Event type:
- Tier booked (Essential / Signature / Luxury):
- Event date:
- Call date:

**Q1 - Booked a planner/decorator before?**
> [exact words]

**Q2 - What almost stopped you from booking?**
> [exact words]

**Q3 - Which tier, and why?**
> [exact words]

**Q4 - How would you describe Events District to someone who's never heard of us?**
> [exact words]

**Q5 - If you had to recommend us to a friend, what would you say?**
> [exact words]

**Q6 - Anything else you'd tell someone considering booking us?**
> [exact words]

**Feature ratings (1-5):**
- Quote builder:
- Portfolio/gallery:
- Pricing transparency:
- Tiered packages:
- Communication/responsiveness:

**Notes / anything raised that needs follow-up (not to fix on the call):**
-
```

---

## After 5+ Calls: What To Do With It

1. **Read every Q4 and Q5 answer together, side by side.** Look for words and phrases that repeat across multiple clients, independent of each other - that's your validated phrase bank, not any single client's opinion.
2. **Feed the repeating language back into `context/00-product-vision.md`'s persona sections** (the "User Persona" write-ups under Target Users) - replace the currently-authored pain points/needs language with real client wording wherever it's a better, more specific fit.
3. **Update `context/07-tone-of-voice.md`** once this data exists - specifically the "on-brand words and phrases" list and the three in-voice example sentences - so the tone sheet stops being a best guess and starts being evidence-based.
4. **Cross-reference the feature ratings against the price-justification gap** (feature-plan §1.2) - if pricing transparency or the tiered packages score consistently high, that's a signal to lean into that language in tier copy; if the quote builder scores lower than expected, that's worth investigating separately, not just noting.
5. Keep the raw call notes on file (not committed to the repo, since they contain real client names) - the summarized, anonymized phrase bank is what should end up in `context/00-product-vision.md` and `context/07-tone-of-voice.md`, not verbatim transcripts tied to named clients.
