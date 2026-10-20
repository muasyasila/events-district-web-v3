# UI Context: Events District

## Design Philosophy

Events District's interface is not a utilitarian SaaS dashboard - the public site is a **premium editorial brand experience**, and the admin dashboard is a **calm, on-brand back office** built for a small internal team. These are two different registers sharing one design language, not one uniform component kit reused everywhere.

The public site should feel like:

- **Considered, not templated** - editorial typography, generous whitespace, motion that feels intentional
- **Luxury, not loud** - a restrained gold accent against near-black/near-white, not saturated brand colors
- **Trustworthy** - this is often a prospective client's first impression of the business (see `context/00-product-vision.md`)

The admin dashboard should feel like:

- **Immediately usable** by non-technical staff, with no training
- **Consistent with the brand** (same gold accent, same typography system) without trying to be "beautiful" - it's a tool, not a showcase
- **Calm under real data** - tables, pagination, empty states, and loading skeletons that don't jitter or surprise

---

## Design Principles

### Editorial Restraint (Public Site)

- Light font weights (`font-light`) for headings, not bold
- Gold accents used sparingly - for the word or phrase that matters, not entire blocks
- One dominant visual idea per section, generous vertical spacing between sections (`py-16 md:py-20` is the common section rhythm)
- Gradient italic headline accents receive a small inline-end padding in `globals.css` so the final glyph is not clipped; split headline layouts should give the headline the larger column and allow it to shrink and wrap cleanly.

### Utilitarian Clarity (Admin)

- One primary action per screen/table
- Tables + pagination for anything list-shaped, not infinite unstyled dumps
- Skeleton loading over blank screens; `ComingSoon` placeholders for unbuilt sections (see `context/01-project-overview.md`) rather than a broken or missing page

### Consistency Across Both Registers

- Both use the same CSS variables (`--background`, `--foreground`, the `--gold-*` set) and the same icon library (Lucide)
- Both support light/dark mode via the same `useGold()` / `next-themes` mechanism
- Neither uses shadcn/ui - every component is hand-built in `src/components/ui`, `home`, `admin`, `quote`, `layout` (`AGENTS.md` UI Rules)

### Feedback

- Async actions show a spinner (`Loader2` + `animate-spin`) and disable the triggering button
- Destructive actions go through the existing `useConfirm()` hook / `ConfirmDialog`, never a native `confirm()`
- Success/error feedback uses `sonner`'s `toast()` - already a real dependency and already in use (`BuildYourOwn.tsx`, `ImageUpload.tsx`, admin settings/items/login pages, all four quote-flow client components), not an aspirational addition

---

## Icon Policy (No Emojis)

**Emojis are not used anywhere in this codebase's UI** - every icon observed across `src/components` is a Lucide React icon (`lucide-react`, already a dependency). Keep it that way: no emoji in empty states, buttons, toasts, badges, navigation, or admin copy.

| Situation           | Icon used in this codebase                                                        |
| ------------------- | --------------------------------------------------------------------------------- |
| Empty admin list    | A relevant `LucideIcon` passed into `EmptyState` (e.g. `Inbox`, `Users`)          |
| Unbuilt feature     | `ComingSoon` component, icon passed as a prop (e.g. `CalendarClock` for Bookings) |
| Destructive confirm | `AlertTriangle` (`ConfirmDialog`, `variant="danger"`)                             |
| Loading             | `Loader2` with `animate-spin`                                                     |
| Theme toggle        | `Sun` / `Moon` (`ThemeToggle.tsx`)                                                |
| Pagination          | `ChevronLeft` / `ChevronRight`                                                    |

**Why:** matches the brand's editorial, premium positioning (`context/00-product-vision.md`'s Brand Voice) - emojis read as informal and render inconsistently across platforms; Lucide icons are themeable via `currentColor`/Tailwind and consistent everywhere.

---

## Color System

Colors are CSS variables defined in `src/app/globals.css` and consumed via `tailwind.config.js` and the `useGold()` hook (`src/hooks/useGold.ts`) - **never a raw hex value in a component**, per `AGENTS.md`'s "no hardcoded colors" rule.

### Core Tokens (`:root` / `.dark` in `globals.css`)

