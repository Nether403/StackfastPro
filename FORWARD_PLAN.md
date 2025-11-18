# StackFastPro Forward Plan

**Date**: November 16, 2025  
**Status**: Post-Codebase Review Analysis  
**Goal**: Complete StackFastPro implementation based on spec requirements

---

## Executive Summary

Based on the comprehensive codebase review and comparison with the abandoned StackFast-101, we have:

### ✅ **What's Working**
- **Solid Architecture**: Client-side only, data-driven, type-safe foundation
- **Complete Data Layer**: All catalog files (tools, categories, rules) exist and are well-structured
- **Core Infrastructure**: All major modules scaffolded (components, engine, hooks, contexts)
- **Type System**: Comprehensive TypeScript types with Zod validation
- **Modern Stack**: Vite + React 18 + TypeScript + Tailwind + shadcn/ui

### ❌ **Critical Gaps** (From Review)
1. **Rules Engine**: Types exist, but evaluation logic NOT implemented
2. **Score Calculator**: Formula defined, but NO actual calculation code
3. **Suggestion Engine**: Skeleton only, NO suggestion generation logic
4. **Export System**: Recipe types defined, but NO actual recipes or export generation
5. **UI Components**: Scaffolded but NOT wired to state/logic
6. **State Management**: Context providers exist but are empty shells

### 🎯 **Why StackFast-101 Was Abandoned**
- Over-engineered with full backend (Node/Express/PostgreSQL)
- Feature creep (Dashboard, Analytics, Matrix, Blueprint AI, etc.)
- Synchronization issues between frontend and backend
- Incomplete features (Add Tool dialog, Edit functionality)
- API bugs and data completeness issues
- Maintenance burden too high

### 🚀 **StackFastPro Advantages**
- **Simpler**: No backend, no database, no API layer
- **Focused**: Core stack builder only, no feature bloat
- **Maintainable**: Data-driven rules, recipe-based exports
- **Performant**: Web Workers, localStorage caching
- **Accessible**: WCAG 2.1 AA compliance from the start

---

## Implementation Status by Task

### ✅ Completed Tasks (1-3)
- [x] **Task 1**: Project setup, Vite, Tailwind, shadcn/ui configured
- [x] **Task 2**: All type definitions created (Tool, Category, Rule, Recipe, Diagnostic)
- [x] **Task 3**: Catalog data files created (categories.json, tools.json, rules.json, manifest.json)

### 🟡 Partially Complete Tasks (4-10)
- [~] **Task 4**: Rules Engine - Types exist, logic NOT implemented
- [~] **Task 5**: State Management - Contexts scaffolded, NOT populated
- [~] **Task 6**: UI Components - Files exist, NOT wired to state
- [~] **Task 7**: Suggestion Engine - Structure only, NO logic
- [~] **Task 8**: Export System - Types defined, NO recipes or generators
- [~] **Task 9**: Testing - Setup exists, NO tests written
- [~] **Task 10**: Polish - Minimal, needs completion

---

## Priority Action Plan

### 🔴 **Phase 1: Core Engine (Week 1)**
**Goal**: Make the rules engine functional

#### 1.1 Rules Engine Implementation
**Files**: `src/engine/rules-engine.ts`, `src/engine/rules-engine.worker.ts`

**Tasks**:
- [ ] Implement `evaluateRules()` function that processes all rule types
- [ ] Implement rule type handlers:
  - [ ] `mutualExclusiveCategory` - Check cardinality violations
  - [ ] `hardConflict` - Detect tool conflicts
  - [ ] `requiresTool` - Validate dependencies
  - [ ] `synergy` - Identify positive combinations
  - [ ] `capabilityCompat` - Check runtime/DB/framework compatibility
  - [ ] `categoryCoverage` - Bonus for optional category usage
- [ ] Generate `Diagnostic` objects with `weight`, `ruleId`, `ruleVersion`
- [ ] Implement `calculateScore()` with formula:
  - Base: 50
  - Bonuses: Sum of positive weights (max +40)
  - Penalties: Sum of negative weights (max -70)
  - Cap `capabilityCompat` bonuses at +12 total
  - Clamp final score to [0, 100]
