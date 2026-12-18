# Skin analysis app (React)

A mobile-first React + TypeScript front end for a skin-analysis flow: consent, selfie, analysis, an 8-concern report, a product routine and a clinic treatment plan. It is a port of the 5-screen design prototype, with real routing, state, camera capture and a backend contract.

It runs today on **sample data** (a built-in mock provider). Setting one environment variable points it at your backend.

> Cosmetic skin care only. Nothing in the UI is a medical diagnosis, and that wording is part of the product guardrails. Keep it.

---

## 1. Prerequisites

| Need | Version | Why |
| --- | --- | --- |
| Node.js | **20.19+ or 22.12+** (22 LTS recommended) | Vite 8 requires it. `.nvmrc` pins 22. |
| npm | 10+ (ships with Node) | Package manager. pnpm or yarn also work, but only npm was tested. |
| A modern browser | Chrome, Safari, Firefox, Edge | Camera capture needs `getUserMedia`. |
| A phone on the same Wi-Fi (optional) | | To test the real camera. See [section 9](#9-testing-the-camera-on-a-phone). |

Check what you have:

```bash
node -v   # v22.x or v20.19+
npm -v
```

If Node is too old: `nvm install 22 && nvm use` (reads `.nvmrc`), or install from nodejs.org.

## 2. Quick start

```bash
npm install
npm run dev          # http://localhost:5173
```

That's it. The app opens on the welcome screen with sample data. Tick the consent box, start a scan, and either use the camera (works on `localhost`) or upload any photo.

Verify the whole project at any time:

```bash
npm run typecheck && npm run lint && npm test && npm run build
```

## 3. Building the same project from scratch

The zip is the verified path. If you'd rather scaffold your own project and copy `src/` in, these are the commands. They install the same dependencies listed in [section 4](#4-dependencies), but I haven't tested a fresh scaffold, so expect to reconcile versions yourself.

```bash
npm create vite@latest skin-analysis-app -- --template react-ts
cd skin-analysis-app

# runtime
npm install react-router-dom @fontsource-variable/plus-jakarta-sans

# dev: HTTPS for phone camera testing, tests, accessibility tooling
npm install -D @vitejs/plugin-basic-ssl vitest jsdom \
  @testing-library/react @testing-library/jest-dom @testing-library/user-event \
  axe-core eslint-plugin-jsx-a11y
```

Then copy over: `src/`, `public/favicon.svg`, `index.html`, `vite.config.ts`, `eslint.config.js`, `tsconfig.json`, `.env.example`.

Version traps I hit (the reason `package.json` pins what it does):

- `eslint-plugin-jsx-a11y` supports **ESLint 9 at most**. Stay on ESLint 9 until it adds 10.
- `typescript-eslint` needs **TypeScript below 6.1**, so TypeScript is on 5.9.
- `create-vite` may scaffold newer majors than these. If lint or typecheck breaks after a scaffold, match the versions in `package.json`.

## 4. Dependencies

**Runtime** (shipped to the browser, about 90 kB gzipped JS plus fonts):

| Package | Version | Purpose |
| --- | --- | --- |
| `react`, `react-dom` | ^19.3 | UI library. |
| `react-router-dom` | ^7.18 | Client-side routes (`/`, `/scan`, `/report`, ...) and redirect guards. |
| `@fontsource-variable/plus-jakarta-sans` | ^5.3 | Self-hosted font. No request to Google Fonts, so no third-party data leak and it works offline. |

**Dev only**:

| Package | Purpose |
| --- | --- |
| `vite`, `@vitejs/plugin-react` | Dev server, HMR and production build. |
| `@vitejs/plugin-basic-ssl` | Self-signed HTTPS for testing the camera on a phone (`npm run dev:https`). |
| `typescript`, `@types/react`, `@types/react-dom`, `@types/node` | Strict type checking. |
| `eslint`, `@eslint/js`, `typescript-eslint`, `globals` | Linting. |
| `eslint-plugin-react-hooks` | Catches hook-rule mistakes. |
| `eslint-plugin-jsx-a11y` | Fails the lint on common accessibility mistakes (missing labels, bad roles). |
| `vitest`, `jsdom` | Test runner and simulated browser. |
| `@testing-library/react`, `jest-dom`, `user-event` | Test the UI the way people use it. |
| `axe-core` | Automated WCAG checks inside the tests. |

No UI kit, CSS framework, state library or animation library. Styling is plain CSS with custom properties, state is React `useReducer` + context, and animation is CSS keyframes. This keeps the bundle small and the accessibility behaviour easy to audit.

## 5. Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server at http://localhost:5173 with hot reload. |
| `npm run dev:https` | Same, over HTTPS and exposed on your LAN (for phone testing). |
| `npm run build` | Type-checks, then builds to `dist/`. |
| `npm run preview` | Serves `dist/` locally to check the production build. |
| `npm run typecheck` | `tsc --noEmit`. |
| `npm run lint` | ESLint, including the accessibility rules. |
| `npm test` | Runs the test suite once. |
| `npm run test:watch` | Tests in watch mode. |

## 6. Environment variables

Copy `.env.example` to `.env.local`:

| Variable | Default | Meaning |
| --- | --- | --- |
| `VITE_API_BASE_URL` | *(empty)* | Base URL of **your** backend. Empty means use the mock provider with sample data. |

**Never put a provider API key (Perfect Corp, Gemini, ...) in a `VITE_*` variable.** Everything with that prefix is compiled into the JavaScript that every visitor downloads. Keys belong on your server only.

## 7. Project structure

```
src/
  main.tsx              Entry: router, ScanProvider, font, styles
  App.tsx               Route table and scroll-to-top
  types.ts              AnalysisResult and friends: the backend contract
  config/content.ts     App name, placeholders, min analysis time
  api/
    provider.ts         SkinAnalysisProvider interface
    mockProvider.ts     Sample data (default)
    httpProvider.ts     POST {VITE_API_BASE_URL}/analyze
    parse.ts            Validates the backend's JSON before the UI sees it
    index.ts            Picks mock or HTTP from the env var
  state/ScanContext.tsx Consent, status (idle/analyzing/ready/error), result
  hooks/
    useCamera.ts        getUserMedia, JPEG capture, releases the camera on unmount
    useRouteTitle.ts    Sets document.title and moves focus to the page heading
  screens/              Welcome, Privacy, Capture, Report, Routine, Clinic (+ tests)
  components/           Button, Screen, Segmented (tabs), Icons, Illustrations
  data/                 Concern labels/order, sample result
  styles/               tokens, base, animations, components, screens
  test/                 Test setup, render helper, axe helper
```

### Screens and routes

| Route | Screen | Guard |
| --- | --- | --- |
| `/` | Welcome and consent | none |
| `/privacy` | Privacy details | none |
| `/scan` | Camera, analyzing, done | redirects to `/` without consent |
| `/report` | Scores and explanations | redirects to `/scan` without a result |
| `/routine` | Morning/Night product routine | same |
| `/clinic` | Treatment plan | same |

### Privacy behaviour built in

- The photo is **never stored in app state**. It is passed to `provider.analyze()` and dropped.
- `savePhoto` is sent as `false` today. There is no opt-in control yet (see [section 11](#11-what-you-still-need-to-do)).
- The camera hook stops every camera track when `/scan` unmounts, so the camera light goes off as soon as the person leaves. (In a browser run, no `<video>` element was left on the next screen. I did not inspect the tracks themselves.)

## 8. Backend contract

When `VITE_API_BASE_URL` is set, the app calls:

```
POST {VITE_API_BASE_URL}/analyze        multipart/form-data
  photo       file, image/jpeg, longest side at most 1280 px
  savePhoto   "true" | "false"

200 application/json   → AnalysisResult (below)
422                    → no usable face in the photo
other non-2xx          → shown as "service isn't available"
```

Response body:

```json
{
  "id": "scan_01",
  "isSample": false,
  "overall": 66,
  "concerns": [
    { "id": "hydration", "score": 58 },
    { "id": "redness", "score": 64 },
    { "id": "darkSpots", "score": 47 },
    { "id": "pores", "score": 71 },
    { "id": "fineLines", "score": 66 },
    { "id": "texture", "score": 74 },
    { "id": "oiliness", "score": 69 },
    { "id": "blemishes", "score": 82 }
  ],
  "focusAreas": ["darkSpots", "hydration"],
  "explanations": {
    "darkSpots": "Some uneven tone and spots on the cheeks. Daily SPF plus a brightening serum are the main steps."
  },
  "routine": [
    {
      "id": "am-cleanser",
      "period": "am",
      "type": "Cleanser",
      "why": "Gentle, won't add to redness",
      "productName": "Gentle Gel Cleanser",
      "price": "$18"
    }
  ],
  "services": [
    {
      "id": "peel",
      "name": "Chemical peel",
      "why": "Evens tone and fades dark spots",
      "plan": "3 sessions · every 4 weeks",
      "price": "$120",
      "recommended": true
    }
  ]
}
```

Rules:

- `id` of each concern must be one of `hydration, redness, darkSpots, pores, fineLines, texture, oiliness, blemishes`. Scores are numbers from 0 to 100, **higher is healthier**.
- A concern scoring **below 60** is labelled "Focus" in the UI (`FOCUS_THRESHOLD` in `src/data/concerns.ts`).
- Only `concerns` is required. If omitted: `overall` is the average score, `focusAreas` are the two lowest, `explanations` is empty, `routine` and `services` are empty lists, `id` is generated, and `isSample` is false.
- `price` values are display strings, already formatted.
- Malformed responses don't crash the app. `parse.ts` throws a readable error and the Capture screen shows its error state with a retry.

Planned pipeline (from the design notes): your backend receives the photo, calls the skin-analysis vendor for raw scores, runs your own recommendation engine, asks an LLM only for the plain-language explanations, and returns the JSON above. Provider keys stay on that server.

### Backend for testing: Perfect Corp and Face++

`server/` is a small Node backend (Hono) that implements the contract above with two skin-scoring vendors behind one connector interface (`server/providers/`). Our own engine (`server/engine.ts`) turns any vendor's scores into the report, routine and clinic plan, so vendors can be swapped without touching the app.

```bash
cp server/.env.example server/.env      # add PERFECTCORP_API_KEY, FACEPP_API_KEY, FACEPP_API_SECRET
npm run server                           # http://localhost:8787
```

Then in `.env.local`: `VITE_API_BASE_URL=http://localhost:8787` and, optionally, `VITE_SKIN_PROVIDER=perfectcorp` or `facepp`. The report shows which vendor scored the photo.

| Endpoint | What it does |
| --- | --- |
| `GET /health` | Which vendors have keys configured. |
| `POST /analyze?provider=perfectcorp\|facepp` | The app's contract, from one vendor (default: `SKIN_PROVIDER`). |
| `POST /compare` | Same photo through every configured vendor, side by side. |

Compare vendors on a folder of test photos (consented photos only):

```bash
npm run compare -- path/to/photos --dry-run   # shows photo count and Perfect Corp units, calls nothing
npm run compare -- path/to/photos             # writes reports/compare-<time>.json and .csv
```

Notes:

- **Perfect Corp** (V2.1, SD): 8 actions per scan = 12 units, charged only on success. Concern mapping: hydration ← `moisture`, darkSpots ← `age_spot`, fineLines ← `wrinkle`, blemishes ← `acne`, the rest by the same name. Uses `ui_score`.
- **Face++** answers present/absent with a confidence, not a severity. We convert it to `100 − 70 × p(present)`, and it has no redness item. Its official docs need a console sign-in, so the response shape is unverified until the first real call; the compare report keeps the raw response to check it. **Internal testing only:** Megvii is on the US Entity List.
- Keys live only in `server/.env` (git-ignored). Photos are held in memory for one request and never written to disk.

## 9. Testing the camera on a phone

Browsers expose the camera only on **HTTPS or `localhost`**. A phone opening `http://192.168.x.x:5173` gets no camera.

```bash
npm run dev:https
```

Open the `https://<your-LAN-IP>:5173` URL Vite prints, and accept the self-signed certificate warning once. The phone and computer must be on the same network.

If the camera is denied or unavailable, the screen switches to an **Upload a photo** button instead, so nobody is stuck.

## 10. Accessibility

Targets WCAG 2.2 AA. What's in place:

- **Contrast**: every text and UI colour pair in `src/styles/tokens.css` was computed and passes (text 4.5:1 or better, UI 3:1 or better). The lowest ratio is the orange "Focus" bar against its track at 4.27:1, which clears the 3:1 requirement for UI components.
- **Not colour alone**: status is always shown with a text label ("Focus" / "On track"); the selected concern has an outline as well as a tint; checkboxes show a tick.
- **Touch targets**: interactive controls are at least 44 by 44 px. This was measured in a browser run on the report screen.
- **Keyboard**: everything is reachable; the Morning/Night control is a proper tabs widget (one tab stop, arrow keys, Home/End); focus rings are always visible.
- **Screen readers**: real buttons, links and labels; `aria-pressed` on toggles; live regions announce the analysis result, the selected concern, and bag counts; each route sets the page title and moves focus to its heading.
- **Reduced motion**: with the OS setting on, all animation and transitions stop and the UI is complete. Looping decoration stops within 5 seconds; only the loading spinner repeats.
- **Zoom**: the viewport does not block pinch zoom. Font sizes are in `px`, so browser page zoom scales everything, but a changed *default font size* setting will not (see section 11, item 9).
- **Automated**: `eslint-plugin-jsx-a11y` runs in lint, and axe-core runs in the tests on the Welcome, Capture (fallback), Report, Routine and Clinic screens. axe's colour-contrast rule is off there (jsdom can't paint), which is why contrast was checked from the tokens.

Automated tools find roughly a third of real issues. Before launch, test by hand with VoiceOver (iOS), TalkBack (Android), keyboard only, 200% text zoom, and Reduce Motion on.

## 11. What you still need to do

These are placeholders or intentionally unfinished. They are the integration work:

1. **Backend.** Build `POST /analyze` (section 8) and set `VITE_API_BASE_URL`.
2. **Capture tips are static.** "Good lighting / Face straight on / No makeup or glasses" are guidance, not live checks. Real checks need face detection (for example MediaPipe Face Landmarker, in the browser) plus a brightness check. Until then, don't present them as verified.
3. **Clinic actions are stubs.** `sendToPatient` and `book` in `src/screens/Clinic.tsx` (marked `TODO`) don't call anything. Wire them to your messaging and booking endpoints.
4. **Photo opt-in.** The privacy copy says the photo is deleted unless the person chooses to save it, but there is no "save my photo" control yet. Add one and pass its value as `savePhoto` in `ScanContext.analyze`.
5. **Real content.** Replace the placeholders in `src/config/content.ts`: `[App name]`, `[Patient name]` and the brand name. Replace `BrandMark` in `src/components/Illustrations.tsx` and `public/favicon.svg` with the real logo.
6. **Privacy policy.** `src/screens/Privacy.tsx` is summary text. Replace it with your reviewed policy and link to the full document.
7. **Patient identity.** The Clinic screen shows a placeholder patient. Source it from your clinic system.
8. **Analytics and error reporting** are not included. If you add them, don't send photos or scores to a third party without consent.
9. **Text size.** Font sizes are fixed in `px`, matching the design. If you want the browser's or phone's "larger text" setting to scale the UI, convert the sizes in `src/styles/` to `rem`.

## 12. Deploying

`npm run build` produces a static site in `dist/`. Any static host works (Netlify, Vercel, Cloudflare Pages, S3 + CDN, nginx).

- **SPA fallback**: because routes like `/report` are client-side, configure the host to serve `index.html` for unknown paths. Without it, refreshing on `/report` gives a 404. (A refresh also clears the in-memory result and sends people back to `/scan`, by design.)
- **HTTPS is required** in production for the camera.
- **Recommended headers**:
  - `Permissions-Policy: camera=(self)`
  - A `Content-Security-Policy` that allows only your own origin plus your API origin in `connect-src`. Fonts are self-hosted, so no external font source is needed.
  - `Referrer-Policy: strict-origin-when-cross-origin`
- Set CORS on the backend for your front end's origin, or serve both behind one domain.