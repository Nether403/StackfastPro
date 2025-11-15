
* Strongly‑typed **catalog**, **rules**, and **recipes** (lightweight).
* An **evaluation engine** that returns `{ score, breakdown, diagnostics }`.
* A **suggestions engine** that returns actionable “next step” suggestions.
* A tiny **exporter stub** with a single working recipe (Next.js + Prisma + Postgres) to show how the pieces fit.
* A small **example** you can run to sanity‑check behavior.

> **How to use**: (e.g., `stackfast/`), run `example.ts`, and then wire `evaluateSelection` and `generateSuggestions` to your UI. No external deps.

---

## File structure

```
stackfast/
  src/
    types.ts
    catalog.ts
    rules.ts
    engine.ts
    suggestions.ts
    exporter.ts
    index.ts
    example.ts
```

---

## `src/types.ts`

```ts
// Core types for StackFast

export type ToolId = string;
export type CategoryId = string;

export type Cardinality =
  | "exactly-one"
  | "at-most-one"
  | "zero-or-one"
  | "zero-to-many";

export type Category = {
  id: CategoryId;
  name: string;
  required: boolean;
  cardinality: Cardinality;
  order: number;
};

export type Tool = {
  id: ToolId;
  name: string;
  categoryId: CategoryId;
  description: string;
  tags: string[];
  hosted?: boolean;        // SaaS-only
  selfHostable?: boolean;  // can self-host
  languages?: string[];    // ["js","ts","sql","edge"]
  supports?: {
    runtime?: ("node"|"bun"|"deno")[];
    dbs?: ("postgres"|"mysql"|"sqlite"|"mongodb"|"redis")[];
    frameworks?: ("nextjs"|"remix"|"astro"|"sveltekit")[];
  };
  integrations?: ToolId[];   // known good pairings
  requires?: { categoryId?: CategoryId; anyOfToolIds?: ToolId[] };
  conflictsWith?: ToolId[];  // hard conflicts
  pricing?: {
    model: "free"|"free-tier"|"paid";
    note?: string;
    url?: string;
    lastVerified?: string;
  };
  exportRecipeId?: string;   // link to export recipe
};

export type Rule =
  | { kind: "mutualExclusiveCategory"; categoryId: CategoryId; severity: "error" }
  | { kind: "hardConflict"; a: ToolId; b: ToolId; reason: string; weight?: number }
  | { kind: "requiresTool"; tool: ToolId; requiresAnyOf: ToolId[]; reason: string; severity: "error"|"warn" }
  | { kind: "synergy"; a: ToolId; b: ToolId; reason: string; weight: number }
  | { kind: "languageCompat"; tool: ToolId; withTool: ToolId; reason: string; weight: number }
  | { kind: "categoryCoverage"; categoryId: CategoryId; weight: number };

export type ScoreBreakdown = {
  base: number;
  bonuses: { reason: string; weight: number }[];
  penalties: { reason: string; weight: number }[];
  total: number; // 0..100
};

export type DiagnosticLevel = "info" | "warn" | "error";
export type DiagnosticCode =
  | "CARDINALITY"
  | "REQUIRES"
  | "CONFLICT"
  | "SYNERGY"
  | "COVERAGE";

export type Diagnostic = {
  level: DiagnosticLevel;
  code: DiagnosticCode;
  message: string;
  tools?: ToolId[];
  categoryId?: CategoryId;
};

export type EvaluationResult = {
  score: number;
  breakdown: ScoreBreakdown;
  diagnostics: Diagnostic[];
  selected: Tool[]; // normalized, deduped list
  byCategory: Record<CategoryId, Tool[]>;
};

export type Suggestion = {
  id: string;
  priority: "high" | "medium" | "low";
  reason: string;
  targetCategoryId: CategoryId;
  suggestedToolId?: ToolId; // optional: category-level suggestion if omitted
  CTA: "expand-category" | "select-tool";
};

export type ExportFile = { path: string; contents: string };
export type ExportLogEntry = { kind: "apply" | "skip" | "warn"; message: string };

export type ExportRecipe = {
  id: string;
  appliesWhen: (stack: Tool[]) => boolean;
  conflicts?: string[];
  targets: {
    packageJson: {
      nameGenerator?: (stack: Tool[]) => string;
      engines?: { node?: string; bun?: string; deno?: string };
      deps?: Record<string, string>;
      devDeps?: Record<string, string>;
      scripts?: Record<string, string>;
      peerWarnings?: string[];
    };
    files?: Array<{ path: string; templateId: string; mergeStrategy: "create"|"append"|"patch" }>;
    env?: { example?: Record<string, string>; notes?: string[] };
    postInstallSteps?: string[];
    docsLinks?: string[];
  };
};

export type ExportResult = {
  packageJson: Record<string, unknown>;
  files: ExportFile[];
  envExample: Record<string, string>;
  log: ExportLogEntry[];
  warnings: string[];
};

export type Catalog = {
  categories: Category[];
  tools: Tool[];
  rules: Rule[];
  recipes?: ExportRecipe[];
  // derived:
  toolById?: Record<string, Tool>;
  categoryById?: Record<string, Category>;
};
```

