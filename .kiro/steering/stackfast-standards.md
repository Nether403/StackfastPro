---
inclusion: always
---

# StackFast Project Standards

## Project Overview

StackFast is a Full-Stack JavaScript Tech Stack Builder that helps developers select compatible tools for building modern web applications. The system uses a data-driven rules engine to validate tool combinations in real-time, provides intelligent suggestions, and exports working project configurations using recipe-based templates.

**Key Principle**: This is a client-side only application with no backend dependencies. Everything runs in the browser using Web Workers for performance.

## Core Architecture Rules

### 1. Client-Side Only
- NO backend server, NO API routes, NO database connections
- All data is static JSON loaded from `/public/catalog/`
- State persists in localStorage only
- Web Workers for performance-critical operations

### 2. Data-Driven Everything
- **Static catalog data** (tools, categories, rules) are defined in JSON files in `/public/catalog/v1/`
- **Recipes and suggestions** are TypeScript modules in `src/data/` for flexibility (MVP decision)
- NO hardcoded logic for specific tools in the rules engine
- Rules engine evaluates JSON rules, not if/else statements
- Future: May migrate recipes/suggestions to JSON with declarative DSL post-MVP

### 3. Type Safety
- Use TypeScript strictly - no `any` types
- All data models must have Zod schemas for validation
- Worker messages must be serializable (no functions)

## Canonical Category IDs

**CRITICAL**: Use these exact category IDs everywhere. No variations, no typos.

```typescript
type CategoryId = 
  | 'frontend'
  | 'runtime'
  | 'hosting'
  | 'database'
  | 'orm'
  | 'auth'
  | 'payments'
  | 'email'
  | 'storage'
  | 'styling';
```

Use these in:
- `data/categories.json`
- `data/tools.json` (tool.categoryId)
- Suggestion rules
- Export recipes
- UI components
- Tests

## File Organization

```
stackfast-full-stack-builder/
├── src/
│   ├── components/        # React UI components
│   ├── engine/           # Rules engine, suggestion engine, export generator
│   ├── data/             # TypeScript modules (recipes, suggestions)
│   │   ├── recipes/      # Export recipes (*.ts)
│   │   └── suggestions.ts
│   ├── templates/        # Export templates (package.json, README, config files)
│   ├── context/          # React Context providers
│   ├── hooks/            # Custom React hooks
│   ├── lib/              # Utility functions
│   └── types/            # TypeScript type definitions
├── tests/
│   ├── unit/             # Unit tests (*.test.ts)
│   ├── integration/      # Integration tests (*.test.tsx)
│   ├── snapshots/        # Snapshot tests
│   └── performance/      # Performance benchmarks
├── public/
│   └── catalog/
│       └── v1/
│           ├── manifest.json
│           ├── tools.json
│           ├── categories.json
│           └── rules.json
└── package.json
```

**Naming Conventions:**
- Test files: `*.test.ts` or `*.test.tsx`
- Component files: PascalCase (e.g., `StackBuilder.tsx`)
- Utility files: kebab-case (e.g., `catalog-loader.ts`)
- Type files: kebab-case (e.g., `export-recipe.ts`)

## Key Design Patterns

### Worker Communication
```typescript
// ALWAYS use request ID pattern, NEVER overwrite onmessage
type WorkerReq = { id: number; type: string; payload: any };
type WorkerRes = { id: number; ok: boolean; result?: any; error?: string };

// Track inflight requests with Map
const inflight = new Map<number, (res: WorkerRes) => void>();
```

### Async React State
```typescript
// NEVER use useMemo for async operations
// ALWAYS use useEffect with sequence token

const seq = useRef(0);
useEffect(() => {
  let cancelled = false;
  const mySeq = ++seq.current;
  
  (async () => {
    const result = await asyncOperation();
    if (!cancelled && mySeq === seq.current) {
      setState(result);
    }
  })();
  
  return () => { cancelled = true; };
}, [dependencies]);
```

