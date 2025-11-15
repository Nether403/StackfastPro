

---


Where we’ll hit friction without more detail

* **Cardinalities & exclusivity** (e.g., can a user pick more than one DB? more than one frontend framework?) aren’t specified.
* **Rule engine** needs a formal data model + scoring weights; otherwise “compatibility score 0–100” will be hand‑wavy.
* **Export** across Node/Bun/Deno (and inclusion of Python) will create version/peer‑dep chaos without a recipe system.
* **Pricing & integrations** data freshness and provenance aren’t defined.
* Missing **non‑functional requirements** (performance budget for “real‑time”, a11y, telemetry/privacy).
* Some category choices undercut your intro (“Full‑Stack JavaScript”)—Python in Backend Runtime, for example.

---

## Spec-level gaps & suggested fixes

### 1) Scope consistency (JS focus vs Python)

* **Issue:** Intro says “Full‑Stack JavaScript,” but *Requirement 2.3* includes Python runtime.
* **Change:** Either (a) drop Python from v1, or (b) rename to “Web Stack Builder” and expand scope intentionally.
  **Recommendation:** Drop for v1. If kept, define it as a **mutually exclusive Language Family** selector that conditionally gates categories (ORMs, frameworks).

### 2) Category cardinalities (one vs many)

Add a **Cardinality** column per category (Must pick exactly 1 / At most 1 / 0–N). Example for v1:

| Category           | Cardinality | Notes                                  |
| ------------------ | ----------: | -------------------------------------- |
| Frontend Framework |   Exactly 1 | Next.js, Remix, Astro, SvelteKit       |
| Backend Runtime    |   Exactly 1 | Node.js, Bun, Deno (drop Python in v1) |
| Hosting            |   Exactly 1 | Vercel, Railway, Fly.io, Netlify       |
| Database           |   At most 1 | Postgres, MongoDB, MySQL, Redis*       |
| ORM                |   At most 1 | Prisma, Drizzle, TypeORM, Mongoose     |
| Auth               |         0–1 | Clerk, Auth0, NextAuth, Supabase Auth  |
| Payments           |         0–1 | Stripe, Lemon Squeezy, Paddle          |
| Email              |         0–1 | Resend, SendGrid, Postmark             |
| Storage            |         0–1 | S3, Cloudinary, UploadThing            |

* Consider moving Redis to a separate **Caching** category later; it’s not a relational DB.

Add acceptance criteria like:

> **R2.AC6**: THE Stack Builder SHALL enforce the cardinality rule for each category and prevent selections that exceed it.

### 3) Expand “Core” vs “Optional” to match real projects

For a pragmatic v1, you’ll be asked about these constantly. Consider adding (even if hidden under “Advanced”):

* **API layer:** tRPC, GraphQL (Apollo/Helix), REST tooling (zod-openapi).
* **Data access layer extensions:** TanStack Query, SWR.
* **Styling/UI:** Tailwind, CSS-in-JS (vanilla-extract), headless UI libs (Radix, Headless UI).
* **Testing:** Playwright, Vitest, Jest, Cypress.
* **DX & Quality:** ESLint, Prettier/Biome, TypeScript config, Husky/lint-staged.
* **Monorepo/build:** pnpm, Turborepo, Nx, Vite/Turbopack.
* **Observability:** Sentry, OpenTelemetry, LogRocket.
* **CI/CD:** GitHub Actions minimal templates.
* **Edge/serverless compute:** Cloudflare Workers, Vercel Edge Runtime.

You don’t need all in v1, but **define the taxonomy now** so your data model and rule engine won’t need a rethink later.

### 4) Rule Engine: make it a first-class artifact

Right now the rules are described narratively. Give them a **typed schema** + a small DSL so they’re data‑driven and testable.

**Proposed TypeScript types (drop-in to your Kiro project):**