---

## `src/catalog.ts`

```ts
import { Catalog, Category, Tool } from "./types";

// Categories with explicit cardinality
const categories: Category[] = [
  { id:"frontend", name:"Frontend Framework", required:true, cardinality:"exactly-one", order:1 },
  { id:"runtime",  name:"Backend Runtime",   required:true, cardinality:"exactly-one", order:2 },
  { id:"hosting",  name:"Hosting",           required:true, cardinality:"exactly-one", order:3 },
  { id:"db",       name:"Database",          required:false, cardinality:"at-most-one", order:4 },
  { id:"orm",      name:"ORM",               required:false, cardinality:"at-most-one", order:5 },
  { id:"auth",     name:"Authentication",    required:false, cardinality:"zero-or-one", order:6 },
  { id:"payments", name:"Payments",          required:false, cardinality:"zero-or-one", order:7 },
  { id:"email",    name:"Email",             required:false, cardinality:"zero-or-one", order:8 },
  { id:"storage",  name:"Storage",           required:false, cardinality:"zero-or-one", order:9 },
];

// Curated tool list (concise but realistic)
const tools: Tool[] = [
  // Frontend
  { id:"nextjs", name:"Next.js", categoryId:"frontend",
    description:"React framework for the web.",
    tags:["react","ssr","edge"], languages:["js","ts"],
    supports:{ runtime:["node","bun"], frameworks:["nextjs"] },
    integrations:["vercel"], exportRecipeId:"recipe-nextjs"
  },
  { id:"remix", name:"Remix", categoryId:"frontend",
    description:"Full stack React framework.",
    tags:["react","ssr"], languages:["js","ts"],
    supports:{ runtime:["node","bun"], frameworks:["remix"] },
    integrations:["flyio","netlify"]
  },
  { id:"astro", name:"Astro", categoryId:"frontend",
    description:"Content-focused web framework.",
    tags:["islands","ssg"], languages:["js","ts"],
    supports:{ runtime:["node","bun"], frameworks:["astro"] },
    integrations:["netlify"]
  },
  { id:"sveltekit", name:"SvelteKit", categoryId:"frontend",
    description:"Svelte framework.",
    tags:["svelte","ssr"], languages:["js","ts"],
    supports:{ runtime:["node","bun"], frameworks:["sveltekit"] },
    integrations:["vercel","netlify"]
  },

  // Runtime
  { id:"node", name:"Node.js", categoryId:"runtime",
    description:"JavaScript runtime.", tags:["runtime"], languages:["js"]
  },
  { id:"bun", name:"Bun", categoryId:"runtime",
    description:"Fast JS runtime & toolkit.", tags:["runtime"], languages:["js"]
  },
  { id:"deno", name:"Deno", categoryId:"runtime",
    description:"Secure JS/TS runtime.", tags:["runtime"], languages:["js","ts"]
  },

  // Hosting
  { id:"vercel", name:"Vercel", categoryId:"hosting",
    description:"Frontend cloud.", hosted:true, languages:["js","ts","edge"],
    integrations:["nextjs","sveltekit"], exportRecipeId:"recipe-vercel"
  },
  { id:"railway", name:"Railway", categoryId:"hosting",
    description:"General app hosting.", hosted:true
  },
  { id:"flyio", name:"Fly.io", categoryId:"hosting",
    description:"Global app platform.", hosted:true
  },
  { id:"netlify", name:"Netlify", categoryId:"hosting",
    description:"Web projects hosting.", hosted:true
  },

  // Databases
  { id:"postgres", name:"Postgres", categoryId:"db",
    description:"Relational database.", selfHostable:true, languages:["sql"]
  },
  { id:"mysql", name:"MySQL", categoryId:"db",
    description:"Relational database.", selfHostable:true, languages:["sql"]
  },
  { id:"mongodb", name:"MongoDB", categoryId:"db",
    description:"Document database.", selfHostable:true
  },
  { id:"redis", name:"Redis", categoryId:"db",
    description:"In-memory data store.", selfHostable:true, tags:["cache"]
  },

  // ORM
  { id:"prisma", name:"Prisma", categoryId:"orm",
    description:"Type-safe ORM.", languages:["js","ts"],
    supports:{ dbs:["postgres","mysql","sqlite","mongodb"] }
  },
  { id:"drizzle", name:"Drizzle ORM", categoryId:"orm",
    description:"Lightweight type-safe ORM.", languages:["js","ts"],
    supports:{ dbs:["postgres","mysql","sqlite"] }
  },
  { id:"typeorm", name:"TypeORM", categoryId:"orm",
    description:"ORM for TypeScript.", languages:["js","ts"],
    supports:{ dbs:["postgres","mysql","sqlite"] }
  },
  { id:"mongoose", name:"Mongoose", categoryId:"orm",
    description:"ODM for MongoDB.", languages:["js","ts"],
  },

  // Auth
  { id:"clerk", name:"Clerk", categoryId:"auth",
    description:"User management and auth.", hosted:true,
    integrations:["nextjs"]
  },
  { id:"auth0", name:"Auth0", categoryId:"auth",
    description:"Authentication as a service.", hosted:true
  },
  { id:"nextauth", name:"NextAuth.js", categoryId:"auth",
    description:"Auth for Next.js.", languages:["js","ts"],
    integrations:["nextjs"]
  },
  { id:"supabase-auth", name:"Supabase Auth", categoryId:"auth",
    description:"Auth built on Postgres.", hosted:true
  },

  // Payments
  { id:"stripe", name:"Stripe", categoryId:"payments",
    description:"Payments platform.", hosted:true
  },
  { id:"lemonsqueezy", name:"Lemon Squeezy", categoryId:"payments",
    description:"Payments for SaaS.", hosted:true
  },
  { id:"paddle", name:"Paddle", categoryId:"payments",
    description:"Payments + tax/merchant.", hosted:true
  },

  // Email
  { id:"resend", name:"Resend", categoryId:"email",
    description:"Email for developers.", hosted:true, integrations:["nextjs"]
  },
  { id:"sendgrid", name:"SendGrid", categoryId:"email",
    description:"Transactional email.", hosted:true
  },
  { id:"postmark", name:"Postmark", categoryId:"email",
    description:"Transactional email.", hosted:true
  },

  // Storage
  { id:"s3", name:"Amazon S3", categoryId:"storage",
    description:"Object storage.", hosted:true
  },
  { id:"cloudinary", name:"Cloudinary", categoryId:"storage",
    description:"Media storage/transform.", hosted:true
  },
  { id:"uploadthing", name:"UploadThing", categoryId:"storage",
    description:"File uploads.", hosted:true
  },
];

export function createDefaultCatalog(): Catalog {
  const toolById: Record<string, Tool> = Object.fromEntries(tools.map(t => [t.id, t]));
  const categoryById: Record<string, Category> = Object.fromEntries(categories.map(c => [c.id, c]));
  return { categories, tools, rules: [], recipes: [], toolById, categoryById };
}
```

