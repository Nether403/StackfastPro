# Implementation Plan

This implementation plan breaks down the StackFast Full-Stack Builder into discrete, actionable coding tasks organized by a 4-week execution roadmap. Each task builds incrementally on previous work and references specific requirements from the requirements document.

## Implementation Status

**Current State**: 30% Complete (Foundation)
- ✅ Project setup, types, and data layer complete
- ❌ Core engine logic (rules, scoring) NOT implemented
- ❌ State management and UI wiring NOT implemented
- ❌ Suggestion and export systems NOT implemented
- ❌ Testing NOT implemented

**Critical Path**: Rules Engine → Score Calculator → State Management → UI Wiring → Export System

## 4-Week Roadmap

### Week 1: Core Engine (CRITICAL - Blockers)
**Goal**: Make the rules engine functional
- Implement rules evaluation logic
- Implement score calculator
- Set up Web Worker communication
- Create basic state management
- Wire basic UI

### Week 2: UI Integration (HIGH Priority)
**Goal**: Wire up the UI to display real data
- Complete state management (all contexts)
- Wire all UI components to state
- Implement collapsible categories
- Display diagnostics and score breakdown

### Week 3: Complete Features (HIGH Priority)
**Goal**: End-to-end user journey
- Implement suggestion engine (5 baseline rules)
- Create export recipes (4 recipes minimum)
- Implement export generation
- Wire export dialog

### Week 4: Quality & Launch (MEDIUM Priority)
**Goal**: Production-ready application
- Write comprehensive tests (80% coverage target)
- Add polish (loading states, error handling)
- Verify accessibility (WCAG 2.1 AA)
- Final QA and deployment

## Canonical Category IDs

All tasks must use these exact category IDs consistently:
`frontend`, `runtime`, `hosting`, `database`, `orm`, `auth`, `payments`, `email`, `storage`, `styling`

---

- [x] 1. Project Setup and Core Infrastructure
  - Initialize Vite + React + TypeScript project with proper configuration
  - Install and configure Tailwind CSS and shadcn/ui
  - Set up project structure (src/components, src/engine, src/data, src/types, etc.)
  - Configure environment variables and build settings
  - _Requirements: R10, R11_

- [x] 2. Type Definitions and Data Models
- [x] 2.1 Create core type definitions
  - Define Tool, Category, Rule, Recipe types in src/types/
  - Define canonical CategoryId union type: `'frontend' | 'runtime' | 'hosting' | 'database' | 'orm' | 'auth' | 'payments' | 'email' | 'storage' | 'styling'`
  - Define Diagnostic type as **serializable** (no functions): include `weight`, `ruleId`, `ruleVersion`, and data-only `cta` field
  - Ensure Diagnostic is Worker-safe for postMessage
  - Create type guards and validation schemas using Zod
  - _Requirements: R2, R6, R7, R9_

- [x] 2.2 Create catalog data structures
  - Define CatalogManifest interface
  - Create ExportData and ExportLog types with metadata (recipeOrder, version, generatedAt)
  - Define WorkerReq and WorkerRes types for RPC
  - _Requirements: R6, R7, R13_


- [x] 3. Catalog System and Data Loading
- [x] 3.1 Create initial catalog data
  - Create categories.json with 10 categories: frontend (exactly-one), runtime (exactly-one), hosting (exactly-one), database (at-most-one), orm (at-most-one), auth (zero-or-one), payments (zero-or-one), email (zero-or-one), storage (zero-or-one), styling (zero-or-one)
  - Create data/tools.json with curated tools (3-5 per category):
    - Frontend: Next.js, Remix, Astro, SvelteKit
    - Runtime: Node.js, Bun
    - Hosting: Vercel, Railway, Fly.io, Netlify
    - Database: Postgres, MongoDB, MySQL
    - ORM: Prisma, Drizzle, TypeORM, Mongoose
    - Auth: Clerk, Auth0, NextAuth, Supabase Auth
    - Payments: Stripe, Lemon Squeezy, Paddle
    - Email: Resend, SendGrid, Postmark
    - Storage: S3, Cloudinary, UploadThing
    - Styling: Tailwind CSS, CSS Modules, vanilla-extract
  - Ensure all category IDs match the canonical CategoryId type exactly
  - _Requirements: R2, R3_

- [x] 3.2 Create compatibility rules registry
  - Define 30-40 compatibility rules in data/rules.json
  - Include mutualExclusiveCategory, hardConflict, requiresTool, synergy, capabilityCompat, categoryCoverage rules
  - Add rule IDs and versions for provenance
  - Include Next.js + Vercel synergy (+12), Next.js + Tailwind synergy (+4)
  - Ensure capabilityCompat rules have weights ≤ +8 each
  - _Requirements: R6_