| Variable             | Light value   | Dark value    | Tailwind access                                            |
| -------------------- | ------------- | ------------- | ---------------------------------------------------------- |
| `--background`       | `255 255 255` | `10 10 10`    | `bg-background`                                            |
| `--foreground`       | `10 10 10`    | `245 245 245` | `text-foreground`                                          |
| `--foreground-muted` | `40 40 40`    | `160 160 160` | `text-foreground-muted`                                    |
| `--border`           | `0 0 0`       | `255 255 255` | used via `rgba(var(--border), 0.1)` in the global `*` rule |

Note these are **RGB triplets**, not hex - that's what lets Tailwind apply arbitrary opacity via `rgb(var(--background))`. In practice, most components reach for `text-foreground/40`, `text-foreground/50`, `text-foreground/70` opacity variants directly rather than `text-foreground-muted` - both exist, but the `/NN` opacity pattern is the dominant convention seen across the codebase (e.g. `EmptyState`, `Pagination`, `AboutPage`).

### Brand Accent - Gold

| Variable          | Light                                                            | Dark                |
| ----------------- | ---------------------------------------------------------------- | ------------------- |
| `--gold-light`    | `#D4AF37`                                                        | `#FFD700`           |
| `--gold-dark`     | `#FFD700`                                                        | `#D4AF37`           |
| `--gold-metallic` | `linear-gradient(135deg, #D4AF37 0%, #FFF2A8 50%, #D4AF37 100%)` | brighter equivalent |
| `--gold-border`   | `rgba(212, 175, 55, 0.22)`                                       | same                |
| `--gold-shadow`   | `rgba(212, 175, 55, 0.18)`                                       | same                |
| `--gold-glow`     | `rgba(212, 175, 55, 0.07)`                                       | same                |

These are consumed almost exclusively through `useGold()`, not by referencing the CSS variable name directly in a component:

```tsx
// src/hooks/useGold.ts - the actual, real implementation
export function useGold() {
  const { theme, resolvedTheme } = useTheme()
  return {
    isDark: theme === 'dark' || resolvedTheme === 'dark',
    colors: {
      light: 'var(--gold-light)',
      metallic: 'var(--gold-metallic)',
      border: 'var(--gold-border)',
      shadow: 'var(--gold-shadow)',
      glow: 'var(--gold-glow)',
    },
    getMetallicStyle: () => ({ background: 'var(--gold-metallic)' }),
    getBorderStyle: () => ({ borderColor: 'var(--gold-border)' }),
    getShadowStyle: () => ({ boxShadow: `0 4px 20px var(--gold-shadow)` }),
  }
}
```

Usage is inline `style={{ ... }}` fed by `gold.colors.border` / `gold.getMetallicStyle()`, not a Tailwind class like `border-gold` for most cases - `tailwind.config.js` does expose `border-gold`, `bg-gold-metallic`, `shadow-gold`/`shadow-gold-lg` as real utilities, but `useGold()` is the more common call site across the admin components read for this document.

### No Semantic Status Tokens Exist Yet

Unlike a typical dashboard design system, there is **no** `success`/`warning`/`error`/`info` token set defined in `tailwind.config.js` or `globals.css`. Where a component needs a "danger" treatment, it currently reaches for a raw Tailwind color directly:

```tsx
// src/components/admin/ConfirmDialog.tsx - real code, danger variant
<div className="shrink-0 w-9 h-9 rounded-full bg-red-500/10 flex items-center justify-center">
  <AlertTriangle size={16} className="text-red-500" />
</div>
// ...
className={isDanger ? 'bg-red-500 text-white hover:bg-red-600' : 'text-black'}
```

This is a real, small inconsistency against `AGENTS.md`'s "no hardcoded colors" rule as literally written - noted here rather than silently changed. If bookings/status badges (a plausible near-future feature, per `context/01-project-overview.md`) need Confirmed/Pending/Cancelled/Completed-style coloring, that's the moment to introduce real `--success`/`--warning`/`--error` tokens rather than adding more one-off `red-500`/`green-500` references.

---

## Typography

**Fonts** (`src/app/layout.tsx`, via `next/font/google`):

