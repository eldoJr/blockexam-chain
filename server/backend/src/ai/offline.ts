import { type Difficulty, type GenerateRequest, type Question, type QuestionProvider, type Subject, validatePaper } from './types.ts';

/**
 * Offline generator: parameterised question templates with computed answers,
 * so every paper is unique and every answer key is correct without a network
 * call. Used when no API key is configured and as the demo default.
 */

type Rng = () => number;
type Template = (r: Rng, d: number) => Omit<Question, 'marks'>;

function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const int = (r: Rng, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
const pick = <T>(r: Rng, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)] as T;

function shuffle<T>(r: Rng, xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j] as T, a[i] as T];
  }
  return a;
}

/** Shuffle the correct option in with distractors; pads distractors so all four differ. */
function mcq(r: Rng, stem: string, topic: string, correct: string, distractors: string[], pad?: () => string): Omit<Question, 'marks'> {
  const opts = [correct];
  for (const d of distractors) if (!opts.includes(d) && opts.length < 4) opts.push(d);
  let guard = 0;
  while (opts.length < 4 && pad && guard++ < 50) {
    const d = pad();
    if (!opts.includes(d)) opts.push(d);
  }
  if (opts.length < 4) throw new Error('could not build four distinct options');
  const options = shuffle(r, opts);
  return { stem, topic, options, answer: options.indexOf(correct) };
}

const num = (n: number, dp = 0) => (dp ? n.toFixed(dp) : String(Math.round(n)));
const sup = (n: number) => String(n).replace(/\d/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(c)] as string);

// ---------------- Calculus I ----------------
const calculus: Template[] = [
  (r, d) => {
    const a = int(r, 2, 9), n = int(r, 2, 3 + d), c = int(r, 1, 3 + d);
    const ans = a * n * c ** (n - 1);
    return mcq(r, `Let f(x) = ${a}x${sup(n)}. What is f′(${c})?`, 'Power rule', num(ans), [num(a * c ** n), num(a * n * c ** n), num(a * (n - 1) * c ** (n - 1))], () => num(ans + int(r, 1, 20)));
  },
  (r, d) => {
    const k = 2 * int(r, 1, 6), b = int(r, 2, 5 + d);
    const ans = (k * b * b) / 2;
    return mcq(r, `Evaluate ∫₀^${b} ${k}x dx.`, 'Definite integrals', num(ans), [num(k * b * b), num(k * b), num(ans + k)], () => num(ans + int(r, 1, 15)));
  },
  (r, d) => {
    const k = 3 * int(r, 1, 3), b = int(r, 2, 3 + d);
    const ans = (k * b ** 3) / 3;
    return mcq(r, `Evaluate ∫₀^${b} ${k}x² dx.`, 'Definite integrals', num(ans), [num(k * b ** 3), num(k * b ** 2), num((k * b ** 2) / 2)], () => num(ans + int(r, 1, 20)));
  },
  (r, d) => {
    const a = int(r, 2, 9 + 3 * d);
    return mcq(r, `Find lim (x → ${a}) of (x² − ${a * a}) / (x − ${a}).`, 'Limits', num(2 * a), [num(a), num(a * a), '0'], () => num(2 * a + int(r, 1, 9)));
  },
  (r, d) => {
    const b = int(r, -6 - d, 6 + d), p = int(r, -4, 4 + d);
    const ans = 2 * p + b;
    const poly = `x²${b === 0 ? '' : b > 0 ? ` + ${b}x` : ` − ${-b}x`} + 1`;
    return mcq(r, `What is the slope of the tangent to y = ${poly} at x = ${p}?`, 'Tangent lines', num(ans), [num(p * p + b * p + 1), num(2 * p), num(p + b)], () => num(ans + int(r, 1, 7)));
  },
  (r, d) => {
    const a = int(r, 1, 9 + d * 4), c = int(r, 1, 20);
    return mcq(r, `At which x does f(x) = x² − ${2 * a}x + ${c} have its minimum?`, 'Optimisation', `x = ${a}`, [`x = ${2 * a}`, `x = ${-a}`, `x = ${c}`], () => `x = ${a + int(r, 1, 5)}`);
  },
  (r, d) => {
    const a = int(r, 2, 5), b = int(r, 1, 3 + d), n = int(r, 2, 3 + d);
    const ans = n * a * b ** (n - 1);
    return mcq(r, `Let g(x) = (${a}x + ${b})${sup(n)}. What is g′(0)?`, 'Chain rule', num(ans), [num(n * b ** (n - 1)), num(a * b ** n), num(n * a * b ** n)], () => num(ans + int(r, 1, 12)));
  },
  (r) => {
    const k = int(r, 2, 12);
    return mcq(r, `What is the derivative of e^(${k}x) evaluated at x = 0?`, 'Exponential functions', num(k), ['1', '0', num(k * k)]);
  },
];

