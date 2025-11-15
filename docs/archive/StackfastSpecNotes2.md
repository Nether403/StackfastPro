This is in great shape—clear scope, strong acceptance criteria, and (critically) you’ve moved the “magic” into a **data‑driven rules + recipe system**. Below is a targeted review with concrete redlines plus an “implementation status” matrix against the code I’ve already given you.


**Excellent**

* Cardinality is explicit and enforced (R2.6).
* Deterministic scoring with explainable breakdowns (R4.5–R4.6).
* Versioned registry for rules/recipes (R6.6, R7.*).
* Performance, a11y, and privacy are **first‑class** (R11, R12).

**Tighten before build**

1. **Cardinality conflict messaging vs prevention**: R2.6 *prevents* invalid multi‑selects, but R6.1 says to *mark them as conflicting*. Pick one UX. (Recommend: prevent; keep the rule as an *invariant* for QA.)
2. **Runtime/hosting consistency**: You include **Deno** but no Deno‑native host (Deno Deploy/Cloudflare Workers). Either drop Deno for v1 or add a Deno host to avoid lots of “false” conflicts.
3. **Export format mismatch**: Spec requires **ZIP** (R7.5). Our current implementation ships **TAR** in-browser (no deps). Decide: (a) allow `.zip` or `.tar`, or (b) add a tiny ZIP lib.
4. **Docs linking**: R7.9 needs vendor docs URLs; `Tool` model should include `docsUrl` (not just `pricing.url`).
5. **Language compat rule** (R6.4) is too broad; as written it may award points for nearly every pair (“both JS”). Constrain it to **runtime/adapter support** only.
6. **Worker requirement wording**: R11.6 says “SHALL implement in a Web Worker”. Add *“when available”* and a main‑thread fallback for SSR/tests.
7. **Styling category**: Add synergy for **Next.js + Tailwind** and make it visible in scoring/suggestions.
8. **Recipe coverage failure mode**: Add “fail‑fast when a required recipe is missing” (you have R7.8), plus a **user‑facing remediation hint**.
9. **Data freshness**: You have “Last verified”. Add how it’s updated (manual flag in registry vs automated check) and a default **staleness threshold** (e.g., 90 days).
10. **Testability**: Add minimum unit tests for rules/scoring/export. (Short Gherkin + “Done = passing tests”.)

---

## Redlines (exact wording to paste)

**R2 – Acceptance Criteria**

> **(Replace R2.6)**
> 6. THE Stack Builder SHALL enforce category cardinality at the **selection layer** (preventing invalid multi‑selections) and surface an inline message **before** any conflicting selection is applied.

**R6 – Acceptance Criteria**

> **(Replace R6.1)**
>
> 1. THE rules engine SHALL include **mutualExclusiveCategory** invariants for categories with cardinality *exactly-one*, *at-most-one*, or *zero-or-one*. These **MUST** be validated in tests and MAY surface diagnostics for telemetry, but the UI **prevents** the conflict at selection time.
>    **(Refine R6.4)**
> 2. WHEN two tools have **explicit runtime or adapter compatibility** (e.g., Tool.supports.runtime includes the other tool’s runtime, or a published adapter exists), THE Stack Builder SHALL add a positive weight (**languageCompat**) **not exceeding +8** to avoid double‑counting with **synergy**.
>    **(Add R6.9)**
> 3. THE rules engine SHALL clamp the final score to **[0, 100]** and cap cumulative **languageCompat** bonuses to a maximum of **+12** per stack.

**R7 – Acceptance Criteria**

> **(Replace R7.5)**
> 5. THE Stack Builder SHALL provide the export in a downloadable **compressed archive** format (**ZIP** by default; **TAR** MAY be offered as a fallback) and copyable text format.
> **(Add R7.10)**
> 10. THE exporter SHALL generate a `README.md` setup guide that includes: (a) ordered **postInstallSteps**, (b) **Caveats** section (if any warnings), and (c) **Links to vendor documentation** for each selected tool.
> **(Add R7.11)**
> 11. ON export failure due to missing recipes, THE exporter SHALL list the **missing recipe key(s)** and suggest the **nearest supported combination** (if available).