- **Inter** (`--font-inter`) - body text, UI labels
- **Playfair Display** (`--font-playfair`) - used for the italic gold display phrases seen on marketing pages (e.g. "we _compose experiences_")

**Observed scale** (from `about/page.tsx`, `BrandStatement.tsx`, and admin pages - there is no single documented type-scale file; this is the pattern as used):

| Role                    | Example classes                                                                | Where                                             |
| ----------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------- |
| Hero / display heading  | `text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-light`                      | Page heroes (About, Services)                     |
| Section heading         | `text-2xl md:text-3xl font-light`                                              | Section titles across marketing pages             |
| Card/subsection heading | `text-lg` / `text-xl font-light` or `font-medium`                              | Team cards, admin page headers                    |
| Body copy               | `text-sm` / `text-base`, `text-foreground/60`                                  | Paragraph copy                                    |
| Micro-label (uppercase) | `text-[9px]` to `text-[11px] uppercase tracking-[0.35em]` or `tracking-widest` | `SectionLabel`, badges, button text               |
| Admin page title        | `text-2xl font-light text-foreground`                                          | Every `/admin/*` page header (consistent pattern) |
| Admin page subtitle     | `text-sm text-foreground/40`                                                   | Directly under the admin page title               |

**Italic + gold accent phrase** is the signature marketing-page pattern:

```tsx
<h2 className="text-2xl md:text-3xl font-light text-foreground">
  A story of passion,{' '}
  <span className="italic" style={{ color: 'var(--gold-light)' }}>
    cake and creativity.
  </span>
</h2>
```

**Uppercase tracked micro-labels** (`SectionLabel` in `src/components/ui/SectionLabel.tsx`, reimplemented locally in a few pages) precede most section headings - a thin `GoldRule` + small uppercase tracked text, e.g. "The Atelier", "Our Journey".

---

## Spacing & Layout

- **Marketing page container:** `max-w-6xl mx-auto px-4 md:px-6 lg:px-8` is the dominant pattern (About, Services, BrandStatement); narrower content blocks use `max-w-3xl` or `max-w-2xl`
- **Section vertical rhythm:** `py-16 md:py-20` between major sections; `py-20 md:py-28` for a hero
- **Admin content:** no fixed max-width container - pages render directly inside the sidebar layout's content area
- **Border radius:** `rounded-full` for buttons/badges/pagination controls, `rounded-2xl` for cards/panels/dialogs, `rounded-xl` for smaller cards
- **No formal spacing-token table** (e.g. no `spacing.4 = 16px` doc) - spacing follows default Tailwind scale used directly (`gap-3`, `gap-6`, `p-6`, `mb-4`, etc.)

---

## Components (Real, Not Aspirational)

Everything below already exists in the codebase - this section documents the current design system, it doesn't propose one.

### Blog Social Embeds

Blog social content uses a player-first editorial block. Supported standalone URLs are converted to
on-site iframe embeds for YouTube, Instagram, Facebook, Pinterest, X/Twitter, and TikTok. The
original platform link remains as a secondary "View on ..." action below the embed. Approved iframe
hosts are allowlisted in `src/lib/sanitizeHtml.ts`; arbitrary iframe sources remain blocked.

### Buttons

There is no shared `<Button>` component - buttons are hand-styled per call site, but converge on one visual language:

**Primary (gold metallic pill)**

```tsx
// src/components/ui/GoldElements.tsx - GoldButton, real
<button
  className="px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-widest text-black transition-all hover:scale-105"
  style={{ background: 'var(--gold-metallic)', boxShadow: `0 4px 16px var(--gold-shadow)` }}
>
  {children}
</button>
```

Text is always **black** on the gold gradient, regardless of light/dark theme - that's a deliberate, consistent choice across every gold CTA observed.

**Secondary (outline)**

```tsx
<Link
  className="px-6 md:px-8 py-2.5 md:py-3 rounded-full text-[9px] md:text-[10px] uppercase tracking-widest border transition-all hover:bg-foreground/5"
  style={{ borderColor: 'var(--gold-border)' }}
>
  View Our Work
</Link>
```

**Destructive**

