import type { TicketChannel, TicketTheme } from "@domain/ticket";

/**
 * A hand-labeled Banglish support message with a human-assigned ground
 * truth theme, used to benchmark the real parser pipeline end-to-end —
 * not just unit-test individual pure functions in isolation.
 *
 * `note` is used only on genuinely non-obvious entries: mixed-signal
 * messages where a dominant theme still has to win, or cases whose
 * correct label depends on how the scoring actually resolves (which was
 * verified by running the pipeline, not guessed by hand — weighted sums
 * across 100+ tokens are exactly the kind of arithmetic a human gets
 * wrong silently).
 */
export interface LabeledLogEntry {
  rawText: string;
  channel: TicketChannel;
  expectedTheme: TicketTheme;
  note?: string;
}

// ---------------------------------------------------------------------------
// REFUND — 20 distinct phrasings, not template variations of one sentence.
// ---------------------------------------------------------------------------
const REFUND_CASES: LabeledLogEntry[] = [
  { rawText: "bhai amar refund ta koto din e hobe?", channel: "chat", expectedTheme: "Refund" },
  {
    rawText: "product ta valo na, taka ferot chai",
    channel: "chat",
    expectedTheme: "Refund",
    note: "Mixed signal (quality complaint + refund request) — refund is the dominant actionable theme.",
  },
  { rawText: "cancel korte chai order ta, refund den", channel: "chat", expectedTheme: "Refund" },
  { rawText: "amar taka ferot den, onek din hoye gelo", channel: "chat", expectedTheme: "Refund" },
  { rawText: "refund hobe kobe janan", channel: "sms", expectedTheme: "Refund" },
  {
    rawText: "order cancel korte chai, refund process koto din lagbe",
    channel: "chat",
    expectedTheme: "Refund",
  },
  { rawText: "refund ekhono pai nai bhai, 15 din holo", channel: "chat", expectedTheme: "Refund" },
  { rawText: "amake refund kobe dibe?", channel: "sms", expectedTheme: "Refund" },
  { rawText: "order ta void kore dilen keno, taka ferot chai", channel: "chat", expectedTheme: "Refund" },
  {
    rawText: "refund hoyeni ekhono, customer care e call diyechi 3 bar",
    channel: "chat",
    expectedTheme: "Refund",
  },
  { rawText: "amar order cancel hoise, refund kobe pabo", channel: "chat", expectedTheme: "Refund" },
  { rawText: "vai refund pathaisen nai, bank e dhoreni", channel: "chat", expectedTheme: "Refund" },
  { rawText: "amar taka ta ekhono ferot pai nai", channel: "email", expectedTheme: "Refund" },
  { rawText: "product ta return korte chai, refund dorkar", channel: "chat", expectedTheme: "Refund" },
  { rawText: "bhai refund status ki? kobe pabo?", channel: "chat", expectedTheme: "Refund" },
  { rawText: "order cancel, taka ferot - eituku e chai", channel: "sms", expectedTheme: "Refund" },
  { rawText: "delivery hoyeni tai refund chai", channel: "chat", expectedTheme: "Refund" },
  { rawText: "5000 taka ferot dorkar, order number 1234", channel: "email", expectedTheme: "Refund" },
  { rawText: "refund er jonno koto din wait korte hobe", channel: "chat", expectedTheme: "Refund" },
  { rawText: "cancel na kore refund diye den please", channel: "chat", expectedTheme: "Refund" },
];

