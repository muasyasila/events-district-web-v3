---
name: quote-pricing-change
description: Guardrails for touching quote pricing, tier, or "Build Your Own" quote calculation logic.
---

## 📋 Where pricing logic lives

- All quote pricing/tier calculation logic belongs in `src/lib/quoteCalculations.ts`. Never scatter
  pricing math across components or route handlers - components call into this file, they don't
  reimplement it.

## 🔒 Writes

- Anonymous quote creation from the public quote builder must go through the existing `create_quote`
  `SECURITY DEFINER` RPC - never a direct table insert/grant from the anon key. If a pricing change
  requires changing what `create_quote` accepts or returns, that's a schema/RPC change.

## ✅ Input validation

- Validate quote builder submissions at the API boundary before they touch Supabase, following the
  existing pattern in `src/lib/emailValidation.ts` (validate-and-format, return a clear `400` on
  invalid input rather than letting bad data reach the RPC).

## 🛑 Stop-and-ask triggers

Per `AGENTS.md`, any of the following is an architectural decision requiring the user's explicit
approval **before writing any code**:

- Changing the quote database schema (tables, columns, the `create_quote` RPC signature).
- Changing pricing/tier business rules that aren't purely a bug fix of existing documented logic
  (e.g. new guest-count tiers, new discount rules) - these are business decisions, not engineering
  ones. Ask rather than guess.
- Anything that would require widening an RLS policy or anon grant to make a pricing change work -
  don't do this; fix the RPC/policy design instead, with approval.

## ✅ Steps for an approved pricing logic change

1. Confirm the change is either a bug fix of already-documented pricing behavior, or has explicit
   business-rule approval from the user.
2. Make the change in `quoteCalculations.ts` only - keep components as thin callers.
3. If the change affects what data `create_quote` needs, stop and propose the RPC change instead of
   working around it client-side.
4. Add/update validation at the API boundary for any new input fields.
5. Run the `finish-feature` skill checklist, with explicit end-to-end verification of the quote
   builder flow (build a quote, confirm price, confirm it saves/emails correctly).