```tsx
// ConfirmDialog's danger variant - raw red, see "No Semantic Status Tokens" above
className = 'bg-red-500 text-white hover:bg-red-600'
```

**Button rules actually followed in the codebase:**

- Pill shape (`rounded-full`) for every button/link CTA - no square/rounded-rect buttons observed
- Uppercase, tracked, small text (`text-[9px]` to `text-xs`) - never a large sentence-case label
- `disabled:opacity-50` / `disabled:opacity-60` during loading; pair with `Loader2` when the action is async

### Outbound Email CTAs

Transactional and campaign email CTAs use the shared `.button` treatment from
`src/lib/emailStyles.ts`: a high-contrast gold button with sentence-case text, a generous tap
target, and softly rounded corners. `wrapInEmailTemplate()` adds the button style inline as well
as in the email stylesheet because email clients vary in their support for embedded CSS.

Email templates use one borderless, single-column layout capped at 600px, with presentation
tables only for email-client-safe structure. They must not add a framed card around the content.
The shared shell declares light and dark color schemes and provides a dark-mode stylesheet; keep
text legible in both modes and avoid forcing a light-only canvas. Critical layout and CTA styles
remain inline for email-client compatibility. Avoid emoji; outbound subjects and HTML are
stripped of emoji at the shared sending boundary. Use plain text labels rather than decorative
icons, since email-client support for icon fonts and SVG is inconsistent.

### Cards / Panels

```tsx
// Common pattern across ComingSoon, journey milestones, team cards
<div
  className="rounded-2xl border p-6 md:p-8"
  style={{ borderColor: gold.colors.border, background: gold.colors.glow }}
/>
```

### Confirmation Dialogs

Real, hand-built - **not** shadcn's `AlertDialog`. Use the existing `useConfirm()` hook rather than a native `confirm()` or a new dialog implementation:

```tsx
// src/hooks/useConfirm.tsx - real code
const { confirm, dialog } = useConfirm()
// ...
const ok = await confirm({
  title: 'Delete this item?',
  description: 'This cannot be undone.',
  variant: 'danger',
})
if (ok) {
  /* proceed */
}
// render {dialog} once, near the top of the component tree
```

`ConfirmDialog` (`src/components/admin/ConfirmDialog.tsx`) is framer-motion animated (`AnimatePresence`), supports `variant: 'default' | 'danger'`, and shows a `Loader2` spinner via its `loading` prop during an in-flight confirm action.

### Toasts

`sonner` is a real dependency, already wired into `BuildYourOwn.tsx`, `ImageUpload.tsx`, the admin settings/items/login pages, and all four quote-flow client components. Use `toast()` from `sonner` for async success/error feedback - don't introduce a second toast library or `alert()`/`window.confirm()`.

### Empty States

```tsx
// src/components/admin/EmptyState.tsx - real code
<EmptyState
  icon={Inbox}
  title="No items yet"
  description="..."
  action={<GoldButton>Add Item</GoldButton>}
/>
```

Icon sits in a `gold.colors.glow`-tinted circle, muted (`text-foreground/30`) - calm, not alarming, matching the "Feedback" principle above.

### "Coming Soon" Placeholder

Used today for `/admin/bookings` and `/admin/users` (see `context/01-project-overview.md`) - the sanctioned pattern for a scaffolded-but-unbuilt admin section, not a broken page:

```tsx
// src/components/admin/ComingSoon.tsx - real code
<ComingSoon
  icon={CalendarClock}
  title="Bookings management is on the way"
  description="Track event dates, assign staff, and manage scheduling - right from here."
/>
```

### Loading Skeletons