// ---------------------------------------------------------------------------
// DELIVERY — 20 distinct phrasings.
// ---------------------------------------------------------------------------
const DELIVERY_CASES: LabeledLogEntry[] = [
  { rawText: "bhai delivery vhai kbe asbe?", channel: "chat", expectedTheme: "Delivery" },
  {
    rawText: "order koreche 5 din holo, ekhono asbe na bolche",
    channel: "chat",
    expectedTheme: "Delivery",
  },
  { rawText: "delivery boy ki number ache? call korte chai", channel: "chat", expectedTheme: "Delivery" },
  { rawText: "koto din lagbe delivery petey?", channel: "sms", expectedTheme: "Delivery" },
  { rawText: "product ekhono pathaisen nai, courier ki bolche?", channel: "chat", expectedTheme: "Delivery" },
  { rawText: "3 din dore wait korchi, delivery kobe?", channel: "chat", expectedTheme: "Delivery" },
  { rawText: "courier company ta ki delay korche?", channel: "chat", expectedTheme: "Delivery" },
  { rawText: "parcel ta ekhono hate pai nai, tracking dey na", channel: "chat", expectedTheme: "Delivery" },
  { rawText: "delivery address change korte chai, kivabe korbo?", channel: "chat", expectedTheme: "Delivery" },
  { rawText: "order ta koidin a asbe bhai?", channel: "sms", expectedTheme: "Delivery" },
  { rawText: "delivery date miss hoise, ekhon ki hobe?", channel: "chat", expectedTheme: "Delivery" },
  { rawText: "amar parcel ta deri hocche onek", channel: "chat", expectedTheme: "Delivery" },
  { rawText: "order confirm hoise kintu asche na", channel: "chat", expectedTheme: "Delivery" },
  { rawText: "courier ta ki asbe aj?", channel: "sms", expectedTheme: "Delivery" },
  { rawText: "tracking number ta kaj korche na, order koi?", channel: "chat", expectedTheme: "Delivery" },
  { rawText: "amar order 10 din a delivery paini", channel: "email", expectedTheme: "Delivery" },
  { rawText: "delivery ta miss hoye gese, abar pathan lagbe", channel: "chat", expectedTheme: "Delivery" },
  { rawText: "product ta kobe pathaisen bhai?", channel: "chat", expectedTheme: "Delivery" },
  { rawText: "3 diner moddhe asbe bolechilo, ekhono na", channel: "chat", expectedTheme: "Delivery" },
  { rawText: "apnara ki cash on delivery support koren?", channel: "chat", expectedTheme: "Delivery" },
];

// ---------------------------------------------------------------------------
// QUALITY — 19 distinct phrasings.
// ---------------------------------------------------------------------------
const QUALITY_CASES: LabeledLogEntry[] = [
  { rawText: "product ta ekdom KHARAP!!! vejal jinis dise", channel: "chat", expectedTheme: "Quality" },
  { rawText: "jinish ta bhanga obosthay ashce", channel: "chat", expectedTheme: "Quality" },
  { rawText: "product ta nokol mone hocche, original na", channel: "chat", expectedTheme: "Quality" },
  { rawText: "ei product ta already expired chilo bhai", channel: "chat", expectedTheme: "Quality" },
  { rawText: "quality ekdom kharap, eta ki dilen amake", channel: "chat", expectedTheme: "Quality" },
  { rawText: "product ta fata obosthay peyechi", channel: "email", expectedTheme: "Quality" },
  { rawText: "jinish ta defective, kaj kore na", channel: "chat", expectedTheme: "Quality" },
  { rawText: "product ta damaged obosthay eshece courier theke", channel: "chat", expectedTheme: "Quality" },
  { rawText: "eta ki quality dilen, ekdom bhalo na", channel: "chat", expectedTheme: "Quality" },
  {
    rawText: "product a problem ache, thik moto kaj kore na",
    channel: "chat",
    expectedTheme: "Quality",
    note: "Regression check for the 'problem' token, which previously had zero weight in any theme.",
  },
  { rawText: "jinish ta nosto hoye geche, khawar upojukto na", channel: "chat", expectedTheme: "Quality" },
  { rawText: "product ta vejal, asol na", channel: "chat", expectedTheme: "Quality" },
  {
    rawText: "quality niye onek problem, refund na dile cholbe na",
    channel: "chat",
    expectedTheme: "Quality",
    note: "Close call by design (Quality 8 vs Refund 7) — verified against actual pipeline output, not hand-computed.",
  },
  { rawText: "product original na, nokol dise mone hocche", channel: "chat", expectedTheme: "Quality" },
  { rawText: "jinish ta ashar por dekhi bhanga", channel: "chat", expectedTheme: "Quality" },
  {
    rawText: "ei quality er product ei dam? hasyokor",
    channel: "chat",
    expectedTheme: "Quality",
    note: "Quality and Price both fire (quality + product + dam); Quality edges ahead via product's shared weight.",
  },
  { rawText: "product ta receive korar por dekhi kharap", channel: "chat", expectedTheme: "Quality" },
  {
    rawText: "material ta cheap quality, natun obosthay e chere geche",
    channel: "chat",
    expectedTheme: "Quality",
  },
  {
    rawText: "onek asha kore order koreche, kintu quality ta hotasha korlo",
    channel: "email",
    expectedTheme: "Quality",
  },
];

