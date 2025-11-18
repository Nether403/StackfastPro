# Task: Understanding Rule Types in rules.json

**Completed**: Day 1, Week 1
**Status**: ✅ Complete

## Overview

Successfully read and analyzed all rule types defined in `public/catalog/v1/rules.json`. The catalog contains **61 rules** across **6 distinct rule types** that govern tool compatibility, requirements, and scoring in the StackFast application.

## Rule Type Summary

### 1. **mutualExclusiveCategory** (10 rules)
**Purpose**: Enforces cardinality constraints - only one tool can be selected per category

**Structure**:
```typescript
{
  kind: 'mutualExclusiveCategory',
  categoryId: CategoryId,
  severity: 'error'
}
```

**Categories Covered**: All 10 categories
- frontend, runtime, hosting, database, orm, auth, payments, email, storage, styling

**Key Insight**: These rules are validated in tests and may surface diagnostics for telemetry, but the UI prevents conflicts at selection time (per requirements).

---

### 2. **synergy** (8 rules)
**Purpose**: Identifies tools that work exceptionally well together, providing positive score bonuses

**Structure**:
```typescript
{
  kind: 'synergy',
  toolA: ToolId,
  toolB: ToolId,
  reason: string,
  weight: number  // positive bonus
}
```

**Examples**:
- `nextjs + vercel`: +12 weight (highest synergy)
- `nextjs + clerk`: +6 weight
- `nextjs + tailwind`: +4 weight
- `remix + fly`: +8 weight
- `prisma + postgres`: +4 weight

**Weight Range**: +4 to +12

---

### 3. **capabilityCompat** (13 rules)
**Purpose**: Validates runtime, adapter, or database compatibility between tools

**Structure**:
```typescript
{
  kind: 'capabilityCompat',
  toolA: ToolId,
  toolB: ToolId,
  reason: string,
  weight: number  // positive bonus, max +8 per rule
}
```

**Examples**:
- Framework + Runtime: `nextjs + node` (+8), `remix + bun` (+6)
- ORM + Database: `prisma + postgres` (+6), `mongoose + mongodb` (+8)

**Weight Range**: +6 to +8
**Critical Cap**: Total capabilityCompat bonuses capped at +12 per stack (per requirements)

---

### 4. **requiresTool** (6 rules)
**Purpose**: Enforces dependencies - certain tools require other tools to function

**Structure**:
```typescript
{
  kind: 'requiresTool',
  tool: ToolId,
  requiresAnyOf: ToolId[],
  reason: string,
  severity: 'error' | 'warn'
}
```

**Examples**:
- `prisma` requires `['postgres', 'mysql']`
- `mongoose` requires `['mongodb']`
- `nextauth` requires `['nextjs']`
- `uploadthing` requires `['nextjs']`

**All current rules have severity: 'error'**

---

### 5. **hardConflict** (5 rules)
**Purpose**: Identifies tools that are fundamentally incompatible and cannot coexist

**Structure**:
```typescript
{
  kind: 'hardConflict',
  toolA: ToolId,
  toolB: ToolId,
  reason: string,
  weight: number  // negative penalty
}
```

**Examples**:
- `mongoose + prisma`: -30 (incompatible database types)
- `mongodb + postgres`: -40 (cannot use both)
- `mongodb + mysql`: -40

**Weight Range**: -30 to -40 (heavy penalties)

---

### 6. **categoryCoverage** (10 rules)
**Purpose**: Provides bonuses for selecting tools from each category

**Structure**:
```typescript
{
  kind: 'categoryCoverage',
  categoryId: CategoryId,
  weight: number  // positive bonus
}
```

**Weight Distribution**:
- Required categories (frontend, runtime, hosting): +5 each
- Database/ORM: +3 each
- Optional features (auth, payments, email, storage, styling): +2 each

**Total Possible**: +31 if all categories selected

---

## Scoring Impact Analysis

### Positive Bonuses (Max +40 total)
1. **Synergy rules**: +4 to +12 per rule
2. **CapabilityCompat rules**: +6 to +8 per rule (capped at +12 total)
3. **CategoryCoverage rules**: +2 to +5 per category

### Negative Penalties (Max -70 total)
1. **HardConflict rules**: -30 to -40 per conflict

### Base Score
- Starts at **50** (neutral)
- Final range: **[0, 100]** (clamped)

---

## Key Observations

### 1. **Rule Distribution**
- Cardinality enforcement: 10 rules (16%)
- Positive interactions: 21 rules (34%) - synergy + capabilityCompat
- Negative interactions: 5 rules (8%)
- Requirements: 6 rules (10%)
- Coverage bonuses: 10 rules (16%)
- **Total: 61 rules**

### 2. **Tool-Specific Patterns**
- **Next.js** has the most rules (8 rules involving it)
- **MongoDB/Mongoose** ecosystem has strong conflict rules
- **PostgreSQL** has broad ORM compatibility

### 3. **Weight Strategy**
- Synergy weights are higher (+12 max) to reward proven integrations
- CapabilityCompat weights are moderate (+6-8) but capped at +12 total
- Conflicts have severe penalties (-30 to -40) to strongly discourage
- Coverage bonuses prioritize required categories (+5) over optional (+2)

### 4. **Validation Ready**
All rules include:
- Unique `id` for tracking
- `version` for provenance (all currently "1.0.0")
- `reason` strings for user-facing explanations (except mutualExclusiveCategory)

---

## Implementation Implications

### For Rules Engine (Next Task)
1. Must handle 6 distinct rule types with different evaluation logic
2. Must track rule provenance (id, version) in diagnostics
3. Must enforce capabilityCompat cap at +12 per stack
4. Must clamp final score to [0, 100]
5. Must sum Diagnostic.weight for scoring (not diagnostic types)

### For UI
1. MutualExclusiveCategory: Prevent at selection time, may show inline message
2. RequiresTool: Show "Fix it" button that expands required category
3. HardConflict: Display error with reason
4. Synergy: Display positive indicator with reason
5. All rules: Include in score breakdown with weights

### For Testing
1. Test each rule type independently
2. Verify capabilityCompat cap works correctly
3. Test score clamping edge cases
4. Verify rule provenance in diagnostics

---

## Next Steps

With this understanding, I'm ready to implement the rules engine evaluation logic in the next task. The engine will need to:

1. Load and parse these 61 rules
2. Evaluate each rule type against current tool selections
3. Generate diagnostics with weights, ruleId, and ruleVersion
4. Calculate scores by summing diagnostic weights
5. Apply caps and clamps per the scoring algorithm

---

## Files Analyzed
- `public/catalog/v1/rules.json` (61 rules)
- `src/types/rule.ts` (TypeScript interfaces and Zod schemas)