```ts
type ToolId = string;
type CategoryId = string;

type Category = {
  id: CategoryId;
  name: string;
  required: boolean;
  cardinality: "exactly-one" | "at-most-one" | "zero-or-one" | "zero-to-many";
  order: number;
};

type Tool = {
  id: ToolId;
  name: string;
  categoryId: CategoryId;
  description: string;
  tags: string[];
  hosted?: boolean;         // true if SaaS-only
  selfHostable?: boolean;   // true if can self-host
  languages: string[];      // ["js","ts","sql","edge"]
  supports: {               // capabilities the tool can satisfy
    runtime?: ("node"|"bun"|"deno")[];
    dbs?: ("postgres"|"mysql"|"sqlite"|"mongodb"|"redis")[];
    frameworks?: ("nextjs"|"remix"|"astro"|"sveltekit")[];
  };
  integrations: ToolId[];   // declared known good pairings
  requires?: { categoryId?: CategoryId; anyOfToolIds?: ToolId[] };
  conflictsWith?: ToolId[]; // hard conflicts
  pricing?: { model: "free"|"free-tier"|"paid"; note?: string; url?: string; lastVerified?: string };
  exportRecipeId?: string;  // link to export recipe
};
```

**Rules as data (weights + diagnostics):**

```ts
type Rule =
  | { kind: "mutualExclusiveCategory"; categoryId: CategoryId; severity: "error" }
  | { kind: "hardConflict"; a: ToolId; b: ToolId; reason: string; weight?: number }
  | { kind: "requiresTool"; tool: ToolId; requiresAnyOf: ToolId[]; reason: string; severity: "error"|"warn" }
  | { kind: "synergy"; a: ToolId; b: ToolId; reason: string; weight: number } // +score
  | { kind: "languageCompat"; tool: ToolId; withTool: ToolId; reason: string; weight: number }
  | { kind: "categoryCoverage"; categoryId: CategoryId; weight: number };      // bonus for essential coverage
```

**Evaluation (O(n²) pairwise)**

* Build a working set `S` of selected tools.
* Apply category cardinality rules.
* For every pair `(i,j) ∈ S`, aggregate:

  * **Conflicts**: add negative weights, register diagnostics.
  * **Synergies/compat**: add positive weights, register diagnostics.
* Apply **requires** rules across `S` → if broken, raise error/warn.
* Normalize score to **0–100** (see Scoring below).

### 5) Scoring: deterministic and explainable

Define an explicit scoring function so “100” means something:

* Start at **50** (neutral).
* **+10** each for: required category coverage met, key synergies (e.g., Next.js + Vercel), ORM<->DB match, Auth<->DB fit (up to a cap).
* **−20** each hard conflict (non‑recoverable), **−10** each soft conflict (workarounds), **−15** missing “requires”.
* Clamp to **[0,100]**.

Return **explanations** alongside score:

```ts
type ScoreBreakdown = {
  base: number;
  bonuses: { reason: string; weight: number }[];
  penalties: { reason: string; weight: number }[];
  total: number;
};
```

### 6) Suggestions Engine (explicit priorities + reasons)

Current acceptance criteria name priorities but don’t define them.

**Spec it like this:**

```ts
type Suggestion = {
  id: string;
  priority: "high"|"medium"|"low";
  reason: string;
  targetCategoryId: CategoryId;
  suggestedToolId?: ToolId;      // optional → can be category-level
  CTA: "expand-category"|"select-tool";
};
```

**Rules examples**

* If `Frontend Framework` chosen and `Database` empty → Suggest `Database` (priority: high).
* If `Database` selected and `ORM` empty → Suggest `ORM` with ORM candidates filtered by DB support.
* If `Auth` + `Database` selected and `Payments` empty → Suggest `Payments` (medium).
* If `Next.js` selected → Suggest `Vercel` with reason “first‑class adapter and build pipeline”.
* If `MongoDB` selected → Prefer `Mongoose` or `Prisma` (Mongo preview caveats if relevant to your catalog).

When the user clicks a suggestion:

* Expand category and **pre‑select** the suggested tool (already in your AC), **but** allow undo with a toast.

### 7) Export system → “recipes”, not ad‑hoc strings

Exporting across different runtimes/frameworks will fail without **recipes** that know the correct packages, scripts, env files, and config fragments.

**Export Recipe schema**