// ---------------- Quantum Mechanics ----------------
const quantum: Template[] = [
  (r, d) => {
    const f = int(r, 30, 95 + d * 20) / 10;
    const ev = 4.135667e-15 * f * 1e14;
    return mcq(r, `A photon has frequency ${f.toFixed(1)} × 10¹⁴ Hz. What is its energy, to two decimals?`, 'Photon energy', `${num(ev, 2)} eV`, [`${num(ev * 2, 2)} eV`, `${num(ev / 2, 2)} eV`, `${num(f, 2)} eV`], () => `${num(ev + int(r, 1, 30) / 100, 2)} eV`);
  },
  (r, d) => {
    const n = int(r, 2, 6 + d * 3), m = int(r, 1, n - 1);
    const ratio = (n * n) / (m * m);
    const fmt = (x: number) => (Number.isInteger(x) ? String(x) : x.toFixed(2));
    return mcq(r, `For a particle in a one-dimensional infinite well, what is the ratio Eₙ/Eₘ for n = ${n}, m = ${m}?`, 'Particle in a box', fmt(ratio), [fmt(n / m), fmt((n * n) / m), fmt(ratio + 1)], () => fmt(ratio + int(r, 2, 9)));
  },
  (r, d) => {
    const n = int(r, 1, 6 + d * 2);
    const e = -13.6 / (n * n);
    return mcq(r, `What is the energy of the hydrogen atom in the n = ${n} state?`, 'Hydrogen atom', `${num(e, 2)} eV`, [`${num(-13.6 / n, 2)} eV`, `${num(13.6 / (n * n), 2)} eV`, `${num(-13.6 * n, 2)} eV`], () => `${num(e - int(r, 1, 50) / 100, 2)} eV`);
  },
  (r, d) => {
    const nf = int(r, 1, 2 + d), ni = int(r, nf + 1, nf + 4 + d);
    const e = 13.6 * (1 / (nf * nf) - 1 / (ni * ni));
    return mcq(r, `A hydrogen electron drops from n = ${ni} to n = ${nf}. What is the energy of the emitted photon?`, 'Spectral lines', `${num(e, 2)} eV`, [`${num(13.6 / (ni * ni), 2)} eV`, `${num(13.6 / (nf * nf), 2)} eV`, `${num(13.6 * (1 / nf - 1 / ni), 2)} eV`], () => `${num(e + int(r, 5, 90) / 100, 2)} eV`);
  },
  (r, d) => {
    const k = int(r, 2, 8 + d * 4);
    return mcq(r, `If a particle's momentum is multiplied by ${k}, its de Broglie wavelength is multiplied by:`, 'Wave-particle duality', `1/${k}`, [`${k}`, `${k * k}`, `1/${k * k}`]);
  },
  (r, d) => {
    const n = int(r, 1, 5 + d * 2);
    return mcq(r, `How many orbitals (ignoring spin) are in the hydrogen shell n = ${n}?`, 'Atomic orbitals', num(n * n), [num(2 * n * n), num(n), num(2 * n)], () => num(n * n + int(r, 1, 9)));
  },
  (r) => {
    const twoS = int(r, 1, 9);
    const s = twoS % 2 ? `${twoS}/2` : String(twoS / 2);
    return mcq(r, `How many spin projection states does a particle of spin s = ${s} have?`, 'Spin', num(twoS + 1), [num(twoS), num(2 * twoS + 1), num(twoS + 2)]);
  },
];