- [ ] Test with sample tool selections
- [ ] Verify Worker communication works

**Acceptance Criteria**:
- Rules engine can evaluate 40 tools in <50ms
- Score calculation matches spec formula
- Diagnostics include proper provenance (ruleId, version)
- Worker fallback works when Worker unavailable

---

### 🟠 **Phase 2: State & UI Integration (Week 2)**
**Goal**: Wire up the UI to display real data

#### 2.1 State Management
**Files**: `src/context/*.tsx`, `src/hooks/*.ts`

**Tasks**:
- [ ] Implement `SelectionsContext`:
  - [ ] Track selected tools per category
  - [ ] Enforce cardinality at selection time
  - [ ] Persist to localStorage (client-only)
  - [ ] Provide `selectTool()`, `deselectTool()`, `clearAll()` actions
- [ ] Implement `EvaluationContext`:
  - [ ] Call rules engine when selections change
  - [ ] Store evaluation result (score, diagnostics, breakdown)
  - [ ] Use sequence token to prevent race conditions
  - [ ] Debounce evaluation (100ms)
- [ ] Implement `SuggestionsContext`:
  - [ ] Generate suggestions based on selections
  - [ ] Track accepted/dismissed suggestions
  - [ ] Provide undo for 5 seconds after acceptance
- [ ] Implement `ExportContext`:
  - [ ] Track export state (idle, generating, ready, error)
  - [ ] Store generated export data

**Acceptance Criteria**:
- Selecting a tool triggers rule evaluation
- Score updates in real-time
- Diagnostics appear immediately
- State persists across page reloads

#### 2.2 UI Component Wiring
**Files**: `src/components/*.tsx`

**Tasks**:
- [ ] Wire `StackBuilder` to all contexts
- [ ] Connect `CategorySection` to selections state
- [ ] Implement tool selection with radio buttons (exactly-one/at-most-one)
- [ ] Display diagnostics in `DiagnosticList`
- [ ] Show score in `CompatibilityScore` with breakdown
- [ ] Render suggestions in `SmartSuggestion` cards
- [ ] Add collapsible behavior to optional categories
- [ ] Implement "Fix it" buttons for requirement errors

