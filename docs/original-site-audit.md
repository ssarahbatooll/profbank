# Original site audit (pilot)

**URL:** https://wardseven-medicine-pilot.courageouspoppy128.chatgpt.site/  
**Audited:** 2025-12-23  
**Access:** Public login page only. Authenticated areas **not audited** (credentials not in workspace).

## Accessible without sign-in

| Page / state | URL | Notes |
|--------------|-----|--------|
| Student login | `/` | Default route; no marketing landing visible without auth |

## Login page (observed)

### Copy and behavior

- Title: **LockinDoc · Final year MBBS**
- Brand: emblem + **LockinDoc** wordmark
- Section label: **FINAL YEAR MBBS** (uppercase accent)
- Heading: **Student login**
- Help text: “Use the details issued after registration and payment review.”
- Fields: **Student ID**, **Password** (not email)
- Primary: **Sign in**
- Footer: “You’ll stay signed in on this browser. Signing in elsewhere signs you out here. Log out on shared devices.” — confirms **single-session** product rule.

### Layout

- Centered **entry** card (~440px max), white paper on warm off-white page
- Top border accent on card (`border-top: 4px solid var(--accent)` in theme)
- Full-width primary button

### Not observed (requires sign-in)

- Dashboard, subjects, topics, quiz/tutor/timed flows
- Performance, planner, flashcards, notebook, discussions
- Plans, MedAI panel, settings, admin

## Navigation items

*Pending authenticated audit.*

## Blocker

Provide **Student ID** and **password** via secure channel to complete sections 1–20 of the master audit list and capture inner screenshots at:

1440×900, 1366×768, 1280×800, 1024×768, 768×1024, 430×932, 390×844, 375×812, 360×800

## Assets captured

- `docs/reference-screenshots/original-login-default.png` — default browser viewport
- `style.css` — full stylesheet referenced in `/docs/original-design-system.md`
- `public/emblem.svg` — copied into `student-app/public/` for parity work