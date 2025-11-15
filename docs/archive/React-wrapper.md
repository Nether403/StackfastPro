Love it—let’s keep rolling. Here’s a **tiny React wrapper** you can drop in right now:

* `useStackSelection` → manages the selected tool IDs **with category‑cardinality enforcement**.
* `useStackEvaluation` → runs the **evaluation + suggestions** (debounced), and exposes an **on‑demand exporter**.
* `ExampleApp.tsx` → minimal usage UI (buttons to add tools, shows score/suggestions).

> Assumes you already pasted the `stackfast/src/*` module I shared. Adjust import paths if your layout differs.

---

## File structure (additions)

```
stackfast/
  react/
    useStackSelection.ts
    useStackEvaluation.ts
    ExampleApp.tsx
    index.ts
```

---

## `react/useStackSelection.ts`

```ts
import { useCallback, useMemo, useState } from "react";
import type { Catalog, Category, Tool } from "../src";

/**
 * Keeps selectionIds in sync while enforcing per-category cardinality rules.
 * Use this hook to manage the user's current stack selections in the UI.
 */
export function useStackSelection(catalog: Catalog, initial: string[] = []) {
  const [selectionIds, setSelectionIds] = useState<string[]>(
    Array.from(new Set(initial))
  );

  const toolById = useMemo(
    () => catalog.toolById ?? Object.fromEntries(catalog.tools.map(t => [t.id, t])),
    [catalog]
  );
  const categoryById = useMemo(
    () => catalog.categoryById ?? Object.fromEntries(catalog.categories.map(c => [c.id, c])),
    [catalog]
  );

  const byCategory = useMemo(() => {
    const map: Record<string, Tool[]> = {};
    for (const c of catalog.categories) map[c.id] = [];
    for (const id of selectionIds) {
      const t = toolById[id];
      if (t) {
        if (!map[t.categoryId]) map[t.categoryId] = [];
        map[t.categoryId].push(t);
      }
    }
    return map;
  }, [selectionIds, toolById, catalog.categories]);

  const getCategory = useCallback((toolId: string): Category | undefined => {
    const t = toolById[toolId];
    return t ? categoryById[t.categoryId] : undefined;
  }, [toolById, categoryById]);

  const replaceInCategory = useCallback((toolId: string) => {
    const cat = getCategory(toolId);
    if (!cat) return;
    setSelectionIds(prev => {
      const without = prev.filter(id => toolById[id]?.categoryId !== cat.id);
      if (!without.includes(toolId)) without.push(toolId);
      return without;
    });
  }, [getCategory, toolById]);

  const add = useCallback((toolId: string) => {
    const cat = getCategory(toolId);
    if (!cat) return;
    setSelectionIds(prev => {
      // Enforce cardinality
      const limited = (cat.cardinality === "exactly-one" || cat.cardinality === "zero-or-one" || cat.cardinality === "at-most-one");
      const base = limited
        ? prev.filter(id => toolById[id]?.categoryId !== cat.id)
        : prev.slice();
      if (!base.includes(toolId)) base.push(toolId);
      return base;
    });
  }, [getCategory, toolById]);

  const remove = useCallback((toolId: string) => {
    setSelectionIds(prev => prev.filter(id => id !== toolId));
  }, []);

  const toggle = useCallback((toolId: string) => {
    setSelectionIds(prev => prev.includes(toolId)
      ? prev.filter(id => id !== toolId)
      : (() => {
          const cat = getCategory(toolId);
          if (!cat) return prev.concat(toolId);
          const limited = (cat.cardinality === "exactly-one" || cat.cardinality === "zero-or-one" || cat.cardinality === "at-most-one");
          const base = limited
            ? prev.filter(id => toolById[id]?.categoryId !== cat.id)
            : prev.slice();
          if (!base.includes(toolId)) base.push(toolId);
          return base;
        })()
    );
  }, [getCategory, toolById]);

  const clearCategory = useCallback((categoryId: string) => {
    setSelectionIds(prev => prev.filter(id => toolById[id]?.categoryId !== categoryId));
  }, [toolById]);

  return {
    selectionIds,
    setSelectionIds,
    byCategory,
    add,
    remove,
    toggle,
    replaceInCategory,
    clearCategory,
  };
}
```

---

## `react/useStackEvaluation.ts`