**R9 – Acceptance Criteria**

> **(Add R9.8)**
> 8. THE Stack Builder SHALL display a **documentation link** for each tool (`docsUrl`), distinct from pricing information.

**R11 – Acceptance Criteria**

> **(Replace R11.6)**
> 6. THE Stack Builder SHALL run rule evaluation in a **Web Worker when available**; otherwise it SHALL fall back to main‑thread evaluation with the same API.

**New – Data freshness policy**

> **Requirement 13: Data Freshness**
>
> 1. Pricing and integration metadata SHALL include `lastVerified`.
> 2. Data older than **90 days** SHALL display a “May be outdated” badge.
> 3. A **“Refresh catalog”** action SHALL reload the versioned registry without full app redeploy.

**New – Testing requirement**

> **Requirement 14: Testability**
>
> 1. The rules engine SHALL have unit tests covering: (a) cardinality invariants, (b) requiresTool, (c) synergy, (d) score clamping and caps.
> 2. The exporter SHALL have snapshot tests validating generated `package.json`, `.env.example`, and **applied recipe log**.
> 3. The suggestions engine SHALL have tests for the four baseline suggestion rules (frontend→DB, DB→ORM, Auth+DB→Payments, Next→Vercel).

---

## Model deltas (keep catalog aligned with R7.9 & R9.8)

Add the following fields to `Tool` (your `src/types.ts`):

```ts
// Existing:
// pricing?: { model: "free"|"free-tier"|"paid"; note?: string; url?: string; lastVerified?: string };

docsUrl?: string;         // NEW: vendor docs
homepageUrl?: string;     // optional, for R7.9 linking
```

And add from R7.10 (README generation) to `ExportRecipe`:

```ts
targets: {
  // ...
  readme?: {
    title?: string;
    intro?: string;
    includeCaveats?: boolean; // default true
  };
}
```

---

## Deno decision (pick one for v1)

* **Option A (recommended v1):** Drop **Deno** from Backend Runtime to keep scope JS (Node/Bun) and avoid host gaps.
* **Option B:** Keep Deno but **add hosting**: *Deno Deploy* (and optionally *Cloudflare Workers* with Wrangler). Then add rules:

  * `synergy(nextjs, deno)` **not allowed** (hardConflict).
  * `synergy(remix, deno)` with low/medium weight **only** if you plan to support it; otherwise remain neutral.
  * `synergy(deno, deno-deploy)` positive.
  * “If Deno selected, suggest Deno Deploy (priority: high).”

If you keep Deno, add to **Requirement 2**:

> 7. THE Stack Builder SHALL provide an **Edge/Workers Hosting** option including Deno Deploy (and optionally Cloudflare Workers).

---

## Scoring sanity guardrails

Add a normative note under R4.5–R4.6:

* **Base:** 50
* **Bonuses:** +4 to +12 for strong synergies; +4 to +8 for language/adapter; +5 for coverage per key category (DB/ORM). **Max total bonus: +40.**
* **Penalties:** −20 for hard conflicts; −10 for soft conflicts; −15 for unmet requires. **Max total penalty: −70.**
* **Clamp:** 0–100; expose **breakdown** as array of `{reason, weight}`.

This keeps scores explainable and prevents runaway values.

---

## Add two small UX items (cheap wins)

1. **Undo snackbar spec (ties to your R5.7)**

   > Undo SHALL revert the last selection or suggestion-apply within **5 seconds**; beyond that, the action is final.
   > Undo SHALL be keyboard accessible (focus on snackbar; `Enter` to undo).