// ---------------- Data Structures ----------------
const dsFacts: [string, string, string[]][] = [
  ['Worst-case lookup in an unbalanced binary search tree', 'O(n)', ['O(log n)', 'O(1)', 'O(n log n)']],
  ['Average-case lookup in a hash table with a good hash function', 'O(1)', ['O(log n)', 'O(n)', 'O(n²)']],
  ['Inserting into a binary heap of n elements', 'O(log n)', ['O(1)', 'O(n)', 'O(n log n)']],
  ['Building a binary heap from n unsorted elements (bottom-up)', 'O(n)', ['O(n log n)', 'O(log n)', 'O(n²)']],
  ['Worst-case time of quicksort', 'O(n²)', ['O(n log n)', 'O(n)', 'O(log n)']],
  ['Worst-case time of merge sort', 'O(n log n)', ['O(n²)', 'O(n)', 'O(log n)']],
  ['Accessing the k-th element of a singly linked list', 'O(k)', ['O(1)', 'O(log k)', 'O(k²)']],
  ['Breadth-first search on a graph with V vertices and E edges (adjacency list)', 'O(V + E)', ['O(V · E)', 'O(V²)', 'O(E log V)']],
];

const dataStructures: Template[] = [
  (r, d) => {
    const n = int(r, 10, 500 * (d + 1) ** 2);
    const ans = Math.floor(Math.log2(n)) + 1;
    return mcq(r, `What is the maximum number of comparisons binary search needs on a sorted array of ${n} elements?`, 'Searching', num(ans), [num(ans + 1), num(ans - 1), num(Math.ceil(n / 2))], () => num(ans + int(r, 2, 6)));
  },
  (r, d) => {
    const i = int(r, 1, 40 + d * 60);
    const parent = Math.floor((i - 1) / 2);
    return mcq(r, `In a 0-indexed array-backed binary heap, what is the index of the parent of index ${i}?`, 'Heaps', num(parent), [num(Math.floor(i / 2)), num(2 * i + 1), num(parent + 1)], () => num(parent + int(r, 2, 6)));
  },
  (r, d) => {
    const i = int(r, 0, 30 + d * 50);
    return mcq(r, `In a 0-indexed array-backed binary heap, what is the index of the right child of index ${i}?`, 'Heaps', num(2 * i + 2), [num(2 * i + 1), num(2 * i), num(Math.floor((i - 1) / 2))], () => num(2 * i + int(r, 3, 6)));
  },
  (r, d) => {
    const h = int(r, 2, 8 + d * 3);
    return mcq(r, `How many nodes does a perfect binary tree with ${h} levels contain?`, 'Trees', num(2 ** h - 1), [num(2 ** h), num(2 ** (h - 1)), num(h * h)], () => num(2 ** h + int(r, 1, 9)));
  },
  (r, d) => {
    const n = int(r, 4, 20 + d * 30);
    return mcq(r, `How many edges does the complete undirected graph on ${n} vertices have?`, 'Graphs', num((n * (n - 1)) / 2), [num(n * (n - 1)), num(n * n), num(n - 1)], () => num((n * (n - 1)) / 2 + int(r, 1, 9)));
  },
  (r, d) => {
    const vals = shuffle(r, [3, 5, 7, 9, 11, 13, 15, 17, 19, 21]).slice(0, 4 + d);
    const pops = int(r, 1, vals.length - 2);
    const top = vals[vals.length - 1 - pops] as number;
    return mcq(r, `Push ${vals.join(', ')} onto an empty stack in that order, then pop ${pops} time${pops > 1 ? 's' : ''}. Which value is on top?`, 'Stacks', num(top), [num(vals[pops] as number), num(vals[vals.length - 1] as number), num(vals[0] as number)], () => num(pick(r, vals)));
  },
  (r, d) => {
    const vals = shuffle(r, [2, 4, 6, 8, 10, 12, 14, 16, 18, 20]).slice(0, 4 + d);
    const deq = int(r, 1, vals.length - 2);
    const front = vals[deq] as number;
    return mcq(r, `Enqueue ${vals.join(', ')} into an empty queue in that order, then dequeue ${deq} time${deq > 1 ? 's' : ''}. Which value is at the front?`, 'Queues', num(front), [num(vals[vals.length - 1 - deq] as number), num(vals[0] as number), num(vals[vals.length - 1] as number)], () => num(pick(r, vals)));
  },
  (r, d) => {
    const m = pick(r, [8, 16, 32, 64, 128]) * (d + 1);
    const n = int(r, 2, m * 2);
    const lf = n / m;
    return mcq(r, `A hash table has ${m} buckets and stores ${n} keys. What is its load factor?`, 'Hashing', lf.toFixed(2), [(m / n).toFixed(2), (lf / 2).toFixed(2), (lf + 0.5).toFixed(2)], () => (lf + int(r, 1, 9) / 10).toFixed(2));
  },
  (r) => {
    const [stem, correct, wrong] = pick(r, dsFacts);
    return mcq(r, `Time complexity: ${stem}?`, 'Complexity', correct, wrong);
  },
];

