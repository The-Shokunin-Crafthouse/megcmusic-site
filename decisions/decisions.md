# Decisions Log

Append-only log of non-trivial decisions made on this project. Entries are not edited in place — if a decision is reversed, a new entry records the reversal and references the original.

## What belongs here

- Decisions with irreversible or cross-cutting consequences
- Trade-offs that took meaningful discussion
- Scope changes, gate bypasses, and deferred items
- Stage closures (Gate 1, Gate 2, Gate 3, Gate 4, Close)
- Retrospective entries at day 14 post-launch

## What does not belong here

- Transient implementation notes → stage `build-notes.md`
- Bugs → `stages/04-review/output/punch-list.md`
- Design exploration → `stages/02-design/claude-design/` or `./figma/`

## Entry format

```
## YYYY-MM-DD — [short title]
**Stage:** [01-brief | 02-design | 03-build | 04-review | 05-launch]
**Type:** [Stack / tech choice | UX / design tradeoff | Architecture | Product / scope call]
**Status:** [proposed | accepted | superseded by <date-title> | reversed]

**Context.** What situation forced the decision. Include relevant constraints — timeline, prior decisions, what would happen if no choice were made.
**Decision.** What was chosen. One sentence, starting with a verb.
**Rationale.** Why — the reasoning behind the choice.
**Alternatives considered.** What else was on the table and why it was ruled out. At least one alternative; if only one option existed, say so.
**Consequences.** Easier: what this simplifies or de-risks. Harder: what this constrains or makes more expensive to change.
```

---

## Entries

<!-- Append new entries below. Newest at the bottom. Do not edit historical entries. -->

## 2026-07-10 — Meta Graph API access: System User token over Instagram Login
**Stage:** 03-build
**Type:** Architecture
**Status:** accepted

**Context.** The existing Social Playbook tab (`megs-playbook`) showed static best-practice text with no real account stats — Instagram/Facebook block unauthenticated scraping, so live post-performance data requires an authenticated Graph API path. Meghan's Instagram (`@meghanclarissecave`) is linked to her "Meghan Clarisse Music" Facebook Page inside her Meta Business Portfolio ("Meghan"). Two credential paths were available: a Meta Business System User token, or an Instagram-Login (Instagram API with Instagram Login) user token tied to a logged-in Instagram account.
**Decision.** Use a Meta Business System User (`megcmusic-automation`, Full access to both the Page and the Instagram account) with a long-lived System User access token, stored as `META_SYSTEM_USER_TOKEN` in Vercel (Production + Preview).
**Rationale.** A System User token is designed for exactly this shape of integration — unattended, server-side, no human session to expire or re-authenticate. It's scoped to the business portfolio rather than a personal login, doesn't depend on Meghan's own Instagram session staying valid, and survives password/device changes on her end. The Instagram-Login path would have tied the integration to a personal account session with a shorter natural lifespan and no clean way to scope permissions to just the automation's needs.
**Alternatives considered.** Instagram API with Instagram Login (user-token path) — rejected: ties the credential to a personal login session rather than a business-scoped service identity, more fragile for an unattended Vercel cron job.
**Consequences.** Easier: token is decoupled from any individual's login state, permissions are explicitly scoped (`instagram_basic`, `instagram_manage_insights`, `pages_read_engagement`, `pages_show_list`), regeneration doesn't require Meghan's involvement. Harder: requires maintaining a Meta Developer app (`Business`, App ID `1020080587391692`) and system user in Business Settings as ongoing infrastructure; a second, orphaned "Business" app (App ID `3187283798124578`, Business: None) was created by accident mid-setup and should be deleted once the real one is confirmed stable, to avoid future mix-ups. Verified end-to-end 2026-07-10: `me/accounts` resolved Page ID `108048260606098` → Instagram Business Account ID `17841401582839394`, and a live `insights?metric=reach&period=day` call returned real data. The token used during that verification was pasted in a chat transcript (via Graph API paging URLs) and was rotated immediately after — the token now live in Vercel is a fresh regeneration, not the one exposed during testing.

## 2026-06-16 — Client project: isolated token system
**Stage:** 01-brief
**Type:** Stack / tech choice
**Status:** accepted

**Context.** megcmusic-site is client work for Meghan Clarisse Cave, not a Shokunin-branded property. The operating rule (WORKSPACE.md §4, "Token source is conditional") requires recording at kickoff which token source governs. The shared design system at `brand.shokunincrafthouse.com` carries studio brand identity that must not leak into client work.
**Decision.** Own an isolated `_config/design-system/token-map.css`; do not consume the Shokunin shared design system; decline Tailwind in favor of CSS custom properties + CSS Modules.
**Rationale.** The client has its own brand — dark plum palette, Lora/Open Sans/Praise/Newsreader, guitar-pick and ★★★ motifs — defined in Figma `908TLdOM0e6xRtnzOj2nNv`. Coupling to the studio system would impose studio identity and create a cross-repo dependency on `brand.shokunincrafthouse.com` for a property that must stand alone. Tailwind's preset scales are a recognizable AI fingerprint (studio anti-default) and conflict with a token-first, Figma-mirrored system.
**Alternatives considered.** (1) Consume the shared design system — rejected: it is studio-branded and would not represent the client. (2) Tailwind for speed — rejected per studio default (opt-in only, written reason required); the token-map + CSS Modules path is the studio default and mirrors Figma one-for-one.
**Consequences.** Easier: client brand evolves independently; no coupling to studio brand releases; raw values confined to one file. Harder: tokens are hand-maintained against Figma rather than inherited; any future shared-system adoption would be a migration.

## 2026-06-16 — Web fonts via Google Fonts @import
**Stage:** 01-brief
**Type:** Stack / tech choice
**Status:** accepted

**Context.** The brand type system — Lora, Open Sans, Praise, Newsreader — must load on every surface from scaffold onward. Studio learnings prefer self-hosting display faces (`self-host-variable-font-axes`, `font-display-optional`) to avoid the visible late-swap re-render.
**Decision.** Load all four families from Google Fonts via a single `@import` in `globals.css` with `display=swap`, for the scaffold and initial sprints.
**Rationale.** All four are standard Google Fonts with no secondary axes in use (no `slnt`/`opsz`/custom requirement), so the primary reason to self-host does not yet apply. A single CDN `@import` is the fastest path to a correct type system during scaffold, and the brief specifies a `globals.css` import.
**Alternatives considered.** (1) Self-host subset woff2 with `font-display: optional` — deferred to the Gate 3 performance pass, where late-swap and CLS are measured and the display faces (Lora, Praise) can be subset and self-hosted if the swap is visible. (2) `next/font/google` — viable, but the brief specifies a `globals.css` `@import`; revisit alongside the self-host decision.
**Consequences.** Easier: type system correct immediately; no font files to manage now. Harder: a render-blocking CDN `@import` and possible swap flash remain until the Gate 3 self-host pass; must be revisited before launch.

## 2026-06-16 — Sprint-2 token additions (nav underline, pill radius, micro motion, focus ring)
**Stage:** 03-build
**Type:** UX / design tradeoff
**Status:** accepted

**Context.** The nav + hero design (Figma `39:97` / `39:4`) uses values not yet in `token-map.css`: the cream nav active-underline `#fffcdb`, a 9999px pill radius, a hover/focus micro transition, and a focus ring. `token-map.css` (the logged client source of truth — the `.md` is an unfilled studio template) carried only color/type/spacing. No raw hex or magic numbers may reach shipped code (WORKSPACE §3).
**Decision.** Add four token groups to `token-map.css`: `--mc-nav-underline:#fffcdb`, `--mc-radius-pill:9999px`, `--mc-motion-micro:120ms` + `--mc-ease-out`, and `--mc-focus-ring:#241420`.
**Rationale.** The design uses these values; tokenizing them is the only standard-compliant way to reference them. `--mc-focus-ring` is a dedicated ring value (studio learning #32) separate from the brand accent — the dark plum gives AA contrast on the pink pill where the accent would not.
**Alternatives considered.** (1) Raw hex/px in the CSS Module — rejected, violates the non-negotiable. (2) Reuse `--mc-accent-*` for the focus ring — rejected per learning #32 and AA failure on the pink pill.
**Consequences.** Easier: nav/hero reference tokens only; future surfaces inherit the same ring/motion. Harder: token-map.css now carries radius/motion groups that should eventually mirror back into the `.md` template and Figma.

## 2026-06-16 — Mobile nav: full-width floating pill, no hamburger
**Stage:** 03-build
**Type:** UX / design tradeoff
**Status:** accepted

**Context.** The Figma nav (`39:97`) is specified at desktop only; CONTEXT.md delegates the mobile pattern to the build with a logged decision. Five short links (Home/Shows/Media/Booking/Shop).
**Decision.** Render the nav as a full-width floating pill at ≤768, links in a single centered row, no hamburger.
**Rationale.** The five labels measure ~287px of text+gaps against ~342px inner width at 390 — they fit without truncation. A hamburger is a recognizable template default (slop-blocklist) and adds a JS toggle + overlay for no benefit at this link count; keeping the pill preserves the worn-poster character across breakpoints.
**Alternatives considered.** (1) Hamburger drawer — rejected: unnecessary for 5 short links, adds slop + JS. (2) Horizontal-scroll pill — rejected: hidden links, poor affordance.
**Consequences.** Easier: one nav structure across all breakpoints, no client JS, no overlay. Harder: adding links later forces a reflow strategy (revisit then).

## 2026-06-16 — Previews are Vercel subdomain deploys, not /_previews/[N]/
**Stage:** 03-build
**Type:** Architecture
**Status:** accepted

**Context.** The Sprint-2 brief (a templated command) referenced asset paths and a preview URL of the form `https://[domain]/_previews/[pr-number]/`. That is the studio's Hostinger static-site model (learnings #25–28). This repo deploys previews via `preview-deploy.yml` using `vercel deploy --prebuilt`, serving each PR at its own Vercel subdomain root; `next.config` sets no `basePath`/`assetPrefix`, and the project is ISR-only (static export is out, WORKSPACE §3).
**Decision.** Treat the Vercel preview deployment URL (workflow output) as the canonical preview URL; do not target a `/_previews/[N]/` subdirectory, which does not exist here.
**Rationale.** Vercel previews serve at subdomain root exactly like production — no subdirectory, so the learning-#25 subdirectory trap does not apply. The `/_previews/` path was copied forward from a different host model.
**Alternatives considered.** (1) Introduce a `/_previews/[N]/` basePath — rejected: contradicts the Vercel preview model and ISR hosting, adds needless routing complexity.
**Consequences.** Easier: standard Next/Vercel asset + routing behavior. Harder: the brief's preview-URL line and "must work at /_previews/[N]/" clause are superseded by this entry; asset paths are kept relative regardless, so they remain correct if a subpath is ever introduced.

## 2026-06-16 — Sprint-2 asset strategy: local files, hand-authored pick, exported logo SVG
**Stage:** 03-build
**Type:** Stack / tech choice
**Status:** accepted

**Context.** Hero needs three assets (guitar pick, "Meghan Clarisse" name lockup, background photo IMG_3132). Studio rule + brief: no expiring Figma MCP URLs in shipped code; client direction: images local (not Cloudinary), logo as SVG.
**Decision.** Ship all three as local files under `public/images/hero/` via relative paths: name lockup as the exported vector SVG (Figma page-bg rects stripped), background photo as an optimized JPEG (1500×2000, ~480KB) downsized from the 3024×4032 original, guitar pick as a hand-authored inline tokenized SVG.
**Rationale.** The lockup exports as true vector (one gradient-filled compound path) — satisfies "logo as SVG" with full scalability. The pick is a generic decorative shape whose Figma export came wrapped in page-frame junk; hand-authoring yields a clean `currentColor`-tintable path with no artifacts. Local files remove the Cloudinary dependency and expiring-URL risk entirely.
**Alternatives considered.** (1) Cloudinary — rejected per client direction. (2) Figma raster export of the logo — rejected: not a true SVG. (3) Cleaning the pick's frame-export SVG — rejected: more fragile than a hand-authored silhouette.
**Consequences.** Easier: no external image service, no expiring URLs, tintable pick. Harder: the hand-authored pick is not pixel-identical to the Noun Project source (acceptable for decoration; swap later if needed); the photo is a single JPEG — a `<picture>`/WebP responsive pass is deferred to the Gate-3 perf review.

## 2026-06-16 — Hero decoration: one combined pick+lockup SVG + client landscape photo (supersedes parts of the asset-strategy entry)
**Stage:** 03-build
**Type:** UX / design tradeoff
**Status:** accepted

**Context.** In review the hand-authored pick and the separate name-lockup were independent elements with independent size clamps, so the pink lettering drifted outside the pick at some viewport sizes. The client also supplied a landscape hero photo (`meghan-hero.jpg`) and asked for the logo to sit locked inside the pick.
**Decision.** Replace the two separate decoration elements with a single SVG exported from Figma `39:4` (pick `#4F2C3D` + pink gradient lettering in one viewBox, rotations baked), scaled by one width clamp; and use the client's landscape `meghan-hero.jpg` with `object-position: center` instead of the portrait downscale + per-breakpoint focal point. Supersedes the hand-authored-pick and portrait-photo parts of the 2026-06-16 "Sprint-2 asset strategy" entry.
**Rationale.** One SVG locks the lettering inside the pick at every size with zero drift and is fully faithful to Figma's composition. The landscape photo frames the subject across all breakpoints without focal-point hacks.
**Alternatives considered.** (1) Keep two elements, lock proportions via a fixed-aspect percentage container — workable but less faithful and still two elements. (2) Keep the hand-authored pick — rejected: it caused the drift and is less faithful than the real artwork.
**Consequences.** Easier: locked, faithful composition; simpler Hero markup (one decoration image). Harder: the combined SVG bakes its colors (`#4F2C3D`, the pink gradient) as an asset rather than tokens — acceptable for a brand decoration, but a token change will not propagate into it.

## 2026-06-16 — Sprint-3 scope: Shows section only; hero-pin, detail page, /shows deferred
**Stage:** 03-build
**Type:** Product / scope call
**Status:** accepted

**Context.** Sprint-3 CONTEXT scopes the **Shows section** (tabs + cards, Figma 39:12/39:15). At contract approval the lead added seven requests; three reach past the section: (#5/#7) a full-screen hero pinned until the rows scroll through, then a scroll-release; (#3) a native event **detail page** mirroring her current site; and the "See all shows" destination implying a (#7c) `/shows` listing. The hero is logged "static by intent" (Sprint-2), `preview.ts` only screenshots `/`, and neither the scroll scene nor the detail page has a Gate-2 motion/layout spec.
**Decision.** Ship Sprint 3 as the Shows section mounted on the home page (`/`) below the hero; defer the hero scroll-pin + scroll-release, the native detail page, and the `/shows` listing to their own sprints. Interim: a whole-card click links to the event's existing WordPress page (`event.url`), and "See all shows" links to her live archive `https://www.megcmusic.com/events/` (verified 200; `/shows/` 404s).
**Rationale.** The scroll scene re-opens the Sprint-2 hero and is a GSAP scroll-driven scene that needs its own Gate-2 motion spec; the detail page and `/shows` are new surfaces. The existing WP event page already *is* "the information on her site today," so the interim link delivers the requested behaviour with zero new surface. Mounting on `/` is required for the section to appear in the sprint's preview snapshots.
**Alternatives considered.** (1) Fold all seven in now — rejected: silently crosses Gate 2 for the hero and adds two surfaces with no design spec. (2) Build a native detail route this sprint — rejected: new surface, no Figma, expands scope well past the section. (3) Create `/shows` for See-all — rejected: deferred with the listing sprint; the live archive serves the link today.
**Consequences.** Easier: a clean, shippable Shows section; Sprint-2 hero untouched; no half-specified scroll scene. Harder: three follow-on sprints to schedule (hero scroll-composition, event detail, `/shows` listing); the See-all and card links point off-site until those land.

## 2026-06-16 — Sprint-3 token additions (card surface, divider, type ramp, card max-width)
**Stage:** 03-build
**Type:** UX / design tradeoff
**Status:** accepted

**Context.** The show card and tabs (Figma 39:22/39:15) use values absent from `token-map.css`: an 8px card radius, the `0 8px 18px rgba(0,0,0,.55)` drop shadow, a `#b2aba4` divider between time/venue/city on cream, a 700px card width, and four type sizes (12/16/22/32px). No raw hex or ad-hoc font sizes may reach shipped code (WORKSPACE §3); `token-map.css` is the only legal home for raw values.
**Decision.** Add to `token-map.css`: `--mc-radius-card:8px`, `--mc-shadow-card:0 8px 18px rgba(0,0,0,.55)`, `--mc-divider-card:#b2aba4`, `--mc-card-max:700px`, and a type ramp `--mc-text-2xs/-base/-lg/-2xl` (12/16/22/32px). Snap the card's off-grid 19px vertical padding to the 8pt grid (16px, `--mc-space-3`).
**Rationale.** Tokenising is the only standard-compliant way to reference these values; mirrors the Sprint-2 token-additions ADR. `--mc-divider-card` is kept distinct from the existing dark-section `--mc-divider` (`#3f3119`) — different ground, different value. The 19→16px snap honours the 8pt discipline (arbitrary px is a bug) over matching an off-grid Figma value.
**Alternatives considered.** (1) Raw hex/px in the CSS Module — rejected, violates the non-negotiable. (2) Reuse `--mc-divider` for the card rule — rejected: wrong value for cream. (3) Keep 19px padding exactly — rejected: off the 8pt grid for a ~3px nicety.
**Consequences.** Easier: card/tabs reference tokens only; the type ramp is reusable by later sprints. Harder: `token-map.css` keeps accreting groups that should eventually mirror back into the `.md` template and Figma; the card is 6px shorter than Figma (within tolerance).

## 2026-06-16 — "Just Added" tab ordering + whole-card / venue link interaction
**Stage:** 03-build
**Type:** UX / design tradeoff
**Status:** accepted

**Context.** Figma shows three tabs but `getEvents` only filters upcoming/past — there is no "just added" endpoint. Separately, the lead wants the whole row to open the event while the venue opens Google Maps directions; HTML forbids nesting `<a>` in `<a>`.
**Decision.** Keep all three tabs; implement "Just Added" as upcoming sorted by the live `date` (publish) field newest-first, falling back to Up Next order when `date` is absent. Make the card a single stretched primary link (`titleLink::after { inset:0 }`) to `event.url`, with the venue as a separate Maps link lifted above it (`position:relative; z-index:1`).
**Rationale.** The live tribe payload carries `date` (confirmed: `2026-06-03 19:12:23`), so "Just Added" is real data, not a duplicate of Up Next; the fallback guarantees no fake rows if a payload omits it. The stretched-link + raised-secondary-link pattern is the standard accessible way to have a block-level click target with one nested exception.
**Alternatives considered.** (1) Drop to two tabs — rejected: less faithful to Figma; the data supports three. (2) Wrap the card in an anchor — rejected: invalid nested-anchor HTML, breaks the venue link. (3) JS click handler on the card — rejected: not keyboard/SR-native, loses real link semantics.
**Consequences.** Easier: three faithful tabs on real data; native link semantics for both targets. Harder: "Just Added" ordering depends on a field outside the typed contract (added as optional `date?`); the stretched link slightly impairs text selection within the card (acceptable trade).

## 2026-06-16 — Venue red gets a darker text-only `-ink` token (AA on cream)
**Stage:** 03-build
**Type:** UX / design tradeoff
**Status:** accepted

**Context.** The Figma venue colour `#d13e5b` measures **3.9:1** on the cream card `#f7eadd` — below the 4.5:1 AA floor for 16px regular text (the venue is also a link, so legibility matters doubly). AA on body copy is a project non-negotiable (WORKSPACE §3); the known risk was flagged in the Sprint-3 contract.
**Decision.** Add `--mc-accent-red-ink:#bb314f` (**4.85:1** on cream) and use it for venue link text; keep `--mc-accent-red` (`#d13e5b`) as the base hue for any future fills/dots/borders.
**Rationale.** Studio learning #56 — a hue tuned as a fill commonly fails as text; the fix is an additive darker `-ink` for text, not a repaint of the base. Zero cascade: nothing else consumes `--mc-accent-red` yet.
**Alternatives considered.** (1) Ship `#d13e5b` as text — rejected: sub-AA, violates the non-negotiable. (2) Darken the base `--mc-accent-red` itself — rejected: would silently shift any future fill use; the base stays the brand red. (3) Enlarge/bold the venue to clear large-text AA (3:1) — rejected: fights the Figma type spec.
**Consequences.** Easier: venue text passes AA; brand red preserved for fills. Harder: one more red token to keep straight (text → `-ink`, fills → base).

## 2026-06-16 — Bound Events API calls so a slow upstream can't fail the ISR build
**Stage:** 03-build
**Type:** Architecture
**Status:** accepted

**Context.** The first Vercel preview build prerendered `/` (now fetching events) and timed out — "took more than 60 seconds", three attempts, then failed. The API answers in <1s from a normal network and at every page size, so query cost is not the issue; the Vercel build region intermittently cannot reach `megcmusic.com` and the fetch hangs to the 60s static-generation wall. ISR prerenders the page at build by default.
**Decision.** Add a 12s `AbortSignal.timeout` to every Events fetch (`getEvents`, `getEvent`) and raise `staticPageGenerationTimeout` to 120 in `next.config.ts`. The page's existing `try/catch` then renders the empty state instead of hanging.
**Rationale.** A server fetch must never hang a build. Failing fast into the empty state keeps the build green and lets ISR fill real data at runtime, where the serverless fetch path and timeout differ from the build. The committed snapshots prove the populated UI regardless of build-region connectivity.
**Alternatives considered.** (1) `force-dynamic` — rejected: drops ISR (WORKSPACE: ISR only). (2) Reduce `per_page` — rejected: the API is fast at all sizes; size is not the cost. (3) Raise the timeout only — rejected: does not bound a genuine hang, just delays the failure.
**Consequences.** Easier: resilient builds, no new infra coupling, good practice independent of this incident. Harder: if Vercel also cannot reach the WP host at *runtime*, the live preview shows the empty state until connectivity is fixed host-side (datacenter-IP allowlist) — flagged to the lead.

## 2026-06-16 — Card fidelity pass: exact Figma pick vector + 19px padding (supersedes the 8pt snap)
**Stage:** 03-build
**Type:** UX / design tradeoff
**Status:** accepted

**Context.** Review of the live build flagged three card gaps vs Figma 39:22/39:23: the date did not sit inside the pick (hand-authored silhouette, centred positioning), the vertical padding read wrong (16px vs Figma's 19px), and venue/city were absent. The 2026-06-16 token-additions entry had snapped the 19px padding to 16px for the 8pt grid.
**Decision.** Restore Figma exactly — inline the real 39:24 pick vector path and reproduce the 39:23 badge geometry (pick wrapper 77.281×69.991 at left −1 / top −10, vector 62.861×71.059 rotate −96.04°, month `mb -6`); set card vertical padding to the exact 19px via `--mc-card-pad-y`. Supersedes the 19→16 snap in the token-additions entry. Venue/city is **not** a code change: the render path is correct (verified with a throwaway mock), but the live Events feed has **0/19** upcoming events with a venue assigned (4 venues exist in WP, unlinked) — venue/city/maps appear automatically once events are assigned a venue in WordPress.
**Rationale.** The lead directed fidelity to the Figma file; the date-in-pick framing and the 3px padding gap are visible. Decoration geometry (SVG dimensions, rotation, the −1/−10 offsets) is intrinsic to the asset and kept as Figma-exact literals; the single layout value (19px) is tokenised.
**Alternatives considered.** (1) Keep the 8pt snap — rejected: the lead wants Figma fidelity. (2) Keep the hand-authored pick — rejected: it did not frame the date. (3) Parse venue from event titles — rejected: fragile and wrong-prone; surface the data gap instead.
**Consequences.** Easier: the card is 1:1 with Figma; venue/city is ready for real data. Harder: one off-grid card-padding token; the inlined pick path must be re-synced if the Figma vector changes.

## 2026-06-17 — Google Fonts via `<link>`, not CSS `@import` (Turbopack strips external @import)
**Stage:** 03-build
**Type:** Architecture
**Status:** accepted — supersedes the delivery mechanism of the 2026-06-16 "Web fonts via Google Fonts @import" entry

**Context.** Review caught the Lora date numerals rendering in a fallback serif. Investigation: the built CSS contained no Google `@import`, `document.fonts` was empty (0 faces), and the browser made 0 requests to googleapis/gstatic — Next 16's **Turbopack strips external `@import url()`** from `globals.css`. So Lora / Open Sans / Newsreader / Praise never loaded; the whole site rendered system fallbacks from scaffold onward. The SVG hero masked it; the Lora numerals exposed it.
**Decision.** Remove the external `@import` from `globals.css` and load the identical Google Fonts CSS via `<link rel="stylesheet">` (+ `preconnect`) in `app/layout.tsx` `<head>`, keeping `display=swap`. The local `token-map.css` `@import` stays (Turbopack inlines local imports fine).
**Rationale.** A `<link>` reaches the browser verbatim and is the standard build-safe way to pull a third-party stylesheet; it preserves the logged "CDN Google Fonts, self-host deferred to Gate 3" intent and only fixes the mechanism. Confirmed in-browser: 67 faces register, Lora 400/600/700 + Open Sans 400/600/700 load, and Lora measurably differs from the serif fallback.
**Alternatives considered.** (1) Keep the `@import` — rejected: silently stripped, fonts never load. (2) `next/font/google` — the robust idiomatic path and the eventual Gate-3 self-host pass; deferred here to keep the fix minimal and the self-host decision intact.
**Consequences.** Easier: the brand type system actually renders site-wide — also fixes the latent Sprint-2 nav/hero fallback. Harder: a render-blocking external stylesheet + FOUT remain until the Gate-3 `next/font` self-host pass.

## Future requirement — Email-to-event: auto-create venue if name not found
**Stage:** future sprint (email intake)
**Type:** Feature requirement
**Status:** noted — not yet scoped

When the email-to-create-event feature is built, the venue handling must auto-create a new venue record if the venue name in the email doesn't match an existing venue in the system. Do not fail or drop the venue field — create it and link it. Matching should be case-insensitive and trim whitespace.

## 2026-07-01 — Show pipeline: email → WP → Bandsintown via standalone GitHub Action
**Stage:** 03-build
**Type:** Architecture
**Status:** accepted — satisfies the "Future requirement — Email-to-event" note above

**Context.** Meg must add each show twice — WordPress (site source of truth) and Bandsintown, which offers no public write API (dashboard, ticketing-partner auto-detect, or CSV Event Upload only). She wants to add shows from her phone without logging into WP; Levi wants zero ongoing involvement. In-Cowork automation was ruled out by tooling: the Gmail connector is draft-only (cannot send), and the sandbox network allowlist blocks POSTs to megcmusic.com.
**Decision.** Run an unattended GitHub Action (`scripts/show-pipeline/pipeline.mjs`, every 4h) against a dedicated Gmail (`meghanclarisseshows@gmail.com`, IMAP/SMTP app password): Meg emails a deterministic template → event created in WP as **draft** via TEC REST (Application Password) → confirm email with `[MC-id]` subject tag → her YES publishes and returns the Bandsintown Event Upload CSV for a drag-and-drop.
**Rationale.** Email becomes the single entry point while WordPress remains the only store — the CSV is generated from the WP record post-publish, so the two systems cannot diverge from the parse. Draft-with-confirm (Levi's call) means nothing goes live without her explicit YES. Deterministic template parsing (Levi's call) needs no API key, costs nothing, and fails loudly instead of guessing. The mailbox is the state store (INBOX = queue, `Pipeline/Processed` = archive, `[MC-id]` = pending-confirm) — no state files. Venues auto-create on no-match with case-insensitive normalized matching, per the future-requirement note above. Pipeline deps are isolated in their own `package.json` so Vercel never installs them.
**Alternatives considered.** (1) Bandsintown as source of truth + site reads BIT API — rejected: inverts the North Star and replaces the tribe data layer Sprint 3 is built on. (2) Cowork scheduled task with tap-to-send drafts — rejected: leaves Levi in the loop; connector and allowlist limits above. (3) Freeform emails with AI parse — declined by Levi in favor of the template. (4) Switching TEC → Events Manager (better headless/MCP story) — rejected: migration cost with no blocking TEC gap; noted as the escape hatch if TEC ever blocks something real.
**Consequences.** Easier: one entry, from her phone; both systems fed; nothing publishes unconfirmed; failures retry and surface via GitHub workflow-failure email only. Harder: Meg must follow the template (the robot re-asks otherwise); BIT upload remains one manual drag-and-drop (their only door); post-publish edits still happen in WP; the pipeline owns Gmail + WP app-password secrets (GitHub Actions secrets, revocable). Amends the operating picture: shows may enter via email; WP remains the store and Meg still never touches code.

## 2026-07-01 — Decode HTML entities from tribe fields in the shared ShowCard (cascade: home + /shows)
**Stage:** 03-build
**Type:** Bug / cross-cutting render fix
**Status:** accepted

**Context.** WordPress / The Events Calendar serves title and venue fields with HTML entities baked in (they come from post content, not JSON-clean fields). The live feed now carries real examples: venue `Little Man Ice Cream &#8211; Littleton` (en-dash) and title `COMMUNITY EVENT: Workshop &#038; Live Performance…` (ampersand). React renders strings literally, so cards showed the raw `&#8211;` / `&#038;`. This surfaced only now because venues were `0/19` assigned at the 2026-06-16 card pass and are populated today.
**Decision.** Add a dependency-free `decodeEntities` helper (`src/lib/text.ts`) — small named-entity table + numeric decimal/hex pass, unknown entities left intact — and apply it in `ShowCard` to `event.title`, `venue.venue`, city parts, and the maps-directions destination. `ShowCard` is shared, so this is a **cascade** (studio learning #19): it fixes the home Shows section and the `/shows` page in one change.
**Rationale.** WP will keep emitting entities; decoding at the render boundary is the correct single point. Dependency-free avoids pulling a lib for a handful of entity forms WP actually produces; numeric decode covers the long tail. Kept in its own `text.ts` (not `datetime.ts`) so the concern is named for the next WP-sourced string that needs it (descriptions, excerpts).
**Alternatives considered.** (1) `he` / `html-entities` lib — rejected: unnecessary weight for the small set WP emits. (2) Decode inside `getEvents` at the API layer — viable, but decoding at render keeps the raw payload shape intact for other consumers and localizes the fix to the surface that renders. (3) `dangerouslySetInnerHTML` — rejected: XSS surface for zero benefit; these are text fields, not markup.
**Consequences.** Easier: any card with an entity now reads correctly on both surfaces; the maps link gets a clean query. Harder: a new render-boundary helper other WP-sourced strings should route through — if a future field skips it, the entity returns. Cascade re-verified via PR preview for `/` and `/shows`.
## 2026-07-01 — /shows past-shows pagination: backward-walk + same-origin proxy
**Stage:** 03-build
**Type:** Architecture
**Status:** accepted

**Context.** Sprint 4 builds the `/shows` destination: full upcoming list, and a paginated "Show more" past-shows archive. The tribe API sorts strictly ascending by start_date and ignores `order=desc` (confirmed against the live payload); pagination totals live in the body (`total_pages`/`total`) and mirror the `x-tec-totalpages`/`x-tec-total` headers. Past shows must read newest-first, and the archive depth is unknown, so the build must not fetch it whole.
**Decision.** Render the tribe API's LAST past page (reversed) at build and walk toward page 1 on each "Show more"; serve subsequent pages through a same-origin Next route handler (`/api/shows/past`) that fetches server-side and returns each page reversed.
**Rationale.** Reversing the last page yields the newest events without a client-side sort across pages. A same-origin proxy keeps the browser off a cross-origin WordPress call (no CORS surface, upstream URL never exposed) and reuses the existing 12s `AbortSignal` bound so no fetch can hang. Body `total_pages` drives the walk; the client is handed the next page number and stops at 0.
**Alternatives considered.** (1) Client fetches the tribe API directly — rejected: cross-origin CORS + exposes the upstream and bypasses the shared timeout bound. (2) Fetch the whole archive at build — rejected: unbounded build cost as the archive grows (the stated risk). (3) Forward pagination — rejected: the API's ascending order would surface oldest shows first.
**Consequences.** Easier: newest-first with no cross-page client sort; build stays bounded; one bounded code path shared with the section. Harder: the newest page can be partial, so the first "Show more" batch may be smaller than later ones; the client's page math assumes the build-time `total_pages`, refreshed each ISR cycle.

## 2026-07-01 — /shows page header: ★★★ brand motif, no new tokens
**Stage:** 03-build
**Type:** UX / design tradeoff
**Status:** accepted

**Context.** `/shows` needs a page header the home section doesn't have. The brand carries a ★★★ section-label motif (guitar-pick siblings) but no header pattern existed in code, and the contract expected no new tokens. The studio slop-blocklist bans the centered eyebrow / oversized headline / gray-body "spec-page" pattern.
**Decision.** Ship a left-aligned header — ★★★ (gold, aria-hidden) over a Lora title at the existing `--mc-text-2xl` ramp and an italic Lora lede in `--mc-text-body` — aligned to the 700px card column, using only existing tokens.
**Rationale.** Left-aligned to the card column, ramp-sized (not an oversized jump), warm plum palette (not gray), and a brand motif (not a generic eyebrow) — each choice steers clear of the banned spec-page pattern while giving the destination its own identity. No new token was needed, so the token-map stays untouched.
**Alternatives considered.** (1) Reuse the section's hidden h2 with no visible header — rejected: the destination needs a visible title and the POV calls for "the record". (2) A new display-size token for a bigger title — rejected: the existing ramp reads well and the contract expected no new tokens. (3) Centered header — rejected: matches the slop pattern.
**Consequences.** Easier: distinct page identity with zero token churn; the section component is unchanged except for a padding-neutralizing class. Harder: the header lives in the route's own module, so a future shared page-header would be a small refactor.

## 2026-07-01 — Nav active state becomes route-aware
**Stage:** 03-build
**Type:** UX / design tradeoff
**Status:** accepted

**Context.** Nav shipped in Sprint 2 with a hardcoded `ACTIVE_HREF = "/"` because no route beyond home existed. `/shows` is the first, so the cream active underline must follow the current route.
**Decision.** Convert Nav to a client component that reads `usePathname()`; home matches exactly, other routes match their own path and sub-paths; prefetch stays off until the remaining routes exist.
**Rationale.** `usePathname` is the idiomatic App-Router source of truth and keeps the active rule in one place. Prefix-matching sub-paths means a future `/shows/<slug>` keeps the tab lit without more work.
**Alternatives considered.** (1) Pass an `active` prop from each page — rejected: pushes routing knowledge into every page and drifts. (2) Keep it static — rejected: the underline would lie on `/shows`.
**Consequences.** Easier: correct active state on every current and future route, single source. Harder: Nav is now a client component (negligible — it is presentational and renders inside server trees).

## 2026-07-02 — Sprint 5: /shows gains search, numbered pagination, page-size
**Stage:** 03-build
**Type:** Product / scope call
**Status:** accepted — supersedes the Sprint-4 out-of-scope note on filtering/search and the "Show more" pagination decision

**Context.** After reviewing the Sprint-4 /shows preview, Levi requested a search field, numbered pagination, and a 20/50/100 page-size dropdown — parity with her current WordPress events archive. Sprint 4 had explicitly put "filtering/search/year grouping" out of scope ("add only via a logged scope decision") and chose a "Show more" append over a page-number widget; the Sprint-4 audit also lists "page-number pagination widget" as an AI-default to avoid.
**Decision.** Add a client-side live search (title/venue/city, scoped to the active tab) and numbered pagination with a 20/50/100 page-size selector on the /shows page variant; load the full upcoming and past lists at build so filtering and paging are instant; retire the "Show more" append and the `/api/shows/past` route handler.
**Rationale.** Levi owns the scope and asked for parity with her existing site, where fans already search and page through dates. Client-side filter/paging is instant and needs no new server surface; loading the full archive at build is safe at the current volume (14 upcoming, ~1 past) and each page fetch stays under the 12s bound. The page-number widget is a deliberate, logged override of the studio anti-default in service of client parity, not a default reached for absentmindedly.
**Alternatives considered.** (1) Keep "Show more" + only add the dropdown — rejected: Levi wants numbered pages. (2) Server-side search/pagination via the tribe API — rejected: slower, reload feel, unnecessary at this volume; revisit if the archive grows large enough that loading all past at build risks the build budget. (3) Hold search out per the Sprint-4 note — rejected: superseded by an explicit request.
**Consequences.** Easier: fans filter and page instantly; matches her current site; one simpler client path (no proxy route). Harder: the whole past archive now loads at build, so if it ever grows very large this must move to server-side search+pagination (the escape hatch); the numbered widget is an accepted deviation from the studio anti-default, tied to this surface only.

## 2026-07-02 — Persistent site chrome + full-screen /shows backdrop
**Stage:** 03-build
**Type:** UX / design tradeoff
**Status:** accepted

**Context.** Levi asked for her logo to be a global element on every page that links home, and for /shows to carry the same full-screen hero photo as the home page. The nav had been rendered per-page and positioned as a hero overlay.
**Decision.** Introduce a `SiteChrome` (logo + nav) mounted once in the root layout so it appears on every route; keep the existing pink-pill nav styling unchanged (stacked under the logo on mobile, logo-left/nav-right on desktop). On /shows, hold the home hero photo as a fixed full-screen backdrop under a top-weighted plum scrim for contrast.
**Rationale.** The layout is the one place that is truly global, so the logo/nav live there and no page re-declares them. Reusing the pill's visual language honors "don't change the design" while making it persistent. A fixed backdrop + scrim gives the immersive photo Levi wanted without sacrificing AA on the cream cards or header copy. The scrim uses `rgb(var(--mc-bg-rgb) / a)` — the space-separated triplet requires the slash-alpha form; the legacy `rgba(triplet, a)` comma form is invalid and renders transparent.
**Alternatives considered.** (1) Add the logo per-page — rejected: not global, drifts. (2) Redesign into a solid header bar — rejected: "don't change the design"; the pill is retained. (3) Photo with no scrim — rejected: header text failed contrast over bright areas of the photo.
**Consequences.** Easier: one global chrome; every page gets the logo/home link; /shows matches the home atmosphere. Harder: on home the persistent logo overlaps the larger hero lockup (redundant but hidden behind the hero art); a new `--mc-bg-rgb` triplet token now exists for scrim composition.

## 2026-07-02 — Per-show add-to-calendar via add-to-calendar-button
**Stage:** 03-build
**Type:** Stack / tech choice
**Status:** accepted

**Context.** Levi asked for add-to-calendar on every show, matching her current events page. The `add-to-calendar-button` web-component package was already a dependency.
**Decision.** Render a per-card add-to-calendar control (Apple/Google/iCal/Outlook/Yahoo) built from the event's date/time/venue, gated behind a `withCalendar` prop on the shared ShowCard so only /shows shows it and home stays unchanged. Register the web component via a client-only dynamic import (it reads `window` on load) and feed it discrete date/time fields from a new `calendarParts` helper, using the event's IANA `timezone` (fallback America/Denver).
**Rationale.** Reuses the installed dependency; the web component is self-contained and themeable. Prop-gating extends ShowCard without forking it (Sprint-4 scope guard) and keeps home stable. Client-only import avoids an SSR `window` crash; `calendarParts` keeps the same regex date handling as the rest of the app (no `new Date`, learning #48).
**Alternatives considered.** (1) `add-to-calendar-button-react` wrapper — rejected: not installed; the vanilla element works via a lazy import. (2) Hand-rolled .ics + Google links — rejected: reinvents a maintained dependency already present. (3) Add it on home too — rejected: not requested; home stays as-is.
**Consequences.** Easier: fans add any show to their calendar at the venue's local time; matches her current site. Harder: a third-party web component now renders inside cards (its own shadow-DOM styling), and its config lives in string attributes typed via a local JSX declaration.

## 2026-07-02 — /shows mobile: Menu overlay, lazy-load, search-as-icon
**Stage:** 03-build
**Type:** UX / design tradeoff
**Status:** accepted — supersedes the numbered-pagination + page-size decision in "2026-07-02 — Sprint 5: /shows gains search, numbered pagination, page-size" (the search + full-archive-at-build parts of that entry still stand)

**Context.** After the first Sprint-5 preview, Levi supplied mobile designs (Figma 110:2 and the menu 112:191) and asked to remove numbered pagination and the per-page dropdown in favor of lazy loading, and to add a mobile menu. The numbered pagination was already flagged as a studio anti-default; the new direction resolves that tension.
**Decision.** Replace numbered pagination + the 20/50/100 dropdown with lazy-load (IntersectionObserver reveals batches of 20 from the already-loaded list). Turn search into a circular toggle in the tab row that reveals the field (Figma 110:2). Replace the mobile full-width nav pill with a "Menu" button that opens a full-screen overlay of large Lora links (Figma 112:191) — Escape/close/route-change dismiss, focus trapped while open, body scroll locked, focus restored to the trigger. Desktop nav pill unchanged.
**Rationale.** Lazy-load matches the design, drops the page-number widget (back within the studio bar), and needs no controls chrome. The search icon keeps the toolbar to a single row on mobile. The Menu overlay is required, not optional: the mobile design removes the always-visible nav, so without it mobile has no navigation. All data is already client-side, so lazy-load is progressive rendering, not fetching.
**Alternatives considered.** (1) Keep numbered pagination — rejected: Levi's new direction + anti-default. (2) Persistent mobile search field — rejected: the design uses an icon; a field crowds 390. (3) Ship the Menu button without the overlay — rejected: breaks mobile nav. (4) Defer the mobile menu to its own sprint — rejected: it's coupled to this mobile redesign.
**Consequences.** Easier: on-brand (no page-number widget), matches the comps, one shared nav source (navItems). Harder: a focus-trapped overlay is now maintained; add-to-calendar is kept per-card even though the comp omits it (an explicit call, since Levi requested it the prior turn).

## 2026-07-02 — Match /shows header, badge, and logo 1:1 to the mobile Figma
**Stage:** 03-build
**Type:** UX / design tradeoff
**Status:** accepted

**Context.** Reviewing the deployed mobile /shows against Figma 110:2 / 112:191, three things were off: the global logo was a small inset icon (should bleed off the top-left corner), the date-badge month/day sat in the upper-left of the pick instead of centered, and the sub-header was italic Lora where the comp uses plain Open Sans.
**Decision.** Bleed the logo off the top-left corner at the comp footprint (~140px, driven by `--logo-h`); reposition the badge pick to Figma's up-left offset (values ×1.514 from the mobile comp — the card renders at the Sprint-3 desktop scale) with the month's `-6px` tuck so the month/day center in the pick; restyle the sub-header to Open Sans 14px `#9d9286`, non-italic. Add two tokens: `--mc-text-sm` (14px) and `--mc-text-subtle` (#9d9286).
**Rationale.** The comp is the reference; these were measurable mismatches (logo footprint, badge offsets, type style) confirmed by cropping the 1:1 Figma export against the render. The single lockup SVG composes the pick+name slightly differently than Figma's layered pick+name, so the logo is a faithful near-match, not pixel-identical — a true 1:1 would require re-exporting the logo as separate layers.
**Alternatives considered.** (1) Keep the inset icon logo — rejected: not the design. (2) Rebuild the logo from Figma's separate rotated-pick + name layers for exact parity — deferred unless required; the composed SVG matches closely. (3) Rescale the whole mobile card to the comp's ~0.66 type — not requested; only the badge geometry was flagged.
**Consequences.** Easier: header/badge/logo read as the comp. Harder: the logo bleed + badge pick offsets are Figma-exact px (not tokens, documented in-file); if the lockup asset is re-exported the offsets need a re-check.

## 2026-07-03 — Browser-side events fallback (WP blocks datacenter IPs)
**Stage:** 03-build
**Type:** Architecture
**Status:** accepted — supersedes the "raise build fetch timeout" fix (that addressed slowness; the real cause is an IP block)

**Context.** /shows (and the home Shows section) deployed empty on Vercel. Diagnosis: the WP host returns events to residential IPs but blocks datacenter IPs (CI runner + Vercel serverless) — a security-plugin behavior. Confirmed: same request from a residential IP returns 13 events (any UA), and a longer timeout + retry didn't help, so it's a block, not slowness. Every server-side path (build, ISR revalidate, a route-handler proxy) runs from a datacenter and is blocked.
**Decision.** Keep the server fetch (works wherever the region isn't blocked), and add a browser-side fallback in the shared ShowsSection: when the server render is empty, refetch events directly from the visitor's browser (`fetchAllEventsBrowser`) — the visitor's residential IP isn't blocked and WP's REST CORS echoes the request origin, so a plain cross-origin GET succeeds. Show a "Loading shows…" state while it runs.
**Rationale.** The browser is the only client on a non-blocked (residential) IP, so it's the one place the data is reachable when the server can't. CORS already permits it (WP echoes Origin). Fallback-only keeps SSR/SEO when the server can reach WP and degrades gracefully when it can't. A serverless route-handler proxy was rejected — it runs from the same blocked datacenter.
**Alternatives considered.** (1) Longer timeout + retry — done first, didn't help (it's a block). (2) Allowlist CI/Vercel IPs in WP — Vercel's egress IPs are dynamic and unstable to allowlist; also needs Meg's host admin. (3) Always fetch client-side — rejected: loses SSR when the server can reach WP (e.g. local/unblocked). 
**Consequences.** Easier: shows populate for every visitor regardless of the datacenter block; no host-side change needed. Harder: on blocked deploys the first paint is a brief "Loading shows…" then the client fills in (no SSR content for crawlers there); the browser now talks to the WP origin directly (public GET only, no credentials).

## 2026-07-04 — 2026 design refresh: teal accent + glassmorphism (Figma 39:2 / 110:2)
**Stage:** 03-build
**Type:** UX / design tradeoff
**Status:** accepted — logs the anti-default overrides for the updated design

**Context.** Levi updated the Figma with a new visual direction: a teal accent replaces pink as the primary interactive colour, and the nav / tabs / search / buttons move to glassmorphism (translucent plum + backdrop-blur + teal border). Both glassmorphism and outline/stroke borders are on the studio slop-blocklist.
**Decision.** Adopt the teal palette (`--mc-teal #568c89`, `--mc-teal-light #60b1ad`, `--mc-teal-ink #0d3333`) and the glass tokens (`--mc-glass` = plum @40%, `--mc-glass-blur 13px`); restyle tabs (solid-teal active, glass inactive), search, the mobile Menu button (teal), and the desktop nav (glass pill, teal-active link). Pink is retired as the accent, kept only as the venue red. Glassmorphism + tab/nav borders are accepted as intentional, client-approved overrides of the slop-blocklist.
**Rationale.** It's the client's approved brand direction; the blocklist yields to a logged, deliberate decision (per its own rule). Tokens keep the change single-sourced; a full refresh (header logo, homepage sections) follows.
**Alternatives considered.** Push back on glassmorphism/borders per the blocklist — rejected: this is the client's chosen design, not an AI default reached for absent-mindedly. Keep pink — rejected: the redesign replaces it.
**Consequences.** Easier: one teal token set drives nav/tabs/search/menu; matches the comp. Harder: `backdrop-filter` needs `-webkit-` + a solid-ish fallback consideration on unsupported browsers; contrast of light-teal text on glass must be watched (verify AA at Gate 3).

## 2026-07-04 — Homepage scroll architecture: fixed hero backdrop + pin/release (supersedes "hero static by intent")
**Stage:** 03-build
**Type:** UX / design tradeoff · Architecture
**Status:** accepted — supersedes the Sprint-3 "hero static by intent" deferral (2026-06-16 "Sprint-3 scope" entry)

**Context.** Sprint 6 turns the home hero into the orchestrated scroll scene the Sprint-2/3 work deferred. Figma 39:2 shows the hero as a full-bleed photo (39:3) under a flat plum scrim (128:308, `rgba(36,20,32,0.6)`), a big rotated corner logo (39:4), a glass nav pill top-right (39:97), and a masked "Dates" list (39:14 — tabs + show cards) as the hero content, with the plum body sections (Liner Notes → … → Discography → Footer) below on the frame's plum ground. §3 of the build prompt specifies: a staged entrance (logo → nav → dates, each scaling up from ~0.94 as it slides + fades), the hero photo/logo/nav held fixed while the visitor scrolls the dates list, and a release when the "See all dates" button reaches 48px above the viewport bottom (desktop) or above the footer (mobile). The logo must stay fixed and top-most on every route forever; on mobile the logo is the explicit exception (scrolls away with the first scroll).
**Decision.** Build one GSAP-orchestrated `HomeScene` client component. The hero photo + scrim render as a `position: fixed` backdrop (`--mc-z-backdrop`); the dates list and body sections are normal-flow content (`--mc-z-content`) that scroll over it, the opaque plum body naturally covering the photo. A single GSAP entrance timeline fades the scrim (`--mc-scrim-fade`) then staggers logo → nav → dates (`--mc-entrance-*` tokens, back-out overshoot). A ScrollTrigger watches the "See all dates" release marker and, at 48px (`--mc-space-6`) above the viewport bottom (desktop) / the footer (mobile), switches the backdrop from `fixed` to `absolute` at its scroll offset so it detaches and scrolls away. The persistent logo is `position: fixed` + `--mc-z-logo` on desktop (every route), `absolute` on mobile (scrolls away). Introduce a z-index scale (`--mc-z-*`), a `--mc-scrim-hero` token, and the entrance-choreography tokens.
**Rationale.** A fixed backdrop with opaque content scrolling over it is the robust, reduced-motion-safe way to get "photo stays put, then the page covers it" without brittle ScrollTrigger pin-spacers under overlapping fixed/scrolling layers; the explicit fixed→absolute release gives §3's literal behaviour and the mobile lock. Tokenising z-index kills ad-hoc stacking; the logo owning the top slot satisfies "always on top, every route." Motion values live in tokens per the no-raw-values rule.
**Alternatives considered.** (1) ScrollTrigger `pin` on the hero — rejected: pin-spacers fight the overlapping fixed-photo/scrolling-cards composition and complicate the reduced-motion path. (2) Pure CSS `position: sticky` — rejected: can't express the 48px-above-footer release nor the staged entrance. (3) Keep the hero static — rejected: that was the deferral this sprint closes.
**Consequences.** Easier: one orchestrator owns the scene; the body sections (Phase 2) just flow in below with a plum ground and cover the photo for free; z-index is now single-sourced. Harder: `HomeScene` reaches the global chrome's logo/nav via `data-` hooks to choreograph their entrance (cross-component DOM coupling, isolated to home); the mobile release references the footer, which Phase 2 builds — Phase 1 wires it to an end-of-scene marker and Phase 2 repoints it at the footer.

## 2026-07-04 — Phase 2 homepage sections: data sources, placeholders, and the 3D boot
**Stage:** 03-build
**Type:** Product / scope call · Architecture
**Status:** accepted

**Context.** Phase 2 builds the homepage body below the hero (Figma 39:2): Liner Notes, Instagram, EPK, Videos, Newsletter, Discography, Footer, and the boot piece (§5). Several sections had data gaps between the comp and the live sources; Levi resolved them in review.
**Decision.**
- **Content data layer:** WP pages fetched server-side (bounded 12s abort) with a browser-side fallback (`wordpress-browser.ts`, mirrors the events pattern) since the WP host blocks datacenter IPs. Bio prose renders from the live `/about` page as plain paragraphs.
- **Recognition:** sourced from the live `/about` honors (2026 Josie + CCMHoF nominations, Duo of the Year, Mountain West CMA, Musicians on Call) in an editable config — not the older comp list (Levi's call).
- **EPK:** config-driven; the Sample Set List links to the live WP page; the Solo Acoustic / Full Band one-sheets ship a "coming soon" state (`href: null`) until the PDFs are added to WP (Levi's call).
- **Discography:** config-driven; streaming buttons point at the artist-level Spotify/Apple profiles and Buy → the WP shop (per-release deep links are a later swap); covers show a titled placeholder until art is added (Levi's call).
- **Videos:** merge the channel RSS (newest uploads, real titles via RSS/oEmbed) with the curated seed/extra config; lazy facade embeds (thumbnail + play, `youtube-nocookie`), at most one iframe.
- **Instagram:** Behold public feed JSON (not datacenter-blocked); ships an intentional follow state until `NEXT_PUBLIC_BEHOLD_FEED_ID` is set.
- **Newsletter:** designed from the brand (no comp); Mailchimp via JSONP (classic endpoint has no CORS), EMAIL + FNAME required, honeypot, five states.
- **Boot piece (§5):** built with **Three.js** (extruded boot silhouette, warm key + teal rim light, scroll-driven rotation), per Levi's explicit choice over the layered-SVG option — closes the "WebGL pending Gate 2" deferral. Icons: added `@phosphor-icons/react` (per-icon SSR imports) per the §2 icon rule.
**Rationale.** Keep Meg's edit path in WordPress where the data is structured there (bio); use editable configs where WP isn't structured for it (recognition, EPK, discography), each seeded from the truthiest source and flagged for fill. Placeholders keep every section intentional today and light up as assets/links arrive. Third-party feeds (YouTube, Behold, Mailchimp) aren't datacenter-blocked, so they run normally.
**Alternatives considered.** Parse recognition/EPK/discography from WP prose — rejected: fragile, and the pages aren't structured for it. Layered-SVG boot — offered; Levi chose Three.js. Skip placeholders and hide incomplete sections — rejected: the comp shows them and they read fine with intentional empty/placeholder states.
**Consequences.** Easier: the homepage ships complete and on-comp today; every gap is a one-line config edit. Harder: album covers, EPK PDFs, EPK thumbnails, Behold id, and per-release deep links are follow-ups; the boot geometry is a v1 profile to refine; a real Mailchimp signup needs a live test.
## 2026-07-04 — Hidden social playbook page at /playbook-mcc-7k3x9f
**Stage:** 03-build
**Type:** Architecture / product scope
**Status:** accepted

**Context.** Levi requested a private social-media algorithm playbook for Meghan (Instagram + Facebook), reachable only by typing the URL — never linked from nav or any page — and able to update itself as new insights are learned. The repo has no robots.txt/sitemap yet (launch TODO), so page-level metadata is the only indexing control available.
**Decision.** Unlinked App Router route with an unguessable slug (`/playbook-mcc-7k3x9f`) and page-level `robots: { index: false, follow: false, nocache }`. The page renders 100% generically from a committed `src/data/playbook.json` (rules, divergences, posting windows, changelog) — future updates are JSON-only, zero code churn. A weekly Cowork scheduled task re-runs the research, diffs against the committed JSON, updates rules + appends a dated changelog entry, and opens a PR for review. Not added to `navItems.ts`. Confidence badges use existing tokens only (teal-light / gold / red-ink); `:focus-visible` on this dark surface uses `--mc-nav-underline` because `--mc-focus-ring` (#241420) equals the page bg (precedent: MobileMenu).
**Alternatives considered.** (1) Password/middleware gate — rejected: adds friction and build scope for an internal tool; slug + noindex is proportionate. (2) Simple slug like `/playbook` — rejected: trivially guessable. (3) Storing playbook data in WordPress — rejected: no app database by design, and the JSON-diff contract is what makes automated weekly updates reviewable.
**Consequences.** Easier: weekly refresh touches one JSON file; changelog gives Meghan a dated insights ledger. Harder: privacy is by obscurity — anyone with the URL can view it; the weekly task runs only while the Cowork app is open (fires on next launch otherwise); noindex should be re-verified live once robots.txt ships at launch.


## 2026-07-04 — Playbook route renamed to /megs-playbook
**Stage:** 03-build
**Type:** Product scope
**Status:** accepted — amends "Hidden social playbook page" (2026-07-04)

**Context.** The unguessable slug shipped and merged, but Levi flagged it as too hard to remember for practical use.
**Decision.** Rename the route to `/megs-playbook`. Page-level noindex/nofollow and the unlinked status are unchanged; the JSON data contract and weekly refresh loop are unaffected.
**Alternatives considered.** Passphrase-style slug (memorable + unguessable) — offered, declined. Keep + bookmark — declined.
**Consequences.** Easier: Meghan can remember and type the URL. Harder: the slug is now guessable by someone probing the site — accepted knowingly; privacy remains noindex + unlinked only.

## 2026-07-05 — Booking Outreach engine added to /megs-playbook (Supabase, Gmail-native)
**Stage:** 03-build
**Type:** Architecture · Product / scope call
**Status:** accepted

**Context.** Meghan needs a booking-outreach tool: review/approve one email template per category once, then have a weekly automation (Phase 2, separate) send personalized 1:1 emails from those templates without per-draft review, track replies that need her, and see the full prospect pipeline. This is the website's *hands* (store/send/sync); the weekly Cowork run is the *brain* (research/writing/classification). It needs a small persistent store and email send/read — neither of which the existing WordPress/WooCommerce/Events REST layer provides — so it lands as a second tab on the existing unlinked, noindexed `/megs-playbook` page.
**Decision.**
- **Store:** a Supabase free-tier project (`megcmusic-outreach`), three tables (`prospects`, `templates`, `messages`), RLS disabled, reached only server-side via the service key through route handlers. A **logged, scoped deviation from the "no app database" decision** — WordPress remains the site's content source of truth and is untouched; the DB holds outreach state only.
- **Email:** Gmail-native sends via the Gmail API (refresh-token OAuth) from her own inbox. **Mailchimp rejected** — its free tier is bulk-newsletter shaped (branding footer, list-based sends, no per-recipient automation), the wrong tool for 1:1 booking outreach; Gmail-native wins on deliverability and human feel.
- **Approval model:** approve-template-once → the weekly run auto-sends personalized copy from it. No per-draft review UI. Approval is refused unless the body keeps the literal `{{PERSONAL_TOUCH}}` line (the one human sentence written fresh per prospect). Editing an approved template does not reset approval.
- **`replied_positive` is terminal for the automation** — once a human conversation starts the robot stays out; Meg runs it from Gmail. "Mark handled" clears the flag; the prospect stays in the positive bucket as her win list. No re-engage/reset controls.
- **Protection:** slug-only obscurity retained (no passcode). Page-facing writes (template approve/edit, mark-handled) are **unguarded** — residual risk explicitly accepted. Machine routes that send email or bulk-write data are guarded by an `OUTREACH_API_SECRET` header (401 otherwise); the `send` route is the last line of defense (409 on unapproved template / opted-out / negative / duplicate-kind).
- **Follow-up policy (encoded for Phase 2):** 3 monthly follow-ups → 60-day cooling → indefinite fresh-cycle restarts (cycle+1); negative replies and opt-outs are terminal.
- **Token:** one `--mc-teal-rgb` triplet added to `token-map.css` for the faint `{{auto}}`-chip tint (mirrors `--mc-teal`; slash-alpha `rgb()` composition per the logged rule).
**Rationale.** The template layer already exists structured nowhere in WP, and outreach state (statuses, cycles, thread ids, message history) is relational and high-churn — a real table is the honest fit, kept isolated so WordPress stays the content store. Gmail-native is the only path that reads/threads real replies and sends as a human. Approve-once/auto-send is the whole point: it authorizes the weekly run so Meg is not in the per-email loop, with `{{PERSONAL_TOUCH}}` as the guardrail against a fully-robotic send. Slug-only protection is proportionate for an internal tool already noindexed + unlinked; guarding the machine routes (not the page writes) puts the secret where irreversible actions (send/bulk-write) happen.
**Alternatives considered.** (1) Mailchimp / an ESP — rejected (bulk-newsletter shape, wrong for 1:1). (2) Store outreach state in WordPress — rejected: no app DB by design there, and WP isn't structured for this relational state. (3) Passcode/middleware gate on the page — rejected: friction + build scope for an internal tool; noindex + unlinked + machine-secret is proportionate. (4) Per-draft approval UI — rejected: contradicts the approve-once model and re-inserts Meg into every send.
**Consequences.** Easier: the site becomes the automation's hands with a clean typed API surface; every send/write is independently guarded at the route; Meg approves six templates once and reviews only real replies. Harder: a second data store (Supabase) now exists for this project (scoped, free tier) with its own env + provisioning; Gmail refresh-token auth must be minted once (and the consent screen Published, or unattended sends die in ~7 days — studio learning); page-facing writes are deliberately unguarded behind slug obscurity — an accepted residual risk to re-weigh if the page is ever linked or indexed.

## 2026-07-05 — Phase 3 /epk: build from real /press-kit hub content, live-parse downloadable assets
**Stage:** 03-build
**Type:** Product / scope call · Architecture
**Status:** accepted

**Context.** Phase 3 builds the native `/epk` route. The CC prompt (§6) specified pulling "bio, one-sheets (Solo Acoustic / Full Band), stage plot, hi-res photo links, downloadable PDFs" from her WP `/press-kit` page and parsing asset links so Meg swaps PDFs in WordPress and the site follows. Fetching the live page (residential IP) revealed the reality: `/press-kit` (WP title "EPK") is a **hub page** — Sample Set List, Live Videos, press coverage ("What Are People Saying?": Canvas Rebel, Denver Entertainment Hub, an IG song review, Shadows reviews), Original Music release links, and a Photos link. It holds **zero PDFs, one-sheets, or stage plot**. Levi's call (asked before building): build `/epk` from the real hub content now; ship the named one-sheets as "coming soon" until the PDFs exist.
**Decision.** Ship `/epk` as a booking-agent destination assembled from what actually exists: bio + booking facts (from `bio.ts`), a Press Kit section (the three named kits from the existing `epk.ts` config — Solo Acoustic / Full Band as "coming soon", Set List live — plus any downloadable file **parsed live** from the `/press-kit` HTML), press coverage (new `press.ts` config seeded from the real outbound links), music (reuse the `<Discography />` component), and a resources/booking CTA (hi-res photos → her live `/photos`, gallery → `/media`, book → `/booking`). Route shell mirrors `/shows` (fixed hero photo + plum scrim). The live parse (`lib/epk-assets.ts`, regex-only, server + browser-fallback via `wordpress-browser.ts` for the datacenter-IP block) surfaces any PDF/doc/zip linked on the page automatically — so the "swap a PDF in WordPress and the site follows" contract holds the moment she uploads one.
**Rationale.** The prompt's asset list described an aspiration, not the current WP state; inventing PDFs/stage-plot would be lorem-ipsum-by-another-name (non-negotiable). Building from real content ships a genuinely useful EPK today, and the live parser makes it grow without code. Configs (press, epk one-sheets) follow the established Phase-2 pattern (seed from the truthiest source, flag gaps as intentional states). Reusing `<Discography />` keeps one source for the music list.
**Alternatives considered.** (1) Block `/epk` until the PDFs exist — rejected by Levi; a hub EPK is valuable now. (2) Hard-code press quotes as prose — rejected: the real outbound links are the honest, editable source. (3) Parse the whole page into structured sections (press/music by heading) — rejected: fragile to WP reordering; live-parse is scoped to downloadable *files* only, everything else is curated config.
**Consequences.** Easier: `/epk` ships complete and on-brand today; a one-sheet upload auto-appears; press/music reuse existing configs/components. Harder: the named one-sheets show "coming soon" until Meg adds PDFs (a content follow-up, not code); press coverage is a curated config that must be edited when new coverage lands (the WP page's links are the seed, not a live feed).

## 2026-07-05 — Phase 3 token additions: content-reveal duration + stagger
**Stage:** 03-build
**Type:** UX / design tradeoff
**Status:** accepted

**Context.** The Phase-3 route headers (`/epk`, and `/media` / `/booking` to follow) get a quiet "arrive with weight" settle on first paint — the title and lede fade + slide up once. §2's hard rule forbids raw `ms` in components, and no existing motion token fit a ~460ms header reveal or its 80ms title→lede gap (the nav-roll and hero-entrance tokens are semantically taken).
**Decision.** Add `--mc-reveal-duration: 460ms` and `--mc-reveal-stagger: 80ms` to `token-map.css`, named for a shared content-reveal used across all three Phase-3 destinations. 460ms sits under the 600ms UI ceiling; the reveal is gated off under `prefers-reduced-motion`.
**Rationale.** Tokenising is the only standard-compliant way to reference the values, and the reveal genuinely recurs on three routes — a rule, not a one-off. Mirrors the Sprint-2/3 token-additions ADRs.
**Alternatives considered.** (1) Reuse `--mc-nav-roll` (460ms) — rejected: names are copy; that token means the nav letter-roll. (2) Drop the reveal for parity with the static `/shows` header — considered, but a shared, reduced-motion-safe reveal reads as more finished and costs two tokens. (3) Raw `460ms`/`80ms` in the module — rejected, violates §2.
**Consequences.** Easier: one reveal rule across the Phase-3 routes. Harder: two more motion tokens in the map (to eventually mirror into the `.md` template + Figma).

## 2026-07-05 — Phase 3 /media: photos parsed from WP /photos via Photon, lazy grid + lightbox
**Stage:** 03-build
**Type:** Architecture · UX / design tradeoff
**Status:** accepted

**Context.** Phase 3 builds the native `/media` route — a photo + video gallery (CC prompt §6). Videos have a source already (`youtube.ts`, reused). Photos live only on her WP `/photos` page (50 images) as WordPress-generated size variants served through wp.com's Photon CDN (`i0.wp.com`); there is no photo API and no app store for them. Meg must keep her edit path in WordPress.
**Decision.** Parse the `/photos` page HTML server-side (`lib/media-photos.ts`, regex-only) into a de-duplicated photo list — normalise each `i0.wp.com` URL to its original file (strip the `-WxH` suffix + query), then request a small `?w=720` tile and a `?w=1600` lightbox rendition via Photon rather than shipping full-res files. Render a square, CLS-proof grid (`aspect-ratio: 1`, fixed columns, native lazy loading) that opens an accessible lightbox (`PhotoGrid.tsx`: focus trap, Escape/arrow keys, body scroll-lock, focus restore, one large image at a time). Videos reuse `getVideos()` + the existing `<VideosGallery />` (lazy facades, one iframe max). Route shell mirrors `/shows`/`/epk`. Server parse + residential-IP browser fallback (`wordpress-browser.ts`) for the datacenter-IP block.
**Rationale.** Photon is already in front of every WP image, so `?w=` renditions cost nothing to add and keep the payload small (no full-res files on the grid). Normalising to the original file lets the lightbox request a genuinely larger rendition than the tile. A square uniform grid is CLS-proof regardless of unknown source aspect ratios (the tell would be a shifting gallery). Keeping photos in WordPress preserves Meg's edit path — a new upload appears on the next ISR cycle. Reusing the video gallery keeps one lazy-facade implementation.
**Alternatives considered.** (1) Mirror photos into the repo / a store — rejected: breaks Meg's WP edit path and adds an asset pipeline. (2) Ship the WP full-res URLs directly — rejected: heavy payload, no CLS control. (3) A masonry grid preserving each photo's aspect — rejected: needs per-image dimensions (not reliably in the HTML) and risks CLS; the square grid is the disciplined CLS-0 choice. (4) Pull photos from the `/media` WP page — rejected: `/photos` is the fuller, purpose-built pool.
**Consequences.** Easier: `/media` ships a real gallery today; new photos flow from WordPress; small payload via Photon; one shared video-facade path. Harder: the parser depends on the `i0.wp.com` Photon URL shape (if the host ever drops Jetpack/Photon the `?w=` params no-op — images still load at their stored size); square crops hide each photo's full framing until opened (the lightbox shows the full image).

## 2026-07-05 — Phase 3 /booking: Jetpack form replaced by a Gmail-API route handler
**Stage:** 03-build
**Type:** Architecture · Product / scope call
**Status:** accepted

**Context.** Phase 3 builds the native `/booking` route. The CC prompt (§6) required deciding the headless equivalent of her current contact form and logging it before building. Inspecting the live `/contact-me` page (WP title "Booking") showed a **Jetpack (grunion) contact form** (`contact-form-id 5`; Name / Email / Comment + an Akismet honeypot), which has **no headless submit endpoint** — it posts back to the page with a per-load JWT + nonce. The WP host also blocks datacenter IPs, so a server-side re-POST from Vercel is a dead end, and a browser POST hits CORS + the JWT. Levi's call (asked before building): route submissions through a Next handler that emails Meghan via the existing Gmail client.
**Decision.** Post the form to a public `POST /api/booking` route handler that validates + emails the enquiry to `BOOKING_TO` via `sendEmail()` (the outreach Gmail client), with the enquirer set as **Reply-To** so Meghan answers them directly from her inbox. Extend `sendEmail`/`encodeMime` with an optional `replyTo` (a superset — outreach callers are untouched; studio learning #60). The route is unguarded (visitors submit) so spam is handled by a hidden honeypot field (a filled `company` → cheerful 200, nothing sent) + server-side validation; it never reflects input into HTML, only into a plain-text email. The form (`BookingForm.tsx`) wires all four async states (idle / submitting / error / success) with inline field errors, focus moved to the first error (deferred past the re-render so it doesn't hit a disabled input — learning #64) and to the success confirmation, and a reduced-motion path. `BOOKING_TO` is a required Vercel env (documented in `.env.local.example`); unset → the form shows a soft "briefly unavailable".
**Rationale.** Emailing from her own Gmail is the only path that (a) isn't datacenter-blocked (Gmail API, not WP), (b) lands in the inbox she already runs, and (c) lets her reply to the enquirer with one tap via Reply-To. Reusing the outreach Gmail client avoids a second mail integration. A honeypot + validation is proportionate spam defense for a low-volume booking form; a captcha would add friction and a third-party dependency for little gain at this volume.
**Alternatives considered.** (1) Re-implement the Jetpack/grunion POST — rejected: JWT + nonce + datacenter-IP block + CORS make it fragile-to-impossible headless. (2) A third-party form service (Formspree) — rejected: a new account/dependency and submissions live in someone else's dashboard, when her Gmail is the natural home. (3) `mailto:` link — rejected: no inline states, depends on the visitor having a mail client, and the prompt calls for real states. (4) A new booking inbox/address — deferred: `BOOKING_TO` is a config value Levi sets to whichever address she wants (defaulting to her main inbox).
**Consequences.** Easier: booking enquiries land in her inbox, replyable in one tap; no new mail service; the form degrades gracefully when misconfigured. Harder: `BOOKING_TO` must be set in Vercel (and the Gmail consent screen stays Published, per the outreach learning, or the token dies — same dependency the outreach engine already carries); the public route accepts unauthenticated POSTs (honeypot + validation only), acceptable for a contact form and re-weighable if abused.

## 2026-07-05 — Weekly outreach run executes on Meghan's Cowork account, not Levi's
**Stage:** 03-build
**Type:** Architecture · Product / scope call
**Status:** accepted

**Context.** The Phase 2 weekly run (Step 4) reads Apollo and Apify live in the browser rather than exporting, so whichever Cowork/Claude account executes the scheduled task needs a Chrome session already logged into those two free-tier accounts (`meghanclarisse@gmail.com`). Levi's account has an always-on machine; Meghan's does not run continuously. Levi asked for setup only on his side, with ongoing operation living on Meghan's account so he isn't the permanent operator.
**Decision.** Set the recurring scheduled task up on Meghan's own Cowork account (her Chrome, logged into her Apollo/Apify), accepting that a run silently no-ops at Step 4 (or fails entirely) on any Tuesday her machine/Cowork isn't on at 9:00 AM Mountain — mitigated only by communicating the expectation to her, not by a technical fallback. Step 6's "report to Levi" is changed from a chat-only summary (which would never leave her session) to an actual email from her Gmail to `levi@levibahn.com`, sent via `sendEmail()` outside the outreach-send cap.
**Rationale.** Running under Levi's account solves the uptime problem but recreates the original login-session issue in reverse — his browser isn't logged into her free-tier accounts, so Step 4 fails there too unless he manually logs into her accounts in his own Chrome (rejected: Levi wants zero ongoing involvement). Putting it on her account is the only path that keeps the ongoing operator on her side, at the cost of an uptime dependency that has to be managed socially, not architecturally.
**Alternatives considered.** (1) Run on Levi's account with his Chrome logged into her Apollo/Apify — rejected: keeps Levi in the loop indefinitely (the property this decision exists to avoid). (2) Rework Step 4 to use Apollo's export/API and Apify's actor API instead of live browser reads, removing the uptime dependency entirely — presented as an option, declined; Apollo's export cap (10/mo) was the reason the original build chose UI reads. (3) Leave Step 6 as a chat-only summary — rejected: unreachable once the run moves off Levi's account.
**Consequences.** Easier: Levi is only involved in initial setup and receives a weekly emailed report regardless of which account ran it. Harder: the schedule now has an unenforced dependency on Meghan being online Tuesday mornings — a missed week fails without an automatic retry or alert beyond the (also-skipped) report email; revisit if missed runs become frequent (the escape-hatch is alternative (2) above).

## 2026-07-05 — Weekly outreach report goes to Meghan, not Levi (reverses the recipient in the entry above)
**Stage:** 03-build
**Type:** Product / scope call
**Status:** accepted — supersedes the report-recipient half of the "Weekly outreach run executes on Meghan's Cowork account" entry immediately above; the account-placement, uptime-dependency, and Step-6-must-be-an-email reasoning in that entry stand unchanged.

**Context.** Levi asked to be left out of the weekly report entirely — every run's summary should reach Meghan only, not him.
**Decision.** Step 6 now sends the weekly summary email from Meghan's Gmail to herself (`meghanclarisse@gmail.com`), subject `Outreach weekly run — <date>`, instead of to `levi@levibahn.com`. All "First run only" fallbacks (unapproved templates, missing Apollo/Apify session) now write into that same self-addressed report rather than emailing Levi.
**Rationale.** Levi's explicit instruction. Keeping the report as a standing self-email still gives Meghan a durable weekly log in her own inbox even though the recipient changed; Levi can always ask her or check in directly if he wants visibility into a specific run.
**Alternatives considered.** (1) Send to both Meghan and Levi — rejected, Levi asked to be left out entirely, not cc'd. (2) Drop the email report and rely on the Cowork session transcript alone — rejected: unretrievable if nobody's watching the transcript at the moment it's produced; a self-addressed email is a durable, searchable record either of them can pull up later if needed.
**Consequences.** Easier: Levi's inbox stays out of the operational loop entirely, as requested. Harder: Levi now has zero automatic visibility into how the outreach engine is performing week to week — if he wants to check on it, he has to ask Meghan or look at the Supabase data himself; no passive signal will reach him if something breaks.


## 2026-07-05 — Sprint 7 /shop: headless browse + Zustand cart, hand off to Woo/PayPal checkout
**Stage:** 03-build
**Type:** Architecture · Product / scope call
**Status:** accepted — the "FIRST decision" the Phase-4 prompt required logged before wiring payment

**Context.** Phase 4 builds the storefront over her existing WooCommerce catalogue (14 products, live, all `type=simple`, no variations, all "Uncategorized"). PayPal is her existing gateway and she never touches code or keys. The prompt required deciding the headless checkout equivalent and logging it before building payment — the two options weighed were (a) headless browse/cart + hand off to her existing Woo/PayPal checkout, vs (b) a fully headless WooCommerce Store API cart+checkout. The WP host blocks datacenter IPs (2026-07-03 ADR), so every server-side `wc` call is blocked at build/serverless and needs the residential-IP browser fallback (mirrors events/wordpress).
**Decision.**
- **Checkout = hand-off (option a).** The browse cart lives in-app (Zustand + localStorage — the studio/brief default): instant add / qty / remove / subtotal with no server round-trip. At checkout the lines are replayed into the REAL WooCommerce cart via the public Store API (`/wc/store/v1/cart/add-item`) and the visitor is redirected to her existing Woo/PayPal cart+checkout, gateway untouched. No payment code or secret lives in the front-end. Chosen over the fully-headless Store API checkout, which would make us own PayPal payment wiring (Blocks/`payment_data`, redirect/return, order-received) — more surface + payment risk with no gain, and the datacenter-IP block complicates server-side order calls.
- **Data layer:** server reads via the existing authenticated `wc/v3` client (`woocommerce.ts`, extended — added `AbortSignal.timeout`/retry and a `ShopProduct` normalizer; it had neither bound before) with a **public Store API browser fallback** (`woocommerce-browser.ts`) for the datacenter-IP block. wc/v3 (Basic auth) is server-only; the browser path MUST use the public Store API so no consumer key/secret reaches the browser. The two upstreams disagree on shape (chiefly price units — wc/v3 major "6.00" vs Store API minor "600"); both normalize into one client-safe `ShopProduct` (`lib/shop.ts`). Products ISR 24h per the brief; `/shop/[slug]` is on-demand ISR (no `generateStaticParams`).
- **No category filter, defensive variations.** The live catalogue is one uncategorised bucket of simple products, so a category filter isn't warranted (built without one); variation selectors are rendered only if a product ever carries variation attributes, and a variable product (none today) hands off to its own Woo page to choose options rather than us resolving a variation id headlessly.
- **Cart scope:** the cart STATE persists site-wide (localStorage), but its trigger + drawer are mounted in a `shop/layout.tsx` (scoped to `/shop` + `/shop/[slug]`) so the global `SiteChrome` stays untouched; a bottom-right floating trigger avoids the top logo/nav/Menu chrome.
**IMPORTANT — origin dependency (surfaced, not silently resolved).** The Store API cart WRITE requires a `Nonce` header, and WooCommerce does **not** CORS-expose the `nonce` response header (only `Cart-Token` is exposed). So the hand-off completes only when the front-end shares WooCommerce's origin — the stated launch model (Vercel + WP both on `megcmusic.com`). On a cross-origin deploy (the `*.vercel.app` preview) the nonce is unreadable, so the drawer surfaces a `CheckoutOriginError` and offers her live store as the fallback rather than sending anyone to an empty checkout. Consequence: **checkout end-to-end (populate → classic checkout carryover) can only be verified against the same-origin staging/production domain, not the cross-origin preview** — and the launch domain split (Vercel front + WP back can't both be the bare `megcmusic.com` host) is itself an open launch-architecture item to confirm. Browse + cart are fully verifiable on the preview and are the shippable slice; the checkout button is wired for the launch model and flagged for same-origin verification.
**Alternatives considered.** (1) Fully headless Store API checkout — rejected: owns PayPal wiring + payment risk, no gain, IP-block complicates server order calls. (2) WooCommerce core `?add-to-cart=ID` redirect — works cross-origin but only one product per navigation; silently drops multi-item carts, unacceptable. (3) Reuse `wc/v3` for the browser fallback — rejected: would leak the consumer key/secret to the browser; the public Store API is the only safe browser path.
**Consequences.** Easier: her gateway is untouched, no payment secrets in the app, Meg manages the whole catalogue in WooCommerce; browse + cart ship complete and verified today. Harder: checkout depends on the front-end sharing WooCommerce's origin at launch (nonce not readable cross-origin) and can't be end-to-end-verified on the preview; a pre-existing Woo session cart would stack with the replayed lines (edge, noted); the cart trigger is shop-scoped (state is global) — promote to global chrome later if wanted.

## 2026-07-05 — Sprint 7 token additions (loading spinner duration)
**Stage:** 03-build
**Type:** UX / design tradeoff
**Status:** accepted

**Context.** The /shop listing and product-detail async states use a rotating loading spinner. §2's hard rule forbids raw `ms` in components, and no existing motion token fit a spinner's continuous rotation or its reduced-motion slowdown (the micro/hover/nav/reveal tokens are semantically taken).
**Decision.** Add `--mc-spinner-spin: 720ms` and `--mc-spinner-spin-reduced: 1600ms` to `token-map.css`, shared by the /shop and /shop/[slug] spinners. A fast spin reads as faster loading (Emil); reduced-motion slows the rotation rather than stopping it, so the loading affordance survives without the fast motion. Everything else in the shop reuses existing tokens (teal/glass, `--mc-motion-hover`, `--mc-ease-out-strong`, card shadows, the `--mc-reveal-*` header settle, the z-scale); no raw hex or ad-hoc font sizes were introduced.
**Alternatives considered.** (1) Raw `720ms`/`1600ms` in the modules — rejected, violates §2. (2) Reuse `--mc-nav-spin` (16s) — rejected: that's the slow nav-edge light pan, wrong feel and meaning for a loading spinner. (3) Stop the spinner entirely under reduced-motion — rejected: removes the loading signal; slowing keeps it legible and calm.
**Consequences.** Easier: one spinner-duration pair drives both shop spinners, grep stays clean of raw `ms`. Harder: two more motion tokens to eventually mirror into the `.md` template + Figma.

## 2026-07-05 — Home mobile horizontal-overflow fix: Discography links wrap, dividers drop <768
**Stage:** 03-build
**Type:** UX / design tradeoff · responsive
**Status:** accepted

**Context.** The home page (`/`) had ~40px document horizontal overflow at 375/390 (docScrollWidth 415 vs clientWidth 375). Isolated by hiding candidates in the live preview: the leak was the **Discography** section, not HomeScene — hiding Discography dropped scrollWidth 415→375, while hiding the fixed HomeScene backdrop/photo/scrim and the Instagram `tealRect` each left it at 415 (those fixed/clipped elements measure `right:415` only because Chrome sizes a `position:fixed; inset:0` box to the document scrollWidth once an in-flow element already overflows — a symptom, not the cause). The real leak: `.links` (the Spotify · Apple · Buy pill row) is a `flex-wrap:nowrap` row at 391px — three pills (117+97+79) + two 24px gaps + dividers — wider than the ~327px available inside the section's 24px padding at 375.
**Decision.** Add a `@media (max-width:767px)` block to `Discography.module.css`: `.links{flex-wrap:wrap; gap:--mc-space-3}`, `.linkWrap{gap:--mc-space-3}`, `.divider{display:none}`. The three service pills stay full-size (44px touch target preserved) and now fit one line at 375 (row height 41px, no wrap needed in practice, wrap is the safety valve). The `.divider` teal separators are `aria-hidden` desktop refinements; hiding them on mobile avoids a dangling leading divider at a wrapped line's start. Dividers + single nowrap row return unchanged at ≥768 (base rules).
**Alternatives considered.** (1) Shrink pill horizontal padding / gaps to force one line with dividers — rejected: narrows tap area below the 44px touch-target rule and lands at exactly ~327px (overflows on rounding). (2) Keep dividers and just enable wrap — rejected: Buy wraps to line 2 led by a dangling `|` separator. (3) Clip the section with `overflow-x:hidden` — rejected: masks the leak instead of fixing the layout, and can trap sticky/focus.
**Consequences.** Easier: `/` document width == viewport at 375/390 (overflow 0); verified no regression at 768/1024/1440 (dividers restored, overflow 0). Harder: mobile loses the teal service dividers (a deliberate, scoped responsive adaptation, not a visual-language change). Pre-existing pill height (~33px visible, 41px row) is under the 44px touch target but was untouched by this change — flagged for a later Gate-3 touch-target pass, out of scope here.
## 2026-07-05 — Instastar decor recompose (one pick to top, diagonal X+Y parallax) + Behold env-var name fix
**Stage:** 03-build
**Type:** UX / design tradeoff
**Status:** accepted

**Context.** The Instastar section's two guitar-pick silhouettes both sat low (pickLeft top:34%, pickRight top:56%) and their scroll parallax drifted on Y only. Levi asked to move one pick to the top of the content and have both parallax on X and Y. Separately, the Behold Instagram feed is wired to read `NEXT_PUBLIC_BEHOLD_FEED_ID` (social.ts + 2026-07-04 entry), but `.env.local.example`/`.env.local` defined `BEHOLD_FEED_ID` — a name mismatch that would leave the feed dark even once a real id is set.
**Decision.** Move pickLeft to `top:-14%` so it pokes above the frame's upper-left while pickRight stays below lower-right (diagonal framing). Rewrite both pick keyframes to translate on both axes in opposing directions (left: `translate(34px,46px)`→`translate(-34px,-46px)`; right: `translate(-44px,64px)`→`translate(44px,-64px)`), keeping the existing `animation-timeline: view()` scroll-driven mechanism and `linear` timing (constant scroll-linked motion, correct per Emil). Rename the committed `.env.local.example` var to `NEXT_PUBLIC_BEHOLD_FEED_ID` to match the code and the logged decision. No new tokens: px translate amounts are motion amplitudes matching the pre-existing pick/tealRect keyframe pattern, not size/spacing tokens; reduced-motion still holds the static composition (unchanged `animation: none` block).
**Alternatives considered.** (1) Change social.ts to read plain `BEHOLD_FEED_ID` (server component doesn't need `NEXT_PUBLIC_`, avoids client baking per learning #95) — deferred, would reopen the 2026-07-04 logged convention; noted as a possible future simplification instead. (2) Add X drift to tealRect too — skipped, request was scoped to the picks; tealRect keeps its Y-only drift. (3) Move pickRight to top instead of pickLeft — pickLeft chosen so the pair splays along the frame's dominant diagonal.
**Consequences.** Easier: one pick anchors the top, one the bottom, and the diagonal X+Y drift gives the decor real depth on scroll; setting a real Behold id in Vercel now actually lights the feed. Harder: the real feed id + Meg's connected Behold account remain a launch follow-up (Vercel env is Levi's action; `NEXT_PUBLIC_` bakes at build → rebuild required per #95). The pre-existing ~40px mobile horizontal overflow (home hero/tealRect, confirmed on main) is surfaced as a separate task, not absorbed here.

## 2026-07-05 — Site logo lockup nudged 4px down + 4px right for corner-crop breathing room
**Stage:** 03-build
**Type:** UX / design tradeoff · brand
**Status:** accepted

**Context.** The site logo (`Logo.tsx`) top-left on every page is a single `.lockup` wrapper holding the pick SVG and the name SVG absolutely stacked (`inset:0`) over one -6.04°-tilted 272.94² square, with the shimmer masked to the name. `SiteChrome` crops it hard into the corner (`top:-67px/left:-41px` desktop, `-43px/-28px` mobile). Levi asked to group the pick + name so they move together, shift the group 4px down and 4px right, and give the name more breathing room — clarified (this session) as more gap around the whole lockup, not space between pick and name.
**Decision.** The pick and name already share one `.lockup` group (both `inset:0`), so no DOM change — a single edit moves the group. Changed `.lockup` `transform: rotate(-6.04deg)` → `transform: translate(4px, 4px) rotate(-6.04deg)`. Translate is authored *before* rotate so it applies in the screen frame (4px right / 4px down, not along the tilt). The 4px nudge pulls the lockup off the top-left crop, which is the requested breathing room around the lockup; shimmer and name drop-shadow ride along inside the same wrapper.
**Alternatives considered.** (1) Offset the name SVG relative to the pick, or scale it down — rejected: Levi's clarification was breathing room around the lockup, not between the two SVGs; both would alter the baked Figma composition. (2) Tokenize the 4px into `token-map.css` — rejected: a positional bleed-offset nudge, consistent with the lockup's existing raw `-6.04deg` and SiteChrome's raw `-67/-41/-43/-28px` crop offsets (same precedent as the 2026-07-05 Instastar px-amplitude entry); not a color/type/spacing token. (3) `translate` after `rotate` — rejected: would move along the -6.04° tilt, not true down/right.
**Consequences.** Easier: one-line, fully reversible; verified live on `/shop` at 1440 and 390 (`getComputedStyle().transform === matrix(0.994449,-0.105223,0.105223,0.994449,4,4)`), build exits 0, no new raw hex/ms in the module. Harder: none — global change (logo is on every page); other routes inherit the same 4px shift by design.

## 2026-07-05 — Booking form repaint: cream panel + white fields + purple ink; facts left-align; Duo format
**Stage:** 03-build
**Type:** UX / design tradeoff
**Status:** accepted

**Context.** Levi asked for four `/booking` UI updates: (1) the right-hand form panel's background should be the page's current text ink, its teal border removed, its text the site's main purple, and the input fields stark white with a faint grey 1px border; (2) the left-column "what to include" bullet text should be stark white; (3) the left-column facts section (the 3 gold headers Formats/Based/Plays) should have its copy left-aligned flush with the headers; (4) "Duo" added to the Formats value. The panel was previously a plum glass card (teal border, `--mc-glass` fill, cream `--mc-text-primary` text) — inverting it to a cream ground forces a re-ink of every direct-on-cream element for AA, and the fact values were indented by the UA `<dd> margin-inline-start:40px` default.
**Decision.**
- **Three new tokens** in `token-map.css`: `--mc-white:#ffffff` (the register's only pure white — booking bullets + form fields), `--mc-input-border:#d4d4d4` (faint grey 1px field border on white), `--mc-input-placeholder:#6b6b6b` (AA 5.1:1 placeholder grey on white). Everything else reuses existing tokens.
- **Panel (`booking.module.css`):** background `var(--mc-text-primary)` (the "current text ink" = cream #e5dcd3), border removed, `box-shadow var(--mc-shadow-card)` added so the borderless cream card still lifts off the dark plum ground, glass `backdrop-filter` dropped (no-op on an opaque fill). Title/labels/input text → `var(--mc-bg)` (#241420, the site's main purple).
- **Fields (`BookingForm.module.css`):** `background var(--mc-white)`, `border 1px solid var(--mc-input-border)`, text `var(--mc-bg)`, placeholder `var(--mc-input-placeholder)`; teal hover/focus border + teal focus box-shadow retained (visible on white). State re-inks for the cream ground: `.fieldError` → `--mc-accent-red-ink` (AA red on cream), `.formError` text → `--mc-bg` (cream text was unreadable on its light pink box over cream), success box → white fill + `--mc-input-border` + purple `--mc-bg` title/body (was plum glass + cream text, now unreadable inside a cream panel). Submit + successTitle `:focus-visible` outline moved `--mc-nav-underline` → `--mc-focus-ring` (a cream ring was invisible on the cream panel; the dark plum ring is visible).
- **Facts left-align (`.factValue`):** `margin:0` resets the UA `<dd>` 40px indent so values sit flush under their gold headers (this was request 3).
- **Duo (`page.tsx`):** Formats value → `Solo Acoustic · Duo · Full Band`.
**Alternatives considered.** (1) "Main purple" = `--mc-text-card` #4f2c3d (the existing "text on cream" card ink) instead of `--mc-bg` — rejected: Levi named "the main purple color from the site," which is the dominant plum `--mc-bg`, not the subtle card-text wine. (2) Panel background `--mc-bg-card` #f7eadd (the shop cards' cream) instead of `--mc-text-primary` — rejected: the request was specifically "the current text color," #e5dcd3. (3) Leave the success/error state boxes on their original glass/cream-text treatment — rejected: both fail AA once the panel is cream; re-inked to keep all five states correct. (4) Keep placeholder `--mc-text-subtle` #9d9286 — rejected: 3.1:1 on white, sub-AA; new AA grey added.
**Consequences.** Easier: the form reads as a clean cream card with stark white inputs and high-contrast purple ink; all interaction/validation/success states stay AA on the new ground; facts align cleanly. Harder: three more tokens to eventually mirror into the `.md`/Figma register; `--mc-bg` is now referenced as a foreground ink (documented as "main site purple") in two component files — a deliberate reuse of the brand plum, not a new semantic token.

## 2026-07-05 — Launch blocker sweep: absolute asset paths, honest cross-origin checkout error, 44px steppers

**Decision.** Three self-contained launch blockers, fixed in-standard (no scope/money/live-service call):
- **F-01 — asset paths (supersedes the 2026-06-16 "relative paths" choice, decisions.md above).** Every hero background + logo `src` shipped as a document-relative path (`src="images/hero/…"`). On any nested route (`/shop/[slug]`) the browser resolves that against the current directory (`/shop/slug/images/…`) → 404: broken logo, missing backdrop on every product page. Swept all 10 occurrences across 9 files (page shells for shop/[slug], shop, epk, booking, shows, media + EPK, Logo ×2, HomeScene) to root-absolute `src="/images/hero/…"`. Correct on Vercel: front-end serves at domain root, no `basePath`/`assetPrefix`, previews serve at subdomain root (see 2026-06-16 previews decision) — the learning-#25 subdirectory trap does not apply here.
- **F-02 — checkout error honesty (`lib/checkout.ts`).** Cross-origin, the credentialed initial `GET /cart` is rejected by the browser with a `TypeError` ("Failed to fetch") *before* the `!nonce` check runs, so the honest `CheckoutOriginError` path (which offers her live store) was never reached — the drawer fell through to the generic `phase:"error"` → "…Please try again.", a lie: a retry can never succeed cross-origin. Wrapped the initial fetch in try/catch and rethrow `CheckoutOriginError` on network failure, so any origin mismatch routes to the already-built origin notice.
- **F-03 — drawer steppers to 44px (`CartDrawer.module.css`).** The qty ± buttons were `2rem` (32px), under the sprint hard rule / WCAG 2.5.8 minimum. One-token swap to `var(--mc-touch-target)` (2.75rem = 44px), already defined. Taken now rather than logged as an exception.

**Verified.** `tsc --noEmit` clean; dev server: served `/shop` HTML now emits `src="/images/hero/…"` (absolute), `/images/hero/{logo-name.svg,meghan-hero.jpg}` return 200.

**Still open — 4a launch gate (NOT resolved here; needs owner decision + live transaction).** `checkout.ts` still carries an internal origin split: `STORE_API=https://megcmusic.com`, `LIVE_CHECKOUT_URL=https://www.megcmusic.com` (apex vs www). Aligning these + the Vercel-front/WP-back host split (line 468 open item) + one real cart→Woo→PayPal transaction from the staging domain is a scope/money/live-service call — surfaced to Levi, not decided unilaterally.

## 2026-07-13 — Newsletter → Mailchimp live signup verified (closes the 2026-07-04 "needs a live test" follow-up)
**Stage:** 03-build
**Type:** Verification
**Status:** accepted

**Context.** The 2026-07-04 Phase-2 homepage entry shipped the Newsletter section wired to Mailchimp via the classic JSONP subscribe endpoint but flagged as a consequence: "a real Mailchimp signup needs a live test." No app-level Mailchimp MCP exists for audience/subscriber management (the only registry connector, Intuit Mailchimp, covers campaign authoring only), so verification was done directly against the live form.
**Decision.** Live-tested against production (`megcmusic.com`): submitted a real email through the on-page form twice. First attempt (name containing parentheses) returned Mailchimp's own validation error verbatim ("Please be sure that name fields use alphanumeric characters..."), confirming the request reaches Mailchimp's real API rather than failing silently. Second attempt with a clean name returned `result:"success"` and the form's success state ("You're on the list — see you at a show soon."). The JSONP → Mailchimp audience wiring is confirmed working end-to-end in production.
**Rationale.** Only a real submission against the live audience proves the integration; Mailchimp's own error/success responses are the authoritative signal, not just the client-side state transition.
**Alternatives considered.** Connecting the Intuit Mailchimp MCP — rejected, its tools address campaign creation, not audience/signup verification, so it would not have tested anything.
**Consequences.** The 2026-07-04 open follow-up is closed. One real test subscriber (`levi@levibahn.com`) now sits in Meg's live audience — Levi may want to remove or tag it as internal/test.

## 2026-07-05 — Launch domain architecture: single WP-origin env (`NEXT_PUBLIC_WP_ORIGIN`)

**Context.** 4a launch gate. Confirmed target architecture (Levi, 2026-07-05): the new Next site TAKES the public `megcmusic.com` (apex + www) on Vercel; WordPress + WooCommerce + The Events Calendar (Bluehost) move to their own subdomain — Meghan's admin/edit surface (planned `admin.megcmusic.com`). WP stays the source of all content, catalogue, events, and checkout. The old model (WP at the apex, Next on a Vercel preview) had the WP host wired as a hardcoded/per-file constant in ~13 places — flipping it meant editing 13 files, and once the Next site owns the apex, every `megcmusic.com/wp-json/…` REST call and every `www.megcmusic.com/<wp-page>` outbound link would recursively resolve to the Next site itself (broken data + dead links).

**Decision.** One source of truth — `src/lib/wp-origin.ts` exports `WP_ORIGIN = process.env.NEXT_PUBLIC_WP_ORIGIN ?? "https://megcmusic.com"`. Every WP-host reference derives from it: the three server REST bases (wordpress/woocommerce/events — keep their per-endpoint `*_API_URL` overrides, now defaulting off `WP_ORIGIN`), the three browser-fallback bases, `checkout.ts` (`STORE_API` + `LIVE_CHECKOUT_URL`, now the SAME origin — the cross-origin fallback notice points at the WP host, never back at this site), and the outbound WP-page links (press review, sample-set-list, contact-me, shop×2, photos×2). `NEXT_PUBLIC_` so it resolves in both server (ISR) and browser (residential-IP fallback / checkout) paths; bakes at build (learning #95). The Next site's own canonical (`layout.tsx` metadataBase = `https://megcmusic.com`) is deliberately left — that IS the front-end's public URL.

**Consequences.** Flip is now config-only: at cutover set `NEXT_PUBLIC_WP_ORIGIN=https://admin.megcmusic.com` in Vercel + rebuild; all 13 references follow, zero code edits. Default preserves today's behavior exactly (apex), so this PR is behavior-neutral until the env is set. Verified: `tsc` clean, `next build` clean, env override resolves (`node` proof). Checkout remains cross-origin apex↔subdomain → nonce unreadable → the F-02-hardened `CheckoutOriginError` notice ("Continue on the store") is the launch behavior; true in-app→Woo cart carry-over is a post-launch enhancement gated on the WP `Access-Control-Expose-Headers: Nonce` CORS filter (the escape hatch), not a launch blocker.

**Still owner-side (ops, cannot be done from code):** (1) create the WP subdomain on Bluehost pointing at the same WP install, verify `…/wp-json/…` responds; (2) set the Vercel env + rebuild; (3) point `megcmusic.com` + `www` DNS at Vercel; (4) run one real cart→checkout→PayPal order from the live domain and log the order # here. Low stakes (no sale in 3 months) but the transaction moves real money on her live gateway — Levi runs it, I log it.

## 2026-07-08 — Hero backdrop first-paint nudge keyed to `img.decode()`, not the `load` event
**Stage:** 03-build
**Type:** Architecture
**Status:** accepted — amends the nudge mechanism inside the 2026-07-04 "Homepage scroll architecture" scene; the temporary-nudge design (no permanent `will-change`/transform at rest) stands unchanged

**Context.** The 2026-07-04 scene's known compromise — a one-frame transform nudge on the fixed `.backdrop` when the hero photo's `load` event fires, forcing Chrome to re-rasterize a fixed layer whose image decodes after first paint — was still not fully reliable per the client report: on some cold loads the photo only snapped to full-bleed on the first scroll. Root cause: the `<img>` carries `decoding="async"`, which splits the decode step from the `load` event — `load` fires when the bytes arrive, but the bitmap may not be decoded yet, so the nudge could run before there were pixels to rasterize and the repaint it forced painted nothing. The permanent `will-change` alternative was already tried and reverted (renders the photo a beat late at first paint — documented in HomeScene.module.css).
**Decision.** Key the nudge to `img.decode()` — the imperative Decoding API promise, which resolves only once the image is actually paintable and waits for load internally (covers the cached/`complete` case) — with a fallback to the `load` event if `decode()` rejects; and force a synchronous reflow (`offsetHeight` read) immediately before the transform toggle so it lands on fresh layout instead of racing the browser's own pending invalidation. `decoding="async"` + `fetchPriority="high"` on the LCP image are unchanged.
**Rationale.** `decode()` is strictly later-or-equal to `load`, so the readiness signal can only tighten the race — it is the signal that actually means "rasterizable now." Keeping `decoding="async"` preserves the non-blocking decode for LCP; switching to `decoding="sync"` would move the decode cost onto the first presentation frame for no gain once the nudge waits on `decode()`.
**Alternatives considered.** (1) `decoding="sync"` — rejected: blocks the presentation frame on the decode; `decode()` gets the same guarantee without the cost. (2) Permanent `will-change`/transform at rest — rejected: the already-reverted regression (photo late at first paint). (3) Keep the `load`-keyed nudge and add retries — rejected: retries paper over the wrong signal instead of using the right one.
**Consequences.** Easier: the nudge now fires when it can actually work; no change to the scene, release, or reduced-motion paths (verified: entrance, pin, release at the marker, and scroll-back reset all behave identically in preview). Harder: the underlying race is a cold-cache Chrome behavior that cannot be forced locally (dev serves the image instantly), so final confirmation is repeated cold-cache loads against a deployed preview — flagged for the next preview review.

## 2026-07-08 — Shows loading state: skeleton show-cards inside the entrance, not a held entrance
**Stage:** 03-build
**Type:** UX / design tradeoff
**Status:** accepted

**Context.** On datacenter-blocked deploys the home Shows list arrives via the browser-side events fallback (2026-07-03 ADR), which showed a literal "Loading shows…" line until it resolved. That text could appear during or immediately after the staged hero entrance (scrim → logo → nav → dates), reading as broken mid-choreography. Two candidate fixes: (a) hold the entrance (or the dates portion) until the fetch resolves — the spirit of studio learning #54; or (b) keep the entrance timing and design the loading state so it belongs to the choreography.
**Decision.** Ship (b): four skeleton show-card rows — same card geometry (cream ground, radius, shadow, 19px padding, the pick badge's exact 77.281×69.991 footprint, title/meta bars sized to the real type ramp), same cascade tokens (`--mc-entrance-duration`/`--mc-cascade-stagger`) — rendered in the panel while the fallback runs, with a gentle opacity pulse (`--mc-skeleton-pulse: 1800ms`, new token). The wrapper is `role="status"` with visually-hidden "Loading shows…" text; the skeleton visuals are `aria-hidden`. Reduced motion drops the cascade and the pulse (static placeholder shapes; the status text still announces).
**Rationale.** The fallback fetch walks two paginated endpoints from the visitor's network with a 12s bound — holding the hero entrance on that is an unbounded, sometimes multi-second freeze of the page's signature moment, the exact trade "perceived performance is the real performance" forbids. Matching the real card silhouette means the loading state cascades in AS the dates portion of the entrance, and the swap to real data reads as content filling shapes already in place, not a state change. Skeleton shapes are studio vocabulary ("loading choreography and skeleton shapes are design decisions"), and learning #54's purpose — never reveal a raw loading artifact mid-choreography — is served without its hold-the-reveal mechanism, which targeted CLS below the fold, not a hero.
**Alternatives considered.** (1) Hold the entrance (or the dates portion) until the fetch resolves — rejected: unbounded wait on a visitor-network fetch; a slow fallback would freeze the whole reveal. (2) Keep the text but restyle it — rejected: any lone text line inside the card column still reads as a gap in the choreography. (3) Spinner (per the /shop pattern) — rejected: a spinner is a generic "waiting" signal in a space where the card shapes themselves can promise the content.
**Consequences.** Easier: the loading state participates in the entrance instead of interrupting it; server-populated renders (residential/local) are untouched (skeleton only mounts when the server render is empty); one new motion token. Harder: the skeleton mirrors the card's Figma-exact badge literals and padding in a second file (ShowsSection.module.css, documented in-file) — a card-geometry change must touch both; four fixed rows may briefly overstate a one-show list until the data lands.

## 2026-07-08 — Home boot veil for the shows fallback
**Stage:** 03-build
**Type:** UX / design tradeoff · Architecture
**Status:** accepted — supersedes the HOME-path portion of the 2026-07-08 "Shows loading state: skeleton show-cards" entry (skeletons remain the /shows treatment and home's post-cap fallback)

**Context.** On datacenter-blocked deploys the home page's server render carries zero shows and the browser-side events fallback (2026-07-03 ADR) fills them in. The 2026-07-08 skeleton treatment made that loading state belong to the entrance choreography, but the client directed a stronger move for home: a full-screen branded loading screen per Figma 148:292 (desktop) / 148:295 (mobile) — stage-lights photo washed into a lifted plum ground, the name lockup centred — covering first paint entirely while the fetch runs. The project has no Gate-1 motion-philosophy ADR (flagged here; sc-motion was not run — this predates that discipline); this surface's motion language is **cinematic per client direction**.
**Decision.** Ship a `LoadingVeil` mounted by `HomeScene` only when the server render is empty (`serverEmpty`), present in the server HTML (no hydration flash; a server-populated render never mounts it).
- **Hold:** min **1200ms** (anti-flash) / max **10s** — past the cap the veil exits to the existing skeleton-card path (or the empty state on fetch failure); both hold bounds are tokens read at runtime.
- **Visual:** `--mc-veil-bg #543343` ground; the photo (`public/images/loading/stage-lights.jpg`, raw Figma source 149:298 optimized to 184KB @1920w) at opacity 0.1 in **luminosity** blend; a second copy in **screen** blend breathing 0→0.25 on a 12s cycle (brightens only the beams); both copies share a 36s drift/scale-1.06 animation so they stay registered. Logo reuses `logo-name.svg` (verified same art as vector 148:293; bbox-measured scale/centring compensation documented in-module). Transform/opacity only; the photo is animated — no SVG/WebGL beam recreation.
- **Exit hand-off:** on resolve, the screen copy swells once to 0.35 over 600ms (light blooms), then the veil fades over `--mc-entrance-duration` WHILE `body[data-home]` flips to "entered", so the Sprint-6 entrance (scrim → logo → nav → dates) runs beneath the lifting veil. The veil logo departs in 420ms — gone as the hero logo arrives; opacity choreography only, no FLIP. The entrance is HELD while the veil is up: home's tab/card/skeleton mount animations get a latched `held` class (`animation-play-state: paused`, released by `body[data-home="entered"]`) so the dates cascade plays under the lifting veil instead of invisibly beneath it. /shows is untouched.
- **Session cache:** `events-browser.ts` gains a sessionStorage read-through cache (keyed by status, TTL 30min), so home's fetch is reused by /shows and back-navigations. Note: on blocked deploys the ISR HTML always carries the veil, so repeat home visits still show it for the 1200ms min hold (a deliberate branded beat; skipping it client-side would reintroduce the SSR flash the min hold exists to prevent).
- **A11y:** veil wrapper `role="status"` + visually-hidden "Loading shows…", visuals `aria-hidden`, nothing interactive; all covered content (`SiteChrome` + page siblings) gets `inert` while veiled, removed at exit (verified: 15 Tabs during hold never leave `body`). Reduced motion: static photo + logo, beams dropped, plain opacity fades; the entrance's reduced path unchanged.
- **Perf:** measured LCP element on veiled loads is the veil **logo** (Chrome excludes the 10%-opacity photo as a low-entropy backdrop — learning #65's point exactly); both logo and photo ship SSR `fetchpriority="high"`. CLS **0** measured on a veiled load (fixed overlay; content beneath at final positions, learning #54). Dev preview: `?veil=1`, development-only, positive default-off (learning #73).
- **Tokens:** all new values are `--mc-veil-*` in token-map.css (bg, z 150, photo/beam/swell opacities, drift/beam/swell/settle/exit durations, logo widths 319px/221.5px, hold min/max); no raw hex or ms in components.
**Alternatives considered.** (1) Keep the skeleton treatment on home — superseded by explicit client direction; skeletons remain the post-cap and /shows path. (2) Hold the hero entrance until fetch resolve without a veil — rejected in the skeleton ADR (unbounded freeze); the veil bounds the wait with the 10s cap. (3) Recreate the light beams in SVG/WebGL — rejected by the brief: animate the photo itself. (4) Scroll-lock the page under the veil — rejected: inert covers interaction, and toggling overflow would add a scrollbar layout shift at exit.
**Consequences.** Easier: blocked-deploy first paint is a branded, choreographed moment instead of a skeleton grid; the veil→entrance crossfade makes the fallback invisible; one veil token block to mirror to Figma. Harder: the veil logo's scale/centring compensation is measured against `logo-name.svg`'s current bbox (re-check if the asset is re-exported); the entrance-hold `held` class couples ShowCard/ShowsSection CSS to the home body attribute (documented in both files); Chrome-only LCP heuristics were used to identify the LCP element — re-verify at the Gate-3 CWV pass on a real deploy.

## 2026-07-09 — Branded waveform loader replaces the shop spinner
**Stage:** 03-build
**Type:** UX / design tradeoff
**Status:** accepted

**Context.** Both /shop states (ProductGrid "Loading the shop…", ProductDetail "Loading this item…") used a generic 28px teal ring spinner (`.spinner`, `--mc-spinner-spin`). A spinner is a stock "waiting" signal with nothing of the artist in it — the same objection already raised against a spinner in the 2026-07-08 shows-skeleton ADR. The home boot veil is branded; these inline loaders were not. Direction (Levi, lead) after reviewing four music-themed concepts: ship the waveform.
**Decision.** New reusable presentational component `LoadingWave` (src/components/LoadingWave/) renders an audio-waveform silhouette — 24 bars on a sine height envelope (tallest at centre) with a scaleY pulse staggered per bar so it travels left-to-right. Dropped into the existing `.state` glass card in both shop loaders, replacing `.spinner`; the card keeps `role="status"` + the visible/announced copy, the graphic is `aria-hidden`. All colour/size/timing are new `--mc-wave-*` tokens; the retired `--mc-spinner-spin`/`-reduced` tokens and both `.spinner` blocks + `@keyframes shop-spin`/`detail-spin` are deleted. `BAR_COUNT` (component) is kept in lockstep with `--mc-wave-bars` (token), noted in both files.
**Rationale.** The waveform is the studio's own "motion is causality" applied to a load: the moving pulse *is* the waiting signal, and an audio waveform ties the affordance to the artist ("the site moves the way her music does") without the EDM read of the equalizer alternative. Transform/opacity only; teal-light matches the spinner's former accent so the register is unchanged. Reuses the exact `.state` card, so only the inner graphic changes.
**Alternatives considered.** (1) Equalizer bars — rejected: reads EDM, against the veil's own "concert haze, not an EDM rig" note. (2) Spinning vinyl w/ boot label — strong runner-up, deferred: heavier lift (needs the real `logo-name.svg` mark placed) for the same job. (3) Boot mark + sound rings — deferred: more literal, larger footprint than an inline loader wants. (4) Keep the spinner — rejected by direction.
**Consequences.** Easier: one shared `LoadingWave` now available to any future loading surface (shows/outreach could adopt it); shop loaders are branded; spinner tokens/CSS retired (net deletion). Harder: `BAR_COUNT`↔`--mc-wave-bars` is a two-place constant (documented both sides); reduced-motion path swaps the traveling pulse for a unison opacity breath on the static silhouette — re-verify at the Gate-3 pass alongside the preview. Motion-philosophy ADR still absent for this project (noted in the 2026-07-08 veil ADR); this inherits the veil's "cinematic per client direction".

## 2026-07-09 — Boot veil: procedural moving stage-lights replace the photo
**Stage:** 03-build
**Type:** UX / design tradeoff · Architecture
**Status:** accepted — amends the 2026-07-08 "Home boot veil" entry (lifecycle, timing, exit hand-off, session cache, a11y, inert, CLS all stand unchanged); supersedes only the veil's VISUAL layer (photo → procedural lights)

**Context.** The 2026-07-08 veil rendered a stage-lights photo as two stacked `<img>` — a base at `mix-blend-mode: luminosity` (10%) and a screen-blend copy whose opacity "breathed" — over the plum ground, with a 36s whole-image drift. The client reported two defects on the deployed veil (confirmed in incognito, so not a cache artifact): (1) the background "flips to a different layer mode" — the blended layer intermittently DROPS to unblended on compositing (a WebKit/Blink bug when a `mix-blend-mode` element also animates/promotes), and luminosity↔normal on a photo is a dramatic flip; (2) "the lights do not move" — the beams are baked into the photo, and the 36s -1.5%/1% whole-image nudge is sub-pixel-imperceptible; the "breath" only brightened, nothing travelled. The client explicitly approved recreating the light sources procedurally ("we don't have to keep the image … recreate the light sources another way so you can move them, use the image as a reference").
**Decision.** Replace the photo with a **procedural CSS concert-lighting scene** (`LoadingVeil.module.css`): 8 beam cones fanning from an upper truss (linear-gradient fill + `clip-path` cone + edge-feather `mask` — no filter), 8 lamp blooms capping each fixture, 7 floor gobo pools, 2 wide slow "room-pass" sweeps, and a haze fill — all composed over a radial plum ground (lifted `--mc-veil-bg` centre → site `--mc-bg` edges, the dark surround beams need to read as light). **Zero `mix-blend-mode`, zero `filter`; animates `transform` + `opacity` ONLY** (compositor-driven, off the main thread). Each beam does a real ~10-12° rotate SWEEP (~1°/s — plainly perceptible, verified) plus an opacity breath; every layer is phase-offset (sweeps 15-31s, breaths 7-14s) so the rig never pulses in unison. The exit "bloom" beat moved from the (deleted) screen-blend photo copy to a dedicated `.bloom` wash (0 → `--mc-veil-swell-opacity` on the swell phase). The stage photo (`public/images/loading/stage-lights.jpg`) is deleted — nothing references it, and the critical path no longer ships a 184KB image (LCP is unambiguously the logo SVG; CLS still 0, fixed overlay). Palette lives in token-map.css (`--mc-veil-c-*`, 6 rgb triplets); per-fixture geometry/phase are documented composition literals in the module (Instastar 2026-07-05 / ShowCard precedent, not design tokens). Reduced motion freezes every light at its authored REST frame — a fully composed, lit stage, never blank.
**Design process.** The three candidate rendering techniques (pure-CSS gradient cones / SVG cone+blur / layered radial-sweep) were generated as independent designs and scored by a judge panel (blend-mode-safety + perf weighted highest, then perceptible-motion, then craft); pure-CSS cones won (SVG's `feGaussianBlur`-under-rotation is an iOS-Safari perf gamble; the radial-sweep's 130vw conic layers cost first-composite raster). The winner absorbed the runners-up's best ideas (the sweep layers, rebuilt cheap; the lamp blooms) per the panel's build spec; `will-change` was capped to beams + sweeps only (10 promoted layers) per the panel's perf red-flag.
**Alternatives considered.** (1) Keep the photo, drop only `mix-blend-mode` — rejected: fixes the flash but not the dead beams (still baked-in); the client wanted movement. (2) Re-key the photo drift to a bigger amplitude — rejected: still can't move individual beams, and a large whole-image pan reads as a wobble, not lighting. (3) Canvas/WebGL volumetric beams — rejected: heavy per-frame main-thread work over the LCP while a live fetch runs; CSS transforms are free on the compositor. (4) SVG cones with blur — rejected by the panel (filter-under-rotation perf risk on iOS).
**Consequences.** Easier: the lights genuinely move, nothing blend-flashes, the veil ships no image on the critical path (faster, LCP = logo), and the whole scene is retunable via tokens + per-fixture literals. Harder: a ~26-layer CSS scene is more markup than two `<img>`; per-fixture geometry is Figma-art-directed-by-eye (not a 1:1 export, since the photo is gone — the Figma frames 148:292/295 remain the art-direction reference); the composited-alpha look is "lights over a dark stage," not true additive screen blending (the safe trade for killing the flash). Verified: `tsc` + `next build` clean; beams measured rotating (b3 −9°→−5°, b7 22°→27° over 5s) with all blend-modes `normal`/filter `none`; 390/1440 + reduced-motion + full exit (hold→swell bloom→fade→hero entrance) all correct against a blackhole-WP dev instance (real serverEmpty SSR). Cross-browser (Firefox/iOS Safari) profiling is the remaining Gate-3 item.

## 2026-07-10 — Sprint 09: LLM generation features cut (no free auth path for Vercel)
**Stage:** 03-build
**Type:** Product / scope call
**Status:** accepted — amends PLAN.md (stages/03-build/sprint-09-social-dashboard/PLAN.md) §4, §5a, §5b

**Context.** PLAN.md §4 specified the recommendation feed and idea helper calling the Anthropic Messages API (`claude-sonnet-5`) via raw `fetch` from Vercel route handlers, requiring a new `ANTHROPIC_API_KEY` — pay-per-token, no subscription path. Levi ruled out any further spend and asked whether the `health-dashboard` repo's Claude-powered chat (which he described as running "off his subscription plan") could be replicated here for free. Investigation of `health-dashboard/server/food-server.mjs` confirmed it uses the Claude Agent SDK's `query()`, which shells out to the local Claude Code CLI and authenticates via Levi's already-logged-in Claude Max subscription OAuth session on his Mac — the server explicitly refuses to start if `ANTHROPIC_API_KEY` is set (food-server.mjs:112-118, and that repo's own ADR-001), and stays reachable only via a persistent local process tunneled through Tailscale. That mechanism has no serverless equivalent: Vercel functions have no persistent filesystem for the Claude Code credential store, no interactive terminal for `/login`, and no way to keep a child CLI process alive between stateless cron invocations. Subscription billing is scoped to personal interactive use (claude.ai / Claude Code), not backend billing for a separate customer-facing feature.
**Decision.** Cut LLM generation entirely from Sprint 09. Ship the Performance tab (top-5 posts, sync health) and the Playbook tab (step cards + checklist, static JSON) — both zero-LLM-dependency. Migration trimmed to `sp_posts` / `sp_metric_snapshots` / `sp_sync_runs` (dropped `sp_recommendations`, `sp_idea_generations`). `src/lib/playbook/types.ts` trimmed to match. The §5 tab-IA default-tab change (rules → "Next Post") no longer applies since Next Post doesn't exist this sprint; the default tab stays whatever it is today, unchanged.
**Rationale.** No free, architecturally-sound path exists to power a Vercel-hosted, cron-driven feature off a personal Claude subscription. The health-dashboard's pattern is a legitimate solution for a single-user tool tied to one always-on Mac — it is not portable to a stateless multi-request web app, and repurposing personal subscription usage to bill a separate client's (Meghan's) product feature is outside what that subscription is for.
**Alternatives considered.** (1) Pay the ~$5-15/month API cost — rejected, explicit no-spend directive. (2) Replicate the health-dashboard's local-Mac-plus-Tailscale pattern for this feature — rejected: wrong fit for a Vercel-hosted, cron-driven site; would require Meghan's or Levi's machine to stay awake and reachable, which nothing else in this stack assumes. Levi will plan an alternate LLM-generation route, if any, in a separate Cowork session — out of scope here.
**Consequences.** Easier: sync, Performance, and Playbook tabs proceed exactly as planned, no new paid infra, no new failure mode tied to a personal machine's uptime. Harder: PLAN.md §4/§5a/§5b are void for this sprint — the "what should my next post be" and idea-helper surfaces do not ship; revisiting them later needs its own ADR (budget approval for API credits, or a Vercel-compatible persistent-process design — neither exists yet).

## 2026-07-10 — Sprint 9 token addition (auth_error banner tint)
**Stage:** 03-build
**Type:** UX / design tradeoff
**Status:** accepted

**Context.** The Performance tab's sync-health strip needs a visible banner for the `auth_error` state (§45/#59 verification discipline — the dashboard must never quietly show stale data as current). `--mc-accent-red-ink` already exists for the text, but no rgb triplet existed for a translucent red fill behind it, matching the existing `--mc-teal-rgb` / `--mc-accent-gold-rgb` chip-tint pattern (learning #15).
**Decision.** Add `--mc-accent-red-rgb: 209 62 91` to `token-map.css` (the `--mc-accent-red` channels). The banner composes `rgb(var(--mc-accent-red-rgb) / 0.16)` for the fill and `--mc-accent-red-ink` for text, mirroring the existing gold/teal chip-tint composition exactly.
**Alternatives considered.** (1) A flat `--mc-accent-red-bg` hex — rejected, breaks from the established channel-triplet pattern the rest of the palette uses for translucent fills. (2) Reuse `--mc-accent-pink-rgb` — rejected, pink is reserved for venue red (2026 refresh note) and is a different hue from the status-red already in use for `confidence: low`.
**Consequences.** Easier: one more rgb triplet slots into the existing composition pattern, no new hue introduced. Harder: one more token to mirror into the `.md` template + Figma at the next sync pass.

## 2026-07-10 — playbook.json schema v2 (action/insight/checklist) — step cards + pre-publish checklist
**Stage:** 03-build
**Type:** Architecture · Product / scope call
**Status:** accepted — amends "Hidden social playbook page" (2026-07-04) / "Playbook route renamed" (2026-07-04)

**Context.** PLAN.md §5d called for turning the existing rules document into an actionable step-card format: each rule gets an `action` (imperative headline — what you *do*) and an `insight` (1-2 sentence distilled *why*), plus a top-level `checklist` array for a pre-publish ritual. Content is authored from the existing `evidence` text already in the file — no new research needed.
**Decision.** Bumped `meta.version` to 2. Added `action` + `insight` to all 14 rules (7 IG + 7 FB), authored by Claude from each rule's existing `rule`/`evidence` text (transformed via a one-off Node script for guaranteed-valid JSON, not hand-edited). Added a 7-item top-level `checklist` (send-worthy, save-worthy, hook timing, watermark, no caption link, no engagement bait, posting window), each linking back to its source rule(s) by id. Built a reusable `Disclosure` primitive (`src/components/Disclosure/`) — grid-rows-based expand/collapse, reduced-motion drops the transition — and wrapped `evidence` in it, collapsed by default. Built `Checklist` (`src/components/Checklist/`) as the tab's one client island: real `<input type="checkbox">`, ephemeral state (never persisted — ADR's own reasoning: a pre-checked checklist would be a lie), a "N of 7" text progress line (not a bar, per the slop-blocklist), and each item's "Why" link jumps to `#<rule-id>` with a `:target` highlight. `RuleBlock` gained `id={rule.id}` for the anchor targets. Everything else about the Playbook tab (server-rendered, static, JSON-import-at-build) is unchanged.
**Rationale.** The rules document already had the research; what it lacked was a scannable "what do I do" layer above the analytical "why" layer. Splitting action (headline) / rule (body) / insight (quiet why) / evidence (disclosed detail) gives Meghan a fast read with the receipts one click away, without duplicating content or re-researching anything.
**Coordination item — not resolved in this session.** The weekly Cowork research task (2026-07-04 ADR) that re-runs research and diffs against this JSON lives outside this repo (Levi's own scheduled-task config) and still emits v1-shaped edits (no `action`/`insight`, no `checklist` maintenance). **Levi needs to update that task's prompt to the v2 shape** — maintain `action`/`insight` when a rule changes, never drop `checklist` — or the next automated run will silently regress the file toward v1 shape on its next PR.
**Alternatives considered.** (1) Skip the insight field, action only — rejected: the plan explicitly wants the "why" visible without opening the full evidence disclosure. (2) Persist checklist state (localStorage) — rejected: a pre-checked pre-publish ritual is dishonest; ephemeral-per-visit was the explicit call.
**Consequences.** Easier: the tab now reads as an actionable checklist-and-cards surface, not just a research memo; "Why" links give the checklist provenance back to the rules. Harder: the weekly automation needs a manual prompt update (above) before its next run, or it will write v1-shaped JSON back into a v2 file.

## 2026-07-11 — Live backfill run: metric set frozen, two real fixes found
**Stage:** 03-build
**Type:** Architecture
**Status:** accepted — closes the PLAN.md §0/§10 "verify live metric names before freezing" flag

**Context.** Once Levi supplied `SUPABASE_SERVICE_ROLE_KEY` and `META_SYSTEM_USER_TOKEN`, `npm run playbook:backfill` ran against the real account (4358 media items, full history). Three real issues surfaced that couldn't have been caught without live data:
1. **Metric set confirmed working** for `FEED` and `REELS` as documented — 1522 of 1533 eventually-synced posts got the full `reach,views,likes,comments,saved,shares,total_interactions` set clean. 2825 media items are permanently insight-less (`error_subcode: 2108006`, "Media Posted Before Business Account Conversion" — sampled and confirmed across the whole unavailable set), exactly the case `metrics_available=false` exists for.
2. **One real gap in the metric set:** 11 media items — all legacy `FEED`+`VIDEO` posts from 2022 (pre-Reels-consolidation, i.e. old IGTV-era video-in-feed) — reject the full metric list ("does not support the views, likes, comments, shares, total_interactions metric for this media product type", code 100, no subcode) but accept `reach` alone. `getMediaInsights()` now retries once with a `["reach"]` fallback on this specific error shape before giving up, rather than failing the media outright.
3. **`thumbnail_url` is null for `IMAGE` and `CAROUSEL_ALBUM` media** — the Graph API only populates it for `VIDEO`/`REELS`; every FEED photo/carousel returned `thumbnail_url: null` on discovery, which would have shipped Top 5 as five placeholder tiles for a photo-heavy account. New `displayThumbnail()` helper falls back to `media_url` (confirmed live: a static, usable image for both `IMAGE` and `CAROUSEL_ALBUM` — carousel's `media_url` is its cover image) — excluded for `VIDEO`, whose `media_url` is the raw `.mp4`, never valid as an `<img>` source.
**Decision.** Ship all three fixes as part of the frozen metric list rather than deferring: `isPreBusinessMediaError()` tightened from "any non-auth error" to the confirmed `error_subcode: 2108006` check (the backfill script's catch now has three real branches — auth/permanent/transient — instead of two); a metric-fallback retry for the legacy-video case; `displayThumbnail()` wired into both the daily sync route and the backfill script. Also added a retry-once wrapper to `graphFetch` (mirroring `events.ts`'s established pattern) after a live discovery call hit a transient connection reset on its first attempt.
**Rationale.** All three were invisible without hitting the real account — the plan's own §0 called this out explicitly ("a wrong metric name errors the whole insights call... must verify... before freezing"). Backfilling once, reading the actual failure list instead of the aggregate count, and checking a raw `curl` against three of the eleven exact IDs was enough to find the real cause for each.
**Alternatives considered.** (1) Leave the 11 legacy videos as permanent failures — rejected, they're real posts with real reach that a resync would keep re-attempting and re-failing forever with no such retry. (2) Add a `media_url` column instead of folding into `thumbnail_url` — rejected: `thumbnail_url` already means "the image to display," a second column with an app-level COALESCE at every read site is more places to get it wrong than one fallback at write time.
**Consequences.** Easier: the Top 5 list now shows real photography instead of placeholder tiles for a FEED/carousel-heavy account; a resync of old FEED video content self-heals instead of permanently erroring. Harder: `displayThumbnail()` embeds a media_type-specific assumption (`VIDEO`'s `media_url` is never image-safe) that would need revisiting if Meta ever changes what that field returns for video.

## 2026-07-11 — Playbook Facebook target corrected to the music Page (facebook.com/meghanclarisse)
**Stage:** 03-build
**Type:** Product / scope call
**Status:** accepted — amends "Hidden social playbook page" (2026-07-04)

**Context.** Levi flagged that the playbook was "pulling from her personal site, not her music page." Investigation first suspected the Instagram sync target, but Levi confirmed the IG is correct (`@meghanclarissecave`, IG Business Account `17841401582839394`); a briefly-considered retarget to `@megcavemusic` (`17841400063028343`) was reverted the same session — that is an old/secondary account. The real error was in `src/data/playbook.json`: the original 2026-07-04 brief listed `facebook.com/meghancave/` (her personal profile) as the Facebook account, and the profile-scan notes carried an unresolved "very likely the same artist under facebook.com/meghanclarisse" hedge.
**Decision.** Set the playbook's Facebook account to `https://www.facebook.com/meghanclarisse/` ("Meghan Clarisse Music") and resolve the profile-scan hedge with live Graph API data.
**Rationale.** Verified live 2026-07-11 via the System User token: Page ID `108048260606098` has username `meghanclarisse`, name "Meghan Clarisse Music", category Musician, `followers_count` 2,961 — the same Page that already backs the Instagram Business Account sync. The Meta Graph API integration (`meta.ts`, Supabase data, backfill) was correct all along; no data wipe or re-backfill is needed.
**Alternatives considered.** (1) Retarget the IG sync to `@megcavemusic` — reverted: Levi confirmed `@meghanclarissecave` is her active IG; `@megcavemusic` (16 media, 1,740 followers) is old/secondary. (2) Keep `/meghancave/` and note the ambiguity — rejected: the hedge was resolvable with one authenticated Graph call.
**Consequences.** Easier: playbook scope, site social config, and the Graph API sync now all agree on one account pair (IG `@meghanclarissecave` + FB Page `meghanclarisse`); the FB follower figure is now a verified data point (2,961) instead of a medium-confidence 1.2K search snippet. Harder: nothing material — JSON-only change plus a clarifying comment in `meta.ts`; weekly refresh contract unchanged.

## 2026-07-11 — Boot veil: exit bloom wash removed
**Stage:** 03-build
**Type:** UX / design tradeoff
**Status:** accepted — amends the 2026-07-09 "procedural moving stage-lights" entry (removes only the `.bloom` exit-beat element it introduced; the beam/lamp/pool rig, phase state machine, and swell-hold timing all stand unchanged)

**Context.** Client flagged a soft full-screen brightness increase near the end of the boot-veil animation, on both mobile and desktop, and asked for it to be found and removed — explicitly keeping the logo's own highlight sweep. That brightening was `.bloom`: a `position:absolute; inset:0` radial white/magenta wash sitting under the logo, opacity 0 → `--mc-veil-swell-opacity` (0.4) on the swell/fade phases, added by the 2026-07-09 ADR as "the light blooms once before the veil lifts." It read as an unintended flash rather than a deliberate beat.
**Decision.** Delete the `.bloom` element (`LoadingVeil.tsx`) and its CSS (`.bloom` base rule + the `[data-phase="swell"/"fade"]` opacity transition, `LoadingVeil.module.css`) along with the now-unused `--mc-veil-swell-opacity` token. `.logoBox .shimmer` — the left-to-right brand-pink sweep masked to the name SVG — is untouched; it was never part of the full-screen wash. `--mc-veil-swell` (the 600ms swell-phase hold duration) is kept: it still gates the hold→swell→fade state machine in `HomeScene.tsx`, a timing beat independent of the (now-removed) visual wash that used to run during it. Stale comments referencing "the light blooms" in both files updated to describe the hold beat plainly.
**Alternatives considered.** (1) Lower `--mc-veil-swell-opacity` instead of deleting — rejected: the ask was to remove the effect, not tune it down, and a residual wash still risks reading as a flash at any nonzero opacity. (2) Also collapse the swell/fade phase distinction since nothing visually differs between them post-removal — rejected: swell's hold duration is still a deliberate beat (gives the composed stage a beat to sit on before lifting) independent of the wash; collapsing phases is a bigger, unrequested state-machine change.
**Consequences.** Easier: the exit no longer brightens the whole screen; one dead token removed. Harder: none — verified `tsc --noEmit` clean; visually confirmed in browser (mobile 375px) that the veil lifts straight to the hero entrance with the logo sweep intact and no wash.

## 2026-07-11 — Sprint 09 wrap-up: production cron unverified, dead Cowork task left inert
**Stage:** 03-build
**Type:** Product / scope call
**Status:** accepted — leaves two items open, tracked here rather than blocking wrap-up

**Context.** Sprint 09 close required confirming (1) the daily `/api/playbook/sync` cron (`vercel.json`, `0 8 * * *`) has fired successfully at least once since merge (2026-07-10), and (2) what to do with the weekly Cowork scheduled task on Meghan's account, already known dead (Cowork's sandbox blocks `api.github.com` — it can never open a PR) and superseded by the working Claude Code desktop scheduled task on Meghan's own machine (verified via PRs #37 and #38, merged 2026-07-11).
**Decision.** (1) Do not mark the cron verified. Live `https://megcmusic.com/api/playbook/summary` returns `lastSync: null`, `health: "stale"`; a direct Supabase REST query against the live project (`lydxxqrhmlubanneepyl`, using the local `SUPABASE_SERVICE_ROLE_KEY`) confirms `sp_sync_runs` has **zero rows** for `kind='sync'` — not one run, successful or failed, has ever inserted a row. Since `hasCronSecret()` (`src/lib/playbook/http.ts`) rejects with 401 *before* `sync/route.ts` reaches its first DB insert, and returns `false` unconditionally when `process.env.CRON_SECRET` is unset in the Vercel Production environment, the zero-row result is consistent with every invocation — including Vercel's own scheduled trigger — 401ing before touching the database. This is a **hypothesis, not a confirmed root cause**: the connected Vercel MCP account got 403 Forbidden on both `get_runtime_logs` and `get_runtime_errors` for this project ("does not have access" — same gap as `vercel-deploy-ci-only.md`), so Vercel's own Cron Jobs invocation history and the Production env var list could not be checked directly. Flagged to Levi as the next action: check Vercel dashboard → megcmusic-site → Settings → Environment Variables for `CRON_SECRET` (Production), and Settings → Cron Jobs for the actual invocation/status history. If the secret is missing, adding it needs no code change — the next scheduled run (tomorrow 08:00 UTC) should self-heal.
(2) Leave the dead Cowork task as an inert artifact rather than delete it this session. `mcp__scheduled-tasks__list_scheduled_tasks` in this session returned no tasks at all, confirming that MCP is scoped to Levi's own account/machine — there is no path from this session to Meghan's separate Cowork account, so deletion isn't possible here regardless of preference.
**Rationale.** Neither item is safe to resolve further without access this session doesn't have (Vercel project visibility; Meghan's Cowork account). The dead Cowork task fails silently (network-blocked, no PR, no side effects) so leaving it live costs nothing but confusion risk; the cron gap is real (dashboard is showing stale data to Meghan right now) and needs a human with Vercel dashboard access, not a code fix.
**Alternatives considered.** (1) Guess at and patch `CRON_SECRET` in code — rejected, the gap (if real) is a missing Vercel env var, not a bug; a code change would do nothing. (2) Have Levi grant this session Meghan's Cowork credentials to delete the task now — rejected, out of scope to request mid-session; deferred to whenever he or Meghan next has that access.
**Consequences.** Easier: both open items are now written down with the exact evidence and next action, instead of living only in this conversation. Harder: Sprint 09 cannot be called fully verified until Levi confirms the Vercel env var and either fixes it or reports a different cause; the Cowork task stays as a live-but-harmless artifact until someone with her account access removes it.

## 2026-07-11 — Daily playbook sync timeout: real cause found, `CRON_SECRET` hypothesis wrong (amends "Sprint 09 wrap-up")
**Stage:** 03-build
**Type:** Architecture
**Status:** accepted — corrects the same-day "Sprint 09 wrap-up" entry above

**Context.** The wrap-up entry above guessed a missing `CRON_SECRET` env var as the reason `lastSync` stayed null. `CRON_SECRET` was in fact already set 2026-07-10 and works — the guess was wrong. Live investigation found the real cause: `scripts/playbook-backfill.ts`'s pre-business-media branch marks `metrics_available=false` but never sets `metrics_synced_at`, so those 2,825 rows keep matching `sync/route.ts`'s active-window select (`.or(posted_at.gt.<90d>,metrics_synced_at.is.null)`) forever. Every cron invocation re-attempted sequential Graph insight calls for all 2,825, blowing Vercel's runtime budget — a 504 logged 2026-07-11 15:11 MT, leaving `sp_sync_runs` row id 8 stranded at `status='ok'`, `finished_at` null.
**Decision.** In `src/app/api/playbook/sync/route.ts`: (1) chain `.eq("metrics_available", true)` onto the active-window select — the column defaults `true`, so newly discovered posts still qualify; (2) in the insights loop's catch block, branch on `isPreBusinessMediaError(err)` and mark that post `{ metrics_available: false, metrics_synced_at: now }` before counting it skipped — mirroring the backfill script's marking, but fixing the backfill's own gap so the post is never re-selected; (3) add `export const maxDuration = 300;`. Data repair: `sp_sync_runs` id 8 (the timed-out row) set to `status='error'`, `detail='timed out (pre-fix)'` via direct Supabase REST PATCH. Two unrelated stranded `backfill`-kind rows (ids 1, 4 — the CLI script exits on error without setting `finished_at`, a separate pre-existing gap) were left untouched, out of scope here.
**Rationale.** The active-window select's `.is.null` clause was the actual trap, not the cron auth guard — `hasCronSecret()` never even factored in, since the cron secret was already correct. Filtering on `metrics_available` stops the 2,825 already-marked rows from ever re-entering the select; fixing the catch block stops any future pre-business media from falling into the same trap the backfill script created.
**Alternatives considered.** (1) Backfill a one-time UPDATE to set `metrics_synced_at` on the 2,825 rows instead of adding the `.eq("metrics_available", true)` filter — rejected: the filter is a smaller, more legible diff and is also correct for any future permanently-unavailable post, not just this batch. (2) Widen `sync/route.ts`'s catch to treat every error like `isPreBusinessMediaError` — rejected: would silently swallow real transient failures the daily cadence is supposed to self-heal.
**Consequences.** Easier: the daily sync now does bounded work (active window + never-synced only, correctly narrowing over time) and stays well inside the 300s ceiling; `sp_sync_runs` history is accurate again. Harder: `maxDuration=300` requires a Vercel plan that allows it — if the account is Hobby-tier this ships as a no-op cap rather than a hard guarantee; confirm plan tier if the timeout recurs. The redundant `megc-playbook-weekly-refresh` Cowork task on Levi's own scheduler is confirmed gone — `list_scheduled_tasks` in this session returned zero tasks, consistent with deletion.

## 2026-07-11 — Daily playbook sync still 504ing: residual cause was full-history discovery, not the re-attempt loop (amends "Daily playbook sync timeout" above)
**Stage:** 03-build
**Type:** Architecture
**Status:** accepted — amends the same-day "Daily playbook sync timeout" entry above

**Context.** PR #39 shipped and fixed the re-attempt loop (the 2,825 permanently-unavailable rows no longer re-enter the active-window select), but a manual run still 504ed at the 300s ceiling. The Vercel trace showed why: `discoverAllMedia()` was walking the account's entire history — ~88 sequential `graph.facebook.com/.../media` paging calls for all 4,358 media — before the insights loop even started, consuming the whole budget; only 3 posts got as far as an insights call before timeout. The insights loop itself (yesterday's fix) works correctly once it runs.
**Decision.** In `src/lib/playbook/meta.ts`: added `discoverRecentMedia(cutoffISO)` — same paging as `discoverAllMedia`, but the Graph API returns media newest-first by default, so paging stops as soon as an entire page is older than the cutoff (a page straddling the boundary is kept whole); bumped page size to `limit=100` for this path to roughly halve page count. `discoverAllMedia` is unchanged and now used only by `scripts/playbook-backfill.ts`, which needs full history regardless of runtime. In `src/app/api/playbook/sync/route.ts`, the daily sync now calls `discoverRecentMedia(activeCutoff)` (same 90-day window already used for the metrics-refresh select) instead of `discoverAllMedia()`. To preserve the CDN-thumbnail-expiry invariant without a full-history re-walk, extracted the summary route's scoring query into a shared `src/lib/playbook/scoring.ts` (`fetchScorablePosts` + `topPostsFrom`, one definition for both consumers); after the insights loop, the sync computes the current top-5 scorable post ids and does a targeted `getMediaNode()` + `displayThumbnail()` refresh of just those posts' `thumbnail_url` (~5 Graph calls), best-effort — a failure there is cosmetic and never fails the sync. The run detail now logs `pages=N topRefreshed=N` for future log forensics.
**Rationale.** A 90-day-old post that already has `metrics_synced_at` set has no reason to be rediscovered daily — the sync only needs to see media newly posted (or still un-synced) within the active window, which is a small, bounded page count regardless of how large the account's full history grows. Isolating the thumbnail-refresh concern to the top 5 (the only posts actually rendered on the dashboard) means the expiry invariant survives without paying for a full re-walk.
**Alternatives considered.** (1) Keep `discoverAllMedia()` in the sync path and just raise `maxDuration` further — rejected: Vercel's practical ceiling is a hard wall regardless, and the account's history only grows, so this would recur. (2) Refresh thumbnails for every post in the active window instead of just the top 5 — rejected: most of the active window isn't displayed anywhere; the dashboard only ever shows the top 5, so refreshing more is wasted Graph calls for no visible benefit. (3) Drop the thumbnail-refresh invariant entirely now that discovery is windowed — rejected: `thumbnail_url` for the top 5 is exactly the CDN-expiry case the invariant was written for; the account's Top 5 rotates, so a window-only discovery would otherwise let a displayed thumbnail silently rot.
**Consequences.** Easier: daily sync discovery is now proportional to the active window, not total account history — stays fast as the account's post count keeps growing; the top-5 scoring logic has one definition instead of two. Harder: `discoverRecentMedia`'s "entire page older than cutoff" stop condition assumes the Graph API's newest-first default holds — if Meta ever changes that ordering silently, discovery would stop early and miss older active-window posts (no current evidence this is a risk; worth a spot-check if active-window post counts ever look short).

## 2026-07-12 — Outreach RLS turned on for all three tables (supersedes sprint-08 "RLS disabled")
**Stage:** 03-build
**Type:** Architecture
**Status:** accepted — supersedes the sprint-08 outreach-engine ADR's "RLS disabled" line

**Context.** A follow-up-templates brief asserted RLS was already enabled on the outreach tables; the sprint-08 ADR and the init migration both say the opposite (RLS deliberately off, service role reached only server-side, `grant all` used instead). This session had no DB credentials for the actual `megcmusic-outreach` project (Meghan's own Supabase account, `lydxxqrhmlubanneepyl` — the connected Supabase MCP only sees Levi's own `bahn-cave-wedding` project) to check live state directly. Asked Levi to resolve the conflict rather than guess.
**Decision.** Turn RLS on for `prospects`, `templates`, and `messages`, with an explicit `for all to service_role using (true) with check (true)` policy on each — defense in depth on top of Supabase's default `service_role` `BYPASSRLS`, since access patterns are unchanged (every read/write still goes through server route handlers using the service role; no client-side Supabase anywhere in this app). Shipped as SQL in `supabase/migrations/20260712000000_outreach_followup_templates.sql`, not yet applied — this session lacks write access to the live project (see below).
**Rationale.** Levi's call, made explicitly to resolve the brief-vs-ADR conflict rather than have this session guess. Since `service_role` bypasses RLS by default on Supabase-provisioned Postgres, turning it on costs nothing functionally and closes the gap if that default is ever misconfigured or revoked.
**Alternatives considered.** Leave RLS off per the original ADR — rejected by Levi in favor of turning it on now that the question was raised.
**Consequences.** Easier: outreach tables now match the RLS-on default the brief assumed; no app-code changes needed since service_role access is unaffected either way. Harder: **the migration is unapplied** — this session's Supabase MCP is authenticated to Levi's own account, which cannot see or write to Meghan's `megcmusic-outreach` project. To apply it, either (a) Meghan adds Levi's Supabase account as a member of that project/org so the existing MCP connection picks it up, or (b) run `supabase db push` (or paste the migration SQL directly in the Supabase SQL editor) from a session authenticated as Meghan's account. Project ref: `lydxxqrhmlubanneepyl`.

## 2026-07-12 — Follow-up templates: reset-on-edit for follow-ups only, initials unchanged
**Stage:** 03-build
**Type:** Architecture
**Status:** accepted

**Context.** The same follow-up-templates brief asked that editing a follow-up template reset its approval status "same as initials" — but the sprint-08 ADR and the current PATCH route explicitly do the opposite for initials (editing an approved initial does NOT reset approval, so the weekly run always sends the latest copy without re-review). Asked Levi to resolve rather than silently reverse the logged initials behavior.
**Decision.** Follow-ups reset to `pending` (and clear `approved_at`) on any content edit (subject/body/signature) that isn't itself an approve call; initials keep the existing no-reset-on-edit behavior. Implemented in `src/app/api/outreach/templates/[key]/route.ts`.
**Rationale.** Levi's call. The two kinds now intentionally behave differently, but each matches what's actually specified: initials match the standing ADR, follow-ups match the new brief's explicit requirement.
**Alternatives considered.** Reverse the initials ADR too, for uniform behavior — rejected: no one asked for that change, and it would remove the "approve once, the weekly run always uses the latest copy" property PERSONAL_TOUCH-gated initials depend on.
**Consequences.** Easier: follow-up copy (which has no per-prospect research pass, unlike `{{PERSONAL_TOUCH}}`-gated initials) always gets a fresh look after a content change before the automation can send it. Harder: the two template kinds now have genuinely different edit semantics — worth a one-line callout if this ever confuses a future session skimming the route.

## 2026-07-12 — Sprint 10: Megs Playbook redesigned as an iOS-feel PWA with a local-Mac Claude generation daemon
**Stage:** 03-build
**Type:** Architecture · Product / scope call
**Status:** accepted — reopens the LLM-generation door the 2026-07-10 "Sprint 09: LLM generation features cut" entry closed, via the architecture that entry said didn't exist yet

**Context.** Levi's sprint brief (stages/03-build/sprint-10-playbook-redesign/CONTEXT.md) directs a full redesign of `/megs-playbook` as a mobile-first PWA (installed from megcmusic.com, native-feel push/pop transitions, four surfaces + a guided AI creation flow). Sprint 09 cut LLM features because no free auth path exists for Vercel serverless. The brief resolves that with the health-dashboard operating pattern: the PWA never calls an LLM — it enqueues a `generation_jobs` row in Supabase; a local daemon on Meghan's Mac (`agent/playbook-agent.mjs`) polls, runs `claude -p` under her Claude subscription's local OAuth session, and streams results back into the row.
**Decision.** Build per the brief: PWA stays at `/megs-playbook` on Vercel (HTTPS for SW install); new Supabase tables `generation_jobs`, `storyboards`, `tips`, `checklist_state` (RLS on + service_role policy + grants, per the 2026-07-12 outreach RLS posture); daemon in a new top-level `agent/` folder (manifest updated); Zustand for creation-flow state, TanStack Query for server state; Framer Motion under the Systemic Restraint philosophy; Serwist service worker. Existing Meta Graph sync, outreach engine, and playbook.json v2 plumbing are consumed as-is.
**Alternatives considered.** (1) Anthropic API keys on Vercel — rejected 2026-07-10 (spend). (2) Keep the static playbook page — rejected: the brief's whole point. (3) Tunnel a local web server for the UI — rejected: Vercel already serves HTTPS; only generation needs the Mac.
**Consequences.** Easier: LLM features ship with zero API spend; generation state is inspectable rows; the PWA is testable without the daemon via MOCK_GENERATION fixtures. Harder: generation availability now depends on Meghan's Mac being awake (accepted — same dependency class as the weekly outreach run); the daemon is new ongoing infrastructure with launchd lifecycle to verify by runtime artifacts (learnings #86/#87).

## 2026-07-12 — Generation status via server-proxied polling, not client-side Supabase Realtime
**Stage:** 03-build
**Type:** Architecture
**Status:** accepted — narrows the brief's §2 "Supabase Realtime (fallback: polling)" line

**Context.** Client-side Realtime requires shipping `NEXT_PUBLIC_SUPABASE_*` anon credentials and RLS select policies on `generation_jobs`. This app has zero client-side Supabase (all DB access is server-side service-role via `appDb.ts` — logged posture), and `/megs-playbook` is an unauthenticated slug-obscurity route: an anon-readable `generation_jobs` table would make Meghan's ideas and storyboards publicly readable by anyone with the anon key, violating the same brief's §6 security bar.
**Decision.** The PWA polls `GET /api/playbook/jobs/[id]` (server-proxied, service-role behind the route handler) at 2.5s while a job is non-terminal, stopping on `done`/`error` — well inside the 2-minute cap the brief itself sanctions for the polling path. No `NEXT_PUBLIC_SUPABASE_*` env is ever introduced.
**Alternatives considered.** (1) Realtime with anon key + RLS policies — rejected: public readability of private creative data on an unauthenticated surface. (2) Server-Sent Events from a route handler — rejected: Vercel function duration cost for a 30s–2min stream, no gain over 2.5s polling at this scale. Revisit Realtime if the page gains real auth (the deferred JWT sprint).
**Consequences.** Easier: security posture unchanged (service key server-only, no new public surface); one fewer client dependency. Harder: streaming-in progress arrives with up to 2.5s latency (imperceptible against a 30s–2min generation); the staged progress narrative reads job status, not a push channel.

## 2026-07-12 — Tips seed ships as reviewed per-surface JSON + an idempotent script, not a SQL seed migration
**Stage:** 03-build
**Type:** Stack / tech choice
**Status:** accepted

**Context.** The brief requires a 200+ tip seed library "as a reviewed seed script," explicitly so Levi can read every tip in review. The repo precedent for seeding is a SQL migration (outreach templates), but 210 tips as SQL INSERT literals is hostile to review and to Meghan's later reading.
**Decision.** Tips live in `scripts/tips-seed/{daily-insight,booking-insight,stat-insight,why-this-works,checklist}.json` (52/42/42/42/32 = 210, each `{body, tags}`), inserted by `npm run playbook:seed-tips` (`scripts/seed-tips.ts`) which validates shape, refuses to double-seed (counts existing `source='seed'` rows; `--force` to override), and inserts per surface.
**Alternatives considered.** (1) SQL seed migration per the outreach precedent — rejected: unreadable diff for 210 prose rows and migrations aren't re-runnable for a content refresh. (2) Committing tips into the app bundle — rejected: tips are DB rows the daemon grows/retires; a bundled copy would drift.
**Consequences.** Easier: every tip is a readable line in review; re-seeding is explicit and guarded. Harder: one more manual go-live step (run the seed after applying the migration — captured in the final report's checklist).

## 2026-07-12 — Home "Your Next Post" is a derived rule-based recommender, not an LLM call
**Stage:** 03-build
**Type:** Architecture · UX / design tradeoff
**Status:** accepted

**Context.** The Home comp shows a daily "Your Next Post" recommendation and a 3-day weekly plan, but no recommendation data source exists: Sprint 09 dropped `sp_recommendations`, and the sprint's generation queue kinds don't include a recommender. Routing it through the local daemon would make the Home screen's centerpiece dependent on Meghan's Mac being awake every morning — the one dependency the daemon architecture confines to explicit creation-flow actions.
**Decision.** Derive the recommendation in app code (learning #96): a fixed archetype vocabulary (`src/lib/playbook/archetypes.ts`, 8 post archetypes authored in her register, each grounded in named playbook.json rules and tagged for why-this-works tip matching) + a deterministic selector (`recommend.ts`) seeded by the America/Denver date — stable all day, new tomorrow — steering away from the most recently posted format and filling the weekly plan with the next three posting-window days. Served by `GET /api/playbook/recommendation`; "Let's go!" seeds the creation flow with the archetype's `seedIdea`, where the real LLM takes over.
**Alternatives considered.** (1) A new daemon job kind — rejected: makes Home's first paint depend on the Mac's uptime and adds a kind/migration for content a rule engine expresses honestly. (2) Serving a `daily_insight` tip as the recommendation — rejected: tips advise, a recommendation must seed the creation flow with an actionable idea.
**Consequences.** Easier: Home always has a recommendation, offline-cacheable, no new infra; the archetype table is a reviewable, editable product surface. Harder: recommendations rotate over a fixed vocabulary rather than reacting to this week's specific metrics — the creation flow's questions job (which does get live stats context) is where per-post intelligence actually lands; revisit if the archetype rotation reads stale in real use.

## 2026-07-12 — Four playbook text tokens lifted along-hue to clear AA (comp values recorded)
**Stage:** 03-build
**Type:** UX / design tradeoff
**Status:** accepted

**Context.** Gate-3 verification measured four comp-extracted text colors below the AA floor on the playbook's dark grounds (worst case = the plum-tint card composite): `--pb-text-muted` #705F57 at 2.90:1 (12px sublabels/chips/meta — also under the 3:1 non-text floor as the Reel/Post badge border), `--pb-accent-red` #D13E5B as text at 3.81:1, `--pb-wtw-body` #7E5D6F at 3.08:1, `--pb-card-text` #A35887 at 3.60:1. AA on body copy is a WORKSPACE §3 non-negotiable that outranks comp fidelity (precedent: the 2026-06-16 venue-red `-ink` ADR).
**Decision.** Lift each token's value along its own hue to the first step clearing 4.5:1 against both grounds: muted → #948781 (4.57), red text → #DA637A (4.58), wtw-body → #9C8290 (4.55), card-text → #B4769D (4.56). Decorative fills keep the comp values via the separate channel tokens (`--pb-accent-red-rgb` for the Stats rank watermark, `--pb-card-rgb` for card fills); the extraction spec remains the record of the comp's original values. The sub-AA `--pb-slash` (#463C31) and ★ divider (#3C2736) are accepted as decorative punctuation whose meaning is carried by layout, not color.
**Alternatives considered.** (1) Ship comp-exact and flag — rejected: AA is non-negotiable, not a flag. (2) Additive `-ink` twins keeping the originals — rejected here: all four tokens are text-only consumers (fills already route through the `-rgb` channel tokens), so in-place values with recorded originals leave no dangling sub-AA token to misuse.
**Consequences.** Easier: every text run on the surface now measures ≥4.5:1; the badge border clears 3:1. Harder: the built surface reads slightly lighter than the Figma comp in these four roles — visible in the review screenshots for Levi to accept or send back for a comp-side repaint.

## 2026-07-13 — Generation daemon runs as a LaunchDaemon under a dedicated user on Levi's Mac, not on Meghan's own laptop

**Stage:** 03-build (go-live)
**Type:** Architecture · Ops
**Status:** accepted — narrows the 2026-07-12 Sprint 10 ADR's "Meghan's Mac" line

**Context.** The Sprint 10 architecture ADR assumed the daemon (`agent/playbook-agent.mjs`) runs on Meghan's own Mac, under her own login, via a per-user LaunchAgent. During go-live, her actual machine turned out to be a Windows 10 Home laptop (11th-gen i3-1115G4, 8GB RAM / 7.76GB usable, 238GB SSD) — no Mac exists to install a LaunchAgent on, and Levi judged the hardware underpowered for running the daemon reliably. Levi's call: run it on his own Mac instead, under a second, dedicated macOS user account logged into Meghan's own Claude subscription (preserving the "her subscription, not a metered API key" property the original architecture was built around).
**Decision.** Daemon runs as a system-wide **LaunchDaemon** (not the LaunchAgent the brief specified), installed via a new `agent/install-launchdaemon.sh` (+ `uninstall-launchdaemon.sh`, `com.megcmusic.playbook-agent-daemon.plist`), under a dedicated macOS user account on Levi's Mac authenticated as Meghan. A LaunchDaemon was chosen over running the LaunchAgent under that second account via Fast User Switching: a LaunchAgent's `gui/<uid>` domain only stays alive while that user has an active session (Fast User Switching preserves it, a full log-out kills it), which is a footgun for an account nobody will remember to never log out of. The LaunchDaemon's `system` domain has no such dependency. Setup requires: Node installed system-wide (not per-user nvm, or the second account's process can't execute it), the repo cloned under that account's own home (file ownership), and — critically — that account has logged in and run `claude -p` interactively at least once before the LaunchDaemon is installed, to unlock Keychain access for the CLI's stored credentials. Documented in `agent/README.md`.
**Alternatives considered.** (1) Install the daemon on Meghan's Windows laptop — rejected: `agent/install-launchd.sh` is launchd-specific (macOS-only); a Windows Task Scheduler equivalent was scoped but not chosen, and her hardware was judged too weak for reliable background LLM-CLI work. (2) LaunchAgent under the second macOS account, relying on Fast User Switching to keep it alive — rejected in favor of the LaunchDaemon: same outcome when done right, but silently breaks on a full log-out with no warning, whereas the LaunchDaemon has no such failure mode.
**Consequences.** Easier: daemon uptime no longer depends on Meghan's laptop being awake or powerful enough; setup mirrors the existing LaunchAgent script's runtime-artifact verification discipline (learnings #86/#87). Harder: daemon availability now depends on Levi's Mac being awake instead of Meghan's (the same dependency class the original ADR accepted, just shifted to different hardware) — if his Mac sleeps, travels, or restarts, her generation jobs stop; and her Claude Code login/session now lives on his laptop rather than hers, a credential-custody trade worth remembering if that account is ever repurposed or the Mac changes hands. **Untested as of this writing** — the actual `sudo bash agent/install-launchdaemon.sh` bootstrap has not been run on Levi's Mac; only `bash -n` / `plutil -lint` syntax checks passed in the dev sandbox.

## 2026-07-22 — Playbook UI reconciled 1:1 against Figma 155:2 and siblings; three comp values overridden

**Stage:** 03-build
**Type:** UX / design tradeoff
**Status:** accepted — amends the 2026-07-12 Sprint 10 build where it conflicts

**Context.** A screenshot-vs-screenshot pass against the Figma frames (`155:2` Home, `155:213` Stats, `155:303` Booking, `155:391` Checklist, `155:1038` idea entry, `155:1143` question page) found the built surface systematically off the comp in ways the P1 extraction spec did not capture, because the spec recorded per-node values but not the auto-layout geometry around them. The largest were: `StatTriple`'s row not growing beside the avatar (three flex-basis-0 columns sharing a shrink-to-fit width, so the numbers overlapped); `min-height: var(--mc-touch-target)` applied to the visual box of chips, CTA pills and text links, inflating every control and the rows containing them; `line-height: 1.5` where every comped text node is `leading-normal` (~1.362 for Open Sans); Home's Last Post block missing its card entirely; collapsed `Expandable` regions contributing a flex gap and 8px of unclipped padding to cards the comp sizes exactly; and the bottom-left brand mark drawn from the public site's plum pick at the wrong size and offset.
**Decision.** Reconcile geometry to the comp and take the comp's own exported assets where the build had substituted: the brand mark and the fediverse glyph now ship as the Figma exports (`public/images/playbook/pick-mark.svg` at the comp's -44 / -125.81 / 215.81 / 172.393 / -72.72deg placement, and `fediverse-logo.svg` masked to currentColor, replacing the `Sparkle` stand-in specs.md §62 chose when the export was not in hand). Touch minimums are met by hit-slop pseudo-elements, never by growing a comped box (learning #112) — verified by `elementFromPoint` probing, not bounding boxes. Three comp values are deliberately NOT matched: (1) the inactive nav glyph, cream at 0.24 alpha in the comp, composites to ~1.9:1 against its icon circle and is lifted to 0.42 (3.46:1) to clear the 3:1 WCAG 1.4.11 floor — same precedent as the 2026-07-12 four-token lift, which also stands; (2) the question page keeps its "N of M" progress and min/max hint, which the comp omits but the sprint contract §3.6 requires; (3) the Checklist's "N of 8 done" line, an invention of the build with no comp counterpart, is moved to a visually-hidden `aria-live` region rather than deleted, so the count survives for screen-reader users without appearing in a layout the comp sizes exactly. Trend arrows gain their own `--pb-trend-up` / `--pb-trend-down` primitives (learning #39) carrying the comp's real exported fills (#2ADA99 / #DA2A2D) in place of the pixel-sampled aliases.
**Alternatives considered.** (1) Keep `Sparkle` and the plum pick as logged in specs.md §62 — rejected: both are visibly a different mark than the comp, and the exports exist. (2) Keep 44px min-heights and accept the taller cards — rejected: it changes every comped dimension on four screens to satisfy a requirement hit-slop already satisfies. (3) Delete the Checklist progress line outright — rejected: it is the only running feedback on that screen for a non-visual user.
**Consequences.** Easier: measured geometry now lands within ~2px of the comp on every checked node (Home tip card 342x91 vs 341x90, nav pill 184x56 and Checklist row 342x70 exact, idea-entry title/mic/card exact); one shared `--pb-*` value now drives each repeated dimension instead of per-screen literals. Harder: `Expandable`'s collapsed-state gap is cancelled by negative margins at each consumer, so a new consumer must remember to do the same; the Home recommendation's `headline` and `detail` now render as one 30px run (comp `155:25` is a single text node), which means the two fields must read as one sentence — a copy constraint the data layer does not enforce.

## 2026-07-22 — Corner pick is the idea entry, Home moves into a 4th nav icon, and the creation take-over runs on Cinematic Direction

**Stage:** 03-build
**Type:** UX / IA · Motion
**Status:** accepted — supersedes specs.md §62's nav-icon mapping; narrows the Sprint 10 motion contract (§7) for one transition

**Context.** `specs.md` §62 read the bottom-left pick+lightbulb mark as the Home target and locked a three-icon cluster (Stats / Booking / Checklist). Levi flagged that the mark is the **idea** entry, and the comp agrees: the creation take-over's background (`155:1146`) is that same pick scaled by 1/0.0942873 about a point 49.7px in from the left and 66.7px below the frame bottom — an origin that reproduces the pick box, the pick glyph and both offsets exactly. The take-over ground is not "a big pick that resembles the mark"; it is the mark, mid-transition. That left Home with no target, which `310:15` ("Mobile - Megs Small Nav") answers: a four-icon cluster led by a 19px guitar-pick glyph (`310:90`), shown active on Home.
**Decision.** (1) The corner mark opens the creation flow; Home becomes the cluster's first icon, exported from the comp as `public/images/playbook/nav-pick.svg`. The pill grows to 240x56 at rest. (2) `310:85` is that pill at a flat 0.7 (168x39.2, 28px circles, 16.8px glyphs, 11.2px padding — every ratio exactly 0.70) about its own centre, so the cluster scales to 0.7 once the document scrolls past 24px, Instagram-style. (3) The take-over entrance replaces §7's bottom-rise spring with the pick growing out of the corner, and **this one transition runs on Cinematic Direction rather than the project's Systemic Restraint**, at Levi's direction: nothing on the screen shows during the fill, then the screen is revealed in ordered acts (heading 320ms, mic 390, input 450, actions 510) with the exit bar sliding up last at 560. Beats are uneven by intent — stagger carries hierarchy. Curves are authored for this surface (`--pb-ease-fill`, `--pb-ease-reveal`), not stock. (4) The lightbulb leaves the lockup entirely: it fills under the finger and fades where it stands, never scaling. (5) The pick's grain moves from the SVG's `feTurbulence` into a CSS layer whose tile is divided by `--pb-pick-scale`, so it holds a constant on-screen size across the ~10.6x growth.
**Alternatives considered.** (1) Keep the mark as Home and add a separate idea entry — rejected: the comp's take-over ground only makes sense as the mark growing. (2) Reach Home by re-tapping the active icon — rejected by Levi in favour of the explicit fourth icon `310:15` supplies. (3) Leave the grain in the SVG filter — rejected: `baseFrequency` is in user space, so the fine grain coarsens into blotches at full scale. (4) Scale the lightbulb with the pick — rejected: a 32px glyph becomes a 339px one, and the comp's own take-over shows no readable bulb.
**Consequences.** Easier: one `--pb-pick-*` geometry block drives both the corner mark and the take-over ground, so they cannot drift; the entrance is the object moving rather than an effect imitating it. Harder: the project now runs two motion philosophies, and the boundary (this transition only) has to be honoured by future work on the creation flow; the pick SVG is no longer the untouched Figma export (its grain chain was removed, documented in-file); and `--pb-pick-corner-scale` exists in both CSS and `TakeoverModal.tsx`, since framer-motion animates a number rather than reading the token.

## 2026-07-22 — Entrance/scroll performance pass: grain split off the repaint path, nav-scale hysteresis, svh viewport floors

**Stage:** 03-build
**Type:** Performance · Motion
**Status:** accepted — implements the Evaluator pass on PR #46; preserves both 2026-07-22 ADRs' intents

**Context.** Client-reported (real iPhone, Chrome): the creation-flow entrance was slow/choppy, and the frame-pinned chrome moved oddly on scroll. A measured Evaluator pass (CDP frame timeline at 4×/10× CPU throttle, ablation experiments, geometry probes at two viewport heights) found: (1) the grain's `background-size: calc(128px / var(--pb-pick-scale))` invalidated paint of the 1828px masked layer every frame — ~790ms of the entrance's 913ms raster total, and a 341ms worst frame at the tap; (2) `useScrolledPastTop`'s single 24px cutoff reversed the pill's 220ms scale mid-flight on every crossing — 8 reversals in a simulated momentum settle near the threshold (95 style writes), a visible pulse; (3) `min-height: 100dvh` floors re-resolve while a WebKit toolbar collapses mid-scroll, reflowing content under the finger. The suspected transform-origin drift was measured and cleared: the corner wedge sits at viewport-bottom +125.8px at both 844px and 781px heights. The ~860ms sequence itself is in the logged 600–900ms cinematic band — the durations were never the problem.
**Decision.** (1) Grain becomes two elements: the mask wrapper scales with the pick like any artwork; a child `.grainTile` carries the repeating background at a FIXED 128px, counter-scaled by `transform: scale(calc(1 / var(--pb-pick-scale)))` on its own compositor layer (`will-change: transform` — without promotion the counter-scale repaints the parent and buys nothing, measured). Net on-screen grain scale is parent × 1/parent = 1: the constant-grain intent of the corner-pick ADR's decision (5) holds, with no per-frame paint. Measured result: entrance raster 913ms → 229ms, worst frame 341ms → 75ms, zero >33ms frames at 10× throttle. (2) `useScrolledPastTop` gains hysteresis around the logged 24px line: enter scrolled at 32px, exit at 12px — one settle now produces at most one flip (95 style writes → 0 in the same probe). The "past 24px, Instagram-style" intent stands; 24 remains the center of the band. (3) Every `min-height: 100dvh` on playbook surfaces (shell, column, offline, creation screen, library) moves to `100svh`, which also stops WebKit's toolbar-visible state forcing take-over content taller than its container; `BottomSheet`'s `max-height: 85dvh` deliberately stays dvh — a transient sheet should size to the viewport she is actually looking at.
**Alternatives considered.** Baking grain into the pick texture (rejected: abandons the logged constant-size intent); trimming the 860ms sequence (deferred: in-band, and the jank was the slowness — re-judge on device post-fix); re-anchoring the nav pill's scale origin to its right edge (not taken: the 36px pull-in is comp `310:85` behaviour — surfaced to Levi as a design call, not changed).
**Consequences.** Easier: the entrance is compositor-bound end to end; the pill cannot wobble at the fold. Harder: `PickLockup`'s grain is now structurally two elements — anyone touching the grain must keep tile size fixed and let the counter-scale do the work; the hook no longer takes a threshold argument.
## 2026-07-13 — Restore the Music page as a native `/music` route reusing Discography; WP page carries no prose

**Stage:** 03-build
**Type:** Product / scope call · Architecture
**Status:** accepted

**Context.** The Music page existed on Meghan's WordPress site but has no native route on the Next front-end. It had to come back consuming existing WP content over REST (North Star: Meg runs everything from WordPress). Inspecting WP over REST (via the residential-IP path — the WP host now lives at `admin.megcmusic.com`; the apex `megcmusic.com` is the Vercel front-end, and `/wp-json` is unreachable from datacenter IPs) surfaced two facts. (1) Two published pages are titled "Music": `music` (id 4346, last edited 2025-07, a release list only) and `music-2` (id 5562, last edited 2026-01, the same release list plus a photo gallery — the maintained superset). The WP nav-menu location couldn't be confirmed (`/wp-json/wp/v2/menu-items` is auth-gated, 401). (2) **Neither page contains genuine intro prose** — every block is an empty `<p>`, a bare album-cover link, or a `<strong>` heading; the page's actual content is a release list (already rendered site-wide by the `Discography` component on home + `/epk`) and a photo gallery (already owned by `/media`).
**Decision.** Ship `/music` (`src/app/music/page.tsx` + co-located `music.module.css`) mirroring the `/media` surface pattern exactly — server component, `revalidate = 3600`, a `safe*` try/catch fetch wrapper, full `Metadata`, the shared full-screen hero + plum scrim + left-aligned ★★★ header. Reuse the existing `<Discography />` for the release listing (its third consumer, after home and `/epk`). Wire `getPage("music-2")` through a safe wrapper + `paragraphsFromHtml()`, but render the "Liner Notes" intro section only for genuine prose (paragraphs of ≥ 6 words), so the WP page's structural link/heading text never renders as junk paragraphs; today that yields nothing and the section is omitted, and the day Meg writes an intro on the WP Music page it flows straight through. Add the nav item after Shows / before Media. Zero new tokens — the module references only `--mc-*` tokens already used by `media.module.css`.
**Alternatives considered.** (1) Render `paragraphsFromHtml()` output unfiltered — rejected: dumps "Original Music / Shadows of a Ghost Town / Kindred Spirits / Songs From The Sofa / Solo Releases" as prose, duplicating the Discography and reading broken. (2) Add the WP page's "Solo Releases" singles (Breaker Breaker, Ain't Going Back) into the `Discography` config so the listing matches WP 1:1 — deferred: that config is the shared component rendered on home + `/epk`, so the change is cross-cutting (it repaints two other surfaces) and is a content-scope call for Levi, not a silent edit here. (3) Rebuild the WP photo gallery on `/music` — rejected: `/media` already owns photos; duplicating it invents no new value and would need a new gallery pattern (a Gate-2 question). (4) Wire the legacy `music` slug — rejected: `music-2` is the maintained superset.
**Consequences.** Easier: the Music route is back in the established visual language with no new patterns or tokens, and it is wired to show WP intro copy the moment Meg adds it. Harder: two open items surfaced for Levi — (a) confirm `music-2` is the canonical WP Music page and retire the stale `music` duplicate; (b) decide whether the two solo singles should join the shared Discography (which would also change home + `/epk`). Both are flagged, not silently resolved.

## 2026-07-13 — Release detail pages (/music/[slug]) reuse the WP release pages; lyrics rendered as image cards, not transcribed

**Stage:** 03-build
**Type:** Product / scope call · Architecture
**Status:** accepted

**Context.** The old WP site had a rich page per release (description, credits, lyric sheets) that the new Discography drops down to a cover + streaming buttons. Levi's call: keep `/music` a single richer index, but add a detail page per release carrying all the content, with 1–2 picked reviews. Lyrics on WP are **image cards** (designed PNGs), not text.
**Decision.** Add `/music/[slug]` (ISR, `generateStaticParams`) for the five releases with WP content pages (`shadows-of-a-ghost-town`, `kindred-spirits`, `songs-from-the-sofa` → wp `songs-from-the-sofa-2`, `breaker-breaker`, `aint-going-back`), registered in `src/config/releases.ts`. Each page pulls its **description prose + liner/lyric images live from its WP page** (server parse + residential-IP client fallback, since the datacenter build can't read WP), renders a hero cover (shared WP resolver, hero-sized via a new `useReleaseCover` hook), streaming/buy links, and 1–2 curated reviews (`src/config/reviews.ts`). The front cover (always image[0]) is dropped from the liner gallery since the hero renders it. The three albums link from the shared `<Discography>` via a new `detailSlug`; the two singles get a **Singles** list on `/music` (kept out of the album discography so home/`/epk` are unchanged).
**Lyrics boundary.** The lyric sheets are rendered as **her existing images** (displayed, tap-to-enlarge) — the page does **not** transcribe them to text, because reproducing song lyrics is disallowed. The "About the Record" + a text-lyrics path render whatever prose Meg adds on the WP page, so if she posts lyrics as text they appear as HTML alongside the image cards. Author-supplied text, agent-rendered — never agent-authored.
**Alternatives considered.** (1) Transcribe the lyric images to HTML — rejected: song-lyric reproduction is disallowed; Meg (the author) supplies text if she wants it. (2) Add the singles into the shared Discography — rejected here: cross-cutting repaint of home + `/epk` (the same deferral as the 2026-07-13 restore ADR); a `/music` Singles list keeps it scoped. (3) Bake descriptions into config — rejected: they live in WP; pull them live so Meg keeps editing.
**Consequences.** Easier: every release has a real home again, all sourced from WP so Meg keeps control; reviews are curated and short. Harder: `Everything You Are To Me` (2026) has no WP page, so no detail page (its discography row stays unlinked); the detail prose/lyrics/cover only populate for residential visitors (datacenter build shows header + reviews), consistent with the photo/video surfaces.

## 2026-07-13 — Poetry landing (/poetry): new nav item, curated copy, buy → native product

**Stage:** 03-build
**Type:** UX / design tradeoff · Product / scope call
**Status:** accepted

**Context.** Meg's poetry book "Secrets From a Songbird" (a WooCommerce product, `secrets-from-a-songbird`) had no home on the new site beyond a shop row. Levi's call: a beautiful marketing landing at `/poetry` with a nav item before Booking, buy-now → the product page.
**Decision.** Add `/poetry` (static, ISR) in the established plum-scrim shell — cover-beside-title hero + "Inside the Pages" story + two "Buy the book" CTAs to `/shop/secrets-from-a-songbird`. Nav gains **Poetry** between Media and Booking (7 items; the desktop pill still fits at 1024, mobile is the drawer). The **cover resolves live** from the product image (the shared `useReleaseCover` hook); the **marketing copy is curated in `config/poetry.ts`** from her product description — not agent-authored, and the poems themselves are never reproduced. Sensitive themes (addiction, trauma, depression) are kept in her own dignified framing. The footer envelope added in the social-icons PR points at `/booking` for the same email-privacy reason.
**Alternatives considered.** (1) Pull the book description live from the Woo product — deferred: Woo needs the server (blocked) or a separate residential product fetch; the description is stable curated copy, so config is simpler and safe. (2) Show sample poems — rejected: reproducing her poetry is not something to generate; the landing sells the book, it isn't the book.
**Consequences.** Easier: the book has a real, on-brand home and a clean path to purchase; nav is one obvious click. Harder: the marketing copy lives in config (Levi-editable) rather than pulled from WP, so a product-description edit in WP won't flow to the landing automatically — a deliberate trade for control over sensitive copy. Seventh nav item tightens the desktop pill (still fits; revisit if an eighth is added).

## 2026-07-22 — Device-test fixes: take-over fills by flex not viewport units, exit-confirm moves to the take-over surface, category rows reset UA button chrome, dead thumbnails degrade

**Stage:** 03-build
**Type:** UX / accessibility · Bug fix
**Status:** accepted — amends the same-day performance ADR where it set `100svh`

**Context.** First real-device pass over `/megs-playbook` (iPhone, Chrome iOS, served over LAN) surfaced four defects the desktop harness had not: (1) the creation flow's Exit bar floated mid-screen with a green gap beneath it; (2) the exit-confirm sheet read as a foreign surface — plum `--pb-bg` over the green take-over — with its two forward actions stacked and their labels left-aligned; (3) the Booking Category sheet rendered as white pills with invisible labels; (4) Stats and Home showed browser broken-image glyphs where post thumbnails should be.
**Decision.** (1) **No viewport unit on the take-over's screen.** `TakeoverModal` is already `position: fixed; inset: 0` — it *is* the visual viewport — so any `vh/dvh/svh` inside it is a second, competing measure of the same box. `dvh` re-resolved mid-scroll as iOS collapses its toolbar; the same-day `svh` fix pinned the screen to the toolbar-*visible* height and left the Exit bar floating whenever the toolbar was retracted. The screen now fills its parent (`flex: 1 0 auto`), which required completing the chain through the shared `StackNavigator`: `.stage` grows (`flex: 1 0 auto`, inert unless it is itself a flex item) and `.screen` became a flex column so it can hand its children the height. Measured: Exit bar bottom 844 on an 844 viewport, gap 0, both before and while the sheet is open. (2) The exit-confirm sheet takes the take-over's surface family via a new optional `className` on the `BottomSheet` primitive, filled by a new `--pb-bg-sheet-takeover: #092626` — one step down from `--pb-bg-takeover` so it lifts off that ground without a scrim (learning #16). The value is **held by contrast, not taste**: `--pb-text-muted` measures 4.59:1 there versus 3.93:1 on `--pb-bg-takeover` itself, so the body copy only clears AA on the darker step (`--pb-accent-red` 4.59:1). "Save draft & exit" and "Keep working" now sit side by side at equal width, centre-aligned — they are two equal-weight ways forward, not a stack with a default; "Discard draft" stays below. Both carry a 1px border (transparent on the filled one) so the pair splits the row evenly regardless of `box-sizing`. (3) `.radioRow` in the Category sheet is a bare `<button>` that never cleared the UA chrome, so iOS painted `ButtonFace` under a cream `--pb-cta-bg` label — white on white. Reset explicitly, plus a hairline between rows so the options read as a list. Same class of defect as the Checklist rows' leftover UA border, found in the same audit family. (4) Meta's CDN thumbnail URLs are signed and expire, and the daily sync only refreshes them for the current top-5 scorable posts (2026-07-11 ADR: a full-history re-walk blew the 300s cron budget) — so every post below that cut eventually holds a URL that 403s. That is an expected steady state here, not an error, so a new shared `PostThumbnail` falls back to the neutral disc the no-thumbnail branch already draws, keyed on `src` so a fresh URL after a sync clears the failed state. Verified by forcing every CDN request to 403: 20 of 20 avatars resolved to the placeholder, zero broken-image glyphs.
**Alternatives considered.** (1) Keeping a viewport unit and sizing it more cleverly — rejected: every variant is a guess at a box the take-over already defines exactly. (2) Changing `BottomSheet`'s shared `.sheet` background — rejected: the Venue and Category sheets correctly sit on the plum browse surfaces; this is a per-consumer override, not a new default. (3) Widening the sync's thumbnail refresh from top-5 to cover the ~20 posts Stats lists — **not taken here**: it changes a cron budget an ADR deliberately set, so it is surfaced to Levi as its own call rather than absorbed into a UI pass. The fallback makes the missing state honest either way.
**Consequences.** Easier: the creation flow is now immune to the whole dvh/svh class of bug; a sheet that opens over the take-over has a surface to name; a dead thumbnail is indistinguishable from never having had one. Harder: `StackNavigator.screen` is now a flex column, so a future screen mounted in it inherits that formatting context rather than block layout; and the thumbnails Meghan actually sees still thin out below the top 5 until the sync question above is answered.

## 2026-07-24 — Generation daemon runs as a per-user LaunchAgent, not a system LaunchDaemon: Keychain-stored CLI credentials are unreachable from the system domain

**Stage:** 03-build
**Type:** Architecture · Bug fix
**Status:** accepted — supersedes the 2026-07-13 LaunchDaemon decision and the `agent/README.md` section implementing it

**Context.** First real install of `agent/playbook-agent.mjs`, on Meghan's own Mac under her own account (`meggybahn`) and her own Claude Pro subscription — not the second-account-on-Levi's-Mac arrangement the 2026-07-13 ADR assumed. The `claude` CLI was not installed on the machine at all (nothing on PATH, in Homebrew, or under npm global; the Claude desktop app does not ship the CLI), so it was installed via the native installer to `~/.local/bin/claude` (v2.1.219). `sudo bash agent/install-launchdaemon.sh meggybahn` then succeeded on every check the script makes — plist written `root:wheel` 644, bootstrapped into the `system` domain, `launchctl list` showing the label, log file non-empty — and the daemon still failed every job: it claimed a real queued row and marked it `error` 4.5s later, `claude` having returned the literal string `Not logged in · Please run /login`, which fails `JSON.parse` on both the first attempt and the one-shot repair retry. The cause is that the CLI stores credentials in the macOS **login Keychain** (verified: no `~/.claude/.credentials.json` or any on-disk credential file exists), and a LaunchDaemon runs in the system bootstrap context, which has no access to a user's login keychain — **even while that user is in an active GUI session**. Keychain reachability follows the security session, not merely the unlock state. The 2026-07-13 ADR chose a LaunchDaemon specifically to survive a full log-out; that benefit is unobtainable for any Keychain-authenticated CLI, so the trade it was accepting did not exist. The same finding invalidates the README's claim that a first interactive login "unlocks Keychain access" for a later system-domain daemon.
**Decision.** (1) Install via `agent/install-launchd.sh` — the per-user LaunchAgent in `gui/<uid>` — and treat that as the supported path on this machine. Verified working: the identical job that the LaunchDaemon killed completed in 13.7s once re-queued, and four of the six job kinds have since run green through the installed agent. (2) `agent/install-launchdaemon.sh`, its plist template, and its uninstaller stay in the repo but are documented as **unusable with Keychain-stored CLI credentials**, for the dedicated-account scenario only if that CLI is ever authenticated by a means a system daemon can read (e.g. an env-var API key) — which this project deliberately does not use, since the whole point is running on Meghan's subscription rather than a metered key. (3) Accept the resulting availability model: the agent runs while she is logged in, survives Fast User Switching and screen lock, pauses on sleep, and stops on full log-out or restart — recovering by itself at next login via `RunAtLoad`. Jobs queued while it is down stay `queued` and get claimed on return.
**Alternatives considered.** (1) Keep the LaunchDaemon and pre-unlock the keychain from a boot script — rejected: it would mean storing the keychain password in a root-readable file, trading a working setup for a credential leak. (2) Move the CLI to an `ANTHROPIC_API_KEY` in `agent/.env`, which a system daemon *can* read — rejected: that is a metered API key, the exact cost model PLAN.md §2/§5 exists to avoid. (3) Leave the LaunchDaemon installed and disabled-by-flag as a fallback — rejected: it would silently and destructively fail any job it did claim; a stopped agent leaves work `queued`, a broken one marks it `error`. (4) A `launchd` `LimitLoadToSessionType: Aqua` daemon — not taken: that is a LaunchAgent by another name, and the existing script already does it correctly.
**Consequences.** Easier: no `sudo` in the install path at all; the failure mode is now "nothing happens, jobs wait" rather than "jobs die with a confusing parse error"; and the agent's liveness is tied to the session that owns the credentials, so the two cannot drift apart. Harder: the daemon genuinely does not run when nobody is logged in, so the machine has to be left logged in (Fast User Switching is fine — do not log out), and a restart needs a manual login before generation resumes. Worth knowing for diagnosis: a locked or unavailable keychain reproduces *exactly* the LaunchDaemon signature — jobs failing within seconds with `Not logged in` in `agent/logs/agent.log` — so that string, not the job status, is the thing to look for.

## 2026-07-24 — Pin the generation daemon's model and per-kind effort rather than inheriting the CLI's session defaults

**Stage:** 03-build
**Type:** Architecture · Performance · Cost
**Status:** accepted

**Context.** `agent/playbook-agent.mjs` spawned `claude -p --output-format stream-json --verbose` with no `--model` or `--effort`, so every generation ran on whatever the CLI's session default happened to be. Probing the `stream-json` init event showed that default resolving to **`claude-opus-5[1m]`** — Opus 5, 1M-context — not the `Sonnet 5` the interactive REPL header displayed, so the headless and interactive defaults differ and the app was quietly running the most expensive option. Two problems follow. (a) Rate limits are shared with Meghan's own Claude usage on one Pro allowance, and these jobs are short, fixed-contract JSON generations that do not need Opus; exhausting the allowance mid-generation produces unparseable output, which the retry table turns into a dead `error` job rather than a graceful retry. (b) Any `/model` or `/effort` she sets for her own work in interactive Claude silently retunes her app's behaviour, and vice versa — a coupling with no signal at either end. Measured on Sonnet with `--effort medium`, all four exercised kinds validated: `questions` 22s / 6 items, `make_it_better` 28s, `titles` 18s / 4 `titleOptions`, `storyboard` 6 frames — but `storyboard` failed `JSON.parse` on its first attempt and survived only via the single repair retry, i.e. one bad roll from a dead job. It emits by far the largest structure. At `--effort high` it passed first try twice (41s, 48s) and was *faster end to end than the medium run that needed repair* (89s), since the repair round trip costs more than the extra thinking.
**Decision.** Pin explicitly in `agent/playbook-agent.mjs`: `CLAUDE_MODEL = "sonnet"`, `DEFAULT_EFFORT = "medium"`, and `EFFORT_BY_KIND = { storyboard: "high" }`, resolved per job as `EFFORT_BY_KIND[job.kind] ?? DEFAULT_EFFORT` at spawn time. Effort is set per kind rather than globally so the frequent short jobs keep the cheaper setting and only the kind that demonstrably needs headroom pays for it.
**Alternatives considered.** (1) Leave the defaults inherited — rejected: couples the app to her personal CLI settings and silently ran Opus. (2) Pin Opus, which is what had been running — rejected: measurably unnecessary for four of four exercised kinds, on a shared Pro allowance. (3) Global `--effort high` — rejected: pays storyboard's premium on every short job for no measured benefit. (4) Global `medium` and rely on the repair retry for storyboard — rejected: the repair path is one attempt, so this is a coin flip on a dead job, and it was also slower. (5) Raise the repair-retry count instead — not taken: it treats a predictable shortfall as a transient fault, and each retry is a full re-generation.
**Consequences.** Easier: the app's generation behaviour is now a property of the repo rather than of whatever Meghan last typed in Claude; Sonnet is materially cheaper against the shared allowance; the model actually in use is documented rather than discovered by probing. Harder: `EFFORT_BY_KIND` is a per-kind tuning table that has to be revisited when a prompt or output contract changes shape — a kind that grows its output may start failing validation at `medium`, and the signal is a `validation failed (attempt 1)` line in `agent/logs/agent.log`. `tip_derivation` and `tip_review` were **not** exercised at these settings (they write to `tips`, so they were held back), and remain unverified against this configuration.
## 2026-07-24 — Generation daemon distinguishes a failed queue read from an empty queue; startup preflight on the Supabase credential

**Stage:** 03-build
**Type:** Architecture · Bug fix

**Status:** accepted

**Context.** With an invalid `SUPABASE_SERVICE_ROLE_KEY`, `agent/playbook-agent.mjs` logged `error claiming next job: select queued jobs: Invalid API key` and then `no queued jobs — --once exiting 0`. The claim error was caught to stdout and the loop fell through to the same `if (!job)` branch an empty queue takes, so a credential failure was reported as idleness and exited 0. That defeats `agent/README.md`'s own verification procedure: a misconfigured daemon under launchd satisfies both documented runtime checks — `launchctl list` shows the label and `agent/logs/agent.log` is non-empty — while being structurally unable to ever claim a job. It is precisely the false positive studio learning #45 names (a source artifact's presence is not proof of delivery), reintroduced inside the tool written to avoid it. The claim `UPDATE` swallowed errors the same way, its `if (claimError) return null` treating any failure as a lost race.
**Decision.** Make "query failed" and "query succeeded, zero rows" structurally different outcomes: `claimNextJob` returns `null` only for a genuinely empty queue or a lost claim race (PostgREST `PGRST116` on the `.single()` guard) and throws on everything else; the poll loop routes a claim failure to a new `logError` (stderr → `agent-error.log`, fixed `ERROR` token) instead of stdout, exits 1 under `--once`, and in loop mode keeps retrying with the poll interval doubling to a 60s ceiling and resetting on the first success; and a new `preflightSupabase` reads `generation_jobs` once at startup, exiting 1 on a credential Supabase rejects (401/403, `42501`, `Invalid API key`) and warning-then-continuing on anything else.
**Rationale.** A daemon whose only failure signal is "nothing to do" is worse than one that crashes — the operator has no way to tell working from broken, and the README's checks actively certify the broken state. The split follows the failure's own recoverability: a rejected key cannot be retried into working and needs an `agent/.env` edit, so it should die loudly and let launchd's 10s `ThrottleInterval` crash-loop advertise it; a network blip or Supabase outage does recover on its own, so the loop must survive it without a manual restart. Preflighting at startup moves credential failure from "discovered on the first poll, indistinguishable from idle" to "discovered before the loop begins, with a message naming the fix."
**Alternatives considered.** (1) Exit 1 on any preflight failure, transient or not — rejected: a Supabase blip at boot would crash-loop the daemon rather than let it poll through the outage, and the reported bug is about *visibility*, not about dying more often. (2) Keep the loop crashing out of `main()` on a claim error and rely on launchd `KeepAlive` to restart it — rejected: it discards the in-process state, turns every transient outage into a restart, and gives a `--once` operator a stack trace where an exit code and one line would do. (3) Fix only the swallow in the `--once` path and leave the daemon loop as-is — rejected: the daemon is the surface the README's verification actually covers, so leaving it silent leaves the false positive standing. (4) Log claim failures at normal severity to stdout and let the operator read the log — rejected: `agent.log` is also where routine polling lives; the whole point is a signal that survives a `grep` and a non-zero exit.
**Consequences.** Easier: `grep ERROR agent/logs/agent-error.log` is now a complete answer to "is this daemon actually able to work"; `no queued jobs` means exactly one thing; a wrong key is caught at startup with a message naming the file to edit. Harder: `--once` now has meaningful exit codes, so any script wrapping it must stop treating exit 0 as "ran fine" without checking (the README documents the codes); and the daemon crash-loops under launchd on a bad credential rather than sitting quietly — intended, but it will fill `agent-error.log` until the key is fixed. Verified against a local PostgREST stub across empty-queue, hard-error, `PGRST116` claim-race, failed-claim, and failure-then-recovery scenarios, plus a live `Invalid API key` reproduction; **not** verified end-to-end against a real queued row, because `agent/.env` on this machine still holds the `PASTE_SERVICE_...` placeholder.
## 2026-07-24 — A daemon code change is not live until the LaunchAgent is restarted; verify by process start time, not by file contents

**Stage:** 03-build
**Type:** Process · Bug fix

**Status:** accepted

**Context.** PR #59 relaxed `frameSchema.onScreenText` to allow `""` in both `src/lib/playbook/generation.ts` and `agent/contracts.mjs` (committed 22:03, merged 22:06 local). The LaunchAgent running at that moment had started at **21:59:07** — four minutes earlier. Node resolves an ESM module graph once at process start, so the live daemon still held the old `z.string().min(1)` in memory and would have gone on rejecting exactly the output the merged prompt asks Claude to produce. Every check in `agent/README.md`'s verification section passed the whole time: `launchctl list` showed the label, the log was non-empty, and jobs were completing — because the jobs that happened to run had text on every frame. The fix was on disk, in `git log`, and in the working tree, and none of that made it true of the running process.
**Decision.** Treat "restart the LaunchAgent" as a required step of landing any change to `agent/*.mjs`, and verify it the way the code is actually loaded: compare the daemon process's start time to the mtime of the files it imports — `ps -o lstart -p $(launchctl list | awk '/playbook-agent/{print $1}')` against `ls -l agent/*.mjs`. If any source file is newer than the process, the running daemon is stale regardless of what the repo says. Restart with `launchctl kickstart -k gui/$(id -u)/com.megcmusic.playbook-agent`.
**Rationale.** The existing three-part verification (label present, log non-empty, a real job completes) is sound but tests the daemon that *is* running, not the code that was just written — and a stale daemon passes all three as long as the change it is missing is one that only some inputs exercise. The `onScreenText` case is the worst shape of this: the stale behaviour is a *validation* failure, which surfaces as `validation failed (attempt 1)` and a burned repair retry, i.e. it looks like prompt or contract drift and sends the next person to edit files that are already correct.
**Alternatives considered.** (1) Add a file watcher / auto-restart to the daemon — rejected: more moving parts in a process whose whole value is being boring, and a mid-job reload has its own failure mode. (2) `KeepAlive`-driven periodic restart — rejected: restarts during a live generation lose the job, and the daemon has no resume. (3) Rely on the plist's `RunAtLoad` and assume login-time restarts are frequent enough — rejected: this machine is rarely rebooted, which is exactly how a four-minute gap became a live one. (4) Version-stamp `contracts.mjs` and have the daemon log its hash at startup — not taken now, but it is the cheap upgrade if this recurs; the start-time comparison needs no code change.
**Consequences.** Easier: a stale daemon is a one-command check rather than an invisible state, and the `agent/README.md` verification section now says so. Harder: the restart is manual and easy to forget, and nothing enforces it — the failure mode it prevents is silent, so the check has to be run deliberately after every `agent/` merge.

## 2026-07-24 — `claude -p` partial-output streaming does not work without `--include-partial-messages`; left unfixed pending a scope call

**Stage:** 03-build
**Type:** Architecture

**Status:** accepted (observation; fix deferred)

**Context.** `runClaudeProcess` runs a ~2s interval that writes `{partial: accumulatedText}` to the job row with `status='streaming'`, and `agent/README.md` claimed this had "fired against genuine 18–33s generations". Watching a real 42s storyboard job poll-by-poll (1s sampling of the row) showed `running → done` with **`output.partial` never once non-null and no `streaming` transition at all**. Instrumenting the CLI directly explains why: with `--output-format stream-json --verbose` and no `--include-partial-messages`, the event stream is `system/init` at 0.54s, then **nothing until 9.52s**, when the entire 1748-character assistant message arrives as one `assistant` event, then `result` at 10.82s. `accumulatedText` is `""` for 88% of the run, so every interval tick returns early on the `accumulatedText === ""` guard; the one write that does happen lands *after* the complete text, a few hundred ms before `done`. The historical log lines that looked like proof say the same thing once read with timestamps: job `42922222` logged `streaming` at 04:00:28.332 and `done` at 04:00:28.718 — 386ms apart, at the end of a 54-second job. Re-running the identical prompt **with** `--include-partial-messages` produces `stream_event` / `content_block_delta` events from 1.57s onward, continuously.
**Decision.** Record that the streaming path is decorative as built and **do not change it in this pass**. The fix is two edits — add `--include-partial-messages` to the spawn args, and handle `event.type === "stream_event"` (`content_block_delta`) alongside the existing `assistant` branch in the stdout parser — but it changes what the PWA sees mid-generation, which is a product-surface call for Meghan, not a decide-and-log one.
**Rationale.** The feature is not broken in a way that costs anything today: the final write is what the job's correctness depends on, and that has always worked. What was broken is the *belief* that progressive output was being delivered and verified — the README asserted it, and a `streaming` line in the log looked like corroboration, so the claim survived review twice. Correcting the record is the part that had to happen now.
**Alternatives considered.** (1) Ship the flag + parser change immediately as an in-standard bug fix — not taken: it is a visible behaviour change to a live app on a stage-gated project, and the ask for this pass was to observe. (2) Delete the streaming path as dead weight — rejected: the `streaming` status is in the migration's `check` constraint and the PWA reads it; removal is a wider change than the fix. (3) Lower `STREAM_SYNC_INTERVAL_MS` — rejected: it addresses timing, and timing was never the problem.
**Consequences.** Easier: `agent/README.md` no longer claims a capability the daemon does not have, and the fix is written down at the exact two call sites. Harder: until it is taken, a long generation shows the PWA nothing between `running` and `done`, so the perceived-latency work the streaming path was meant to support is not actually in place — and a future reader could re-derive the same false confidence from the `streaming` status existing in the schema.

## 2026-07-24 — An exhausted Claude allowance is misclassified as a contract-validation failure and killed by the repair retry; retry semantics unchanged pending owner decision

**Stage:** 03-build
**Type:** Architecture · Risk

**Status:** accepted (observation; semantics unchanged by instruction)

**Context.** Observed live, not hypothesised. After nine `claude -p` spawns in ~8.5 minutes (six jobs, two of which spent a second spawn on a repair retry, including two `storyboard` runs at `--effort high`), the CLI began returning prose starting `You've hit…` where JSON was expected. The daemon's `validateOutput` did what it does with any non-JSON reply: reported `JSON.parse failed`, spawned the **repair retry 2.8 seconds later** — which hit the same limit — and marked the job `error` with `Validation failed after repair retry: JSON.parse failed: Unexpected token 'Y', "You've hit"…`. The queued duplicate behind it then died the same way in 6.1 seconds, spending two more spawns against an already-refusing endpoint. The limit was **transient**: a plain `claude -p` probe succeeded later in the same session with no code or config change, and a full storyboard generation completed normally at 05:26 UTC. Per-kind cost for sizing: `tip_review` ~10s, `titles` ~16–18s, `questions` ~7–20s, `tip_derivation` ~20s, `storyboard` ~42–55s at `high` (~99s when a repair round trip is involved); one spawn per job, two when validation fails.
**Decision.** Do not change retry or backoff semantics in this pass — instructed, and correct anyway without an owner decision on the trade-off. Record the misclassification and the three candidate mitigations so the decision can be made on evidence: (a) detect an auth/quota refusal *before* validating, by matching the raw reply against the CLI's refusal strings, and mark the job `error` with a message naming the real cause instead of a JSON parse error; (b) do not spend the repair retry when the first failure was a refusal rather than malformed JSON — the repair prompt cannot fix a quota; (c) treat a refusal as retryable at the *queue* level (leave the row `queued`, back off) rather than terminal, since the limit demonstrably recovers on its own.
**Rationale.** The damage is not that the job failed — it is that a recoverable, self-healing upstream condition is recorded as a permanent contract failure, in a message that points at the prompt and the schema. Anyone debugging `Validation failed after repair retry: JSON.parse failed` will go read `agent/prompts/storyboard.md` and `contracts.mjs`, both of which are correct. Meanwhile the daemon's response to being rate-limited is to immediately issue another request, and then to pull the next queued job and issue two more.
**Alternatives considered.** (1) Ship (a) alone as a pure diagnostics improvement — genuinely tempting and nearly risk-free, but it still edits the failure path of a live daemon, so it waits for the same decision. (2) Widen the spawn-failure retry (2 attempts, 5s/15s) to cover refusals — rejected as written: 20 seconds is far short of a limit window, so it would burn three spawns instead of two and still fail. (3) Reduce load by dropping `storyboard` back to `medium` — rejected: the 2026-07-24 effort ADR measured `high` as both cheaper and faster once repair round trips are counted. (4) Detect the limit and pause the whole poll loop until a reset time — the most correct answer if the CLI exposes a reset timestamp; unverified whether it does, so not proposed as the first step.
**Consequences.** Easier: the failure signature is now documented, so the next `You've hit` error is recognisable as a quota event in seconds rather than a prompt-drift investigation. Harder: as it stands, a rate limit during a real session produces dead jobs Meghan has to re-run by hand, and each dead job costs two spawns against the very allowance that is exhausted — so the daemon makes a limit event slightly worse rather than riding it out. This is the single largest remaining reliability gap in the daemon.

## 2026-07-26 — Take all three deferred daemon fixes: titles frames, refusal classification, real partial streaming

**Stage:** 03-build
**Type:** Architecture · Bug fix

**Status:** accepted — supersedes the "fix deferred" and "semantics unchanged" positions in the three 2026-07-24 ADRs above, on Meghan's instruction.

**Context.** The 2026-07-24 verification pass identified three defects and deliberately shipped none of them: the `titles` job never receiving the storyboard frames, an exhausted Claude allowance being recorded as a contract-validation failure, and partial-output streaming not working at all. Two were held for a product call and one for an explicit instruction not to change retry semantics without an ADR. This is that ADR; Meghan asked for all three.

**Decision.**

*(1) `titles` frames.* Add `frames: z.array(z.unknown()).optional()` to `jobInputSchemas.titles` and send it from `handleFreshTitles`. `unknown` rather than `frameSchema` because the daemon only serialises these into a prompt — a stricter shape would reject a storyboard the renderer is happy with, for no gain. `context` stays in the schema: the daemon still accepts it and callers outside the page may use it, with `frames` winning when both are present.

*(2) Refusal classification.* Classify the raw reply **before** validating it. `detectCliRefusal` splits refusals by whether waiting fixes them: quota/rate ("you've hit … limit", "too many requests") are transient; auth/billing ("not logged in", "invalid api key", "credit balance is too low") are permanent. Permanent refusals error the job immediately with the real reason and an `ERROR` line naming the fix. Transient refusals put the row back to `queued` and pause claiming for 5/15/30 minutes, up to three requeues, then error with a message that still names the cause. The one-shot repair retry is skipped entirely for both — it exists for malformed JSON and cannot fix a quota. The detector is deliberately conservative: anything parsing as JSON, opening like JSON, or longer than 600 characters is never a refusal, because a false positive would requeue or kill a job whose reply was merely malformed.

*(3) Streaming.* Add `--include-partial-messages` and handle `stream_event`/`content_block_delta` beside the existing `assistant` branch. Because both arrive for the same content with the flag on, the accumulator is split in two — `deltaText` (progressive, drives the ~2s sync) and `assistantText` (authoritative, drives the result) — rather than appending both to one buffer, which would double every reply.

**Rationale.** These were separated by risk, not by size, and the risk ordering held up: (1) and (3) are additive, while (2) changes what happens to a job on a failure path, which is why it needed the instruction. Taking (2) as *classification plus queue-level backoff* rather than as more retries matters — the observed failure was not "too few attempts", it was attempts aimed at a condition no retry could fix, issued into the very limit that had just refused. Pausing the claim loop is the part that stops one limit event from consuming the whole queue; the 2026-07-24 trace shows a second job dying 6.1 seconds after the first for exactly that reason.

**Alternatives considered.** (1) Send `context: JSON.stringify(frames)` from the call site instead of a typed `frames` array — rejected: it routes real structured data through a free-form string and lands on the daemon's fallback branch rather than its primary one. (2) Add an `attempts` column to `generation_jobs` for the requeue bound — rejected for now: it needs a migration for a counter that only matters during an active outage, and an in-memory `Map` keyed by job id gives the same bound in loop mode. Known limitation, accepted: under `--once` each invocation is a fresh process, so the count always restarts at 0 and the bound never accumulates — irrelevant to the deployed LaunchAgent, which runs the loop. (3) Pause the entire daemon (exit and let launchd restart) on a limit — rejected: it discards in-process state and turns a 5-minute wait into a crash-loop. (4) Parse a reset timestamp out of the refusal and sleep exactly that long — not taken: the message format is undocumented and would silently rot; fixed escalating cooldowns degrade predictably. (5) Ship (2) as diagnostics only, without the requeue — rejected once the instruction arrived: it would leave the job dead, which is the actual harm.

**Consequences.** Easier: a rate-limited job survives to run later instead of needing a manual re-queue; the stored `error` on a refusal now names the real cause rather than pointing at a prompt that is correct; "Fresh titles" reasons about the actual storyboard; and a long generation reports genuine progress (measured: 7 partial writes across a 102.5s storyboard, versus zero before). Harder: three new tunables (`RATE_LIMIT_COOLDOWNS_MS`, `MAX_RATE_LIMIT_REQUEUES`, `REFUSAL_MAX_LENGTH`) and a refusal-pattern list that will drift as the CLI's wording changes — a reworded limit message degrades to the old behaviour (dead job, misleading error) rather than to something worse, but it does degrade silently. The patterns are the thing to check first if a `JSON.parse failed` error quoting English prose ever reappears.

**Verification.** All three at the destination, not at `done`. Streaming: partial output landing at ~2s intervals while `status='streaming'` on a 102.5s storyboard (148 → 5152 chars over 7 writes) and on a 16s `questions` job. Titles: the job created by the real "Fresh titles" button carries `frames` with 6 entries matching the rendered storyboard, and the returned rationales cite "frame 5" and "the cold-open frame". Refusals: driven end to end against stub CLIs emitting the exact observed strings — transient requeued the row to `queued` with a `WARN` and **1** spawn (no repair retry), permanent errored immediately with `claude CLI unavailable: Not logged in · Please run /login` and **1** spawn, and a malformed-JSON control still took **2** spawns, confirming the repair path is intact. 14 classifier cases pass, including the negative cases that must reach the repair retry.

## 2026-07-26 — Close the learning loop's read side: feed her chosen titles back into the two prompts that generate titles

**Stage:** 03-build
**Type:** Architecture · Product

**Status:** accepted — Meghan's explicit go-ahead on the scope call raised 2026-07-24 (WORKSPACE.md §1).

**Context.** `storyboards.chosen_title` records which of the generated title options Meghan actually used, and the 2026-07-26 verification pass confirmed the write path works end to end. Nothing read it. That made the column pure exhaust: the app collected a direct preference signal on every save and threw it away, while the prompts kept generating titles from her *published* captions and performance stats — neither of which says anything about which option she prefers when handed five good ones.

**Decision.** Add a `fetchChosenTitles` context fetcher returning her last 10 saved storyboards as `{idea, chose, passedOver}`, and inject it as `{{CHOSEN_TITLES}}` into **both** prompts that emit `titleOptions` — `storyboard.md` (which produces the set she picks from) and `titles.md` (the "Fresh titles" regenerate). Both prompt files instruct the model to weight toward what the `chose` entries share, and explicitly to **ignore an empty list rather than invent a pattern from no data**. For `storyboard`, the two context reads run under `Promise.all` since they are independent and that kind is already the slowest.

**Rationale.** The `chose`/`passedOver` pair is worth more than a list of titles she liked: everything in `passedOver` was generated by the same model, judged good enough to offer, and declined anyway. That contrast is the only place in the system that records taste as a *choice between comparable options*, which is exactly what a title generator needs and exactly what stats context cannot supply. Injecting into both title-producing prompts rather than just `titles` matters because the storyboard's own options are the ones she actually picks from most of the time — feeding only the regenerate path would leave the loop three-quarters closed for a second time.

**Alternatives considered.** (1) Inject into `titles` only, as the genuinely smallest step — rejected: `titles` is the less-used path, so it would have been the smallest *demonstration* rather than the smallest useful change. (2) Derive a written style rule from the picks (a periodic job that summarises her taste into a `tips` row) — rejected for now: it adds a generation step and a staleness problem to solve a problem raw examples already solve, and it can be layered on later if the raw list gets long. (3) Feed picks into `questions`/`make_it_better` too — rejected: neither emits titles, and unfocused context dilutes the prompt. (4) Weight by recency or store an explicit rejection reason — rejected as premature; ten recent examples is already more signal than the prompt had, and there is no UI for capturing a reason.

**Consequences.** Easier: the loop that `sp_posts` + `sp_metric_snapshots` + `chosen_title` were always meant to form is now connected end to end, and it improves silently as she uses the app — every save makes the next set of titles more hers. Harder: the prompts now depend on a table the PWA populates only when she presses "Save to library", so title quality becomes coupled to a habit rather than to code; if she stops saving, the context quietly goes stale rather than empty (the last 10 picks persist indefinitely). Recency weighting is the obvious next lever if that becomes a problem. Also note the fetcher reads `title_options` as stored — if that column's shape ever changes, this degrades to empty `passedOver` lists rather than failing loudly.

**Verification.** A/B against an identical `titles` job, same idea and same frames, differing only in whether pick history existed. With an empty `storyboards` table: "Why I restring it myself", "The one thing I won't hand off before a show", "Tuning up before the room fills" — sentence case, mixed shapes, and no invented pattern (the empty-list instruction holds). After seeding three storyboards whose picks were consistently lowercase comma-paired noun phrases: all five options returned in that shape ("new strings, old habit", "tuning peg, third string tonight"), with rationales explicitly citing the evidence — "the same way her three prior picks did (soundcheck/van bench/kitchen table)" and "Mirrors the specific-number, lived-in-detail shape of 'kitchen table, third coffee'". Test rows removed afterwards; `storyboards` is empty again.

## 2026-07-28 — Production deploys have been dead since 2026-07-23: a dead `npm ci` preflight in front of a remote build

**Stage:** 03-build (go-live)
**Type:** Ops · Bug fix

**Status:** accepted

**Context.** Levi went to show `/megs-playbook` to someone and found the pre-Sprint-10 page. It was not a cache, a 404, or the old `/playbook-mcc-7k3x9f` slug: `megcmusic.com/megs-playbook` returned 200 with `<title>Social Playbook — MegCMusic</title>` and zero PWA markers, because **every Production Deploy run since PR #46 merged on 2026-07-23 had failed** — ten consecutive red runs covering PRs #46, #57, #58, #59, #61, #62, #63, #64 and #65. Production was still serving the last green deploy from before the playbook redesign, so nothing Sprint 10 shipped had ever been live. The failure was always the same and always before the build: `npm ci` exiting `EUSAGE` with `Missing: @swc/helpers@0.5.23 from lock file`. PR #46 introduced `@serwist/turbopack`, whose nested `@swc/core@1.15.32` peer-requires `@swc/helpers >=0.5.17`; `package-lock.json` is written locally by npm 11, which tolerates the gap, while the Node 22 runner ships npm 10, which rejects it as out of sync. Three things kept it invisible: local `npm ci` passed (npm 11), PR previews passed (`preview-deploy.yml` runs `vercel build`, which does its own install and never touches the repo's `npm ci`), and a failed *deploy* on a merged PR produces no red check on any PR — the only signal was the Actions tab nobody had reason to open.

**Decision.** Regenerate `package-lock.json` with npm@10 so it satisfies both majors (verified: `npm ci --dry-run` clean under 10 and 11), and **delete the `npm ci` step from `deploy.yml` entirely**. `vercel deploy --prod` uploads source and builds remotely, so that step installed dependencies nothing in the job consumed. (PR #66.)

**Rationale.** The lockfile regeneration alone would have fixed today's outage and left the trap armed: the next local `npm install` under npm 11 rewrites the lockfile in the same tolerant shape and production silently stops deploying again, with the same absence of signal. Removing the step removes the class. It is also the exact shape of studio learning #94 — a CI step that fails *before* the real gate gives no signal about the thing it appears to be guarding, and is worse than no check, because its greenness had never meant anything and its redness went unread for five days.

**Alternatives considered.** (1) Regenerate the lockfile and keep `npm ci` — rejected: leaves the recurrence armed for the next npm-11 lockfile write. (2) Pin the runner to npm 11 (`npm i -g npm@11`) — rejected: keeps a dependency-install step that the job does not use and pins CI to whatever the lead's laptop happens to run. (3) Add `@swc/helpers` as an explicit direct dependency — rejected: it is a transitive peer of a transitive dep; naming it in `package.json` misrepresents the dependency graph to satisfy a step being deleted anyway.

**Consequences.** Easier: production deploys again, and the lockfile can no longer break them; the deploy job is now three steps, all of which are load-bearing. Harder: nothing in CI now installs dependencies before the Vercel handoff, so a dependency problem surfaces in the Vercel build log rather than the runner's — which is where it belongs, but it is a different place to look. **Standing gap, not fixed here:** a failed production deploy still produces no notification. The five-day blind spot was the expensive part, not the lockfile; a failure notification on `deploy.yml` is the obvious follow-up and is deliberately left as its own call rather than absorbed into a go-live fix.

## 2026-07-28 — Home's boot skeletons render out of flow: CLS 0.394 → 0; LCP 6.8s surfaced, not absorbed

**Stage:** 03-build (Gate 3)
**Type:** Performance · UX

**Status:** accepted (CLS fix); LCP recorded as an open scope call

**Context.** Core Web Vitals were measured on `/megs-playbook` for the first time during the Gate-3 close — the 2026-07-12 verification recorded the line as "NOT VERIFIABLE HERE," so both budgets had been unmeasured since the surface was built. Lighthouse mobile against a production build: **LCP 6.8s** (budget 2.5s) and **CLS 0.394** (budget 0.1), both WORKSPACE §3 non-negotiables. The entire CLS came from the Home screen. Every block there is sized by data still in flight at first paint, and the shaped skeletons stand in at a fraction of the height their content lands at — Next Post is a 150px placeholder for a section that renders at ~490px — so when the three queries resolve together at ~3.8s the column re-flows in one motion: a 0.27 shift across Last Post + Weekly, then a 0.06 correction on Next Post. `Skeleton.tsx`'s own prop doc already stated the intent ("matching the real content's footprint, so nothing jumps once data arrives"); the values simply do not hold for variable-length copy.

**Decision.** (1) Fix CLS per studio learning #54: while the primary queries load, Home renders its skeleton column **out of flow** — `.bootLayer`, absolutely positioned inside a now-`position: relative` `.stack` so it cannot escape to the shell's scroll container (learning #110) — and the real column mounts at its final position. Content appearing where nothing was displaces nothing, so the shift is zero rather than merely smaller. Measured: CLS 0.394 → 0 (Lighthouse), 0.326 → 0 (Playwright iPhone 13, 4× CPU / 1.6 Mbps), Lighthouse performance 53 → 74, accessibility 100 unchanged, Playwright suite 16/16. (PR #67.) (2) **Do not fix LCP in this pass.** Record its cause and candidates and leave Gate 3 failing on that line.

**Rationale.** The two failures are different kinds of problem. CLS was a bug with an in-standard, reversible, single-screen fix that a logged studio learning already prescribes — exactly a decide-and-log call. LCP is not: `/megs-playbook` server-renders only a shell, every screen is `"use client"`, and the LCP element cannot paint until the bundle hydrates and three API round trips finish. Measured, the shape is unambiguous — FCP 612ms, DOM interactive 610ms, **first API request at 3557ms** — so nothing about it is a tuning problem. Fixing it means changing how a shipped surface renders, which is a scope call for the owner, and absorbing it quietly into a verification pass would be exactly the move learning #57 warns against. Reserving fixed skeleton heights was also rejected as the CLS fix: the recommendation copy is variable-length, so any reserved value is wrong on most days and the shift returns as soon as the copy changes.

**Alternatives considered.** (1) Correct the skeleton heights to match today's content — rejected: guesses at variable-length copy, and silently wrong again on the next recommendation. (2) Reserve a `min-height` on each section — same objection; learning #54 only sanctions a reserved height when the loaded size is known. (3) Fix LCP in the same pass by dehydrating the queries into the server HTML — genuinely the cheapest real win (the recommendation is already derived server-side with no external dependency) but a rendering-architecture change to a live surface, so it waits for the owner. (4) Declare LCP out of scope because the app is a private tool — rejected: the budget is a WORKSPACE §3 non-negotiable and applies to every shipped surface.

**Consequences.** Easier: Home's first paint no longer jumps under Meghan's finger, and the boot state is now a single place rather than five per-section skeletons that each have to guess a height. Harder: `.stack` is now a containing block, so any future absolutely-positioned child of Home resolves against it rather than the shell; and Gate 3 stays FAIL on LCP until the scope call is made — candidates, ascending cost: dehydrate the Home queries into the server HTML, `<link rel="preload" as="fetch">` the three Home endpoints, or trim critical-path JS (Framer Motion, phosphor icons) on the Home route.

## 2026-07-28 — Safe-area insets offset the chrome, never the pick artwork; nav offsets use `max()`, not a sum

**Stage:** 03-build
**Type:** UX / design tradeoff · Bug fix
**Status:** accepted — amends the 2026-07-22 corner-pick ADR's `.corner` placement and the BottomNav offsets it set

**Context.** First test of the app as an **installed** PWA (Add to Home Screen, iPhone, no Safari chrome) reported the bottom-left pick cut off and the nav cluster sitting wrong. Every prior device pass had been in a browser tab, where `env(safe-area-inset-bottom)` resolves to 0 while the toolbar is drawn — so every rule reading that value had only ever been exercised at zero. Two separate defects fell out of the same inset. (1) `PickLockup`'s `.corner` set `bottom: env(safe-area-inset-bottom)` on the **clip window**, and that layer's child transform-origin is `calc(100% + var(--pb-pick-anchor-below))` — measured from the layer's own bottom edge. Insetting the edge therefore moved the origin *and* shrank the window the wedge is drawn into, cropping a mark whose whole design is to bleed off the physical corner. (2) `.pill` and `.cornerBulb` used `calc(16px + env(safe-area-inset-bottom))`, stacking the comp's 16px on top of the indicator rather than measuring from it, so the same control sat at 16px in a tab and 50px installed. Measured with the inset simulated at 34px: pick layer bottom 34px above the true viewport edge, pill 50px.
**Decision.** Drop the safe-area offset from `.corner` entirely — the layer returns to `inset: 0` and the wedge geometry is identical however the app is launched — and change `.pill` / `.cornerBulb` from a sum to `max(<comp offset>, env(safe-area-inset-bottom))`, which reads as "clear of the frame by the comped amount, and never inside the home indicator."
**Rationale.** The two are different kinds of element and were being treated the same. Interactive chrome must clear the home indicator; artwork that is designed to run off the edge must reach the edge. A sum answers neither question — it clears the indicator *and* adds the comp inset on top, which is a third position nothing asked for.
**Alternatives considered.** (1) Keep the offset on `.corner` and compensate the transform-origin by the same inset — rejected: it makes the mark's geometry a function of the device's indicator height, so the corner mark and the take-over ground it grows into would no longer be the same object at two scales, which is the whole premise of the 2026-07-22 ADR. (2) Give `.corner` its own `--pb-pick-safe-bottom` token defaulting to 0 — rejected: a token for a value that should always be 0 is a knob with one correct setting. (3) Leave the pill at the sum and treat 50px as correct for installed devices — rejected: it is not a considered value, it is two offsets that happened to add.
**Consequences.** Easier: the corner mark is launch-mode-independent, and one `max()` covers notched, non-notched and browser-tab cases without a media query or a display-mode branch. Harder: `env(safe-area-inset-bottom)` is now read in three places with the same `max()` idiom, and a fourth consumer has to remember the idiom rather than reaching for `calc(x + env(...))`. Verified by measurement against a simulated 34px inset — pick layer flush at 0px and the wedge's visible height unchanged (90 of 215.8px) in both modes, pill 16px in a tab / 34px installed. **Not** verified on the physical device: `display-mode: standalone` is not emulable in headless Chromium, so the inset was simulated by mirroring each rule. Levi to re-check on Meghan's phone.

## 2026-07-28 — Creation-flow motion: the entrance cascade is armed once, the outgoing screen clears, and the wait equalizer moves to CSS

**Stage:** 03-build
**Type:** Motion · Bug fix
**Status:** accepted — narrows the 2026-07-22 corner-pick ADR (choreography) and the Sprint 10 motion contract §7 (stack push)

**Context.** Three device-test reports resolved to one root system. (1) The loading equalizer above "Thinking it through…" did not animate on the idea screen while it animated correctly on the generating screen — measured: all four bars frozen at `scaleY(0.3)`, the first keyframe, with `getAnimations()` returning `[]`, i.e. framer-motion had written the initial value and never started the animation. (2) Question-to-question pushes showed both screens' content overlapping — measured: two screens mounted for ~480ms, the outgoing one held at 0.82 opacity across a ~270px overlap band. These screens have no background of their own (the take-over's ground is the pick lockup behind them), so a dimmed outgoing screen stays fully legible under the incoming one. (3) Both trace back to `data-pick-reveal="true"` being hardcoded permanently on `TakeoverModal`'s content wrapper: the entrance cascade re-fires for *every* `.content` child that mounts afterwards, holding it at its `both` from-state through a delay of up to 510ms — which is what the equalizer mounted into, and what made each pushed question screen arrive late and low under a transition already narrating the change.
**Decision.** (1) `data-pick-reveal` is armed on the take-over's first render and dropped after `--pb-beat-exit + --pb-motion-reveal` (860ms), so the cascade runs for the entrance it was written for and nothing else. (2) The stack push takes the outgoing screen to `opacity: 0` over 160ms instead of settling at 0.82. (3) The equalizer becomes a CSS `@keyframes` loop with per-bar `animation-delay`, not a framer-motion keyframe array.
**Rationale.** Each fix removes a dependency rather than adding a correction. The cascade was never meant to be a permanent cascade — the ADR that introduced it describes an *entrance*. Container opacity is the only lever that can occlude here, because painting a surface colour onto the screens would cover the pick ground the same ADR exists to preserve. And an indeterminate decorative loop has no reason to be JS-driven: CSS has no mount-timing dependency, no main-thread cost, and matches how `micPulse` and `framePulse` are already drawn in this codebase.
**Alternatives considered.** (1) Chase framer-motion's exact reason for not starting the animation and work around it — rejected: the loop needs nothing framer provides, so the dependency itself was the defect. (2) Give `StackNavigator.screen` an opaque `--pb-bg-takeover` background so the incoming screen occludes properly — rejected: it covers the pick ground and its grain permanently, discarding a logged design intent to fix a 480ms window. (3) Apply that background only while a transition is in flight (add on animation start, remove on complete) — not taken: it is the more "correct" iOS push and stays open as an upgrade, but it is machinery in a shared primitive with two consumers (the library take-over paints its own plum surface) for a defect that container opacity already closes. (4) Leave the cascade permanent and exclude the wait block from it — rejected: it treats the symptom and leaves every future `.content` child carrying the same trap.
**Consequences.** Easier: content mounted after the entrance appears where and when its own screen says, and the push reads as one screen replacing another. Measured after: equalizer bars sweep 8.4→28px with a running `CSSAnimation`; the outgoing screen reaches opacity 0 by t+160ms; incoming question headings land at their final y immediately (y=34 rather than arriving at y=44 and settling). Harder: the "dims slightly" wording of the motion contract no longer describes the push — it dims out; and `TakeoverModal` now holds a timer whose duration duplicates the beat tokens in JS, so a change to `--pb-beat-exit` has to be mirrored in `PICK_REVEAL_MS` (the same class of duplication `--pb-pick-corner-scale` already carries, and documented in-file for the same reason).

## 2026-07-28 — The creation flow's primary button takes the first-run CTA treatment; the idea screen's button order reverses

**Stage:** 03-build
**Type:** UX / design tradeoff
**Status:** accepted — supersedes comp `155:1207`'s outline pill for the primary action, as matched by the 2026-07-22 reconcile

**Context.** Levi's direction from the device test: the idea-generator submit and each question page's Next should match the first-run "Let's look around" button — the first button Meghan ever presses in the app — in shape, fill and motion. They currently compose `.pillButton`, the comp's outline treatment (transparent with a 1px inset cream ring), so the app's "go" control changes appearance between the welcome screen and every screen after it. He also asked for the idea screen's two actions to swap: "Make it better" left, "Generate Storyboard" right.
**Decision.** Add `.ctaButton` to `creation.module.css` — filled `--pb-cta-bg` on `--pb-cta-ink`, pill radius, 44px floor, the shared tap-scale spring — and route the idea screen's "Generate Storyboard" and the question page's Next/Generate through it; reverse the idea screen's button row so the revise action reads first and the advance action last.
**Rationale.** One "go" control, one treatment. The outline pill stays as the secondary variant it always was — the post-save "Saved ✓ — View in library" confirmation and revisit mode's "Use as new idea" are both secondary and keep it — so this is a split of one class into two roles, not a repaint. Reading order now runs revise → advance, which puts the primary where the thumb pass ends.
**Alternatives considered.** (1) Keep the comp's outline and match FirstRun to it instead — rejected: it is Levi's call which direction the match runs, and he named the first-run button as the reference. (2) Change `.pillButton` in place — rejected: it would repaint the secondary actions too and leave no outline variant. (3) Also switch the idea row from left-aligned gap-24 to `justify-between` so the primary sits at the right edge — not taken: the comp deliberately contrasts the idea screen's left-aligned row with the question page's `justify-between` one, and the swap was the ask.
**Consequences.** Easier: the primary action is one class, and the welcome screen now previews the control she will press on every screen after it. Harder: the build no longer matches comp `155:1207` on this node, so a future Figma reconcile will flag it — this entry is the reason it should not be "corrected" back.

## 2026-07-28 — A draft is its question set plus a position, and it surfaces in the Library and on the idea screen

**Stage:** 03-build
**Type:** Architecture · UX / design tradeoff
**Status:** accepted

**Context.** "Pick up where you left off" repopulated the idea field and discarded every answer already given. The brief's hypothesis was that the answers were already stored server-side and this was a routing bug; reading the code shows the opposite. Nothing about a draft is stored server-side at all — `generation_jobs` rows hold a job's input and output, never an in-progress answer map — so the draft is entirely `localStorage`, and the persisted slice was `ideaDraft` + `answers` only. The **question set the answers belong to was never persisted**, so there was no state in which resuming into the flow was possible: the answers survived as an orphaned id→value map with no questions to attach them to. The row itself was a label with a handler that only dismissed itself. Separately, drafts had no presence in the Library, so an unfinished idea was reachable only by re-entering the creation flow and noticing the row.
**Decision.** Persist the question set, the position in it, a `draftPhase` ("idea" | "questions" | null) and a `draftSavedAt` alongside the existing text and answers; add `resumeDraft()`, which re-enters at the recorded phase and clamps the index to the persisted set; surface the draft as its own "Drafts" section at the top of the Library and as a resume row on the idea screen that names the question ("question 2 of 6") and lands on it. Bump the `persist` store to version 1 with a migration that reads a v0 payload as an idea-screen draft.
**Rationale.** The answers are meaningless without the questions — regenerating would produce a different set and orphan them again — so the pair has to be persisted together or not at all. Two surfaces because the draft is reachable from two intents: the Library is where work is filed, and the idea screen is where work restarts; a draft that only appears in one of them is invisible from the other. The version bump exists because a v0 payload has no `draftPhase`, and defaulting it to "questions" would resume into an empty question list.
**Alternatives considered.** (1) Store drafts server-side in a `drafts` table so they follow her across devices — rejected for this pass: it is a schema migration plus a route plus a sync story, which is new scope in a bug-fix sweep; logged here as the upgrade path if she ever uses the app on a second device. (2) Re-run the `questions` job on resume — rejected: a fresh generation returns different questions, which is precisely how the answers got stranded. (3) Keep the resume row on the idea screen only — rejected: it does not answer "where did my unfinished idea go", which is a Library question. (4) Model drafts as a collection — not taken: the store holds exactly one draft by construction, so the Drafts section is one row or nothing; a collection is a real change and should be argued on its own.
**Consequences.** Easier: an interrupted flow resumes where it stopped with its answers intact, and an unfinished idea is visible from both places she would look. Verified end to end by a new e2e spec: a draft saved on question 2 of 6 resumes to question 2 with its multiselect answer still checked. Harder: the persisted payload is now large enough to carry a whole question set, and any future change to the `Question` shape has to consider a stored draft written against the old shape — the version/migrate hook is the place for that, and it now exists. One draft at a time remains a hard limit of the model, stated in `store.ts` rather than implied.

## 2026-07-28 — Dictation reports its failures and can be stopped; the on-device cause stays open

**Stage:** 03-build
**Type:** UX / accessibility · Bug fix
**Status:** accepted (fix landed; root cause unconfirmed on the physical device)

**Context.** On the installed PWA the idea-entry mic recorded nothing, and there was no way out of the listening state short of force-quitting the app. Reading `useSpeechRecognition` found four ways the hook could produce exactly that pair of symptoms, all of them the hook absorbing a failure: `onerror` was `() => setListening(false)`, discarding the event's `error` code (`not-allowed`, `service-not-allowed`, `audio-capture`, `no-speech`) and making a denied microphone indistinguishable from silence; `start()` was unguarded, so an `InvalidStateError` left `listening` true with no session behind it; nothing timed out, so if `onend`/`onerror` never fired — the documented WebKit behaviour when a standalone PWA has no microphone access — the pulsing ring ran forever; and `continuous = true` is not honoured on iOS, which ends the session at the first pause and made a normal end look like a fault.
**Decision.** Rewrite the hook to surface rather than absorb: request the microphone explicitly via `getUserMedia` before starting so a refusal is reported as a refusal, map each error code to written copy, guard `start()`, add a 12s watchdog that tears the session down locally, and drop `continuous`. Add a visible "Listening… / Stop" row in the content column beside the mic's own toggle, and render the error copy inline.
**Rationale.** Every one of the four is the same defect — a failure with no signal — and the reported symptoms are what that produces regardless of which one fired on her device. The teardown is local and unconditional (it clears the handlers and its own state before asking the engine to stop) so the UI never depends on an event that may never arrive, which is what made the state unescapable. The Stop control exists because the mic's own re-tap was the only exit and it is a 40px circle at the top of the screen, not where the eye is while dictating.
**Alternatives considered.** (1) Remove dictation on standalone iOS — rejected: it is a real affordance for someone typing an idea one-handed, and the failure modes are now legible rather than silent. (2) Keep the toggle as the only control — rejected: Levi's report is specifically that there was no way to back out. (3) Ship the diagnosis first and fix after — rejected: three of the four causes are defects on any platform and needed no device to confirm.
**Consequences.** Easier: every failure path now ends in either usable text or written copy naming what happened, and the session can always be ended from the screen. Harder: `getUserMedia` adds a permission prompt on first use where previously the recogniser raised it implicitly, which is a slightly heavier first tap. **Open:** which of the four actually fired on Meghan's phone is still unknown — none of it is reproducible in desktop Chromium, and confirming it needs a run on the device with the error copy now on screen. If dictation still captures nothing after this, the copy shown will name the cause.

## 2026-07-28 — Storyboard result: pending state on "Fresh titles", one status line per wait screen, and an idea card that grows

**Stage:** 03-build
**Type:** UX / design tradeoff · Bug fix
**Status:** accepted

**Context.** Four smaller device-test findings on the same surfaces. (1) "Fresh titles" gave no sign it was working — the only pending signal was a 0.6 opacity dim on the title list, and `regenBusy` was keyed on `activeJobId`, which is only set once the POST returns, so the first beat after the tap had no state at all. (2) Both wait screens carried two status displays: a static caption and, under it, `GenerationWait`'s own separately-updating stage line. (3) `shared.content` ends with 24px of bottom padding and the storyboard's action bar opened with another 16px of its own, leaving the last line of the storyboard and the button that acts on it 40px apart with nothing in between; the caption card and the posting window it recommends were separated by the full 24px section gap despite being one thought. (4) "Make it better" writes a longer, sharpened idea into a textarea pinned at `min-height: 200px`, so the result was hidden behind a nested scroll inside a page that already scrolls.
**Decision.** (1) Key the pending state on `activeRegen`, which is set synchronously on tap, and let the button state itself — spinning glyph, "Writing fresh titles…". (2) Give `GenerationWait` a `label` prop and let one line carry both jobs: the job's own label while queued, the live stage copy once running; delete the static caption from both call sites. (3) The action bar cancels the content's trailing padding and owns the whole step; the posting window closes up to `--pb-space-tight` under the caption card. (4) The idea card grows to its content in `useLayoutEffect`, keeping the comp's 200px as a floor.
**Rationale.** In each case the screen had the information and was not saying it. A pending state that starts when the network answers is not a pending state; two status lines where one updates is a caption competing with its own subtitle; two paddings that meet produce a gap neither author intended; and a fixed-height field for variable-length generated text guarantees a nested scroll on exactly the content she was told to read.
**Alternatives considered.** (1) Put a spinner beside the title list rather than in the button — rejected: it would not say which control caused it. (2) Keep both status lines and make the caption change too — rejected: two things updating in step is still two things. (3) Cap the idea card's growth at a max-height with a scroll beyond it — not taken: `make_it_better` output is bounded by its own contract, so a cap would only ever fire on input Meghan typed herself, and the take-over already scrolls.
**Consequences.** Easier: measured after — the button reads "Writing fresh titles…" from ~80ms after the tap (before the POST returns) and reverts on completion; one status line per wait screen; 40px of stacked padding removed from the result screen and the caption/posting pair reads as one block; the sharpened idea fits with zero hidden overflow (300px card, `scrollHeight === clientHeight`). Harder: `.actionBar`'s negative top margin depends on `shared.content`'s bottom padding, so the two are coupled — noted in the CSS at both ends. **Open:** the large void Levi photographed under the posting window is not reproducible here. The stacked padding above is real and is removed, but it accounts for 40px, not the ~400px in the screenshot, and no content length in the fixture set reproduces the larger gap — the storyboard that produced it (or a fresh screenshot after this change) would settle it.

## 2026-07-28 — Booking shows one category because one category exists; no filtering defect

**Stage:** 03-build
**Type:** Product / scope call (finding — no code change)
**Status:** accepted

**Context.** The Booking screen showed a single category and the question was whether something was filtering the rest out. `categoriesPresent` (`BookingScreen.tsx:188-190`) derives from `prospects.map(p => p.category)` intersected with the full `CATEGORIES` list, which is correct by construction, but the array it reads is assembled from the five pipeline buckets the summary route builds — so a route-level filter would have been invisible to it.
**Decision.** Record that this is thin data, not a defect, and change nothing.
**Rationale.** Queried the live table directly: `prospects` holds exactly **one row**, `category = venues`, `status = new`. One category present is the correct rendering of one prospect. More categories appear on their own as the outreach automation logs prospects against the other five (`bars`, `corporate`, `private`, `agents`, `cafes`).
**Alternatives considered.** (1) Seed the other categories so the filter looks populated — rejected: it would put fabricated venues in front of Meghan. (2) Show every category with a zero count — not taken: it is a real design option (it advertises the shape of the pipeline before the pipeline exists) but it is a design call, not a bug fix, and the current behaviour is honest.
**Consequences.** Easier: nothing to maintain; the screen grows with the data. Two adjacent issues surfaced rather than absorbed, both currently harmless at one row and both filed for their own pass: the summary route's `db.from("prospects").select("*")` is unbounded and will silently cap at 1000 rows (studio learning #84); and rows with status `opted_out` fall into none of the five buckets, so their categories would never appear.
## 2026-07-28 — `/run-state`'s two unbounded selects paged; `.in()` id lists chunked

**Stage:** 03-build (bug fix)
**Type:** Correctness · Data access

**Status:** accepted

**Context.** `GET /api/outreach/run-state` is the weekly automation's entire read surface, and both of its list queries were unbounded `.select()`s. PostgREST caps an unbounded select at its `max-rows` setting — 1000 by default — and reports the truncation nowhere: no error, no flag, no count (studio learning #84). The first query, `prospects` filtered to the actionable statuses, *is* the work list, so past row 1000 a prospect is not merely missed in a display — it is never contacted and never followed up, indefinitely, because every subsequent run reads the same truncated head. The second, every inbound message for every actionable prospect, spans a row per message rather than per prospect, so it crosses 1000 well before the pipeline does; truncating it undercounts `inbound_this_cycle`, and an undercount of zero is exactly the condition that sends a follow-up to someone who already replied. Neither failure produces an error to notice.

**Decision.** Add `fetchAllPages` and `chunkIds` to `src/lib/api/appDb.ts` and route both queries through them. `fetchAllPages(page)` calls a caller-supplied builder with `.range(from, to)` until a page returns empty, returning `{ rows, error }` — error *returned*, not thrown, matching the supabase-js convention these handlers already branch on (learning #85). Each paged query carries `.order("id", { ascending: true })`; both tables have a uuid primary key, and without a stable sort the page boundary is nondeterministic and rows can repeat or vanish across it. The message query's id list is additionally chunked at 200 ids per `.in()`.

**Rationale.** Paging advances by the number of rows actually returned rather than by the page size, so a server-side `max-rows` set *below* our 1000 would page correctly instead of stopping one short page in and reintroducing the same silent truncation one layer down; the cost is one extra empty request per call, which is the right trade on a route whose whole failure mode is silent incompleteness. The chunking was a judgement call rather than a required part of the fix: PostgREST takes filters in the query string, so a single `.in()` over every actionable prospect grows the URL without bound — at ~39 bytes per quoted uuid, a few hundred ids already approach the common 8KB request-line limit, and the resulting 414 would land on the automation, not a human, right at the scale where the paging fix starts to matter. Pre-empting it costs a loop. Chunks run sequentially: correctness over latency on a weekly job.

The `templates` query in the same handler is deliberately left unbounded — it is bounded by schema (one initial per category plus three global follow-ups, ~9 rows), and paging it would imply a cap that cannot be reached.

**Alternatives considered.** (1) A bare `.range(0, 9999)` on each query — rejected: it moves the silent cap rather than removing it, and picks a magic number nothing enforces. (2) `.limit()` plus a count check that errors when the total exceeds the page — rejected: fails the run rather than completing it, on a route with no human watching. (3) Push the cycle comparison into the query (a join or an RPC) so the message read returns counts rather than rows — genuinely better, and it would sidestep both the row volume and the id list, but it means a DB function and a migration for a route that is otherwise correct; deferred, not dismissed. (4) Chunk-parallel with `Promise.all` — rejected as premature on a weekly job, and it removes the natural backpressure on the service-role client.

**Consequences.** Easier: the automation's work list is now complete by construction, and the two helpers are the obvious landing place for the same fix elsewhere. Harder: a large pipeline now costs multiple round trips per run rather than one, and any future paged query in this codebase must remember the stable `.order()` — the helper's doc comment says so, but nothing enforces it. **Standing gap, not fixed here:** `GET /api/outreach/summary` carries the identical defect on its own `prospects`, `templates` and `messages` selects, and `POST /api/outreach/prospects` reads `select("email, org")` unbounded for its duplicate check — a truncated read there admits duplicates rather than merely hiding rows. Those were left untouched deliberately: this session was told the summary route had just been fixed and found it had not, which is the signature of a parallel session working the same file (studio learning #75), and a competing edit to a shared route is worse than a second PR.

**Verification.** `npx tsc --noEmit` clean. Logic traced by hand: `chunkIds([])` returns `[]`, so the message loop is skipped for an empty pipeline exactly as the old `prospects.length > 0` guard did; `fetchAllPages` terminates on the first empty page and cannot loop without advancing, since it returns as soon as a batch is empty and otherwise advances by that batch's length. Not exercised against a >1000-row table — the live pipeline is far below the cap, which is precisely why the defect was invisible.

## 2026-08-03 — Council verdict: PARK on public multi-tenant release of Meg's Playbook

**Stage:** pre-Gate-1 (idea vetting, sc-council)
**Type:** Product / strategic decision
**Status:** PARK

**Context.** Levi asked the Shokunin council two questions: if Meg's Playbook were opened up publicly (any user signs up and links their own social accounts), what are the top 3 missing features that would block that launch, and what's the best monetization model. Five blind seats (Market, Craft, Ops, Risk, Finance — Market/Craft/Risk on opus, Ops/Finance on sonnet) were briefed on the real current build: single-tenant by construction (Supabase RLS disabled on every table, zero `user_id`/`tenant_id` columns anywhere), no auth/login system (access control today is an unguessable URL — the sprint-10 security review already flagged that anyone with the link can spend Meghan's personal Claude subscription), AI generation running via a local launchd daemon on Meghan's own Mac shelling out to `claude -p` (rides her personal Claude CLI subscription — no server-side inference, no per-user metering, no cost isolation), Instagram/Facebook access via a manually-provisioned Meta System User token (not a self-serve OAuth "connect your account" flow), a booking/outreach subsystem wired to one Gmail account, and no billing/payments integration anywhere in the stack.

**Decision.** PARK. 4 of 5 seats (Craft, Ops, Risk, and — after anonymized peer ranking — Market as best-argued) independently reached PARK; Finance was the lone PROCEED-WITH-CONDITIONS, and peer review from the other four seats converged on the same critique of it: its two load-bearing premises ("cost base is genuinely zero," "re-platforming, not a cold-start build") are contradicted by the brief's own stated facts (the "zero cost" is Meghan's personal subscription being silently spent, which evaporates at tenant #2; the schema is single-tenant by construction, not a config flag). No bounded-debate round was needed — every seat's top-ranked peer answer was itself a PARK verdict, so there was no disagreement to arbitrate. **Unpark trigger** (synthesized from the strongest of the five proposed tests — Market's and Finance's, which independently converged on the same shape): a capacity-bounded, hand-provisioned pilot with non-Meghan artists/SMMs — no self-serve signup, no multi-tenant engineering — validates willingness to pay (target: 8–10+ verbal/deposit commitments at a stated price) before any auth, billing, tenancy, or OAuth work begins.

**Synthesized answer — top 3 missing features/gaps for a public multi-tenant launch** (aggregated across all five lenses, weighted by which gaps recurred and which the anonymized peer-ranking round rated best-grounded):
1. **No multi-tenant data architecture.** RLS disabled on every table, no `user_id`/`tenant_id` column anywhere — flagged independently by Craft, Ops, and Risk as the foundational blocker; a second signup today is a shared-blast-radius risk, not an additive one.
2. **No self-serve OAuth account-linking.** Today's Instagram/Facebook "connection" is the studio manually creating a Meta System User token per account — the literal opposite of "anyone can sign up and link their own accounts." Flagged by Market, Craft, and Ops; Risk adds that Meta App Review + Business Verification sits upstream of this as a hard external gate that can veto the whole product regardless of what the studio builds.
3. **No scalable, metered, cost-isolated AI generation backend.** The creation flow currently rides one person's personal Claude CLI subscription via a Mac daemon — a single point of failure with no per-user cost accounting, likely outside that subscription's acceptable-use terms once it's generating for paying strangers. Flagged by Craft, Ops, Risk, and Finance independently.

Runner-up gaps worth naming even though they didn't make the top 3: billing/payments infrastructure (Finance, Ops), legal surface — ToS/privacy policy/GDPR-CCPA/DPA (Risk), and a craft-specific finding unique to this council — roughly half the existing surface (Booking tab, venue sheet, one-Gmail outreach, 210 tips mined from one account's history) is Meghan-shaped and would read as broken or empty to a stranger's first session (Craft; independently corroborated as the sharpest single insight in two separate peer-ranking rounds).

**Not covered by the council, flagged here by the chairman:** none of the five seats were briefed on IP/ownership — Meg's Playbook was built as client-funded work under the megcmusic-site contract. Before any unpark work begins, whether the studio can commercialize a feature built under a client engagement (vs. it being Meghan's IP, vs. a negotiated license/revenue-share with her as design partner / case study #1) is a contract question, not a product one, and should be resolved before, not after, the pilot.

**Synthesized answer — best monetization model:** unanimous across all five independently-reasoned seats (a genuinely rare convergence — noted explicitly by two seats during peer review): a **tiered monthly subscription with a hard AI-generation quota per tier**, priced roughly $15–35/mo for a solo-artist tier (undercutting Later/Buffer/Metricool, ~20–30 storyboards/month) with a $59–99/mo multi-account "manager/agency" tier where Market and Finance both located the real contribution margin. Secondary/hybrid element, also converged on independently: metered overage — either pay-per-extra-generation or a prepaid credit pack — so cost above the quota is billed to the user causing it rather than absorbed silently, which is exactly the failure mode the current build already has with zero cost visibility.

**Alternatives considered.** PROCEED (rejected — the infrastructure and legal gaps are not incremental, and there is no external demand signal yet, only one non-paying client user). KILL (rejected — no seat argued the underlying creation-flow capability is a dead end; the studio's Claude-native, performance-conditioned storyboard generation is a real and still-open positioning wedge per Market, Craft, and Risk's own steelmans against their PARK verdicts).

**Consequences.** No engineering work begins on auth, billing, tenancy, or OAuth until the unpark trigger (paying-intent validation with non-Meghan users) is met. The IP/contract question with Meghan should be raised before that pilot, not discovered during it. Full five-seat transcript (blind pass + anonymized peer-ranking pass) held by Levi in the Cowork conversation this ADR was generated from — not re-copied here in full; this entry is the chairman's synthesis, per studio learning #116 (raw session material is processed once into a derivative; the derivative is what future sessions read).

## 2026-08-20 — Show pipeline: the four Actions secrets were never created; 2026-08-17 "revival" narrative corrected
**Stage:** 05-launch
**Type:** Architecture
**Status:** accepted

**Context.** Every scheduled Show pipeline run is still red after the 2026-08-17 fixes (PR #75: frozen self-test clock, WP_ORIGIN repoint). Run #288 (`actions/runs/32322687303`) dies in under a second at the `Run pipeline` step with `Missing required env: PIPELINE_EMAIL`. Checked at the destination, not the surface (learning #45): the repo's Actions secrets hold exactly three entries — the Vercel trio; the Preview and Production environments hold zero; no organization secrets are shared to the repo. The org audit log shows exactly four `repo.create_actions_secret` events for this repo, all 2026-06-16 (the Vercel trio plus one since-removed secret predating the pipeline's 2026-07-02 creation), and no later creations or removals. The workflow's run history filtered `is:success` returns 0 of 288 runs, ever. `_config/ops/show-pipeline.md` one-time-setup step 3 — create `PIPELINE_EMAIL`, `PIPELINE_APP_PASSWORD`, `WP_APP_USER`, `WP_APP_PASSWORD` — was never executed.

**Decision.** Treat the remaining failure as configuration, not code: Levi adds the four repository Actions secrets by hand, then the documented step-4 dry-run dispatch is the acceptance gate before the schedule runs for real. No code ships for this.

**Rationale.** The parser self-test passes on a clean checkout of main (verified 2026-08-20 in an isolated install), and `admin.megcmusic.com/wp-json/tribe/events/v1` answers with event JSON — PR #75's two fixes hold. The only failing terminal condition left is the missing credentials, and credentials cannot be committed; the fix is operational by nature.

**Alternatives considered.** Committing or hardcoding credentials (never). A workflow guard step that names missing secrets in plain language before the run (rejected for now — the runtime `env()` throw already names the missing variable in the failure email; a workflow that needs no code change should not be re-touched for phrasing).

**Consequences.** Corrects the record: PR #75's commit (`cae2da3`) stated the pipeline "has failed every 4h since 2026-07-26T17:27Z" and that Meg's email→WordPress path had been "silently dead for three weeks." That date marks nothing — the pipeline has never completed a run. Before 2026-07-26 every run died at `Run pipeline` on the missing secret; after, the rotted self-test assertion failed one step earlier and masked it. The claim was inferred from the failure-email start date, not from run history (learning #135: a guessed root cause reads as fact once the hedge is gone; #181: a gate line with no producing artifact is satisfied from memory — SELFTEST stubs credentials by design, so a green self-test proves nothing about them). Anything Meg has mailed to the pipeline address since July sits unprocessed in its INBOX and will all be handled by the first credentialed run — read the dry-run log with that backlog in mind, and triage the INBOX if it is stale, before the first real run.

## 2026-08-28 — FYC becomes a per-campaign surface: /fyc/<slug>, /fyc redirects to the current campaign, FYC joins the nav

**Stage:** 03-build
**Type:** UX / design tradeoff · Architecture
**Status:** accepted

**Context.** Meg's Grammy FYC campaign for *Shadows of a Ghost Town* (released 2025-09-26) lived only on the old WordPress site at `admin.megcmusic.com/shadows-of-a-ghost-town`, while the Next site's `/fyc` route still held the archived 2024 Kindred Spirits campaign — whose own header comment anticipated exactly this promotion. Campaigns recur (one per eligible release), links to `/fyc` from the 2024 cycle are in the wild, and pre-cutover links to `megcmusic.com/shadows-of-a-ghost-town` currently 404 on the apex.

**Decision.** Adopt one page per campaign at `/fyc/<slug>` with consistent slugs: the live *Shadows of a Ghost Town* campaign at `/fyc/shadows-of-a-ghost-town` (indexable, no "Archived" framing), Kindred Spirits moved unchanged to `/fyc/kindred-spirits` (keeps its noindex and archived framing), and `/fyc` holding no page of its own — a permanent redirect to the current campaign, retargeted when a future campaign ships. Campaign data lives in `src/config/fyc.ts` keyed by slug (`FYC_CAMPAIGNS` + `FYC_CURRENT_SLUG`); pages consume config only, so a future campaign is a config entry plus a page directory.

**Redirect scheme (two layers).** Next side (`next.config.ts redirects()`, both permanent): `/fyc → /fyc/shadows-of-a-ghost-town` and `/shadows-of-a-ghost-town → /fyc/shadows-of-a-ghost-town`. WP side: `admin.megcmusic.com/shadows-of-a-ghost-town → https://megcmusic.com/fyc/shadows-of-a-ghost-town` — applied on Bluehost (this session had no WP credentials and its network egress could not reach the subdomain; the `.htaccess` 301 block was handed to Levi as the remaining step).

**Nav placement.** `{ label: "FYC", href: "/fyc/shadows-of-a-ghost-town" }` sits immediately after Music — the campaign is about an album, so it reads as a music-adjacent destination, and it stays ahead of the lower-intent Media/Poetry items while the campaign is live. `NavItem` gained an optional `match` prefix (`"/fyc"`) so `isActiveRoute` lights the tab on every `/fyc/<slug>` page even though the href points at the current campaign; desktop nav and mobile menu share the same rule as before.

**Consequences.** Easier: future campaigns are additive (config + page + retarget one redirect); campaign URLs are permanent records that never get overwritten; `/fyc` stays a stable public alias for "the current campaign." Harder: shipping a campaign now touches two places that must stay in lockstep (the `/fyc` redirect target and `FYC_CURRENT_SLUG`), and the redirect being `permanent: true` means browsers cache it — a future retarget still works (the 308 points wherever the config says next deploy) but old caches may hop through the previous campaign's URL once.

**Alternatives considered.** (1) Overwrite `/fyc` in place with the new campaign (the old header comment's literal reading) — rejected: destroys the 2024 record and makes every campaign URL ephemeral. (2) `/fyc` as a campaign index page — rejected: a voter clicking an FYC link should land on the pitch, not a menu; an index earns its place only after there are more campaigns than fit one nav item. (3) Nav at the far end after Shop — rejected: a live awards campaign is a primary promotional surface, not a footnote.


## 2026-08-29 — Sprint 11 kickoff: Total WordPress Editability Overhaul — five owner decisions locked

**Stage:** 03-build (sprint-11-wp-editability)
**Type:** Architecture · Product · Process
**Status:** accepted — decided by Levi in the 2026-08-28 contract (`stages/03-build/sprint-11-wp-editability/CONTEXT.md`); logged at kickoff per contract §1. Do not reopen.

**Context.** The 2026-06 brief locked headless WordPress: WP is the CMS, Next renders it. Shows (TEC), shop (Woo), booking, and music release pages honor that; newer surfaces drifted into repo-held content (`src/config/fyc.ts`, `discography.ts`, `releases.ts`, home/EPK/media/poetry copy). Meg opened her dashboard to edit the FYC page and it wasn't there. The contract eliminates the class: every visitor-facing content element editable from wp-admin, live in ~3 minutes, zero design/URL/content change.

**Decisions (five, verbatim from contract §1).**
1. **Editing model: ACF structured fields** (free ACF on the existing install). Each surface is a WP page with named plain-language field boxes + help text; field groups designed for a non-technical musician; full field-group design presented at the Phase-0 gate.
2. **Publish speed: rebuild on save, ~2–3 min.** WP-side hook pings GitHub `repository_dispatch` on publish/update of site-content pages; 60s debounce so a burst of saves = one build.
3. **Scope: all visitor-facing content**, except Meg's Playbook (an app) and cart/checkout transactional flow. Shows/shop/booking already WP-driven — verify, don't rebuild.
4. **Edit existing surfaces only.** New site pages remain a studio task; no generic page-builder template.
5. **Supersession of the 2026-08-28 FYC-config decision** — see the dedicated entry below.

**Consequences.** Easier: one editing model (ACF) across all surfaces; content class-drift becomes impossible (repo-held prose is a contract violation); publish loop is self-healing (nightly rebuild backstop). Harder: WP install gains one plugin dependency (ACF) plus one tiny custom plugin on a fragile Bluehost install (2026-08-27 outage class — every hook guarded, PHP-8.3-clean, versioned in repo); builds gain a WP read dependency (fail loudly, previous deploy stays live).

## 2026-08-29 — SUPERSEDES 2026-08-28 "FYC becomes a per-campaign surface" (config-file half only)

**Stage:** 03-build (sprint-11-wp-editability)
**Type:** Architecture
**Status:** accepted — supersession ordered by Levi in contract §1.5.

**What is superseded.** The 2026-08-28 entry's decision that campaign *content* lives in `src/config/fyc.ts` (`FYC_CAMPAIGNS` + `FYC_CURRENT_SLUG`, pages consume config only). Under Sprint 11, FYC campaign content moves into WordPress (ACF fields on WP pages) and the Next pages read it at build over REST. `src/config/fyc.ts` is deleted in the Phase-3 PR that replaces it, after its replacement ships green.

**What stands.** Everything else in the 2026-08-28 entry: the `/fyc/<slug>` URL scheme, `/fyc` permanent redirect to the current campaign, the two-layer redirect scheme, nav placement with the `match: "/fyc"` prefix. Contract §6: "`/fyc` retarget and nav stay as shipped."

**Harvest before deletion (contract §1.5).** Keep and reuse: the build-time media fetcher pattern (`scripts/fetch-fyc-assets.mjs` — download at build, validate bytes, skip when present, fail loudly) as the template for ALL WP image fields in Phase 3; the per-song alt text on lyric sheets (PR #79) which migrates into the ACF gallery field's per-image alt; the parity checks from PR #78.

## 2026-08-29 — Phase-0 gate cleared: SCF, GHA-side prebuilt builds, meta fields in scope, canonical Songs From the Sofa page

**Stage:** 03-build (sprint-11-wp-editability)
**Type:** Architecture · Scope
**Status:** accepted — Levi's gate answers, 2026-08-29.

**Decisions.**
1. **Field plugin: Secure Custom Fields** (wp.org fork, free, ACF-PRO feature set — repeater/gallery/options). Chosen over ACF PRO ($149/yr) and free-ACF fixed slots. Field definitions live as repo JSON, portable to ACF PRO in minutes if SCF governance ever degrades.
2. **Builds move to the GHA runner** (`vercel pull` + `vercel build` + `vercel deploy --prebuilt`) because Vercel's builders cannot reach `/wp-json` while the GHA runner reads it cleanly (probe run 33282133387). Migrated content surfaces render static at build; a content save triggers a rebuild (Phase 4); nightly rebuild self-heals. Shows/shop keep their existing ISR + browser-fallback pattern untouched.
3. **Meta titles/descriptions are in scope** — editable per surface via `meta_title`/`meta_description` fields.
4. **Interface-vs-content boundary stands as classified** in `content-inventory.md` (`stays-code` rows: forms, validation/error copy, empty/loading states, buttons, tabs, cart/checkout copy, ★★★ section labels). Levi may flip individual rows at any time; a flip is a field addition, not a redesign.
5. **Canonical WP page for Songs From the Sofa is `songs-from-the-sofa-2` (ID 4395)** — it holds the real EP story (~664 chars of body prose); `songs-from-the-sofa` (4386) is a streaming-link hub with no featured image and contributes nothing to the rendered site today. The Phase-3 registry row points at 4395; page 4386 is left untouched in WP.
6. **`wp-probe.yml` deleted** — it was a temporary Phase-0 diagnostic; its findings are recorded in `content-inventory.md` and run log 33282133387.

## 2026-08-29 — Phase 1 implementation decisions: transient debounce (not wp-cron), PAT scope correction, custom page-slug location rule, plugin lint CI

**Stage:** 03-build (sprint-11-wp-editability, Phase 1)
**Type:** Architecture
**Status:** accepted

**Decisions.**
1. **The 60s dispatch debounce is a transient, not a wp-cron event.** This install's cron option intermittently fails to persist (Bluehost error logs, 2026-08-27 entry) — a `wp_schedule_single_event` debounce would silently drop pings. Leading-edge transient instead: first save dispatches immediately; saves inside the window are suppressed; bursts collapse in the receiving workflow's GHA concurrency group (one running + one queued run, the queued run builds final state); the Phase-4 nightly rebuild self-heals stragglers.
2. **PAT scope correction: `Contents: Read and write`, not the contract's "contents:read + actions".** The `repository_dispatch` API requires contents write on a fine-grained PAT; contents:read cannot fire it. The contract's *mechanism* (repository_dispatch, event `wp-content-updated`) is kept as written; only the stated scope was unachievable. Mitigation for the wider scope: fine-grained token limited to this single repo, stored only as a `wp-config.php` constant (never plugin file, never DB), 1-year expiry.
3. **Custom ACF location rule `megc_page_slug`** so the Poetry field group can target the `site-poetry` page by slug before the page exists (it is created in Phase 2); all other groups pin existing page IDs.
4. **`wp-plugin-lint.yml` CI**: PHP 8.3 `php -l` over the plugin + JSON validity on every PR touching `wp-plugin/**` — the 2026-08-27 outage class (PHP-incompatible plugin code fataling on admin hooks) gets a deterministic gate. No local PHP exists on the dev Mac, so CI is the lint surface.

## 2026-08-29 — Phase 4 (pulled forward): production builds move to the GHA runner; dispatch + nightly triggers wired

**Stage:** 03-build (sprint-11-wp-editability, Phase 4 infrastructure)
**Type:** Architecture
**Status:** accepted — implements the Phase-0 gate decision 2 (2026-08-29).

**Context.** `preview-deploy.yml` already builds on the runner (`vercel build` + `deploy --prebuilt`) — the pattern is proven on every PR, including PR #81 whose preview build fetched the FYC lyric sheets from WP on the runner. Production `deploy.yml` was the outlier, building on Vercel's infra where `/wp-json` is unreachable. Phase 3's build-time WP/ACF reads need the production build where WP answers, so the pipeline conversion is pulled forward ahead of Phases 2–3 (learning #91: pull forward only the constraint-driving item).

**Decision.** `deploy.yml` mirrors the preview workflow: `vercel pull --environment=production` → `vercel build --prod` on the runner → `vercel deploy --prebuilt --prod`. Triggers gain `repository_dispatch` (`wp-content-updated`, sent by the megc-site-content plugin), a nightly `schedule` (09:00 UTC ≈ 2–3am Denver, the contract's self-heal for missed pings), and `workflow_dispatch` for manual rebuilds. Concurrency group unchanged (`production-deploy`, no cancel-in-progress) — a save-burst collapses to one running + one queued run, and the queued run builds final state, which is what makes the plugin's leading-edge debounce sufficient.

**Fail-loudly invariant.** A build that cannot read WP exits non-zero on the runner and nothing deploys — the previous production deploy stays live. (Today only `scripts/fetch-fyc-assets.mjs` hard-fails on WP unreachability; each Phase-3 surface adds its own named-cause failure as it lands.)

**Deferred to post-human-gate:** the measured end-to-end proof (Meg's dashboard save → live on megcmusic.com, timed against the ~3-minute promise) — requires the plugin installed in WP first.

## 2026-09-03 — Council verdict: PARK stands; "enter your Claude subscription credentials" mechanism KILLED; unpark trigger amended and premortem-hardened

**Stage:** pre-Gate-1 (idea vetting, sc-council + premortem loop)
**Type:** Product / strategic decision
**Status:** PARK (product) · KILL (credential mechanism)
**amends:** 2026-08-03 "Council verdict: PARK on public multi-tenant release of Meg's Playbook" — the trigger is tightened, not replaced.

**Context.** Levi asked the council to vet taking Meg's Playbook to market as a downloadable app where users connect their own social accounts and enter their own Claude subscription credentials, to name the industries beyond musicians it fits with minimal rework and who to market to, and to recommend monetization; then to run a premortem loop on the verdict until clean. This is a new brief, not a re-run: it changes the AI-backend premise the 2026-08-03 council parked on. Five blind seats (Market/Craft/Risk opus, Ops/Finance sonnet) received one verified fact base; anonymized peer ranking placed the Risk seat first with every other seat; one rebuttal round moved the sole PROCEED-WITH-CONDITIONS seat (Ops) to PARK. Five fresh premortem passes followed; the fifth returned CLEAN.

**Load-bearing fact, verified at Anthropic's Claude Code legal page (code.claude.com/docs/en/legal-and-compliance), 2026-09-03:** "Anthropic does not permit third-party developers to offer Claude.ai login into their own applications, or to route requests through Free, Pro, or Max plan credentials on behalf of their users. Moreover, developers may not collect, store, or intermediate Claude.ai credentials or session tokens." The same page permits three shapes: (a) the studio's own API key, metered per user; (b) the user's own API key, billed to them; (c) a desktop companion running the unmodified Claude Code binary where the user signs in through Anthropic's own flow — permitted under Commercial Terms, desktop-only, and today's Meghan setup. The announced Agent SDK credit is paused; third-party `claude -p` use still draws on the user's ordinary subscription limits, which "assume ordinary, individual usage."

**Decision.** (1) **KILL the credential mechanism.** No design ever asks a user to paste or store Claude.ai credentials or session tokens; "powered by your Claude subscription" is never a claim. (2) **PARK stands** for public release, 5 of 5. (3) Shape (c) may exist only as a power-user option after a second-machine, second-account, one-week unattended test plus a timed cold install by a non-technical stranger (<15 min passes, >30 min kills it); shape (a) is the default, shape (b) an option at the same price. (4) **Industries:** fit-and-rework ranking — solo fitness/wellness instructors; wedding & portrait photographers; adjacent live performers; solo social-media managers running 3–8 accounts (highest willingness to pay but needs the parked tenancy — the post-unpark tier); visual artists; restaurants (disqualified by multi-staff single account); realtors (compliance, want scheduling). No seat had market-size data. (5) **First target (chairman tie-break):** independent wedding & portrait photographers on the Front Range, reached in person at vendor mixers/guild meetups under a neutral codename, demo on the pilot user's own numbers, never Meghan's brand or build. (6) **Monetization:** product-only price, $29/mo solo (hard generation quota, studio API key) and $79/mo manager only after tenancy; BYO API key at the same price framed as higher quota and "your data never touches our key"; no BYO discount, no revenue share on tokens, no overage until after the pilot; pilot commitments asked at the $29 product price with concierge delivery disclosed as temporary and free.

**Amended unpark trigger (owner Levi throughout).** 8–10+ *paid* first-month/deposit commitments at $29 ("verbal" struck) by 2027-01-31, hand-provisioned, before any auth/billing/tenancy/OAuth/Meta App Review work. Preconditions and rules: (0) counsel-drafted IP instrument signed with Meghan, target 2026-09-20, hard kill in this log if unsigned by 2026-11-30, deadline slide to 2027-03-31 if unsigned by 2026-11-01, legal fees in a separate written budget, decline branch costed first, no outreach or naming before signature; (1) nothing before 2026-10-20, nothing borrowed from Sprint 11 without written client reprioritization; (2) manual concierge pilot only, no pilot user ever touches the current RLS-off build, invoices are $29 product pre-orders with a named delivery date and refund-in-full on KILL or non-delivery; (3) cold-start rule — every pilot output conditioned only on that user's own numbers (supplied as exports/screenshots or read under their own login on their device; the studio stores no other person's Meta data and calls no Meta API) plus the generic rules, never Meghan's tips; one real-account cold-start test before first outreach against a written pass criterion (≥2 account-specific numbers cited + the photographer's written "I'd post this"), a fail halts outreach; (4) stated price = product-only price, studio carrying inference; (5) downside cap 120 founder-hours and $500 cash, logged weekly, not raised by any deadline slide; breach = stop and file; (7) ToS, privacy policy, legal entity and Gate 3 (Home LCP) before the product processes any non-Meghan Meta data; (8) re-read Anthropic's legal page at every sprint close; (9) reproducibility — a hand-correction is any change to inputs or outputs after the numbers are entered, raw input file saved per job, >2 of 10 corrected = product fail; (10) minimum 20 qualified demos, demos and closes logged separately, fewer than 4 closes in the first 10 = stop and re-vet the sales motion, fewer than 20 demos = null = KILL unless the commitment count is already met; (11) Commercial Terms accepted and a named entity before the first invoiced job.

**Accepted residual risks.** Asking a paying client for an IP instrument mid-Sprint 11 (framed as a design-partner offer); Levi's identity linking to Meghan's site in person; Anthropic changing the permitted shapes without notice.

**Reconvene signal.** Levi reports in writing (i) the IP instrument signed and (ii) the commitment log with names, prices, dates, demos and hand-correction counts. Either failing by its date is a KILL entry here, not a quiet lapse.

**Alternatives considered.** PROCEED-WITH-CONDITIONS (Ops, withdrawn in rebuttal — its conditions were already PARK's structure). KILL the product (rejected — no seat argued the Claude-native, performance-conditioned storyboard wedge is dead; the cold-start problem is the open question, and condition 3 tests it). Pricing at $10–15/mo on "inference is free" (rejected — under any user-funded shape the variable cost is founder support time). Reusing Meghan's Booking/Gmail rig for studio prospecting (rejected — client-funded asset, IP unresolved).

**Consequences.** Easier: the credential question never reopens; the pilot is cheap, bounded and measures the product rather than Levi; a policy change breaks an option, not the business. Harder: the first target is a vertical the studio has no relationships in; the pilot is a sales motion by a non-salesperson, and condition 10 names that as its own failure mode. Full transcript (brief, five seats, peer ranking, rebuttal, five premortem rounds, final synthesis v5) at `decisions/council/2026-09-03-playbook-byo-claude-transcript.md`, per learning #122.

## 2026-09-05 — Phase 2 implementation decisions: migration runs in GHA, extracted-not-transcribed strings, collab offerings stored whole

**Stage:** 03-build (sprint-11-wp-editability, Phase 2)
**Type:** Architecture · Process
**Status:** accepted

**Decisions.**
1. **The content migration executes on the GitHub Actions runner**, not from a local session: the WP application password lives only in GHA secrets (and wp-admin), the runner reaches `admin.megcmusic.com`, and no credential ever passes through a chat or local file. Pushes to the phase branch dry-run (auth + every lookup, zero writes); the real write is a `workflow_dispatch` with input `write=write`, run after the PR is reviewed.
2. **Hardcoded JSX strings are extracted, never transcribed.** `scripts/wp-migrate/extract-hardcoded.mjs` regenerates `hardcoded-strings.json` from the page sources — exact bytes (em dashes, curly quotes), entities decoded, whitespace collapsed to what the DOM renders — and hard-fails on any empty extraction. Config-held content is imported directly by the migration script via tsx.
3. **Collab offerings are stored whole in the repeater's `title` sub-field** (detail empty): the config holds single strings, and a schema split would require re-uploading the plugin through the human gate for zero rendered difference. Phase 3 renders `title` (+ `detail` when present).
4. **Verification is at the destination:** after writing, every field is read back over REST (`acf_format=standard`) and diffed against the payload; any mismatch exits non-zero. The 11 lyric attachments (existing `2025/07` uploads, re-linked not re-uploaded) get per-song alt text, verified the same way.

## 2026-09-05 — Phase 3 (FYC surface): WordPress becomes the source; manifest-mediated build-time media; migration retires its FYC payloads

**Stage:** 03-build (sprint-11-wp-editability, Phase 3 — first surface)
**Type:** Architecture
**Status:** accepted

**Decisions.**
1. **`src/lib/fyc-content.ts` replaces `src/config/fyc.ts`** (deleted in the same PR after its replacement built green, per contract §6). Both FYC pages read the ACF fields on their WP page at build (`AbortSignal.timeout` + retry); any fetch failure throws and fails the build with a named cause — a field WP explicitly returns empty renders as section-absent-by-content, which the pages already handled.
2. **Lyric images flow WP gallery → local files via a manifest.** `scripts/fetch-fyc-assets.mjs` (rewritten) reads each campaign's gallery, downloads every image into `public/images/fyc/` (magic-byte + size validation, loud failure), and writes `manifest.json` that the lib reads — no hotlinking, one source for names/alts/dimensions. `public/images/fyc/` is now gitignored (pure build artifact).
3. **Originals, not named renditions:** Jetpack Photon rewrites the WP `large` rendition down to 525px — softer than the 1024px files the page shipped. The original upload (1400px, same square ratio) is fetched instead.
4. **The migration script's FYC payloads are removed** (and its lyric-alt writes): WordPress is now their source of truth, and a migration re-run must never overwrite Meg's edits with stale config. The same retirement applies to each surface as its Phase-3 PR lands.

**Verification.** Local production build green with both FYC routes prerendered static; rendered text diff-identical to production (2882/709 chars), 11/0 lyric images matching, head metadata (title/description/OG/canonical/robots) identical on both routes; zero remaining references to the deleted config.

## 2026-09-06 — Phase 3 (EPK surface): WordPress becomes the source; a build-time ACF snapshot, because the Vercel runtime cannot reach WordPress

**Stage:** 03-build (sprint-11-wp-editability, Phase 3 — second surface)
**Type:** Architecture
**Status:** accepted

**Decisions.**
1. **`src/lib/epk-content.ts` replaces `src/config/epk.ts` and `src/config/press.ts`** (both deleted in the same PR after the replacement built green, per contract §6). The page lede, the four quick facts, the press-kit download rows, the press-coverage links, the set-list intro, the closing photos-and-booking note and the page metadata all now come from the ACF fields on WP page 608 — the **Press Kit** page in Meg's dashboard. `/epk` and the home page's Electronic Press Kit rows read the same fields, so she edits them in one place.
2. **The ACF read happens in a prebuild step, not in the page.** `scripts/fetch-wp-content.mjs` (first step of `npm run build`) fetches each migrated surface's fields into `src/generated/wp-content/<surface>.json`, which the lib imports statically. **Why, verified 2026-09-06:** `/epk` is a *dynamic* route — `getPage()` in `src/lib/api/wordpress.ts` fetches with `revalidate: 0`, which opts the route out of static generation — and the Vercel serverless runtime cannot reach `admin.megcmusic.com`. Evidence: the WP `sample-set-list` page carries 4,597 characters that production's server-rendered `/epk` does not contain, and production `/media` server-renders its photo section as the "photos are loading" fallback; the same fetches succeed from the GitHub Actions runner and from a local build. A per-request ACF read would therefore have thrown on every visit and 500'd the press-kit page. The prebuild keeps the read on the runner, fails the **build** with a named cause when WordPress is unreachable (previous deploy stays live, contract §2), and still delivers Meg's edit in one rebuild via Phase 4's `wp-content-updated` dispatch. This is the pattern for every remaining Phase-3 surface on a dynamic route.
3. **The generated snapshot is committed.** It is a statically-imported build input, so `next dev` and `tsc` need it present; every production build regenerates it before `next build`, so the deployed bytes always come from WordPress and the committed copy is only a dev/typecheck placeholder. Never hand-edit it — re-run the script.
4. **`/epk` deliberately stays dynamic.** Making it static would satisfy the build-time read more directly, but the GHA runner *can* read WordPress, so the set list and the auto-discovered press-kit downloads would then render into the server HTML — content production does not currently serve. That is an improvement, not a parity-neutral change, so it is out of this PR and is Levi's call. Logged here as a candidate follow-up.
5. **A kit row's action is derived, not stored:** an uploaded file renders "Download", a link renders "View", and a row with neither keeps the existing "Coming soon" state. An emptied fact drops its row and an emptied kit/press row drops out — section-absent-by-content, never a fetch failure rendered blank.
6. **The migration script's press-kit payload and `extract-hardcoded.mjs`'s `epk` block are removed**, and `hardcoded-strings.json` regenerated (that key removed, nothing else changed). WordPress owns this content now; a migration re-run must never overwrite Meg's edits with stale config.

**Verification.** Production builds green on both `main` and this branch. Rendered text and head metadata **byte-identical** on `/epk` (4,795 bytes) and `/` (3,683 bytes), diffed between local production servers built from each branch under identical conditions. The only production-vs-local difference is the set list, and that delta is character-identical on `main` and on this branch — environmental (local egress reaches WP, Vercel's runtime does not), not introduced here. `sc-hygiene` drift: 0 findings on the changed files. `sc-hygiene` deadcode: the three unconsumed type exports this PR added were un-exported (90 → 87 gating); the remaining 87 are the repo's pre-existing backlog, untouched. Zero remaining references to either deleted config.

## 2026-09-06 — Phase 3 (media surface): the Media page's copy and the video lineup move to WordPress; `src/config/videos.ts` is trimmed, not deleted

**Stage:** 03-build (sprint-11-wp-editability, Phase 3 — third surface)
**Type:** Architecture
**Status:** accepted

**Decisions.**
1. **`src/lib/media-content.ts` supplies the Media page's own copy** — lede and metadata — from the ACF fields on WP page 10 ("Media"). **`src/lib/videos-content.ts` supplies the video lineup** — `primaryVideoId` and `seedVideoIds` — from WP page 5560 ("Videos"): her pinned featured tile and her curated list, in her order. Both use the Phase-3 prebuild snapshot established for the EPK surface (`scripts/fetch-wp-content.mjs` → `src/generated/wp-content/<surface>.json`, statically imported), for the same reason: `/media` is a dynamic route and the Vercel runtime cannot reach `admin.megcmusic.com`.
2. **`src/config/videos.ts` is trimmed, not deleted.** Only two of its five exports were migrated. `CHANNEL_ID` / `channelUrl` (her YouTube channel, for the RSS feed and the right-rail link) and `extraVideoIds` (cross-channel videos the channel RSS omits — a venue's live set, which is not hers to list) have no ACF field and are plumbing Meg has no reason to edit. Contract §6's delete-the-superseded-config rule applies per *export*, not per file, where a file is only partly superseded.
3. **The merge order in `src/lib/api/youtube.ts` is unchanged:** featured first, then the channel's newest uploads, then her curated list, then cross-channel extras, deduped. Only where the first and third come from moved.
4. **`VideosGallery`'s browser-side reconciliation stays.** The server list now already carries Meg's featured video and her curated list, which makes the reconcile largely redundant — but it also picks up a YouTube block she pastes into the Videos page *body* rather than the field list, which the ACF read does not see. Removing it would silently drop that path; it is left alone and is out of scope here.
5. **The migration script's media and videos payloads are retired** (and its now-unused `watchUrl` helper removed), and `extract-hardcoded.mjs`'s `media` block dropped with `hardcoded-strings.json` regenerated — that key removed, nothing else changed.

**Verification.** Production builds green on both `main` and this branch. Rendered text and head metadata **byte-identical** across `/media` (423 bytes), `/` (3,683 bytes) and `/epk` (4,795 bytes), diffed between local production servers built from each branch. The video set was checked directly rather than inferred from the text diff, because an empty video section would have made that diff a false pass: five thumbnails render, IDs and order identical before and after, and the featured `A8E_XRwkhTk` leads exactly as WP specifies — the same five as production. `sc-hygiene` drift: 0 findings on the changed files. Deadcode: 0 findings in the files this PR touched; the repo backlog is unchanged at 87 gating.

## 2026-09-06 — Phase 3 (poetry surface): the Poetry page's words move to WordPress; the fetcher learns to resolve a surface by slug

**Stage:** 03-build (sprint-11-wp-editability, Phase 3 — fourth surface)
**Type:** Architecture
**Status:** accepted

**Decisions.**
1. **`src/lib/poetry-content.ts` supplies the Poetry page's words** — book title, subtitle, lede, the "Inside the Pages" paragraphs, the buy-button note, and the page metadata — from the ACF fields on the `site-poetry` page ("Site: Poetry", id 6326). That page exists only as Meg's editing surface; visitors see `megcmusic.com/poetry`.
2. **`scripts/fetch-wp-content.mjs` now accepts `{ slug }` as well as a page id.** The poetry page was *created by the Phase-2 migration* rather than pre-existing, and the plugin locates its field group by slug (`megc_page_slug == site-poetry`) rather than by id — so the fetcher resolves it the same way, and a hard-coded id cannot go stale if the page is ever recreated. A slug that resolves to nothing exits non-zero with a named cause; verified against a deliberately wrong slug.
3. **The lib exports a plain object, not an async getter** — unlike the EPK and media libs. `/poetry` renders statically and its page component is synchronous, so there is nothing to await and the page did not need to become async. Each lib's shape follows its call site rather than a house style.
4. **`src/config/poetry.ts` is trimmed, not deleted** — the same per-export reading of contract §6 used for `src/config/videos.ts`. `productSlug` and `buyHref` have no ACF field: the cover resolves live from the shop product image and Buy goes to the native product page, so both follow the product rather than an editorial decision. The Phase-0 inventory listed "buy href" as an A-field, but the gate-approved ACF field design has no field for it; the field design governs.
5. **`ensureSitePoetryPage()` stays in the migration script** even though its returned id is no longer consumed: a fresh install still needs the page Meg edits to exist. Only the content write was retired. The poetry payload and the extractor's `poetry` block are gone, with `hardcoded-strings.json` regenerated — that key removed, nothing else.

**Verification.** Production builds green on both `main` and this branch, `/poetry` still prerendered static (`○ 1h`). Rendered text and head metadata **byte-identical** across `/poetry` (894 bytes), `/media` (423), `/epk` (4,795) and `/` (3,683), diffed between local production servers built from each branch. The page content was inspected directly rather than trusted to the diff: title, subtitle, lede, both paragraphs, the CTA note and both `/shop/secrets-from-a-songbird` buy links all render. `sc-hygiene` drift: 0 findings on changed files. Deadcode: 0 in files this PR touched; the repo backlog is unchanged at 87 gating.

## 2026-09-06 — Phase 3 (home surface): the home copy moves to WordPress; the bio and pull quote get a single canonical source

**Stage:** 03-build (sprint-11-wp-editability, Phase 3 — fifth surface)
**Type:** Architecture
**Status:** accepted

**Decisions.**
1. **`src/lib/home-content.ts` supplies the home copy** from the ACF fields on WP page 4 ("Home Page"): the three bio paragraphs, the pull quote and its attribution, the recognition timeline, the Instagram caption/handle/URL, the newsletter headline/blurb/birthday note, the footer's Facebook/Instagram/YouTube links, and the site metadata. Same prebuild snapshot as the other Phase-3 surfaces.
2. **The home fields are CANONICAL for the bio and the pull quote.** `/epk`'s "The Story" renders the same three paragraphs and the same quote, so both surfaces now read `home-content` and Meg writes them once. This retires `src/config/bio.ts` and `src/config/recognition.ts` entirely.
3. **The newsletter copy reaches its component as props, not an import.** `Newsletter` is a `"use client"` component; importing the home snapshot there would bundle the bio, the recognition timeline and the social URLs into the client payload for three strings. `src/app/page.tsx` (a server component) passes them down. `LinerNotes`, `Instagram`, `SiteFooter` and `layout` are all server-side and import the lib directly.
4. **`src/config/social.ts` is trimmed to the Behold plumbing** — the per-export reading of contract §6, as with `videos.ts` and `poetry.ts`. `BEHOLD_FEED_ID` is an env-driven service id and `parseBeholdPosts` is a parser; neither is editorial.
5. **`hero_photo` is deliberately NOT read here.** WordPress holds a 2560×1466 `-scaled` derivative while the repo ships 2849×1632, and that image is the background on 15 references across 14 files — every route. Swapping it is a visible change on the whole site, not a parity-neutral data-source move. Levi has since asked for the hero to be editable **per page**, which is a larger change than the single site-wide field this group offers; it gets its own PR with its own field design and build-time media pipeline.
6. **The pull quote renders as one template expression, not adjacent JSX children.** The first attempt wrote `&ldquo;{pullQuote}&rdquo;`, which React serialises as three text nodes separated by `<!-- -->` comments — the rendered words are identical but the HTML bytes are not. `{`“${pullQuote}”`}` restores byte parity. Caught by the parity diff, which is the point of running it.

**Verification.** Production builds green on both `main` and this branch. Rendered text and head metadata **byte-identical** across `/` (3,683 bytes), `/epk` (4,795), `/poetry` (894), `/media` (423) and `/shows` (902), diffed between local production servers built from each branch. Checked directly beyond the text diff: the pull quote appears in the raw HTML with no comment separators, all three footer social URLs resolve unchanged, and the recognition entries render. `sc-hygiene` drift: 0 findings on changed files. Deadcode: 0 in files this PR touched; the backlog is 87 gating and drops from 2 advisory to 1, because deleting `src/config/recognition.ts` retired an unproven finding.

## 2026-09-06 — Per-page editable hero photo: one field group, a build-time media pipeline, and a resolution chain that starts parity-neutral

**Stage:** 03-build (sprint-11-wp-editability, Phase 3 — hero photo)
**Type:** Architecture · Feature
**Status:** accepted
**amends:** 2026-09-06 "Phase 3 (home surface)" §5, which deferred `hero_photo` pending a decision. Levi's decision: the hero is editable **per page**, not only site-wide.

**Decisions.**
1. **One `Page Photo` field group, not a field per group.** `group_megc_page_photo.json` declares a single `page_photo` image field and lists all fifteen hero-bearing pages as location rules (thirteen page ids plus the `site-poetry` slug rule). Adding the field to eight existing group files would have scattered one decision across eight places.
2. **Resolution chain: the page's own `page_photo` → the site-wide `hero_photo` on Home → the committed `public/images/hero/meghan-hero.jpg`.** Meg overrides one page without touching the rest, and changing the Home site photo still moves every page that has not been overridden.
3. **Originals, never Photon — and this bit twice.** ACF's image array exposes only a `url`, and on this install that URL is a **Jetpack Photon** link to the `-scaled` derivative. The first implementation fetched it and got a re-encoded 447,921-byte image in place of the 487,229-byte upload — a silent, site-wide change to every background. The fix resolves through the media endpoint (`media_details.file` + `original_image`) and rebuilds the URL on the WP origin, so Photon never sees the request. A guard now hard-fails any photo that still resolves to an `i*.wp.com` host. Same class as the FYC lyric-sheet lesson; the ACF image field is a second doorway into it.
4. **Deduplicated by content hash, and the committed file is a participant.** The fallback's hash is seeded into the dedupe table before anything downloads, so a WP photo byte-identical to the committed file resolves to `/images/hero/meghan-hero.jpg` and writes nothing. Today all fifteen pages share that one asset — no new bytes ship — while the pipeline is genuinely live.
5. **`/shop/[slug]` follows the Shop page's photo.** Woo products are not WP pages and have no field group of their own; giving each product a photo field is a separate piece of work. Release detail pages *are* WP pages, so they each get their own, keyed `release-<wpSlug>`.
6. **The manifest is committed, the images are not.** `src/generated/page-hero.json` is a statically-imported build input (so `next dev` and `tsc` need it); `public/images/page-hero/` is gitignored, like `public/images/fyc/`.

**Verification.** Production builds green on both `main` and this branch. Rendered text, head metadata **and the hero `<img>` src** identical across all eleven hero routes — `/`, `/epk`, `/media`, `/poetry`, `/shows`, `/shop`, `/music`, `/booking`, both FYC campaigns and a release detail page — diffed between local production servers built from each branch. The feature was proved rather than assumed: a simulated per-page override rebuilt with only `/epk` swapped, while `/media` and `/` kept the shared photo. `sc-hygiene` drift: 0 on changed files. Deadcode: 0 in touched files (87 gating / 1 advisory backlog unchanged). Plugin 1.2.0 carries the new group; the field appears in Meg's dashboard only after that upload, and until then every page resolves down the chain to today's photo.

## 2026-09-06 — Phase 3 (discography surface): one WordPress list drives three surfaces; release ROUTES stay in code

**Stage:** 03-build (sprint-11-wp-editability, Phase 3 — final surface)
**Type:** Architecture
**Status:** accepted

**Decisions.**
1. **`src/lib/releases-content.ts` replaces `src/config/discography.ts` and the release data in `src/config/releases.ts`.** The `releases` repeater on WP page 5562 is now the single registry behind the Discography (Home, Music, Press Kit), the Singles list on Music, and each release's detail page — plus the artist streaming profiles and the Music page's own lede and metadata.
2. **ACF stores the release page and shop item as IDs; the site addresses them by slug.** `scripts/fetch-releases.mjs` resolves each id to its slug at build (`/wp/v2/pages/<id>` and `/wp/v2/product/<id>`, both readable unauthenticated) and writes `src/generated/releases.json`. A row pointing at an unresolvable page or product fails the build with a named cause.
3. **Release ROUTE slugs stay in code, in a trimmed `src/config/releases.ts`.** `/music/songs-from-the-sofa` is served from the WP page `songs-from-the-sofa-2` — the maintained page took a suffixed slug when the old duplicate was retired (decisions.md 2026-07-13). Deriving the route from the page slug would change a live URL, which contract §2 forbids. The route table joins to the WP rows on `wpSlug`. This is the per-export reading of §6 again, and the sharpest case of it: a URL is not content.
4. **The Discography/Singles split is derived, and it does not match the field's help text.** A release appears in the Discography *unless it is a single that has its own detail page*; those go in the Singles list. That reproduces the site exactly — "Everything You Are To Me" is a single with no page and leads the Discography, while Breaker Breaker and Ain't Going Back are singles with pages and sit in the Singles list. WordPress's help text says "Albums and EPs go in the Discography; Singles go in the Singles list", which would move "Everything You Are To Me" and change what renders. **Flagged for Levi rather than decided here:** either the help text is corrected to match, or moving that release is taken as a deliberate content change in its own PR.
5. **One behavioural delta, verified rather than assumed.** `discography.ts` hard-coded `pageSlug: "songs-from-the-sofa"` while WordPress points that release at `songs-from-the-sofa-2`, so the cover-resolution slug changes. Both pages return `featured_media: 0`, so the resolver falls through to the shop product image (media 2410) in both cases — the rendered cover is identical. Checked directly at WordPress, not inferred from the HTML diff, because covers resolve in the browser and never appear in the server render.

**Verification.** Production builds green on both `main` and this branch. Rendered text and head metadata **byte-identical** across `/` (3,683 bytes), `/music` (1,621), `/epk` (4,795), a release detail page (3,058), a singles detail page (747) and an FYC campaign (723). Attribute-level checks beyond the text diff: the artist Spotify/Apple/shop links and both `/music/...` detail routes are unchanged on all three discography surfaces; the only raw-HTML difference anywhere is the `songs-from-the-sofa-2` cover slug covered above. `sc-hygiene` drift: 0 on changed files. Deadcode: 0 in touched files; the backlog drops 87 → 86 gating as `discography.ts` goes.

**Phase 3 is complete.** All six surfaces — FYC, EPK, media, poetry, home, discography — now read from WordPress, and the migration script and hardcoded-string extractor have been emptied of every surface they once seeded.

## 2026-09-06 — "Everything You Are To Me" is a single: the Discography/Singles split now follows the field's help text

**Stage:** 03-build (sprint-11-wp-editability, Phase 3 follow-up)
**Type:** Content · Product decision
**Status:** accepted
**supersedes:** the derived split recorded in 2026-09-06 "Phase 3 (discography surface)" §4, which was flagged there for exactly this decision.

**Context.** The release registry's `kind` field promises Meg, in its own help text, that "Albums and EPs go in the Discography; Singles go in the Singles list". The shipped rule was subtler — a single stayed in the Discography if it had no detail page — which is how "Everything You Are To Me" (2026) came to lead the Discography. Levi's call: it is a single, so it belongs with the singles.

**Decision.** The split is now exactly what the field says: `kind` alone decides. Albums and EPs render in the Discography; every single renders in the Singles list. A single no longer needs a detail page to be listed — one without a page renders as a plain row (`.singleStatic`, the same layout without the link's interactive states) rather than a dead link.

**Consequence, deliberate and worth naming.** The Singles list exists only on `/music`. So "Everything You Are To Me" — her newest release — now appears on `/music` and nowhere else; it has left the Discography on Home and on the Press Kit page, where the Discography is the only release listing. If it should stay visible on Home, that needs its own decision: either give it a detail page and surface singles there too, or render a Singles block on Home. Not decided here.

**Verification.** The rendered diff is exactly this change and nothing else: Home and `/epk` lose the "Everything You Are To Me" Discography row; `/music` loses that row and gains a Singles entry (2026 · SINGLE · Everything You Are To Me, unlinked). Head metadata identical on all three routes. The one remaining occurrence of the title on `/epk` is a song in the Sample Set List, unrelated to the registry. `sc-hygiene` drift introduces **zero** findings — `music.module.css` reports 55 on both `main` and this branch (project total 2,488 either way); the eleven surfaced by `--changed-since` are pre-existing, and eight of those are the checker substring-matching "gold"/"teal" inside token names like `var(--mc-accent-gold)`, which is a false positive worth fixing in the checker. Deadcode: 0 in touched files, backlog 87 → 86.

**Also confirmed today:** plugin 1.2.0 is installed — the poetry `buy_url` and the per-page `page_photo` fields are registered and readable over REST, both empty, so every fallback still resolves to today's content.

## 2026-09-06 — Phase 5: parity proved against a rebuilt baseline, and two checkers that could not fail

**Stage:** 03-build (sprint-11-wp-editability, Phase 5)
**Type:** Verification · Tooling
**Status:** accepted

**Context.** Every Phase 3 surface shipped with its own parity diff, but each was scoped to the PR in front of it. Phase 5 asks the whole-site question: after ten merged PRs, does megcmusic.com render what it rendered before Sprint 11 began? Production cannot answer it — production is the *after*. So the baseline was rebuilt: a worktree at `dfbf01e` (the last commit before any Sprint 11 merge) built and served on :3101, `main` built and served on :3102, and both driven by the same browser.

**Method.** `scripts/parity/parity.mjs` captures a full-page screenshot per route per breakpoint from each side and diffs pixels, rendered text, head metadata, and every `href` and `img src`. `scripts/parity/states.mjs` asks the two questions screenshots cannot: does `prefers-reduced-motion: reduce` still deliver the content, and does every Tab stop show a ring. 13 routes × 5 breakpoints = 65 pairs.

**Result.** 37 pairs pixel-identical. Head metadata identical on **65 of 65** pairs. Redirects identical (`/fyc` and `/shadows-of-a-ghost-town`, 308 to the campaign, both builds). Reduced motion preserves content on all six touched routes on both builds. Zero unstyled focus stops. The after tab order is a strict *subsequence* of the before order — three stops removed, none added, none reordered. `sc-hygiene` drift: **0 findings added by the sprint and 0 removed** (119 pre-existing on both sides); the sprint's entire CSS delta across ten PRs is eight lines. Deadcode: 92 → 87. The `after` build regenerated every WP snapshot from live WordPress and they byte-match what is committed, so the served build is what production serves.

**The 28 differing pairs, each accounted for.**
1. *15 pairs — `/`, `/music`, `/epk` at every breakpoint.* The "Everything You Are To Me" Discography row, removed by the decision logged above. Word-level diff: the only-**after** set is empty on all three routes; only-before is exactly that row's words and its three links. Reviewed visually at 1440 — `/music` shows the title moving into Singles as an unlinked `.singleStatic` row with the same rhythm and divider.
2. *5 pairs — `/fyc/shadows-of-a-ghost-town`.* Layout, text and metadata identical; the lyric sheets changed file (`lyric-01.png` → `lyric-4350-01.png`) **and resolution, 1024×1024 → 1400×1400**, in the Phase 3 FYC migration. Page-id-scoped names were the point; the resolution change was not. See the finding below.
3. *8 pairs — `/shop`, `/megs-playbook`, `/music/shadows-of-a-ghost-town` @390.* Harness and live-data noise, proven by pointing both origins at the **same** server: `/megs-playbook` differs from itself in text and height (its panels arrive from an API whenever they arrive), `/shop` differs from itself by 80–100 px, and the 37,523 px on `/music/shadows-of-a-ghost-town` @390 reproduces exactly against itself while the before/after re-run returns 0. The sprint touched no playbook file.

**Finding, not fixed here — FYC lyric-sheet weight.** The eleven lyric sheets went from 532 KB to 924 KB each; `/fyc/shadows-of-a-ghost-town` carries 6.2 MB → 11 MB of them. This is already live (production serves the 1400 px files; the old names 404). They are below the fold and lazy-loaded, so LCP is untouched, but a press-facing page tripling toward 11 MB of lyric images is worth a decision: keep the sharper originals, or have the fetcher request a sized derivative. Levi's call — not taken here, because reverting is itself a change.

**Finding, not fixed here — Singles list order.** The Singles list on `/music` now reads 2026, 2023, 2024 beside a newest-first Discography. Neither list is sorted in code: both follow the row order of Meg's release registry, which happens to be newest-first for the albums and entry-order for the singles. That is arguably the right rule — the order she puts them in is the order they appear — but it is invisible unless stated, so it belongs in her Phase 6 guide.

**Two checkers that could not fail, both found and fixed.** The parity harness first passed `page.evaluate` a *string*; Playwright evaluates a string as an expression, so `"() => …"` returned the function object, which serialises to `undefined`. Both sides returned `undefined`, compared equal, and the run reported `text=true meta=true refs=true` on a page whose HTML demonstrably differed. It was caught only because the pixel height disagreed with the verdict. Probes are now real functions and `capture()` throws when one returns nothing. Separately, the focus audit read only `document.activeElement` and flagged four `/epk` press links as unstyled; those links use the stretched-link pattern, setting `outline: none` on the `<a>` and drawing the ring on the card via `:has(a:focus-visible)`. The audit now walks four ancestors. Both traps are written into `scripts/parity/README.md`, because the next person to build a probe will otherwise meet them in the same order.

**Also corrected.** The `sc-hygiene` false positive flagged in the entry above is fixed upstream (studio-memory PR #243): `raw-color` matched named colors with `\b[a-z]{3,20}\b`, and a hyphen is a word boundary, so every reference to a hue-named token read as raw drift. A second bug in the same file walked `.claude/worktrees`, a second checkout of the same repo, counting every file twice. The project total quoted in the previous entry (2,488) was inflated by both; the real number is 119, of which the sprint added zero. The false-positive count was 390, not the eight visible in one file.

## 2026-09-06 — Sprint 11 closed: the ~3-minute promise is measured, not assumed

**Stage:** 03-build (sprint-11-wp-editability, Phase 6)
**Type:** Close-out · Verification
**Status:** accepted

**The promise, measured.** The contract's headline was that Meg edits in WordPress and the site follows within about three minutes. That number was an intention until today. It is now data: the WordPress plugin's `repository_dispatch` has fired two real production deploys, **138s and 154s** end to end, and the nightly self-heal has run once at 104s. Her guide says "about two and a half minutes" and section 6 tells her to wait three before worrying — both sit above the measured maximum.

**A correction to my own reporting.** I first said the dispatch had never fired, having scoped `gh run list` across all workflows where 26 pull-request runs crowded it out. Scoped to Production Deploy, `repository_dispatch/success` appears twice and `schedule/success` once. The chain was proven before I looked; the check was wrong, not the pipeline. Worth stating because the opposite conclusion would have sent Levi to debug working plumbing.

**Meg's guide** ships as `docs/meg-editing-guide.pdf`, source `docs/meg-editing-guide.html` beside it so it can be re-rendered when fields change. It covers the five-step edit loop, a page-by-page table of which dashboard page controls which part of the site, the three shared fields (bio and pull quote, release list, site photo) whose edits reach several pages at once, what deliberately is *not* a field (shows, products, galleries, set list, and the design itself), and a four-step "if it doesn't show up" list ending in "tell Levi — nothing you can do in the dashboard breaks the site." The contract's optional dashboard-visible note was **not** built: it would mean a plugin change touching the wp-admin UI, which is more risk than "if trivially possible" invites.

**Left open on purpose.** Three items are surfaced rather than decided, because each is Levi's call and none blocks the sprint closing: whether "Everything You Are To Me" should return to Home now that the Singles list exists only on `/music`; whether the FYC lyric sheets keep their 1400 px originals (11 MB on that page) or move to sized derivatives — the download and re-upload path is documented, replacing the files in `wp-content/uploads/2025/07/` under their existing names, since `public/images/fyc/` is regenerated every build; and the `PIPELINE_APP_PASSWORD` secret whose absence fails the unrelated Show pipeline workflow on every scheduled run, already logged 2026-08-13 but now failing daily and worth either creating or disabling, because a workflow that is always red teaches people to ignore red.

**Sprint pointer cleared** in `WORKSPACE.md`; the contract carries a dated completion section; two learnings appended to `LEARNINGS.md`, both about checkers that could not fail.

## 2026-09-06 — Singles reach Home, and a detail page becomes something Meg can create

**Stage:** 03-build (post-Sprint-11 follow-up)
**Type:** Product · Architecture
**Status:** accepted
**resolves:** the consequence flagged in 2026-09-06 "Everything You Are To Me is a single" — that her newest release appeared on `/music` and nowhere else.

**Levi's call:** detail page *and* surface singles. Both halves shipped, but the first half turned out to be the more important one.

**A detail page was not hers to create.** `routeFor` only returned a route when a hardcoded `RELEASE_ROUTES` row matched the release's WP page slug. So even after Meg created a WordPress page and pointed the registry row at it, the release stayed unlinked until someone edited `src/config/releases.ts` and deployed. That is precisely the dependency this sprint existed to remove, sitting inside the sprint's own work.

**Now the route derives** from the page slug she points the row at: set "Its page on this dashboard" and the release is live at `/music/<that page's slug>` on the next build, with no code change. `RELEASE_ROUTES` shrank from five rows to one and changed meaning — it is an override list, not the route table, and it holds only `songs-from-the-sofa` → `songs-from-the-sofa-2`, the single release whose public URL stopped matching its page slug in 2026-07-13. **All five existing detail URLs are unchanged**, verified against the derived set rather than assumed.

**Singles now render on Home** as well as `/music`, from one shared `Singles` component. Its list CSS moved verbatim out of `music.module.css`; only the section chrome differs, because the two hosts are genuinely different — Home's sits on the opaque site ground directly under the Discography it completes, `/music`'s stays transparent over the hero at that page's own rhythm.

**Verification.** `/music`'s rendered text is byte-identical to production (1,443 characters both), and its computed section padding, background, inner max-width and gap match production at 390, 768 and 1440. That last check earned its place: the first cut of the shared module dropped `music.module.css`'s 768px override and quietly served 24px of horizontal padding where production serves 48px. The text diff could not see it and the class-name diff could not see it — only reading computed styles at each breakpoint did.

**Still Meg's to do.** No WordPress page exists for "Everything You Are To Me" and no shop product, so it renders on Home and `/music` as a plain row today. The moment she creates the page and points the row at it, it becomes a link on both — which is the whole point.

## 2026-09-06 — The show pipeline authenticates with OAuth, not an app password

**Stage:** ops
**Type:** Infrastructure · Security
**Status:** accepted
**supersedes:** the app-password auth in the 2026-07-02 show-pipeline decision.

**Context.** The show pipeline has never run successfully — 0 of 288 runs — because its four GitHub secrets were never created (logged 2026-08-13). Creating them stalled on the first one: Google returned "There was an error generating your app password" for the pipeline mailbox. That is not a transient failure to retry around. Google is retiring app passwords, refuses to issue them under Advanced Protection, and generally requires a phone or authenticator second factor rather than a passkey alone. Chasing the app password would have bought a credential Google is actively deprecating.

**Decision.** Both IMAP and SMTP now authenticate with XOAUTH2 against a long-lived refresh token, the same mechanism the outreach engine already uses. `PIPELINE_APP_PASSWORD` is replaced by `PIPELINE_CLIENT_ID`, `PIPELINE_CLIENT_SECRET` and `PIPELINE_REFRESH_TOKEN`.

**It is a smaller change than it sounds**, which is why it was the right call rather than a rewrite: `imapflow` takes `auth: { user, accessToken }` and issues `AUTHENTICATE XOAUTH2`, and `nodemailer` takes `auth: { type: "OAuth2", user, accessToken }` and returns a static token without starting its own refresh loop. Both were verified in the installed sources rather than assumed. No new dependency — the token exchange is a `fetch` on Node 22. The pipeline's isolated `package.json` is untouched.

**One token helper serves both**, cached until a minute before expiry, rather than letting nodemailer keep a second refresh loop: one code path to reason about, and one place where a revoked grant surfaces. A failed refresh is fatal and names the likely cause, because `invalid_grant` almost always means the consent screen is still in Testing — and a silent retry loop would hide exactly that.

**The scope is `https://mail.google.com/`.** Gmail's narrower scopes (`gmail.modify`, `gmail.send`) are API-only; IMAP and SMTP reject them, and the rejection reads as a bad credential rather than a bad scope. Worth writing down because the wrong scope is the most plausible way to get this wrong twice.

**`scripts/show-pipeline/oauth-setup.mjs`** mints the token: it writes to `.env.local` and never prints the secret, verifies the token refreshes before claiming success, reports which mailbox the grant belongs to, and warns outright if that mailbox is Meg's personal address — because the pipeline moves every message it sees out of INBOX, so pointing it at a human inbox empties that inbox on the first non-dry run.

**No Google Cloud billing is required.** The console prompted for a card via the "Try Google Cloud for free" trial; that flow is optional. Project creation is free and the Gmail API is quota-limited rather than billed.

**Corrected the same day:** I first said to reuse the outreach project (number 1034901181428). That project lives in Meg's *personal* Google account, so it is invisible from the shows account and reaching it means signing in as her. The pipeline gets **its own project, created in the shows account** — which is the better arrangement anyway: one consent screen and one client serving both the outreach engine and the pipeline would mean revoking or re-minting either one touches both. Separate projects keep the bot's credentials isolated from hers.

**One consequence worth stating.** `https://mail.google.com/` is a *restricted* scope, so a published app Google has not verified shows an "unverified app" interstitial at consent and is capped at 100 users. Both are acceptable here — one mailbox, and the warning clears with Advanced → Go to (unsafe). Verification is only worth pursuing if this ever serves people outside the studio. Publishing while unverified still lifts the 7-day refresh-token expiry, which is the reason to publish at all.

**Still blocked on a human step:** publishing the OAuth consent screen and completing one browser consent grant. Both are Levi's — the first is a Google Cloud setting, the second needs a signed-in browser.

## 2026-09-06 — Correction: the dead Gmail grant was a revoked token, not a Testing-status consent screen

**Stage:** ops
**Type:** Correction · Verification
**Status:** accepted
**corrects:** the cause asserted in the two entries above, and in `scripts/show-pipeline/pipeline.mjs` and `_config/ops/show-pipeline.md` as first written today.

**What I asserted, and why it was wrong.** The outreach `GMAIL_REFRESH_TOKEN` failed with `invalid_grant`, and I attributed it to studio learning #70 — a Testing-status consent screen capping refresh tokens at ~7 days — and wrote that cause into the pipeline's error hint and the ops doc. Levi opened the console: the `megcmusic-outreach` app is **In production**, External, Gmail API enabled, 30 requests and 0 errors. The trap I named did not apply.

**What it actually is.** Three token requests separate the possibilities: a valid client with a deliberately bogus refresh token returns `invalid_grant` (400); a bogus client with the real refresh token returns `invalid_client` (401); the real pair returns `invalid_grant`. So the client id and secret are intact and only the grant is dead. A live grant is revoked by a Google account **password change or a 2-Step Verification change** — both revoke Gmail-scoped refresh tokens — by a manual revoke at myaccount.google.com/permissions, or by six months of disuse. Meg's 2SV was being changed that same day while chasing the app password that started all of this.

**Consequence for the design, not just the diagnosis.** Publishing the consent screen removes the 7-day cap; it does not make a grant permanent. Any unattended Gmail integration here should expect re-minting after a credential change on the mailbox rather than treating it as an incident, and the error path should say so. `pipeline.mjs` now names the real causes in the order they have actually occurred, and states that `invalid_grant` means the credentials are fine and only the grant needs re-minting.

**Reversing the project decision, again, on better facts.** The pipeline will use the existing `megcmusic-outreach` project rather than a new one in the shows account: it is already published and reachable, which is what the earlier reasoning did not know. It gets **its own OAuth client** inside that project. Grants are per user *per client*, so two clients means rotating or deleting one never breaks the other — the coupling actually worth avoiding. A shared project costs nothing; a shared client would.

**Both tokens now need minting** — the outreach one (Meg's mailbox, existing client) and the pipeline one (shows mailbox, new client). Each needs one browser consent grant.
## 2026-09-07 — The show pipeline accepts both of Meg's addresses

**Stage:** ops
**Type:** Access control
**Status:** accepted

**Context.** The pipeline's first live test failed as `ignored-sender`. The email was well-formed; it came from `meghancave@yahoo.com`, and the allowlist held only `meghanclarisse@gmail.com` — the address the design and her intro email both name.

**Decision.** `ALLOWED_SENDERS` now holds both. Levi's call, and the right one: she reaches for whichever account is open on her phone, and a pipeline that silently drops half her mail is worse than one that accepts two senders. The failure mode of the narrow list is invisible to her — the email simply never becomes a show — which is the kind of quiet failure that gets a tool abandoned rather than reported.

**Kept in three places deliberately.** The workflow's `ALLOWED_SENDERS`, the module's fallback default, and Meg's intro email now all name both addresses. The fallback matters because a missing env var would otherwise silently narrow the allowlist back to one address on a local or ad-hoc run.

**The security position is unchanged and worth restating.** This `From` allowlist is the only authentication on a path that writes to WordPress, and `From` headers are trivially spoofable. Events are created as drafts and need a YES reply to publish, but that reply is checked the same way. Adding a second provider does not materially change the exposure — the exposure was already "anyone who can forge a From header can create and publish a show". Accepted, as before, because the blast radius is a bogus event on a shows page that Meg reads. If that ever stops being true, the fix is a shared secret in the body, not a longer allowlist.

**Verified** by exercising the module's own parsing: both addresses match, matching is case-insensitive on the incoming header, a stray space after the comma is tolerated, and an unknown sender is still rejected.

## 2026-09-09 — Sprint 12 Phase A: Meg's video list outranks the channel feed, and the Videos page sorts beside Media

**Stage:** 03-build (sprint-12-findability-and-blocks, Phase A)
**Type:** Architecture · UX / findability
**Status:** accepted — supersedes decision 3 of the 2026-09-06 "Phase 3 (media surface)" entry ("the merge order in `src/lib/api/youtube.ts` is unchanged")
**supersedes:** 2026-09-06 Phase 3 (media surface), decision 3 only

**Context.** Meg reported that videos she adds to her Videos page do not show on the site. Sprint 11 had moved the featured video and her curated list into ACF fields on WP page 5560, with help text promising "The playlist order on Home and Media". Diagnosis (`stages/03-build/sprint-12-findability-and-blocks/output/phase-a-diagnosis.md`) tested five hypotheses against live reads on 2026-09-09 and confirmed one cause: `getVideos()` merged featured → channel RSS (up to 15 newest uploads) → her list → extras, and `VideosGallery` renders the active tile plus `.slice(0, 4)`. Production `/media` and `/` rendered her featured video and the channel's four newest uploads; none of the eight other ids in her nine-entry list appeared. The wrong-page hypothesis was ruled out (her 2026-09-08 edits to Home's Recognition list and the FYC video repeater both reached production). The browser-side reconcile was ruled out as a cause (it fetches fine and caches her nine ids, but appends them after the fifteen RSS ids). Observed separately in wp-admin as Levi: 39 pages over two screens, Home and Subscribe listed as "(no title)", "Videos" the last row of screen two, nineteen rows below "Media".

**Decisions.**
1. **The merge honors the field's help text:** featured → her list in her order → channel newest uploads → cross-channel extras, deduped. Implemented as a pure `mergeVideoIds()` in `src/lib/video-merge.ts` with the repo's first unit tests (`npm test`, node:test via tsx, run on every PR by `unit-tests.yml`). The five-tile cap is unchanged — changing it is a design decision and Levi's call.
2. **Three page titles written over REST, slugs untouched:** page 4 "" → "Home", page 6073 "" → "Subscribe", page 5560 "Videos" → "Media — Videos", so the Videos page sorts directly under Media in her list and no row reads "(no title)". Done through the new `wp-ops.yml` workflow (`set-titles`, run 34373678376); slugs verified unchanged after the write (`home`, `subscribe`, `videos`). Page 10 stays "Media" / `media`. The old theme's nav menu keeps its own stored label "Videos", so nothing public changed.
3. **The field move onto page 10 and the dashboard note are not taken.** Neither is warranted by the confirmed cause, and both open the plugin re-upload human gate.
4. **Authenticated WP reads and writes run from GitHub Actions** (`.github/workflows/wp-ops.yml`, `scripts/wp-ops/wp-ops.mjs`, PR #107) — the contract's write-path option 1. Writes need `confirm=write`; trashing never passes `force`; every op uploads its JSON as an artifact. The application password stays where it was: in Actions secrets only.

**Rationale.** The help text was the contract with Meg; the code, not the text, was wrong. Putting her list ahead of the channel makes the field mean what it says with no design change and no plugin change. The renames fix an observed defect at zero risk: nothing in the site reads those pages' titles (grepped `src/lib/*-content.ts` and the fetcher — they read ACF and slugs only), and the slug invariant was checked, not assumed.

**Alternatives considered.** (1) Move the video fields onto page 10 so there is one page — rejected: the split was not the cause, and it costs a plugin re-upload, a fetcher change, a client fetch change and a full parity proof for a findability gain the rename already delivers. (2) Make the browser reconcile also honor her list order — deferred: the build fires on her save anyway (~2.5 min measured), and the reconcile cannot distinguish RSS ids from list ids in the server list without a shape change; noted as a follow-up, not done. (3) Raise the five-tile cap so her whole list shows — not mine to decide; surfaced to Levi.

**Verification.** Parity harness on `/` and `/media` at 390/768/1024/1440/1920 after a zero-difference noise floor (`output/phase-a-parity/`): the rendered text diff is exactly the four playlist titles, the image diff exactly the four thumbnails, every link identical, head metadata identical; the page-height delta (−24/−25 px) equals the Videos section's own height delta on all ten pairs, because the new four titles wrap one line shorter. Reviewed in `output/phase-a-parity/README.md`. Title write and one `repository_dispatch` production deploy (run 34373707153) succeeded.

**Consequences.** Easier: what Meg orders is what a visitor sees; her page list reads cleanly; future authenticated WP operations have a recorded, dry-run-by-default path. Harder: the channel's newest upload no longer surfaces by itself when her list is four or more long — the list is now the editorial control, which is the point; the guide says so.

**Still open (A.2).** The save-to-live proof with a real entry in her list is Levi's to run (contract §3 A.2, runner: Levi): `output/phase-a-save-and-check.md` holds the steps and the fields to fill.

## 2026-09-09 — Outreach: `cc_email` is persisted on insert, and sends are MX-checked before Gmail

**Stage:** 03-build (outreach, Phase 2 operations)
**Type:** Bug fix · Deliverability
**Status:** accepted

**Context.** Two defects surfaced during the 2026-09-09 weekly outreach runs. First, `POST /api/outreach/prospects` declares `cc_email` on its `IncomingProspect` type and documents it in the weekly run prompt, but never copies it into the insert payload, so every second booking contact was silently dropped. Only one row in `prospects` carries a `cc_email` (Lost Lake Lounge, created 2026-07-12, predating the bulk route); every prospect added since has lost it. Lost Lake's own booking page asks that mail reach both `haylee@` and `jackson@`, so the omission means the run quietly disobeys a venue's stated instructions while the prompt claims it honours them. Second, three of roughly eighteen outreach sends have bounced (Jives Coffee Lounge, Swallow Hill, Stargazers Theatre) — around 17%, which is high enough to matter for a personal Gmail's sending reputation.

**Decisions.**
1. **`cc_email` is written on insert** (`src/app/api/outreach/prospects/route.ts`), passed through `asCleanString` like every other optional field. The send route already reads `prospect.cc_email` and CCs it on every message in the thread, so no change was needed there.
2. **A pre-send MX check guards the send route** (`src/lib/outreach/deliverability.ts`, called from `send/route.ts` before `sendEmail`). It resolves MX, falls back to A/AAAA as an RFC 5321 implicit mail exchanger, and returns 409 with a stated reason when a domain has neither. It **fails open** on any non-fatal resolver error (timeout, SERVFAIL): blocking a legitimate send because DNS hiccuped is worse than the bounce it prevents.
3. **No SMTP `RCPT TO` probe.** Rejected deliberately — see Rationale.
4. **`scripts/check-deliverability.mjs` is kept as a manual spot-check only**, with a header saying so. It cannot run from the agent sandbox, where outbound DNS is refused for every domain including `google.com`, so there it marks every address dead.

**Rationale.** The MX check catches exactly one of the three observed bounces: `jivescoffeelounge.com` published no MX records at all. It cannot catch the other two — Swallow Hill returned `550 5.2.1 DisabledUser` and Stargazers a Microsoft 365 "address not found", both on domains with healthy MX. Catching a dead mailbox on a live domain needs an SMTP `RCPT TO` probe, which Google and Microsoft variously block, rate-limit, or answer with a catch-all accept, and which reads as address harvesting from the receiving end. That trades more sending reputation than it protects, so the guard stays a cheap filter rather than a guarantee, and bounce classification in the weekly run's Step 1 remains the real backstop. This is recorded so the 1-of-3 hit rate is not mistaken later for a solved problem.

**Verification.** `npx tsc --noEmit` clean (excluding pre-existing stale `.next/**/validator.ts` artifacts unrelated to this change). The MX logic could not be exercised in the sandbox for the reason in decision 4; it needs a live check against a known-good and a known-dead domain after deploy.

**Consequences.** Easier: venues that ask for two recipients now get two; dead domains are refused before they cost a bounce, with the reason surfaced in the run's Step 6 report. Harder: the send route now makes a DNS call per send, and a misconfigured-but-live domain could in principle be refused — mitigated by failing open on everything except a definitive `ENOTFOUND`/`ENODATA`/`NXDOMAIN`.

**Still open.** Post-deploy verification of the MX path against a live domain pair. The existing `prospects` rows that lost their `cc_email` are not backfilled; only Lost Lake is known to need one and it already has it.

## 2026-09-10 — Sprint 12 Phase A follow-up: the gallery shows Meg's whole list, and the channel feed becomes a fallback

**Stage:** 03-build (sprint-12-findability-and-blocks, Phase A)
**Type:** UX / design tradeoff · Architecture
**Status:** accepted — amends decision 1 of the 2026-09-09 Phase A entry (the five-tile cap, left there as Levi's call)
**amends:** 2026-09-09 Sprint 12 Phase A, decision 1

**Context.** The 2026-09-09 fix put Meg's list ahead of the channel feed but kept the gallery's five-tile cap, surfacing the cap as a design decision. Levi answered on 2026-09-10: "show her whole list."

**Decisions.**
1. **Every video in her list renders**, in her order, after the featured tile — `VideosGallery` no longer slices the playlist.
2. **The channel's newest uploads are a fallback, not a filler:** `mergeVideoIds()` appends them only when her curated list is empty. With the cap gone, appending the feed would have shown up to fifteen videos she did not pick after the ones she did, which contradicts the field's promise that her list is the playlist. Cross-channel extras (a studio-maintained list, empty today) still come last.
3. **The guide row says so:** "every video in your Video list appears beside it, in your order — the list is the site's playlist, so what you leave out stays off."

**Verification.** Parity on `/` and `/media` at five widths (`output/phase-a-whole-list-parity/`): purely additive — four titles and four thumbnails added, nothing removed, links and metadata identical, page taller by the four rail items. Unit tests updated (five, green).

**Consequence surfaced, not decided.** At 768 px and up the rail is now taller than the player; on `/media` @1440 the tiles run about 700 px below it. Two refinements are possible — a rail that scrolls within the player's height, or extra tiles wrapping beneath the player — both design changes for Levi.

**Alternatives considered.** (1) Keep appending the channel feed after her list — rejected: it would surface videos she did not choose, now that nothing caps the rail. (2) Cap the rail at her list length but scroll it — not taken without a design decision; noted above.

## 2026-09-10 — Sprint 12 Phase B: Meg's page list holds only pages the business uses; the classification rule and the protected set

**Stage:** 03-build (sprint-12-findability-and-blocks, Phase B)
**Type:** Product / scope · Process
**Status:** accepted

**Context.** Meg's WordPress page list carried 39 pages (35 published, 4 drafts) for a site that renders 19 of them; the rest were pre-rebuild leftovers, WooCommerce and Event Tickets system pages, and a few pages the site still links to. The contract asked for a four-class rule, evidence per page, a one-line gate from Levi by id, trash only (never `force`), and re-verification.

**Decisions.**
1. **Classification rule (`output/phase-b-page-classification.md`).** *Tracked-live*: in the plugin's tracked list and rendered. *Tracked-dormant*: tracked, not in nav (4566, left alone). *Protected*: not tracked but live-critical, membership only from a system read — `page_on_front`, `wc/v3/settings/advanced` page ids, wp-admin post-state labels for Event Tickets and the privacy page, a live-site link, or a tracked page's field. *Orphan candidate*: passes all five tests (not linked from the live site, not a redirect target, not referenced by a tracked field, not in a WP menu, no known inbound link); failing any test makes a page *ambiguous*, which is surfaced, never resolved by inclusion.
2. **The protected set:** 1848 cart, 1849 checkout, 1850 my-account (WooCommerce); 3547 tickets-checkout, 3548 tickets-order (Event Tickets); 3 privacy-policy (draft, WP's designated privacy page); 5134 and 5339 (review pages the live `/epk`, `/music/shadows-of-a-ghost-town` and `/music/kindred-spirits` link to — two of the contract's ten "candidates" turned out to be in use).
3. **Trashed, on Levi's explicit yes by id:** first batch (2026-09-09) 3782, 4386, 2936, 1842, 1851; second batch (2026-09-10, after he resolved the six ambiguous pages) 47, 2946, 3750, 5590, 6060, 6073. The four nav-menu items for About, Band and Connect were removed first, with Photos and Videos reparented to top level so the old theme's menu lost nothing it still needed. All via `wp-ops.yml`, dry-run before every write; runs recorded in `output/phase-b-trashed.md`. 35 published pages → 27.
4. **Re-verification (`output/phase-b-parity/README.md`):** 65 route/breakpoint pairs, before vs after, every difference inside the noise floor's classes; metadata identical on 65 of 65; redirect suite unchanged; checkout, tickets checkout and cart load in a real browser. Two manual production deploys, because untracked pages fire no dispatch.

**Rationale.** "Untracked" is not "orphaned": the store's checkout and two review pages the site links to were on the candidate list, which is why membership of the protected class had to come from reads, not from the plugin's list. Trash rather than delete keeps every move reversible from wp-admin.

**Alternatives considered.** (1) Trash from the candidate list as written — rejected: it would have removed the pages `/epk` links to. (2) Leave the menu items and trash the pages — rejected: WP menu items pointing at trashed pages render as dead links in the old theme. (3) Delete past Trash — never on the table.

**Consequences.** Easier: 27 pages, each of them something Meg edits, a system page, or a page the site links to. Harder: WP's 30-day trash purge runs on this install's unreliable cron (2026-08-27 learnings), so restore-if-wanted has no fixed deadline; `admin.megcmusic.com/subscribe/` and `/mail` are gone — Levi confirmed nothing points at them, and the site's own newsletter section is on Home.

## 2026-09-10 — SUPERSEDES Sprint 11 decision 1.4 for Home only: Meg gets one flexible content zone on Home (Sprint 12 Phase C, Option 2)

**Stage:** 03-build (sprint-12-findability-and-blocks, Phase C → next sprint)
**Type:** Product / scope · Architecture
**Status:** accepted — Levi, 2026-09-10: "go with option 2"
**supersedes:** 2026-08-29 Sprint 11 kickoff, decision 4 ("Edit existing surfaces only… no generic page-builder template") — **for the Home page only**; it stays in force for every other surface

**Context.** Sprint 11 made every existing word and photo editable but left *which sections a page has* a studio task. Sprint 12 Phase C (`output/phase-c-blocks-recommendation.md`) weighed three ways to give Meg blocks. The install runs Secure Custom Fields 6.9.5, which ships Flexible Content, so no purchase is needed. The one recurring need with evidence is a timely announcement on Home — awards, a release, a tour date — which today gets pushed into the Recognition list.

**Decision.** Build **Option 2**: one SCF Flexible Content zone on Home with three hand-built block types — announcement, pull quote, video embed — behind a Phase-0-style audit Levi approves before any field is drawn (`output/phase-c-home-blocks-audit.md`). Release pages, Media, EPK and every other surface keep decision 1.4: fixed fields, new sections are a studio task.

**Rationale.** It answers the only need with evidence, stays inside the token system (every block is a designed component), keeps the guide's "nothing you type can break how the site looks" true, and costs one plugin re-upload and about four PRs. A page builder was rejected outright; the wider Option 1 waits for evidence that the Home zone is used.

**Consequences.** Easier: Meg can put an announcement on Home without a studio ticket. Harder: one more plugin re-upload through the wp-admin gate; three components to build to Gate-3 standard (five states, reduced motion, a11y spec); `home-content.ts` gains an optional `blocks` array (extend, never swap — learning #60); the parity baseline is Home with an empty zone rendering byte-identically to today.

**Alternatives considered.** Option 1 (Home + release-page zones, five block types) — deferred until the Home zone has carried a real announcement. Option 3 (Elementor/WPBakery) — rejected: breaks parity, token control, the guide's promise and the Bluehost plugin-outage history.

## 2026-09-10 — Sprint 13 kickoff: Home content blocks — the audit approved, the zone after Instagram, three block types

**Stage:** 03-build (sprint-13-home-blocks)
**Type:** Product · Architecture · Process
**Status:** accepted — Levi, 2026-09-10: "after instagram, file sprint 13"; logged at kickoff per the contract's §1. Do not reopen.
**builds on:** 2026-09-10 "SUPERSEDES Sprint 11 decision 1.4 for Home only"

**Context.** Sprint 12 Phase C's audit (`stages/03-build/sprint-12-findability-and-blocks/output/phase-c-home-blocks-audit.md`) listed every Home section with a stays-fixed or becomes-a-block verdict, three block types with their fields, per-layer changes and a five-PR plan, and left one question to Levi: where the zone sits.

**Decisions (from the contract §1).** (1) One SCF Flexible Content zone `home_blocks` on Home, in a "Blocks" tab of the existing Home field group; no other page. (2) Slot: after Instagram, before the EPK teaser. (3) Exactly three block types with the audit's fields: `announcement`, `pull_quote`, `video`. (4) Empty state: a block missing its required field renders nothing, an unknown layout renders nothing and is logged, an empty zone leaves Home byte-identical. (5) Every block derives from an existing component, tokens only, `sc-a11y-spec` before build.

**Consequences.** Easier: one plugin re-upload (the only human gate), the fetcher untouched, the reader extended not swapped, Home's parity baseline is "identical until she adds a block". Harder: Sprint 12's close-out (Levi's two runs) is still open while Sprint 13 holds the pointer; the `pull_quote` extraction must prove `LinerNotes` parity on its own before the block reuses it.

## 2026-09-10 — Sprint 12 Phase A follow-up: the playlist scrolls within the player's height

**Stage:** 03-build (sprint-12-findability-and-blocks, Phase A)
**Type:** UX / design tradeoff
**Status:** accepted — Levi, 2026-09-10: "scroll with player height"
**amends:** the consequence surfaced in the 2026-09-10 "gallery shows Meg's whole list" entry

**Decision.** At 768 px and up, `Videos.module.css` lays the gallery out as a grid whose row height is the player's 16:9; the rail is `height: 0; min-height: 100%` so it fills that height and the playlist scrolls inside it (`overflow-y: auto`, thin scrollbar coloured from the gold accent token, the existing gold hairlines as the affordance). Below 768 px the list stays full-length under the player. Guide row notes that the list scrolls.

**Rationale.** Her whole list stays reachable, the section's height is the player's again, and no new token or component was needed.

**Verification.** `output/phase-a-rail-scroll-parity/README.md`: text, metadata and refs identical on 10 of 10 pairs; section Δ equals page Δ everywhere; the Home below-region residue traced to Chromium's 16,384 px capture ceiling, with a section map proving a uniform shift.

**Surfaced, not decided.** At 768 px the player is 146 px tall, so the rail shows one tile at a time. If that reads too tight: a narrower rail at 768–1023, or stacking the list beneath the player at that width. Levi's call.

## 2026-09-10 — Sprint 13 Phase 0: the Blocks zone exists and renders nothing — field design, parser rules, and the parity baseline

**Stage:** 03-build (sprint-13-home-blocks, Phase 0)
**Type:** Architecture · Process
**Status:** accepted — builds on the 2026-09-10 Sprint 13 kickoff entry

**Decisions.**
1. **Field design** (`output/phase-0-field-design.md`): a "Blocks" tab at the end of the Home field group with `home_blocks` (Flexible Content, button "Add a block") and three layouts — `announcement` (eyebrow, headline*, body, link_label, link_url), `pull_quote` (quote*, attribution), `video` (youtube_url*, caption) — help text written for Meg, required fields marked in the label. Plugin 1.3.0; JSON only, no hooks.
2. **Parser rules** (`src/lib/home-blocks.ts`, unit-tested): a block missing its required field is dropped; a link needs both label and address or is no link; an unknown layout is dropped and logged by row at build; `false` or a missing key is `[]`. The YouTube link goes through the one shared parser.
3. **Reader shape:** `HOME_CONTENT.blocks: HomeBlock[]` — a superset of the Home shape, never a swap; every existing field unchanged.
4. **Mount:** `<HomeBlocks />` after `<Instagram />`, before the press-kit teaser wrapper; returns `null` while the zone is empty. The three block components are stubs that render nothing until their phases.
5. **Parity baseline recorded as what it is** (`output/phase-0-parity/README.md`): text, metadata and links identical at five widths, pixels within the floor; the HTML document differs by 44 lines, all React `useId` values shifted one tree position (and the payload carrying them) because a node was added before the mailing-list form. Not bytes; everything rendered, read or linked.

**Human gate.** The plugin re-upload (`output/phase-0-gate.md`) is Levi's; the session verifies `home_blocks: false` on page 4 afterwards. Phases 1–3 do not verify at the destination before it clears.

**Alternatives considered.** Mounting the zone only once a block exists (no node, byte-identical HTML) — rejected: the mount point is the design decision, and hiding it would make the first block's PR the one that moves ids anyway. A `key`-stable id for the form — rejected: it would change `Newsletter` to preserve a property (byte identity) nothing depends on.

## 2026-09-10 — Sprint 13 Phase 1: the announcement block — the pull-quote panel carrying a headline, the site's text link, and a parity proof by local injection rather than a live test block

**Stage:** 03-build (sprint-13-home-blocks, Phase 1)
**Type:** UX / design tradeoff · Process
**Status:** accepted — builds on the 2026-09-10 Sprint 13 Phase 0 entry

**Context.** Phase 1 builds the first of the three block types Meg can add to Home's Blocks zone. The contract asks for design from existing parts (the ★★★ label, the pull-quote paragraph, the existing text-link pattern), five states on the link, a reduced-motion path, the screen-reader spec before the build, and a region proof that the block is the only thing that changes. It also names how the test block reaches the after build: saved on live page 4 through a new `wp-ops` `set-acf` op.

**Decisions.**
1. **Design source.** The announcement is `LinerNotes`' pull-quote panel (`--mc-bg-quote`, 3 px `--mc-accent-pink` left rule, `--mc-radius-quote` bottom-right corner, the same padding) carrying an eyebrow in the section label's voice (`--mc-font-ui`, `--mc-text-detail`, uppercase, `--mc-teal-light`), a display headline (`--mc-text-lead`, `--mc-text-title` from 768) and body at `--mc-text-prose` in `--mc-text-liner`. No new token; nothing outside the existing scale.
2. **The link.** The Videos rail's channel-link pattern verbatim: pill hit area with `--mc-touch-target` min-height, teal, brighten-and-nudge on hover and active under `(hover: hover)`, the 2 px `--mc-teal-light` ring at 3 px offset on `:focus-visible`, transition and nudge removed under reduced motion. A link exists only when Meg gives both a label and an address (parser rule from Phase 0). An address on any host but megcmusic.com opens in a new tab with `rel="noopener noreferrer"`, a visually-hidden ", opens in a new tab" and the arrow icon; a path or our own host does none of that. Disabled is not a state the block can have.
3. **Screen-reader spec at the canonical path.** `_config/design-system/a11y-spec.md` (the `sc-a11y-spec` artifact), with `output/phase-1-a11y-spec.md` as a pointer to it rather than a copy (learning #35). The zone is a named region ("What's New", stars hidden); each block an `article` labelled by its own `h3`.
4. **Parity by local injection, not a live test block — a deviation from the contract's §4 line.** The test rows were written into the after build's `home.json` snapshot (the bytes `fetch-wp-content.mjs` would write) and the build re-run; nothing was saved to WordPress and no `set-acf` op was written. Reason: a test block on live Home is visitor-visible for as long as it exists, and the destination proof — a block saved in Meg's dashboard reaching megcmusic.com, timed — is Phase 4's line, run by Levi as Meg. Consequence: this phase proves the render and the region, not the save path; Phase 4 proves the save path once, for all three block types. If a later phase needs a live block for a reason this one did not have, the `set-acf` op is still the way, dry-run first.
5. **Zone proof gains a viewport cap.** Home's single `100vh` section makes a viewport sized to the page overrun Chromium's 16,384 px capture ceiling at every width; `VH_CAP=5000` keeps every width under it, and the first uncapped run is kept beside the capped one so the ceiling's signature (309,674 "differing" pixels @390) is on record.

**Result** (`output/phase-1-parity/README.md`). Zone empty: text, meta, refs identical at five widths; the rendered markup identical line for line, the RSC payload differing only in build id and row numbering. Zone with two announcements and one unknown row: above the zone 0 px at every width; below it 0 / 19 / 8 / 0 / 0 after the ±1-row recount; the page taller by exactly the zone's height; the unknown row dropped and logged. Tab order Instagram → block links → EPK; five states measured; reduced motion measured.

**Alternatives considered.** A dedicated announcement style (its own panel, its own type) — rejected: the contract says design from existing parts, and a second panel vocabulary on one page is the kind of one-off the studio treats as debt. Live test block via `set-acf` as written — rejected for this phase, per decision 4. A `Reveal` wrapper for the zone — there is none on Home to follow; adding motion the section-reveal convention does not have would be ornament (§2, motion is causality).

## 2026-09-10 — Sprint 13 Phase 2: the pull-quote block is the LinerNotes panel, extracted first and proven unchanged before the block uses it

**Stage:** 03-build (sprint-13-home-blocks, Phase 2)
**Type:** Architecture · UX / design tradeoff
**Status:** accepted — builds on the 2026-09-10 Sprint 13 Phase 1 entry

**Context.** The contract (§5) orders this phase: extract `LinerNotes`' pull-quote into a shared component and re-mount it there, prove Home identical after the extraction alone, then build the block on it. The LinerNotes quote carries a one-line-on-desktop rule (Levi's call, 2026-07-10) that suits a 43-character line in a wide column and would clip a quote of Meg's choosing.

**Decisions.**
1. **One component, `src/components/PullQuote`.** The blockquote and its three rules (`.quote`, `.quoteText`, `.quoteAttr`) moved verbatim; `LinerNotes.module.css` keeps a pointer comment where they were. Props: `quote`, optional `attribution`, and `oneLineFromTablet`.
2. **The one-line rule is opt-in, kept by LinerNotes, not taken by the block.** `oneLineFromTablet` adds a modifier class carrying the 768-up `white-space: nowrap`; LinerNotes passes it, `PullQuoteBlock` does not, so a block quote of any length wraps. The 2026-07-10 decision stands where it was made and nowhere else.
3. **`cite` renders only with an attribution.** LinerNotes always had one; the block's is optional, and an empty `cite` is markup with nothing to announce. Live Home carries an attribution, so the extraction changes nothing there.
4. **The block is the panel and nothing more.** No heading, no article wrapper, no link, no motion: a native `blockquote` under the zone's h2, the same markup a screen reader already meets in Liner Notes. Spec rows appended to `_config/design-system/a11y-spec.md`.
5. **Proof by local injection, as Phase 1** (decision 4 of that entry); built with `npx next build` because `npm run build`'s prebuild fetch overwrites the injected snapshot.

**Result** (`output/phase-2-parity/README.md`). Extraction: text, meta, refs identical at five widths; pixels 6 @390 against a 1,030 px floor, 0 elsewhere; the document differs by the three blockquote lines' class names. Block: above the zone 0 px at every width; below it 0 / 19 / 8 / 0 / 0 after the recount; the page taller by exactly the zone's height; blank row dropped; zero focusables added. One pollution found and cured on the way: a parity worktree built without `.env.local` bakes `NEXT_PUBLIC_*` empty and renders Instagram's fallback (learning #95) — repo lesson for close-out.

**Alternatives considered.** A `PullQuote` with the nowrap baked in — rejected: Meg's quotes are hers, any length. Passing a `className` from LinerNotes instead of a boolean — rejected: CSS-module hashes do not cross files, so the rule would have to live in LinerNotes and the component would no longer own its panel. Leaving LinerNotes untouched and duplicating the panel in the block — rejected by the contract and by the rule that one panel vocabulary exists on the page.

## 2026-09-10 — Sprint 13 Phase 3: the video block is the gallery's featured tile, extracted first and proven unchanged on Home and Media before the block uses it

**Stage:** 03-build (sprint-13-home-blocks, Phase 3)
**Type:** Architecture · UX / design tradeoff
**Status:** accepted — builds on the 2026-09-10 Sprint 13 Phase 2 entry

**Context.** The contract (§6) reuses `VideosGallery`'s facade — thumbnail and play, one `youtube-nocookie` iframe on play — for Meg's `video` block, with ids through the one shared parser and an invalid link rendering nothing. The facade lived inline in the gallery, which also controls it from its playlist.

**Decisions.**
1. **One component, `src/components/VideoFacade`,** controlled or uncontrolled: the gallery passes `playing` / `onPlay` and keeps swapping the active video from its playlist; the block gives neither and the facade keeps its own state. Rules moved verbatim; the gallery keeps only its grid slot's `min-width` rule and passes it as `className`.
2. **The block is a `figure`:** the facade at the zone's full measure, an optional `figcaption` in the attribution's voice (`--mc-font-ui`, `--mc-text-detail`, `--mc-teal-light`). The play button is named after the video by the same oEmbed read the gallery makes (`getVideoMeta`, now exported), at build; if that read fails the name falls back to "Play featured video" and the page still builds.
3. **The facade gains its fifth state, and the gallery gets it too.** `:active` presses the play glyph to 0.96. A cascade (learning #19): the gallery's tile had hover and focus but no pressed state; sharing the component means both surfaces have it now. Reduced motion keeps the gallery's existing contract — transitions off, hover geometry kept.
4. **Two pre-existing literals ride along untokenised:** `border: 3px solid #000` and the play glyph's `drop-shadow`, both on `main` before this phase. The extraction's standard is identical output; a token for them is its own decision, filed as a follow-up task.
5. **Proof order corrected:** a parity side is built from a fresh fetch, then injected, then `npx next build`. Building the after side on the committed snapshot while the before side had fetched live content put six-figure differences above the zone; the run is kept in `output/phase-3-parity/stale-snapshot-run/` and is not the record.

**Result** (`output/phase-3-parity/README.md`). Extraction: text, meta, refs identical on Home and Media at five widths each; pixels 1,068 @Home 390 against a 2,502 px floor, 0 on the other nine pairs; the document differs by the four facade lines' class names. Block: above the zone 0 px at every width; below it 0 / 19 / 8 / 0 / 0; the page taller by exactly the zone's height; invalid link dropped; five states and the swap to the iframe measured.

**Alternatives considered.** A separate, simpler embed for the block (a bare iframe) — rejected: the contract reuses the facade, and a second player pattern on one page loads YouTube on scroll for nothing. Naming the play button from Meg's caption — rejected: a caption is optional and is not the video's name. Tokenising the two literals in passing — rejected by the identical-output standard and §2's rule that a new token needs a logged decision.

## 2026-09-10 — Sprint 13 Phase 4: the guide teaches the Blocks area in Meg's own dashboard words, and the one live write of the sprint is Levi's timed save-and-check

**Stage:** 03-build (sprint-13-home-blocks, Phase 4)
**Type:** Product / scope call · Process
**Status:** accepted — builds on the 2026-09-10 Sprint 13 Phase 3 entry

**Decisions.**
1. **Guide, section 02:** the Home row gains "and the Blocks area, the What's New section (see 05)". **New section 05, "The Blocks area on Home — what's new, in your words":** what the tab is and where it lands, then a definition list in the dashboard's own labels — Add a block, Announcement, Pull quote, Video, Move one, Remove one — and a note that a block missing its one required field simply doesn't show. Sections 05–07 renumber to 06–08; the guide has no cross-references or contents to break. PDF re-rendered (4 pages).
2. **The destination proof is one live write, Levi's, timed** (`output/phase-4-save-and-check.md`): a real announcement saved in Meg's dashboard, T0 to live T1 in a real browser, screenshots, an optional second block type (a Shorts link — Sprint 12's breaker), then removed or deliberately kept. Phases 1–3 wrote nothing to WordPress, so there are no test blocks to clean up; the sheet records that.
3. **Close-out waits for the measured time.** `sc-learn`, the WORKSPACE pointer, and the CONTEXT summary line land after the sheet is filled, in their own PR.

**Alternatives considered.** Documenting the blocks inside section 02's Home row alone — rejected: three block types with their own rules need a definition list, in the same shape section 04 gives the release list. The session saving the test block through `wp-ops` and timing it — rejected for the same reason as Phase 1 (visitor-visible), and because the contract names Levi as this line's runner.

## 2026-09-11 — Sprint 13 close-out: the save path is proven at ~2 min, the sprint is complete, and three content items in the live block are Meg's to fix

**Stage:** 03-build (sprint-13-home-blocks, close-out)
**Type:** Process · Product / scope call
**Status:** accepted — closes the 2026-09-10 Sprint 13 Phase 4 entry (decision 3: close-out waits for the measured time)

**Context.** Phase 4's save-and-check ran on 2026-09-11 with Levi as the runner. A real announcement added in Meg's dashboard reached `megcmusic.com`; the session then read the live page directly to verify what landed.

**Decisions.**
1. **Measured save-to-live: ~2 min (~120 s), recorded to the minute rather than to the second.** The runner reported the interval; T0 and T1 clock times were not written down. The figure matches the Sprint 12 A.2 measurement of 120 s, so the sprint closes on it rather than re-running the write for a second decimal. It is recorded as an interval, not as a pair of timestamps, and `output/phase-4-save-and-check.md` says so.
2. **The test block is left in place, not removed** — step 5's "left in place" branch. What Meg saved is a real announcement she wants up, not a test panel, so the sprint leaves something live behind instead of needing cleanup. Phases 1–3 wrote nothing to WordPress (Phase 1 decision 4), so there was nothing else to remove.
3. **The second block type was not run.** One live write proves the save path for all three types — the path does not vary by layout — and Phase 3 proved the video render, including the Shorts link that broke in Sprint 12, by local injection. The optional step is recorded as not run rather than quietly dropped.
4. **The live URL is the visual record; no screenshots are committed** (studio learning #28). Verification at 1440×900 and 390×844 is described in the sheet: the markup matches the Phase 1 spec — `aria-labelledby` on section and block, `rel="noopener noreferrer"` and a visually-hidden ", opens in a new tab" on the external link, `aria-hidden` on the arrow — and there is no horizontal overflow at 390.
5. **Three content items in the live block are named as Meg's copy, not build defects, and are not fixed by this session.** The eyebrow reads "Nominations are oen"; the **Nominate** link points at `https://gemini.google.com/app` instead of the CMHOF nomination form; the headline and small line read swapped. All three are wp-admin edits on the same save-to-live path, and the wrong link is visitor-visible now. The session does not edit Meg's published copy on her behalf — that is hers and Levi's call, and `wp-ops` exists for auth-only reads and title/trash writes, not block content.
6. **Sprint marked complete.** Five Tier-1 entries in `LEARNINGS.md`, the Sprint 13 entry in `build-log.md`, the contract's status line dated and carrying the measured time, and the `WORKSPACE.md` sprint pointer cleared to none.

**Alternatives considered.** Re-running the write to capture exact T0/T1 timestamps — rejected: a second visitor-visible write to measure a number that already agrees with the prior sprint's. Closing the sprint on Sprint 12's 120 s figure labelled as prior-sprint rather than measured — unnecessary once the runner reported the interval. Fixing the typo and the link through `wp-ops` — rejected: the op set does not cover block content, and editing a client's published words without being asked is outside what decide-and-log authorises.


## 2026-09-14 — Sprint 13 follow-up: the video facade's three literals become tokens at their existing values, and the stage pointers are corrected

**Stage:** 03-build (post-sprint-13 follow-up)
**Type:** Design system · Process
**Status:** accepted — takes the follow-up filed in the 2026-09-10 Sprint 13 Phase 3 entry (decision 4)

**Context.** Phase 3 extracted `VideoFacade` out of `VideosGallery` under an identical-output standard, which meant carrying three raw values across untouched: the tile's `border: 3px solid #000`, the 88 px facade glyph's `drop-shadow`, and — in the gallery it left behind — the 28 px rail glyph's `drop-shadow`. That entry filed them as a follow-up rather than tokenising in passing, because §2 of WORKSPACE.md requires a logged decision for a new token and the parity proof required byte-identical output. Separately, `WORKSPACE.md` §1 and `workspace.manifest.yaml` both still read `01-brief` — the value they were seeded with in June and never moved through thirteen build sprints — and the manifest still named sprint 13 as active after WORKSPACE.md cleared it at the 2026-09-11 close.

**Decisions.**
1. **Four tokens, all at their existing values.** `--mc-video-frame` (`#000000`), `--mc-video-frame-width` (`3px`), `--mc-shadow-play` (`0 4px 12px rgb(0 0 0 / 0.5)`), `--mc-shadow-play-sm` (`0 2px 6px rgb(0 0 0 / 0.6)`). They sit in the homepage-body-sections group beside `--mc-radius-quote`, which the same component already uses. Nothing is retuned; this is a rename, not a redesign.
2. **The frame width is a token too, not left inline.** It is a comp value and not a step on the 8pt grid, and tokenising the colour while leaving the width bare would leave half a declaration in the component. The comment says it is off-grid by design, the way `--mc-card-pad-y` does.
3. **The two glyph shadows stay two tokens, not one.** They differ in blur, offset and alpha because they sit on a 88 px glyph and a 28 px one; collapsing them would retune one of the two, which this change is not for.
4. **The stage pointers are corrected to match reality:** `stage: 03-build` in both files, and the manifest's `current_sprint` emptied. Both files say they mirror each other, so a drift between them is a defect in one of them, not a state.

**Verification.** Computed styles read in a browser on `/media` after the change: the tile resolves `3px solid rgb(0, 0, 0)`; the facade glyph `drop-shadow(rgba(0, 0, 0, 0.5) 0px 4px 12px)`; all six rail glyphs `drop-shadow(rgba(0, 0, 0, 0.6) 0px 2px 6px)` — each identical to the literal it replaced. `grep` finds no raw colour left in either component's CSS.

**Alternatives considered.** Leaving the literals until a sprint touches the video surface for its own reasons — rejected: a filed follow-up with no date is how a two-line cleanup becomes permanent. Introducing a general `--mc-shadow-glyph` scale for future glyphs — rejected: two users is not a scale, and inventing ramp steps nothing consumes is the debt this is clearing.

## 2026-09-14 — Sprint 14 owner calls: the deploy alarm rides the iMessage sentinel, and cart carry-over is fixed before the live order

**Stage:** 03-build (sprint-14-launch-readiness)
**Type:** Process · Product / scope call · Live-service
**Status:** accepted — Levi's calls, taken after the Phase 1.1 walk (`stages/03-build/sprint-14-launch-readiness/output/phase-1-visitor-walk.md`)

**Context.** Two questions were surfaced rather than decided in-session because both sit on the always-ask list. The first: where a failed production deploy should land, given no workflow in `.github/workflows/` carries a `failure()` condition and ten consecutive red deploys once stayed invisible for five days (build-log, Sprint 10 close). The second: the Phase 1.1 walk established that a visitor cannot buy anything through the new shop — the Store API write is never reached across the apex/subdomain split, so the cart never reaches WooCommerce and the visitor lands on an empty cart in the old theme. That makes Phase 1.2 as contracted unrunnable, because an order placed after the notice is placed on the WordPress store and tests no hand-off.

**Decisions.**
1. **The deploy alarm sends over the iMessage sentinel** (studio learning #90's two-file contract: body written to `<base>.msg` first, then the empty trigger — a trigger with no `.msg` sends the fallback). Chosen over GitHub's own notification settings and a dedicated email address for one reason: the failure being insured against is *nobody noticed*, and the other two channels land where things already go unnoticed. The alarm is failure-only, covers the nightly scheduled run, and names the run URL, the trigger and the failing step.
2. **Cart carry-over is fixed before the live order is placed** — option (b) of the walk sheet §5. The mechanism is the WP `Access-Control-Expose-Headers: Nonce` filter that the 2026-08-29 ADR already names as the escape hatch. Only then does one real cart → Woo → PayPal order run, so that the order tests the actual hand-off rather than certifying the WordPress store's gateway.
3. **This supersedes the 2026-08-29 ADR's framing of cart carry-over as a "post-launch enhancement ... not a launch blocker."** That judgement was made from the code. Watched end-to-end as a visitor, a shop that browses but cannot be bought from is not launched, so carry-over is a launch blocker and is sequenced ahead of the transaction.
4. **Phase 0 does not wait on any of this.** The alarm is independent of the shop work and is built first, being the smallest change that protects every later one.

**Consequences.** Easier: a failed deploy reaches a phone instead of an inbox; the eventual order number certifies the path a real customer takes. Harder: decision 2 puts a change on her live WordPress configuration in front of the transaction, which is a live-service edit and needs its own care and its own verification at the destination (learning #45) — the filter is confirmed by watching a cart survive the hand-off, never by the filter's presence in config.

**Alternatives considered.** GitHub notification settings for the alarm — rejected per decision 1. A dedicated email address — same reason, plus it needs an SMTP path from the runner for no gain over the sentinel. Placing the order as things stand and logging it as a gateway proof — rejected: it logs a number that certifies the wrong thing while leaving the shop unbuyable. Putting the whole store on one origin — not rejected on merit, deferred: it is a DNS and hosting change that solves this and more, and it can supersede decision 2 later without wasting it.

## 2026-09-14 — The deploy alarm is a producer/consumer pair: deploy.yml opens a labelled issue, the Mac relays it to the iMessage sentinel

**Stage:** 03-build (sprint-14-launch-readiness, Phase 0)
**Type:** Architecture · Process
**Status:** accepted — implements the channel Levi decided the same day (see "Sprint 14 owner calls", decision 1); the shape below is the session's call, logged under decide-and-log

**Context.** §3 of the sprint contract asked for a failure-only notification step in `deploy.yml` sending over the iMessage sentinel. Building it surfaced a constraint the contract did not settle: the sentinel is not reachable from where the alarm fires. `send-briefing.sh` polls `ai-site/_pending/` on the Mac and sends via osascript → Messages; `_pending/` is in no repo (only `.gitkeep` is tracked) and osascript does not exist on a Linux runner (learnings #86, #90). A single `if: failure()` step that "sends the iMessage" cannot exist.

**Decisions.**
1. **The alarm is two halves with one handoff.** The producer is the `Alarm on failure` step in `deploy.yml`: gated `if: failure()`, it opens an issue labelled `deploy-failure` naming the run URL, the trigger, the failing step and the commit. The consumer is `studio-memory/automation/deploy-alarm-watch.sh` on the Mac: it reads open `deploy-failure` issues, writes the two-file sentinel, and closes the issue. Both halves ship together (learnings #126, #182 — no packet type without a reader, no reader without a producer).
2. **The issue is the handoff, and deliberately also the buffer.** A 3am scheduled failure that lands while the Mac is asleep stays open and is relayed when it wakes. The alarm degrades to *late*, never to *lost*.
3. **The relay rides `main-sync.sh`'s existing LaunchAgent rather than bringing its own plist.** A launchd job added to an installer after that installer last ran is never loaded (learning #87); `main-sync.sh` is already loaded, fires every 300s, and is re-read from disk each firing, so the relay went live with no install step. Its exit status is discarded so it can never take checkout hygiene down with it.
4. **De-duplication is the issue close, backed by a local ledger.** A failure is texted once. If the sentinel is written and the close then fails, the ledger stops the next run re-texting and the close is retried alone.
5. **The failing step is read back off the jobs API on the STEP conclusion, not the job's** — the job's own conclusion is still null while the alarm step is executing.

**Consequences.** Easier: a failed production deploy reaches a phone within about five minutes, and every failure leaves a durable, labelled record in the repo whether or not the text lands. Harder: the alarm now spans two repos, so a change to the contract between them has to move in both; and the relay is a Mac-side dependency — the alarm's speed is bounded by that machine being awake. Three gaps stay open by name, recorded in `output/phase-0-alarm.md` §5: a deploy that never *starts* fires nothing; a long Mac outage makes every alarm late; and `preview-deploy.yml`, `show-pipeline.yml`, `wp-migrate.yml` and `wp-ops.yml` still carry no `failure()` condition.

**Alternatives considered.** *A `repository_dispatch` or webhook straight to the Mac* — rejected: it needs an inbound path to a laptop that does not exist, and it is lossy exactly when the Mac is off, which is the 3am case the alarm is for. *Committing the sentinel files into a repo the Mac already syncs* — rejected: `git checkout` writes `coo.notify-…` before `coo.notify-….msg` alphabetically, so the poller can see a trigger with no body and send the generic fallback — learning #90's exact bug, reintroduced by construction. *A Mac-side poller of `gh run list --status=failure` with no producer at all* — workable, and it would need no change to `deploy.yml`; rejected because it puts the alarm's content and its trigger vocabulary in a script in another repo, invisible from the workflow it describes, and because the contract asked for the step in `deploy.yml`. It stays available as a second, independent detection path if the issue-open is ever refused.

**Proof.** Run 34930197322 (`workflow_dispatch`, Build broken on purpose, Deploy to production skipped) → issue #131 → relayed at 22:49:15 per `deploy-alarm-watch.log` → issue closed. The destination read — the text on Levi's phone showing the full body, not the fallback — is the one step the session cannot take; it is named as blocked in `output/phase-0-alarm.md` §4.4.

## 2026-09-15 — Every `actions/*` pin goes v4 → v7, and the preview build stops running a different Node than the deploy build

**Stage:** 03-build (sprint-14-launch-readiness, maintenance)
**Type:** Ops · Process
**Status:** accepted — decide-and-log; version bumps and a drift closure, no scope, money, live-service or brand call

**Context.** All eight workflows in `.github/workflows/` pinned `actions/checkout@v4` and `actions/setup-node@v4` (plus `actions/upload-artifact@v4` in `wp-ops.yml`) — three majors behind `v7` on all three, and all three `v4` lines declare `runs.using: node20`, which GitHub already force-shims onto Node 24. Running on a shim is running on a configuration nobody tested; the shim is also the thing that gets withdrawn.

Separately, `preview-deploy.yml` pinned `node-version: 20` while `deploy.yml`, `unit-tests.yml`, `wp-ops.yml`, `show-pipeline.yml` and `wp-migrate.yml` all pinned 22. Both files were scaffolded at 20 in `c3500f0` (2026-06-16); `b22ffe7` bumped `deploy.yml` to 22 the same day and **touched that file alone** — verified, it is a one-file commit. Every workflow authored after that date was written at 22. The drift is an omission with a traceable origin, not a decision, and nothing in this log ever argued for 20.

That omission matters more here than the version numbers suggest. `vercel build` runs on the runner, in the runner's Node, so the build that gated a PR ran Node 20 while the build that shipped it ran Node 22 — with `next@^16.2.9`, `react@19.2.4` and a `prebuild` chain of four `fetch-*.mjs` scripts sitting across that gap. It is the same family as the 2026-07-28 outage, where ten production deploys died behind previews that stayed green because the preview path did not exercise what the deploy path did.

**Decisions.**

1. **`actions/checkout@v4` → `@v7`, `actions/setup-node@v4` → `@v7`, `actions/upload-artifact@v4` → `@v7`**, across all seven workflows that pin them. Each major's notes were read rather than assumed, and each behaviour change was checked against what this repo actually does:

   - **checkout v5** — Node 24 runtime; needs runner ≥ 2.327.1. Hosted `ubuntu-latest` is well past that; the repo uses no self-hosted runners.
   - **checkout v6** — credentials persist to a separate file with a git `includeIf`, instead of inline in `.git/config`. Only bites a job that reads `http.extraheader` back out of `.git/config`, or pushes with the checkout token. No workflow here does either: `deploy.yml`'s alarm authenticates `gh` through `GH_TOKEN`, and nothing in the repo pushes from a runner.
   - **checkout v7** — refuses to check out fork-PR code under `pull_request_target` or `workflow_run` unless `allow-unsafe-pr-checkout: true`. **This is the one change that could have broken the build, and it does not:** `preview-deploy.yml` and `unit-tests.yml` both trigger on plain `pull_request`, and no workflow in the repo uses `pull_request_target` or `workflow_run`. Also an ESM rewrite.
   - **setup-node v5** — Node 24 runtime, and **automatic caching whenever `package.json` carries a `packageManager` field.** This repo's `package.json` has no `packageManager` field, so the auto-cache stays off and every job installs as before. Naming it because adding that field later would silently turn caching on across six workflows — including `show-pipeline.yml`, which installs from `scripts/show-pipeline/` and not from the root lockfile. `package-manager-cache: false` is the opt-out if that day comes.
   - **setup-node v6** — narrows that auto-caching to npm only. No effect while it is off.
   - **setup-node v7** — ESM; adds `cache-primary-key` / `cache-matched-key` outputs; **drops the dummy `NODE_AUTH_TOKEN` export** (nothing here publishes to npm or reads that variable); `@actions/cache` 5.1.0 now logs a denied cache write instead of swallowing it.
   - **upload-artifact v5 / v6** — Node 24, by default from v6; `@actions/artifact` v4.
   - **upload-artifact v7** — ESM, plus an opt-in `archive: false` for unzipped single-file uploads. Default is `archive: true`, the v4 behaviour. `wp-ops.yml` uploads the `wp-ops-output/` **directory**, which `archive: false` does not support anyway, so the default is both unchanged and correct here.

   **No v4→v7 change required a code edit.** Every one of the seven files is a version-string change and nothing else.

2. **`marocchino/sticky-pull-request-comment@v2` is a node20 action too — recorded here, bumped elsewhere.** Found while checking the premise rather than working the file list: `@v2` is itself `runs.using: node20`, and v3.0.0's entire changelog is "Update node to 24". So this PR does not, on its own, leave the repo free of Node 20 actions — `preview-deploy.yml` still runs one, in the PR-gating path. The bump was built and proved green here (run 35051011958) and then **split into its own PR at Levi's direction**, because it is a third-party action and a different risk class from the GitHub-owned `actions/*` pins this entry covers. The finding is logged here so the two halves stay connected; the decision to bump belongs to that PR. `preview-cleanup.yml`, which pins the same action, is untouched by this entry.

3. **`shivammathur/setup-php@v2` in `wp-plugin-lint.yml` stays.** `v2` is that action's *current* major (2.37.2) and already declares `node24`. It looks like the others and is not the same thing.

4. **`preview-deploy.yml` goes to `node-version: 22`, matching every other workflow.** The drift was not deliberate (see Context), the preview build is the gate on the build that ships, and a gate running a different runtime than the thing it gates can be green while production is not. Closed toward 22 rather than the reverse because 22 is what production, the tests and every authenticated WordPress job already run, and because 20 exists here only as a scaffold value nobody revisited.

5. **The version carries a comment naming why it must match `deploy.yml`**, citing `b22ffe7`. A bare `22` is re-derivable to nobody; the next person to touch either file needs the two pinned together to be visibly a constraint rather than a coincidence (studio learning #206 — a value held by coincidence moves silently).

**Verification.** Proved on the cheap workflow before the expensive one, in two commits on one PR (#136):
- **Commit 1** bumped `unit-tests.yml` alone. Run 35050923434 on `622992b`: `Run actions/checkout@v7` ✓, `Run actions/setup-node@v7` ✓, `node: v22.23.2`, `npm ci` ✓, `npm test` → `# tests 13 / # pass 13 / # fail 0`. That clears checkout + setup-node + a real install on the runner for a minute of compute and zero Vercel uploads.
- **Commit 2** bumped the remaining six workflows, `preview-deploy.yml`'s Node version, and the sticky-comment action. Run 35051011958 on `e0dd08e`: `Run actions/checkout@v7` ✓, `Run actions/setup-node@v7` ✓ at `node: v22.23.2` (the bumped value, not 20), `Install Vercel CLI` ✓, `Pull Vercel environment (preview)` ✓, `Build` ✓, `Deploy preview` ✓, `Post sticky preview comment` ✓. **The build read WordPress successfully from the runner** — `https://admin.megcmusic.com/wp-json/wp/v2`, eleven lyric images fetched off `admin.megcmusic.com`, then `✓ Compiled successfully in 18.5s` and 22 static pages generated. Preview: `https://megcmusic-site-jfxkjr45d-meggy-cb-ahn.vercel.app`. That is what promotes `deploy.yml` from "edited" to "done" — `deploy.yml` and `preview-deploy.yml` run the same six steps against the same runner — checkout, setup-node, install the Vercel CLI, `vercel pull`, `vercel build`, `vercel deploy --prebuilt` — differing only in `--prod` / `--environment` and in their tail step (the failure alarm vs. the sticky comment), and the runner is the only thing that can reach `admin.megcmusic.com/wp-json` (2026-08-29), so every build-time WordPress read rides this path.
- **Production was not force-deployed to test this.** `deploy.yml` is exercised by its structural twin, and its next real run is the merge to `main`.
- Preview builds were held to one per commit. The free tier caps 5000 uploads / 24h and exhausting it blocks production deploys too, so no run was re-run to watch it again.

**Consequences.** Easier: no workflow depends on the Node 20 compatibility shim any more, so its eventual withdrawal is a non-event rather than the 3am failure class the Phase 0 alarm was built for; and the preview build now proves the same runtime the deploy build uses, removing one of the ways a green PR preceded a dead production deploy in July. Harder: `checkout@v7` will now refuse a fork-PR checkout under `pull_request_target` or `workflow_run` if either trigger is ever added, and the refusal will look like a checkout bug rather than a deliberate guard — `allow-unsafe-pr-checkout` is the escape hatch and this entry is where that is written down. Also: six workflows are now one `packageManager` field away from automatic dependency caching nobody asked for.

**Alternatives considered.** *Stepping v4 → v5 → v6 → v7 as separate PRs* — rejected: every intermediate major is also unproven here, so three PRs would buy three times the preview builds and the same single proof at the end; the per-major notes were read regardless, which is what the stepping was for. *Pinning to commit SHAs instead of major tags* — a real hardening (it is what studio learning #131 points at) and not rejected on merit, but deliberately not bundled: it changes the update model for every action in the repo and belongs in its own decision, not smuggled into a version bump. *Closing the Node drift at 20 instead of 22* — rejected: it would move the tested path to match the untested one, and 20 has no constituency here. *Leaving the drift and logging it as intentional* — rejected on the evidence; `b22ffe7` is a one-file commit and no entry in this log ever argued for a split. *Carrying the `sticky-pull-request-comment@v2` bump in this PR* — built, proved, then withdrawn on Levi's call (decision 2). The argument for keeping it was that shipping a fix for "this workflow runs a Node 20 action" while leaving the workflow running a Node 20 action is incoherent; the argument against, which won, is that a third-party action with access to a workflow holding `VERCEL_TOKEN` deserves its own review rather than a ride on a GitHub-owned-action bump. The gap is real and open until that PR lands.

## 2026-09-15 — `sticky-pull-request-comment` v2 → v3: the last Node 20 action leaves the repo, on its own review

**Stage:** 03-build (sprint-14-launch-readiness, maintenance)
**Type:** Ops · Security
**Status:** accepted — decide-and-log; split out of the v4→v7 PR at Levi's direction (see the 2026-09-15 `actions/*` entry, decision 2)

**Context.** The `actions/*` bump left one Node 20 action standing: `marocchino/sticky-pull-request-comment@v2` declares `runs.using: node20`, and v3.0.0's entire changelog is "Update node to 24". It runs in `preview-deploy.yml` — the PR-gating path — and in `preview-cleanup.yml`. The bump was built and proved green inside PR #136 (run 35051011958) and then deliberately withdrawn, because a third-party action is not the same risk class as a GitHub-owned one and should not ride in on its coattails.

**Decisions.**
1. **Bump both call sites to `@v3`.** The input surfaces were diffed tag-to-tag and are identical — `header`, `append`, `recreate`, `delete`, `hide`, `message`, `path`, `number`, `owner`, `repo`, `action-input`, `permissions` — so this is a version string and nothing else. Both files move together: bumping one of an identical pair is not a smaller change, just a less coherent one.
2. **Both call sites, not just the gating one.** `preview-cleanup.yml` was outside PR #136's brief and is in scope here, because the whole point of this entry is that no Node 20 action remains.

**Consequences.** Easier: nothing in `.github/workflows/` depends on the Node 20 compatibility shim any more, so its withdrawal is a non-event. Harder: nothing new — `@v3` is a tag like `@v2` was, and the mutable-pointer problem underneath both is what the SHA-pinning entry addresses, not this one.

**Alternatives considered.** *Leaving `@v2` until the shim actually breaks* — rejected: the shim's withdrawal is the 3am failure the Phase 0 alarm exists to catch, and this is a one-line change that removes the class. *Folding it back into the v4→v7 PR* — that is what was undone; the split is the point.

## 2026-09-15 — Every action is pinned to a commit SHA, and ships with the checker that keeps the pin honest

**Stage:** 03-build (sprint-14-launch-readiness, maintenance)
**Type:** Security · Ops
**Status:** accepted — Levi's call ("if it's needed do it carefully and test"), taken after the blast-radius inventory below

**Context.** The v4→v7 entry deferred SHA-pinning as "a real hardening, its own decision". This is that decision. The question was not whether pinning is good practice in the abstract but whether it is warranted *here*, and the answer is in what a `uses:` line can reach in this repo:

| Workflow | Secrets in reach |
|---|---|
| `deploy.yml` | `VERCEL_TOKEN` (deploys to production), `GITHUB_TOKEN` with `issues: write` |
| `preview-deploy.yml` | `VERCEL_TOKEN` |
| `show-pipeline.yml` | `WP_APP_PASSWORD`, `PIPELINE_REFRESH_TOKEN` (Google OAuth — sends mail as the pipeline) |
| `wp-ops.yml`, `wp-migrate.yml` | `WP_APP_PASSWORD` — authenticated writes on Meg's live WordPress |

A version tag is a mutable pointer. Whoever can move `v7` — a compromised maintainer account, a stolen npm/GitHub credential, a repo transfer — runs their code on the next run of every workflow that trusts it, next to a client's live site credentials and a production deploy token. That is the threat this is sized against, and it is why the answer here is yes where on a repo of pure unit tests it might be no.

**Decisions.**
1. **Every action, first- and third-party, is pinned to a full 40-character commit SHA** with the release tag in a trailing comment — 19 pins across eight workflows. GitHub-owned `actions/*` are pinned too: they are lower risk, not no risk, and an exemption list is a thing to maintain and get wrong.
2. **The pinned SHAs are the ones that demonstrably ran.** Each was resolved from its release tag and cross-checked against the `Download action repository` lines in real runs — `3d3c42e5…` for `checkout@v7.0.1` and `820762786026…` for `setup-node@v7.0.0` in runs 35050923434 and 35053493943, `5770ad5e…` for `sticky-pull-request-comment@v3.0.5` in run 35051011958. The pins freeze code that has been observed working in this repo, not just code a tag pointed at.
3. **The pin ships with its verifier** — `scripts/ci/verify-action-pins.mjs`, run as its own `action-pins` job on every PR. Studio learning #131: an unverified pin is a to-do wearing a guarantee's costume. The checker fails on a tag instead of a SHA, a SHA with no comment, a comment that is not an immutable release tag, and a SHA that no longer matches the tag it claims.
4. **Comments must name an immutable patch tag (`v7.0.1`), never a floating major (`v7`).** This is what makes decision 3 enforceable: against a floating major a SHA mismatch is routine noise, so the check would have to tolerate it; against a patch tag a mismatch means *the tag moved under us*, which is the attack. The `v` prefix is optional because `shivammathur/setup-php` tags as `2.37.2`.
5. **On a mismatch the checker tells you not to just update the SHA** until you know whether the pin is stale or the tag was moved. The obvious "fix" for a mismatch is the exact action an attacker who moved a tag would want.
6. **The checker installs nothing.** It is dependency-free and its job runs no `npm ci`, so a broken lockfile cannot take the supply-chain check down with it — the 2026-07-28 outage was a dependency install failing in front of a gate it was not guarding (learning #94).
7. **`.github/dependabot.yml` is the upkeep clause** (learning #199). Dependabot updates the SHA *and* the comment together, which is exactly the shape the verifier checks, so pins stay current and the check stays green without hand-maintenance. Monthly, grouped into one PR, limit 3. Without it the pins would be frozen rather than pinned, and the verifier would keep cheerfully confirming that an abandoned SHA is indeed that abandoned release.

**Verification.** The checker was tested against its failure modes before being trusted, not just run once green:
- **All 19 real pins** → pass, exit 0.
- **Planted: a real-but-wrong SHA** under a correct tag in `deploy.yml` → exit 1, naming the file, line, expected and actual SHA. (Learning #231 — a planted bug proves the test; coverage cannot.)
- **Planted: reverted to the floating `@v7`** → exit 1, "pinned to a tag, not a commit SHA".
- **SHA-pinned with no comment** → exit 1, "nothing records which release this SHA is".
- **Comment is a floating `v7`** → exit 1, "not an immutable release tag".
- **Commented-out `uses:` line** → correctly ignored, real pin still verified.
- **Both plants restored** → green again.

Two of those cases initially "failed" for the wrong reason — a flow-style YAML fixture the line parser skips, so it reported "no pins found" instead of the real defect. That is learning #94's shape inside the checker itself, and it is why the fixtures were rewritten in block style and each failure mode confirmed to fire on its own cause rather than merely to exit non-zero.

**Consequences.** Easier: moving a tag upstream no longer changes what runs here, and a stale or doctored pin fails a PR with a specific message instead of passing quietly. Harder: a hand-written action bump now takes a SHA lookup rather than a tag edit, and will fail the `action-pins` job if done carelessly — that is the check working, but it is friction, and Dependabot exists so it is rarely paid by hand. The checker also makes ~19 authenticated GitHub API calls per PR run, which is inside `GITHUB_TOKEN`'s rate limit but is a network dependency the PR gate did not previously have; an upstream API outage will fail this job.

**Alternatives considered.** *Pinning only third-party actions and trusting `actions/*` by tag* — rejected: it requires maintaining an exemption list, and "GitHub-owned" is an argument about likelihood, not about blast radius. *Pinning without a verifier* — rejected as the thing learning #131 names outright. *Using a scheduled job instead of a PR gate* — rejected: a pin problem should block the PR that introduces it, not be discovered later by a job nobody reads (learning #186). *Dependabot without pinning* — it would keep tags current but leave every one of them mutable, which is the actual threat.

## 2026-09-15 — Liner and lyric images are re-pointed at the host WordPress serves from, not the host they were saved with

**Stage:** 03-build (sprint-14-launch-readiness, maintenance)
**Type:** Architecture · Bugfix
**Status:** accepted — Levi's report ("the lyrics aren't loading; a credits image is missing"), diagnosed against live WordPress

**Context.** Every liner sheet on every release page was broken in production — twelve images on `/music/shadows-of-a-ghost-town` alone, all with `naturalWidth === 0`. The cause is a cutover leftover, not a media problem.

A WordPress post body stores the `src` it was saved with. Meg's release pages were written before the cutover, so their `src` attributes still read `i0.wp.com/www.megcmusic.com/wp-content/uploads/…`. The apex is now the Next front-end on Vercel, which 403s every `/wp-content/` path, so Photon is handed an origin it cannot fetch and answers `403 — remote data could not be fetched` for every sheet.

What made this hard to see from the markup is that Jetpack rewrites `srcset` live — those attributes already read `admin.megcmusic.com` — while the stored `src` is frozen. `parsePhotos` reads `src`. The `/photos` page shares the parser and has the same stale URLs; it still renders only because Photon's cache is still warm for those files, which is luck with an expiry date, not health.

Two facts sat underneath the report and are worth separating from the above. The optimised JPEGs Meg uploaded on 2026-09-10 *are* in the FYC `lyric_sheets` gallery and *do* render; that page was never broken. And the credits sheet (media 4352) was left out of that gallery, which is why the FYC page listed eleven lyric sheets and no credits while the release page showed both.

**Decisions.**
1. **Any `/wp-content/` URL on a host other than WordPress's own is rewritten to `WP_ORIGIN`'s host** in `src/lib/media-photos.ts`, covering both shapes: Photon carries the origin host as its first path segment, a direct upload as its hostname. This fixes every release page's liner and future-proofs `/photos` against the cache expiring.
2. **The rule is "not the WordPress host", not a list of dead hosts.** A deny-list of `www.megcmusic.com` would need a second edit the next time an origin moves; this needs none, and the one host it must not touch — WordPress's own — is the one it compares against.
3. **The FYC fetcher names each file for the format its bytes ARE**, not for the extension in the gallery URL. `public/images/fyc/*.jpg` held PNG data: this library is served through a WebP plugin and Photon transcodes independently, so the URL's extension and the delivered bytes routinely disagree, and Vercel was setting `Content-Type: image/jpeg` on PNG. Browsers sniff past it; nothing downstream should have to.
4. **The fetcher asks Photon for a width AND a quality** rather than reusing the ACF gallery URL. That URL carries `fit=1400,1400` and no quality, and Photon answers it with PNG — 955 KB a sheet, 11.1 MB across the section, discarding the optimisation Meg did upstream. The same images requested with `quality=82` (the number the photo galleries already use) come back as JPEG: **4.3 MB total, a 61% reduction**, same 1400px. Resolution is unchanged, so the Sprint 11 decision to keep the 1400px upload stands.
5. **The credits sheet is added to the gallery in WordPress, not special-cased in code.** The gallery is Meg's content; a code-side "and also append the credits image" would be a second source of truth for a field she owns. `wp-ops` gains an `insert-lyric-sheet` op for it — read-modify-write by id, idempotent on a media id already present, and it reads the list back rather than trusting the write's 200, because a field that silently refuses an update also returns 200 (learning #46).

**Verification.** Against live WordPress, not fixtures:
- **Before:** 12/12 liner images on `/music/shadows-of-a-ghost-town` broken in a real browser; Photon returning 403 for each.
- **After:** every URL the parser produces for all four releases with liner content, plus `/photos`, returns `200 image/jpeg` — 30/30. Photon now serves ~110 KB JPEGs where the page had been asking for 1–2 MB PNGs.
- **Rendered:** all 12 sheets (credits + 11 lyrics) paint on the release page; all 11 paint on FYC.
- **Planted bug** (learning #231): `rehost` removed from `normalize` → 3 of the 7 new tests go red, naming the stale host. Restored → 20/20 green.

**Consequences.** Easier: the release pages work; `/photos` stops depending on a CDN cache of files its URLs no longer point at; the FYC section is 6.8 MB lighter. Harder: the parser now imports `WP_ORIGIN`, so a wrong `NEXT_PUBLIC_WP_ORIGIN` mis-points gallery images as well as REST calls — a widening of that variable's blast radius, mitigated by the existing fallback-to-a-host-that-answers guard. The fetcher also clears its output directory per run, since a byte-derived extension means a re-run can rename a sheet and a stale file under the old name would still be served while nothing pointed at it.

**Alternatives considered.** *Reading `srcset` instead of `src`* — rejected: it fixes the same URLs by a longer route and still breaks on any image WordPress emits without a `srcset`. *Re-saving the release pages in WordPress so the stored `src` updates* — rejected: it fixes today's four pages and nothing about the next page written before a future move, and it is Meg's content to re-save, not ours. *Pointing the release liner at the ACF gallery so both surfaces read one source* — genuinely better, and deferred: three of the four releases have no gallery, so it is a content-model change for Meg, not a bugfix. Filed rather than smuggled in here.

## 2026-09-15 — The deploy step survives a lost connection without deploying twice

**Stage:** 03-build (sprint-14-launch-readiness, maintenance)
**Type:** Ops · Bug fix
**Status:** accepted — Levi's call, taken after run 35053643880 failed in production

**Context.** The first production deploy after the v4→v7 merge failed. Every step up to and including `Build` passed on the bumped actions; `Deploy to production` died with:

```
Uploading [====================] (1.3MB/1.3MB)
Deploying outputs...
Error: An unexpected error occurred!
TypeError: fetch failed
    at async fetchApi (.../vercel/dist/chunks/chunk-72ZDPBW5.js:18:892)
```

`fetch failed` is undici's transport error: the runner lost its connection to Vercel's API. The upload had already completed and the CLI had already printed a deployment URL, so the deployment may well have gone on to succeed — the CLI simply could not hear the answer. The next deploy went green with no code change, which is what a transient fault looks like. The alarm built in Phase 0 fired correctly (issue #138); this was its first non-staged firing.

The obvious fix is studio learning #27's retry wrapper. It is the wrong fix here, for two reasons this failure demonstrates: `vercel deploy --prebuilt` re-uploads, which spends against the 5000-uploads/24h cap that also gates production; and retrying a deploy that actually succeeded publishes a second deployment of the same commit. A wrapper cannot tell those apart because it only sees the exit code.

**Decisions.**
1. **`scripts/ci/vercel-deploy.sh` replaces the bare `vercel deploy` in both `deploy.yml` and `preview-deploy.yml`.** On failure it does not retry blindly: it reads the deployment URL the CLI printed and asks Vercel what became of it.
2. **Terminal states are handled differently, on purpose.** `READY` → the deployment landed, succeed and do not re-upload. `ERROR` / `CANCELED` → a real failure; fail fast, because a retry would upload again and fail identically. No URL, or no terminal answer inside the timeout → we never learned anything, so retry. Three attempts, linear backoff.
3. **State comes from the REST API (`readyState`), not from parsing CLI output.** The JSON field is documented and stable; the CLI's human text is neither, and this code path only runs when something has already gone wrong — the worst time to be guessing at a string format.
4. **stdout is only ever the deployment URL**, everything else to stderr, so `preview-deploy.yml`'s `URL=$(...)` keeps working unchanged. If the URL pattern does not match on a successful deploy, the last non-empty stdout line is returned rather than nothing — an empty string here would post a preview comment with no link instead of failing visibly.
5. **`preview-deploy.yml` gets the same script, not just `deploy.yml`.** That is where it actually runs — every PR — so the production path is exercised by its twin before it matters, which is the same argument that governed the v4→v7 proof order.

**Verification.** The script is tested against a stubbed CLI and a stubbed API, asserting on the **number of CLI invocations** and not only the exit code — the property at stake is "does not deploy twice", which an exit code cannot express. 8 cases, all passing: clean success deploys once; fetch-fail with `READY` succeeds on **one** invocation; `ERROR` and `CANCELED` each fail fast on one invocation; no URL printed retries to the limit; transient-then-success takes two; a URL whose state never resolves falls through to a retry; a success with an unrecognised URL shape still returns it.

**The tests were then proved by planting the regression they exist to catch** (learning #231): deleting the `READY` short-circuit turned exactly one case red — `expected exit=0 calls=1, got exit=1 calls=2` — naming the double-deploy as the defect. Restored, 8/8 green. `scripts/ci/test/vercel-deploy.test.sh` runs on every PR in `unit-tests.yml`; it stubs both the CLI and the API, so it needs no secrets and no network.

**Consequences.** Easier: a lost connection after a successful deploy no longer reports a red production deploy, no longer opens an alarm issue, and no longer texts a phone at 3am for something that worked; a genuine build error still fails immediately instead of being retried three times. Harder: the deploy step is now a script rather than one legible line, so a future reader has to open a file to know what runs — the comment at the call site names why. The script also depends on the Vercel REST API being reachable on the failure path; if it is not, the behaviour degrades to the old retry-and-hope, which is stated in the code rather than assumed.

**Alternatives considered.** *`nick-fields/retry` around the existing command* — rejected per Context: it cannot distinguish a lost connection from a failed deploy, so it re-uploads in both cases. *Retrying only on a matched `fetch failed` string* — rejected: it keys the safety property on an error message from a dependency's dependency, which will change. *Doing nothing and letting the alarm cover it* — rejected: the alarm is for failures worth waking up for, and spending its credibility on a class that self-heals is how a real one gets ignored.

## 2026-09-15 — The alarm's "failing step" was empty on its first real firing: the jobs API lags the step it describes

**Stage:** 03-build (sprint-14-launch-readiness, Phase 0 follow-up)
**Type:** Ops · Bug fix
**Status:** accepted — decide-and-log; found by reading the text that arrived, not the code

**Context.** The deploy alarm fired for real for the first time on run 35053643880 and the relay worked end to end: the full body reached Levi's phone over the two-file sentinel, not the generic fallback. That closes the one step `output/phase-0-alarm.md` §4.4 recorded as blocked — the destination read the session could not take (learning #45).

Reading the message that actually arrived showed a defect the code review had not: the line that says what broke said

> **Failing step:** unknown — no step had reported a failure conclusion yet

when the failing step was plainly `Deploy to production`. The query is correct — run the identical `gh api ... --jq` against the identical run now and it returns `Deploy to production`. It is a race. Step 7 completed at `03:57:32` and the alarm step started at `03:57:32`, the same second, and the jobs API had not yet flushed that step's `conclusion`. The 2026-09-14 ADR anticipated the job's conclusion being null and selected on the STEP conclusion instead; it did not anticipate the step's own conclusion being null for a moment too.

The fallback string made it worse by sounding authoritative: "no step had reported a failure conclusion yet" reads as a finding about the run rather than as "we asked too early".

**Decisions.**
1. **Poll the jobs API instead of reading it once** — up to six attempts, 3s apart, breaking on the first failed step found. ~15s worst case, which costs nothing: the relay on the Mac polls every five minutes, so the alarm's latency is bounded by that, not by this.
2. **The exhausted-fallback text names the cause honestly** — "the jobs API still reported no failed step after ~15s" — rather than asserting that no step failed.
3. **Written as `if ... fi`, not `[ test ] && cmd`.** GitHub's default shell is `bash -e` and `set -uo pipefail` does not turn that off. The `&&` form was verified safe under `bash -e` (a failing non-final command in an AND-OR list does not trigger `-e`), but this is the production alarm and the explicit form removes the need for anyone to know that rule to read it.

**Verification.** The polling loop was run against real API data, both branches, under `bash -e`: against the failed run 35053643880 it resolves `Deploy to production` on attempt 1; against the successful run 35055301986 it exhausts its attempts, returns the fallback, and exits 0 rather than aborting the alarm mid-step. The live path cannot be exercised without failing a production deploy on purpose, which is not worth doing for a string — the query and the loop are each proved against real runs, and the alarm's other halves already have their proof from run 35053643880.

**Consequences.** Easier: the next alarm text names the step that broke, which is the field that decides whether Levi gets up. Harder: the alarm step now takes up to ~15s longer on the path where it learns nothing, and it makes up to six API calls instead of one — both irrelevant against a five-minute relay, and both only on the failure path.

**Alternatives considered.** *Leaving it* — rejected: an alarm whose most actionable field is usually empty trains you to ignore it. *Recording each step's outcome into a file as the job runs and reading that instead* — no API race at all, and genuinely better, but it means touching every step in the job to serve one line of a notification. *Waiting on the job's own conclusion* — rejected for the reason the original ADR gives: it is null while the alarm is still executing inside that job.

## 2026-09-17 — Every build-time WordPress read retries; the Music page stays fed by its fields, not its body

**Stage:** 03-build (Sprint 15, hotfix filed beside Sprint 14)
**Type:** Architecture
**Status:** accepted

**Context.** Levi reported the dashboard's "Music" page as not linked to the live site while Meg's new EPK PDF was being uploaded, because the live page did not match the dashboard page. Read from the WP REST API, the run logs and the live pages in a real browser (`stages/03-build/sprint-15-save-path-resilience/output/diagnosis.md`): the Music page (5562) *is* linked — `/music` is built from its Releases repeater, lede, artist links and metadata — but its block-editor body, a stale cover gallery from the old theme, is unrendered by the 2026-07-13 decision and nothing in the editor says so. The PDF was put in the right place (EPK page 608 → Kit items → file) and is live. What actually went wrong: the page save at 20:38:43 UTC fired run 35272049526, which failed on one 20 s timeout reading page 4566 in `fetch-hero-images.mjs`; the alarm fired (#145); and the PDF reached the site only because an unrelated set-list save nine minutes later fired a second rebuild. Without it the next chance was the nightly schedule, ~18 hours away. Only `fetch-wp-content.mjs` retried its reads; `fetch-releases.mjs`, `fetch-hero-images.mjs` and `fetch-fyc-assets.mjs` were single-shot across ~55 requests a build.

**Decision.** Route every build-time WordPress read and download in the four prebuild scripts through one shared retry (`scripts/lib/retry.mjs`: three attempts, growing pause, last error rethrown unchanged), replacing `fetch-wp-content.mjs`'s private loop so there is one policy. Leave the Music page's unrendered body as it is; record the editor-side confusion for the next sprint rather than change WordPress here.

**Consequences.** Easier: a save-triggered rebuild survives the one-slow-read case that today's three runs show happening about once in a hundred reads; Meg's save reaches the site on the rebuild it fired. Harder: a genuinely dead host now takes up to three timeouts per read to fail (worst case minutes rather than seconds) — accepted, because the failure is still loud, the alarm still fires, and the previous deploy still stays live. One message detail changed: `fetch-wp-content.mjs` used to wrap the final error as `String(err)`, so its named cause read `Error: HTTP …`; it now carries the original message without the `Error: ` prefix.

**Alternatives considered.** (1) Add a `retry` loop to each script separately — rejected: four copies of one policy drift (the reason three of four had none). (2) Re-fire the dispatch from the WordPress plugin on a failed run — rejected: the plugin cannot see the run's outcome without a callback, and a retry at the request level is where the transient lives. (3) Make the hero script tolerate a failed page read by falling back to the committed photo — rejected: that is exactly the "render blank on a fetch failure" the 2026-09-06 Phase 3 decision forbids. (4) Retitle the Music page's body or add an editor notice now — deferred: a WordPress plugin or content change, outside "don't touch anything else".

**Verification.** `scripts/lib/retry.test.mjs` ran red before the helper existed (module not found), green after (26/26), red again with a planted off-by-one in the attempt loop (5 of 6 helper tests failed), green on restore. All four scripts exit 0 against `admin.megcmusic.com` from this machine; the regenerated snapshots were reverted before commit (learning #69). Live `/epk` reads "EPK · Download" → `admin.megcmusic.com/wp-content/uploads/2026/09/Meghan-Clarisse-EPK.pdf`, HTTP 200. The destination proof of the retry itself — a production run logging a read that succeeded on its second attempt — cannot be scheduled and is recorded when it first happens.

**Found, not touched** (six items, `output/diagnosis.md` §6): the Music page's stale unrendered body with old-host links; the EPK page's kit-row description left over from the deleted Solo row (Meg's copy); code comments still calling page 608 "Press Kit"; `/epk` would list a PDF twice if it were both a kit-row file and a body link; a media upload plus a page save fire two rebuilds; page 4566 is the read that was slow.

**Session incident, recorded plainly.** While reverting the proof run's regenerated files, `git clean -fdq -- public/images src/generated` also removed `public/images/decor/megcmusic-follow.png`, an untracked file that was in the working tree before this session and is in no commit, worktree, snapshot mount or Spotlight index reachable from the session. It is not recoverable from here; the APFS local snapshots of 2026-09-16 may hold it (`sudo mount_apfs -s com.apple.TimeMachine.2026-09-16-180929.local / /tmp/snap`). The lesson is learning #45's cousin: look at the target before a clean, and scope `git clean` to the paths the run wrote, never a parent directory.

## 2026-09-17 — The front door: WordPress links to the live site, and its own front end sends visitors there

**Stage:** 03-build (Sprint 16, filed beside Sprint 14)
**Type:** Architecture · Ops
**Status:** accepted — decide-and-log; the plugin re-upload is the human gate

**Context.** Meg signed in and saw the old Storefront theme (Levi's screenshot, 2026-09-17: `admin.megcmusic.com` with the pre-cutover hero and a "Photos · Media — Videos · Shows" menu). WordPress's `home` and `siteurl` options are both `https://admin.megcmusic.com` (read from `/wp-json/`), so "Visit Site", the site name in the admin bar, every page's "View" link and the editor's "Preview" button open this host — where the old theme still renders, and renders none of her fields. Nothing on the live site is wrong; WordPress simply does not know where the live site is. The footer's "Request A Gig" also still pointed at `admin.megcmusic.com/contact-me/` (the comment said "until /booking ships, then it repoints"; it shipped in Sprint 11 and was never repointed).

**Decisions.**
1. **`home`/`siteurl` stay on the admin host.** Moving `home` to the apex would move `rest_url()` (the block editor's API root), WooCommerce's cart/checkout/account permalinks and Event Tickets' pages onto Vercel, which serves none of them. The fix lives in the plugin, not the options table.
2. **Plugin 1.4.0 adds three hooks.** `page_link` and `preview_post_link` return the live route for any page that has one (`megc_live_route_for()`: an explicit id map plus the poetry slug, and a lookup through the Music page's *Your releases* rows so a release page Meg adds later resolves without a code change). `admin_bar_menu` points the site name and "Visit Site" at `https://megcmusic.com/`. `template_redirect` sends any front-end request for the front page or a mapped page to the live URL with a **302** (a 301 is cached by browsers and this map will change). WooCommerce (shop, product, cart, checkout, account), The Events Calendar, Event Tickets, feeds, robots and any page mapped to null keep serving on WordPress; `?megc_wp=1` shows the theme for debugging.
3. **Pages the live site still links to on this host map to null** — `photos` (5520; `/epk` "Hi-res photos" and the media gallery's empty state link there) and the two review pages (5339, 5134; the release pages' review links point at them). Redirecting them would 404 those links. They are listed in the Sprint 16 audit as the remaining old-theme surfaces.
4. **Preview shows the published page.** The live site is rebuilt from published fields; an unsaved draft has no rendering anywhere on the live host, and Vercel's runtime cannot read WordPress to build one. Preview therefore opens the live page as it is; the guide says Update, wait, then look. A true draft preview would need a client-rendered copy of every surface fed from a token-gated WP endpoint — a sprint of its own, recorded as an option, not planned.
5. **The route map is unit-tested without WordPress** (`tests/live-routes.test.php`, run by `wp-plugin-lint.yml`): every tracked page has a route, the commerce and ticket pages map to null, the two slug-differs-from-route cases (`songs-from-the-sofa-2` → `/music/songs-from-the-sofa`, `fyc-kindred-spirits-meghan-clarisse` → `/fyc/kindred-spirits`) are pinned.
6. **The footer CTA repoints to `/booking`.** One href on Home; the redirect would have caught it anyway, but a same-site link should not leave the site.

**Consequences.** Easier: every door out of wp-admin lands on the site Meg edits; a visitor with an old `admin.megcmusic.com` link lands on the live page. Harder: `page_link` now changes the `link` field in `wp/v2/pages` responses for mapped pages — no build script reads it (verified by grep; `wp-ops.mjs` only prints it), but a future reader must expect a `megcmusic.com` URL there. The old theme is still reachable for commerce, tickets and the three null-mapped pages.

**Alternatives considered.** *Change the Site Address in Settings → General* — rejected per decision 1. *Retire the old theme* — cannot: WooCommerce checkout and Event Tickets render through it. *Redirect every front-end request* — rejected: it would 404 the review and photo links and break ticket sales. *A dashboard notice or relabelled Preview button* — rejected: touching wp-admin UI is the outage class the plugin is designed against (2026-08-27).

**Verification (session).** PHP syntax and the route-map tests could not be run on this Mac (no `php`; Docker socket denied) — `wp-plugin-lint.yml` runs both on the PR and its result is recorded there. The redirect and link behaviour are verified at the destination after Levi re-uploads the plugin: open the Pages list → "View" on Music → `megcmusic.com/music`; open `admin.megcmusic.com/` signed out → 302 to `megcmusic.com/`; `admin.megcmusic.com/cart/` still 200 on WordPress.

## 2026-09-17 — Six field groups Meg edits fed nothing; the site now reads all of them

**Stage:** 03-build (Sprint 16 Phase 2)
**Type:** Architecture · Bug fix
**Status:** accepted

**Context.** Levi asked for a 1:1 check of every live page against its WordPress page. The audit (`stages/03-build/sprint-16-front-door-and-dead-fields/output/parity-audit.md`) found that the 2026-09-05 migration wrote ten field groups and Sprint 11 Phase 3 rewired only five of the surfaces behind them. Left dead: **Booking** (page 5 — lede, intro, checklist, three facts, metadata: every word on `/booking` outside the form), **Page Basics** on Shows (20) and Shop (1847) (lede + metadata), **Live Format** on Solo Acoustic (2931) and Full Band (2939), **Work With Me** on Collabs (3742), and **Release Reviews** on all five release pages. `/music`, `/music/<slug>`, `/booking`, `/shows` and `/shop` kept rendering `src/config/formats.ts`, `collaborate.ts`, `reviews.ts` and hardcoded strings. Meg's guide (§02) promised every one of these. Proof she was already editing them: page 4350's `reviews` repeater carries a fourth-row accolade ("Nominated for Album of the Year…") that never rendered. Separately, `/music`'s "Liner Notes" intro was a request-time `getPage` read that production's runtime can never complete (2026-09-06 finding), so the 2026-07-13 decision that body prose "flows through" was never true on the live site.

**Decisions.**
1. **Six new build-time surfaces in `fetch-wp-content.mjs`** (`booking`, `shows`, `shop`, `solo-acoustic`, `full-band`, `collabs`) and two new reads in `fetch-releases.mjs`: each release page's `reviews` rows (written raw on its row) and the Music page body (`introHtml`, raw). Parsing stays in `src/lib` where it is tested; the scripts carry no rules.
2. **Five pure readers** (`page-basics.ts`, `booking-content.ts`, `formats-content.ts`, `collab-content.ts`, `release-reviews.ts`) on the `parseHomeBlocks` model — `unknown` in, typed shape out, empty rows dropped, tests first. `releases-content.ts` gains `getReviews(routeSlug)` and `MUSIC_INTRO` (a superset; nothing loses a key).
3. **Quote versus accolade.** The reviews repeater has one text field for both, and the page renders them differently. Plugin 1.4.1 adds a `kind` select (Quote / Accolade); a row saved before it existed is sorted by shape — a sourced line of six-plus words not starting with `#`, a digit or "Top" is a quote. The oracle test pins every current row to the style it rendered in before; the boundary (five words versus six) has its own test because a planted `>= 5` turned nothing red until it did.
4. **Booking fact labels stay fixed** (Formats / Based / Plays), as on `/epk`; an emptied value drops its row. Collab offering `detail`, empty everywhere today, renders after the title with a dash when Meg fills it.
5. **The Music intro is read at build** from the page body and filtered to six-plus-word paragraphs, exactly the rule the request-time read applied. Today that yields nothing, so production is unchanged; the day Meg writes a sentence there it renders. The plugin gains a message field above the releases list saying the editor gallery is not shown (Sprint 15 diagnosis §6.1).
6. **The three superseded config files are deleted** in this PR (Sprint 11 §6); the migration script drops its imports and those payloads with the same NOTE its earlier trims carry — a re-run must never overwrite Meg's edits.
7. **Snapshots.** The six new `src/generated/wp-content/*.json` and the regenerated `releases.json` are committed. `home.json`, `epk.json` and `videos.json` also drifted on regeneration (Meg's edits since the last commit) and were **reverted** before commit (learning #69); the runner regenerates them on every build regardless.

**Verification.** Reader tests ran red before the readers existed (6 module-not-found), green after (46/46). Planted bugs: booking fact filter, collab group filter, format label guard, page-basics field swap each turned tests red; the reviews `>= 5` plant did not, a test was added for the equal-to case, the plant then turned exactly one test red; all restored, 47/47. Oracle test: every reader on the committed snapshot equals the strings in `hardcoded-strings.json` or the deleted config, with the one named exception (4350 row 3, Meg's). Rendered-text proof from a local production build is recorded in the PR.

**Consequences.** Easier: every field in Meg's dashboard now changes something on the site — the guide is true. Harder: `releases.json` carries ~41 KB of the Music page's raw body so the one paragraph parser can run at build; a future reader of that file should ignore `introHtml`. Two more pages (2931, 2939, 3742, 5, 20, 1847 were already tracked) fire rebuilds on save — no change to the dispatch list.

**Alternatives considered.** *Parse the intro in the fetch script* — rejected: a second copy of the paragraph parser (learning #234). *Keep the config files as fallbacks* — rejected: the fallback is how these fields went dead for twelve days. *A `kind` select only, no shape rule* — rejected: it would flip every existing row to Quote (the default) and break parity on `/music/shadows-of-a-ghost-town`.

## 2026-09-17 — Sprint 17: one "Page layout" control on every page, five block types

**Stage:** 03-build (Sprint 17 kickoff)
**Type:** Product · Architecture
**Status:** accepted — Levi's pick ("5", 2026-09-17) on the Sprint 16 §4 question

**Context.** Levi's third ask of 2026-09-17: Meg adds new content blocks and reorders the content on every page, with no dev work. Sprint 11 decision 1.4 (edit existing surfaces only; no page builder) was already superseded for one zone on Home (2026-09-10). This extends the same mechanism, not a page builder, to every page.

**Decisions.**
1. **One SCF Flexible Content field per route, `layout_<route>`,** in its own "Page layout" field group placed after the page's content groups. Its rows are (a) that route's **sections** as zero-content layouts (one row per section at most, with a "Hide this section" toggle) and (b) **five block types**: announcement, pull quote, video (Sprint 13, unchanged), plus **text** (a ★★★-labelled heading with paragraphs — the site's Liner Notes prose) and **photo** (an image with a caption, served through Jetpack Photon like the media gallery). Hero, page header, chrome and footer are outside the list.
2. **Empty field = today's page, byte-identical.** Rows Meg lists render first in her order; sections she has not listed follow in today's order; a hidden section is dropped. So adding one block never empties a page, and hiding is explicit. Duplicate or unknown section rows are dropped and logged at build.
3. **Route, not page, keys the field.** Page 4350 feeds two routes (the FYC campaign and the release page), so it carries `layout_fyc` and `layout_release`. Release pages share `layout_release`; each release page orders its own route.
4. **The registry is the single source.** `src/lib/page-layouts.ts` names every route's sections (id, label, help text). `scripts/wp-plugin/build-layout-groups.ts` generates the field-group JSON from it, and `--check` in `unit-tests.yml` fails any PR where the JSON and the registry disagree (learning #178).
5. **Home's existing `home_blocks` zone stays** as the "What's New" section; `layout_home` orders it like any other section. Nothing Meg has already added moves.
6. **New blocks get their a11y spec before their component** (`_config/design-system/a11y-spec.md`), tokens only, five states on anything interactive, reduced-motion path — Sprint 13 decision 5.
7. **Photo blocks hotlink through Photon**, not the build-time download pattern the hero and FYC sheets use: the media gallery already serves every WP photo this way (`media-photos.ts`), a download step would add a fetch surface to every save-triggered build, and an image field's URL is Meg's own upload on her own host.

**Consequences.** Easier: every page composes from one list Meg drags; a block is the same five things everywhere. Harder: eleven field groups and ~40 layouts of JSON, generated; a page's render tree becomes a registry lookup rather than plain JSX, so a new section is added in two places (registry + render map) and the check step exists to catch the third (the JSON). Plugin re-upload (1.5.0) is the human gate.

**Alternatives considered.** *Sections must all be listed once Meg touches the list* — rejected: one added block would hide the whole page. *One global field with every section as a layout* — rejected: Meg would see other pages' sections on every page. *Download block photos at build* — rejected per decision 7.

## 2026-09-17 — The last three old-theme pages are absorbed; the footer is on every page

**Stage:** 03-build (Sprint 18, filed beside Sprint 14)
**Type:** Architecture · Product
**Status:** accepted — Levi's instruction ("absorb into the site with the new theme"; "add the footer to all pages")

**Context.** After Sprints 16–17 the live site still sent visitors to three pages on the old Storefront theme: Photos (5520, from `/epk` "Hi-res photos" and the gallery's empty state) and the two review pages (5134 "Reviews: Shadows of a Ghost Town", 5339 "Kindred Spirits Review", from the release pages' review rows). The footer rendered only on Home.

**Decisions.**
1. **Review pages become `/music/<release>/reviews`, chosen by Meg's links.** `fetch-releases.mjs` reads every review row's link; one that points at a page on any host the site has lived on is fetched at build (title + body) and stored on the release row as `pressPages`. The reader rewrites that row's link to the live route; the route renders each page's body as typed blocks — paragraphs with their outlet links, a blockquote as the site's pull-quote panel, images through the gallery's Photon rules — never raw HTML (`src/lib/press-page.ts`, tested). A new review page needs no code: Meg links it from a review row. A linked page that cannot be read is skipped with a warning and the link stays as typed.
2. **Photos is already the gallery.** `/media#media-photos` renders every image on the page; the EPK button and the gallery empty state pointed at the old theme out of habit. Repointed; the empty state now says "reload the page".
3. **Plugin 1.5.1 maps the three pages** (View/Preview/redirect) and adds the two review pages to the rebuild list. Hardcoded ids, tested; the site side is link-driven.
4. **Footer moves to the root layout**, gated with the chrome (the playbook shell keeps its own frame). Home's DOM changes by the footer leaving the page wrapper; it renders the same.

**Consequences.** Easier: no visitor path leads to the old theme except commerce and tickets. Harder: `releases.json` carries the review pages' HTML (~5 KB); a review page linked from two releases is fetched once and rendered on both. The proof PNGs from Sprint 17 were removed from the repo on Levi's instruction; the PR's preview URL is cited instead (learning #28).

**Verification.** Parser tests red then green (4), 59/59; oracle updated for the rewritten hrefs. Local build: text diff of every route against production reads only the intended changes (footer on every non-Home route, the EPK button's target) plus live data; the two new routes render every block of their WordPress pages.

## 2026-09-17 — Site-wide favicon set and default OG image, from the new mark

**Stage:** 03-build
**Type:** Content · Architecture
**Status:** accepted — Levi's instruction

**Context.** `public/images/favicon/m-logo.svg` (the "M" monogram, 512×512, `#3B1B34` card) and `public/images/OG/OG-image.png` (1200×630 "Meghan Clarisse" lockup) were dropped into the repo as new brand assets with no site wiring. The site had no favicon beyond Next's default `src/app/favicon.ico` and no default social-preview image; only the FYC campaign page (`src/app/fyc/shadows-of-a-ghost-town/page.tsx`) and the `/megs-playbook` PWA shell had their own `icons`/`openGraph`.

**Decisions.**
1. **Favicon set generated from the SVG**, all into `public/images/favicon/`: `favicon.svg` (copy of the source mark), `favicon.ico` (16/32/48 multi-res, via sharp + ImageMagick), `apple-touch-icon.png` (180), `icon-192.png`, `icon-512.png`, `site.webmanifest`. `src/app/favicon.ico` (the Next.js file-convention route) is kept in sync with the same `.ico` so a direct `/favicon.ico` request matches the `<link>` tags.
2. **Manifest name/colors follow the `/megs-playbook` manifest's convention**: `name: "Meghan Clarisse Cave"`, `short_name: "Meg C"`, and `background_color`/`theme_color` set to the site's `--mc-bg` (`#241420`) rather than the icon card's own `#3B1B34` — the manifest describes the *site* chrome, not the icon artwork.
3. **`OG-image.png` renamed to `og-image.png`** (case-only rename) — the connected macOS folder is case-insensitive, but the deploy target (Vercel/Linux) is not, so the asset must exist under the lowercase path it's referenced by.
4. **Wired at the root layout** (`src/app/layout.tsx`): `metadata.icons`, `metadata.manifest`, and a default `metadata.openGraph`/`metadata.twitter` using `og-image.png`. Next.js metadata does not deep-merge `openGraph` across a layout/page pair, so this is a **default that every page inherits except where a page already sets its own** — the FYC page's release-specific OG image, and `/megs-playbook`'s own PWA `icons`/`manifest`, are untouched and continue to take precedence on their routes.

**Consequences.** Easier: every route gets a real favicon and a branded social-preview card with no per-page changes. Harder: a future page-specific OG image still has to set `openGraph` in full (title/description/images) since Next won't merge just the image in.

**Verification.** `npx tsc --noEmit` clean. Rendered `icon-512.png`/`apple-touch-icon.png`/`og-image.png` visually — gradient, drop shadow, and text all intact at each size.

## 2026-09-23 — Not pursuing a public release of Meg's Playbook; IP-conversation precondition no longer applies

**Stage:** pre-Gate-1 (idea vetting, follow-up to the 2026-09-03 council verdict)
**Type:** Product / strategic decision
**Status:** resolved — not proceeding
**amends:** 2026-09-03 "Council verdict: PARK stands; 'enter your Claude subscription
credentials' mechanism KILLED; unpark trigger amended and premortem-hardened" — this
entry closes out that verdict's unpark path rather than advancing it.

**Context.** The 2026-09-03 council verdict PARKed public multi-tenant release of Meg's
Playbook (taking it to market for other creators/industries) and set an amended unpark
trigger requiring, among other preconditions, "(0) counsel-drafted IP instrument signed
with Meghan, target 2026-09-20, hard kill in this log if unsigned by 2026-11-30." Tracked
as WQ-033 (P0, Levi-owned). The 2026-09-18 resume-runner re-verified at the destination
that no IP instrument existed in this file as of that date; the 2026-09-20 target passed
unmet, surfaced as Flag item 15 in the 2026-09-23 COO audit.

**Decision.** Levi is not pursuing a public release. Meg's Playbook (`/megs-playbook`)
remains Meghan's own tool — visible/viewable by anyone who reaches the unlinked,
noindexed route, but not shipped, marketed, or monetized as a product for other
creators or industries. The 2026-09-03 verdict's PARK therefore does not need to be
unparked: there is no public-release path being pursued, so its entire precondition set
(0)–(11), including the IP-instrument precondition, no longer applies. This is not a
KILL of the underlying idea (the council's PARK-not-KILL judgment stands as a historical
record) — it is Levi choosing not to walk the unpark path at this time.

**Consequences.** Easier: no counsel spend, no IP-instrument conversation with Meghan
needed on any deadline; the product keeps shipping for Meghan's own use under Sprint
16–18's ongoing work with no strategic ambiguity hanging over it. Harder: none of the
2026-09-03 verdict's market research (industries ranked, pilot design, pricing) carries
forward automatically if a public release is reconsidered later — it would need
re-verification against however much time has passed.

**Alternatives considered.** *Re-date the 2026-09-20 target and keep pursuing the IP
conversation* — rejected; Levi's instruction was to close, not extend. *Treat this as a
KILL of the product idea* — not what Levi said; the product continues to exist and be
used by Meghan, only the public-release path is not being pursued.

**Reconvene signal.** None set. If a public release is reconsidered in the future, it
re-enters as a new brief against the 2026-09-03 council's fact base, re-verified for
currency, not as a resumption of WQ-033's expired precondition.

## 2026-09-23 — Shared sections are edited from every page that shows them, stored once on the page that keeps them

**Stage:** 03-build (post-Sprint-18 editability follow-up)
**Type:** Architecture / CMS editing model
**Status:** accepted — plugin 1.6.0, pending Levi's upload

**Context.** Six sets of Meg's fields show on more than one page of the live site but are edited on only one page, which is often not the one she is looking at: the press-kit downloads (kept on Press Kit, also on Home), her bio and pull quote (Home, also The Story on Press Kit), the release list and artist profiles (Music, also Home and Press Kit), the videos (Videos, shown on Home and Media), the two Live Format cards (Solo Acoustic / Full Band, shown on Music) and Work With Me (Collabs, shown on Music). Levi found this looking for the press-kit rows on Home. Three options were put to him: (A) move shared content to one "Site Content" screen and signpost it from each page; (B) put an editor for shared content on every page that shows it, saving to one copy; (C) signposts only. ACF's Clone field was ruled out first: it copies the field definition, not the value, so Meg would type into a second copy the site never reads.

**Decision.** Levi chose **B**. Storage does not move — each set stays on the page that keeps it today, so the site's build (`scripts/fetch-wp-content.mjs`) and every front-end reader are unchanged. The plugin adds, on every other page that shows a set, a meta box titled "<sections> — shared with <pages>" that renders the same fields with the kept page's values and saves them back to that page (`acf_save_post( <kept page>, <box values> )`, limited to that set's field keys, behind a per-box nonce and `edit_post` on the kept page). The kept page's own copy says where else it shows. Sections whose content no field can hold (the Sample Set List and Photos pages' own text, Events, Products) get a "Sections edited somewhere else" box with a link.

What is shared is declared once: each section in `src/lib/page-layouts.ts` names its `source`; `scripts/wp-plugin/build-shared-sections.ts` turns that into `wp-plugin/megc-site-content/shared-sections.json`, failing the build when a named field is not in a field group on that page; `npm run layout:check` (CI) fails when the JSON drifts. The PHP names no page or field.

**The hazard B adds, and its guard.** One copy edited from several pages can be overwritten from a page opened before someone else's change — and the block editor never reloads meta boxes, so every later save of that page re-sends what it first loaded. Every editor for a shared set (box or the kept page's own fields) carries a token of the stored values it opened with. A save whose token is out of date keeps the newer stored version: the box is not written, or the set is taken out of ACF's save on the kept page. The person sees an editor notice straight after that save and a note on the section when they reload. The same person's own earlier saves from the same page are followed through a 20-entry history, so saving twice without reloading works.

**Consequences.** Easier: Meg edits a section wherever she sees it; no page has to be remembered as "where X lives". Harder: the editor pages are longer (Home gains three boxes); the plugin now carries a save path of its own beside ACF's, which an SCF/ACF upgrade could affect — it is covered by `tests/shared-sections.test.php` (pure helpers, CI) and was verified end to end in a real WordPress 7.1.2 + Secure Custom Fields 6.9.5 block editor (edit from Home lands on Press Kit; second save without reload lands; added row lands; stale Press Kit tab and stale Media box both held back with a notice; REST read that the build uses carries the change; degrades to nothing with SCF off). Two tabs of the *same* page by the same person still behave as WordPress always has: the last save wins.

**Alternatives considered.** A — one copy on a Site Content screen, read-only previews elsewhere: rejected by Levi in favour of editing in place. C — signposts only: cheapest, rejected as leaving the "where does this live" question in place. ACF Clone fields: rejected, a second copy the site never reads. Moving storage to an options page under B: rejected, it would change every front-end reader and migrate live data for no gain to Meg.

**Not in scope.** The footer's social links and the site photo stay on Home → Site Basics: the registry does not count chrome or the footer as sections, and every page already has its own photo field. The press-kit row thumbnails (Levi's original question) are a separate change.

## 2026-09-23 — Press-kit thumbnails are drawn from the download itself at build, not kept in a field

**Stage:** 03-build (post-Sprint-18 editability follow-up)
**Type:** Architecture / content pipeline
**Status:** accepted

**Context.** The home page's Electronic Press Kit shows a small picture beside each download. It has always been the site photo, the same for every row, so it says nothing about the file. Levi asked for each picture to show the file a visitor downloads, and ruled out a thumbnail field in WordPress: a second thing for Meg to keep in step would drift the first time she replaced a PDF and forgot the picture.

**Decision.** Draw the picture from the file on every build. `scripts/fetch-epk-thumbs.mjs` runs after `fetch-wp-content.mjs` (which writes the press-kit rows to `src/generated/wp-content/epk.json`), downloads each row's file, and renders page 1 of a PDF (pdfjs-dist on @napi-rs/canvas) or the uploaded image, cropped to the 112×145 frame from the top of the page, as WebP at 224 and 336 px wide into `public/images/epk-thumbs/` (gitignored). `src/generated/epk-thumbs.json` maps each file URL to its pictures; `EPK.tsx` reads it through `src/lib/epk-thumbs.ts` with a `srcset`. The file name carries the attachment id and a hash of the file's URL, modified time and size, so a replaced PDF gets a new name and no cache serves the old picture. Every save of the press-kit rows (on the Press Kit page, or the shared box on Home) already rebuilds the site, and the nightly rebuild covers a file replaced in the Media Library without a page save.

**Failure policy.** A file that cannot be downloaded after retries fails the build, like every other build-time WordPress read. A file that downloads but cannot be drawn (a damaged or encrypted PDF, or an error page served in its place — checked by the `%PDF-` header) keeps the site photo for that row and prints a GitHub Actions warning naming the file; the picture is decoration and does not hold back Meg's other saves. A row that links somewhere instead of holding a file (the Sample Set List today) keeps the site photo: there is no file to draw.

**Consequences.** Easier: the picture cannot go stale and Meg has nothing extra to do. Harder: two build dependencies (pdfjs-dist, Apache-2.0; @napi-rs/canvas, MIT, prebuilt for the Linux runner) and one more download per build (the EPK PDF is about 1.1 MB). Tests: `scripts/lib/epk-thumbs.test.mjs` (8), including a real PDF rendered to pixels; planted-bug check — dropping the modified time from the name, or letterboxing instead of filling the frame, each turns a test red.

**Alternatives considered.** A thumbnail image field per row: rejected by Levi, it drifts from the file. WordPress's own PDF previews (Imagick + Ghostscript on the host): depends on the host's image stack and does not appear in the ACF file data this site reads. Rendering in the visitor's browser: ships a PDF renderer and the whole PDF to every home-page visitor for a 112-pixel picture. Rendering with poppler (`pdftoppm`) on the runner: needs a system package installed on every build; the npm route is self-contained.

## 2026-09-23 — Music page shows the home page's Electronic Press Kit in place of Live Formats

**Stage:** 03-build (post-Sprint-18 content change)
**Type:** Content / scope
**Status:** accepted

**Context.** Levi asked for the Live Formats section on the Music page (the Solo Acoustic and Full Band cards) to be removed and replaced with the Electronic Press Kit section from the home page.

**Decision.** The Music route's `live-formats` layout section becomes `press-kit`, in the same slot, rendering the same `EPK` + `BootScene` pair as Home inside a local `.bootWrap` (plum ground at content level, so the fixed Music backdrop does not paint over it). The section names the shared `PRESS_KIT` source, so the press-kit rows stay one copy on the Press Kit page (608) and the generated plugin JSON gives Music an editor box for them. Plugin 1.6.1, JSON only. Music's saved layout is empty today, so the registry order applies and nothing Meg saved is dropped.

**Consequences.** The Live Format field group (pages 2931/2939), `src/lib/formats-content.ts`, `src/app/music/FormatCard.tsx` and the `.format*` rules in `music.module.css` no longer feed any page. They are left in place for a separate cleanup: removing the field group hides fields from Meg's dashboard and deleting files is an always-ask call.

## 2026-09-23 — Retire the Live Formats code and the Live Format field group

**Stage:** 03-build (post-Sprint-18 cleanup)
**Type:** Content / editability
**Status:** accepted — supersedes the "left in place" consequence of the entry above

**Context.** Since PR #158 the Music page shows the Electronic Press Kit where Live Formats was. The reader, card component, styles, generated snapshots and the *Live Format* field group on pages 2931 (Solo Acoustic) and 2939 (Full Band) fed no page. Studio learning #255: a populated field that renders nothing must not stay editable, or Meg edits text nobody sees. Removing the group hides fields from Meg's dashboard and deleting files is an always-ask call; Levi confirmed both on 2026-09-23, including dropping the two pages from the rebuild list.

**Decision.** Delete `src/lib/formats-content.ts` (+ test), `src/app/music/FormatCard.tsx`, the `.formats`/`.format*` rules and `format-fade` keyframes in `music.module.css`, the `LIVE_FORMATS` oracle assertion, the `solo-acoustic`/`full-band` fetch surfaces and their `src/generated/wp-content/*.json` snapshots, and `acf-json/group_megc_live_format.json`. Plugin 1.6.2: 2931/2939 leave `megc_site_content_page_ids()`, so a save there no longer rebuilds the site. Their live route becomes `/music` (was `/music#music-formats`, an anchor that no longer exists) rather than null: the pages stay published, and null would hand them back to the old theme. `tests/live-routes.test.php` pins both.

**Consequences.** Meg's saved `format_label`/`format_blurb` values stay in postmeta; restoring the JSON file brings the boxes back with them. The WordPress pages themselves are untouched. `scripts/wp-migrate/migrate-content.ts` still names 2931/2939: it is the one-off 2026-09-05 migration record, not a live reader, and is left as history. Plugin zips under `wp-plugin/` are not rebuilt here, as with 1.5.x–1.6.1.
## 2026-09-23 — The WordPress plugin updates itself from GitHub releases; the release workflow pushes the install

**Stage:** 03-build (post-Sprint-18 operations)
**Type:** Architecture / delivery pipeline
**Status:** accepted — plugin 1.7.0, one final by-hand upload pending Levi

**Context.** Every plugin version so far (1.2.0 → 1.6.2) reached the live WordPress as a zip Levi built and uploaded in wp-admin, and 2026-09-23 alone produced three. Meg's content edits never need a plugin change; only code changes do, and each one has cost a manual upload. Levi approved the design on 2026-09-23.

**Decision.** Four parts, all in this repo, no third-party updater library:

1. **Self-update.** The main file carries `Update URI: https://github.com/The-Shokunin-Crafthouse/megcmusic-site` and `wp-plugin/megc-site-content/self-update.php` hooks `update_plugins_github.com` (WordPress 5.8+). It reads `GET /repos/…/releases?per_page=20` (the repo is public, no token), keeps the newest published, non-draft, non-pre-release `plugin-v<x.y.z>` release that carries `megc-site-content.zip`, caches the answer in a transient (six hours; a failed read fifteen minutes; *Check again* drops it), and offers it only when the version is strictly higher than the header on disk and the package URL is under this repo's `releases/download/`. Never a downgrade, never a package from anywhere else. A `plugins_api` filter feeds *View version details* from the release notes.
2. **Release on merge.** `.github/workflows/wp-plugin-release.yml` runs on push to main under `wp-plugin/megc-site-content/**`. It proceeds only when the header `Version:` changed against the previous main commit, and only after `wp-plugin-lint.yml` (now also a `workflow_call`) passes. It zips the folder so the zip holds `megc-site-content/megc-site-content.php` at the top level (tests left out), re-reads the zip to prove the layout and version, and publishes the release `plugin-v<version>` with the zip, notes taken from the README's version-history entry. Idempotent on re-run.
3. **Push install, no wp-cron.** `POST /wp-json/megc/v1/self-update` (capability `update_plugins`) fetches the release fresh, seeds the `update_plugins` transient with it, and runs `Plugin_Upgrader::bulk_upgrade()` — the same path as the Plugins screen's *Update now* — under `WP_Ajax_Upgrader_Skin`, answering `{ ok, updated, installed, previous, latest, errors }` with the version re-read from disk. The workflow calls it with the `megc-automation` application password (`WP_APP_USER` / `WP_APP_PASSWORD`, as `wp-ops.yml`) and fails unless `ok` is true and `installed` is the released version; a `rest_no_route` reply names the bootstrap. *Update now* in wp-admin stays as the by-hand fallback.
4. **Fail safe.** Every hook body is exception-wrapped; every error is logged with the `megc-site-content:` prefix; a failed lookup offers nothing. wp-admin cannot be taken down by the update check.

**Why the route seeds the transient itself.** `Plugin_Upgrader::bulk_upgrade()` installs whatever `update_plugins` says. Filling that through `wp_update_plugins()` would tie the push install to api.wordpress.org answering (it returns early when that call fails); seeding the one entry directly makes the install depend on GitHub alone.

**Why the release list, not `/releases/latest`.** `latest` is whatever release was published most recently, of anything. Filtering the list on the `plugin-v` tag and the zip asset keeps a future site release, a draft or a pre-release from ever being offered to WordPress.

**Bootstrap.** The live plugin (1.6.x) has no route, so the first run of the workflow after this merge publishes `plugin-v1.7.0` and then fails at the install step by design. Levi uploads that release's zip once in wp-admin (*Replace current with uploaded*); every later version installs itself. The workflow's `workflow_dispatch` with *dry_run* off is the by-hand "install now" and the way to confirm the bootstrap.

**Rollback.** Upload an older release's zip by hand (the updater never downgrades, so it stays), then revert on main with a higher version to make it stick. Deactivating the plugin stops everything it does without removing anything.

**Verification.** `tests/self-update.test.php` (44 assertions: tag → version, release pick, newer-only, package origin, the offer) was committed before the code and recorded red in the lint job (run 35914970127, "Failed opening required self-update.php"), then green. `scripts/ci/test/wp-plugin-release.test.sh` (29 checks) proves the release script's version gate, x.y.z refusal, zip layout, notes and reply reading against a fixture repo, in `unit-tests.yml`. The workflow's dry run (a pull request touching the plugin, or `workflow_dispatch` with *dry_run* on) runs version → lint → build and uploads the zip as an artifact; it never releases or calls the live site. No real release was created and the live route was not called from this work: live prod is Levi's call.

**Alternatives considered.** A GitHub-updater library (e.g. plugin-update-checker): rejected, one more dependency for a filter WordPress has shipped since 5.8. Auto-updates via WordPress's own `autoupdate` flag: rejected, it runs on wp-cron, which this host loses. Installing from a branch archive (`archive/refs/heads/main.zip`): rejected, the zip's top folder would be `megcmusic-site-main` and the whole repo; a release asset is built to the plugin's shape and pinned to a version. A `release` event workflow: rejected, releases created with `GITHUB_TOKEN` do not fire other workflows, so the install lives in the same run.

## 2026-10-08 — Shows split on each show's UTC end, over the full archive; never TEC's `now`

**Stage:** 03-build (post-Sprint-18 operations)
**Type:** Data / correctness
**Status:** accepted

**Context.** Levi reported two faults. Past Shows was empty. A show on 2026-10-07 (18:30–20:30 MDT) left the site after it started and before it ended. Both came from the `now` keyword in the TEC REST bounds. TEC expands `start_date=now` to the start of the UTC day (at 19:13 MDT on 2026-10-08 it sent `start_date=2026-10-09 00:00:00`), so every Denver show dropped off Up Next at 18:00 local. `end_date=now` with no `start_date` defaulted the start to now as well, so the past query matched 0 of 397 shows. The WordPress site timezone is already `America/Denver` (`timezone_string` on the REST root) and the events carry `America/Denver`; the setting does not reach TEC's `now`.

**Decision.** Fetch the whole archive once over a fixed `start_date=2000-01-01&end_date=2100-12-31` window (`ARCHIVE_WINDOW`, 412 shows, 9 pages of 50, TEC's cap) and split it in `src/lib/show-split.ts`. A show is upcoming while its `utc_end_date` is later than now, compared as UTC text. The server renders the split at render time. `ShowsSection` gets the unsplit list and `splitAt`, splits against `splitAt` for hydration, then re-splits against the visitor's clock on mount, so a cached or ISR page never hides a show mid-set or lists an ended one. Events are slimmed to the fields the cards and calendar button read (~2.7 KB to ~0.3 KB each). Home ships upcoming plus the 7 most recent past shows. The browser fallback caches the raw archive under one key and splits on read.

**Consequences.** /shows and home each make 9 archive requests at build instead of 1 to 2. Next's fetch cache shares identical URLs between the two pages. One local render stalled at 50 s while the host answered slowly, then recovered at about 1 s a page; if build-time stalls recur, cap the page concurrency. A show stays upcoming until its end time, so Up Next lists a show that is in progress.

**Verification.** `src/lib/show-split.test.ts` was committed red before the module existed, then green (7 tests, including the 2026-10-07 mid-set case and the exact end instant). Local dev: /shows Past Shows lists 2026-10-07 first, Up Next lists 15; home lists 7 per tab.

## 2026-10-08 — The shows archive is a prebuild snapshot; the browser refreshes upcoming with one request

**Stage:** 03-build (post-Sprint-18 operations)
**Type:** Performance / data layer
**Status:** accepted
**Amends:** 2026-07-03 "Browser-side events fallback" (the fallback stays, for an empty server render only)

**Context.** After the 2026-10-08 split fix, production /shows and home carried no show in their HTML. Static generation in the deploy took 2.6 s, so the page's own TEC fetch failed fast at build. Two possible causes, not yet told apart: the build reads `EVENTS_API_URL` before `NEXT_PUBLIC_WP_ORIGIN`, and the pre-cutover value of that variable pointed at the apex, which now answers 403; or the runner is refused by the events endpoint. The visitor saw skeleton rows while the browser read the full archive (9 requests of 50, TEC's cap). Levi asked for faster shows.

**Decision.** Read the archive in the prebuild, as `fetch-wp-content.mjs` does for page content. `scripts/fetch-events.mjs` writes `src/generated/wp-content/events.json` (412 slim shows, 165 KB, 3 pages at a time with `withRetry`) from `NEXT_PUBLIC_WP_ORIGIN` only, and home and /shows import it. On load, `ShowsSection` refreshes shows starting 3 UTC days back with one browser request (`fetchUpcomingBrowser`, session-cached) and merges it in with `mergeRefresh`. TEC's `start_date` bound filters on the event's own `start_date`, so build shows before the window stay and every show in the window comes from the refresh: a show added, moved or cancelled since the build lands. `slimEvent` and `ARCHIVE_WINDOW` move to `src/lib/tec-archive.mjs` so the bare-node script and the app share one copy. `src/lib/api/events.ts` keeps only the types; `EVENTS_API_URL` is no longer read.

**Why the prebuild fails soft.** Every other prebuild script fails the build. This one logs a `::warning::` and deploys the committed snapshot, because the browser refresh still delivers current upcoming shows, and it is not yet proved that the runner can read the events endpoint. A hard failure there would block every deploy. Revisit once the deploy log shows the script's "wrote … (N shows)" line.

**Consequences.** The lists are in the first paint: local dev /shows serves 265 KB (31 KB gzipped) with every show in the HTML, no skeleton, one 1 s background request. Past shows are as fresh as the last deploy (push, page-save dispatch, nightly 09:00 UTC). A show Meg adds that ends before the next deploy appears in Past only after that deploy. The `EVENTS_API_URL` variable in the Vercel project is dead and can be removed.

**Result on the PR preview (run 37878182925).** The prebuild logged `wrote src/generated/wp-content/events.json (412 shows)`: the runner reads the events endpoint. The empty production build therefore came from the stale `EVENTS_API_URL`, the one input this change stops reading. The soft failure stays as cheap insurance.

**Verification.** `show-split.test.ts` gained the window and merge tests, committed red (e30a541) and then green: added, moved and cancelled shows. Local dev: home and /shows HTML contain the Oct 7 and Oct 10 shows; with the session cache cleared, the browser makes one TEC request (`start_date=2026-10-06`); no console or server errors.

## 2026-10-10 — Outreach: API responses are `no-store`, and the Playbook service worker never caches `/api/outreach/*`

**Stage:** 03-build (outreach, Phase 2 operations)
**Type:** Bug fix · Data freshness
**Status:** accepted

**Context.** The 2026-10-06 weekly run reported that its first prospect-list and dashboard reads came back missing the 2026-09-24 and 2026-09-29 activity, and that a re-read minutes later was correct. Server-side caching was ruled out: every outreach route is already `force-dynamic`, and live `GET`s of `/api/outreach/summary` and `/run-state` on both hosts return `x-vercel-cache: MISS`, `age: 0`. The remaining store is the Playbook PWA service worker (`src/app/sw.ts`), which served all `/api/*` with `NetworkFirst` and an 8 s `networkTimeoutSeconds`. NetworkFirst falls back to its cache on a slow response, not only an offline one, so a cold function plus a Supabase free-tier wake-up on the run's first call returns whatever that origin cached on its last visit, silently and with a 200. That matches the signature (stale first read, correct retry once warm). Separately, outreach responses carried Vercel's default `public, max-age=0, must-revalidate`, which still permits intermediaries to store them.

**Decisions.**
1. **`ok()` / `fail()` in `src/lib/outreach/http.ts` set `Cache-Control: no-store, max-age=0`.** Every outreach route responds through these two helpers, so this covers all of them.
2. **The service worker routes `/api/outreach/*` through `NetworkOnly`**, registered ahead of the general `/api/*` NetworkFirst rule (Serwist takes the first matching rule). Other API routes keep NetworkFirst; their offline-dashboard trade-off is unchanged.

**Rationale.** The weekly run selects follow-up recipients from these reads. A stale list can resend to someone who already replied or skip someone who is due, so a slow or failed read (which the run reports and retries) is strictly better than a fast wrong one. The outreach tab loses its offline fallback, which it never meaningfully had: it is useless without live state. Decision 2 is the load-bearing half: Serwist decides what to cache from the response status alone and ignores `Cache-Control`, so the `no-store` header by itself would not have stopped the worker replaying a stale read. The header is defence in depth for the browser HTTP cache and any proxy.

**Verification.** `tsc --noEmit` clean apart from the pre-existing stale `.next/**/validator.ts` artifacts; `sw.ts` type-checked on its own against the webworker lib. Guarded by `src/lib/outreach/http.test.ts` (every helper returns `no-store`) and `src/app/sw.test.ts` (compiles the real worker, dispatches fetch events against stubbed worker globals, and asserts outreach reads open no Cache Storage bucket while other API reads still open `pb-api`); both fail against the pre-fix code. Post-deploy: confirm `cache-control: no-store` on `/api/outreach/summary`, and that a browser which has visited `/megs-playbook` picks up the new worker (`skipWaiting` + `clientsClaim` are already on, so one page load activates it).

**Still open.** Responses already sitting in a browser's `pb-api` cache are not purged; they simply stop being served for outreach paths once the new worker activates.

## 2026-10-14 — The dashboard shows the whole page: Page layout pre-filled, every section says where it is edited, a Links block

**Context.** On the Shadows of a Ghost Town FYC page (WP 4350) the live site rendered six sections while the dashboard's Page layout list showed only the rows someone had added. The resolution rule from 2026-09-17 (listed rows first, unlisted sections after in registry order, empty list = today's page) was correct and is unchanged, but it left Listen and More on the live page and nowhere in the editor, and the row Levi added for More offered only *Hide this section* because the section's links were code. Levi's directive: everything on the live site shows in the admin page for Meg to edit.

**Decisions.**
1. **The editor pre-fills the list** (`wp-plugin/megc-site-content/page-layout.php`, plugin 1.8.0). `acf/load_value/type=flexible_content` at priority 20 (after ACF's own row expansion) appends one row per section layout the field offers that is not already listed, in layout order, for every `layout_*` field — admin only, never on a REST read or AJAX call. Nothing is stored until Meg presses Update; the site's resolver sees the stored value as before, and a pre-filled list that is then saved resolves identically to the empty one it replaced (listed in registry order = registry order). Pure helper `megc_layout_prefill()`, tested in `tests/page-layout.test.php`.
2. **Every section row says where its content is edited.** `LayoutSection.where` in `src/lib/page-layouts.ts`; the generator writes `help + where` into the row's help line. A section with a `source` says nothing extra (the shared editor box or link already says it); one with neither is told "in this page's own boxes above". The FYC rows name the FYC Campaign box and the field under it.
3. **Listen is a shared editor.** The FYC Listen section's `source` is the Music page's `artist_spotify` / `artist_apple` / `artist_amazon`, so both FYC pages get a *Listen — shared with Music* box (ADR 2026-09-23 machinery, nothing new in PHP). The set `5562-artist_spotify` overlaps `5562-releases`; each keeps its own token, so an edit from one may hold back a concurrent edit from the other with the usual "not saved" note — the correct outcome.
4. **More is a field.** `more_links` repeater (label, url) on the FYC Campaign group; empty keeps the three defaults (The album from `album_link`, Press kit, Contact). A megcmusic.com address goes site-relative; any other stays whole and opens in a new tab. `moreLinks()` in `src/lib/fyc-content.ts`, tested.
5. **A sixth block, Links**, on every page's list: a heading plus a repeater of (button text, address). It renders as the FYC Listen section verbatim — ★★★ heading, 760px measure, pill buttons with the arrow — as its own section at the section rhythm, like Text, never inside a block run (`LinksBlock.tsx`, `PageLayout.tsx`). A row missing text or address is dropped; a block with no heading or no complete row renders nothing (the Sprint 13 rule). Levi's ask on the day: a one-off set of links Meg can drop at the top of the FYC page.

**Rationale.** The 2026-09-17 "empty list is today's page" rule optimised for the site's safety and made the editor lie by omission. The cheapest honest editor is one whose list is the page: pre-filling at load changes what Meg sees and nothing about what is stored or built. The rest follows learning #255 (a populated field group is not a wired surface; name each group's reader): a section that cannot be edited anywhere is the same defect, so each row now names its reader's source, and the two FYC sections that were code became fields.

**Verification.** `npm run layout:check` clean (10 groups, 6 shared sets, 10 boxes, 4 links). Unit tests: `blocks.test.ts` (links block), `fyc-content.test.ts` (More links), `page-layout.test.ts`, `shared-sections.test.ts` pass; `tests/page-layout.test.php` runs in `wp-plugin-lint.yml`. `tsc --noEmit` clean. Not proven here: the editor render of an appended row with no sub-field values (expected: ACF falls back to the sub-field default, hidden off) — check on 4350 after the plugin self-updates, per README 1.8.0 *Verify*. The three test failures in this VM (`epk-thumbs` → sharp, two `sw.test.ts`) fail identically on main here and are the macOS `node_modules` on Linux (learning #211); CI is the record.

**Still open.** Section headings ("What People Are Saying", "Listen", "More") are still code. Making them fields is a separate decision: each is also an `aria-labelledby` anchor and a SectionLabel, and nothing asked for it today.

## 2026-11-05 — Show Robot reads Location: and Type:, shows 12-hour times, and a City: correction actually lands

**Context.** Meg's first show email of the season used `Location:` for the city and had no way to say solo/duo/band; the parser dropped the city silently, so the draft venue was created without one. She also asked for 6:00pm-style times in the confirm email instead of 18:00. Reading the reply path showed a latent bug: a reply of just `City: X` passed the "has an updatable field" gate and then changed nothing.

**Decisions.** (1) Aliases `location`/`town` → city; `type`/`format`/`lineup` → type, normalized to solo | duo | band (free text kept as written). (2) Type becomes the first line of the TEC event description ("Solo show — <notes>"); no new WP field. (3) Confirm emails render times as 12-hour + "Mountain"; storage stays 24h. (4) A `City:` correction with no `Venue:` **never edits a venue**. Venue records are shared by every event at that venue (`resolveVenue` reuses by name), so editing one would rewrite past and published shows past the YES gate. Instead it repoints *this* event at a venue with the same name and that city, reusing one if it exists and creating it otherwise, then re-reads the event and throws unless the new venue stuck. A venue-less event or an online show gets an ask-back email instead of a silent no-op. (5) Notes-only and Type-only corrections merge with the existing description (`splitDescription` ⇄ `describe`) rather than replacing it. (6) The write decision lives in pure `planReplyWrites`, so the selftest pins it; the I/O wrapper only executes the plan.

**Verification.** `SELFTEST=1 node scripts/show-pipeline/pipeline.mjs`: 13 new assertions, covering parse, normalization, description round-trip, 12-hour display, the reply gate, every `planReplyWrites` branch, and `confirmBody` output. Mutations of the City branch, the gate's `type`, the 12-hour email and notes-merge each turn it red (Evaluator M7, M8 and M9 were green before). Revised after the 2026-11-05 Evaluator FAIL on PR #175. Not proven here: `POST /venues` and event repoint against live TEC (WP blocks datacenter IPs). The destination re-read throws loudly if the repoint doesn't land.

**Still open.** A City correction leaves the old name-only venue in TEC (harmless, unused by this event). Pre-existing: `Time: 8-10pm` stores 08:00, because the bare-hour evening rule covers only 1–7. The confirm email now shows that as "8:00am", so it's visible. Separate follow-up.
## 2026-11-05 — EPK in the site nav; Meg's one-sheet PDF featured on /epk

**Context.** `/epk` has been live since Phase 3 but was never in `NAV_ITEMS`, so visitors could only reach it from links. Meg asked for it in the menu and for her Canva one-sheet (`Meghan-Clarisse-EPK-1.pdf`, 1 page, Sept 2026) to be on the page.

**Decisions.**
1. **Nav:** `{ label: "EPK", href: "/epk" }` between Poetry and Booking (the EPK → book flow). Shared by desktop nav and mobile menu; verified 9 items fit at 1024px.
2. **One-sheet:** the PDF and a 110-dpi JPEG preview ship from `public/press/`, rendered as a featured block (preview + *Download PDF* + *View full size*) at the top of the Press Kit section, so it moves with that section in Meg's Page layout order. Served from the front-end, not WP, because the WP host blocks datacenter reads.

**Rationale.** Smallest change that gets the file live today. The WP-native path (attach to a Press Kit `kit_items` row) still works and is how she'd add the Solo/Full Band kits; the one-sheet is a code constant to swap when she updates it.

**Still open.** The page's WP facts (Based: Front Range; Formats: Solo Acoustic · Full Band) differ from the one-sheet (Denver-based; Solo · Duo · Full Band) — Meg's call in WP.

## 2026-11-05 — EPK nav + one-sheet, revised after the Evaluator FAIL on PR #173

**C-1 nav overlap.** Nine items made the desktop pill 647px wide (Open Sans), but at 768 only 548px clears the pinned logo. Fix: a **768–1023 tablet band** in `Nav.module.css` with gap `--mc-space-1`, inline padding `--mc-space-3` and links at 0.875rem, giving a 485px pill with 71px of clearance at 768. Breakpoints are unchanged: the mobile menu still ends at 767 and the full-size pill starts at 1024. Measured with real Open Sans (fontsource, injected) at 768, 800, 880, 1000, 1023, 1024, 1280, 1440 and 1920. Snapshots are in `previews/pr-173-epk/`. `navItems.test.ts` pins the count at nine, so a tenth item fails a test instead of quietly re-breaking 768.

**Blocklist (outline pills / arrow icons).** *Download PDF* is now the filled `.cta`, with no icon and the file size in the label. *View full size* is a plain underlined text link with a screen-reader new-tab notice. No exception logged; none needed.

**States + tokens.** The preview card has default, hover, active and focus-visible states (disabled is N/A). It rests on `--mc-shadow-card` and lifts to `--mc-shadow-card-hover`. The raw 420px max-width became `min(100%, 26.25rem)`.

**PDF.** The Info Title is rewritten to "Meghan Clarisse - EPK One-Sheet" and the stale Canva XMP (which carried the template name) is dropped. The page render is byte-identical to the previous preview.

**Tests.** Tests-only commit first. Red run: against `origin/main`, all 3 new tests fail (nav entry, nav count, one-sheet module). After the fix, 103/103 pass. Planted bugs (`/epkx`, `missing.pdf`) both turn the suite red. `ONE_SHEET` moved to `src/lib/epk-one-sheet.ts` so it's importable.
## 2026-11-05 — A draft WordPress page unbuilds its routes instead of failing the build

**Decided by:** Levi, in chat, 2026-11-05: keep the page "available in wordpress, but not published or showing in the live navigation."

**Context.** Page 4350 (Shadows of a Ghost Town) went to Draft at 2026-11-05 16:46Z, saved by Admin12. WordPress answers anonymous reads of a draft with 401 `rest_forbidden`. `fetch-releases.mjs` treated that as a failure, so every production deploy and preview failed from 17:12Z on. Page 4350 feeds two routes: the FYC campaign and the album's release page.

**Decision.**
1. A `401 rest_forbidden` on a page read means unpublished (`scripts/lib/wp-unpublished.mjs`). Every other failure, including a 401 with another code, still fails the build.
2. The release row stays on the discography with no detail page. `/music/shadows-of-a-ghost-town` and its reviews route stop being built.
3. `/fyc/shadows-of-a-ghost-town` returns 404. `fetch-fyc-assets.mjs` writes a null manifest entry, and `getFycCampaign` returns null.
4. The FYC nav entry is removed. `/fyc` and `/shadows-of-a-ghost-town` redirect to `/music`, as temporary redirects.

**Reversal.** Publishing page 4350 restores all routes on the next build. The nav entry and the two redirects are code and must be put back by hand.

**Verification.** Unit tests in `scripts/lib/wp-unpublished.test.mjs`, `src/lib/fyc-content.test.ts` and `src/components/Nav/fyc-nav.test.ts`. The full build path can run only on CI, because the Mac is refused by Mod_Security: the PR's `deploy-preview` is the proof.
## 2026-11-05 — megcmusicbot joins the author allowlist

**Decided by:** Levi, in chat, 2026-11-05.

**Context.** `author-allowlist` is the only required status check on `main`, and the ruleset has no bypass actors. PRs #173 and #175 were opened by `megcmusicbot`, so they could not merge even after Levi's instruction.

**Decision.** Add `megcmusicbot` to the case list in `.github/workflows/author-allowlist.yml`.

**Consequence.** The check no longer stops a bot-authored PR. `megcmusicbot` has write access and has merged its own PR before (#167), so a PR from it can now reach `main` with no human step. Merge authority under ADR-018 is unchanged by this entry; only GitHub's enforcement of it is weaker. Re-running the failed job does not pick up this change, because a re-run keeps the event's original base commit. Close and reopen the PR to get a new run.

## 2026-11-05 — Amends the EPK nav entry: eight items, not nine

The FYC nav entry was removed in #178, so the nav has eight items, not nine. The 768–1023 band stays: it was measured at nine, and eight is narrower. The `previews/pr-173-epk/` snapshots still show the nine-item nav.

## 2026-11-05 — Show Robot: a named city must match the venue; a failed ask says nothing changed

**Context.** An independent grade of merged PR #175 returned FAIL with three failing inputs. `Venue:` + `City:` matched by name and dropped the city, then sent "Updated!". After a repoint, the next show took the cityless venue listed first while the email named the city. `Time:` + `City:` on an online show dropped the time without saying so.

**Decision.**
1. `pickVenue` matches by name, and by city too when the show names one. No match creates a venue. Online shows share the one Online venue. One path now serves new shows and replies; `venueWithCity` is gone.
2. The destination re-read checks the city as well as the venue id.
3. `applyReplyPlan` runs the plan with injected I/O, so the selftest covers the write order.
4. Both asks say nothing from the reply was applied.

**Consequence.** A new show naming a city at a venue whose record has no city creates a second record, once. The confirm email is then true. Spelling differences between cities also create a record.

**Verification.** `SELFTEST=1 node scripts/show-pipeline/pipeline.mjs` passes, red before the fix. Five planted bugs each go red. `POST /venues` and the repoint against live TEC stay unproven until a real reply.

**Amendment, 2026-11-17 (Evaluator second pass on #181).** A reply that moves a show online and also carries `City:` (`Venue: Online` or `Stream:` with `City: Denver`) wrote the event, then threw on the destination city check, because the shared Online venue has no city. The email stayed in the inbox and failed every run. The city check now skips the Online venue, and `resolveVenue` takes its venue list as an argument so the selftest drives it. Three planted bugs each go red.

---

## 2026-11-18 — /shop and every product page are built with their products; the build reads the public Store API

**Context.** Sprint 14 Phase 2.1 measured the live site under throttling (Pixel 7 profile, 4x CPU, 1.6 Mbps / 150 ms; three runs, median). `/shop` LCP was 13.3 s on mobile and 2.7 s on desktop against a 2.5 s budget. Cause, read from the build: the deploy workflow holds no `WC_CONSUMER_KEY` / `WC_CONSUMER_SECRET`, so `getProducts()` (wc/v3, Basic auth) threw on every build, `/shop` shipped as "Loading the shop…", and the grid filled only after hydration plus a cross-origin Store API call plus the first image. The same empty read left every `/shop/[slug]` dynamic, so its metadata fell back to "Shop — MegCMusic" (Phase 1.1 defect 4.2). It would also have got worse: `revalidate = 86400` lets the Vercel runtime regenerate the page after a day, and the runtime cannot reach WordPress, so the regeneration would have cached an empty grid over a good one.

**Decision.** A prebuild step, `scripts/fetch-products.mjs`, reads the public Store API (the catalogue the browser already reads, no credential) into the committed `src/generated/wp-content/products.json`, the same shape as `fetch-events.mjs`: three attempts, fails soft to the committed snapshot with a workflow warning. With no wc/v3 keys, `getProducts` / `getProduct` read that snapshot; a slug missing from it asks the live Store API with one retry (at request time that throws, and the browser fills in). With an empty snapshot and keys present (a fresh local checkout) the wc/v3 path remains. Two attempts failed before this: the Store API read from inside `next build` built no product page on the preview run, and the cause was that the build also sees the wc/v3 keys (via `vercel pull`) and took the blocked wc/v3 path first. The snapshot now wins whenever it holds products. `/shop` and `/shop/[slug]` set `revalidate = false`; `/shop/[slug]` gains `generateStaticParams`. Products refresh on the next deploy, which the nightly schedule and every content dispatch already provide. No visual change; the browser fallback stays for a failed build read.

**Consequences.** Easier: the first product image is in the HTML, product pages carry their own title and description, and the empty-over-good regeneration cannot happen. Harder: a product Meg adds appears on the next deploy (up to a day), not on a 24 h ISR tick; an unknown slug rendered at request time falls to the browser fallback and is cached that way until the next deploy. Supersedes the "products ISR 24h" line in the project brief.

**Amendment, 2026-11-18 (same PR).** Building the products into the HTML took mobile `/shop` LCP from 13.3 s to 11.7 s on a local production build; the rest was image weight. Photon serves a PNG source at full weight unless `quality` is set: the grid pulled ~3.6 MB of PNG tiles at `w=1200` (one tile 1.46 MB; 84 KB with `quality=82`). Three changes, no visual change: `photonWidth` sets `quality=82` (same value as `media-photos.ts`); tiles use `w` descriptors (400/600/800/1200) with `sizes` matching the 2/3/4-column grid instead of a 1x/2x pair that fetched 1200 px on every phone; the first two tiles load eagerly at `fetchpriority=high`. Local production build, same throttle profile, three-run median: mobile 1684 ms, desktop 224 ms. The live number is re-measured after deploy and recorded in `output/phase-2-vitals.md`; this local figure is a proxy until then.

---

## 2026-12-23 — The home hero carries the Josie Album of the Year win in its open top corner

**Context.** *Shadows of a Ghost Town* won Album of the Year (Folk/Americana) at the 2026 Josie Music Awards. Levi asked for a callout and chose it from three rounds of prototypes: hung in the top corner of the hero photo, the real Josie logo, "Album of the Year" in Lora bold, the album name in Newsreader italic, a blurred plum circle behind, a close button, and links to the album and to the Josie Awards.

**Decision.** `AwardCallout` renders beside `HomeScene`. Its words live in `src/config/award.ts`. Closing it saves one `localStorage` key named for this award, so it stays closed on that device and a later award shows again. **Listen** goes to `/music/shadows-of-a-ghost-town` when the build finds that page published, and to the album on Spotify when it does not; the page returned 404 on this date. The circle is 32% plum: the lightest value that keeps every line at AA over the hat on phones is about 30%. The callout is hidden on windows too short to hold it above the show buttons.

**Consequences.** Easier: publishing the album page moves Listen back to the site on the next build, with no code change. Harder: the callout is not editable from WordPress. Changing or removing it is a code change to `src/config/award.ts` or `src/app/page.tsx`.

## 2026-12-25 — The Shadows album page returns; its FYC campaign is retired

**Decided by:** Levi, in chat, 2026-12-25: the album detail pages must be live again, and "dont bring back the fyc, that is over."

**Context.** WP page 4350 fed both the album page and the FYC campaign, so its draft status (2026-11-05) took both down, and publishing it would have returned both.

**Decision.** Supersedes the "Reversal" note of the 2026-11-05 draft-page entry.
1. `/fyc/shadows-of-a-ghost-town` is deleted from the code: its route, its page id and its asset and hero fetches. Publishing page 4350 now restores only `/music/shadows-of-a-ghost-town` and its reviews page.
2. `/fyc/shadows-of-a-ghost-town` and `/shadows-of-a-ghost-town` redirect to the album page. `/fyc` still redirects to `/music`. The nav has no FYC entry.
3. Page 4350 is published only after this change is deployed.

**Still open.** The WordPress plugin's View link for page 4350 points at the old campaign address and reaches the album through the redirect. The campaign fields still show in that page's editor. Both change with the next plugin release. `/fyc/kindred-spirits` stays as an unlinked, noindex archive.