**Acceptance Criteria**:
- User can select tools from each category
- Cardinality is enforced (can't select 2 frontends)
- Score updates when tools are selected
- Diagnostics show conflicts/synergies
- Suggestions appear contextually

---

### 🟡 **Phase 3: Suggestions & Export (Week 3)**
**Goal**: Complete the user journey from selection to export

#### 3.1 Suggestion Engine
**Files**: `src/data/suggestions.ts`, `src/hooks/useSuggestions.ts`

**Tasks**:
- [ ] Implement 5 baseline suggestion rules:
  1. Frontend → Database (high priority)
  2. Database → ORM (high priority, match DB type)
  3. Next.js → Vercel (high priority)
  4. Next.js → Tailwind (medium priority)
  5. Auth + Database → Payments (medium priority)
- [ ] Add safety checks for `tool.supports?.dbs` (check `Array.isArray()` first)
- [ ] Generate `Suggestion` objects with priority, reason, CTA
- [ ] Implement suggestion acceptance logic
- [ ] Implement undo snackbar (5 second timeout)

**Acceptance Criteria**:
- Selecting Next.js suggests Vercel
- Selecting Postgres suggests Prisma
- Accepting suggestion pre-selects tool
- Undo button appears for 5 seconds

#### 3.2 Export System
**Files**: `src/data/recipes/*.ts`, `src/lib/*.ts`, `src/templates/*.ts`

**Tasks**:
- [ ] Create export recipes:
  - [ ] `nextjs-base.ts` - Base Next.js configuration
  - [ ] `nextjs-prisma-postgres.ts` - Next.js + Prisma + Postgres
  - [ ] `nextjs-clerk.ts` - Next.js + Clerk auth
  - [ ] `stripe-integration.ts` - Stripe payments
  - [ ] `index.ts` - Recipe registry
- [ ] Implement recipe matcher:
  - [ ] Call `appliesWhen()` for each recipe
  - [ ] Apply recipes in deterministic order (Frontend→Hosting→Database→ORM→Auth→Payments→Email→Storage→Styling)
- [ ] Implement recipe merger:
  - [ ] Deep merge `package.json` (last-wins for conflicts)
  - [ ] Merge `.env.example` (keep first comment for duplicates)
  - [ ] Concatenate `postInstallSteps` in order
  - [ ] Apply file merge strategies (create/append/patch)
- [ ] Implement file generators:
  - [ ] `package-json.ts` - Generate with caret ranges (^14.2.0)
  - [ ] `env-example.ts` - Generate with all env vars
  - [ ] `readme.ts` - Generate with sections (Overview, Prerequisites, Install & Commands, Environment Variables, Caveats, Links)
- [ ] Implement export log generator:
  - [ ] List applied recipes (id, version, files)
  - [ ] List skipped recipes with reasons
  - [ ] Include warnings from diagnostics
- [ ] Implement archive generator:
  - [ ] Lazy-load JSZip: `const JSZip = (await import('jszip')).default`
  - [ ] Generate ZIP file with all files
  - [ ] Handle download
- [ ] Wire `ExportDialog` to export generator

**Acceptance Criteria**:
- Selecting Next.js + Prisma + Postgres generates correct package.json
- README includes ordered install steps
- .env.example includes all required variables
- Export log shows applied recipes
- ZIP file downloads successfully

---

### 🟢 **Phase 4: Testing & Polish (Week 4)**
**Goal**: Ensure quality and completeness

#### 4.1 Testing
**Files**: `tests/**/*.test.ts`, `tests/**/*.test.tsx`

**Tasks**:
- [ ] Unit tests - Rules Engine:
  - [ ] Test each rule type independently
  - [ ] Test score calculation with known inputs
  - [ ] Test capabilityCompat cap at +12
  - [ ] Test score clamping to [0, 100]
- [ ] Unit tests - Suggestion Engine:
  - [ ] Test each suggestion rule condition
  - [ ] Test priority assignment
  - [ ] Test suggestion generation
- [ ] Unit tests - Export Generator:
  - [ ] Test recipe matching
  - [ ] Test package.json generation
  - [ ] Test README generation
  - [ ] Test export log accuracy
- [ ] Snapshot tests:
  - [ ] package.json for common stacks
  - [ ] .env.example files
  - [ ] README.md with/without warnings
  - [ ] export-log.json
- [ ] Integration tests:
  - [ ] Complete user flow (select → diagnose → suggest → export)
  - [ ] Cardinality enforcement
  - [ ] "Fix it" button functionality
  - [ ] Export with warnings
- [ ] Performance benchmarks:
  - [ ] Rule evaluation time (10, 20, 40 tools)
  - [ ] Export generation time
  - [ ] Worker vs main-thread comparison
- [ ] Accessibility tests:
  - [ ] Run axe-core
  - [ ] Test keyboard navigation
  - [ ] Test screen reader announcements
  - [ ] Verify ARIA attributes

**Acceptance Criteria**:
- 80%+ code coverage for core engine logic
- All integration tests pass
- Performance targets met (<50ms rule evaluation)
- WCAG 2.1 AA compliance verified

#### 4.2 Polish
**Files**: Various UI components

**Tasks**:
- [ ] Add loading states for async operations
- [ ] Implement error boundaries
- [ ] Add toast notifications
- [ ] Implement "Clear all data" button
- [ ] Add initial state:
  - [ ] Empty selection
  - [ ] Required categories expanded
  - [ ] Optional categories collapsed
  - [ ] "Select a frontend framework to get started" hint
- [ ] Add data freshness features:
  - [ ] "Refresh catalog" action
  - [ ] Display catalog version and last updated
  - [ ] Show staleness badges (90+ days)
- [ ] Responsive design:
  - [ ] Mobile layout (single column)
  - [ ] Tablet layout (adaptive)
  - [ ] Desktop layout (multi-column)
  - [ ] 44px minimum touch targets

**Acceptance Criteria**:
- App handles errors gracefully
- Loading states provide feedback
- Initial state matches spec
- Responsive on all device sizes

---

## Risk Mitigation

### Risk 1: Rules Engine Complexity
**Mitigation**:
- Start with simplest rule types (mutualExclusiveCategory, hardConflict)
- Add complexity incrementally (synergy, capabilityCompat)
- Test each rule type in isolation before integration

### Risk 2: Export System Complexity
**Mitigation**:
- Start with single recipe (nextjs-base.ts)
- Test merge strategy with 2 recipes before adding more
- Use snapshot tests to catch regressions

### Risk 3: Performance Issues
**Mitigation**:
- Implement Worker from the start
- Add performance logging in dev mode
- Benchmark early and often
- Optimize only if targets not met

### Risk 4: Scope Creep
**Mitigation**:
- Stick to MVP scope (no dark mode, no presets, no undo/redo)
- Defer nice-to-haves to post-MVP
- Focus on core user journey: select → validate → export

---

## Success Metrics

### Functional Completeness
- [ ] User can select tools from all 10 categories
- [ ] Real-time compatibility validation works
- [ ] Smart suggestions appear contextually
- [ ] Export generates working project files
- [ ] All 14 requirements from spec are met

### Quality Metrics
- [ ] 80%+ code coverage
- [ ] <50ms rule evaluation (laptop)
- [ ] <100ms rule evaluation (mobile)
- [ ] WCAG 2.1 AA compliance
- [ ] Zero critical accessibility issues

### User Experience
- [ ] Intuitive tool selection
- [ ] Clear error messages with "Fix it" actions
- [ ] Helpful suggestions with reasons
- [ ] Smooth export flow
- [ ] Responsive on all devices

---

## Timeline Estimate

| Phase | Duration | Deliverable |
|-------|----------|-------------|
| Phase 1: Core Engine | 1 week | Working rules engine with scoring |
| Phase 2: State & UI | 1 week | Interactive UI with real-time validation |
| Phase 3: Suggestions & Export | 1 week | Complete user journey |
| Phase 4: Testing & Polish | 1 week | Production-ready app |
| **Total** | **4 weeks** | **StackFastPro MVP** |

---

## Next Steps

### Immediate Actions (Today)
1. ✅ Review this forward plan
2. ⬜ Prioritize Phase 1 tasks
3. ⬜ Set up development environment
4. ⬜ Start implementing rules engine

### This Week
- Complete Phase 1 (Core Engine)
- Begin Phase 2 (State & UI Integration)

### This Month
- Complete all 4 phases
- Deploy MVP to production
- Gather user feedback

---

## Lessons from StackFast-101

### ✅ What to Keep
- Data-driven approach (tools, categories, rules as data)
- Type safety with TypeScript
- Modern UI with Radix/Tailwind
- Focus on compatibility validation

### ❌ What to Avoid
- Backend complexity (no server, no database)
- Feature creep (no dashboard, analytics, matrix, AI)
- Over-engineering (keep it simple)
- Incomplete features (finish what we start)

### 🎯 What to Improve
- **Simplicity**: Client-side only, static data
- **Focus**: Core stack builder, nothing else
- **Completeness**: Finish all features before adding new ones
- **Maintainability**: Data-driven rules, recipe-based exports
- **Performance**: Web Workers, localStorage caching

---

## Conclusion

StackFastPro has a **solid foundation** but needs **focused execution** to complete the implementation. The architecture is sound, the data layer is complete, and the types are well-defined. The main work ahead is:

1. **Implement the rules engine** (evaluation logic + scoring)
2. **Wire up the UI** (connect components to state)
3. **Build the export system** (recipes + generators)
4. **Test thoroughly** (unit, integration, accessibility)

By following this plan and learning from StackFast-101's mistakes, we can deliver a **focused, maintainable, and user-friendly** stack builder in 4 weeks.

**Let's build it! 🚀**
