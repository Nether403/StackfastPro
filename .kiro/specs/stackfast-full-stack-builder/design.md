# Design Document

## Overview

StackFast Full-Stack Builder is a single-page React application that helps developers select compatible tools for building modern JavaScript web applications. The system uses a data-driven rules engine to validate tool combinations in real-time, provides intelligent suggestions based on selections, and exports working project configurations using recipe-based templates.

The architecture is designed for client-side execution with no backend dependencies, using Web Workers for performance-critical operations and localStorage for persistence.


## Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Browser (Client-Side)                    │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌─────────────────────────────────────────────────────┐   │
│  │              React Application (UI)                  │   │
│  │  - StackBuilder Component                            │   │
│  │  - CategorySection Components                        │   │
│  │  - SmartSuggestion Components                        │   │
│  │  - CompatibilityScore Display                        │   │
│  │  - ExportDialog                                       │   │
│  └─────────────────────────────────────────────────────┘   │
│                          ↕                                    │
│  ┌─────────────────────────────────────────────────────┐   │
│  │           State Management (React Context)           │   │
│  │  - Selected Tools State                              │   │
│  │  - Diagnostics State                                 │   │
│  │  - Suggestions State                                 │   │
│  └─────────────────────────────────────────────────────┘   │
│                          ↕                                    │
│  ┌─────────────────────────────────────────────────────┐   │
│  │              Core Engine (Main Thread)               │   │
│  │  - Selection Manager                                 │   │
│  │  - Suggestion Engine                                 │   │
│  │  - Export Generator                                  │   │
│  └─────────────────────────────────────────────────────┘   │
│                          ↕                                    │
│  ┌─────────────────────────────────────────────────────┐   │
│  │         Rules Engine (Web Worker / Fallback)         │   │
│  │  - Rule Evaluator                                    │   │
│  │  - Score Calculator                                  │   │
│  │  - Diagnostics Generator                             │   │
│  └─────────────────────────────────────────────────────┘   │
│                          ↕                                    │
│  ┌─────────────────────────────────────────────────────┐   │
│  │              Data Layer (Static JSON)                │   │
│  │  - Tools Catalog                                     │   │
│  │  - Categories Definition                             │   │
│  │  - Rules Registry                                    │   │
│  │  - Export Recipes                                    │   │
│  └─────────────────────────────────────────────────────┘   │
│                          ↕                                    │
│  ┌─────────────────────────────────────────────────────┐   │
│  │         Persistence (localStorage / JSON)            │   │
│  │  - User Selections                                   │   │
│  │  - Cached Catalog                                    │   │
│  │  - User Preferences                                  │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

### Technology Stack

- **Frontend Framework**: React 18 with TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS (dark mode)
- **UI Components**: shadcn/ui (Radix UI primitives, dark theme)
- **State Management**: React Context API
- **Performance**: Web Workers API
- **Storage**: localStorage API
- **Export**: JSZip for archive generation
- **Testing**: Vitest + React Testing Library


## Components and Interfaces

### Core Components

#### 1. StackBuilder (Main Container)
```typescript
interface StackBuilderProps {
  initialSelections?: Record<CategoryId, ToolId>;
  onExport?: (exportData: ExportData) => void;
}

// Responsibilities:
// - Orchestrates all child components
// - Manages global state via Context
// - Handles export flow
// - Displays compatibility score
```

#### 2. CategorySection (Collapsible Tool Selector)
```typescript
interface CategorySectionProps {
  category: Category;
  selectedTool?: Tool;
  onSelect: (tool: Tool) => void;
  diagnostics: Diagnostic[];
  isExpanded: boolean;
  onToggle: () => void;
}

// Responsibilities:
// - Displays category header with collapse/expand
// - Shows tool options as radio buttons (for exactly-one/at-most-one)
// - Displays inline diagnostics (conflicts/synergies)
// - Enforces cardinality at UI level
```

#### 3. SmartSuggestion (Contextual Recommendation)
```typescript
interface SmartSuggestionProps {
  suggestion: Suggestion;
  onAccept: () => void;
  onDismiss: () => void;
}

interface Suggestion {
  id: string;
  priority: 'high' | 'medium' | 'low';
  reason: string;
  targetCategoryId: CategoryId;
  suggestedToolId?: ToolId;
  action: 'expand-category' | 'select-tool';
}

// Responsibilities:
// - Displays suggestion card with priority badge
// - Shows reason for suggestion
// - Handles accept/dismiss actions
// - Triggers undo snackbar on accept
```

#### 4. CompatibilityScore (Score Display with Breakdown)
```typescript
interface CompatibilityScoreProps {
  score: number;
  breakdown: ScoreBreakdown;
}

interface ScoreBreakdown {
  base: number;
  bonuses: Array<{ reason: string; weight: number }>;
  penalties: Array<{ reason: string; weight: number }>;
  total: number;
}

// Responsibilities:
// - Displays overall score with visual meter
// - Shows expandable breakdown on click
// - Color-codes score (red <50, yellow 50-75, green >75)
```