// ---------------- Organic Chemistry ----------------
const alkanes = ['methane', 'ethane', 'propane', 'butane', 'pentane', 'hexane', 'heptane', 'octane', 'nonane', 'decane', 'undecane', 'dodecane'];
const sub = (n: number) => String(n).replace(/\d/g, (c) => '₀₁₂₃₄₅₆₇₈₉'[Number(c)] as string);
const formula = (c: number, h: number) => `C${c === 1 ? '' : sub(c)}H${h === 1 ? '' : sub(h)}`;
const groups: [string, string, string[]][] = [
  ['–OH bonded to a saturated carbon', 'Alcohol', ['Ether', 'Carboxylic acid', 'Aldehyde']],
  ['–COOH', 'Carboxylic acid', ['Ester', 'Ketone', 'Alcohol']],
  ['–CHO', 'Aldehyde', ['Ketone', 'Ester', 'Amide']],
  ['R–CO–R′', 'Ketone', ['Aldehyde', 'Ether', 'Ester']],
  ['R–COO–R′', 'Ester', ['Ether', 'Carboxylic acid', 'Ketone']],
  ['R–O–R′', 'Ether', ['Ester', 'Alcohol', 'Ketone']],
  ['–NH₂ bonded to carbon', 'Amine', ['Amide', 'Nitrile', 'Imine']],
  ['–CONH₂', 'Amide', ['Amine', 'Ester', 'Nitrile']],
];