2. **Collapsed category badges** (echo your earlier idea)

   > When collapsed, show “(1)” count and the **top diagnostic icon** (✓ synergy / ! warning) derived from `diagnostics`.

---

## Implementation status vs this spec (with the code I shipped)

| Requirement               | Status  | Notes / delta to close                                                                                                                      |
| ------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| R1 Tool Selection         | **✓**   | Hooks and ExampleApp cover this.                                                                                                            |
| R2 Core + Cardinality     | **✓**   | Enforced in `useStackSelection`. Keep rule as invariant (not UI error).                                                                     |
| R3 Optional Categories    | **✓/~** | Added **Styling** in spec; not in catalog yet—add Tailwind, CSS Modules, vanilla‑extract.                                                   |
| R4 Real‑Time Validation   | **✓**   | Engine + breakdown implemented; **Worker version** provided. Add 50 ms perf tests later.                                                    |
| R5 Suggestions            | **✓**   | Implemented baseline rules; add Tailwind + Next suggestion if you add Styling.                                                              |
| R6 Rules Engine           | **✓**   | Types + rules present; add score clamp & caps (trivial) and limit languageCompat.                                                           |
| R7 Export                 | **~/×** | Recipes + export log + `.env.example` are in place; **ZIP** not yet (we ship TAR or per‑file download). Add README generation + docs links. |
| R8 Collapsible UI         | **✓**   | Demo includes the behavior; you’ll style it in your real UI.                                                                                |
| R9 Tool Info + Provenance | **~/×** | “Last verified” field present; add `docsUrl`, surface in UI.                                                                                |
| R10 Responsive            | **✓**   | Demo uses inline styles only; your prod UI should finalize breakpoints.                                                                     |
| R11 Performance & A11y    | **✓/~** | Worker path done; add ARIA live regions & keyboard flows to meet AA fully.                                                                  |
| R12 Privacy               | **✓**   | Local‑only mode supported by default; add a telemetry toggle when you wire analytics.                                                       |
| R13 Freshness             | **×**   | **New**—add to spec & catalog ops.                                                                                                          |
| R14 Testing               | **×**   | **New**—add Vitest tests; I can scaffold these next.                                                                                        |

---

## Suggested Gherkin tests to lock behavior

**Cardinality prevention (UI)**

```
Given I have selected Next.js
When I attempt to select Astro
Then Astro is not selected
And I see "Only one Frontend Framework may be selected"
```

**Requires rule with “Fix it” CTA**

```
Given I select Prisma
Then I see an error "Prisma requires a database"
When I click "Fix it"
Then the Database category expands and Postgres is preselected
```

**Score explainability**

```
Given I select Next.js and Vercel
Then the compatibility score >= 60
And the breakdown includes "+12 synergy: First-class adapter and build pipeline"
```

**Export failure message**

```
Given I select SvelteKit + Prisma + MongoDB
When I export
Then I see "Missing recipe: SvelteKit + Prisma + MongoDB"
And I see "Try SvelteKit + Prisma + Postgres"
```

**Data staleness badge**

```
Given a tool has pricing lastVerified older than 90 days
Then I see a "May be outdated" badge on its pricing
```

---

## Concrete next steps (small diffs with big payoff)

1. **Align export format**: Either change R7.5 to “ZIP or TAR” or add a ZIP packer (JSZip) behind a feature flag.
2. **Add `docsUrl` to tools** and surface doc links in the Export README (R7.10–R7.11).
3. **Decide on Deno** (drop for v1 or add Deno Deploy) and add 2–3 rule entries accordingly.
4. **Add Styling catalog** (Tailwind, CSS Modules, vanilla‑extract) + `synergy(nextjs, tailwind)` + suggestion: “Add Tailwind (High)”.
5. **Add score clamp/caps** in the engine (10 lines) and unit tests (Vitest).
6. **A11y polish**: add ARIA live region to the diagnostics panel and keyboard focus management on suggestion apply/undo.

