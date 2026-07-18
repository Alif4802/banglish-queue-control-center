# Banglish Customer Support Queue Control Center
### Product Specification & Directory Blueprint — v1.0
**Stack:** Vite + React + TypeScript + Tailwind CSS + Zustand
**Domain:** Real-time phonetic/code-mixed (Bangla-English) NLP ticket routing

---

## 0. Design Philosophy

This is an **operator tool**, not a marketing dashboard. Every architectural decision below optimizes for three things, in order:

1. **Zero perceived input lag** under sustained high-frequency ticket ingestion.
2. **Data density with legibility** — operators triage hundreds of tickets/hour; whitespace is a cost, not a feature.
3. **Deterministic, testable parsing** — phonetic mapping must be a pure, unit-testable pipeline, not a black box.

---

## 1. System Architecture & Processing Flow

### 1.1 High-Level Data Flow

```
[Mock Stream Producer]
        │  (raw Banglish string + timestamp + fake user id)
        ▼
[Stream Buffer / Ring Queue]  ──── throttles bursts, prevents flooding React
        │  (batched, every ~150–250ms via requestAnimationFrame tick)
        ▼
[Parser Pipeline]  (runs off-thread in a Web Worker once queue depth > threshold)
   1. normalize()        → strip elongations, unify casing, trim punctuation noise
   2. phoneticResolve()   → map variant spellings to canonical root tokens
   3. classifyIntent()    → keyword/score-based theme detection
   4. tagAssign()         → attach {theme, confidence, urgency} metadata
        ▼
[Structured Ticket Object]
        ▼
[Zustand Store — ticketsSlice]  (normalized map, O(1) writes)
        ▼
[Selectors (memoized)]  → derive Kanban columns, ticker feed, analytics aggregates
        ▼
[UI Panes]  (Ticker / Kanban / Analytics) — virtualized render surfaces
```

### 1.2 Simulated Live Stream — Producer Design

The mock producer is a decoupled module, **not** a component. It should be swappable later for a real WebSocket/SSE source without touching the parser or store.

- Implemented as a generator or `setInterval`-driven emitter in `engine/stream/mockProducer.ts`.
- Emits raw payloads shaped like real chat exports:
  ```ts
  interface RawLogEvent {
    id: string;            // uuid
    rawText: string;       // "bhai delivery vhai kbe asbe??"
    channel: "chat" | "sms" | "email";
    emittedAt: number;     // epoch ms
  }
  ```
- Configurable emission profile (`burstMode`, `avgIntervalMs`, `jitter`) so you can stress-test the pipeline at 1/sec vs. 200/sec to validate the performance strategy in §3.
- Producer writes into a **ring buffer** (`streamBuffer.ts`), not directly into Zustand. This decouples *arrival rate* from *render rate* — the single most important decision for avoiding jank.

### 1.3 Parser Pipeline — Processing Stages

All stages are **pure functions**, independently unit-testable, composed into one pipeline function.

**Stage A — `normalize.ts` (Text Cleaning)**
- Collapse elongations: `/(.)\1{2,}/g → "$1$1"` (e.g., `kbeeeee` → `kbee`, preserving doubled consonants common in transliteration rather than over-flattening to single chars).
- Lowercase, strip repeated punctuation (`???` → `?`), trim emoji/noise via a whitelist regex (keep alphanumerics + basic punctuation).
- Tokenize on whitespace, preserving original string for audit/debug view.

**Stage B — `phoneticMap.ts` (Variant Resolution)**
- A **canonical dictionary** (`data/dictionaries/phonetic-variants.json`) maps known spelling clusters to a root token:
  | Variants (raw tokens) | Canonical Root |
  |---|---|
  | `vai`, `bhai`, `vhai`, `bhaii` | `bhai` |
  | `koi`, `koy`, `koiy` | `koi` |
  | `hobe`, `hbe`, `hobey` | `hobe` |
  | `asbe`, `asbay`, `ashbe` | `asbe` |
- Lookup is a flat `Record<string,string>` for O(1) resolution — no runtime fuzzy-matching in the hot path. A **secondary fuzzy pass** (Levenshtein distance ≤ 2, via a lightweight in-house function — no heavy npm dependency) only runs on tokens that miss the dictionary, and only in a debug/"learn mode" that logs unresolved tokens for dictionary curation. This keeps steady-state parsing O(1)-per-token.