```ts
import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import type { Catalog, Rule, ExportRecipe, EvaluationResult, Suggestion, ExportResult } from "../src";
import { evaluateSelection, generateSuggestions, exportStack } from "../src";

export type UseStackEvaluationOptions = {
  debounceMs?: number;    // default 60ms
  rules?: Rule[];         // default catalog.rules or []
  recipes?: ExportRecipe[]; // for export
  autoSuggest?: boolean;  // default true
};

export function useStackEvaluation(
  catalog: Catalog,
  selectionIds: string[],
  opts: UseStackEvaluationOptions = {}
) {
  const debounceMs = opts.debounceMs ?? 60;
  const rules = opts.rules ?? catalog.rules ?? [];
  const recipes = opts.recipes ?? catalog.recipes ?? [];
  const autoSuggest = opts.autoSuggest ?? true;

  const [loading, setLoading] = useState(false);
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const lastRunRef = useRef<number>(0);

  // Debounced evaluation
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const handle = setTimeout(() => {
      const ev = evaluateSelection(selectionIds, catalog, rules);
      if (!cancelled) {
        setEvaluation(ev);
        setSuggestions(autoSuggest ? generateSuggestions(selectionIds, catalog, ev) : []);
        setLoading(false);
        lastRunRef.current = Date.now();
      }
    }, debounceMs);

    return () => {
      cancelled = true;
      clearTimeout(handle);
    };
  }, [selectionIds, catalog, rules, debounceMs, autoSuggest]);

  // Export is on-demand — call when user clicks Export
  const runExport = useCallback((): ExportResult | null => {
    if (!evaluation) return null;
    return exportStack(evaluation.selected, recipes);
  }, [evaluation, recipes]);

  return {
    loading,
    evaluation,      // { score, breakdown, diagnostics, selected, byCategory }
    suggestions,     // Suggestion[]
    runExport,       // () => ExportResult | null
    lastUpdated: lastRunRef.current,
  };
}
```

---

## `react/ExampleApp.tsx`