- [x] 3.3 Implement catalog loader with manifest
  - Create manifest.json in public/catalog/v1/ with version, updatedAt, files, etag
  - Implement loadCatalog() function that fetches manifest then all catalog files in parallel
  - Add 24-hour caching in localStorage
  - Add catalog validation using Zod schemas
  - Handle cache expiration and refresh
  - _Requirements: R13_


- [x] 4. Rules Engine Implementation
- [x] 4.1 Create synchronous rules engine
  - Implement rule evaluation logic for all rule types
  - Create score calculator with deterministic algorithm (base 50, +40 max bonus, -70 max penalty)
  - Implement capabilityCompat cap at +12 per stack (sum of all capabilityCompat weights)
  - Rules engine sets Diagnostic.weight (positive/negative) and ruleId/ruleVersion; UI only reads these values
  - Generate diagnostics with weights, ruleId, ruleVersion (no functions)
  - Score calculation sums Diagnostic.weight, not diagnostic types
  - _Requirements: R4, R6, R11_

- [x] 4.2 Create Web Worker wrapper
  - Guard Worker creation with `typeof window !== 'undefined' && 'Worker' in window` to avoid SSR/runtime errors
  - Implement rules-engine.worker.ts with RPC message handling (receives {id, type, payload}, returns {id, ok, result/error})
  - Create makeRulesWorker() function with request ID tracking (Map-based, no onmessage clobbering)
  - Add timeout handling (1000ms) and error recovery
  - Implement Worker warm-up with fallback: `typeof requestIdleCallback !== 'undefined' ? requestIdleCallback : (cb) => setTimeout(cb, 1)`
  - _Requirements: R11_

- [x] 4.3 Implement fallback to main thread
  - Create evaluateRulesSync() for main-thread execution
  - Implement evaluateRulesWithFallback() with try-catch
  - In SSR or unsupported browsers, always use evaluateRulesSync
  - Add performance logging in dev mode with performance.now()
  - _Requirements: R11_


- [x] 5. State Management and Core Hooks
- [x] 5.1 Create React Context providers
  - Implement SelectionsProvider for tool selections
  - Implement EvaluationProvider for rules evaluation state
  - Implement SuggestionsProvider for smart suggestions
  - Implement ExportProvider for export state
  - Split into focused providers to minimize re-renders
  - _Requirements: R1, R12_

- [x] 5.2 Create selection management hook
  - Implement useStackSelection() with cardinality enforcement at UI layer
  - Add selection validation preventing invalid multi-selections
  - Implement localStorage persistence (client-only, not accessed during SSR)
  - Add Import/Export selections as JSON
  - _Requirements: R1, R2, R12_

- [x] 5.3 Create rules evaluation hook
  - Implement useRulesEngine() with async evaluation using useEffect (NOT useMemo)
  - Use sequence token (useRef counter) to prevent race conditions and discard stale results
  - Add debouncing for rapid selections (100ms) using debounced callback
  - Guard Worker usage: only instantiate if `typeof window !== 'undefined' && 'Worker' in window`
  - Track evaluation time with performance.now()
  - _Requirements: R4, R11_


- [x] 6. UI Components
- [x] 6.1 Create base UI components from shadcn/ui
  - Add button, card, dialog, badge, collapsible components
  - Configure Tailwind theme with proper contrast ratios (WCAG 2.1 AA)
  - Add focus states and keyboard navigation styles
  - _Requirements: R10, R11_

- [x] 6.2 Implement CategorySection component
  - Create collapsible category header with expand/collapse
  - Implement tool selector with radio buttons for exactly-one/at-most-one cardinality
  - Display inline diagnostics (conflicts/synergies) from Diagnostic.cta data
  - Add ARIA attributes for screen readers
  - Show selected tool count when collapsed
  - _Requirements: R1, R2, R8, R11_

- [x] 6.3 Implement ToolSelector component
  - Create radio group for single-selection categories
  - Display tool name, description, and metadata
  - Show hover tooltip with additional details
  - Display pricing with "Last verified" timestamp and staleness badge (90 days)
  - Add documentation links (docsUrl)
  - _Requirements: R1, R9_

- [x] 6.4 Implement CompatibilityScore component
  - Display overall score with visual meter (color-coded: red <50, yellow 50-75, green >75)
  - Create expandable breakdown showing bonuses and penalties from Diagnostic.weight
  - Add ARIA live region for score updates
  - Show score calculation explanation with rule provenance
  - _Requirements: R4, R11_