#### 5. ExportDialog (Export Configuration)
```typescript
interface ExportDialogProps {
  selectedTools: Tool[];
  diagnostics: Diagnostic[];
  onClose: () => void;
}

// Responsibilities:
// - Generates export preview
// - Allows format selection (ZIP/TAR)
// - Shows export log with applied recipes
// - Handles download
```


## Data Models

### Tool Model
```typescript
type ToolId = string;
type CategoryId = string;

interface Tool {
  id: ToolId;
  name: string;
  categoryId: CategoryId;
  description: string;
  tags: string[];
  
  // Hosting & deployment
  hosted?: boolean;
  selfHostable?: boolean;
  
  // Technical capabilities
  languages: string[];
  supports: {
    runtime?: ('node' | 'bun')[];
    dbs?: ('postgres' | 'mysql' | 'sqlite' | 'mongodb')[];
    frameworks?: ('nextjs' | 'remix' | 'astro' | 'sveltekit')[];
  };
  
  // Relationships
  integrations: ToolId[];
  requires?: {
    categoryId?: CategoryId;
    anyOfToolIds?: ToolId[];
  };
  conflictsWith?: ToolId[];
  
  // Metadata
  pricing?: {
    model: 'free' | 'free-tier' | 'paid';
    note?: string;
    url?: string;
    lastVerified?: string; // ISO date
  };
  docsUrl?: string;
  homepageUrl?: string;
  
  // Export
  exportRecipeId?: string;
}
```

### Category Model
```typescript
interface Category {
  id: CategoryId;
  name: string;
  description: string;
  required: boolean;
  cardinality: 'exactly-one' | 'at-most-one' | 'zero-or-one' | 'zero-to-many';
  order: number;
}
```

### Rule Model
```typescript
type Rule =
  | MutualExclusiveCategoryRule
  | HardConflictRule
  | RequiresToolRule
  | SynergyRule
  | CapabilityCompatRule
  | CategoryCoverageRule;

interface BaseRule {
  id: string;
  version: string;
  kind: string;
}

interface MutualExclusiveCategoryRule extends BaseRule {
  kind: 'mutualExclusiveCategory';
  categoryId: CategoryId;
  severity: 'error';
}

interface HardConflictRule extends BaseRule {
  kind: 'hardConflict';
  toolA: ToolId;
  toolB: ToolId;
  reason: string;
  weight: number; // negative penalty
}

interface RequiresToolRule extends BaseRule {
  kind: 'requiresTool';
  tool: ToolId;
  requiresAnyOf: ToolId[];
  reason: string;
  severity: 'error' | 'warn';
}

interface SynergyRule extends BaseRule {
  kind: 'synergy';
  toolA: ToolId;
  toolB: ToolId;
  reason: string;
  weight: number; // positive bonus
}

interface CapabilityCompatRule extends BaseRule {
  kind: 'capabilityCompat';
  toolA: ToolId;
  toolB: ToolId;
  reason: string;
  weight: number; // positive bonus, max +8
}

interface CategoryCoverageRule extends BaseRule {
  kind: 'categoryCoverage';
  categoryId: CategoryId;
  weight: number; // positive bonus
}
```

### Export Recipe Model
```typescript
interface ExportRecipe {
  id: string;
  version: string;
  appliesWhen: (tools: Tool[]) => boolean;  // Function-based for MVP (TypeScript modules)
  
  targets: {
    packageJson: {
      nameGenerator?: (tools: Tool[]) => string; // Optional, defaults to "stackfast-app"
      engines?: {
        node?: string;
        bun?: string;
      };
      deps: Record<string, string>;
      devDeps: Record<string, string>;
      scripts: Record<string, string>;
      peerWarnings?: string[];
    };
    
    files: Array<{
      path: string;
      templateId: string;
      mergeStrategy: 'create' | 'append' | 'patch';
    }>;
    
    env: {
      example: Record<string, string>;
      notes?: string[];
    };
    
    postInstallSteps: string[];
    docsLinks?: string[];
    
    readme?: {
      title?: string;
      intro?: string;
      includeCaveats?: boolean;
    };
  };
  
  conflicts?: string[];
}

// Recipe Merge Strategy:
// 1. package.json: Deep merge with last-wins for conflicts
//    - deps/devDeps: Merge all, last version wins on duplicates
//    - scripts: Merge all, last value wins on duplicates
//    - engines: Use most restrictive version constraint
// 2. Files: Apply in recipe order (Frontend→Hosting→Database→ORM→Auth→Payments→Email→Storage→Styling)
//    - 'create': Write file if doesn't exist, skip if exists
//    - 'append': Append content to existing file
//    - 'patch': Not implemented in MVP (throw error)
// 3. .env.example: Merge all variables, keep first comment for duplicates
// 4. postInstallSteps: Concatenate in recipe order
// 5. Conflicts: If recipe.conflicts includes another applied recipe ID, log warning but continue
```

