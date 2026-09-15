---
name: finish-feature
description: Definition-of-Done checklist to run before calling any Events District feature or fix complete.
---

## ✅ Verification (AGENTS.md Step 6)

1. Run `npm run lint` - fix all ESLint warnings that affect correctness.
2. Run `npm run build` - fix all TypeScript errors, no broken imports.
3. Verify the feature works end-to-end in the browser:
   - Public flow (e.g. quote builder) if it's a public-site change.
   - Admin flow (the specific CRUD screen touched) if it's an admin change.

## 📝 Documentation (AGENTS.md Step 7)

4. Update `context/06-progress-tracker.md` with what was completed / is in progress / is blocked
   (create it if it doesn't exist yet - check first with a directory listing rather than assuming).
5. If architecture changed: update `context/02-architecture.md`.
6. If UI/design system changed: update `context/03-ui-context.md`.
7. If coding standards/conventions changed: update `context/04-code-standards.md`.
8. If this was a bug fix logged in `context/current-issues.md`: mark it resolved or remove the
   entry.

## 🚫 Scope discipline

9. Confirm no unrelated files were changed - diff should match the spec/request only.
10. Confirm no scope creep: only the requested feature/fix was built, nothing extra "while in
    there."

## 🔍 Quick invariant re-check

- Every admin route still calls `requireAdmin()` where required.
- Any newly-rendered HTML from user/DB content is sanitized before `dangerouslySetInnerHTML`.
- No secrets referenced in client code.
- No `any` types introduced.

A feature/fix is not done until all of the above pass - see AGENTS.md's "Definition of Done".
