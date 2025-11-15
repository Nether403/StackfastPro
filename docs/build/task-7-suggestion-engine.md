# Task 7: Suggestion Engine

**Completed**: 2024-11-15
**Duration**: ~30 minutes

## What Was Built

- Created `src/data/suggestions.ts` with 5 baseline TypeScript-based suggestion rules
- Implemented `useSuggestions` hook for managing suggestion state and actions
- Added suggestion generation logic with priority assignment (high/medium/low)
- Implemented suggestion acceptance with category expansion and tool pre-selection
- Added suggestion dismissal with undo capability

## Key Decisions

**TypeScript-based Rules (MVP)**
- Suggestion rules are implemented as TypeScript functions rather than JSON
- Each rule has a `condition` function and a `generate` function
- This provides flexibility for complex logic while maintaining type safety
- Future: May migrate to declarative JSON DSL post-MVP

**Safety Checks**
- Added `Array.isArray(t.supports?.dbs)` checks before accessing tool capabilities
- Wrapped rule evaluation in try-catch to prevent one failing rule from breaking all suggestions
- Check for duplicate tool selections before accepting suggestions

**Synchronous Generation**
- Suggestion generation uses `useMemo` (synchronous) rather than async operations
- This is appropriate since suggestion logic is fast and doesn't require Worker processing
- Suggestions update automatically when selections change

**Undo Support**
- Both `acceptSuggestion` and `dismissSuggestion` return an object with `undo` function
- This enables the 5-second undo snackbar feature required by the spec
- Undo is implemented by removing the suggestion ID from the dismissed set

## Baseline Suggestion Rules

1. **Frontend → Database** (high priority)
   - Triggers when frontend is selected but no database
   - Suggests Postgres as default
   - Reason: "Most web applications need data storage"

2. **Database → ORM** (high priority)
   - Triggers when database is selected but no ORM
   - Matches ORM to database type (e.g., Prisma for Postgres)
   - Reason: "You need an ORM to work with [database name]"

3. **Next.js → Vercel** (high priority)
   - Triggers when Next.js is selected but no hosting
   - Suggests Vercel
   - Reason: "First-class adapter and build pipeline"

4. **Next.js → Tailwind** (medium priority)
   - Triggers when Next.js is selected but no styling
   - Suggests Tailwind CSS
   - Reason: "Next.js works great with Tailwind CSS"

5. **Auth + Database → Payments** (medium priority)
   - Triggers when both auth and database are selected but no payments
   - Suggests expanding payments category
   - Reason: "Most apps with user accounts monetize through payments"

## Testing

No automated tests written yet (testing tasks come later in task 9).

Manual verification:
- TypeScript compilation passes with no errors
- All diagnostics resolved (removed unused parameters)
- Hook exports correctly from index file

## Related Files

**Created:**
- `src/data/suggestions.ts` - Suggestion rules and generation logic
- `src/hooks/useSuggestions.ts` - React hook for suggestion management
- `docs/build/task-7-suggestion-engine.md` - This document

**Modified:**
- `src/hooks/index.ts` - Added useSuggestions export

## Integration Notes

The suggestion engine integrates with:
- **SelectionsContext**: Reads current tool selections
- **SuggestionsContext**: Manages suggestion state and dismissals
- **StackBuilder**: Will use the hook to display suggestions and handle acceptance
- **CategorySection**: Will receive expand callbacks from suggestion acceptance

Next steps (Task 8 - Export System) will implement the recipe-based export functionality.