```ts
type ExportRecipe = {
  id: string;
  targets: {
    packageJson: {
      nameGenerator: (stack: Tool[]) => string; // e.g. "stackfast-next-prisma"
      engines?: { node?: string; bun?: string; deno?: string };
      deps: Record<string,string>;     // { "next": "^14.2.0", ... }
      devDeps: Record<string,string>;
      scripts: Record<string,string>;  // { "dev": "next dev", ... }
      peerWarnings?: string[];         // messages to include in guide
    };
    files: Array<{
      path: string; templateId: string; mergeStrategy: "create"|"append"|"patch";
    }>;
    env: { example: Record<string,string>; notes?: string[] };
    postInstallSteps: string[]; // ordered CLI commands, e.g. "prisma init"
    docsLinks?: string[];
  };
  appliesWhen: (stack: Tool[]) => boolean; // e.g., Next + Prisma + Postgres
  conflicts?: string[]; // recipe-level conflicts
};
```

**Exporter algorithm**

1. Resolve a **primary framework recipe** (e.g., Next.js).
2. Merge in secondary recipes (ORM, DB, Auth, Payments) respecting order.
3. Generate:

   * `package.json` with pinned or caret versions
   * `README.md` setup guide (ordered commands + warnings)
   * `.env.example`
   * Minimal config files (`prisma/schema.prisma`, `drizzle.config.ts`, `next.config.ts`, etc.)
4. If any compatibility warnings exist → append “Caveats” section with reasons and workarounds.

**Acceptance criteria additions**

* **R7.AC6**: THE exporter SHALL fail fast with a human‑readable error if a required recipe is missing for the selected stack.
* **R7.AC7**: THE exporter SHALL include an **Export Log** with the list of recipes applied and files written.

### 8) Data provenance & freshness (pricing, integrations)

Since you display pricing and integrations:

* **R9.AC6 (new):** THE Stack Builder SHALL display a *“Last verified on {date}”* note for pricing and a link to vendor pricing docs when available.
* **R9.AC7 (new):** THE Stack Builder SHALL provide a “This info may be outdated” disclaimer toggleable in settings.
* Keep pricing as **free‑form notes** at first; avoid trying to normalize per‑seat vs usage in v1.

### 9) Real‑time performance budget

“Real‑time” should be testable:

* **NFR.PERF.1:** Rule evaluation and UI updates SHOULD complete in **<50ms** for up to **40** selected tools on a typical laptop; **<100ms** on mid‑range mobile.
* Implement evaluation in a **Web Worker** to avoid blocking the UI.

### 10) Accessibility & responsive specifics

You already specify responsive. Add explicit a11y targets:

* **NFR.A11Y.1:** WCAG 2.1 AA contrast, focus states visible, keyboard navigation for all interactive elements.
* **NFR.A11Y.2:** Announce validation messages via ARIA live regions.
* **NFR.A11Y.3:** 44px targets (you already have), with touch spacing guidelines.

### 11) Telemetry & privacy (opt‑in)

* **NFR.PRIV.1:** No selections or exports are transmitted to third parties without opt‑in.
* **NFR.PRIV.2:** If telemetry is enabled, log only anonymous event types: category viewed, tool added/removed, export executed, time to export.
* **NFR.PRIV.3:** Allow “Local‑only mode” flag.

### 12) UI/UX details to nail now

* Show **chips** for conflicts/synergies with short reasons (“Needs Postgres”, “Works best on Vercel”).
* A **score meter** with tooltip drill‑down (use the ScoreBreakdown data).
* **Collapsed category badges**: show selected count and the top conflict/synergy icon inline.
* **Presets**: “SaaS Starter”, “Content Site”, “Realtime App” that pre‑select common stacks (great demo value).

---

## Revised/added acceptance criteria 

**Requirement 1 (Tool Selection Interface) – add**
6. THE Stack Builder SHALL enforce category cardinality rules and prevent invalid multi‑selects with inline messaging.

**Requirement 4 (Real-Time Compatibility) – refine**
6. THE Stack Builder SHALL present an **explainable breakdown** of the compatibility score including a list of bonuses and penalties with reasons.

**Requirement 5 (Suggestions) – refine**
6. Smart Suggestions SHALL expose a **priority** badge (High/Med/Low) and a single‑sentence reason.
7. On accepting a suggestion, THE Stack Builder SHALL pre‑select the suggested tool and surface an **Undo** snackbar.

