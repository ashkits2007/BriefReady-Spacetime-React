# BriefReady · Event Horizon

Next.js, React and TypeScript frontend for reviewing client requests, tracing evidence and comparing scope revisions.

## Run locally

Use Node.js 20.9 or later. From this folder run:

```sh
npm ci
npm run dev
```

Open http://localhost:3000. Run `npm run build` to verify the production build. To produce an offline HTML demo from the same components, run `npm run demo`.

## Demo

Event Horizon opens with an interactive gravity field. Press and drag the mesh to deform it, or hold New project or Open sample to deepen the well beneath the button. Holding an action or icon draws a local depression at the contact point. Keyboard users can focus the field and hold Space or Enter. The fabric settles on release and respects the device’s reduced-motion setting.

Select **New project** to paste a request, or open **Northstar Studio** from the evidence strip to review a sample by status. Select a source-linked requirement to highlight the client’s wording. **Scope compare** shows changes between revisions. The project index supports search, status filters and pins.

The theme picker also includes Ember Desk, Violet Orbit and Golden Hour. The preference is stored in this browser. All four themes share projects, revisions and saved edits.

## FastAPI integration

The current implementation has seeded projects, a limited browser-local review, and browser storage under `briefready.frontend.v1`. Replace `reviewProvider.review(source)` in `lib/review.ts` with the agreed FastAPI call. The interface returns the original source and review items. Items that describe the same requirement should have stable IDs across revisions. For exact quote highlighting, pass the matching substring and, when available, its zero-based UTF-16 start offset. The UI verifies any provided offset against the source before using it. The async request form already displays pending and error states.
