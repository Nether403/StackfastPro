
* **Export Panel** with one‑click **Generate** + **Download as `.tar`** (no external deps)
* A tiny **TAR builder** (pure TS) to bundle `package.json`, `.env.example`, and generated files
* **Two extra export recipes** (Next.js + Clerk, Next.js + Stripe webhook)
* **Presets** + a **Presets bar** to switch stacks in one click

> These build on the multi‑file structure I gave you earlier (`stackfast/src/*` + `stackfast/react/*`). If your paths differ, adjust imports accordingly.

---

## 1) `react/tar.ts` — minimal TAR builder (pure TypeScript, browser‑friendly)

```ts
// stackfast/react/tar.ts
export type TarEntry = {
  path: string;                 // e.g., "src/app/page.tsx"
  content: Uint8Array;          // UTF-8 bytes
  mode?: number;                // default 0o644
  uid?: number;                 // default 0
  gid?: number;                 // default 0
  mtime?: number;               // seconds since epoch
};

const BLOCK = 512;
const enc = new TextEncoder();

function padRight(bytes: Uint8Array, start: number, length: number, fill = 0) {
  for (let i = start; i < start + length; i++) bytes[i] = fill;
}

function writeAscii(bytes: Uint8Array, start: number, length: number, value: string) {
  const v = enc.encode(value);
  const n = Math.min(v.length, length);
  bytes.set(v.subarray(0, n), start);
  if (n < length) padRight(bytes, start + n, length - n, 0);
}

function writeOctal(bytes: Uint8Array, start: number, length: number, value: number) {
  const s = value.toString(8).padStart(length - 1, "0"); // leave room for \0
  writeAscii(bytes, start, length, s + "\0");
}

export function buildTar(entries: TarEntry[]): Blob {
  const chunks: Uint8Array[] = [];

  for (const e of entries) {
    const name = e.path;
    const content = e.content;
    const size = content.byteLength;

    // Header
    const header = new Uint8Array(BLOCK);
    padRight(header, 0, BLOCK, 0);

    // name (100)
    writeAscii(header, 0, 100, name);

    // mode (8), uid (8), gid (8)
    writeOctal(header, 100, 8, (e.mode ?? 0o644) & 0o7777);
    writeOctal(header, 108, 8, e.uid ?? 0);
    writeOctal(header, 116, 8, e.gid ?? 0);

    // size (12), mtime (12)
    writeOctal(header, 124, 12, size);
    writeOctal(header, 136, 12, Math.floor((e.mtime ?? Date.now()) / 1000));

    // chksum placeholder (8) — spaces (0x20)
    for (let i = 148; i < 156; i++) header[i] = 32;

    // typeflag (1) '0' for file
    header[156] = "0".charCodeAt(0);

    // linkname (100): blank
    // magic (6) + version (2)
    writeAscii(header, 257, 6, "ustar\0");
    writeAscii(header, 263, 2, "00");

    // uname (32), gname (32), devmajor (8), devminor (8), prefix (155): left blank

    // compute checksum
    let sum = 0;
    for (let i = 0; i < BLOCK; i++) sum += header[i];
    writeOctal(header, 148, 8, sum);

    chunks.push(header);
    chunks.push(content);

    // file padding to 512
    const pad = (BLOCK - (size % BLOCK)) % BLOCK;
    if (pad) chunks.push(new Uint8Array(pad));
  }

  // Two 512-byte zero blocks indicate end of archive
  chunks.push(new Uint8Array(BLOCK));
  chunks.push(new Uint8Array(BLOCK));

  // Blob
  return new Blob(chunks, { type: "application/x-tar" });
}

export function utf8(str: string) {
  return new TextEncoder().encode(str);
}
```

---

## 2) `react/ExportPanel.tsx` — generate + preview + download `.tar`

