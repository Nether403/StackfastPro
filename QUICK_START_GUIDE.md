# StackFastPro Quick Start Guide

**Goal**: Get from current state to working MVP in 4 weeks  
**Approach**: Incremental implementation with continuous testing

---

## 🎯 Today's Action Items

### 1. Review & Understand (30 minutes)
- [x] Read `FORWARD_PLAN.md` - Overall strategy
- [x] Read `IMPLEMENTATION_GAPS.md` - Detailed gaps
- [x] Read `.kiro/specs/stackfast-full-stack-builder/requirements.md` - What to build
- [x] Read `.kiro/specs/stackfast-full-stack-builder/design.md` - How to build it
- [x] Read `.kiro/steering/stackfast-standards.md` - Coding standards

### 2. Set Up Development Environment (15 minutes)
```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Open in browser
# http://localhost:5173

# In another terminal, run type checking
npm run type-check

# Run tests (will fail initially, that's expected)
npm test
```

### 3. Verify Current State (15 minutes)
- [x] App loads without errors
- [x] Can see placeholder UI
- [x] No console errors
- [x] TypeScript compiles without errors

---

## 📋 Week 1: Core Engine Implementation

### Day 1: Rules Engine Foundation

#### Morning: Understand the Rules
```bash
# Read the rules data
cat public/catalog/v1/rules.json | jq '.'

# Read the rule types
cat src/types/rule.ts
```

**Task**: Understand each rule type
- `mutualExclusiveCategory` - Only one tool per category
- `hardConflict` - Two tools can't coexist
- `requiresTool` - Tool A needs Tool B
- `synergy` - Tools work well together (+bonus)
- `capabilityCompat` - Runtime/DB/framework compatibility (+bonus)
- `categoryCoverage` - Bonus for using optional categories

#### Afternoon: Implement Rule Evaluator

**File**: `src/engine/rules-engine.ts`

```typescript
// Start with this structure
import { Tool, Rule, Diagnostic, EvaluationResult } from '@/types';

export function evaluateRules(
  selections: Tool[],
  rules: Rule[]
): EvaluationResult {
  const diagnostics: Diagnostic[] = [];
  
  // Process each rule type
  for (const rule of rules) {
    switch (rule.kind) {
      case 'mutualExclusiveCategory':
        // Check if multiple tools from same category
        break;
      case 'hardConflict':
        // Check if both conflicting tools are selected
        break;
      case 'requiresTool':
        // Check if required tool is missing
        break;
      case 'synergy':
        // Check if both synergy tools are selected
        break;
      case 'capabilityCompat':
        // Check runtime/DB/framework compatibility
        break;
      case 'categoryCoverage':
        // Check if optional category is used
        break;
    }
  }
  
  // Calculate score
  const breakdown = calculateScore(diagnostics);
  
  return {
    score: breakdown.total,
    breakdown,
    diagnostics,
    evaluationTimeMs: 0 // Add timing later
  };
}
```

**Test it**:
```typescript
// In browser console or test file
const selections = [
  { id: 'nextjs', categoryId: 'frontend', /* ... */ },
  { id: 'postgres', categoryId: 'database', /* ... */ }
];

const result = evaluateRules(selections, rules);
console.log(result);
```

---

### Day 2: Score Calculator

**File**: `src/engine/score-calculator.ts`

```typescript
import { Diagnostic, ScoreBreakdown } from '@/types';

export function calculateScore(diagnostics: Diagnostic[]): ScoreBreakdown {
  const base = 50;
  
  // Separate bonuses and penalties
  const bonuses = diagnostics.filter(d => (d.weight ?? 0) > 0);
  const penalties = diagnostics.filter(d => (d.weight ?? 0) < 0);
  
  // Cap capabilityCompat bonuses at +12
  const capabilityBonuses = bonuses.filter(d => 
    d.ruleId?.includes('capabilityCompat')
  );
  const capabilitySum = Math.min(
    capabilityBonuses.reduce((sum, d) => sum + (d.weight ?? 0), 0),
    12
  );
  
  // Sum other bonuses
  const otherBonuses = bonuses.filter(d => 
    !d.ruleId?.includes('capabilityCompat')
  );
  const otherSum = otherBonuses.reduce((sum, d) => sum + (d.weight ?? 0), 0);
  
  // Cap total bonuses at +40
  const totalBonuses = Math.min(capabilitySum + otherSum, 40);
  
  // Cap total penalties at -70
  const totalPenalties = Math.max(
    penalties.reduce((sum, d) => sum + (d.weight ?? 0), 0),
    -70
  );
  
  // Calculate final score, clamped to [0, 100]
  const total = Math.max(0, Math.min(100, base + totalBonuses + totalPenalties));
  
  return {
    base,
    bonuses: bonuses.map(d => ({ reason: d.message, weight: d.weight! })),
    penalties: penalties.map(d => ({ reason: d.message, weight: d.weight! })),
    total
  };
}
```