```tsx
// src/components/admin/Skeleton.tsx - the entire real implementation
export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-foreground/10 ${className}`} />
}
```

Compose with explicit width/height classes at the call site (e.g. `<Skeleton className="h-4 w-3/4" />`) - there's no pre-built skeleton row/card variant, just this one primitive.

### Pagination

Real, custom-built (`src/components/admin/Pagination.tsx`) - numbered pill buttons (current page gets the gold metallic fill), a 5-page sliding window, `ChevronLeft`/`ChevronRight` with `aria-label`s, and a "Showing X–Y of Z" caption. Renders `null` when there's only one page. Use this for any admin list rather than building a new pager.

### Image Upload & Protection

- `ImageUpload.tsx` - the only upload path, calls `/api/upload` via `adminFetch()` (see `context/02-architecture.md`)
- The homepage includes a three-project portfolio preview near the top of the page, with each card linking to its project detail and a clear action to the full portfolio.
- Portfolio photos are shown without a centered or hover overlay; a copyright/permission notice appears below portfolio images so the work remains unobstructed.
- Portfolio and homepage showcase images show a dimension-preserving loading placeholder until loaded, and an unavailable state if loading fails.
- Project detail pages let visitors submit an event-specific enquiry without leaving the page; requests appear in the admin consultation dashboard with the project title and link.
- `ProtectImages.tsx` blocks some context-menu, drag, copy, and selection actions on the portfolio page. These browser-side measures are only deterrents; they cannot prevent screenshots or reliably detect them.

### Admin Shell

- `AdminSidebar.tsx` (desktop, `lg:` and up) - collapsible (256px ↔ 76px), gold-bordered, collapse toggle is an icon-only button with `aria-label`
- `MobileNavDrawer.tsx` - the mobile equivalent below `lg:`
- `AdminHeader.tsx`, `AdminSidebarNav.tsx`, `Breadcrumbs.tsx` - supporting shell pieces
- Every admin page follows the same header pattern: `text-2xl font-light` title + `text-sm text-foreground/40` subtitle, seen identically in Bookings, Users, and every real CRUD page

---

## Theming (Light/Dark)

- `next-themes`' `ThemeProvider` wraps the app (`layout.tsx`); dark mode is class-based (`darkMode: 'class'` in `tailwind.config.js`), toggled via `.dark` on the root, not a media-query-only approach
- `ThemeToggle.tsx` is the real, existing toggle - `Sun`/`Moon` icon swap, guards against SSR flash with a `mounted` check before rendering the real icon
- Every gold value flips light/dark inside the `.dark` block in `globals.css` - components never branch on `isDark` themselves except where `useGold().isDark` is read for a genuinely different (not just recolored) treatment

---

## Icons Reference (Lucide, as actually used)

| Icon                                  | Real usage observed                 |
| ------------------------------------- | ----------------------------------- |
| `AlertTriangle`                       | Danger confirm dialogs              |
| `Loader2` (`animate-spin`)            | Any in-flight async action          |
| `ChevronLeft` / `ChevronRight`        | Pagination, sidebar collapse toggle |
| `Sun` / `Moon`                        | Theme toggle                        |
| `CalendarClock`                       | Bookings "Coming Soon"              |
| `Crown`, `Heart`, `Palette`, `Shield` | About page core values / stats      |
| `Cake`, `PartyPopper`                 | About page journey milestones       |
| `Code`, `DollarSign`                  | Team member role icons              |

Icon sizing is passed as a numeric `size` prop (Lucide's own API - e.g. `size={16}`, `size={24}`), not a Tailwind `w-*/h-*` class, in every real usage seen. Follow that convention rather than introducing `className="w-5 h-5"` sizing.

---

## Responsive Behavior

No documented breakpoint table exists - the codebase uses Tailwind's defaults directly (`sm`, `md`, `lg`, `xl`) per-component rather than a fixed named system. Observed conventions:

- Admin sidebar: hidden below `lg`, replaced by `MobileNavDrawer`
- Marketing grids: `grid-cols-1` → `md:grid-cols-2` or `md:grid-cols-3` → occasionally `lg:grid-cols-3`/`lg:grid-cols-4`
- The catalog cart popover is viewport-aligned below the mobile header to prevent clipping at narrow widths; desktop cart popovers remain anchored to their trigger.
- Quote-builder consultation and custom-quote action cards stay stacked through `md` and switch to two columns at `lg` to preserve readable tablet layouts.
- Font sizes commonly step across 2–3 breakpoints on hero text (`text-4xl sm:text-5xl md:text-6xl lg:text-7xl`)
- `viewport` metadata (`layout.tsx`) explicitly keeps `userScalable: true` and `maximumScale: 5` - don't disable pinch-zoom

---

## Accessibility

Per `AGENTS.md`'s UI Rules - WCAG-conscious, especially on the public marketing pages:

- Icon-only buttons carry `aria-label` in every instance checked (`Pagination`'s prev/next, `AdminSidebar`'s collapse toggle, `ThemeToggle`) - keep this up for any new icon-only control
- Alt text on images (`about/page.tsx` team photos use `alt={member.name}`)
- Focus states: not separately documented - inherit browser defaults plus whatever Tailwind's default focus-visible ring provides; no custom focus-ring token exists today
- `ConfirmDialog` traps interaction behind a click-outside-to-cancel backdrop (`onClick={onCancel}` on the overlay, `stopPropagation` on the panel) - a reasonable modal pattern, though not verified against full keyboard-trap/Escape-to-close behavior

---

## Animation

Framer Motion is used throughout the marketing pages (`motion.div`, `AnimatePresence`, `useInView`) and in a few admin components (`ConfirmDialog`). Observed conventions:

- Entrance: `initial={{ opacity: 0, y: 20 }}` → `animate/whileInView={{ opacity: 1, y: 0 }}`, `viewport={{ once: true }}` so section reveals don't replay on scroll-back
- Durations around `0.6–0.8s` with an eased curve (`[0.19, 1, 0.22, 1]` seen in `BrandStatement.tsx`) for marketing reveals; snappier `0.2s` defaults for admin micro-interactions (sidebar collapse)
- No explicit `prefers-reduced-motion` handling was found in the files reviewed - worth flagging as a gap rather than assuming it's handled

---

## What This Codebase Does NOT Use

Called out explicitly since the natural instinct (from more common Next.js/Tailwind templates) would be to reach for these:

- ❌ shadcn/ui or any other component library (`AGENTS.md` UI Rules)
- ❌ Zod-driven form components - forms are hand-built controlled inputs
- ❌ A shared `<Button>`/`<Card>`/`<Input>` primitive component - styling is repeated per call site today (see Recommendations)
- ❌ CSS-in-JS beyond inline `style={{ ... }}` for CSS-variable-driven values (which is the deliberate pattern for gold accents, not an anti-pattern here)
- ❌ A documented, named spacing/breakpoint token scale

---

## Recommendations

Observations from reviewing the real components, not requests - flagged for the owner to prioritize or dismiss.

### 1. No Shared Button Primitive

Every button is hand-styled at its call site. `GoldButton` exists in `src/components/ui/GoldElements.tsx` and is a good primary-button primitive already - but the outline/secondary and destructive variants aren't similarly centralized. Extracting a small `Button` with `variant="primary" | "outline" | "danger"` (reusing the exact classes already in use) would remove repetition without introducing shadcn.

### 2. Formalize Status/Semantic Colors Before Bookings Ships

If `/admin/bookings` moves past its "Coming Soon" placeholder and needs status coloring (Confirmed/Pending/Cancelled/Completed, per `context/01-project-overview.md`'s Future Modules), define real `--success`/`--warning`/`--error` CSS variables now rather than expanding the current ad hoc `red-500` usage in `ConfirmDialog`.

### 3. `prefers-reduced-motion` Isn't Handled

None of the Framer Motion usage reviewed guards against reduced-motion preference. Worth a small wrapper or a global check before shipping more motion-heavy sections.

### 4. Icon Sizing Convention Is Implicit

Numeric `size` props are used consistently, but there's no documented standard size per context (nav icon vs. button icon vs. empty-state icon) - the values above (16 for confirm-dialog icons, 24–26 for empty-state/coming-soon icons) are what's actually used; worth writing down explicitly if more contributors join.

### 5. Destructive Actions Are Already Handled Well

Worth stating positively, not just as a gap: `useConfirm()`/`ConfirmDialog` already routes every destructive action through a real, accessible confirmation flow - this is a genuinely good existing pattern and new destructive actions should keep using it rather than reinventing a dialog.

---

## References

- [Product Vision](./00-product-vision.md)
- [Project Overview](./01-project-overview.md)
- [Architecture](./02-architecture.md)
- `AGENTS.md` (root) - UI Rules

---

**END OF UI CONTEXT**