### Diagnostic Model
```typescript
type DiagnosticLevel = 'error' | 'warning' | 'info' | 'success';
type DiagnosticCategory = 'conflict' | 'synergy' | 'requirement' | 'coverage';

interface Diagnostic {
  id: string;
  ruleId?: string;
  ruleVersion?: string;
  level: DiagnosticLevel;
  category: DiagnosticCategory;
  message: string;
  toolIds?: ToolId[];
  weight?: number; // + for bonuses, - for penalties (ENGINE sets this)
  // Data-only CTA descriptor (no functions in Worker payloads)
  cta?: {
    kind: 'expand-category' | 'select-tool';
    targetCategoryId?: CategoryId;
    suggestedToolId?: ToolId;
    label?: string;
  };
}
```


## Core Engine Design

### Rules Engine (Web Worker)

The rules engine runs in a Web Worker for performance, with a fallback to main-thread execution.

```typescript
// Worker API
interface RulesEngineWorker {
  evaluate(selections: Tool[], rules: Rule[]): Promise<EvaluationResult>;
}

interface EvaluationResult {
  score: number;
  breakdown: ScoreBreakdown;
  diagnostics: Diagnostic[];
  evaluationTimeMs: number;
}

// Scoring Algorithm
// Score breakdown is derived directly from diagnostics:
// - Bonuses = diagnostics where weight > 0
// - Penalties = diagnostics where weight < 0
// The breakdown UI groups and displays these filtered diagnostics
function calculateScore(diagnostics: Diagnostic[]): ScoreBreakdown {
  const base = 50;
  const bonuses = diagnostics.filter(d => (d.weight ?? 0) > 0);
  const penalties = diagnostics.filter(d => (d.weight ?? 0) < 0);

  const sum = (arr: Diagnostic[]) => arr.reduce((acc, d) => acc + (d.weight ?? 0), 0);

  // Caps from spec: +40 total bonus, −70 total penalty
  const totalBonuses = Math.min(sum(bonuses), 40);
  const totalPenalties = Math.max(sum(penalties), -70);

  const total = Math.max(0, Math.min(100, base + totalBonuses + totalPenalties));
  
  return {
    base,
    bonuses: bonuses.map(d => ({ reason: d.message, weight: d.weight! })),
    penalties: penalties.map(d => ({ reason: d.message, weight: d.weight! })),
    total
  };
}
```

### Suggestion Engine

```typescript
interface SuggestionEngine {
  generateSuggestions(
    selections: Tool[],
    categories: Category[],
    tools: Tool[]
  ): Suggestion[];
}

// Suggestion Rules (TypeScript-based for MVP)
// These are code-based functions that evaluate current selections
// and generate contextual suggestions
const suggestionRules: Array<{
  condition: (selections: Tool[]) => boolean;
  generate: (selections: Tool[], tools: Tool[]) => Suggestion;
}> = [
  {
    // Frontend → Database
    condition: (selections) => 
      selections.some(t => t.categoryId === 'frontend') &&
      !selections.some(t => t.categoryId === 'database'),
    generate: (selections, tools) => ({
      id: 'suggest-database',
      priority: 'high',
      reason: 'Most web applications need data storage',
      targetCategoryId: 'database',
      suggestedToolId: 'postgres',
      action: 'select-tool'
    })
  },
  {
    // Database → ORM
    condition: (selections) =>
      selections.some(t => t.categoryId === 'database') &&
      !selections.some(t => t.categoryId === 'orm'),
    generate: (selections, tools) => {
      const db = selections.find(t => t.categoryId === 'database');
      if (!db) return null;
      
      const orm = tools.find(t => 
        t.categoryId === 'orm' && 
        Array.isArray(t.supports?.dbs) &&
        t.supports.dbs.includes(db.id as any)
      );
      
      return {
        id: 'suggest-orm',
        priority: 'high',
        reason: `You need an ORM to work with ${db.name}`,
        targetCategoryId: 'orm',
        suggestedToolId: orm?.id,
        action: 'select-tool'
      };
    }
  },
  {
    // Next.js → Vercel
    condition: (selections) =>
      selections.some(t => t.id === 'nextjs') &&
      !selections.some(t => t.categoryId === 'hosting'),
    generate: () => ({
      id: 'suggest-vercel',
      priority: 'high',
      reason: 'First-class adapter and build pipeline',
      targetCategoryId: 'hosting',
      suggestedToolId: 'vercel',
      action: 'select-tool'
    })
  },
  {
    // Next.js → Tailwind
    condition: (selections) =>
      selections.some(t => t.id === 'nextjs') &&
      !selections.some(t => t.categoryId === 'styling'),
    generate: () => ({
      id: 'suggest-tailwind',
      priority: 'medium',
      reason: 'Next.js works great with Tailwind CSS',
      targetCategoryId: 'styling',
      suggestedToolId: 'tailwind',
      action: 'select-tool'
    })
  },
  {
    // Auth + Database → Payments
    condition: (selections) =>
      selections.some(t => t.categoryId === 'auth') &&
      selections.some(t => t.categoryId === 'database') &&
      !selections.some(t => t.categoryId === 'payments'),
    generate: () => ({
      id: 'suggest-payments',
      priority: 'medium',
      reason: 'Most apps with user accounts monetize through payments',
      targetCategoryId: 'payments',
      action: 'expand-category'
    })
  }
];
```