**Stage C — `intentClassifier.ts` (Theme Scoring)**
- Weighted keyword scoring per theme, not a single-keyword match, so mixed-intent messages resolve to a dominant theme:
  ```ts
  interface ThemeScore { theme: TicketTheme; score: number; }
  type TicketTheme = "Refund" | "Delivery" | "Quality" | "Price" | "Unclassified";
  ```
- Each canonical root has theme weights, e.g. `hobe` + `refund` root tokens → high `Refund` score; `asbe` + `delivery` root tokens → high `Delivery` score.
- Ties or sub-threshold scores fall into `"Unclassified"` → routed to a manual-triage Kanban swimlane rather than silently guessed — critical for operator trust.

**Stage D — `tagAssign.ts` (Metadata Attachment)**
- Attaches `{ theme, confidence: 0–1, urgency }` where urgency is derived from cheap heuristics (repeated punctuation density, ALL-CAPS ratio pre-normalization, elongation count as a proxy for frustration).

### 1.4 Keeping the Main Thread Free

- **Web Worker offload:** the entire Stage A–D pipeline is bundled into `parser.worker.ts`. The main thread posts a *batch* of raw events (not one at a time — message-passing overhead per-event is wasteful) and receives back a batch of structured tickets.
- **Batching cadence:** the stream buffer flushes to the worker on a `requestAnimationFrame`-aligned interval (or `setTimeout(..., 150)` fallback), never per-keystroke or per-event.
- **Backpressure rule:** if the worker's outbound queue exceeds a configurable depth (e.g., 500 unprocessed events), the buffer starts dropping/coalescing the oldest low-urgency raw events — documented as an explicit, visible "queue overflow" indicator in the UI rather than a silent drop.
- **No worker fallback:** for local dev/small demo scale, allow a synchronous main-thread mode gated by a feature flag (`VITE_USE_WORKER=false`) — useful for debugging pipeline logic without worker devtools friction.

---

## 2. High-Density UI/UX Grid Design

### 2.1 Layout Skeleton (Desktop, ≥1280px)

```
┌──────────────────────────────────────────────────────────────────────┐
│  Top Bar: System status · Throughput · Worker health · Search        │
├───────────────┬──────────────────────────────────┬───────────────────┤
│  LIVE TICKER  │        KANBAN CONTROL BOARD       │  ANALYTICS PANEL  │
│  (raw+parsed  │  Open │ Investigating │ Resolved  │  Queue depth      │
│   feed, dense │  ───  │  ───          │  ───      │  Avg resolve time │
│   scroll list)│  card │  card         │  card     │  Theme breakdown  │
│               │  card │  card         │  card     │  Throughput graph │
│  ~22% width   │        ~56% width                 │   ~22% width      │
└───────────────┴──────────────────────────────────┴───────────────────┘
```

- Grid implemented via CSS Grid (`grid-template-columns: minmax(280px, 1fr) minmax(600px, 3fr) minmax(280px, 1fr)`), not flexbox — column widths must stay predictable at high content density.
- Panes are **independently scrollable** (`overflow-y-auto` + `overscroll-contain`) so triaging the Kanban board never scrolls the ticker out of view.

### 2.2 Live Ticker Pane