---

## `src/rules.ts`

```ts
import { Rule } from "./types";

export const defaultRules: Rule[] = [
  // Category exclusivity (engine will also enforce cardinality)
  { kind:"mutualExclusiveCategory", categoryId:"frontend", severity:"error" },
  { kind:"mutualExclusiveCategory", categoryId:"runtime",  severity:"error" },
  { kind:"mutualExclusiveCategory", categoryId:"hosting",  severity:"error" },
  { kind:"mutualExclusiveCategory", categoryId:"db",       severity:"error" },
  { kind:"mutualExclusiveCategory", categoryId:"orm",      severity:"error" },

  // Known conflicts / gaps (illustrative)
  { kind:"hardConflict", a:"nextjs", b:"deno",
    reason:"Next.js requires Node/Bun adapters; Deno not supported in this profile.", weight:25 },

  // Synergies / compat
  { kind:"synergy", a:"nextjs", b:"vercel", reason:"First-class adapter & DX.", weight:12 },
  { kind:"synergy", a:"remix",  b:"flyio",  reason:"Good runtime story for long-lived apps.", weight:6 },
  { kind:"synergy", a:"astro",  b:"netlify",reason:"Smooth SSG deploy flow.", weight:4 },
  { kind:"synergy", a:"sveltekit", b:"vercel", reason:"SvelteKit adapter.", weight:6 },

  // ORM ↔ DB compatibility bonuses
  { kind:"languageCompat", tool:"prisma",   withTool:"postgres", reason:"Prisma supports Postgres well.", weight:8 },
  { kind:"languageCompat", tool:"prisma",   withTool:"mysql",    reason:"Prisma supports MySQL.", weight:6 },
  { kind:"languageCompat", tool:"prisma",   withTool:"mongodb",  reason:"Prisma has a Mongo connector.", weight:4 },
  { kind:"languageCompat", tool:"drizzle",  withTool:"postgres", reason:"Drizzle + Postgres is a common pairing.", weight:8 },
  { kind:"languageCompat", tool:"mongoose", withTool:"mongodb",  reason:"Mongoose is purpose-built for Mongo.", weight:8 },

  // Requires
  { kind:"requiresTool", tool:"prisma",
    requiresAnyOf:["postgres","mysql","mongodb"], // sqlite omitted for brevity
    reason:"Prisma requires a database.", severity:"error" },

  { kind:"requiresTool", tool:"nextauth",
    requiresAnyOf:["nextjs"],
    reason:"NextAuth.js is built for Next.js.", severity:"error" },

  // Coverage bonuses
  { kind:"categoryCoverage", categoryId:"db",  weight:5 },
  { kind:"categoryCoverage", categoryId:"orm", weight:5 },
];
```