### SSR Safety
```typescript
// ALWAYS guard Worker creation
if (typeof window !== 'undefined' && 'Worker' in window) {
  worker = new Worker(url);
} else {
  // Use sync fallback
}
```

## Scoring Algorithm

**Base**: 50
**Max Bonus**: +40
**Max Penalty**: -70
**Final Range**: [0, 100]

**Special Cap**: capabilityCompat bonuses are capped at +12 total per stack

```typescript
// Score comes from Diagnostic.weight, NOT diagnostic types
const bonuses = diagnostics.filter(d => (d.weight ?? 0) > 0);
const penalties = diagnostics.filter(d => (d.weight ?? 0) < 0);

const totalBonuses = Math.min(sum(bonuses), 40);
const totalPenalties = Math.max(sum(penalties), -70);

const score = Math.max(0, Math.min(100, 50 + totalBonuses + totalPenalties));
```

## Diagnostic Model

**CRITICAL**: Diagnostics must be serializable for Worker communication.

```typescript
interface Diagnostic {
  id: string;
  ruleId?: string;
  ruleVersion?: string;
  level: 'error' | 'warning' | 'info' | 'success';
  category: 'conflict' | 'synergy' | 'requirement' | 'coverage';
  message: string;
  toolIds?: ToolId[];
  weight?: number;  // Set by rules engine
  cta?: {           // Data-only, no functions
    kind: 'expand-category' | 'select-tool';
    targetCategoryId?: CategoryId;
    suggestedToolId?: ToolId;
    label?: string;
  };
}
```

**NO functions in Diagnostic** - UI handles actions based on `cta` data.

**Score Breakdown Mapping**: The score breakdown UI is derived directly from diagnostics:
- Bonuses = diagnostics where `weight > 0`
- Penalties = diagnostics where `weight < 0`
- The breakdown groups and displays these filtered diagnostics with their reasons

## Export System

### Recipes are TypeScript Modules
Recipes live in `src/data/recipes/*.ts` as TypeScript modules, NOT JSON files. Each recipe exports an `ExportRecipe` object with function-based `appliesWhen` logic.

### Recipe Ordering (Deterministic)
Recipes MUST be applied in this order:
1. Frontend
2. Hosting
3. Database
4. ORM
5. Auth
6. Payments
7. Email
8. Storage
9. Styling

### Recipe Merge Strategy
1. **package.json**: Deep merge with last-wins for conflicts
   - deps/devDeps: Merge all, last version wins on duplicates
   - scripts: Merge all, last value wins on duplicates
   - engines: Use most restrictive version constraint
2. **Files**: Apply in recipe order
   - `create`: Write file if doesn't exist, skip if exists
   - `append`: Append content to existing file
   - `patch`: Not implemented in MVP (throw error)
3. **.env.example**: Merge all variables, keep first comment for duplicates
4. **postInstallSteps**: Concatenate in recipe order
5. **Conflicts**: If recipe.conflicts includes another applied recipe ID, log warning but continue

### Export Metadata
Every export MUST include:
```typescript
{
  files: [...],
  log: { appliedRecipes, skippedRecipes, warnings },
  meta: {
    recipeOrder: string[];
    version: string;
    generatedAt: string;  // ISO timestamp
  }
}
```

### Export Files
Every export MUST generate:
- `package.json` (with caret ranges: `^14.2.0`)
- `.env.example`
- `README.md` (with sections: Overview, Prerequisites, Install & Commands, Environment Variables, Caveats, Links)
- `export-log.json`
- Config files (based on recipes)

## Testing Requirements

### Unit Tests
- Test each rule type independently
- Test score calculation with known inputs
- Test capabilityCompat cap at +12
- Verify score clamping to [0, 100]

### Integration Tests
- Test complete user flows
- Test cardinality enforcement
- Test "Fix it" button functionality
- Test export with warnings