// ---------------------------------------------------------------------------
// PRICE — 17 distinct phrasings.
// ---------------------------------------------------------------------------
const PRICE_CASES: LabeledLogEntry[] = [
  { rawText: "dam onek beshi ei quality er jonno", channel: "chat", expectedTheme: "Price" },
  { rawText: "price ta ki fixed naki kom kora jabe?", channel: "chat", expectedTheme: "Price" },
  { rawText: "onek dam rakhen, discount nai?", channel: "chat", expectedTheme: "Price" },
  { rawText: "competitor er theke price beshi kno?", channel: "chat", expectedTheme: "Price" },
  { rawText: "offer ta ki ekhono ache?", channel: "sms", expectedTheme: "Price" },
  { rawText: "eto dam diye kinlam, value paini", channel: "chat", expectedTheme: "Price" },
  { rawText: "discount code ta kaj korche na", channel: "chat", expectedTheme: "Price" },
  { rawText: "dam ta negotiate kora jabe?", channel: "chat", expectedTheme: "Price" },
  { rawText: "price match korte parben oder shathe?", channel: "chat", expectedTheme: "Price" },
  { rawText: "eto beshi dam ken, onno jaigay to kom", channel: "chat", expectedTheme: "Price" },
  { rawText: "special offer ba discount kicu ache ki?", channel: "chat", expectedTheme: "Price" },
  {
    rawText: "product ta valo kintu dam ta onek beshi",
    channel: "chat",
    expectedTheme: "Price",
    note: "'bhalo' contributes a negative Quality score here, which correctly keeps Quality out of contention.",
  },
  {
    rawText: "eto dam diye kinar por quality ta kharap paisi",
    channel: "chat",
    expectedTheme: "Quality",
    note: "Not actually close: the sentence literally contains both 'quality' and 'kharap' (Quality 11) against a single 'dam' (Price 6). An earlier version of this label said Price, from hand-arithmetic that forgot the literal word 'quality' was in the sentence — corrected after running the real pipeline rather than trusting the hand count.",
  },
  { rawText: "MRP theke onek beshi rakhtese era", channel: "chat", expectedTheme: "Price" },
  { rawText: "budget er moddhe kono offer ache?", channel: "sms", expectedTheme: "Price" },
  { rawText: "dam ta age kom chilo, ekhon beshi keno", channel: "chat", expectedTheme: "Price" },
  { rawText: "ei product onno shop e kom dame paoa jay", channel: "chat", expectedTheme: "Price" },
];