---

## `src/engine.ts`

```ts
import {
  Catalog, Category, Tool, Rule,
  EvaluationResult, Diagnostic, ScoreBreakdown
} from "./types";

const BASE_SCORE = 50;
const HARD_CONFLICT_DEFAULT = 20;
const REQUIRES_DEFAULT = 15;
const CARDINALITY_PENALTY = 15;
const REQUIRED_MISSING_PENALTY = 10;

// Helpers
function clamp(n: number, min = 0, max = 100) { return Math.max(min, Math.min(max, n)); }

function byCategoryMap(selection: Tool[], categories: Category[]) {
  const map: Record<string, Tool[]> = {};
  for (const c of categories) map[c.id] = [];
  for (const t of selection) {
    if (!map[t.categoryId]) map[t.categoryId] = [];
    map[t.categoryId].push(t);
  }
  return map;
}

export function evaluateSelection(
  selectionIds: string[],
  catalog: Catalog,
  rules: Rule[]
): EvaluationResult {
  const toolById = catalog.toolById ?? Object.fromEntries(catalog.tools.map(t => [t.id, t]));
  const selection: Tool[] = Array.from(new Set(selectionIds))
    .map(id => toolById[id])
    .filter((t): t is Tool => !!t);

  const diagnostics: Diagnostic[] = [];
  const bonuses: { reason: string; weight: number }[] = [];
  const penalties: { reason: string; weight: number }[] = [];

  const byCategory = byCategoryMap(selection, catalog.categories);

  // Enforce category cardinality / required
  for (const cat of catalog.categories) {
    const count = byCategory[cat.id]?.length ?? 0;

    if (cat.required && count === 0 && cat.cardinality === "exactly-one") {
      penalties.push({ reason: `Missing required category: ${cat.name}`, weight: REQUIRED_MISSING_PENALTY });
      diagnostics.push({ level:"warn", code:"CARDINALITY", message:`${cat.name}: one selection required.`, categoryId:cat.id });
    }

    if (cat.cardinality === "exactly-one" && count > 1) {
      penalties.push({ reason:`Multiple selections in ${cat.name}`, weight: CARDINALITY_PENALTY });
      diagnostics.push({ level:"error", code:"CARDINALITY", message:`Only one ${cat.name} may be selected.`, categoryId:cat.id });
    }
    if ((cat.cardinality === "at-most-one" || cat.cardinality === "zero-or-one") && count > 1) {
      penalties.push({ reason:`Multiple selections in ${cat.name}`, weight: CARDINALITY_PENALTY });
      diagnostics.push({ level:"error", code:"CARDINALITY", message:`At most one ${cat.name} may be selected.`, categoryId:cat.id });
    }
  }

  // Apply rules
  const hasTool = (id: string) => selection.some(t => t.id === id);

  for (const r of rules) {
    switch (r.kind) {
      case "mutualExclusiveCategory": {
        // already handled by category cardinality; keep for transparency
        break;
      }
      case "hardConflict": {
        if (hasTool(r.a) && hasTool(r.b)) {
          const w = r.weight ?? HARD_CONFLICT_DEFAULT;
          penalties.push({ reason:`Conflict: ${r.reason}`, weight:w });
          diagnostics.push({ level:"error", code:"CONFLICT", message:r.reason, tools:[r.a, r.b] });
        }
        break;
      }
      case "requiresTool": {
        if (hasTool(r.tool)) {
          const ok = r.requiresAnyOf.some(tid => hasTool(tid));
          if (!ok) {
            const w = REQUIRES_DEFAULT;
            penalties.push({ reason:`Requires: ${r.reason}`, weight:w });
            diagnostics.push({ level:r.severity, code:"REQUIRES", message:r.reason, tools:[r.tool] });
          }
        }
        break;
      }
      case "synergy": {
        if (hasTool(r.a) && hasTool(r.b)) {
          bonuses.push({ reason: r.reason, weight: r.weight });
          diagnostics.push({ level:"info", code:"SYNERGY", message:r.reason, tools:[r.a, r.b] });
        }
        break;
      }
      case "languageCompat": {
        if (hasTool(r.tool) && hasTool(r.withTool)) {
          bonuses.push({ reason: r.reason, weight: r.weight });
          diagnostics.push({ level:"info", code:"SYNERGY", message:r.reason, tools:[r.tool, r.withTool] });
        }
        break;
      }
      case "categoryCoverage": {
        const count = byCategory[r.categoryId]?.length ?? 0;
        if (count > 0) {
          bonuses.push({ reason:`Coverage: ${r.categoryId}`, weight:r.weight });
          diagnostics.push({ level:"info", code:"COVERAGE", message:`${r.categoryId} covered.`, categoryId:r.categoryId });
        }
        break;
      }
    }
  }

  // Compute score
  const sum = (arr: {weight:number}[]) => arr.reduce((a,b)=>a+b.weight, 0);
  const raw = BASE_SCORE + sum(bonuses) - sum(penalties);
  const score = clamp(raw);

  const breakdown: ScoreBreakdown = {
    base: BASE_SCORE,
    bonuses,
    penalties,
    total: score
  };

  return { score, breakdown, diagnostics, selected: selection, byCategory };
}
```