const organic: Template[] = [
  (r, d) => {
    const n = int(r, 1, 14 + d * 6);
    const mm = 12.011 * n + 1.008 * (2 * n + 2);
    return mcq(r, `What is the molar mass of the straight-chain alkane with ${n} carbon atom${n > 1 ? 's' : ''}?`, 'Molar mass', `${num(mm, 1)} g/mol`, [`${num(12.011 * n + 1.008 * 2 * n, 1)} g/mol`, `${num(mm + 14.03, 1)} g/mol`, `${num(12.011 * n, 1)} g/mol`], () => `${num(mm + int(r, 2, 40) / 10, 1)} g/mol`);
  },
  (r) => {
    const n = int(r, 1, alkanes.length);
    const name = alkanes[n - 1] as string;
    return mcq(r, `Which alkane has the molecular formula ${formula(n, 2 * n + 2)}?`, 'Nomenclature', name, alkanes.filter((a) => a !== name).slice(Math.max(0, n - 3), Math.max(0, n - 3) + 3), () => pick(r, alkanes));
  },
  (r, d) => {
    const c = int(r, 2, 8 + d * 4);
    const h = 2 * int(r, 1, c + 1);
    const du = (2 * c + 2 - h) / 2;
    return mcq(r, `What is the degree of unsaturation of ${formula(c, h)}?`, 'Unsaturation', num(du), [num(du + 1), num(du + 2), num(du === 0 ? 3 : du - 1)], () => num(du + int(r, 2, 5)));
  },
  (r, d) => {
    const n = int(r, 2, 16 + d * 5);
    return mcq(r, `How many hydrogen atoms are in a straight-chain alkene with ${n} carbons and one C=C bond?`, 'Alkenes', num(2 * n), [num(2 * n + 2), num(2 * n - 2), num(n)], () => num(2 * n + int(r, 3, 6)));
  },
  (r, d) => {
    const n = int(r, 2, 16 + d * 5);
    return mcq(r, `What is the molecular formula of a straight-chain alkyne with ${n} carbons and one C≡C bond?`, 'Alkynes', formula(n, 2 * n - 2), [formula(n, 2 * n), formula(n, 2 * n + 2), formula(n, n)]);
  },
  (r) => {
    const [g, correct, wrong] = pick(r, groups);
    return mcq(r, `Which functional group is ${g}?`, 'Functional groups', correct, wrong);
  },
  (r, d) => {
    const n = int(r, 1, 16 + d * 4);
    const o2 = (3 * n + 1) / 2;
    const f = (x: number) => (Number.isInteger(x) ? String(x) : x.toFixed(1));
    return mcq(r, `How many moles of O₂ are needed to burn 1 mol of ${formula(n, 2 * n + 2)} completely?`, 'Combustion', f(o2), [f(n + 1), f(3 * n), f(o2 + 1)], () => f(o2 + int(r, 2, 6)));
  },
  (r, d) => {
    const n = int(r, 1, 16 + d * 4);
    const pct = ((12.011 * n) / (12.011 * n + 1.008 * (2 * n + 2))) * 100;
    return mcq(r, `What is the mass percentage of carbon in ${formula(n, 2 * n + 2)}?`, 'Composition', `${num(pct, 1)}%`, [`${num(100 - pct, 1)}%`, `${num((n / (3 * n + 2)) * 100, 1)}%`, `${num(Math.min(99.9, pct + 4), 1)}%`], () => `${num(pct - int(r, 2, 9), 1)}%`);
  },
  (r) => {
    const isomers: [number, number][] = [[4, 2], [5, 3], [6, 5], [7, 9], [8, 18], [9, 35], [10, 75]];
    const [n, k] = pick(r, isomers);
    return mcq(r, `How many structural isomers does ${formula(n, 2 * n + 2)} have?`, 'Isomerism', String(k), [String(k + 1), String(n), String(k * 2)]);
  },
  (r, d) => {
    const n = int(r, 2, 14 + d * 4);
    const mm = 12.011 * n + 1.008 * (2 * n);
    return mcq(r, `What is the molar mass of a straight-chain alkene with ${n} carbons and one C=C bond?`, 'Molar mass', `${num(mm, 1)} g/mol`, [`${num(mm + 2.016, 1)} g/mol`, `${num(mm - 2.016, 1)} g/mol`, `${num(12.011 * n, 1)} g/mol`], () => `${num(mm + int(r, 3, 40) / 10, 1)} g/mol`);
  },
];

