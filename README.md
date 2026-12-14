# Xiaomi Campaign Planner — AI-enabled prototype (v2.2 — Gemini Interactions API build)

A simulation-only campaign planning application for an MBA Strategic Brand Management project. It does **not** connect to Instagram or YouTube, create platform schedules, or publish content.

## What is included

- AI Campaign Studio accepts a natural-language campaign brief.
- Generates a campaign thesis, big idea, core message, channel strategy, content concepts, hooks, draft captions, CTAs and proof requirements.
- Evaluates the proposal across Keller's four CBBE dimensions.
- Audits factual claims, evidence gaps and execution/reputational risks.
- Produces an AI recommendation: `APPROVE FOR HUMAN REVIEW`, `REVISE`, or `REJECT`. Human approval remains separate and pending until a person records it.
- Adds an AI proposal to the existing local campaign calendar as a draft. The calendar dates are spaced by the app's deterministic scheduling rule using the selected frequency. AI time-window recommendations are hypotheses, not measured optimal times.
- Keeps the original campaign builder, calendar, template library, local records and CSV exports.

## Important architecture change

The previous GitHub Pages-only build was static HTML. A secure AI call requires a server-side endpoint. This v2 project is designed to deploy as one application on **Vercel**:

- `index.html` — frontend
- `api/plan.js` — serverless backend endpoint
- `GEMINI_API_KEY` — stored only as a Vercel environment variable, never in browser code or GitHub

The old GitHub Pages deployment can remain online as the static prototype, but its URL will not have the `/api/plan` backend. Deploy this complete repository to Vercel for the AI Studio to work.

## Deploy

1. Create a new GitHub repository (or update the existing one) and upload the contents of this project. `index.html`, `package.json`, `README.md`, `.gitignore`, `.env.example`, and the `api/` folder must be at the repository root.
2. Create/sign in to a Vercel account and choose **Add New → Project**. Import the GitHub repository.
3. Use the default settings. Vercel detects the `/api` serverless function; no frontend build command is required.
4. In Vercel, open **Project → Settings → Environment Variables** and add:
   - `GEMINI_API_KEY` = your Google AI Studio API key
   - `GEMINI_MODEL` = `gemini-3.5-flash-lite` (default; use a model available to your AI Studio project)
   - Optional `APP_ACCESS_CODE` = a long random code to add a basic shared gate for AI requests
5. Redeploy after adding or changing environment variables.
6. Open the Vercel deployment URL and use **AI campaign studio**.

## API key safety

Never paste an API key into `index.html`, browser developer tools, a public GitHub file, or a chat. Add it only to Vercel's server-side environment variables. Google may offer a free tier for eligible Gemini models, subject to project eligibility, rate limits and availability. Check current AI Studio pricing before use; free-tier access is not guaranteed or unlimited. Free-tier data-use terms differ from paid-tier terms: Google states that free-tier content may be used to improve its products. Do not submit confidential, personal, or sensitive information. Check current limits and terms before use. The optional access code is a basic gate, not full user authentication or a robust rate limiter.

## Project strategy inputs

For grounded brand evaluation, paste the group's final positioning, turnaround strategy, target audience, creative communication strategy and approved factual evidence into the AI Studio. If these are missing, the agent must label brand judgements provisional and identify gaps. Generic public information about Xiaomi is not a substitute for the team's agreed strategy.

## Data and limitations

- Campaign records remain in browser `localStorage`. They are local to that browser/device and are not shared with faculty or other group members.
- The AI endpoint uses Google Gemini Interactions API with structured JSON output. The default model is `gemini-3.5-flash-lite`; change it with `GEMINI_MODEL` only if another supported model is available to your Google AI Studio project. The request is synchronous (`background: false`) because Gemini 3.5 Flash-Lite does not support background interactions.
- The backend validates dates, campaign duration, frequency, channel selection and input sizes. The optional `APP_ACCESS_CODE` helps prevent casual public use, but this is still a prototype and is not a production multi-user system.
- No Instagram/YouTube account connection, live scheduling or publishing is implemented.


## Gemini configuration (no OpenAI billing required)

This build replaces the previous OpenAI provider with Google Gemini. In Vercel, remove the old `OPENAI_API_KEY` and `OPENAI_MODEL` variables if you added them, then add `GEMINI_API_KEY` and `GEMINI_MODEL` as shown above. The app does not need an OpenAI key. Gemini free-tier access is subject to model availability and rate limits; it is not an unlimited service. Google indicates that free-tier content may be used to improve its products, so avoid entering confidential group or personal data.