```tsx
// stackfast/react/ExportPanel.tsx
import React, { useMemo, useState } from "react";
import type { ExportResult } from "../src";
import { buildTar, utf8 } from "./tar";

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function copy(text: string) {
  if (navigator.clipboard) return navigator.clipboard.writeText(text);
  const ta = document.createElement("textarea");
  ta.value = text;
  document.body.appendChild(ta);
  ta.select(); document.execCommand("copy"); document.body.removeChild(ta);
  return Promise.resolve();
}

function renderEnv(env: Record<string, string>) {
  return Object.entries(env)
    .map(([k, v]) => `${k}=${v}`)
    .join("\n") + "\n";
}

export function ExportPanel({
  runExport,
  defaultFilename = "stackfast-export.tar"
}: {
  runExport: () => ExportResult | null;   // from useStackEvaluation(...).runExport
  defaultFilename?: string;
}) {
  const [res, setRes] = useState<ExportResult | null>(null);

  const envText = useMemo(() => (res ? renderEnv(res.envExample) : ""), [res]);
  const pkgText = useMemo(() => (res ? JSON.stringify(res.packageJson, null, 2) : ""), [res]);

  const handleGenerate = () => {
    const out = runExport();
    setRes(out);
  };

  const handleDownload = () => {
    if (!res) return;
    const entries = [
      { path: "package.json", content: utf8(pkgText) },
      { path: ".env.example", content: utf8(envText) },
      ...res.files.map(f => ({ path: f.path, content: utf8(f.contents) })),
    ];
    const blob = buildTar(entries);
    saveBlob(blob, defaultFilename);
  };

  return (
    <section style={{ border: "1px solid #e5e7eb", borderRadius: 10, padding: 12, display: "grid", gap: 12 }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <strong>Export</strong>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={handleGenerate} style={btnPrimary}>Generate</button>
          <button onClick={handleDownload} disabled={!res} style={btnSecondary}>
            Download .tar
          </button>
        </div>
      </header>

      {!res ? (
        <p style={{ color: "#6b7280", fontSize: 14 }}>Click <em>Generate</em> to preview files and download.</p>
      ) : (
        <>
          {!!res.warnings.length && (
            <div style={warningBox}>
              <strong>Warnings</strong>
              <ul style={{ marginTop: 6 }}>
                {res.warnings.map((w, i) => (<li key={i}>{w}</li>))}
              </ul>
            </div>
          )}

          <details open>
            <summary><strong>package.json</strong></summary>
            <CodeBlock text={pkgText} lang="json" />
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => copy(pkgText)} style={btnSecondary}>Copy</button>
            </div>
          </details>

          <details>
            <summary><strong>.env.example</strong></summary>
            <CodeBlock text={envText} />
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => copy(envText)} style={btnSecondary}>Copy</button>
            </div>
          </details>

          <details>
            <summary><strong>Generated files</strong> <span style={{ color: "#6b7280" }}>({res.files.length})</span></summary>
            <div style={{ display: "grid", gap: 10, marginTop: 8 }}>
              {res.files.map((f, i) => (
                <div key={i} style={{ border: "1px solid #e5e7eb", borderRadius: 10, padding: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                    <code>{f.path}</code>
                    <button onClick={() => copy(f.contents)} style={btnSecondary}>Copy</button>
                  </div>
                  <CodeBlock text={f.contents} />
                </div>
              ))}
            </div>
          </details>

          <details>
            <summary><strong>Export log</strong></summary>
            <ul style={{ marginTop: 8 }}>
              {res.log.map((l, i) => (
                <li key={i} style={{ fontSize: 13 }}>
                  <code style={{ opacity: 0.7 }}>{l.kind}</code> — {l.message}
                </li>
              ))}
            </ul>
          </details>
        </>
      )}
    </section>
  );
}

function CodeBlock({ text, lang }: { text: string; lang?: string }) {
  return (
    <pre style={{
      marginTop: 8, background: "#0b1020", color: "#e6edf3", padding: 12,
      borderRadius: 8, overflowX: "auto", fontSize: 12, lineHeight: 1.4
    }}>
      <code>{text}</code>
    </pre>
  );
}

const btnPrimary: React.CSSProperties = {
  padding: "6px 10px", borderRadius: 8, border: "1px solid #111827",
  background: "#111827", color: "#fff", fontSize: 13, cursor: "pointer"
};
const btnSecondary: React.CSSProperties = {
  padding: "6px 10px", borderRadius: 8, border: "1px solid #e5e7eb",
  background: "#f9fafb", color: "#111827", fontSize: 13, cursor: "pointer"
};
const warningBox: React.CSSProperties = {
  border: "1px solid #F59E0B55", background: "#FEF3C7", color: "#92400E",
  padding: 10, borderRadius: 8
};
```