---

## `src/suggestions.ts`

```ts
import { Catalog, Suggestion, EvaluationResult } from "./types";

function hasTool(selectedIds: string[], id: string) {
  return selectedIds.includes(id);
}
function firstInCategory(byCategory: Record<string, any[]>, categoryId: string) {
  const arr = byCategory[categoryId] ?? [];
  return arr.length ? arr[0] : undefined;
}

export function generateSuggestions(
  selectionIds: string[],
  catalog: Catalog,
  evaluation: EvaluationResult
): Suggestion[] {
  const suggestions: Suggestion[] = [];
  const byCategory = evaluation.byCategory;

  // 1) If Frontend chosen and DB empty → suggest Database (high)
  if ((byCategory["frontend"]?.length ?? 0) > 0 && (byCategory["db"]?.length ?? 0) === 0) {
    suggestions.push({
      id: "add-db",
      priority: "high",
      reason: "Most apps need persistence; add a database.",
      targetCategoryId: "db",
      suggestedToolId: "postgres",
      CTA: "select-tool",
    });
  }

  // 2) If Database selected and ORM empty → suggest ORM (high) with a sensible default
  if ((byCategory["db"]?.length ?? 0) === 1 && (byCategory["orm"]?.length ?? 0) === 0) {
    const db = firstInCategory(byCategory, "db");
    const suggest =
      db?.id === "mongodb" ? "mongoose" :
      db?.id === "mysql"   ? "prisma"   :
      "prisma"; // default for postgres/others
    suggestions.push({
      id: "add-orm",
      priority: "high",
      reason: `Add an ORM to improve DX with ${db?.name ?? "your DB"}.`,
      targetCategoryId: "orm",
      suggestedToolId: suggest,
      CTA: "select-tool",
    });
  }

  // 3) If Auth + DB present and Payments missing → suggest Payments (medium)
  if ((byCategory["auth"]?.length ?? 0) > 0 &&
      (byCategory["db"]?.length ?? 0) > 0 &&
      (byCategory["payments"]?.length ?? 0) === 0) {
    suggestions.push({
      id: "add-payments",
      priority: "medium",
      reason: "With auth and data in place, payments is a common next step.",
      targetCategoryId: "payments",
      suggestedToolId: "stripe",
      CTA: "select-tool",
    });
  }

  // 4) Known great pairing: Next.js → Vercel
  const hasNext = !!byCategory["frontend"]?.some(t => t.id === "nextjs");
  const hosting = firstInCategory(byCategory, "hosting");
  if (hasNext && (!hosting || hosting.id !== "vercel")) {
    suggestions.push({
      id: "pair-next-vercel",
      priority: "medium",
      reason: "Vercel provides first‑class DX for Next.js.",
      targetCategoryId: "hosting",
      suggestedToolId: "vercel",
      CTA: "select-tool",
    });
  }

  // 5) If MongoDB present and Mongoose not selected → suggest Mongoose
  const hasMongo = !!byCategory["db"]?.some(t => t.id === "mongodb");
  const hasMongoose = !!byCategory["orm"]?.some(t => t.id === "mongoose");
  if (hasMongo && !hasMongoose) {
    suggestions.push({
      id: "pair-mongo-mongoose",
      priority: "low",
      reason: "Mongoose is a popular ODM for MongoDB.",
      targetCategoryId: "orm",
      suggestedToolId: "mongoose",
      CTA: "select-tool",
    });
  }

  // Deduplicate by id (last one wins not critical here)
  const seen = new Set<string>();
  return suggestions.filter(s => (seen.has(s.id) ? false : !!seen.add(s.id)));
}
```

