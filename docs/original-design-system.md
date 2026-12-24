# Original design system (Emerald & Gold)

Source: pilot `style.css` fetched 2025-12-23. Theme block: `/* Emerald & Gold */` with `body:not(.dark)` overrides.

## Typography

| Role | Family | Weight | Notes |
|------|--------|--------|--------|
| Body | DM Sans, system-ui | 400 / 700 | `font: 1rem/1.55` |
| Display / h1–h2 | Playfair Display, Georgia | 700 | h1 greeting ~2.3125rem |
| UI buttons | DM Sans | 700 | |
| Labels | DM Sans | 750, uppercase | `.label` 0.75rem, letter-spacing 1.55px |

**Fonts in production:** Use `next/font/google` for DM Sans and Playfair Display (pilot self-hosts `.woff`).

## Color tokens (`body:not(.dark)`)

| Token | HEX | Usage |
|-------|-----|--------|
| `--bg` | `#f8f7f1` | Page background |
| `--paper` | `#fffefa` | Cards, header |
| `--ink` | `#142f2b` | Primary text |
| `--muted` | `#546d62` | Secondary text |
| `--line` | `#dfe4d9` | Borders |
| `--accent` | `#006857` | Primary actions, links |
| `--tint` | `#e3f1e9` | Soft fills, option letter badges |
| `--red` | `#b32b44` | Errors, incorrect |
| `--pink` | `#fff0f2` | Incorrect background |
| `--gold` | `#81530a` | Warnings / flags |
| `--yellow` | `#fff1ce` | Notice backgrounds |

### Hero gradient (dashboard)

`linear-gradient(112deg, #033d39, #087362)` with CTA `#ffe3a4` on `#013b33` text.

### Subject tile tones (examples)

`#016e5e`, `#606a9c`, `#986016`, `#407752`, `#287393`, `#ad475a`, `#895786`

## Shape & elevation

- Panel radius: **12px** (emerald theme); base panels 16px in default theme
- Button radius: **10px**
- Quiz options: **11px**, min-height **53px**
- Shadow: `0 3px 0 #142f2b06, 0 5px 9px #142f2b04`

## Layout

- `main, nav` max-width: **1064px** (emerald); **91%** width
- Nav height: **78px**
- Quiz max-width: **902px**
- Entry card: max-width **440px**

## Quiz option states

| Class | Colors |
|-------|--------|
| `.good` | bg `#e7f8ef`, text `#08754f` |
| `.bad` | uses `--red` / `--pink` |
| `.flag` | gold / yellow |

## Focus

`outline: 3px solid #ad781b` (emerald theme)

## Provisional ZIP divergence (do not ship)

| Property | ZIP `web/public/style.css` | Pilot |
|----------|---------------------------|--------|
| Body font | system-ui | DM Sans |
| Headings | Georgia | Playfair |
| Header | `#103c37` dark bar | Light `--paper` |
| Background | `#f4f6f3` | `#f8f7f1` |
| Primary button | `#156451` | `#006857` |
| Login identifier | Email | Student ID |

## CSS variables export (Tailwind)

Authoritative tokens: `student-app/src/styles/lockindoc-tokens.css` (verified login values from the live pilot).

Global imports: `student-app/src/app/globals.css` → tokens, typography, components.

## Dashboard (inspected 2025-12-23, authenticated pilot session)

- Page background `#f8f7f1`; greeting **Playfair** ~29px / 700
- Header: light `#fffefa` bar, logo left, icon actions right
- **No left sidebar** on home dashboard — production keeps a rail for extra menus on non-dashboard views only
- Continue-practice hero: gradient `112deg, #033d39 → #087362`, gold eyebrow `#ffe3a4`, CTA `#ffe3a4` on `#013b33` text
- Subject tiles: 2-column grid, white cards, per-subject accent tones (see table above)
- Reference screenshot: `visual-review/original/dashboard-desktop.png` (capture locally from pilot)