---

## 3) `src/presets.ts` — one‑click stack presets

```ts
// stackfast/src/presets.ts
export type Preset = { id: string; name: string; note?: string; selection: string[] };

export const presets: Preset[] = [
  {
    id: "saas-starter",
    name: "SaaS Starter",
    note: "Next + Vercel + Postgres + Prisma + Clerk + Stripe + Resend",
    selection: ["nextjs","node","vercel","postgres","prisma","clerk","stripe","resend"],
  },
  {
    id: "content-site",
    name: "Content Site",
    note: "Next + Vercel + Email",
    selection: ["nextjs","node","vercel","resend"],
  },
  {
    id: "data-heavy",
    name: "Data Heavy",
    note: "Next + Railway + Postgres + Drizzle",
    selection: ["nextjs","node","railway","postgres","drizzle"],
  },
];
```

---

## 4) `react/PresetsBar.tsx` — quick‑switch presets

```tsx
// stackfast/react/PresetsBar.tsx
import React from "react";
import { presets } from "../src/presets";

export function PresetsBar({
  onApply,
}: {
  onApply: (selectionIds: string[]) => void;
}) {
  return (
    <div style={{
      display: "flex", flexWrap: "wrap", gap: 8,
      border: "1px solid #e5e7eb", borderRadius: 10, padding: 10
    }}>
      {presets.map(p => (
        <button
          key={p.id}
          title={p.note}
          onClick={() => onApply(p.selection)}
          style={{
            padding: "6px 10px",
            borderRadius: 999,
            border: "1px solid #e5e7eb",
            background: "#f9fafb",
            cursor: "pointer",
            fontSize: 13
          }}
        >
          {p.name}
        </button>
      ))}
    </div>
  );
}
```

---

## 5) `src/exporter.ts` — add two extra recipes

> Open **`stackfast/src/exporter.ts`** and **append** the following near the other `ExportRecipe` definitions, then export them.