### Export Generator

```typescript
interface ExportGenerator {
  generate(
    selections: Tool[],
    recipes: ExportRecipe[],
    diagnostics: Diagnostic[]
  ): ExportData;
}

interface ExportData {
  files: Array<{
    path: string;
    content: string;
  }>;
  log: ExportLog;
  format: 'zip' | 'tar';
  meta: {
    recipeOrder: string[];     // applied recipe IDs in order
    version: string;           // catalog/recipe set version
    generatedAt: string;       // ISO timestamp
  };
}

interface ExportLog {
  appliedRecipes: Array<{
    id: string;
    version: string;
    files: string[];
  }>;
  skippedRecipes: Array<{
    id: string;
    reason: string;
  }>;
  warnings: string[];
}

// Export Algorithm
function generateExport(
  selections: Tool[],
  recipes: ExportRecipe[],
  diagnostics: Diagnostic[]
): ExportData {
  // 1. Find applicable recipes
  const applicableRecipes = recipes.filter(r => r.appliesWhen(selections));
  
  if (applicableRecipes.length === 0) {
    throw new ExportError(
      'No recipes found for this combination',
      suggestNearestCombination(selections, recipes)
    );
  }
  
  // 2. Merge recipes in order
  const mergedConfig = mergeRecipes(applicableRecipes);
  
  // 3. Generate files
  const files = [
    generatePackageJson(mergedConfig, selections),
    generateEnvExample(mergedConfig),
    generateReadme(mergedConfig, selections, diagnostics),
    ...generateConfigFiles(mergedConfig)
  ];
  
  // 4. Create export log
  const log = {
    appliedRecipes: applicableRecipes.map(r => ({
      id: r.id,
      version: r.version,
      files: r.targets.files.map(f => f.path)
    })),
    skippedRecipes: [],
    warnings: diagnostics
      .filter(d => d.type === 'warning')
      .map(d => d.message)
  };
  
  return { files, log, format: 'zip' };
}
```


## Error Handling

### Error Types

```typescript
class StackBuilderError extends Error {
  constructor(
    message: string,
    public code: string,
    public recoverable: boolean = true
  ) {
    super(message);
  }
}

class CardinalityViolationError extends StackBuilderError {
  constructor(category: Category, attemptedTool: Tool) {
    super(
      `Cannot select ${attemptedTool.name}. Only one ${category.name} may be selected.`,
      'CARDINALITY_VIOLATION',
      true
    );
  }
}

class MissingRequirementError extends StackBuilderError {
  constructor(tool: Tool, requiredCategory: Category) {
    super(
      `${tool.name} requires a ${requiredCategory.name}`,
      'MISSING_REQUIREMENT',
      true
    );
  }
}

class ExportError extends StackBuilderError {
  constructor(
    message: string,
    public suggestion?: string
  ) {
    super(message, 'EXPORT_FAILED', true);
  }
}

class WorkerError extends StackBuilderError {
  constructor(message: string) {
    super(
      `Rules engine error: ${message}`,
      'WORKER_ERROR',
      true
    );
  }
}
```

### Error Recovery Strategies

1. **Cardinality Violations**: Prevent at UI level, show inline message
2. **Missing Requirements**: Show "Fix it" button that expands required category
3. **Export Failures**: Show missing recipes and suggest nearest valid combination
4. **Worker Failures**: Fall back to main-thread evaluation
5. **Network Failures**: Use cached catalog, show staleness warning


## Testing Strategy

### Unit Tests

**Rules Engine**
- Test each rule type independently
- Verify score calculation with known inputs
- Test score clamping and caps
- Verify capabilityCompat cap at +12

**Suggestion Engine**
- Test each suggestion rule condition
- Verify priority assignment
- Test suggestion generation with various selections

**Export Generator**
- Test recipe matching logic
- Verify package.json generation
- Test README generation with caveats
- Verify export log accuracy

### Integration Tests

**Complete User Flows**
1. Select tools → View diagnostics → Accept suggestion → Export
2. Violate cardinality → See prevention → Select valid tool
3. Select tool with requirement → See error → Click "Fix it" → Requirement satisfied
4. Export with warnings → See caveats in README

### Snapshot Tests

**Export Outputs**
- package.json for common stacks (Next.js + Prisma + Postgres)
- .env.example files
- README.md with various diagnostic combinations
- Export logs

### Performance Tests

**Benchmarks**
- Rule evaluation time for 10, 20, 40 tools
- UI update time after selection change
- Export generation time
- Worker vs main-thread comparison

**Targets**
- <50ms for rule evaluation (40 tools, laptop)
- <100ms for rule evaluation (40 tools, mobile)
- <200ms for export generation

### Accessibility Tests

