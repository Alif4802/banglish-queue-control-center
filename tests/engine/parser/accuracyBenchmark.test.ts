import { describe, expect, it } from "vitest";
import { parseBatch, type ParseInput } from "@engine/parser/pipeline";
import {
  KNOWN_LIMITATION_CASES,
  LABELED_CORPUS,
  type LabeledLogEntry,
} from "../../fixtures/labeledCorpus";
import { TICKET_THEMES, type Ticket, type TicketTheme } from "@domain/ticket";

/**
 * This is the "does it actually work" check, as distinct from the unit
 * tests in intentClassifier.test.ts (which verify the scoring math in
 * isolation on hand-picked token arrays). This runs the REAL pipeline —
 * normalize -> phoneticMap -> classify -> tag — against a large, varied,
 * human-labeled dataset and measures actual end-to-end accuracy.
 *
 * Thresholds are intentionally not 100%: a few corpus entries are labeled
 * "close call by design" specifically to test that a genuinely ambiguous
 * message still resolves sensibly, and requiring perfection there would
 * just pressure someone to delete the hard cases instead of keeping the
 * benchmark honest.
 */

function toParseInputs(entries: LabeledLogEntry[]): ParseInput[] {
  const baseTime = Date.now();
  return entries.map((entry, i) => ({
    id: `bench-${i}`,
    rawText: entry.rawText,
    channel: entry.channel,
    emittedAt: baseTime + i,
  }));
}

interface Mismatch {
  rawText: string;
  expected: TicketTheme;
  actual: TicketTheme;
  confidence: number;
  scoreBreakdown: string;
  note?: string;
}

function evaluate(entries: LabeledLogEntry[], tickets: Ticket[]) {
  const mismatches: Mismatch[] = [];
  const confusion = new Map<string, number>();
  const perThemeTotal = new Map<TicketTheme, number>();
  const perThemeCorrect = new Map<TicketTheme, number>();

  entries.forEach((entry, i) => {
    const ticket = tickets[i];
    const confusionKey = `${entry.expectedTheme}->${ticket.meta.theme}`;
    confusion.set(confusionKey, (confusion.get(confusionKey) ?? 0) + 1);

    perThemeTotal.set(entry.expectedTheme, (perThemeTotal.get(entry.expectedTheme) ?? 0) + 1);

    if (ticket.meta.theme === entry.expectedTheme) {
      perThemeCorrect.set(entry.expectedTheme, (perThemeCorrect.get(entry.expectedTheme) ?? 0) + 1);
    } else {
      mismatches.push({
        rawText: entry.rawText,
        expected: entry.expectedTheme,
        actual: ticket.meta.theme,
        confidence: ticket.meta.confidence,
        scoreBreakdown: ticket.meta.themeScores.map((s) => `${s.theme}:${s.score}`).join(" "),
        note: entry.note,
      });
    }
  });

  return { mismatches, confusion, perThemeTotal, perThemeCorrect };
}

function printReport(
  entries: LabeledLogEntry[],
  mismatches: Mismatch[],
  confusion: Map<string, number>,
): void {
  console.log(`\n--- confusion matrix (rows=expected, cols=actual) — ${entries.length} total cases ---`);
  const header = "  ".padEnd(15) + TICKET_THEMES.map((t) => t.slice(0, 4).padEnd(6)).join("");
  console.log(header);
  for (const expected of TICKET_THEMES) {
    const row = TICKET_THEMES.map((actual) =>
      String(confusion.get(`${expected}->${actual}`) ?? 0).padEnd(6),
    ).join("");
    console.log(`  ${expected.padEnd(13)}${row}`);
  }

  if (mismatches.length > 0) {
    console.log(`\n--- ${mismatches.length} mismatch(es) ---`);
    for (const m of mismatches) {
      console.log(`  "${m.rawText}"`);
      console.log(
        `    expected=${m.expected} actual=${m.actual} confidence=${m.confidence} scores=[${m.scoreBreakdown}]`,
      );
      if (m.note) console.log(`    note: ${m.note}`);
    }
  }
  console.log("");
}

describe("parser accuracy benchmark (labeled corpus)", () => {
  const tickets = parseBatch(toParseInputs(LABELED_CORPUS));
  const { mismatches, confusion, perThemeTotal, perThemeCorrect } = evaluate(LABELED_CORPUS, tickets);
  const accuracy = (LABELED_CORPUS.length - mismatches.length) / LABELED_CORPUS.length;

  it(`classifies at least 95% of ${LABELED_CORPUS.length} distinct labeled messages correctly`, () => {
    printReport(LABELED_CORPUS, mismatches, confusion);
    expect(accuracy).toBeGreaterThanOrEqual(0.95);
  });

  it.each(TICKET_THEMES)("holds at least 80%% per-theme accuracy for %s", (theme) => {
    const total = perThemeTotal.get(theme) ?? 0;
    const correct = perThemeCorrect.get(theme) ?? 0;
    if (total === 0) return; // no cases for this theme in the corpus
    expect(correct / total, `${theme}: ${correct}/${total} correct`).toBeGreaterThanOrEqual(0.8);
  });

  it("has at least 15 labeled cases per theme bucket (a benchmark this small isn't a real check)", () => {
    for (const theme of TICKET_THEMES) {
      const total = perThemeTotal.get(theme) ?? 0;
      expect(total, `${theme} has too few cases`).toBeGreaterThanOrEqual(15);
    }
  });
});

describe("documented known limitations", () => {
  const tickets = parseBatch(toParseInputs(KNOWN_LIMITATION_CASES));

  it("matches the documented (imperfect) actual behavior — kept separate so it's visible, not hidden", () => {
    KNOWN_LIMITATION_CASES.forEach((entry, i) => {
      expect(tickets[i].meta.theme, entry.note ?? entry.rawText).toBe(entry.expectedTheme);
    });
  });
});
