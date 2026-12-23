# Resolve

An assistant for payment disputes, built around an Angular app. A customer says "I returned this, but I'm still being billed" and adds proof. The assistant checks the evidence live on the page and drafts a reply. **A person makes every decision.**

This is a portfolio demo. All orders, people and policies are made up, and no real payments are involved.

> **About the AI:** without a key, the app uses free keyword rules instead of an AI model, and says so on screen. With a key, it uses `openai/gpt-oss-20b`. See [Use a real AI model](#use-a-real-ai-model).

## Run it

With [Docker Desktop](https://www.docker.com/products/docker-desktop/):

```bash
docker compose up --build
```

Then open <http://localhost:8080>. Stop it with `Ctrl+C`. To delete all data and start fresh, run `docker compose down --volumes`.

Without Docker, you need Python 3.13 or later and Node.js 26. Start the API in one terminal:

```bash
cd backend
python3 -m venv .venv
.venv/bin/pip install -e '.[dev]'
.venv/bin/uvicorn app.main:app --reload
```

Start the app in another, then open <http://localhost:4200>:

```bash
cd frontend
npm ci
npm start
```

The first start creates a SQLite file with three orders to try and 320 made-up cases.

## Three-minute demo

The files are in [`samples`](samples).

1. On **Report a problem**, pick the trail running shoes. Add a return date and a short description, attach `1-return-receipt.pdf` and `2-delivery-confirmation.pdf`, and send it.
2. Open **Case workspace**, search for `trail` and open the case. The check starts and shows each step.
3. Press **Show in 1-return-receipt.pdf**. The document opens with the quote marked.
4. Add `3-refund-confirmation.pdf` as a merchant document. The check runs again and now suggests accepting the claim.
5. Edit the reply, compare it with the draft, choose a decision and send it.
6. Switch to German at the top of the page.

To see a contradiction, use `wrong-order-refund.pdf` in step 4.

## The Angular app

| What | Where to look |
| --- | --- |
| Live updates: the server sends one line of JSON per step, and signals show it | [`json-lines.ts`](frontend/src/app/disputes/json-lines.ts), [`live-check.ts`](frontend/src/app/workspace/live-check.ts) |
| A PDF viewer with the quote marked, loaded with `@defer` only when needed | [`document-viewer`](frontend/src/app/workspace/document-viewer) |
| Search, filter, sorting and page kept in the address | [`case-list-page.ts`](frontend/src/app/workspace/case-list-page.ts), [`case-list-query.ts`](frontend/src/app/workspace/case-list-query.ts) |
| A word-by-word comparison of the draft and the person's reply | [`text-diff.ts`](frontend/src/app/workspace/text-diff.ts) |
| A component library with its own Storybook | [`projects/ui`](frontend/projects/ui) |
| Signal Forms, with the rules outside the component | [`report-form-model.ts`](frontend/src/app/report/report-form-model.ts) |
| State in signals, `httpResource` for reading, no zone.js | [`case-store.ts`](frontend/src/app/workspace/case-store.ts) |
| A new draft never overwrites a person's own text | [`decision-draft.ts`](frontend/src/app/workspace/decision-draft.ts) |
| English and German | [`language.ts`](frontend/src/language.ts), [`de.json`](frontend/src/locale/de.json) |

See the component library:

```bash
cd frontend && npm run storybook
```

## How it works

```mermaid
flowchart LR
  A[Angular app] -->|report, decide| B[Python API]
  B -->|one line per step| A
  B --> C[(SQLite file)]
  B -->|with a key| D[AI model]
```

A case worker opens a case, and the app asks the API to check the evidence. The API reports every step: what it is looking for, what it found, its suggestion and the draft reply, word by word. The result is saved at the end, so the next visit shows it right away.

Leaving the page cancels the check, and nothing half-finished is saved. This keeps the backend small, because it needs no queue and no second program. The cost is that a check only runs while someone watches it.

Deadlines, status changes and the suggestion itself are ordinary code in [`rules.py`](backend/app/domain/rules.py) and [`suggestion.py`](backend/app/analysis/suggestion.py). An AI model only reads documents and writes the draft. Every quote it gives is looked up in the document, and a made-up quote is never shown as evidence.

## Use a real AI model

Any host with an OpenAI-compatible API works.

1. Copy `backend/.env.example` to `backend/.env`.
2. Fill in your key and the address of your host's API. Git ignores this file.
3. Restart the app. The evidence check now names the model.

With a real model, the text of uploaded documents and the case details go to that host. Use only made-up files.

## Checks

```bash
cd backend && .venv/bin/ruff check . && .venv/bin/mypy && .venv/bin/pytest
```

```bash
cd frontend && npm run lint && npm test -- --no-watch && npm run build && npm run e2e
```

The browser tests start everything they need. They use Google Chrome and WebKit, the engine behind Safari. Install WebKit once with `npx playwright install webkit`. Firefox has its own command, `npm run e2e:firefox`, after `npx playwright install firefox`.

They include automated accessibility checks (WCAG 2.2 AA rules) on the main pages and every component example, and limits for the size of the first page.

After changing a text in the app, run `npm run i18n` and add the German version to `de.json`. A test fails if one is missing.

## Known limits

- There is no login. Anyone who can open the workspace can decide cases, so run it only on your own computer.
- Only one kind of dispute is supported: a return that wasn't processed.
- Text in photos and scans isn't read. The app lists those files so that a person checks them.
- The app switches off the browser's own page translation, because it breaks texts that change while the page is open. English and German are built in.
- The German version translates the app itself. The assistant's findings and drafts, the audit log and some error messages from the server stay in English.
- `openai/gpt-oss-20b` has only been tested with a stand-in server so far, not with a real host.
