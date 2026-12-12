# Freelancer Proposal Copilot

Paste a freelance job post. Get a fit score with a visible breakdown, a scam
and red-flag check that shows the exact phrase that triggered each flag, a
Bid / Bid with caution / Skip verdict, and a tailored proposal draft that
stays behind a human approval gate. The draft is never sent automatically;
you review, edit, tick the approval box, then copy it yourself.

Live demo: https://freelancer-proposal-copilot.pages.dev/

Built for the Edvinci AI Hackathon 2026 (11-13 Dec 2026). Code written
in-window, starting Fri 11 Dec 2026 after the 20:00 IST kickoff.

## How to run

No build step and no dependencies.

```bash
npm start          # serves on http://localhost:4173
npm test           # node --test, engine unit tests
```

Or open `index.html` through any static host.

## How AI is used, and the plan for AI being wrong

Rules decide the red flags and the fit score, so the core verdict never
depends on a model call and the demo cannot die if an API is down. The
proposal draft is generated from the job facts and your profile, labelled
"AI draft. Check before sending", and the copy button stays disabled until
you confirm you reviewed and edited it. That human gate is the plan for
when generated text is wrong: nothing reaches a client without your eyes.

An optional AI polish layer (`src/ai.js`) can reword the draft with
Google Gemini when the user pastes their own free API key. The prompt is
built only from the job facts, the matched skills and the flags the rules
found, with hard guardrails: never invent experience or results, keep the
funded-milestone protection line, plain active voice, 180 words maximum.
The exact prompt is shown in the page before and after the call. The key
is sent in one browser request and never stored. If the call fails for
any reason, the template draft stays untouched, and a successful polish
resets the approval checkbox so the new text passes the human gate again.
The prompt builder, response parser and fallback paths are unit tested
with a mock fetch; the live model call needs the user's own key.

## Tools

Vanilla JavaScript ES modules, HTML, CSS, Node's built-in test runner.
Free hosting target: Cloudflare Pages. $0 budget, no paid APIs.

## AI assistant disclosure

Built with an AI coding assistant (Muse), as allowed by the hackathon
rules. Concept, direction and final review: Prasad.