- [x] 6.5 Implement SmartSuggestion component
  - Create suggestion card with priority badge (High/Med/Low)
  - Display reason for suggestion
  - Add Accept and Dismiss buttons
  - Implement undo snackbar (5 second timeout) with keyboard accessibility
  - Handle suggestion acceptance: check if tool already selected to avoid duplicates
  - _Requirements: R5, R11_

- [x] 6.6 Implement DiagnosticList component
  - Display conflicts, synergies, requirements, and coverage diagnostics
  - Show "Fix it" button for requirement errors using Diagnostic.cta data (expands required category)
  - Color-code by diagnostic level
  - Include rule provenance (ruleId, ruleVersion)
  - _Requirements: R4, R6_

- [x] 6.7 Implement StackBuilder main container
  - Orchestrate all child components
  - Display compatibility score at top
  - Show smart suggestions below score
  - Render category sections in order
  - Add Export button
  - Implement responsive layout (mobile/tablet/desktop)
  - _Requirements: R1, R10_


- [x] 7. Suggestion Engine
- [x] 7.1 Implement suggestion rules (TypeScript-based)
  - Create src/data/suggestions.ts with 5 baseline suggestion rules as code-based functions:
    1. Frontend→Database (high priority)
    2. Database→ORM (high priority, matches DB type)
    3. Next.js→Vercel (high priority)
    4. Next.js→Tailwind (medium priority)
    5. Auth+Database→Payments (medium priority)
  - Each rule has condition function and generate function
  - Implement suggestion generation with priority assignment (High/Medium/Low)
  - Add safety checks for undefined tool properties (e.g., `Array.isArray(t.supports?.dbs)` before accessing)
  - Use canonical category IDs consistently
  - _Requirements: R5_

- [x] 7.2 Create useSuggestions hook
  - Implement suggestion generation based on current selections (synchronous, use useMemo)
  - Handle suggestion acceptance with category expansion and tool pre-selection
  - Implement suggestion dismissal
  - _Requirements: R5_

- [x] 8. Export System
- [x] 8.1 Create export recipes (TypeScript modules)
  - Create src/data/recipes/nextjs-base.ts for Next.js base configuration
  - Create src/data/recipes/nextjs-prisma-postgres.ts for Next.js + Prisma + Postgres
  - Create src/data/recipes/nextjs-clerk.ts for Next.js + Clerk authentication
  - Create src/data/recipes/stripe-integration.ts for Stripe integration
  - Create src/data/recipes/index.ts as recipe registry
  - Each recipe exports an ExportRecipe object with appliesWhen function, targets, and merge strategy
  - Make nameGenerator optional (defaults to "stackfast-app")
  - _Requirements: R7_

- [x] 8.2 Implement recipe matcher and merger
  - Create recipe matching logic based on tool selections (calls appliesWhen for each recipe)
  - Implement deterministic recipe ordering: Frontend→Hosting→Database→ORM→Auth→Payments→Email→Storage→Styling
  - Implement merge strategy for package.json: deep merge with last-wins for conflicts, most restrictive for engines
  - Implement merge strategy for files: 'create' (skip if exists), 'append' (concatenate), 'patch' (throw error in MVP)
  - Implement merge strategy for .env.example: merge all variables, keep first comment for duplicates
  - Concatenate postInstallSteps in recipe order
  - Generate export metadata (recipeOrder, version, generatedAt)
  - _Requirements: R7_

- [x] 8.3 Implement file generators
  - Create package.json generator with dependency version policy (caret ranges by default)
  - Create .env.example generator
  - Create README.md generator with sections: Overview, Prerequisites, Install & Commands (ordered), Environment Variables, Caveats, Links to Documentation
  - Generate config files from templates (prisma/schema.prisma, next.config.ts, tailwind.config.js)
  - _Requirements: R7_

- [x] 8.4 Implement export log generation
  - Create export-log.json with applied recipes (id, version, files), skipped recipes with reasons
  - Include warnings from diagnostics to log
  - Add export-log.json to files array in export
  - _Requirements: R7_

- [x] 8.5 Create archive generator
  - Implement lazy-loaded ZIP generation using dynamic import: `const JSZip = (await import('jszip')).default`
  - Add TAR fallback for MVP (or keep TAR-only initially)
  - Handle export failure with missing recipe suggestions (list missing recipe keys, suggest nearest supported combination)
  - _Requirements: R7_

- [x] 8.6 Implement ExportDialog component
  - Create modal with export preview
  - Show export log and warnings
  - Add format selection (ZIP/TAR)
  - Implement download functionality
  - Add copyable text format option
  - _Requirements: R7_