**Requirement 6 (Rules Engine) – add**
6. Rules SHALL be loaded from a **versioned JSON** (or TS) registry to enable updates without redeploying the app.
7. Each rule SHALL include a **reason** string surfaced to the UI for transparency.

**Requirement 7 (Export) – add**
6. THE exporter SHALL use **recipes** per tool combination to generate package.json, config files, and an ordered setup guide.
7. THE exporter SHALL include `.env.example` with all referenced variables.
8. THE exporter SHALL include an **Export Log** with the list of applied recipes and skipped ones with reasons.
9. THE exporter SHALL fail with a clear message when a required recipe is missing.

**Requirement 9 (Tool Information) – add**
6. THE Stack Builder SHALL display a **“Last verified”** timestamp for pricing info.
7. THE Stack Builder SHALL link to vendor documentation where applicable.

**New Requirement: Non-Functional**

* **Perf:** See NFR.PERF.1 above.
* **A11y:** See NFR.A11Y.1–3 above.
* **Privacy/Telemetry:** See NFR.PRIV.1–3 above.

---

## Sample seed data (concise, realistic)

```ts
const categories: Category[] = [
  { id:"frontend", name:"Frontend Framework", required:true, cardinality:"exactly-one", order:1 },
  { id:"runtime", name:"Backend Runtime", required:true, cardinality:"exactly-one", order:2 },
  { id:"hosting", name:"Hosting", required:true, cardinality:"exactly-one", order:3 },
  { id:"db", name:"Database", required:false, cardinality:"at-most-one", order:4 },
  { id:"orm", name:"ORM", required:false, cardinality:"at-most-one", order:5 },
  { id:"auth", name:"Authentication", required:false, cardinality:"zero-or-one", order:6 },
  { id:"payments", name:"Payments", required:false, cardinality:"zero-or-one", order:7 },
  { id:"email", name:"Email", required:false, cardinality:"zero-or-one", order:8 },
  { id:"storage", name:"Storage", required:false, cardinality:"zero-or-one", order:9 },
];
```

```ts
const tools: Tool[] = [
  { id:"nextjs", name:"Next.js", categoryId:"frontend",
    description:"React framework for the web.",
    tags:["react","ssr","edge"], languages:["js","ts"],
    supports:{ runtime:["node","bun"], frameworks:["nextjs"] },
    integrations:["vercel"], exportRecipeId:"recipe-nextjs"
  },
  { id:"vercel", name:"Vercel", categoryId:"hosting",
    description:"Frontend cloud for Next.js and more.",
    hosted:true, languages:["edge","js","ts"],
    integrations:["nextjs","sveltekit"], exportRecipeId:"recipe-vercel"
  },
  { id:"postgres", name:"Postgres", categoryId:"db",
    description:"Relational database.", selfHostable:true,
    languages:["sql"], exportRecipeId:"recipe-postgres"
  },
  { id:"prisma", name:"Prisma", categoryId:"orm",
    description:"Type-safe ORM.", languages:["js","ts"],
    supports:{ dbs:["postgres","mysql","sqlite","mongodb"] },
    exportRecipeId:"recipe-prisma"
  },
  { id:"clerk", name:"Clerk", categoryId:"auth",
    description:"User management and auth.",
    hosted:true, integrations:["nextjs"], exportRecipeId:"recipe-clerk"
  },
  { id:"stripe", name:"Stripe", categoryId:"payments",
    description:"Payments platform.", hosted:true,
    exportRecipeId:"recipe-stripe"
  },
  { id:"resend", name:"Resend", categoryId:"email",
    description:"Email for developers.", hosted:true,
    integrations:["nextjs"], exportRecipeId:"recipe-resend"
  },
  { id:"s3", name:"Amazon S3", categoryId:"storage",
    description:"Object storage.", hosted:true, selfHostable:false,
    exportRecipeId:"recipe-s3"
  },
];
```

**Rules**

