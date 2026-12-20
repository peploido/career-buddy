# Career Buddy 🤓

A small, personality-driven interview coaching web app. Built with Next.js for GitHub + Vercel deployment. The AI coach uses the Google Gemini API.

## Features
- Candidate setup: Kasia (with a preloaded professional profile) or someone else.
- CV upload: PDF, DOCX, TXT (text extraction; scanned PDFs need pasted text/OCR).
- LinkedIn URL field (LinkedIn usually blocks automated profile scraping).
- Job description via URL fetch or pasted text.
- Interview stage selection and four coaching modes.
- Mock interview with selectable practice areas.
- Personal Takeaway guidance built into the coach prompt.
- Read aloud using browser speech synthesis. Optional ElevenLabs API endpoint is included.

## 1. Run locally

Requirements: Node.js 20+ and npm.

```bash
npm install
cp .env.example .env.local
```

Open `.env.local` and add your Gemini API key:

```env
GEMINI_API_KEY=your_gemini_api_key_here
```

Then:

```bash
npm run dev
```

Open http://localhost:3000.

## 2. Create a Gemini API key

1. Open [Google AI Studio](https://aistudio.google.com/apikey).
2. Sign in with your Google account and create an API key (or select an existing Gemini API project/key).
3. Copy the key and add it to `.env.local` as `GEMINI_API_KEY=...`.
4. Never paste the key into frontend code, GitHub, screenshots, or chat. `.env.local` is ignored by Git.
5. Check your project’s quota, model availability and billing status in AI Studio if requests fail. A paid Google AI subscription does not necessarily mean Gemini API usage is included; API access and billing are managed separately.

The app uses the official `@google/genai` JavaScript SDK and defaults to `gemini-2.5-flash`. You can override the model with `GEMINI_MODEL` in `.env.local` and Vercel environment variables if your account has access to another Gemini model.

## 3. Push to GitHub

Create an empty repository on GitHub, then in this folder run:

```bash
git init
git add .
git commit -m "Build Career Buddy MVP with Gemini"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/career-buddy.git
git push -u origin main
```

Do not commit `.env.local`.

## 4. Deploy to Vercel

1. Sign in at [Vercel](https://vercel.com/) and choose **Add New → Project**.
2. Import your GitHub repository.
3. In Project → Settings → Environment Variables, add:
   - Name: `GEMINI_API_KEY`
   - Value: your Gemini API key
   - Environments: Production, Preview, Development (as desired)
4. Optional: add `GEMINI_MODEL` with value `gemini-2.5-flash`.
5. Deploy. Redeploy after changing environment variables.

Optional ElevenLabs:
- `ELEVENLABS_API_KEY`
- `ELEVENLABS_VOICE_ID`

The current interface uses built-in browser speech for the Listen button. This works without an ElevenLabs account or key. The server-side ElevenLabs endpoint is included as a next step for replacing browser voices with a chosen ElevenLabs voice.

## Important MVP notes
- Uploaded CV text is sent to Google Gemini when you start or continue a coaching session. Treat it as personal data; use a test CV if you are demoing publicly.
- This starter does not persist candidate profiles or chat history in a database. The session lives in browser memory and is lost on refresh.
- The LinkedIn URL is passed as context only; the app does not scrape LinkedIn. Paste relevant LinkedIn text or upload your CV for reliable context.
- Job URL extraction is best-effort. Many job boards block server-side fetching; paste the job description when that happens.
- For a public recruiter demo, add authentication, rate limiting, consent/privacy copy, and a database before accepting other people's CVs.
- Never expose API keys in client-side code or commit them to GitHub.