- [x] 9. Testing Implementation
- [x] 9.1 Unit tests - Rules Engine
  - Test each rule type: mutualExclusiveCategory, hardConflict, requiresTool, synergy, capabilityCompat, categoryCoverage
  - Test score calculation with known inputs (base 50, caps: +40 bonus, -70 penalty)
  - Test capabilityCompat bonus cap at +12 per stack
  - Verify final score is clamped to [0, 100]
  - Verify diagnostics include ruleId and ruleVersion for provenance
  - _Requirements: R14_

- [x] 9.2 Unit tests - Suggestion Engine
  - Test each suggestion rule condition: Frontend→Database, Database→ORM, Next.js→Vercel, Next.js→Tailwind, Auth+Database→Payments
  - Test priority assignment (High/Medium/Low)
  - Test suggestion generation with various tool selections
  - Test safety guards for undefined properties (e.g., supports.dbs)
  - _Requirements: R14_

- [x] 9.3 Unit tests - Export Generator
  - Test recipe matching logic for supported stacks
  - Test deterministic recipe ordering (Frontend→Hosting→Database→ORM→Auth→Payments→Email→Storage→Styling)
  - Test package.json generation with caret version policy
  - Test README.md generation (Overview, Prerequisites, Install & Commands, Environment Variables, Caveats, Links to Documentation)
  - Verify export log accuracy (applied/skipped recipes, warnings)
  - _Requirements: R14_

- [x] 9.4 Snapshot tests - Export Outputs
  - Snapshot test package.json for Next.js + Prisma + Postgres stack
  - Snapshot test .env.example files
  - Snapshot test README.md with/without warnings
  - Snapshot test export-log.json
  - Verify deterministic output (same selections → same export)
  - _Requirements: R14_

- [x] 9.5 Integration tests - User Flows
  - Flow 1: Select tools → View diagnostics → Accept suggestion → Export
  - Flow 2: Try to violate cardinality → See prevention → Select valid tool
  - Flow 3: Select tool with requirement → See error → Click "Fix it" → Requirement satisfied
  - Flow 4: Export with warnings → See Caveats section in README and export-log.json
  - _Requirements: R14_

- [x] 9.6 Performance benchmarks
  - Benchmark rule evaluation time for 10, 20, 40 tools
  - Verify <50ms on typical laptop, <100ms on mid-range mobile
  - Benchmark export generation time
  - Compare Worker vs main-thread performance
  - _Requirements: R11, R14_

- [x] 9.7 Accessibility tests
  - Run axe-core for WCAG 2.1 AA compliance
  - Test keyboard navigation flow and focus management
  - Verify ARIA attributes and live regions (score updates, validation messages)
  - Manual checks with screen reader (e.g., NVDA/VoiceOver)
  - _Requirements: R11, R14_


- [x] 10. Polish and Deployment
- [x] 10.1 Add final UI polish
  - Implement loading states for async operations
  - Add error boundaries for graceful error handling
  - Implement toast notifications for user feedback
  - Add Clear all data button
  - Implement initial state: empty selection, required categories expanded, smart suggestions visible
  - Add "Select a frontend framework to get started" hint when no tools selected
  - _Requirements: R12_

- [x] 10.2 Implement data freshness features
  - Add Refresh catalog action
  - Display catalog version and last updated timestamp
  - Show staleness badges for pricing older than 90 days
  - _Requirements: R13_

- [x] 10.3 Configure build and deployment
  - Optimize Vite build configuration
  - Configure environment variables for production
  - Set up Vercel deployment configuration
  - Add CSP headers for security
  - _Requirements: R10_

- [x] 10.4 Create documentation
  - Write README.md with setup instructions
  - Document catalog update process
  - Create contribution guidelines for adding tools/recipes
  - Document testing procedures
  - _Requirements: All_


---

## Week-by-Week Implementation Guide

This section provides detailed day-by-day guidance for implementing StackFastPro, based on the comprehensive analysis in FORWARD_PLAN.md and IMPLEMENTATION_GAPS.md.

### 🔴 Week 1: Core Engine (Critical Path)

**Goal**: Implement the "brains" of the system - rules engine and scoring

**Success Criteria**:
- Rules engine evaluates all 6 rule types
- Score calculation produces correct results
- Worker communication works reliably
- Can select tools and see real-time score updates

#### Day 1: Rules Engine Foundation

**Morning Tasks**:
- [x] Read and understand all rule types in `public/catalog/v1/rules.json`
- [ ] Review rule type definitions in `src/types/rule.ts`
- [ ] Understand the 6 rule kinds: mutualExclusiveCategory, hardConflict, requiresTool, synergy, capabilityCompat, categoryCoverage