**Automated**
- axe-core for WCAG 2.1 AA compliance
- Keyboard navigation flow
- Focus management
- ARIA attributes

**Manual**
- Screen reader testing (NVDA, JAWS)
- Keyboard-only navigation
- High contrast mode
- Zoom to 200%


## File Structure

```
stackfast-full-stack-builder/
├── src/
│   ├── components/
│   │   ├── StackBuilder.tsx           # Main container
│   │   ├── CategorySection.tsx        # Collapsible category
│   │   ├── ToolSelector.tsx           # Radio/checkbox group
│   │   ├── SmartSuggestion.tsx        # Suggestion card
│   │   ├── CompatibilityScore.tsx     # Score display
│   │   ├── ScoreBreakdown.tsx         # Expandable breakdown
│   │   ├── DiagnosticList.tsx         # Conflicts/synergies
│   │   ├── ExportDialog.tsx           # Export modal
│   │   └── ui/                        # shadcn/ui components
│   │       ├── button.tsx
│   │       ├── card.tsx
│   │       ├── dialog.tsx
│   │       ├── badge.tsx
│   │       └── ...
│   │
│   ├── engine/
│   │   ├── rules-engine.ts            # Core rules evaluation
│   │   ├── rules-engine.worker.ts     # Web Worker wrapper
│   │   ├── suggestion-engine.ts       # Suggestion generation (TS-based rules)
│   │   ├── export-generator.ts        # Export creation
│   │   ├── score-calculator.ts        # Scoring algorithm
│   │   └── diagnostics-builder.ts     # Diagnostic creation
│   │
│   ├── data/
│   │   ├── tools.json                 # Tool catalog (30+ tools)
│   │   ├── categories.json            # Category definitions (10 categories)
│   │   ├── rules.json                 # Compatibility rules (30-40 rules)
│   │   ├── suggestions.ts             # Suggestion rules (TypeScript module)
│   │   └── recipes/                   # Export recipes (TypeScript modules)
│   │       ├── nextjs-base.ts
│   │       ├── nextjs-prisma-postgres.ts
│   │       ├── nextjs-clerk.ts
│   │       ├── stripe-integration.ts
│   │       └── index.ts               # Recipe registry
│   │
│   ├── templates/
│   │   ├── package-json.ts            # package.json generator
│   │   ├── env-example.ts             # .env.example generator
│   │   ├── readme.ts                  # README.md generator
│   │   └── config-files/              # Config file templates
│   │       ├── prisma-schema.ts
│   │       ├── next-config.ts
│   │       ├── tailwind-config.ts
│   │       └── ...
│   │
│   ├── context/
│   │   ├── StackContext.tsx           # Global state
│   │   └── types.ts                   # Shared types
│   │
│   ├── hooks/
│   │   ├── useStackSelection.ts       # Selection management
│   │   ├── useRulesEngine.ts          # Rules evaluation
│   │   ├── useSuggestions.ts          # Suggestion generation
│   │   ├── useExport.ts               # Export generation
│   │   └── useLocalStorage.ts         # Persistence
│   │
│   ├── lib/
│   │   ├── catalog-loader.ts          # Load/cache catalog
│   │   ├── recipe-matcher.ts          # Match recipes to selections
│   │   ├── zip-generator.ts           # Create ZIP archives
│   │   └── utils.ts                   # Utility functions
│   │
│   ├── types/
│   │   ├── tool.ts                    # Tool model
│   │   ├── category.ts                # Category model
│   │   ├── rule.ts                    # Rule models
│   │   ├── recipe.ts                  # Recipe model
│   │   ├── diagnostic.ts              # Diagnostic model
│   │   └── index.ts                   # Re-exports
│   │
│   ├── App.tsx                        # Root component
│   ├── main.tsx                       # Entry point
│   └── index.css                      # Global styles
│
├── tests/
│   ├── unit/
│   │   ├── rules-engine.test.ts
│   │   ├── suggestion-engine.test.ts
│   │   ├── export-generator.test.ts
│   │   └── score-calculator.test.ts
│   │
│   ├── integration/
│   │   ├── user-flows.test.tsx
│   │   └── export-flows.test.tsx
│   │
│   ├── snapshots/
│   │   ├── package-json.test.ts
│   │   ├── readme.test.ts
│   │   └── export-log.test.ts
│   │
│   └── performance/
│       └── benchmarks.test.ts
│
├── public/
│   └── catalog/                       # Versioned catalog files
│       └── v1/
│           ├── tools.json
│           ├── rules.json
│           └── recipes.json
│
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
└── README.md
```


## Performance Optimizations

### Web Worker Strategy