```ts
// --- Example recipe: Next.js + Clerk ---
export const recipeNextClerk: ExportRecipe = {
  id: "recipe-next-clerk",
  appliesWhen: (stack) => ["nextjs","clerk"].every(id => stack.some(t => t.id === id)),
  targets: {
    packageJson: {
      deps: { "@clerk/nextjs":"^5.0.0" },
      scripts: { dev:"next dev", build:"next build", start:"next start" },
      peerWarnings: ["Wire ClerkProvider in your root layout. See src/app/providers.tsx."]
    },
    files: [
      {
        path: "src/app/providers.tsx",
        templateId: "clerk-providers",
        mergeStrategy: "create"
      },
      {
        path: "src/app/(stackfast)/auth-demo/page.tsx",
        templateId: "clerk-demo-page",
        mergeStrategy: "create"
      }
    ],
    env: {
      example: {
        NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_...",
        CLERK_SECRET_KEY: "sk_..."
      },
      notes: ["Create keys in Clerk dashboard. Protect routes as needed."]
    },
    postInstallSteps: []
  }
};

// --- Example recipe: Next.js + Stripe webhook ---
export const recipeNextStripe: ExportRecipe = {
  id: "recipe-next-stripe",
  appliesWhen: (stack) => ["nextjs","stripe"].every(id => stack.some(t => t.id === id)),
  targets: {
    packageJson: {
      deps: { stripe: "^14.0.0", "@stripe/stripe-js": "^2.5.0" },
      scripts: { dev:"next dev", build:"next build", start:"next start" },
      peerWarnings: ["Set STRIPE_WEBHOOK_SECRET from your Stripe CLI or Dashboard."]
    },
    files: [
      {
        path: "src/app/api/stripe/webhook/route.ts",
        templateId: "stripe-webhook-route",
        mergeStrategy: "create"
      }
    ],
    env: {
      example: {
        STRIPE_SECRET_KEY: "sk_live_or_test_...",
        STRIPE_WEBHOOK_SECRET: "whsec_..."
      }
    },
    postInstallSteps: [
      "npx stripe login",
      "npx stripe listen --forward-to localhost:3000/api/stripe/webhook"
    ]
  }
};

// --- Templates for the above recipes (add to templates map) ---
Object.assign(templates, {
  "clerk-providers": () =>
`"use client";
import * as React from "react";
import { ClerkProvider } from "@clerk/nextjs";
export function Providers({ children }: { children: React.ReactNode }) {
  return <ClerkProvider>{children}</ClerkProvider>;
}`,

  "clerk-demo-page": () =>
`"use client";
import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/nextjs";
export default function Page() {
  return (
    <main style={{ padding: 24 }}>
      <SignedIn>
        <p>You are signed in.</p>
        <UserButton />
      </SignedIn>
      <SignedOut>
        <SignInButton />
      </SignedOut>
    </main>
  );
}`,

  "stripe-webhook-route": () =>
`import Stripe from "stripe";

export async function POST(req: Request) {
  const body = await req.text();
  const sig = req.headers.get("stripe-signature");
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2023-10-16" });

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig!, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch (err: any) {
    return new Response(\`Webhook Error: \${err.message}\`, { status: 400 });
  }

  // Handle event types (payment_intent.succeeded, etc.)
  // console.log(event.type);

  return new Response("ok", { status: 200 });
}
export const runtime = "nodejs";`
});

// Finally, include these in your exported recipes list
// e.g., catalog.recipes = [recipeNextPrismaPg, recipeNextVercel, recipeNextClerk, recipeNextStripe];
```

---

## 6) Wire into your demo (`react/ExampleApp.tsx`) — minimal edits

Add two imports:

```tsx
import { ExportPanel } from "./ExportPanel";
import { PresetsBar } from "./PresetsBar";
```

…then, in your component JSX, **above** the category grid:

```tsx
<PresetsBar onApply={(ids) => setSelectionIds(ids)} />
```

…and **below** your Suggestions/Diagnostics sections:

```tsx
<ExportPanel runExport={runExport} />
```

> `setSelectionIds` is already returned from the `useStackSelection` hook I shared previously.

---

## Quick test checklist

1. Start from the earlier demo (`react/ExampleApp.tsx`).
2. Click a **Preset** → the selection should update, score/diagnostics refresh.
3. **Generate** in Export panel → you should see `package.json`, `.env.example`, and files (from matched recipes).
4. **Download .tar** → open it locally and confirm files are present.
5. Toggle tools (e.g., add **Stripe**, **Clerk**) → **Generate** again to see additional files/env vars.

---

## What’s left to feel “complete” (happy to add next)

* A **catalog registry** folder and PR‑style tests for rules/recipes (so adding tools is safe).
* A **Web Worker** variant of the evaluation hook for silky smooth perf on low‑end devices.
* A polished **category card UI** (badges for conflicts/synergies, collapsed counts).
* Optional **.zip** export (using a lightweight lib) — the current TAR keeps you dependency‑free.

If you want any of the above now, say the word and I’ll drop them in.