**Afternoon Tasks**:
- [ ] Implement `evaluateRules()` function in `src/engine/rules-engine.ts`
- [ ] Create rule type handlers (switch statement for each kind)
- [ ] Implement mutualExclusiveCategory handler (check cardinality violations)
- [ ] Implement hardConflict handler (detect tool conflicts)
- [ ] Implement re

quiresTool handler (validate dependencies)
- [ ] Implement synergy handler (identify positive combinations)
- [ ] Implement capabilityCompat handler (check runtime/DB/framework compatibility)
- [ ] Implement categoryCoverage handler (bonus for optional category usage)

**Testing**:
- [ ] Test with sample tool selections (Next.js + Postgres)
- [ ] Verify diagnostics are generated with correct weights
- [ ] Check that ruleId and ruleVersion are included

**Files Modified**: `src/engine/rules-engine.ts`

---

#### Day 2: Score Calculator

**Morning Tasks**:
- [ ] Create `src/engine/score-calculator.ts`
- [ ] Implement `calculateScore()` function
- [ ] Implement base score logic (starts at 50)
- [ ] Separate bonuses (weight > 0) and penalties (weight < 0)

**Afternoon Tasks**:
- [ ] Implement capabilityCompat cap logic (max +12 total)
- [ ] Implement total bonus cap (+40 max)
- [ ] Implement total penalty cap (-70 max)
- [ ] Implement final score clamping [0, 100]
- [ ] Create ScoreBreakdown object with reasons and weights

**Testing**:
- [ ] Test with known diagnostic inputs
- [ ] Verify capabilityCompat cap works correctly
- [ ] Verify score clamping to [0, 100]
- [ ] Test edge cases (all bonuses, all penalties, mixed)

**Files Created**: `src/engine/score-calculator.ts`
**Files Modified**: `src/engine/rules-engine.ts` (call calculateScore)

---

#### Day 3: Worker Integration

**Morning Tasks**:
- [ ] Create `src/engine/rules-engine.worker.ts`
- [ ] Implement Worker message handler (onmessage)
- [ ] Handle 'evaluate' message type
- [ ] Add performance timing with performance.now()
- [ ] Implement error handling in Worker

**Afternoon Tasks**:
- [ ] Create `makeRulesWorker()` function with request ID tracking
- [ ] Implement Map-based inflight request tracking
- [ ] Add timeout handling (1000ms)
- [ ] Implement Worker warm-up with requestIdleCallback fallback
- [ ] Guard Worker creation with SSR check

**Testing**:
- [ ] Test Worker communication with sample data
- [ ] Verify timeout handling works
- [ ] Test Worker warm-up on idle
- [ ] Verify SSR guard prevents Worker creation on server

**Files Created**: `src/engine/rules-engine.worker.ts`
**Files Modified**: `src/engine/rules-engine.ts` (add makeRulesWorker)

---

#### Day 4: State Management

**Morning Tasks**:
- [ ] Create `src/context/SelectionsContext.tsx`
- [ ] Implement SelectionsProvider with useState
- [ ] Implement selectTool() action (enforce cardinality)
- [ ] Implement deselectTool() action
- [ ] Implement clearAll() action

**Afternoon Tasks**:
- [ ] Add localStorage persistence (client-only)
- [ ] Implement load from localStorage on mount
- [ ] Implement save to localStorage on change
- [ ] Guard localStorage access with typeof window check
- [ ] Create useSelections() hook