---

## `src/exporter.ts` (minimal, working stub with one real recipe)

```ts
import {
  Catalog, ExportRecipe, ExportResult, Tool, ExportFile, ExportLogEntry
} from "./types";

// --- Example templates (tiny) ---
const templates: Record<string, (stack: Tool[]) => string> = {
  "prisma-pg-schema": () =>
`// prisma/schema.prisma
generator client {
  provider = "prisma-client-js"
}
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
model User {
  id    String @id @default(cuid())
  email String @unique
}`,
  "prisma-client-init": () =>
`// src/lib/db.ts
import { PrismaClient } from "@prisma/client";
export const db = globalThis.__db ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") (globalThis as any).__db = db;`,
  "next-api-health": () =>
`// src/app/api/health/route.ts
export const runtime = "nodejs";
export async function GET() {
  return new Response(JSON.stringify({ ok: true }), { headers: { "content-type": "application/json" } });
}`,
};

// --- Example recipe: Next.js + Prisma + Postgres ---
export const recipeNextPrismaPg: ExportRecipe = {
  id: "recipe-next-prisma-pg",
  appliesWhen: (stack) =>
    ["nextjs","prisma","postgres"].every(id => stack.some(t => t.id === id)),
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
      peerWarnings: ["Verify your Node version is >= 18.17"],
    },
    files: [
      { path:"prisma/schema.prisma", templateId:"prisma-pg-schema", mergeStrategy:"create" },
      { path:"src/lib/db.ts",       templateId:"prisma-client-init", mergeStrategy:"create" },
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

// --- Example recipe: Next.js + Vercel (scripts mostly the same) ---
export const recipeNextVercel: ExportRecipe = {
  id: "recipe-next-vercel",
  appliesWhen: (stack) =>
    ["nextjs","vercel"].every(id => stack.some(t => t.id === id)),
  targets: {
    packageJson: {
      deps: { next:"^14.2.0", react:"^18.2.0", "react-dom":"^18.2.0" },
      scripts: { dev:"next dev", build:"next build", start:"next start" }
    },
    files: [],
    env: { example: {} },
    postInstallSteps: [],
  }
};

function mergePkg(base: Record<string, unknown>, frag: any) {
  const out = { ...base };
  const mergeDict = (k: string) => {
    if (!frag[k]) return;
    (out as any)[k] = { ...(out as any)[k], ...(frag[k] ?? {}) };
  };
  if (frag.engines) out["engines"] = { ...(out["engines"] as any), ...frag.engines };
  mergeDict("dependencies");
  if (frag.deps) out["dependencies"] = { ...(out["dependencies"] as any), ...frag.deps };
  if (frag.devDeps) out["devDependencies"] = { ...(out["devDependencies"] as any), ...frag.devDeps };
  if (frag.scripts) out["scripts"] = { ...(out["scripts"] as any), ...frag.scripts };
  return out;
}

export function exportStack(
  stack: Tool[],
  recipes: ExportRecipe[]
): ExportResult {
  const applied: ExportRecipe[] = recipes.filter(r => r.appliesWhen(stack));
  const log: ExportLogEntry[] = [];
  if (applied.length === 0) {
    return {
      packageJson: { name: "stackfast-app", private: true },
      files: [],
      envExample: {},
      log: [{ kind:"warn", message:"No recipes matched this stack." }],
      warnings: ["No export recipes found for selection."]
    };
  }

  // Merge package.json fragments
  let pkg: Record<string, unknown> = { name: "stackfast-app", private: true };
  const envExample: Record<string,string> = {};
  const files: ExportFile[] = [];
  const warnings: string[] = [];

  for (const r of applied) {
    log.push({ kind:"apply", message:`Applied recipe ${r.id}` });
    const target = r.targets;

    // package.json
    pkg = mergePkg(pkg, target.packageJson ?? {});
    if (target.packageJson?.peerWarnings) {
      for (const w of target.packageJson.peerWarnings) warnings.push(w);
    }

    // env
    if (target.env?.example) {
      Object.assign(envExample, target.env.example);
    }

    // files
    for (const f of target.files ?? []) {
      const tpl = templates[f.templateId];
      if (!tpl) {
        log.push({ kind:"warn", message:`Missing template ${f.templateId} for ${f.path}` });
        continue;
      }
      files.push({ path: f.path, contents: tpl(stack) });
    }
  }

  return { packageJson: pkg, files, envExample, log, warnings };
}
```

---

## `src/index.ts`

```ts
export * from "./types";
export * from "./catalog";
export * from "./rules";
export * from "./engine";
export * from "./suggestions";
export * from "./exporter";
```

---

## `src/example.ts`

```ts
import { createDefaultCatalog } from "./catalog";
import { defaultRules } from "./rules";
import { evaluateSelection } from "./engine";
import { generateSuggestions } from "./suggestions";
import { exportStack, recipeNextPrismaPg, recipeNextVercel } from "./exporter";

// 1) Build catalog with rules & recipes
const catalog = createDefaultCatalog();
catalog.rules = defaultRules;
catalog.recipes = [recipeNextPrismaPg, recipeNextVercel];

// 2) A sample user selection (you’d bind this to UI state)
const selection = ["nextjs","node","vercel","postgres","prisma","clerk"];

// 3) Evaluate
const result = evaluateSelection(selection, catalog, catalog.rules);

// 4) Suggest next steps
const suggestions = generateSuggestions(selection, catalog, result);

// 5) Export (optional; shows recipe pipeline)
const exportResult = exportStack(result.selected, catalog.recipes!);

// --- Demo output (replace with your UI wiring) ---
console.log("Score:", result.score);
console.log("Breakdown:", result.breakdown);
console.log("Diagnostics:", result.diagnostics);
console.log("Suggestions:", suggestions);
console.log("Export package.json:", JSON.stringify(exportResult.packageJson, null, 2));
console.log("Export files:", exportResult.files.map(f => f.path));
console.log("Env example:", exportResult.envExample);
console.log("Export log:", exportResult.log);
console.log("Warnings:", exportResult.warnings);
```

---

## Notes for wiring into your UI (Stack Builder)

* **Evaluate on every change:** call `evaluateSelection(selectedToolIds, catalog, rules)` and drive:

  * A **meter** (use `result.score`).
  * Inline **chips/messages** from `result.diagnostics`.
  * Category badges using `result.byCategory`.

* **Suggestions panel:** call `generateSuggestions(selection, catalog, result)` and render cards:

  * `priority` → badge color; `reason` → subtitle; `CTA` → “Add” or “Expand”.
  * On click with `CTA: "select-tool"`, add `suggestedToolId` and re‑evaluate.

* **Export button:** call `exportStack(result.selected, catalog.recipes)` and let users:

  * Download `package.json` + generated files.
  * Copy `.env.example` and **postInstallSteps** (you can surface from recipes if you choose to expose them).

---

## What’s intentionally minimal

* Recipes: just enough to prove merging; extend by adding more `ExportRecipe` entries.
* Merge strategies: only `"create"` is implemented. Add `"append"`/`"patch"` if you want diff/merge behavior.
* No persistence or pricing fetch—those can be layered later without changing engine contracts.

---