**Test it**:
```typescript
const diagnostics = [
  { message: 'Next.js + Vercel synergy', weight: 12, /* ... */ },
  { message: 'Missing database', weight: -10, /* ... */ }
];

const breakdown = calculateScore(diagnostics);
console.log(breakdown); // Should show base: 50, total: 52
```

---

### Day 3: Worker Integration

**File**: `src/engine/rules-engine.worker.ts`

```typescript
import { evaluateRules } from './rules-engine';
import { WorkerReq, WorkerRes } from '@/types';

// Handle messages from main thread
self.onmessage = (e: MessageEvent<WorkerReq>) => {
  const { id, type, payload } = e.data;
  
  if (type === 'evaluate') {
    try {
      const startTime = performance.now();
      const result = evaluateRules(payload.selections, payload.rules);
      const evaluationTimeMs = performance.now() - startTime;
      
      const response: WorkerRes = {
        id,
        ok: true,
        result: { ...result, evaluationTimeMs }
      };
      
      self.postMessage(response);
    } catch (error) {
      const response: WorkerRes = {
        id,
        ok: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
      
      self.postMessage(response);
    }
  }
};
```

**Test it**:
```typescript
// In main thread
const worker = new Worker(
  new URL('./rules-engine.worker.ts', import.meta.url),
  { type: 'module' }
);

worker.postMessage({
  id: 1,
  type: 'evaluate',
  payload: { selections, rules }
});

worker.onmessage = (e) => {
  console.log('Worker result:', e.data);
};
```

---

### Day 4: State Management

**File**: `src/context/SelectionsContext.tsx`

```typescript
import { createContext, useContext, useState, useCallback } from 'react';
import { Tool, CategoryId } from '@/types';

interface SelectionsContextValue {
  selectedTools: Tool[];
  selectTool: (tool: Tool) => void;
  deselectTool: (categoryId: CategoryId) => void;
  clearAll: () => void;
}

const SelectionsContext = createContext<SelectionsContextValue | null>(null);

export function SelectionsProvider({ children }: { children: React.ReactNode }) {
  const [selectedTools, setSelectedTools] = useState<Tool[]>([]);
  
  const selectTool = useCallback((tool: Tool) => {
    setSelectedTools(prev => {
      // Remove any existing tool from same category
      const filtered = prev.filter(t => t.categoryId !== tool.categoryId);
      return [...filtered, tool];
    });
  }, []);
  
  const deselectTool = useCallback((categoryId: CategoryId) => {
    setSelectedTools(prev => prev.filter(t => t.categoryId !== categoryId));
  }, []);
  
  const clearAll = useCallback(() => {
    setSelectedTools([]);
  }, []);
  
  return (
    <SelectionsContext.Provider value={{ selectedTools, selectTool, deselectTool, clearAll }}>
      {children}
    </SelectionsContext.Provider>
  );
}

export function useSelections() {
  const context = useContext(SelectionsContext);
  if (!context) throw new Error('useSelections must be used within SelectionsProvider');
  return context;
}
```

---

### Day 5: UI Wiring

**File**: `src/components/StackBuilder.tsx`

```typescript
import { SelectionsProvider } from '@/context/SelectionsContext';
import { EvaluationProvider } from '@/context/EvaluationContext';
import { CategorySection } from './CategorySection';
import { CompatibilityScore } from './CompatibilityScore';

export function StackBuilder() {
  return (
    <SelectionsProvider>
      <EvaluationProvider>
        <div className="container mx-auto p-8">
          <h1 className="text-4xl font-bold mb-8">StackFast Builder</h1>
          
          <CompatibilityScore />
          
          <div className="space-y-4 mt-8">
            {categories.map(category => (
              <CategorySection key={category.id} category={category} />
            ))}
          </div>
        </div>
      </EvaluationProvider>
    </SelectionsProvider>
  );
}
```

