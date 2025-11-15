# Implementation Plan

This implementation plan breaks down the StackFast Full-Stack Builder into discrete, actionable coding tasks. Each task builds incrementally on previous work and references specific requirements from the requirements document.

## Task Overview

The implementation follows this sequence:
1. Project setup and core infrastructure
2. Data models and type definitions
3. Catalog system and data loading
4. Rules engine (Worker + fallback)
5. UI components and state management
6. Suggestion engine
7. Export system
8. Testing
9. Polish and deployment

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

