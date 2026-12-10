# FINDIT AI

**Lost Something? Let AI Find It.**

FINDIT AI is an end-to-end Lost & Found platform that connects people who have lost belongings with people who have found them through Gemini multimodal image analysis, weighted multi-signal matching, confidential ownership verification, encrypted internal messaging, and an eight-stage recovery workflow.

## Project Structure

- `server.ts` — Express server with rate limiting, Gemini AI routes (`/api/ai/*`), and Vite dev/production serving.
- `server/geminiService.ts` — Server-side `@google/genai` integration for multimodal image analysis, semantic matching, ownership consistency assessment, and multi-agent planning.
- `src/firebase.ts` — Firebase Auth, Firestore (explicit `firestoreDatabaseId`), Storage, and structured error handling.
- `src/utils/matchingEngine.ts` — Pure weighted scoring engine (Image 30%, Description 20%, Features 15%, Category 10%, Color 10%, Location 10%, Time 5%), privacy redaction, and duplicate detection.
- `src/pages/` — All 19 screens covering Landing, Auth, Dashboard, Lost/Found Reporting, Browse & Search, AI Match Results, Item Details, Ownership Verification, Messages, Notifications, Recovery Tracking, Profile, Admin, Analytics, Settings, and Help.
- `firebase-blueprint.json` & `firestore.rules` — Normalized schema and Eight-Pillar Firestore Security Rules isolating PII and private item secrets.

## Required Environment Variables

Copy `.env.example` to `.env` or configure via Secrets:
- `GEMINI_API_KEY` — Required for live Gemini multimodal image analysis, deep semantic matching, and verification assessment.
- `APP_URL` — Hosted application URL.
- `PORT` — Server port (defaults to `3000`).

Firebase project configuration is stored in `firebase-applet-config.json`. Note: Google Sign-In is enabled automatically; if you also want Email/Password login in production, enable the Email/Password sign-in provider in the Firebase Console under Authentication > Sign-in method.

## Running Locally & Testing

```bash
npm install
npx --yes tsx --test src/utils/matchingEngine.test.ts
npm run lint
npm run dev
```

## Production Build & Deployment

```bash
npm run build
npm run start
```