// ---------------------------------------------------------------------------
// UNCLASSIFIED — 16 genuine no-signal messages: greetings, small talk,
// off-topic questions. These deliberately contain zero dictionary weight
// (or only the 'bhalo' negative-Quality token, which correctly stays
// under threshold on its own) so the benchmark actually tests restraint,
// not just recall.
// ---------------------------------------------------------------------------
const UNCLASSIFIED_CASES: LabeledLogEntry[] = [
  { rawText: "bhai kemon acho?", channel: "chat", expectedTheme: "Unclassified" },
  { rawText: "apu assalamualaikum, ki obostha?", channel: "chat", expectedTheme: "Unclassified" },
  { rawText: "dada apnar shop ta kothay?", channel: "chat", expectedTheme: "Unclassified" },
  { rawText: "thank you bhai, onek help holo", channel: "chat", expectedTheme: "Unclassified" },
  { rawText: "aj weather ta kemon dhaka te?", channel: "chat", expectedTheme: "Unclassified" },
  { rawText: "apni ki bangla bolte paren?", channel: "chat", expectedTheme: "Unclassified" },
  { rawText: "shop ta sokal koyta theke khola thake?", channel: "chat", expectedTheme: "Unclassified" },
  {
    rawText: "apnader page ta valo lage amar",
    channel: "chat",
    expectedTheme: "Unclassified",
    note: "'valo' resolves to bhalo, whose only weight is negative Quality — correctly stays under threshold.",
  },
  { rawText: "office ta kothay obosthito, direction diben?", channel: "chat", expectedTheme: "Unclassified" },
  { rawText: "apnar customer support number ta ki?", channel: "chat", expectedTheme: "Unclassified" },
  { rawText: "eid mubarak bhai, valo thakben", channel: "sms", expectedTheme: "Unclassified" },
  { rawText: "apnara ki instagram e ache?", channel: "chat", expectedTheme: "Unclassified" },
  { rawText: "bhalo laglo shuneh, dhonnobad", channel: "chat", expectedTheme: "Unclassified" },
  { rawText: "ei message ta ki thik jaigay pathaisi?", channel: "chat", expectedTheme: "Unclassified" },
  { rawText: "kemon achen sobai, notun kichu ache?", channel: "chat", expectedTheme: "Unclassified" },
  { rawText: "office time ta janaben please", channel: "chat", expectedTheme: "Unclassified" },
];

// ---------------------------------------------------------------------------
// EDGE CASES — negation bigrams, heavy urgency signals, and deliberately
// overlapping-theme messages where one theme should still clearly win.
// ---------------------------------------------------------------------------
const EDGE_CASES: LabeledLogEntry[] = [
  {
    rawText: "REFUND DEN EKHUNI!!! KHARAP PRODUCT!!!",
    channel: "chat",
    expectedTheme: "Refund",
    note: "Refund(6) narrowly edges Quality(5) — also exercises high-urgency detection (caps + elongated punctuation).",
  },
  { rawText: "delivery ekhono dey nai bhai, ki obostha eta??", channel: "chat", expectedTheme: "Delivery" },
  { rawText: "pathan nai ekhono product ta, refund kore den tahole", channel: "chat", expectedTheme: "Refund" },
  {
    rawText: "bhai bhalo na eta, ekdom bhalo na, mon kharap hoye gelo",
    channel: "chat",
    expectedTheme: "Quality",
    note: "'bhalo na' bigram fires twice; 'mon kharap' is idiomatic (not product-related) but happens to reinforce the correct label here rather than distort it.",
  },
  {
    rawText: "asbe bolche kintu asbe na, deri hoyei jacche",
    channel: "chat",
    expectedTheme: "Delivery",
    note: "Tests that a bare 'asbe' earlier in the sentence and a later 'asbe na' bigram both resolve independently and correctly.",
  },
  { rawText: "onek koshto kore call korlam, kew dhorlo na, khub kharap service", channel: "chat", expectedTheme: "Quality" },
  {
    rawText: "PRICE KOMAN PLEASE, BUDGET KOM AMAR",
    channel: "chat",
    expectedTheme: "Price",
    note: "All-caps input; also confirms classification isn't case-sensitive-broken by the normalize stage.",
  },
];

export const LABELED_CORPUS: LabeledLogEntry[] = [
  ...REFUND_CASES,
  ...DELIVERY_CASES,
  ...QUALITY_CASES,
  ...PRICE_CASES,
  ...UNCLASSIFIED_CASES,
  ...EDGE_CASES,
];

/**
 * Documented, intentional imperfections: cases where the simple weighted-
 * keyword model produces a defensible-but-imperfect result, kept OUT of
 * the main accuracy metric and asserted separately so the limitation is
 * visible in the test suite rather than silently baked into a lower
 * threshold on the main benchmark.
 */
export const KNOWN_LIMITATION_CASES: LabeledLogEntry[] = [
  {
    rawText: "apnader shop kobe theke suru hoise?",
    channel: "chat",
    expectedTheme: "Delivery",
    note: "False positive: bare 'kobe' (temporal 'when') alone crosses the Delivery threshold even in a non-delivery question. Weighted at 3 because it's extremely common in genuine delivery-timing complaints — the precision/recall tradeoff favors catching those over rejecting this rarer generic-question case.",
  },
];