### Snapshot Tests
- Snapshot package.json for common stacks
- Snapshot README.md with/without warnings
- Snapshot export-log.json
- Verify deterministic output

## Initial State & Out of Scope

### Initial State
- Empty selection (no pre-selected tools)
- Required categories expanded (Frontend, Runtime, Hosting)
- Optional categories collapsed
- Smart suggestions visible with "Select a frontend framework to get started" hint
- Score shows base 50 with "Add tools to see compatibility" message

### Out of Scope for MVP
- Global undo/redo (only suggestion acceptance has 5-second undo)
- Keyboard shortcuts (beyond accessibility navigation)
- Dark mode (light mode only)
- Internationalization (English only)
- Stack presets

## Component Design Patterns

### Component Composition
- **Container Components**: Handle state and logic (e.g., `StackBuilder`)
- **Presentation Components**: Pure UI, receive props (e.g., `ToolCard`)
- **Split at 200 lines**: If a component exceeds 200 lines, consider splitting
- **Prop Drilling Limit**: Max 2 levels, then use Context

### Context Usage
- **Separate Contexts**: Don't put everything in one context
- **Split by Domain**: SelectionsContext, EvaluationContext, SuggestionsContext, ExportContext
- **Avoid Re-renders**: Use `useMemo` for context values that include objects/arrays

### Component File Structure
```typescript
// 1. Imports
import { useState } from 'react';
import { Button } from '@/components/ui/button';

// 2. Types/Interfaces
interface MyComponentProps {
  // ...
}

// 3. Component
export function MyComponent({ prop }: MyComponentProps) {
  // 4. Hooks
  const [state, setState] = useState();
  
  // 5. Event Handlers
  const handleClick = () => {};
  
  // 6. Render
  return <div>...</div>;
}
```

## Error Handling Patterns

### Error Boundaries
```typescript
// Place error boundaries at:
// 1. App root (catch-all)
// 2. Around each major section (CategorySection, ExportDialog)
// 3. Around Worker-dependent features

<ErrorBoundary fallback={<ErrorFallback />}>
  <StackBuilder />
</ErrorBoundary>
```

### Worker Error Recovery
```typescript
// ALWAYS provide fallback for Worker failures
try {
  return await rulesWorker.evaluate(selections, rules);
} catch (error) {
  console.warn('Worker failed, falling back to main thread', error);
  return evaluateRulesSync(selections, rules);
}
```

### User-Facing Errors
- **Validation Errors**: Show inline with field (red text, icon)
- **System Errors**: Show toast notification with retry button
- **Export Errors**: Show dialog with detailed message and suggestions
- **Network Errors**: Show banner with "Using cached data" message

## Common Pitfalls to Avoid

### ❌ DON'T
- Use `any` type
- Hardcode tool-specific logic
- Put functions in Diagnostic
- Use `useMemo` for async operations
- Overwrite `worker.onmessage` directly
- Create Workers during SSR
- Forget to guard `supports.dbs` access
- Mix up category IDs (e.g., `db` vs `database`)
- Use `requestIdleCallback` without Safari fallback

### ✅ DO
- Use Zod for validation
- Keep rules in JSON, recipes/suggestions in TypeScript
- Use sequence tokens for async state
- Guard Worker creation with `typeof window`
- Use canonical category IDs
- Check `Array.isArray(tool.supports?.dbs)` before accessing
- Sum `Diagnostic.weight` for scoring
- Use `typeof requestIdleCallback !== 'undefined' ? requestIdleCallback : (cb) => setTimeout(cb, 1)` for Worker warm-up

## Code Quality Standards

### TypeScript
- **No `any` types**: Use `unknown` and type guards instead
- **Strict mode**: Enable all strict flags in tsconfig.json
- **Explicit return types**: For all exported functions
- **No type assertions**: Avoid `as` unless absolutely necessary

### Code Style
- **Max function length**: 50 lines (split if longer)
- **Max file length**: 300 lines (split if longer)
- **Max parameters**: 4 (use object parameter if more)
- **Naming**: Descriptive names, no abbreviations except common ones (e.g., `id`, `url`)

