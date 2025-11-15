
---

## Green lights

* **All‑client architecture** with Worker offload + localStorage fits the spec and MVP scope.
* **Data‑driven registry** (tools/rules/recipes) is clean and future‑proof.
* **Recipe‑based export** with README/log is the right call.
* Testing plan spans unit/integration/perf/a11y—excellent.

---

## Critical fixes (copy‑paste redlines)

### 1) Diagnostic model vs scoring (missing `weight`)

Your `calculateScore` uses `d.weight`, but `Diagnostic` doesn’t define `weight`. Also Diagnostics are posted across a Worker—**functions won’t cross `postMessage`**.

**Replace your Diagnostic model with:**

```ts
type DiagnosticLevel = "error" | "warning" | "info" | "success";
type DiagnosticCategory = "conflict" | "synergy" | "requirement" | "coverage";

interface Diagnostic {
  id: string;                // unique per evaluation
  ruleId?: string;           // provenance
  ruleVersion?: string;      // provenance
  level: DiagnosticLevel;
  category: DiagnosticCategory;
  message: string;
  toolIds?: ToolId[];        // involved tools
  weight?: number;           // + for bonuses, - for penalties (ENGINE sets this)
  // Data-only CTA descriptor (no functions in Worker payloads)
  cta?: {
    kind: "expand-category" | "select-tool";
    targetCategoryId?: CategoryId;
    suggestedToolId?: ToolId;
    label?: string;
  };
}
```

> **Why:** Keeps scoring deterministic and Worker‑safe. The **engine** sets `weight` from rule matches; the UI only renders.

---

### 2) Scoring should come from **rule matches**, not “diagnostic types”

Your current score sums based on `d.type` (“info/success” = bonus), which couples UI semantics to engine math.

**Replace your scoring function with:**

```ts
function calculateScore(diagnostics: Diagnostic[]): ScoreBreakdown {
  const base = 50;
  const bonuses = diagnostics.filter(d => (d.weight ?? 0) > 0);
  const penalties = diagnostics.filter(d => (d.weight ?? 0) < 0);

  const sum = (arr: Diagnostic[]) => arr.reduce((acc, d) => acc + (d.weight ?? 0), 0);

  // Caps from spec: +40 total bonus, −70 total penalty
  const totalBonuses = Math.min(sum(bonuses), 40);
  const totalPenalties = Math.max(sum(penalties), -70);

  const total = Math.max(0, Math.min(100, base + totalBonuses + totalPenalties));
  return { base, bonuses, penalties, total };
}
```

> **Engine rule application** assigns weights (e.g., synergy +12, capabilityCompat +8, hardConflict −20, requires −15), then diagnostics carry those weights.

---

### 3) Suggestion engine: category IDs & safety

In your suggestion snippet you use `'database'`/`'orm'`/`'hosting'`/`'styling'`. Ensure these **exactly** match catalog category IDs (typos here silently break suggestions). Also guard `supports.dbs` for undefined.

**Patch the ORM suggestion generator:**

```ts
const db = selections.find(t => t.categoryId === "database");
const orm = tools.find(t =>
  t.categoryId === "orm" &&
  Array.isArray(t.supports?.dbs) &&
  t.supports!.dbs!.includes(db!.id as any)
);
```

Or, better: preindex tools by category to avoid O(n²) scans.

---

### 4) Worker RPC: avoid clobbering `onmessage`

Your Worker sample overwrites `onmessage` each call. Use a simple **requestId → resolver Map**.

**Drop‑in RPC wrapper (browser‑safe):**

```ts
type WorkerReq = { id: number; type: "evaluate"; payload: { selections: Tool[]; rules: Rule[] } };
type WorkerRes = { id: number; ok: true; result: EvaluationResult } | { id: number; ok: false; error: string };

export function makeRulesWorker(url: string) {
  const worker = new Worker(url, { type: "module" });
  let nextId = 1;
  const inflight = new Map<number, (res: WorkerRes) => void>();

  worker.onmessage = (e: MessageEvent<WorkerRes>) => {
    const h = inflight.get(e.data.id);
    if (h) { inflight.delete(e.data.id); h(e.data); }
  };

  function evaluate(selections: Tool[], rules: Rule[]): Promise<EvaluationResult> {
    return new Promise((resolve, reject) => {
      const id = nextId++;
      inflight.set(id, (msg) => msg.ok ? resolve(msg.result) : reject(new Error(msg.error)));
      const req: WorkerReq = { id, type: "evaluate", payload: { selections, rules } };
      worker.postMessage(req);
    });
  }

  return { evaluate, terminate: () => worker.terminate() };
}
```

> **Worker file** receives `{ id, type, payload }`, computes, and posts back `{ id, ok, result }`.

---

### 5) Async React anti‑pattern: `useMemo(async …)`

`useMemo` isn’t for Promises. Use `useEffect` + a **sequence token** or **AbortController** to discard stale results.

**Safe pattern:**

```ts
const seq = useRef(0);
const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);

useEffect(() => {
  let cancelled = false;
  const mySeq = ++seq.current;
  (async () => {
    const res = await evaluateRulesWithFallback(selectedTools, rules);
    if (!cancelled && mySeq === seq.current) setEvaluation(res);
  })();
  return () => { cancelled = true; };
}, [selectedTools, rules]);
```

> This prevents out‑of‑order responses from older evaluations racing in.

---

### 6) Data loader: load a **manifest**, not individual JSON files

Your `loadCatalog()` fetches only `tools.json`. You’ll also need rules/recipes (and a single version). Use a **manifest** to fetch the correct set atomically.

**Minimal manifest (public/catalog/v1/manifest.json):**

