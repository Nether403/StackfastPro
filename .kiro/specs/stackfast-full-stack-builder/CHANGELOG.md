# Spec Changelog

## 2024-11-15 - Post-Review Updates

### Key Decisions Made

1. **Recipes & Suggestions: TypeScript, not JSON**
   - Recipes live in `src/data/recipes/*.ts` as TypeScript modules
   - Suggestions live in `src/data/suggestions.ts` as TypeScript module
   - Both use function-based logic (`appliesWhen`, `condition`, `generate`)
   - Rationale: Simpler for MVP, more flexible, no need for declarative DSL

2. **Recipe Merge Strategy Defined**
   - **package.json**: Deep merge, last-wins for conflicts, most restrictive for engines
   - **Files**: Apply in recipe order with merge strategies (create/append/patch)
   - **.env.example**: Merge all variables, keep first comment for duplicates
   - **postInstallSteps**: Concatenate in recipe order
   - **Conflicts**: Log warning but continue

3. **Diagnostics → Score Breakdown Mapping Clarified**
   - Bonuses = diagnostics where `weight > 0`
   - Penalties = diagnostics where `weight < 0`
   - Breakdown UI groups and displays filtered diagnostics

4. **Worker Warm-up Fallback Added**
   - Use `requestIdleCallback` with Safari fallback: `setTimeout(cb, 1)`
   - Prevents runtime errors on unsupported browsers

5. **Tool List Tightened in Task 3.1**
   - Explicitly lists 3-5 tools per category
   - Matches the 10 canonical categories from requirements
   - Total: 30+ tools across all categories

6. **Initial State Defined**
   - Empty selection (no pre-selected tools)
   - Required categories expanded, optional collapsed
   - Smart suggestions visible with "Select a frontend framework" hint
   - Score shows base 50 with guidance message

7. **Out of Scope for MVP Explicitly Stated**
   - Global undo/redo (only suggestion undo)
   - Keyboard shortcuts (beyond accessibility)
   - Dark mode (light mode only)
   - Internationalization (English only)
   - Stack presets

### Files Updated

- `.kiro/specs/stackfast-full-stack-builder/design.md`
  - Added recipe merge strategy section
  - Clarified diagnostics → score breakdown mapping
  - Added Worker warm-up fallback
  - Updated file structure (recipes/*.ts, suggestions.ts)
  - Added "Initial State & UX Decisions" section
  - Added "Out of Scope for MVP" section

- `.kiro/specs/stackfast-full-stack-builder/tasks.md`
  - Task 3.1: Tightened tool list to match categories
  - Task 4.2: Added Worker warm-up fallback
  - Task 7.1: Changed to TypeScript-based suggestions
  - Task 8.1: Changed to TypeScript-based recipes
  - Task 8.2: Added detailed merge strategy implementation
  - Task 10.1: Added initial state implementation

- `.kiro/steering/stackfast-standards.md`
  - Added "Recipes are TypeScript Modules" section
  - Added "Recipe Merge Strategy" section
  - Added "Score Breakdown Mapping" to Diagnostic Model
  - Added "Initial State & Out of Scope" section
  - Updated "Common Pitfalls" with Worker warm-up fallback

### Rationale

These changes address the main gaps identified in the spec review:
1. Removes the JSON vs TypeScript ambiguity for recipes/suggestions
2. Defines clear merge strategies to prevent conflicts
3. Clarifies how diagnostics map to score breakdown
4. Adds browser compatibility safeguards
5. Provides clear guidance on initial state and scope boundaries

The spec is now ready for implementation with all major decisions documented.