// ---------------- Technical Writing ----------------
const actors = ['The engineer', 'The committee', 'The auditor', 'The registrar', 'The vendor', 'The analyst', 'The team', 'The examiner', 'The board', 'The supervisor'];
const verbs: [string, string][] = [
  ['approved', 'was approved'], ['reviewed', 'was reviewed'], ['signed', 'was signed'], ['rejected', 'was rejected'], ['submitted', 'was submitted'],
  ['revised', 'was revised'], ['published', 'was published'], ['tested', 'was tested'], ['archived', 'was archived'], ['drafted', 'was drafted'],
];
const objects = ['the proposal', 'the report', 'the contract', 'the budget', 'the schedule', 'the manual', 'the policy', 'the design', 'the request', 'the summary'];
const wordy: [string, string, string[]][] = [
  ['in order to', 'to', ['so as to', 'for the purpose of', 'with the aim to']],
  ['at this point in time', 'now', ['at present time', 'currently at this time', 'presently now']],
  ['due to the fact that', 'because', ['owing to the fact', 'in view of', 'on account of the fact']],
  ['in the event that', 'if', ['in case of the event', 'should it occur that', 'in the case that']],
  ['a large number of', 'many', ['a great deal of', 'a sizeable amount of', 'numerous amounts of']],
  ['prior to', 'before', ['previous to', 'in advance of', 'ahead prior to']],
  ['with regard to', 'about', ['in regard to', 'with respect of', 'as regards to']],
  ['has the ability to', 'can', ['is able to be', 'has capacity to', 'is capable to']],
  ['in close proximity to', 'near', ['in proximity of', 'close nearby to', 'adjacent nearby']],
  ['make a decision', 'decide', ['make a determination', 'come to a decision', 'reach decision']],
  ['conduct an investigation of', 'investigate', ['carry out investigation', 'perform an investigation', 'do investigating of']],
  ['give consideration to', 'consider', ['take into consideration of', 'give thought towards', 'make consideration of']],
];
const docFacts: [string, string, string[]][] = [
  ['Which section lets a decision-maker act without reading the whole report?', 'Executive summary', ['Appendix', 'Glossary', 'Methodology']],
  ['Where should raw data tables that support a report usually go?', 'Appendix', ['Introduction', 'Executive summary', 'Title page']],
  ['Which list type suits steps that must be done in order?', 'Numbered list', ['Bulleted list', 'Definition list', 'Paragraph']],
  ['What should every figure in a technical document have?', 'A numbered caption referenced in the text', ['A decorative border', 'A colour legend', 'Its own page']],
  ['Which tense usually describes how an experiment was carried out?', 'Past tense', ['Future tense', 'Present perfect', 'Conditional']],
  ['In instructions, how should each step begin?', 'With an imperative verb', ['With a noun phrase', 'With the step number spelled out', 'With a warning']],
];

const technicalWriting: Template[] = [
  (r) => {
    const a = pick(r, actors), [act, pass] = pick(r, verbs), o = pick(r, objects);
    const cap = (x: string) => x[0]!.toUpperCase() + x.slice(1);
    const passive = `${cap(o)} ${pass} by ${a.toLowerCase()}.`;
    return mcq(r, `Rewrite in the active voice: “${passive}”`, 'Active voice', `${a} ${act} ${o}.`, [
      `${a} was ${act} ${o}.`,
      `${cap(o)} ${act} ${a.toLowerCase()}.`,
      `${a} has been ${act} by ${o}.`,
    ]);
  },
  (r) => {
    const [phrase, plain, wrong] = pick(r, wordy);
    return mcq(r, `Which is the plainest replacement for “${phrase}”?`, 'Plain language', plain, wrong);
  },
  (r) => {
    const [stem, correct, wrong] = pick(r, docFacts);
    return mcq(r, stem, 'Document structure', correct, wrong);
  },
  (r) => {
    const words = int(r, 12, 40), sentences = int(r, 2, 6);
    const avg = words / sentences;
    return mcq(r, `A paragraph has ${words} words in ${sentences} sentences. What is its average sentence length?`, 'Readability', `${avg.toFixed(1)} words`, [`${(sentences / words * 10).toFixed(1)} words`, `${(avg + 2).toFixed(1)} words`, `${words} words`], () => `${(avg + int(r, 3, 9)).toFixed(1)} words`);
  },
];

// ---------------- Molecular Biology ----------------
const BASES = ['A', 'C', 'G', 'T'] as const;
const COMP: Record<string, string> = { A: 'T', T: 'A', C: 'G', G: 'C' };
const seq = (r: Rng, n: number) => Array.from({ length: n }, () => pick(r, BASES)).join('');
const complement = (s: string) => [...s].map((b) => COMP[b]).join('');
const mutate = (r: Rng, s: string) => {
  const i = int(r, 0, s.length - 1);
  const b = pick(r, BASES.filter((x) => x !== s[i]));
  return s.slice(0, i) + b + s.slice(i + 1);
};