```typescript
// Worker RPC types
type WorkerReq = { 
  id: number; 
  type: 'evaluate'; 
  payload: { selections: Tool[]; rules: Rule[] } 
};

type WorkerRes = 
  | { id: number; ok: true; result: EvaluationResult } 
  | { id: number; ok: false; error: string };

// Worker wrapper with request ID tracking
export function makeRulesWorker(url: string) {
  const worker = new Worker(url, { type: 'module' });
  let nextId = 1;
  const inflight = new Map<number, (res: WorkerRes) => void>();

  worker.onmessage = (e: MessageEvent<WorkerRes>) => {
    const handler = inflight.get(e.data.id);
    if (handler) { 
      inflight.delete(e.data.id); 
      handler(e.data); 
    }
  };

  function evaluate(selections: Tool[], rules: Rule[]): Promise<EvaluationResult> {
    return new Promise((resolve, reject) => {
      const id = nextId++;
      const timeout = setTimeout(() => {
        inflight.delete(id);
        reject(new WorkerError('Evaluation timeout'));
      }, 1000);
      
      inflight.set(id, (msg) => {
        clearTimeout(timeout);
        if (msg.ok) {
          resolve(msg.result);
        } else {
          reject(new Error(msg.error));
        }
      });
      
      const req: WorkerReq = { id, type: 'evaluate', payload: { selections, rules } };
      worker.postMessage(req);
    });
  }
  
  // Warm up worker on idle (with Safari fallback)
  const scheduleWarmup = typeof requestIdleCallback !== 'undefined'
    ? requestIdleCallback
    : (cb: () => void) => setTimeout(cb, 1);
  
  scheduleWarmup(() => {
    // Send dummy evaluation to warm up worker
    evaluate([], []).catch(() => {});
  });

  return { 
    evaluate, 
    terminate: () => worker.terminate() 
  };
}

// Fallback to main thread if Worker fails
async function evaluateRulesWithFallback(
  selections: Tool[],
  rules: Rule[]
): Promise<EvaluationResult> {
  try {
    return await rulesWorker.evaluate(selections, rules);
  } catch (error) {
    console.warn('Worker failed, falling back to main thread', error);
    return evaluateRulesSync(selections, rules);
  }
}
```

### React State Management

```typescript
// Safe async evaluation with sequence token
const seq = useRef(0);
const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);

useEffect(() => {
  let cancelled = false;
  const mySeq = ++seq.current;
  
  (async () => {
    const res = await evaluateRulesWithFallback(selectedTools, rules);
    if (!cancelled && mySeq === seq.current) {
      setEvaluation(res);
    }
  })();
  
  return () => { cancelled = true; };
}, [selectedTools, rules]);

// Memoize suggestion generation (synchronous)
const suggestions = useMemo(() => {
  return suggestionEngine.generateSuggestions(
    selectedTools,
    categories,
    allTools
  );
}, [selectedTools, categories, allTools]);
```

### Catalog Loading with Manifest

```typescript
// Catalog manifest structure
interface CatalogManifest {
  version: string;
  updatedAt: string;
  files: {
    tools: string;
    categories: string;
    rules: string;
    recipes: string;
  };
  etag?: string;
}

// Load catalog via manifest for atomic versioning
async function loadCatalog(version = import.meta.env.VITE_CATALOG_VERSION) {
  const cacheKey = `catalog-${version}`;
  const cached = localStorage.getItem(cacheKey);
  const cacheTime = localStorage.getItem(`${cacheKey}-timestamp`);
  
  // Use cache if less than 24 hours old
  if (cached && cacheTime) {
    const age = Date.now() - parseInt(cacheTime);
    if (age < 24 * 60 * 60 * 1000) {
      return JSON.parse(cached);
    }
  }
  
  // Fetch manifest
  const manifest: CatalogManifest = await fetch(`/catalog/${version}/manifest.json`)
    .then(r => r.json());
  
  // Fetch all catalog files in parallel
  const [tools, categories, rules, recipes] = await Promise.all([
    fetch(manifest.files.tools).then(r => r.json()),
    fetch(manifest.files.categories).then(r => r.json()),
    fetch(manifest.files.rules).then(r => r.json()),
    fetch(manifest.files.recipes).then(r => r.json()),
  ]);
  
  const catalog = {
    version: manifest.version,
    updatedAt: manifest.updatedAt,
    tools,
    categories,
    rules,
    recipes
  };
  
  // Cache for next time
  localStorage.setItem(cacheKey, JSON.stringify(catalog));
  localStorage.setItem(`${cacheKey}-timestamp`, Date.now().toString());
  
  return catalog;
}
```

### Debouncing

```typescript
// Debounce rule evaluation on rapid selections
const debouncedEvaluate = useMemo(
  () => debounce(evaluateRulesWithFallback, 100),
  []
);

useEffect(() => {
  debouncedEvaluate(selectedTools, rules);
}, [selectedTools, rules]);
```


## Security Considerations

### Client-Side Security

1. **No Sensitive Data**: All data is public (tool metadata, rules)
2. **XSS Prevention**: React's built-in escaping, no dangerouslySetInnerHTML
3. **CSP Headers**: Content Security Policy to prevent script injection
4. **Dependency Auditing**: Regular npm audit and Dependabot alerts

### Privacy