```tsx
import React, { useMemo } from "react";
import { createDefaultCatalog } from "../src";
import { defaultRules } from "../src/rules";
import { recipeNextPrismaPg, recipeNextVercel } from "../src/exporter";
import { useStackSelection } from "./useStackSelection";
import { useStackEvaluation } from "./useStackEvaluation";

export function ExampleApp() {
  // Boot a catalog (in real app, this likely comes from a registry file)
  const catalog = useMemo(() => {
    const c = createDefaultCatalog();
    c.rules = defaultRules;
    c.recipes = [recipeNextPrismaPg, recipeNextVercel];
    return c;
  }, []);

  // Start with a simple base: Next + Node + Hosting
  const { selectionIds, add, remove, toggle, byCategory, replaceInCategory } =
    useStackSelection(catalog, ["nextjs", "node", "vercel"]);

  const { evaluation, suggestions, loading, runExport } =
    useStackEvaluation(catalog, selectionIds, {
      rules: defaultRules,
      recipes: [recipeNextPrismaPg, recipeNextVercel],
      debounceMs: 60,
    });

  const score = evaluation?.score ?? 0;

  return (
    <div style={{ padding: 16, fontFamily: "system-ui, sans-serif", maxWidth: 960, margin: "0 auto" }}>
      <h1>StackFast – Example</h1>

      <section style={{ marginBottom: 24 }}>
        <h2>Score</h2>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{
            width: 220, height: 10, background: "#eee", borderRadius: 8, overflow: "hidden"
          }}>
            <div
              style={{
                width: `${score}%`,
                height: "100%",
                background: score >= 70 ? "#10b981" : score >= 50 ? "#f59e0b" : "#ef4444",
                transition: "width 120ms linear"
              }}
            />
          </div>
          <strong>{loading ? "…" : score}</strong>
        </div>
        {evaluation && (
          <details style={{ marginTop: 8 }}>
            <summary>Breakdown</summary>
            <div style={{ display: "flex", gap: 24, marginTop: 8 }}>
              <div>
                <h4>Bonuses</h4>
                <ul>
                  {evaluation.breakdown.bonuses.map((b, i) => (
                    <li key={i}>+{b.weight} — {b.reason}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h4>Penalties</h4>
                <ul>
                  {evaluation.breakdown.penalties.map((p, i) => (
                    <li key={i}>−{p.weight} — {p.reason}</li>
                  ))}
                </ul>
              </div>
            </div>
          </details>
        )}
      </section>

      <section style={{ marginBottom: 24 }}>
        <h2>Selected tools</h2>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {selectionIds.map(id => (
            <button
              key={id}
              onClick={() => remove(id)}
              style={{
                padding: "6px 10px", borderRadius: 999, border: "1px solid #ddd",
                background: "#fafafa", cursor: "pointer"
              }}
              title="Remove"
            >
              {id} ✕
            </button>
          ))}
        </div>
      </section>

      <section style={{ marginBottom: 24 }}>
        <h2>Pick a frontend</h2>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {["nextjs","remix","astro","sveltekit"].map(id => (
            <button key={id} onClick={() => replaceInCategory(id)}
              style={{ padding: 8, border: "1px solid #ddd", borderRadius: 8, cursor: "pointer" }}>
              {id}
            </button>
          ))}
        </div>
        <h2 style={{ marginTop: 16 }}>Pick runtime</h2>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {["node","bun","deno"].map(id => (
            <button key={id} onClick={() => replaceInCategory(id)}
              style={{ padding: 8, border: "1px solid #ddd", borderRadius: 8, cursor: "pointer" }}>
              {id}
            </button>
          ))}
        </div>
        <h2 style={{ marginTop: 16 }}>Pick hosting</h2>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {["vercel","railway","flyio","netlify"].map(id => (
            <button key={id} onClick={() => replaceInCategory(id)}
              style={{ padding: 8, border: "1px solid #ddd", borderRadius: 8, cursor: "pointer" }}>
              {id}
            </button>
          ))}
        </div>
        <h2 style={{ marginTop: 16 }}>Add-ons</h2>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {["postgres","mysql","mongodb","redis","prisma","drizzle","mongoose","auth0","clerk","nextauth","supabase-auth","stripe","lemonsqueezy","paddle","resend","sendgrid","postmark","s3","cloudinary","uploadthing"].map(id => (
            <button key={id} onClick={() => toggle(id)}
              style={{ padding: 8, border: "1px solid #ddd", borderRadius: 8, cursor: "pointer" }}>
              {id}
            </button>
          ))}
        </div>
      </section>

      <section style={{ marginBottom: 24 }}>
        <h2>Diagnostics</h2>
        <ul>
          {evaluation?.diagnostics.map((d, i) => (
            <li key={i}>
              <strong style={{ textTransform: "capitalize" }}>{d.level}</strong> [{d.code}] — {d.message}
            </li>
          )) ?? <li>—</li>}
        </ul>
      </section>

      <section style={{ marginBottom: 24 }}>
        <h2>Smart suggestions</h2>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          {suggestions.map(s => (
            <button
              key={s.id}
              onClick={() => s.suggestedToolId ? toggle(s.suggestedToolId) : undefined}
              style={{
                padding: 8, border: "1px solid #ddd", borderRadius: 8, cursor: "pointer",
                background: s.priority === "high" ? "#fef3c7" : s.priority === "medium" ? "#e0f2fe" : "#f1f5f9"
              }}
              title={s.reason}
            >
              {s.suggestedToolId ? `Add ${s.suggestedToolId}` : `Open ${s.targetCategoryId}`}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2>Export</h2>
        <button
          onClick={() => {
            const res = runExport();
            if (!res) return;
            // For demo: log to console. In your app, write files / show modal.
            console.log("package.json", res.packageJson);
            console.log("files", res.files);
            console.log(".env.example", res.envExample);
            console.log("log", res.log);
            console.log("warnings", res.warnings);
            alert("Export complete. See console for details.");
          }}
          style={{ padding: 10, borderRadius: 6, border: "1px solid #ddd", cursor: "pointer" }}
        >
          Generate files
        </button>
      </section>
    </div>
  );
}
```

---

## `react/index.ts`

```ts
export * from "./useStackSelection";
export * from "./useStackEvaluation";
```

---

### Notes & tips

* `useStackSelection` **enforces cardinality** (Exactly‑one / At‑most‑one / Zero‑or‑one) automatically. So your category UIs don’t need extra guards; you can call `replaceInCategory(toolId)` for single‑choice categories and `toggle(toolId)` for optional add‑ons.
* `useStackEvaluation` is **debounced** (default 60ms) so you can update live on click/hover without jank. Set `debounceMs` to `0` for immediate recompute.
* `runExport()` is **on‑demand** (when user clicks Export). It returns `{ packageJson, files, envExample, log, warnings }` so you can present a download modal or write files in Kiro.


