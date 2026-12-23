# Original user flows (documented)

Status: **partial** — login flow from public audit only.

## Flow: student sign-in (observed UI)

1. Land on `/` → Student login card
2. Enter **Student ID** + **password**
3. Tap **Sign in**
4. Footer states single-browser session; signing in elsewhere ends this session

## Flow: single session (product requirement)

Aligned with pilot copy and owner directive:

1. User signs in on device B
2. Server increments `session_generation` and binds device B
3. Device A next API call receives conflict → forced re-auth messaging
4. User explicitly signs out → cookie cleared; generation unchanged

## Pending authenticated flows

*To be captured after credentials provided:*

- Dashboard → subject → topic → test creation
- Tutor answer → explanation → MedAI
- Timed mode navigator
- Previous tests review
- Plans / upgrade
- Discussion
- Profile / logout