1. **Local-First**: All selections stored in localStorage only
2. **No Tracking**: No analytics by default
3. **Opt-In Telemetry**: Anonymous events only if user enables
4. **Export Privacy**: Exports never leave the browser

### Data Validation

```typescript
// Validate tool selections
function validateSelection(tool: Tool, category: Category): void {
  if (tool.categoryId !== category.id) {
    throw new Error('Tool does not belong to category');
  }
  
  // Validate cardinality
  const currentSelections = getSelectionsForCategory(category.id);
  if (category.cardinality === 'exactly-one' && currentSelections.length >= 1) {
    throw new CardinalityViolationError(category, tool);
  }
}

// Validate catalog data
function validateCatalog(catalog: unknown): Catalog {
  const schema = z.object({
    tools: z.array(ToolSchema),
    categories: z.array(CategorySchema),
    rules: z.array(RuleSchema),
    recipes: z.array(RecipeSchema)
  });
  
  return schema.parse(catalog);
}
```

## Deployment Strategy

### Build Process

```bash
# Production build
npm run build

# Output:
# dist/
#   ├── index.html
#   ├── assets/
#   │   ├── index-[hash].js
#   │   ├── index-[hash].css
#   │   └── rules-engine.worker-[hash].js
#   └── catalog/
#       └── v1/
#           ├── tools.json
#           ├── rules.json
#           └── recipes.json
```

### Hosting Options

1. **Vercel** (Recommended)
   - Zero-config deployment
   - Automatic HTTPS
   - Edge network CDN
   - Preview deployments

2. **Netlify**
   - Similar to Vercel
   - Built-in forms (if needed later)
   - Split testing

3. **GitHub Pages**
   - Free for public repos
   - Custom domain support
   - Simple deployment

### Environment Variables

```bash
# .env.production
VITE_CATALOG_VERSION=v1
VITE_ENABLE_TELEMETRY=false
VITE_SENTRY_DSN=          # Optional error tracking
```

### Monitoring

1. **Error Tracking**: Sentry (optional, opt-in)
2. **Performance**: Web Vitals reporting
3. **Usage**: Plausible Analytics (privacy-friendly, opt-in)


## Initial State & UX Decisions

### Initial State
On first load, the application starts with:
- **Empty selection**: No tools pre-selected
- **All required categories expanded**: Frontend, Runtime, Hosting
- **Optional categories collapsed**: Database, ORM, Auth, Payments, Email, Storage, Styling
- **Smart suggestions visible**: Immediately shows "Select a frontend framework to get started"
- **Score display**: Shows base score of 50 with message "Add tools to see compatibility"

Users are guided by contextual hints and suggestions rather than defaults, allowing them to explore options freely.

### Out of Scope for MVP
- **Global Undo/Redo**: No history stack for tool selections. Only suggestion acceptance has a 5-second undo snackbar.
- **Keyboard Shortcuts**: No custom shortcuts beyond standard accessibility navigation
- **Theme Switching**: Dark mode only (no light mode toggle). Developers prefer dark mode, so we optimize for that.
- **Internationalization**: English only
- **Stack Presets**: No pre-configured stacks (e.g., "SaaS Starter")


## Future Enhancements (Post-MVP)

### Phase 2 Features

1. **Stack Presets**
   - "SaaS Starter" (Next.js + Prisma + Postgres + Clerk + Stripe)
   - "Content Site" (Astro + Tailwind + Vercel)
   - "Real-time App" (Next.js + Supabase + Vercel)

2. **Import Existing Project**
   - Parse package.json
   - Detect tools automatically
   - Show compatibility analysis

3. **Advanced Categories**
   - Testing (Vitest, Playwright, Jest)
   - CI/CD (GitHub Actions templates)
   - Observability (Sentry, LogRocket)
   - Monorepo (Turborepo, Nx)

4. **Cloud Presets**
   - Neon (Postgres)
   - PlanetScale (MySQL)
   - Upstash (Redis)
   - One-click .env scaffolding

### Phase 3 Features

1. **AI-Powered Enhancements**
   - Natural language stack builder ("I need a SaaS with auth and payments")
   - Migration script generation
   - Custom recipe generation

2. **Community Features**
   - Share stacks via URL
   - Community-contributed recipes
   - Stack ratings and comments

3. **Developer Tools**
   - VS Code extension
   - CLI tool for stack generation
   - GitHub Action for validation

4. **Enterprise Features**
   - Team presets
   - Compliance checking
   - Cost optimization recommendations

## Design Decisions and Rationale

### Why Client-Side Only?

**Pros:**
- Zero infrastructure costs
- Instant deployment
- Perfect privacy (no data leaves browser)
- Works offline after first load
- Simple architecture

**Cons:**
- Can't do server-side AI features (yet)
- Limited to static catalog updates
- No user accounts/sync

**Decision**: Start client-side, add optional backend later if needed

### Why Web Workers?

**Pros:**
- Non-blocking UI
- Better performance on multi-core devices
- Meets <50ms requirement easily

**Cons:**
- Slightly more complex code
- Need fallback for older browsers