**File**: `src/components/CategorySection.tsx`

```typescript
import { useSelections } from '@/context/SelectionsContext';
import { ToolSelector } from './ToolSelector';

export function CategorySection({ category }: { category: Category }) {
  const { selectedTools } = useSelections();
  const selectedTool = selectedTools.find(t => t.categoryId === category.id);
  
  return (
    <div className="border rounded-lg p-4">
      <h2 className="text-2xl font-semibold mb-4">{category.name}</h2>
      <p className="text-muted-foreground mb-4">{category.description}</p>
      
      <ToolSelector
        category={category}
        tools={toolsForCategory(category.id)}
        selectedTool={selectedTool}
      />
    </div>
  );
}
```

---

## 🧪 Testing Strategy

### After Each Day
```bash
# Run type check
npm run type-check

# Run tests
npm test

# Manual testing in browser
npm run dev
```

### End of Week 1 Checklist
- [x] Rules engine evaluates all rule types
- [x] Score calculator produces correct scores
- [x] Worker communication works
- [x] State management tracks selections
- [x] UI displays categories and tools
- [x] Selecting a tool updates state
- [x] Score updates when tools are selected

---

## 📊 Progress Tracking

### Week 1 Goals
- [x] Day 1: Rules engine foundation
- [x] Day 2: Score calculator
- [x] Day 3: Worker integration
- [x] Day 4: State management
- [x] Day 5: UI wiring

### Week 2 Goals
- [ ] Complete UI components
- [ ] Wire diagnostics display
- [ ] Add collapsible categories
- [ ] Implement cardinality enforcement

### Week 3 Goals
- [ ] Implement suggestion engine
- [ ] Create export recipes
- [ ] Implement export generation
- [ ] Wire export dialog

### Week 4 Goals
- [ ] Write tests
- [ ] Add polish (loading states, errors)
- [ ] Accessibility testing
- [ ] Final QA

---

## 🆘 Troubleshooting

### Issue: Worker not loading
**Solution**: Check Vite config has `worker: { format: 'es' }`

### Issue: Type errors
**Solution**: Run `npm run type-check` and fix one at a time

### Issue: State not updating
**Solution**: Check React DevTools, verify context providers are wrapping components

### Issue: Rules not evaluating
**Solution**: Add console.logs in evaluateRules() to debug

---

## 📚 Key Resources

### Documentation
- [Requirements](.kiro/specs/stackfast-full-stack-builder/requirements.md)
- [Design](.kiro/specs/stackfast-full-stack-builder/design.md)
- [Tasks](.kiro/specs/stackfast-full-stack-builder/tasks.md)
- [Standards](.kiro/steering/stackfast-standards.md)

### Data Files
- [Categories](public/catalog/v1/categories.json)
- [Tools](public/catalog/v1/tools.json)
- [Rules](public/catalog/v1/rules.json)

### Type Definitions
- [Tool](src/types/tool.ts)
- [Rule](src/types/rule.ts)
- [Diagnostic](src/types/diagnostic.ts)

---

## 🎉 Success Metrics

### End of Week 1
- Rules engine works
- Score calculation works
- Can select tools
- Score updates in real-time

### End of Week 2
- Full UI functional
- Diagnostics display
- Cardinality enforced

### End of Week 3
- Suggestions work
- Export generates files

### End of Week 4
- Tests pass
- Accessible
- Production ready

---

## 💡 Tips

1. **Start small**: Implement one rule type at a time
2. **Test frequently**: After each function, test it
3. **Use console.log**: Debug with logs before writing tests
4. **Read the specs**: When stuck, refer to requirements/design docs
5. **Ask for help**: If blocked for >30 minutes, ask for guidance

---

## 🚀 Let's Build!

Start with Day 1, Morning task: Read the rules data and understand each rule type. Then implement the rule evaluator one rule type at a time.

**Remember**: The goal is working software, not perfect software. Get it working first, then refine.

Good luck! 🎯
