# QuickRead

**High-signal, 15–30 second news cards for AI, Tech, IT Jobs, Internships, Hackathons, and Indian Government Exams.**

[![Version](https://img.shields.io/badge/version-v0.1.0--beta.1-10b981?style=flat-square)](https://github.com/Manju-05/QuickRead/releases/tag/v0.1.0-beta.1)
[![Live Demo](https://img.shields.io/badge/web%20%2F%20pwa-pulseai--9f3a2.web.app-0ea5e9?style=flat-square)](https://pulseai-9f3a2.web.app)
[![Next.js](https://img.shields.io/badge/Next.js-16.5-000000?style=flat-square&logo=next.js)](https://nextjs.org)
[![Capacitor](https://img.shields.io/badge/Android-Capacitor%209-119eff?style=flat-square&logo=capacitor)](https://capacitorjs.com)
[![Firebase](https://img.shields.io/badge/backend-Firebase-ffca28?style=flat-square&logo=firebase&logoColor=black)](https://firebase.google.com)

QuickRead replaces endless social media scrolling with a clean, full-bleed vertical swipe feed inspired by Way2News. Each story delivers verified facts, HTTPS official links, source proofs, and optional calendar reminders without ads, clutter, or comment sections.

> **Beta Notice:** This repository is currently tagged at **`v0.1.0-beta.1`**. Core web, PWA, and standalone Android builds work end to end, with further production hardening tracked in the [Roadmap](#known-limitations--roadmap).

---

## Table of Contents

- [Key Features](#key-features)
- [Categories & Card Layouts](#categories--card-layouts)
- [Personalization & Onboarding](#personalization--onboarding)
- [Live Data Pipeline](#live-data-pipeline)
- [Source Verification & Security](#source-verification--security)
- [Reader Utilities & Keyboard Shortcuts](#reader-utilities--keyboard-shortcuts)
- [Architecture & Data Model](#architecture--data-model)
- [Tech Stack](#tech-stack)
- [Local Development](#local-development)
- [Deployment & Android Build](#deployment--android-build)
- [Testing](#testing)
- [Project Structure](#project-structure)
- [Known Limitations & Roadmap](#known-limitations--roadmap)

---

## Key Features

- **Distraction-Free Vertical Swipe Deck:** Full-screen card stack built on native CSS scroll-snap (`snap-y snap-mandatory`) with **slide windowing (`±3` cards mounted at once)**, `React.memo`, zero `backdrop-blur` inside the scrolling feed, and a passive `rAF` scroll tracker for smooth mobile performance.
- **Unlimited Live Multi-Source Feed:** Starts with curated tech, AI, Indian government job, hackathon, and internship cards, then continuously fetches fresh stories from public developer and job APIs with deduplication and infinite scroll prefetching.
- **Smart `For You` Ranking & Filtering:** 12 filter tabs (`For You`, `All`, `Govt Jobs`, `IT & Jobs`, `Internships`, `Hackathons`, `AI Models`, `Agents`, `New Languages`, `Dev Tools`, `Trending`, `Saved`) plus live search and a **Refresh Latest** trigger.
- **1-Tap Calendar Reminders (`.ics`):** Built-in `.ics` calendar export on job, exam, hackathon, and internship cards — including pre-configured exam date buttons (e.g., AP Police Constable & SI prelim dates) and a custom reminder date picker.
- **Offline-First Web PWA:** Service worker (`public/sw.js`) precaches the app shell and fallback hero artwork, detects connectivity via `useNetworkStatus`, displays an `Offline · Cached` indicator, swaps uncached external images to local artwork offline, and auto-refreshes when reconnecting.
- **Standalone Android App (Capacitor 9):** Packages the static Next.js export (`out/`) directly inside an Android WebView (`app.quickread.mobile`) with custom `QR` adaptive icons, a dark `#050507` launch screen, offline-ready bundled assets, and **no Chrome address bar**.
- **Cloud Sync with Firebase:** Supports anonymous preview sessions, Email/Password auth, and Google Sign-In with real-time Cloud Firestore syncing for bookmarks, user preferences, reading history, theme, text size, and daily streak.
- **Deep Links & Web Share:** Supports `?story=<id>` and `?tab=<slug>` URLs (also mapped to PWA home-screen shortcuts) and native Web Share / clipboard fallback with summary, official URL, proof link, and deep link.

---

## Categories & Card Layouts

QuickRead avoids a one-size-fits-all card template by adapting layout and bullet labels to the content type (`src/lib/categoryMeta.ts`):

| Category | Layout Variant | Structure / Bullet Labels |
| :--- | :--- | :--- |
| **Govt Jobs** | `job` (amber 2×2 fact grid) | `Sector & Board` · `Qualification` · `Dates & Official Updates` + `.ics` buttons |
| **IT & Jobs** | `job` (amber 2×2 fact grid) | `Role & Type` · `Location & Pay` · `How to Apply` + `.ics` reminder |
| **Hackathons** | `opportunity` (sky 2×2 fact grid) | `Format & Host` · `Eligibility` · `Rewards & Timeline` + `.ics` reminder |
| **Internships** | `opportunity` (sky 2×2 fact grid) | `Track & Mode` · `Eligibility` · `Selection & Tips` + `.ics` reminder |
| **AI Models** | `editorial` (left-border stack) | `Release` · `Performance` · `Use It For` |
| **Agents** | `editorial` (left-border stack) | `Capability` · `Impact` · `Watch Out` |
| **New Languages** | `editorial` (left-border stack) | `New Feature` · `Why Switch` · `Best Fit` |
| **Dev Tools** | `editorial` (left-border stack) | `What Shipped` · `DX Gain` · `Try It` |
| **Trending on X/HN** | `editorial` (left-border stack) | `The Buzz` · `Signal` · `Worth Exploring` |

Curated government job seeds include official portals for **AP Police (APSLPRB)**, **APPSC**, **AP High Court**, **TGPRB**, **TGPSC**, **TS High Court**, **KPSC / KSP**, **TNPSC**, **MPSC**, **SSC**, **UPSC**, and **IBPS**, alongside hackathon (`sih.gov.in`, `unstop.com`) and internship (`careers.google.com`, `internshala.com`) portals.

---

## Personalization & Onboarding

On first visit (or anytime via **User Settings**), a 3-step onboarding flow captures:

1. **Role / Occupation:** `Student`, `IT Professional`, `Job Seeker`, `Business / Founder`, or `Tech Enthusiast` (pre-selects relevant default categories).
2. **Region:** `Andhra Pradesh`, `Telangana`, `Karnataka`, `Tamil Nadu`, `Maharashtra`, `Delhi NCR`, `India (All States)`, or `Global`.
3. **Interests:** Custom multi-select across all 9 news categories.

The `For You` tab scores and orders stories based on matching interests, region affinity, and trending signals. Both the Sign-In sheet and onboarding clearly explain how preferences tailor the feed.

---

## Live Data Pipeline

The client-side aggregator (`src/lib/pipeline/client.ts`) runs directly in the browser/WebView (compatible with static hosting on Firebase Spark):

- **Sources:**
  - Hacker News Algolia (`search_by_date` for tech/AI stories)
  - Hacker News Jobs (`tags=job`)
  - DEV Community articles (rotating developer tags)
  - Remotive remote IT jobs (fetched once per session)
  - GitHub Trending repositories (AI/agent search)
- **Processing:** Keyword-based category inference, tech-signal filtering, noise blocklist, HTML stripping, word-count clamping, read-time estimation (12–30s), URL/headline/ID deduplication, and automatic fallback to curated seed stories when offline or rate-limited.
- **Note:** `src/lib/pipeline/sources.ts` and `src/lib/pipeline/summarizer.ts` are retained as a blueprint for future server-side RSS + LLM (`GEMINI_API_KEY` / `OPENAI_API_KEY`) summarization once deployed on a server/SSR tier.

---

## Source Verification & Security

Every card passes through `src/lib/sourcesMeta.ts` before rendering external links:

- Enforces **HTTPS-only** URLs (`sanitizeHttpsUrl`) and rejects unsafe protocols.
- Strips tracking parameters (`utm_*`, `fbclid`, etc.).
- Classifies destinations into explicit badges: `Official Portal`, `Official Site`, `Tech Magazine`, `Research Paper`, `Open Source`, `Dev Publication`, `Job Board`, `X / Social`, `LinkedIn`, `Community`, or `Web Article`.
- Displays a separate **Proof** link when the article was discovered through a secondary source (e.g., Hacker News, GitHub Repo).
- **Firestore Security (`firestore.rules`):** Anonymous preview users can read shared stories and manage only their own profile/bookmarks/read history; only non-anonymous signed-in accounts can create/update/delete community stories under strict schema validation.

---

## Reader Utilities & Keyboard Shortcuts

- **Listen Aloud (TTS):** Uses the browser `speechSynthesis` API to read the headline and bullets aloud; automatically stops when scrolling away from the card.
- **Appearance & Typography:** Toggle `Dark` / `Light` theme and `A-` / `A` / `A+` text sizing from the top-right **`QR`** Account & Settings sheet.
- **Daily Habit Tracker:** Shows `Read today` progress and **Daily Streak** inside the account sheet (no intrusive top header clutter).
- **Intro Animation:** Clean centered `QR` logo SVG draw animation on launch and sign-in (respects `prefers-reduced-motion`; tap or press any key to skip).

### Desktop Keyboard Shortcuts

| Key | Action |
| :--- | :--- |
| `J` / `↓` / `→` | Next card |
| `K` / `↑` / `←` | Previous card |
| `S` | Save / remove bookmark |
| `O` | Open verified source link in a new tab |
| `/` | Open Search & Categories sheet |
| `Esc` | Close open modal or sheet |

---

## Architecture & Data Model

```mermaid
flowchart LR
  UI["Next.js Static App (NewsDeck / NewsCard)"] --> Local["localStorage (instant cache)"]
  UI --> Live["Client Pipeline (HN, DEV, Remotive, GitHub)"]
  UI --> FB["Firebase Auth & Cloud Firestore"]
  UI --> SW["Service Worker (Web/PWA only)"]
  Out["out/ static export"] --> Hosting["Firebase Hosting"]
  Out --> Cap["Capacitor 9 Android (app.quickread.mobile)"]
```

### Firestore Collection Paths (`src/lib/firebase/paths.ts`)

```text
artifacts/{appId}/public/data/stories/{storyId}     # Shared curated & community stories
artifacts/{appId}/users/{uid}/state/profile         # Theme, text size, preferences, streak & totals
artifacts/{appId}/users/{uid}/bookmarks/{storyId}   # User's Read Later library
artifacts/{appId}/users/{uid}/readHistory/{date}    # Daily YYYY-MM-DD read story IDs
```

*(Default `appId` scope is `pulseai`, configurable via `NEXT_PUBLIC_FIREBASE_APP_ID_SCOPE`.)*

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| Framework | Next.js 16.5 (App Router, `output: "export"`), React 19, TypeScript 5 |
| Styling & Motion | Tailwind CSS v4, Framer Motion, Lucide React |
| Auth & Database | Firebase Auth & Cloud Firestore (`firebase` v13) |
| Hosting & PWA | Firebase Hosting (Spark plan), custom Service Worker (`public/sw.js`), Web App Manifest |
| Mobile Packaging | Capacitor 9.2 (`@capacitor/android`) — standalone APK (`app.quickread.mobile`) |
| Testing | Vitest 5 (`src/lib/__tests__/*.test.ts`) |

---

## Local Development

### Prerequisites

- Node.js `>= 20` and npm
- *(Optional for Android builds)* JDK 17+ / Android SDK (configured via `android/local.properties`)

### Setup

```bash
git clone https://github.com/Manju-05/QuickRead.git
cd QuickRead
npm install
cp .env.example .env.local
```

Fill in the Firebase web config variables in `.env.local` (the app also runs locally with curated mock/live data when Firebase keys are omitted):

| Variable | Purpose |
| :--- | :--- |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Firebase Web API key |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Firebase Auth domain |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Firebase project ID |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | Firebase storage bucket |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Firebase sender ID |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Firebase Web App ID |
| `NEXT_PUBLIC_FIREBASE_APP_ID_SCOPE` | Optional Firestore scope prefix (defaults to `pulseai`) |

### Scripts

```bash
npm run dev          # Start dev server at http://localhost:3000
npm run lint         # Run ESLint
npm test             # Run Vitest unit tests
npm run build        # Generate static export in out/
npm run mobile:sync  # Build out/ and sync web assets into android/
```

---

## Deployment & Android Build

### Web / PWA (Firebase Hosting)

```bash
npm run build
firebase deploy --only hosting
```

`firebase.json` serves `out/`, sets `Cache-Control: no-cache` on `/`, `**/*.html`, `/sw.js`, and `/manifest.json`, and exposes `/.well-known/assetlinks.json` for TWA verification.

### Standalone Android APK (Capacitor)

```bash
npm run mobile:sync
cd android
# On Windows networks where Java stalls on IPv6:
# set JAVA_TOOL_OPTIONS=-Djava.net.preferIPv4Stack=true
./gradlew assembleDebug
```

Generated APK: `android/app/build/outputs/apk/debug/app-debug.apk` (package ID: `app.quickread.mobile`).

> Inside native Capacitor builds, `/sw.js` registration is automatically skipped so the WebView always serves directly from the bundled APK assets rather than double-caching.

**Security reminder:** Never commit `.env.local`, `android/local.properties`, `*.keystore`, `*.jks`, `signing-key-info.txt`, `*.apk`, or `*.aab`.

---

## Testing

Unit tests live in `src/lib/__tests__/` and run via Vitest:

- `sourcesMeta.test.ts` — HTTPS sanitization, tracker stripping, and source classification
- `calendar.test.ts` — `.ics` calendar event generation and escaping
- `categoryMeta.test.ts` — layout variants and category-specific bullet labels
- `pipeline.test.ts` — live feed normalization and helper logic

```bash
npm test
```

---

## Project Structure

```text
QuickRead/
├── android/                  # Standalone Capacitor Android project (app.quickread.mobile)
├── public/
│   ├── .well-known/          # assetlinks.json for Digital Asset Links
│   ├── images/stories/       # Curated editorial hero art & category SVG fallbacks
│   ├── screenshots/          # PWA mobile & desktop preview screenshots
│   ├── icon.svg, icon-*.png  # QR brand icons & apple-touch-icon
│   ├── manifest.json         # Web App Manifest + shortcuts
│   └── sw.js                 # Offline service worker (Web/PWA only)
├── src/
│   ├── app/                  # Next.js App Router layout, styles, static entry page
│   ├── components/           # NewsDeck, NewsCard, CaughtUpCard, QrLogo, QrIntroSplash,
│   │                         # OnboardingModal, TopicsSheet, UserSettingsModal
│   ├── data/                 # Curated tech, AI, govt exam, hackathon & internship seeds
│   ├── hooks/                # useNetworkStatus (online/offline detection)
│   ├── lib/
│   │   ├── firebase/         # Client init, Auth, strict paths & Firestore helpers
│   │   ├── pipeline/         # Client multi-source feed (+ unused server/LLM blueprint)
│   │   ├── __tests__/        # Vitest unit tests
│   │   ├── calendar.ts       # .ics reminder generator
│   │   ├── categoryMeta.ts   # Category layout & bullet-label rules
│   │   ├── format.ts         # Date/time formatting, colors & fallback images
│   │   ├── sourcesMeta.ts    # HTTPS sanitizer & source-type classifier
│   │   └── storage.ts        # localStorage persistence & daily streak logic
│   └── types/                # Shared TypeScript interfaces
├── capacitor.config.ts       # Capacitor configuration (webDir: out)
├── firebase.json             # Firebase Hosting headers, rewrites & rules pointer
├── firestore.rules           # Hardened Cloud Firestore security rules
├── next.config.ts            # Next.js static export configuration
└── vitest.config.ts          # Vitest configuration
```

---

## Known Limitations & Roadmap

Current beta (`v0.1.0-beta.1`) constraints and planned production upgrades:

- **Android Signing:** The current APK build command outputs a debug-signed APK for direct installation; Play Store distribution requires a release-signed `.aab`.
- **Google Sign-In on Native WebView:** Anonymous and Email/Password auth work directly inside Capacitor; Google Sign-In popups may be blocked in embedded WebViews until a native auth plugin is added.
- **GitHub API Rate Limits:** Unauthenticated client fetches to `api.github.com` can return HTTP `403`; a cached serverless proxy will make GitHub trending reliable at scale.
- **Server-Side Summarization:** Moving off the Firebase Spark plan enables live RSS ingestion and LLM summarization via the blueprint files in `src/lib/pipeline/{sources,summarizer}.ts`.
- **Upcoming Polish:** Tighter narrow-screen (`360–390px`) fact-grid spacing on dense Govt Job cards, push notifications for exam deadlines, and crash/error monitoring.