**Decision**: Use Workers with fallback to meet performance requirements

### Why Recipe-Based Export?

**Pros:**
- Maintainable (recipes are data, not code)
- Testable (snapshot tests)
- Versionable (can update recipes independently)
- Extensible (community can contribute)

**Cons:**
- More upfront work than string templates
- Need recipe matching logic

**Decision**: Recipes provide long-term maintainability and quality

### Why No Backend Database?

**Pros:**
- Simpler deployment
- No hosting costs
- Better privacy
- Faster development

**Cons:**
- Can't sync across devices
- Can't do analytics without opt-in
- Limited to static catalog

**Decision**: localStorage sufficient for MVP, can add sync later


## Additional Implementation Details

### Lazy-Loaded ZIP Generator

```typescript
// Code-split ZIP library for smaller initial bundle
async function buildZip(entries: Array<{ path: string; content: string | Uint8Array }>) {
  const JSZip = (await import('jszip')).default;
  const zip = new JSZip();
  
  for (const entry of entries) {
    zip.file(entry.path, entry.content);
  }
  
  const blob = await zip.generateAsync({ 
    type: 'blob', 
    compression: 'DEFLATE' 
  });
  
  return blob;
}

// For MVP, TAR can be used as a lightweight alternative
// ZIP can be added later via lazy import
```

### Canonical Category IDs

```typescript
// Enforce consistent category IDs across the codebase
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

// Use these exact IDs in:
// - data/categories.json
// - suggestion rules
// - export recipes
// - UI components
```

### Worker Warm-Up

```typescript
// Initialize Worker during idle time for faster first evaluation
if ('requestIdleCallback' in window) {
  requestIdleCallback(() => {
    // Worker instantiation triggers module load/compile
    rulesWorker = makeRulesWorker(
      new URL('./rules-engine.worker.ts', import.meta.url)
    );
  });
} else {
  // Fallback for browsers without requestIdleCallback
  setTimeout(() => {
    rulesWorker = makeRulesWorker(
      new URL('./rules-engine.worker.ts', import.meta.url)
    );
  }, 1000);
}
```

### Context Granularity

```typescript
// Split context into focused providers to minimize re-renders
interface StackContextValue {
  selections: SelectionsState;
  evaluation: EvaluationState;
  suggestions: SuggestionsState;
  export: ExportState;
}

// Provide selector hooks for granular subscriptions
function useSelections() {
  const context = useContext(StackContext);
  return context.selections;
}

function useEvaluation() {
  const context = useContext(StackContext);
  return context.evaluation;
}

// Or use separate providers
<SelectionsProvider>
  <EvaluationProvider>
    <SuggestionsProvider>
      <ExportProvider>
        <StackBuilder />
      </ExportProvider>
    </SuggestionsProvider>
  </EvaluationProvider>
</SelectionsProvider>
```

### Export Log File

```typescript
// Include export-log.json in the generated archive
function generateExportLog(
  appliedRecipes: ExportRecipe[],
  meta: ExportData['meta']
): string {
  const log = {
    version: meta.version,
    generatedAt: meta.generatedAt,
    appliedRecipes: appliedRecipes.map(r => ({
      id: r.id,
      version: r.version,
      files: r.targets.files.map(f => f.path)
    })),
    recipeOrder: meta.recipeOrder
  };
  
  return JSON.stringify(log, null, 2);
}

// Add to files array
files.push({
  path: 'export-log.json',
  content: generateExportLog(appliedRecipes, meta)
});
```

### Deterministic Recipe Order

```typescript
// Apply recipes in consistent order for reproducible exports
const RECIPE_ORDER: CategoryId[] = [
  'frontend',
  'hosting',
  'database',
  'orm',
  'auth',
  'payments',
  'email',
  'storage',
  'styling'
];

function sortRecipesByCategory(recipes: ExportRecipe[], tools: Tool[]): ExportRecipe[] {
  return recipes.sort((a, b) => {
    const aCategory = tools.find(t => a.id.includes(t.id))?.categoryId;
    const bCategory = tools.find(t => b.id.includes(t.id))?.categoryId;
    
    const aIndex = RECIPE_ORDER.indexOf(aCategory as CategoryId);
    const bIndex = RECIPE_ORDER.indexOf(bCategory as CategoryId);
    
    return aIndex - bIndex;
  });
}
```

### Performance Logging

```typescript
// Dev-mode performance tracking
const DEV_MODE = import.meta.env.DEV;

function logPerformance(label: string, timeMs: number) {
  if (DEV_MODE) {
    console.log(`[Perf] ${label}: ${timeMs.toFixed(2)}ms`);
    
    // Track p50/p95 for assertions
    if (!window.__perfMetrics) window.__perfMetrics = {};
    if (!window.__perfMetrics[label]) window.__perfMetrics[label] = [];
    window.__perfMetrics[label].push(timeMs);
  }
}

// Usage
const start = performance.now();
const result = await evaluateRules(selections, rules);
logPerformance('Rule Evaluation', performance.now() - start);
```

