# Banglish Customer Support Queue Control Center

A high-density, real-time ticket routing dashboard that parses unstructured,
phonetically inconsistent Banglish and code-mixed customer support logs
(e.g. `"bhai delivery vhai kbe asbe?"`) into themed, triaged support tickets.

Built with **Vite + React 19 + TypeScript + Tailwind CSS v4 + Zustand**.

> Full architectural rationale lives in `docs/blueprint.md` (the v1.0 product
> spec this repo implements). This README covers what's actually built and
> how to run it.

## Status

This repo is being built against a 6-step build order (see the blueprint).
Progress so far:

| Step | Scope | Status |
|---|---|---|
| 1 | Types + parser engine (`normalize` -> `phoneticMap` -> `intentClassifier` -> `tagAssign` -> `pipeline`) | Done, 100% test-covered |
| 2 | Zustand store (tickets/UI/metrics slices + memoized selectors) against static data | Done, 100% test-covered |
| 3 | Kanban board + `TicketCard` rendering from the store | Not started |
| 4 | Mock stream producer + buffer + Web Worker wiring | Not started |
| 5 | Live ticker + virtualization | Not started |
| 6 | Analytics panel | Not started |

`App.tsx` right now is a **temporary verification screen**, not the final
dashboard — it seeds the store from the mock corpus, runs it through the
real parser, and renders a plain table so you can see the engine and store
agreeing with each other. It gets replaced in Step 3.

## Classification quality

The dictionaries and the benchmark that checks them were built together and
verified by actually running the pipeline, not by hand-computing expected
scores (see `tests/engine/parser/accuracyBenchmark.test.ts` if you want the
receipts — including one case where my own hand-picked "expected" label
was wrong, caught by the benchmark, and fixed in the test rather than the
dictionary).

- **162 phonetic variant spellings** resolving to **50 canonical roots**,
  across greetings/address terms, all four themes, and negation patterns
  (including two-word forms like "dey nai" / "pathan nai").
- **50 weighted (theme, root) keyword pairs** driving classification.
- **99 distinct hand-labeled messages** (`tests/fixtures/labeledCorpus.ts`)
  spanning all four themes, genuine no-signal chit-chat, and deliberately
  tricky mixed-signal/negation/all-caps edge cases — not template variations
  of the same five sentences.
- **100% accuracy** on that labeled set as of this commit (benchmark asserts
  ≥95% overall and ≥80% per theme, so it has headroom before it goes red —
  it isn't tuned to just barely pass).
- **1 documented, intentional limitation** (`KNOWN_LIMITATION_CASES`): a
  bare "kobe" (temporal "when") alone crosses the Delivery threshold even
  outside a delivery context. Kept as a known precision/recall tradeoff,
  not hidden.
- A separate **dictionary integrity suite**
  (`tests/data/dictionaryIntegrity.test.ts`) checks the raw JSON text for
  duplicate keys (which `JSON.parse` would otherwise silently mask by
  keeping only the last one), malformed canonical values, dead/unreachable
  weighted roots, and zero/invalid weights.

## Getting started

```bash
npm install
npm run dev        # start the dev server
npm run test       # run the full vitest suite once
npm run test:watch # run tests in watch mode
npm run build      # type-check (tsc -b) + production build
npm run lint       # oxlint
```

## What's real right now

- **Parser engine** (`src/engine/parser/`): four pure, independently-tested
  stages composed in `pipeline.ts`. Handles character elongation collapse,
  phonetic variant resolution (including two-word negation patterns like
  "dey nai"), weighted multi-theme intent scoring, and urgency heuristics.
- **Store** (`src/store/`): normalized ticket state (`byId` + per-status ID
  arrays, not a flat array), a Zustand slices composition
  (tickets/UI/metrics), and reselect-style memoized selectors
  (`src/utils/memoize.ts`) for Kanban column views and analytics.
- **99 passing tests across 13 files** — parser stages, selectors, store
  slices, dictionary integrity, and the accuracy benchmark. Run
  `npm run test` to verify. Nothing here is illustrative pseudocode; it's
  real, running TypeScript checked against real output.

## Directory layout

See `docs/blueprint.md` Section 4 for the full intended layout and rationale.
The short version: `engine/` is framework-agnostic parsing logic, `store/`
is Zustand state + selectors, `data/dictionaries/` holds the phonetic and
intent keyword tables that drive classification, and `components/` (not
yet populated) will hold the ticker/Kanban/analytics UI.

## A known judgment call worth flagging

The classification threshold and urgency weights are reasonable, tested
starting points but not a rigorously tuned model in the ML sense — they're
hand-set weights validated against a 99-message labeled benchmark I also
wrote, which means I was grading my own homework. The dictionaries now have
real breadth (162 variants / 50 roots) and 100% measured accuracy on that
set, but a 99-message benchmark I curated myself is still a much smaller
and friendlier distribution than a real, messy support-log dump would be.
If classification accuracy matters beyond this portfolio project, the
highest-leverage next step is running the pipeline against real (or a much
larger synthetic) log sample and expanding `labeledCorpus.ts` with whatever
that surfaces — not further hand-tuning against the same 99 examples.
