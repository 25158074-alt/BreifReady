# BriefReady

BriefReady turns one client message into an evidence-linked review and an editable project brief. It is a review aid: people confirm scope with the client.

## Run locally

Prerequisites: Node.js 22 or later and pnpm 11.25.0 (the version recorded in `package.json`).

```bash
git clone https://github.com/25158074-alt/BreifReady.git
cd BreifReady
pnpm install --frozen-lockfile
pnpm dev
```

Open the local URL printed by Vite. The default development server listens on port 3000.

## Verify changes

```bash
pnpm test
pnpm typecheck
pnpm build
```

`pnpm test` runs the Vitest regression suite. `pnpm typecheck` runs the TypeScript project checks. `pnpm build` type-checks and writes the production site to `dist/`.

## Deploy with GitHub Pages

The `Deploy to GitHub Pages` workflow runs tests, builds the app, and deploys the `dist/` directory on pushes to `main` or when started manually. Set the repository’s Pages source to **GitHub Actions** under **Settings → Pages → Build and deployment**.

The deployed project URL is https://25158074-alt.github.io/BreifReady/. GitHub Actions builds with the repository subpath; local and Manus builds continue to use the root path.

## Use the app

1. Paste one client request, or select **Load example** to inspect the sample.
2. Select **Review request**. Findings are labelled Confirmed, Unclear, or Missing.
3. Select an evidence quote to locate that exact phrase in the request.
4. Resolve open questions with the client. Edit the brief, checklist, and questions as needed.
5. Copy the brief or question list. Copying uses the current edited text.

Changing the request after review marks the earlier results as stale. Select **Review updated request** to replace findings and generated outputs. **Clear** removes the request and working draft from the current tab. Reloading or closing the tab discards all work.

## Features and limits

- Conservative, rule-based analysis of scope, timing, budget, audience, platform, content, outcome, design, integrations, and support.
- Exact request excerpts on supported Confirmed and Unclear findings; absent details remain “To be confirmed.”
- Ambiguous and contradictory budget or timing values remain Unclear.
- Negated, tentative, vague, passive, and exploratory mentions are not upgraded to Confirmed.
- Editable brief, checklist, and client questions; checklist edits synchronize with the checklist section in the draft.
- Copy actions report success or failure and use the latest edited content.
- Empty state, sample request, stale-review notice, clearing, repeated add/remove actions, narrow layouts, keyboard focus, and reduced-motion handling.
- One request per browser tab. There is no account, backend, database, analytics, AI service, external integration, file export, autosave, or persistent project history.

## Privacy and data flow

The request and analysis run in the browser and remain in in-memory application state. BriefReady application code does not send request text to a server or save it to browser storage. Copying transfers selected output through the browser clipboard only after the user requests it. Reloading or closing the tab discards the working state. Static site assets are served by the hosting provider.

## Project structure

- `src/App.tsx` — request input, review state, editable outputs, and copy feedback.
- `src/domain/analysis.ts` — pure analysis, evidence extraction, draft generation, and checklist synchronization.
- `src/domain/analysis.test.ts` — Vitest regression tests for analysis and checklist synchronization.
- `requirements.md` — product and privacy requirements.
- `architecture.md` — architecture and design notes.
- `public/manus-routes.json` — declared application route.

## Roadmap

1. Validate the rule-based analyzer against a broader, consented set of anonymized requests and improve rules only where exact evidence can still be shown.
2. Add automated browser-level checks for the paste → review → edit → copy journey across desktop and mobile layouts.
3. Consider optional export formats only after confirming that they fit the privacy and no-persistence product requirements.
4. Collect project-specific user feedback before making claims about measured impact.