**Testing**:
- [ ] Test tool selection updates state
- [ ] Test cardinality enforcement (can't select 2 frontends)
- [ ] Test localStorage persistence across page reloads
- [ ] Verify SSR safety (no localStorage access on server)

**Files Created**: `src/context/SelectionsContext.tsx`

---

#### Day 5: Basic UI Wiring

**Morning Tasks**:
- [ ] Create `src/context/EvaluationContext.tsx`
- [ ] Implement evaluation trigger on selection change
- [ ] Use useEffect with sequence token (NOT useMemo)
- [ ] Add debouncing (100ms)
- [ ] Call evaluateRulesWithFallback()

**Afternoon Tasks**:
- [ ] Wire `StackBuilder` component to contexts
- [ ] Connect `CategorySection` to SelectionsContext
- [ ] Display categories and tools
- [ ] Show selected tool in each category
- [ ] Add basic score display

**Testing**:
- [ ] Verify selecting a tool triggers evaluation
- [ ] Check score updates in real-time
- [ ] Test debouncing works (rapid selections)
- [ ] Verify sequence token prevents race conditions

**Files Created**: `src/context/EvaluationContext.tsx`
**Files Modified**: `src/components/StackBuilder.tsx`, `src/components/CategorySection.tsx`

---

### 🟠 Week 2: UI Integration (User Experience)

**Goal**: Make the UI fully interactive with real-time feedback

**Success Criteria**:
- All UI components wired to state
- Diagnostics display correctly
- Cardinality enforced at UI level
- Score breakdown shows bonuses/penalties
- Responsive on all devices

#### Day 1: Complete State Management

**Morning Tasks**:
- [ ] Implement `SuggestionsContext.tsx`
- [ ] Add suggestion generation logic
- [ ] Track accepted/dismissed suggestions
- [ ] Implement undo timer (5 seconds)

**Afternoon Tasks**:
- [ ] Implement `ExportContext.tsx`
- [ ] Track export state (idle, generating, ready, error)
- [ ] Store generated export data
- [ ] Add export error handling

**Testing**:
- [ ] Test suggestion generation on selection change
- [ ] Verify undo timer works
- [ ] Test export state transitions

**Files Created**: `src/context/SuggestionsContext.tsx`, `src/context/ExportContext.tsx`

---

#### Day 2: Wire UI Components (Part 1)

**Morning Tasks**:
- [ ] Complete `CategorySection` component
- [ ] Add collapsible behavior
- [ ] Show selected tool count when collapsed
- [ ] Display inline diagnostics

**Afternoon Tasks**:
- [ ] Complete `ToolSelector` component
- [ ] Implement radio buttons for single-selection
- [ ] Add tool metadata display
- [ ] Show pricing with lastVerified timestamp
- [ ] Add staleness badge (90+ days)

**Testing**:
- [ ] Test collapsible categories
- [ ] Verify radio button selection
- [ ] Check staleness badges appear correctly

**Files Modified**: `src/components/CategorySection.tsx`, `src/components/ToolSelector.tsx`

---

#### Day 3: Wire UI Components (Part 2)

**Morning Tasks**:
- [ ] Complete `CompatibilityScore` component
- [ ] Add score meter with color coding
- [ ] Implement expandable breakdown
- [ ] Show bonuses and penalties from diagnostics

**Afternoon Tasks**:
- [ ] Complete `DiagnosticList` component
- [ ] Display conflicts, synergies, requirements
- [ ] Add "Fix it" buttons for requirement errors
- [ ] Show rule provenance (ruleId, version)

**Testing**:
- [ ] Test score meter updates
- [ ] Verify breakdown shows correct bonuses/penalties
- [ ] Test "Fix it" button expands required category

**Files Modified**: `src/components/CompatibilityScore.tsx`, `src/components/DiagnosticList.tsx`

---

#### Day 4: Smart Suggestions UI

**Morning Tasks**:
- [ ] Complete `SmartSuggestion` component
- [ ] Add priority badges (High/Med/Low)
- [ ] Display suggestion reason
- [ ] Implement Accept/Dismiss buttons

**Afternoon Tasks**:
- [ ] Implement undo snackbar
- [ ] Add 5-second timeout
- [ ] Handle suggestion acceptance (expand category, pre-select tool)
- [ ] Add keyboard accessibility

**Testing**:
- [ ] Test suggestion cards appear contextually
- [ ] Verify accept button pre-selects tool
- [ ] Test undo snackbar appears and works
- [ ] Check keyboard navigation

**Files Modified**: `src/components/SmartSuggestion.tsx`

---

#### Day 5: Responsive Design & Polish

**Morning Tasks**:
- [ ] Implement responsive layouts
- [ ] Mobile: single column
- [ ] Tablet: adaptive layout
- [ ] Desktop: multi-column

**Afternoon Tasks**:
- [ ] Add loading states
- [ ] Implement error boundaries
- [ ] Add ARIA attributes
- [ ] Verify 44px minimum touch targets

**Testing**:
- [ ] Test on mobile device/emulator
- [ ] Test on tablet
- [ ] Test on desktop
- [ ] Run axe-core for accessibility

**Files Modified**: Multiple component files, `src/App.tsx`

---

### 🟡 Week 3: Complete Features (Full Journey)

**Goal**: End-to-end user journey from selection to export

**Success Criteria**:
- Suggestions appear contextually
- Accepting suggestion works
- Export generates all files correctly
- ZIP downloads successfully
- Complete user journey works

#### Day 1: Suggestion Engine Implementation

**Morning Tasks**:
- [ ] Create `src/data/suggestions.ts`
- [ ] Implement Frontend→Database rule (high priority)
- [ ] Implement Database→ORM rule (high priority, match DB type)
- [ ] Add safety checks for tool.supports?.dbs

**Afternoon Tasks**:
- [ ] Implement Next.js→Vercel rule (high priority)
- [ ] Implement Next.js→Tailwind rule (medium priority)
- [ ] Implement Auth+Database→Payments rule (medium priority)
- [ ] Create useSuggestions hook

**Testing**:
- [ ] Test each suggestion rule condition
- [ ] Verify priority assignment
- [ ] Test safety guards for undefined properties
- [ ] Verify suggestions generate correctly

**Files Created**: `src/data/suggestions.ts`, `src/hooks/useSuggestions.ts`

---

#### Day 2: Export Recipes (Part 1)

**Morning Tasks**:
- [ ] Create `src/data/recipes/nextjs-base.ts`
- [ ] Define appliesWhen function
- [ ] Define package.json targets (deps, devDeps, scripts)
- [ ] Define postInstallSteps

**Afternoon Tasks**:
- [ ] Create `src/data/recipes/nextjs-prisma-postgres.ts`
- [ ] Add Prisma dependencies
- [ ] Add Prisma schema file template
- [ ] Add database setup steps

**Testing**:
- [ ] Test appliesWhen logic
- [ ] Verify recipe structure is valid
- [ ] Check dependencies are correct

**Files Created**: `src/data/recipes/nextjs-base.ts`, `src/data/recipes/nextjs-prisma-postgres.ts`

---

#### Day 3: Export Recipes (Part 2) & Recipe Matcher

**Morning Tasks**:
- [ ] Create `src/data/recipes/nextjs-clerk.ts`
- [ ] Create `src/data/recipes/stripe-integration.ts`
- [ ] Create `src/data/recipes/index.ts` (registry)

**Afternoon Tasks**:
- [ ] Implement recipe matcher in `src/lib/recipe-matcher.ts`
- [ ] Implement deterministic ordering (Frontend→Hosting→Database→ORM→Auth→Payments→Email→Storage→Styling)
- [ ] Implement recipe merger logic
- [ ] Handle merge strategies (create, append, patch)

**Testing**:
- [ ] Test recipe matching for various stacks
- [ ] Verify deterministic ordering
- [ ] Test merge strategies

**Files Created**: `src/data/recipes/nextjs-clerk.ts`, `src/data/recipes/stripe-integration.ts`, `src/data/recipes/index.ts`, `src/lib/recipe-matcher.ts`

---

#### Day 4: File Generators

**Morning Tasks**:
- [ ] Implement package.json generator in `src/templates/package-json.ts`
- [ ] Add caret version policy (^14.2.0)
- [ ] Implement deep merge logic
- [ ] Handle engines (most restrictive)

**Afternoon Tasks**:
- [ ] Implement .env.example generator in `src/templates/env-example.ts`
- [ ] Implement README.md generator in `src/templates/readme.ts`
- [ ] Add sections: Overview, Prerequisites, Install & Commands, Environment Variables, Caveats, Links
- [ ] Implement export log generator

**Testing**:
- [ ] Test package.json generation
- [ ] Verify version policy (caret ranges)
- [ ] Test README sections
- [ ] Verify export log accuracy

**Files Created**: `src/templates/package-json.ts`, `src/templates/env-example.ts`, `src/templates/readme.ts`, `src/lib/export-log-generator.ts`

---

#### Day 5: Archive Generator & Export Dialog

**Morning Tasks**:
- [ ] Implement archive generator in `src/lib/archive-generator.ts`
- [ ] Add lazy-loaded JSZip: `const JSZip = (await import('jszip')).default`
- [ ] Implement ZIP file generation
- [ ] Handle download

**Afternoon Tasks**:
- [ ] Complete `ExportDialog` component
- [ ] Show export preview
- [ ] Display export log
- [ ] Add download button
- [ ] Handle export errors

**Testing**:
- [ ] Test ZIP generation
- [ ] Verify download works
- [ ] Test export dialog UI
- [ ] Test error handling

**Files Created**: `src/lib/archive-generator.ts`
**Files Modified**: `src/components/ExportDialog.tsx`

---

### 🟢 Week 4: Quality & Launch (Production Ready)

**Goal**: Production-ready application with comprehensive testing

**Success Criteria**:
- 80%+ code coverage
- All tests pass
- WCAG 2.1 AA compliant
- <50ms rule evaluation
- Zero critical bugs

#### Day 1: Unit Tests (Part 1)

**Morning Tasks**:
- [ ] Create `tests/unit/rules-engine.test.ts`
- [ ] Test mutualExclusiveCategory rule
- [ ] Test hardConflict rule
- [ ] Test requiresTool rule

**Afternoon Tasks**:
- [ ] Test synergy rule
- [ ] Test capabilityCompat rule
- [ ] Test categoryCoverage rule
- [ ] Test score calculation with known inputs

**Files Created**: `tests/unit/rules-engine.test.ts`

---

#### Day 2: Unit Tests (Part 2) & Integration Tests

**Morning Tasks**:
- [ ] Create `tests/unit/suggestion-engine.test.ts`
- [ ] Test all 5 suggestion rules
- [ ] Create `tests/unit/export-generator.test.ts`
- [ ] Test recipe matching and merging

**Afternoon Tasks**:
- [ ] Create `tests/integration/user-flows.test.tsx`
- [ ] Test complete user flow (select → diagnose → suggest → export)
- [ ] Test cardinality enforcement
- [ ] Test "Fix it" button functionality

**Files Created**: `tests/unit/suggestion-engine.test.ts`, `tests/unit/export-generator.test.ts`, `tests/integration/user-flows.test.tsx`

---

#### Day 3: Snapshot Tests & Accessibility

**Morning Tasks**:
- [ ] Create `tests/snapshots/package-json.test.ts`
- [ ] Snapshot test for Next.js + Prisma + Postgres
- [ ] Create `tests/snapshots/readme.test.ts`
- [ ] Create `tests/snapshots/export-log.test.ts`

**Afternoon Tasks**:
- [ ] Create `tests/accessibility/a11y.test.tsx`
- [ ] Run axe-core tests
- [ ] Test keyboard navigation
- [ ] Verify ARIA attributes
- [ ] Manual screen reader testing

**Files Created**: `tests/snapshots/*.test.ts`, `tests/accessibility/a11y.test.tsx`

---

#### Day 4: Performance & Final Polish

**Morning Tasks**:
- [ ] Create `tests/performance/benchmarks.test.ts`
- [ ] Benchmark rule evaluation (10, 20, 40 tools)
- [ ] Verify <50ms target on laptop
- [ ] Verify <100ms target on mobile

**Afternoon Tasks**:
- [ ] Add final UI polish
- [ ] Implement "Clear all data" button
- [ ] Add initial state hints
- [ ] Implement data freshness features
- [ ] Add "Refresh catalog" action

**Files Created**: `tests/performance/benchmarks.test.ts`
**Files Modified**: Various UI components

---

#### Day 5: Deployment & Documentation

**Morning Tasks**:
- [ ] Configure Vite build for production
- [ ] Set up environment variables
- [ ] Configure Vercel deployment
- [ ] Add CSP headers

**Afternoon Tasks**:
- [ ] Write comprehensive README.md
- [ ] Document catalog update process
- [ ] Create contribution guidelines
- [ ] Final QA testing
- [ ] 🚀 Deploy to production

**Files Created**: `README.md`, `CONTRIBUTING.md`, `vercel.json`

---

## Implementation Notes

### Critical Path Dependencies

```
Rules Engine → Score Calculator → State Management → UI Wiring → Export System
     ↓              ↓                   ↓                ↓             ↓
  BLOCKER        BLOCKER             HIGH             HIGH          HIGH
```

Without the rules engine and score calculator, nothing else works. These must be completed first.

### Parallel Work Opportunities

Once the core engine is complete (Week 1), these can be worked on in parallel:
- Suggestion engine (Week 3, Days 1-2)
- Export system (Week 3, Days 2-5)
- Testing (Week 4, Days 1-3)

### Risk Mitigation

1. **Rules Engine Complexity**: Start with simplest rule types, add complexity incrementally
2. **Export System Complexity**: Start with one recipe, test merge strategy before adding more
3. **Performance Issues**: Implement Worker from start, benchmark early
4. **Scope Creep**: Stick to MVP, defer nice-to-haves

### Success Metrics

**Functional Completeness**:
- User can select tools from all 10 categories
- Real-time compatibility validation works
- Smart suggestions appear contextually
- Export generates working project files
- All 14 requirements met

**Quality Metrics**:
- 80%+ code coverage
- <50ms rule evaluation (laptop)
- <100ms rule evaluation (mobile)
- WCAG 2.1 AA compliance
- Zero critical bugs

**User Experience**:
- Intuitive tool selection
- Clear error messages with "Fix it" actions
- Helpful suggestions with reasons
- Smooth export flow
- Responsive on all devices

---

## Next Steps

1. **Review this plan** with the team
2. **Set up development environment** (npm install, npm run dev)
3. **Start Week 1, Day 1** - Rules Engine Foundation
4. **Follow the day-by-day guide** for structured progress
5. **Test continuously** - don't wait until Week 4

**Remember**: The goal is working software, not perfect software. Get it working first, then refine.

**Let's build this! 🚀**