const molecular: Template[] = [
  (r, d) => {
    const s = seq(r, 8 + d * 3);
    const c = complement(s);
    return mcq(r, `What is the complementary strand (read 3′→5′) of 5′-${s}-3′?`, 'Base pairing', c, [[...c].reverse().join(''), c.replace(/T/g, 'U'), mutate(r, c)], () => mutate(r, c));
  },
  (r, d) => {
    const s = seq(r, 8 + d * 3);
    const m = complement(s).replace(/T/g, 'U');
    return mcq(r, `A DNA template strand reads 3′-${s}-5′. What is the mRNA transcript (5′→3′)?`, 'Transcription', m, [complement(s), s.replace(/T/g, 'U'), mutate(r, m)], () => mutate(r, m));
  },
  (r, d) => {
    const s = seq(r, 10 + d * 6);
    const gc = ([...s].filter((b) => b === 'G' || b === 'C').length / s.length) * 100;
    return mcq(r, `What is the GC content of ${s}?`, 'Genome composition', `${num(gc, 1)}%`, [`${num(100 - gc, 1)}%`, `${num(gc / 2, 1)}%`, `${num(Math.min(100, gc + 10), 1)}%`], () => `${num(gc + int(r, 1, 9) * 2.5, 1)}%`);
  },
  (r, d) => {
    const codons = int(r, 20, 120 + d * 200);
    const len = codons * 3;
    return mcq(r, `An open reading frame is ${len} nucleotides long, including the stop codon. How many amino acids does it encode?`, 'Translation', num(codons - 1), [num(codons), num(len), num(Math.floor(len / 4))], () => num(codons + int(r, 2, 8)));
  },
  (r) => {
    const a = int(r, 10, 40);
    const g = (100 - 2 * a) / 2;
    return mcq(r, `Double-stranded DNA from a sample is ${a}% adenine. What percentage is guanine?`, "Chargaff's rules", `${g}%`, [`${a}%`, `${100 - a}%`, `${100 - 2 * a}%`]);
  },
  (r, d) => {
    const n = int(r, 2, 6 + d * 2);
    return mcq(r, `How many distinct DNA sequences of length ${n} are possible?`, 'Sequence space', (4 ** n).toLocaleString('en-US'), [(n ** 4).toLocaleString('en-US'), (4 * n).toLocaleString('en-US'), (2 ** n).toLocaleString('en-US')]);
  },
];

const TEMPLATES: Record<Subject, Template[]> = {
  'Calculus I': calculus,
  'Quantum Mechanics': quantum,
  'Data Structures': dataStructures,
  'Organic Chemistry': organic,
  'Technical Writing': technicalWriting,
  'Molecular Biology': molecular,
};

const MARKS: Record<Difficulty, number> = { Easy: 1, Medium: 2, Hard: 3 };

export class OfflineProvider implements QuestionProvider {
  readonly name = 'offline';
  readonly model = 'blockexam-templates-v1';

  async generate(req: GenerateRequest): Promise<Question[]> {
    const r = mulberry32(req.seed);
    const d = { Easy: 0, Medium: 1, Hard: 2 }[req.difficulty];
    const templates = TEMPLATES[req.subject];
    const out: Question[] = [];
    const seen = new Set<string>();
    let attempts = 0;
    while (out.length < req.count) {
      if (++attempts > req.count * 60) throw new Error(`Offline generator could not produce ${req.count} unique ${req.subject} questions; configure OPENAI_API_KEY for larger papers`);
      const t = templates[int(r, 0, templates.length - 1)] as Template;
      let q: Omit<Question, 'marks'>;
      try {
        q = t(r, d);
      } catch {
        continue;
      }
      const key = q.stem.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ ...q, marks: MARKS[req.difficulty] });
    }
    return validatePaper(shuffle(r, out), req.count);
  }
}