- Fixed-height row list (not auto-height cards) — every row is the same pixel height for virtualization math (§3) and visual scanability.
- Row anatomy: `[timestamp][channel icon][theme dot][confidence bar][truncated raw text]`.
- Auto-scroll with a **pause-on-hover** affordance (critical: operators reading a row shouldn't have it yanked away by new events) — resumes on mouse-leave or explicit "resume live" button.
- `aria-live="polite"` region wraps the ticker **but is throttled** — announce only every N seconds or on explicit focus, never per-event, or screen readers will be flooded.

### 2.3 Kanban Control Board

- Three canonical columns: **Open → Investigating → Resolved**, plus a collapsible **Unclassified** swimlane fed by low-confidence parses.
- Cards are compact (fixed ~64–72px height): ticket ID, theme badge (color **+ icon**, never color alone — accessibility), confidence %, age indicator, truncated original text with a hover/click expand.
- Drag-and-drop status transitions via an accessible DnD library (e.g., `@dnd-kit/core`) — supports keyboard-driven moves (`Space` to lift, arrow keys to move, `Space` to drop) so status changes aren't mouse-only.
- Column headers show live counts and a soft capacity warning color shift (not a hard block) when a column exceeds an operator-configurable threshold.

### 2.4 Analytics Panel

- Above-the-fold metrics as compact stat tiles: **Queue Depth**, **Avg. Time-to-Resolve**, **Unclassified Rate**, **Throughput/min**.
- Theme breakdown as a horizontal stacked bar (Refund/Delivery/Quality/Price) rather than a pie — easier to scan at a glance and compare magnitude.
- A rolling throughput sparkline (last N minutes) rendered with a lightweight canvas/SVG chart, not a heavy charting library, to keep this panel cheap to re-render.

### 2.5 Density, Accessibility & Responsive Rules

| Concern | Rule |
|---|---|
| Typography | 12–13px monospace/tabular-nums for IDs, timestamps, counts; 13–14px sans for message text |
| Row height | Fixed, uniform per pane — required for virtualization |
| Color contrast | WCAG AA minimum; theme colors paired with icons/text labels, never color-only encoding |
| Keyboard ops | Full keyboard navigation for Kanban card moves and ticker pause/resume |
| Focus management | DnD lift/drop announces state changes via `aria-live`; focus returns to the moved card post-drop |
| Breakpoints | ≥1280px: 3-pane grid. 768–1279px: Kanban full-width, Ticker/Analytics collapse into tabs. <768px: single-column stacked, Kanban prioritized, ticker becomes a compact bell/notification drawer |
| Motion | Respect `prefers-reduced-motion` — disable ticker auto-scroll animation and card transition easing when set |

---

## 3. Front-End Performance Strategy

### 3.1 State Shape — Normalized, Not Array-of-Objects

```ts
interface TicketsState {
  byId: Record<string, Ticket>;      // O(1) lookup/update
  allIds: string[];                  // insertion-ordered
  columnIds: {
    open: string[];
    investigating: string[];
    resolved: string[];
    unclassified: string[];
  };
}
```
- Never `.find()` or `.filter()` the full array on every render. Column membership is tracked as **arrays of IDs**, so moving a ticket between columns is an ID-array splice, not an object mutation scan.
- Updates use `immer` (via Zustand's `immer` middleware) so reducers read like mutations but produce structurally-shared new state — avoids full-array cloning cost.

### 3.2 Zustand Slice Design

- Split into independent slices to prevent unrelated re-renders:
  - `ticketsSlice` — raw normalized ticket data + column ID arrays.
  - `metricsSlice` — precomputed rolling aggregates, updated on a throttled interval, **not** recalculated from scratch on every ticket write.
  - `uiSlice` — pane visibility, filters, selected ticket, DnD transient state.
- Components subscribe with **selector functions + `useShallow`** (Zustand's shallow-compare hook) so a component reading `columnIds.open` doesn't re-render when `columnIds.resolved` changes.

### 3.3 Memoized Derived Selectors

- All cross-cutting derived views (theme counts, queue depth, avg resolve time) live in `store/selectors/` as **memoized selector factories** (reselect-style: cache last inputs/outputs, recompute only when the relevant slice reference changes).
- Analytics recompute is **decoupled from ticket-write frequency** — metrics update on a fixed tick (e.g., every 500ms–1s) that reads the current store snapshot, rather than firing a recompute on every single incoming ticket. This is the single biggest lever against UI thread contention under bursty load.

### 3.4 Virtualization

- Both the **Live Ticker list** and each **Kanban column's card list** are windowed with `@tanstack/react-virtual` (or `react-window`), rendering only the visible row range (~viewport rows + small overscan buffer).
- Because row heights are fixed (§2.5), virtualization math is simple fixed-size windowing — no expensive dynamic measurement pass.
- Kanban drag-and-drop must remain functional across virtualized boundaries: dragged card is rendered in a portal/overlay layer outside the virtualized list during drag, then reconciled into the correct column on drop.

### 3.5 Ingestion-to-Render Backpressure

- Parser worker emits structured tickets in batches → a single Zustand `addTicketsBatch(tickets: Ticket[])` action performs one state update per batch, not one per ticket — collapses N re-render triggers into 1.
- Batch size and flush interval are tunable constants (`config/performance.ts`) so the demo can visibly show the trade-off between latency and render efficiency (a good README talking point for a portfolio project).

### 3.6 Rendering Cost Control

- Ticket cards and ticker rows are wrapped in `React.memo` with a custom comparator keyed on the fields actually rendered (theme, status, confidence, truncated text) — not the whole ticket object reference.
- Avoid inline arrow functions/object literals passed as props to virtualized list items; hoist handlers via `useCallback` keyed on ticket ID.

---

## 4. Directory & Configuration Boilerplate

```
banglish-queue-control-center/
├── public/
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   └── providers/                 # store provider, theme provider
│   │
│   ├── components/
│   │   ├── ticker/
│   │   │   ├── TickerPane.tsx
│   │   │   └── TickerRow.tsx
│   │   ├── kanban/
│   │   │   ├── KanbanBoard.tsx
│   │   │   ├── KanbanColumn.tsx
│   │   │   └── TicketCard.tsx
│   │   ├── analytics/
│   │   │   ├── AnalyticsPanel.tsx
│   │   │   ├── ThemeBreakdownBar.tsx
│   │   │   └── ThroughputSparkline.tsx
│   │   └── shared/
│   │       ├── ThemeBadge.tsx
│   │       ├── ConfidenceBar.tsx
│   │       └── StatTile.tsx
│   │
│   ├── engine/                        # framework-agnostic core logic
│   │   ├── parser/
│   │   │   ├── normalize.ts
│   │   │   ├── phoneticMap.ts
│   │   │   ├── intentClassifier.ts
│   │   │   ├── tagAssign.ts
│   │   │   ├── pipeline.ts            # composes A→D
│   │   │   └── parser.worker.ts       # worker entrypoint
│   │   └── stream/
│   │       ├── mockProducer.ts
│   │       └── streamBuffer.ts
│   │
│   ├── store/
│   │   ├── index.ts                   # store composition + middleware
│   │   ├── ticketsSlice.ts
│   │   ├── metricsSlice.ts
│   │   ├── uiSlice.ts
│   │   └── selectors/
│   │       ├── columnSelectors.ts
│   │       └── metricsSelectors.ts
│   │
│   ├── data/
│   │   ├── mock-logs/
│   │   │   └── banglish-corpus.json   # sample raw log dataset
│   │   └── dictionaries/
│   │       ├── phonetic-variants.json
│   │       └── intent-keywords.json
│   │
│   ├── types/
│   │   ├── ticket.ts
│   │   └── stream.ts
│   │
│   ├── hooks/
│   │   ├── useVirtualizedList.ts
│   │   └── useStreamController.ts
│   │
│   ├── utils/
│   │   ├── text.ts                    # shared string helpers
│   │   └── time.ts
│   │
│   ├── config/
│   │   └── performance.ts             # batch size, flush interval, worker flag
│   │
│   └── styles/
│       └── globals.css
│
├── tests/
│   ├── engine/parser/                 # unit tests per pipeline stage
│   └── store/                         # selector + slice tests
│
├── tailwind.config.ts
├── vite.config.ts
├── tsconfig.json
├── .eslintrc.cjs
└── package.json
```

### 4.1 Config Notes

- **`vite.config.ts`** — set up path aliases matching the tree above (`@engine`, `@store`, `@components`, `@data`) so imports stay flat regardless of nesting depth; configure `worker: { format: "es" }` for the parser worker.
- **`tailwind.config.ts`** — extend theme with a fixed density scale (custom spacing tokens at 2px increments below Tailwind's default `1`) since default spacing is too coarse for 64–72px card rows; define the 4 theme colors (Refund/Delivery/Quality/Price) as named tokens, not raw hex, so `ThemeBadge` stays semantic.
- **`tsconfig.json`** — enable `"paths"` mirroring the Vite aliases; keep `engine/` strictly typed with no `any` — it's the most test-critical layer.
- **`data/mock-logs/banglish-corpus.json`** — seed with a few hundred varied real-world-style Banglish/code-mixed lines across all four themes plus deliberately ambiguous/noisy ones, so the classifier's `Unclassified` path is exercised from day one rather than only discovered later.

---

## Suggested Build Order

1. `types/ticket.ts` + `engine/parser/*` (pure, testable, no UI dependency).
2. `store/` slices + selectors against static mock data (no stream yet).
3. `Kanban` + `TicketCard` rendering from the static store.
4. `mockProducer` + `streamBuffer` + worker wiring.
5. `TickerPane` + virtualization.
6. `AnalyticsPanel` last — it depends on stable metrics aggregation.

This order lets you validate parsing correctness and UI density independently before introducing the concurrency/performance complexity of the live stream.