### Comments
- **JSDoc for exports**: All exported functions/types must have JSDoc
- **Inline comments**: Explain "why", not "what"
- **TODO comments**: Include ticket/issue number if applicable

### Imports
- **Order**: React → Third-party → Local (types → components → utils)
- **Absolute imports**: Use `@/` prefix for src imports
- **No default exports**: Use named exports for better refactoring

### Performance
- **Memoization**: Use `useMemo`/`useCallback` for expensive computations
- **Lazy loading**: Use `React.lazy()` for large components
- **Debouncing**: Debounce user input handlers (100-300ms)
- **Virtualization**: Use virtual scrolling for lists >100 items (not needed in MVP)

## Performance Targets

- Rule evaluation: <50ms (laptop), <100ms (mobile)
- UI updates: <16ms (60fps)
- Export generation: <200ms
- Worker warm-up: Use `requestIdleCallback` with fallback
- Bundle size: <500KB gzipped (main bundle)

## Accessibility Requirements

- WCAG 2.1 AA compliance
- Keyboard navigation for all interactive elements
- ARIA live regions for score updates
- Focus management on dialogs
- 44px minimum touch targets
- Visible focus states

## Suggestion Rules

Suggestions are TypeScript-based functions in `src/data/suggestions.ts`:

```typescript
interface SuggestionRule {
  id: string;
  condition: (selections: Tool[]) => boolean;
  generate: (selections: Tool[], tools: Tool[]) => Suggestion | null;
}
```

**Baseline Rules (MVP):**
1. Frontend → Database (high priority)
2. Database → ORM (high priority, matches DB type)
3. Next.js → Vercel (high priority)
4. Next.js → Tailwind (medium priority)
5. Auth + Database → Payments (medium priority)

**Safety Checks:**
- Always check `Array.isArray(tool.supports?.dbs)` before accessing
- Return `null` if suggestion can't be generated
- Use canonical category IDs

## Development Workflow

### Before Starting a Task
1. Read the task description in `tasks.md`
2. Check related requirements in `requirements.md`
3. Review design patterns in `design.md`
4. Check this steering doc for standards

### During Implementation
1. Write types first (in `src/types/`)
2. Write tests second (TDD approach)
3. Implement functionality third
4. Run tests and fix issues
5. Check diagnostics with `getDiagnostics` tool

### After Completing a Task
1. Run all tests: `npm test`
2. Check for type errors: `npm run type-check`
3. Verify accessibility: Manual keyboard navigation
4. Update task checkbox in `tasks.md`
5. Create task completion document in `docs\build\` folder
6. Commit with descriptive message

### Task Completion Documentation
After completing a task (when all subtasks are done), create a brief overview document in `docs\build\`:

**File naming**: `task-[task-number]-[short-description].md`
- Example: `task-1-rules-engine.md`, `task-3-export-system.md`

**Document structure**:
```markdown
# Task [Number]: [Title]

**Completed**: [Date]
**Duration**: [Estimate if known]

## What Was Built
- Brief bullet list of main deliverables
- Key files created/modified
- Major functionality added

## Key Decisions
- Important technical choices made
- Trade-offs considered
- Deviations from original plan (if any)

## Testing
- Test coverage added
- Manual verification performed

## Related Files
- List of main files created/modified
```

**Keep it concise**: 1-2 paragraphs max per section. This is a quick reference, not detailed documentation.

## Reference Documents

When implementing, always refer to:
- `.kiro/specs/stackfast-full-stack-builder/requirements.md` - What to build
- `.kiro/specs/stackfast-full-stack-builder/design.md` - How to build it
- `.kiro/specs/stackfast-full-stack-builder/tasks.md` - Step-by-step tasks
- `.kiro/specs/stackfast-full-stack-builder/CHANGELOG.md` - Recent decisions