```json
{
  "version": "v1.0.0",
  "updatedAt": "2025-11-01T00:00:00Z",
  "files": {
    "tools": "/catalog/v1/tools.json",
    "categories": "/catalog/v1/categories.json",
    "rules": "/catalog/v1/rules.json",
    "recipes": "/catalog/v1/recipes.json"
  },
  "etag": "W/\"abc123\""
}
```

**Loader shape:**

```ts
async function loadCatalog(version = import.meta.env.VITE_CATALOG_VERSION) {
  const m = await fetch(`/catalog/${version}/manifest.json`).then(r => r.json());
  const [tools, categories, rules, recipes] = await Promise.all([
    fetch(m.files.tools).then(r => r.json()),
    fetch(m.files.categories).then(r => r.json()),
    fetch(m.files.rules).then(r => r.json()),
    fetch(m.files.recipes).then(r => r.json()),
  ]);
  return { version: m.version, tools, categories, rules, recipes };
}
```

> Cache the **manifest** + payload under one key; record `lastVerified` per entry (ties to your spec).

---

### 7) Export: deterministic merge order + provenance file

Design mentions merge but not the **order** or the machine‑readable log file. Add them so exports are reproducible and debuggable.

**Add to ExportData:**

```ts
type ExportData = {
  files: { path: string; content: string }[];
  log: ExportLog;
  format: "zip" | "tar";
  meta: {
    recipeOrder: string[];     // applied recipe IDs in order
    version: string;           // catalog/recipe set version
    generatedAt: string;       // ISO timestamp
  };
};
```

**Include a file `export-log.json` in `files[]`** mirroring `log` + `meta`.

**Deterministic order:** Frontend → Hosting → Database → ORM → Auth → Payments → Email → Storage (matches spec redline).

---

### 8) Archive generator: **code‑split** ZIP

JSZip is convenient but heavy. Keep UI snappy by dynamic‑importing it only when the user opens Export.

**Pattern:**

```ts
async function buildZip(entries: { path: string; content: string | Uint8Array }[]) {
  const JSZip = (await import("jszip")).default;
  const zip = new JSZip();
  for (const e of entries) zip.file(e.path, e.content);
  const blob = await zip.generateAsync({ type: "blob", compression: "DEFLATE" });
  return blob;
}
```

> If you want to stay dependency‑free for MVP, keep TAR (you already have a tiny packer) and **lazy‑import** ZIP later.

---

## Smaller correctness/consistency fixes

* **Category IDs:** pick a canonical set (`"frontend" | "runtime" | "hosting" | "database" | "orm" | "auth" | "payments" | "email" | "storage" | "styling"`) and **use them everywhere** (suggestion rules, recipes, UI, tests). Avoid earlier `db` vs `database` drift.

* **`Tool.supports.dbs` includes `"sqlite"`** in the model but SQLite isn’t in your Database category. Either add a hidden “SQLite” entry or drop `sqlite` from v1 to avoid “requiresTool → missing candidate” edge cases.

* **Diagnostics `category: 'suggestion'`** — suggestions already have their own model. Keep diagnostics for **engine** concerns only: `conflict | synergy | requirement | coverage`.

* **`ExportRecipe.targets.packageJson.nameGenerator`** is defined as **required**; you’ll rarely need it. Make it optional, default to `"stackfast-app"` or a slug of selections.

* **Error types:** `CardinalityViolationError` and `MissingRequirementError` are correct, but note the UI prevents cardinality violations—these will mostly be thrown by **programmatic** selection (e.g., importing a JSON selection). That’s good.

* **A11y:** your components section mentions `ExportDialog` and `ScoreBreakdown`; ensure dialogs trap focus (Radix does), and route the score updates via an **ARIA live region** (ties to spec).

---

## Architecture & performance notes (practical)

* **Context granularity:** split into small providers (Selection, Evaluation, Suggestions, Export) to avoid app‑wide re‑renders. Provide **selector hooks** or memoized slices (Context value object identity changes only when that slice changes).

* **Debounce:** 80–100 ms is a good starting point on mobile; but only debounce **burst edits**. For single clicks, evaluate immediately (feel fast).

* **Worker warm‑up:** instantiate the Worker on app idle (`requestIdleCallback`) so the first evaluation isn’t delayed by module load/compile.

* **Perf logging:** behind a dev flag, print p50/p95 evaluation times so you can assert R4/R11.

---

## Testing notes (quick adds)

* **Rule provenance test:** each `Diagnostic` with a `ruleId` must map to a known rule in `rules.json` (same version). Fails fast when someone deletes/renames a rule.

* **Export snapshot stability:** assert **exported file order** and **archive content** don’t change across runs with identical selections.

* **Worker fallback:** force a failure (throw inside worker) and ensure main‑thread path returns the same `EvaluationResult`.

---

## Two tiny patches that make UX feel “smart”

1. **Styling synergies** (in rules registry)

* `synergy(nextjs, tailwind): +4`
* `synergy(astro, tailwind): +3`

2. **Suggestion idempotence**

* Guard suggestion “accept” paths so repeated clicks don’t duplicate selection. (Your spec mentions Undo; add a simple `if (alreadySelected) return` in the handler.)

---

## Quick go/no‑go checklist

* [ ] Diagnostic has `weight`, `ruleId`, `ruleVersion`, **no function fields**.
* [ ] Scoring sums `weight`, not UI types.
* [ ] Worker RPC uses request IDs; no `onmessage` clobbering.
* [ ] Catalog loads via **manifest**; cache coherently.
* [ ] Deterministic recipe order; write `export-log.json`.
* [ ] ZIP generator is lazy‑loaded (or TAR kept for MVP).
* [ ] Category IDs unified across code and data.
* [ ] SQLite handled (included or removed) to avoid dead “requires”.