```ts
const rules: Rule[] = [
  { kind:"mutualExclusiveCategory", categoryId:"frontend", severity:"error" },
  { kind:"mutualExclusiveCategory", categoryId:"runtime", severity:"error" },
  { kind:"hardConflict", a:"nextjs", b:"deno", reason:"Next.js requires Node or Bun adapters; Deno unsupported in v1", weight:25 },
  { kind:"synergy", a:"nextjs", b:"vercel", reason:"First-class adapter/build pipeline", weight:12 },
  { kind:"requiresTool", tool:"prisma", requiresAnyOf:["postgres","mysql","sqlite","mongodb"],
    reason:"Prisma needs a compatible database", severity:"error" },
  { kind:"languageCompat", tool:"prisma", withTool:"postgres",
    reason:"ORM supports selected DB", weight:8 },
  { kind:"categoryCoverage", categoryId:"db", weight:5 },
  { kind:"categoryCoverage", categoryId:"orm", weight:5 },
];
```

---

## Example: Export recipe sketch (Next.js + Prisma + Postgres)

```ts
const recipeNextPrismaPg: ExportRecipe = {
  id: "recipe-next-prisma-pg",
  appliesWhen: (stack) => ["nextjs","prisma","postgres"].every(id => stack.some(t=>t.id===id)),
  targets: {
    packageJson: {
      engines: { node: ">=18.17" },
      deps: { next:"^14.2.0", react:"^18.2.0", "react-dom":"^18.2.0", "@prisma/client":"^5.9.0" },
      devDeps: { prisma:"^5.9.0", typescript:"^5.6.0" },
      scripts: {
        dev: "next dev",
        build: "next build",
        start: "next start",
        "db:push": "prisma db push",
        "db:studio": "prisma studio"
      },
    },
    files: [
      { path:"prisma/schema.prisma", templateId:"prisma-pg-schema", mergeStrategy:"create" },
      { path:"src/lib/db.ts", templateId:"prisma-client-init", mergeStrategy:"create" },
      { path:"src/app/api/health/route.ts", templateId:"next-api-health", mergeStrategy:"create" },
    ],
    env: { example: {
      DATABASE_URL: "postgresql://USER:PASSWORD@HOST:5432/DB?schema=public"
    }},
    postInstallSteps: [
      "npx prisma generate",
      "npm run db:push"
    ],
    docsLinks: []
  }
};
```

---

## QA plan (selected Gherkin scenarios)

**Cardinality**

```
Given no tools are selected
When I select Next.js and then Astro
Then I should see an error "Only one Frontend Framework may be selected"
And Astro should not remain selected
```

**Requires rule**

```
Given I select Prisma without a database
Then I see an error "Prisma requires a database" with a "Fix it" button
When I click "Fix it"
Then the Database category expands with Postgres preselected
```

**Scoring transparency**

```
Given I select Next.js and Vercel
Then the compatibility score is 62 or higher
And the breakdown includes "+12 synergy: Next.js + Vercel"
```

**Export failure**

```
Given I select SvelteKit + Prisma + MongoDB
When I export
Then I see "Missing recipe: SvelteKit + Prisma + MongoDB" and export is aborted
```

---

## MVP vs. later roadmap

**MVP (4–6 weeks)**

* Categories + curated options (as-is plus cardinalities).
* Rule engine (data-driven) + score with breakdown.
* Suggestions (3–5 rules).
* Exporter with 3–4 recipes:

  * Next.js + Vercel
  * Next.js + Prisma + Postgres
  * Next.js + Clerk
  * Stripe + Next.js minimal webhook.
* Responsive UI + a11y basics.

**Post‑MVP**

* Presets/templates.
* Advanced categories (testing, CI/CD, observability).
* Import existing repo → detect stack.
* Cloud presets for DB (Neon, PlanetScale) with one-click `.env` scaffolding.
* Telemetry (opt-in) and content freshness service for pricing.

---

## Final notes tailored to your spec

* Keep “3–5 curated options per category” in v1—good constraint. Add a **“See more”** affordance behind a modal so you can grow later without crowding the UI.
* Consider a **registry** repo (`/catalog` directory) where Tools, Rules, and Recipes live as versioned JSON/TS files, with a small test suite running on PRs to catch broken rules.
* Treat “BaaS conflict” rule carefully—your listed options aren’t BaaS (except Supabase Auth). Either add a **BaaS** category (e.g., Firebase, Supabase, Appwrite) or drop that rule for v1.



