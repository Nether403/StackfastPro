# StackFastPro Quick Reference Card

**One-page cheat sheet for daily development**

---

## 📍 Current Status

**Week**: ___  
**Day**: ___  
**Date**: _________

**Today's Milestone**: ___________________________

---

## 🎯 Today's Goals

### Morning
- [ ] ___________________________
- [ ] ___________________________
- [ ] ___________________________

### Afternoon
- [ ] ___________________________
- [ ] ___________________________
- [ ] ___________________________

---

## 📁 Key Files for Today

### Files to Create
```
[List files you'll create today]
```

### Files to Modify
```
[List files you'll modify today]
```

### Files to Reference
```
[List files you'll need to read]
```

---

## 🧪 Testing Commands

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage

# Type checking
npm run type-check

# Lint
npm run lint

# Build
npm run build

# Dev server
npm run dev
```

---

## 🗺️ Week-by-Week Roadmap

### Week 1: Core Engine (CRITICAL) 🔴
**Goal**: Rules engine + scoring working  
**Success**: User can select tools and see real-time score

- Day 1: Rules Engine Foundation
- Day 2: Score Calculator
- Day 3: Worker Integration
- Day 4: State Management
- Day 5: Basic UI Wiring

**Milestone 1**: Engine Works ✅

---

### Week 2: UI Integration 🟠
**Goal**: Fully interactive UI  
**Success**: Complete UI with real-time validation

- Day 1: Complete State Management
- Day 2: Wire UI Components (Part 1)
- Day 3: Wire UI Components (Part 2)
- Day 4: Smart Suggestions UI
- Day 5: Responsive Design & Polish

**Milestone 2**: UI Functional ✅

---

### Week 3: Complete Features 🟡
**Goal**: End-to-end user journey  
**Success**: Select → validate → suggest → export

- Day 1: Suggestion Engine
- Day 2: Export Recipes (Part 1)
- Day 3: Export Recipes (Part 2)
- Day 4: File Generators
- Day 5: Archive Generator & Export Dialog

**Milestone 3**: Full Journey ✅

---

### Week 4: Quality & Launch 🟢
**Goal**: Production-ready  
**Success**: Deployed with 80% coverage, WCAG AA

- Day 1: Unit Tests (Part 1)
- Day 2: Unit Tests (Part 2) & Integration
- Day 3: Snapshot Tests & Accessibility
- Day 4: Performance & Final Polish
- Day 5: Deployment & Documentation

**Milestone 4**: Production Ready ✅

---

## 📂 Project Structure

```
stackfast-full-stack-builder/
├── src/
│   ├── components/        # React UI components
│   ├── engine/           # Rules engine, suggestion, export
│   ├── data/             # Recipes, suggestions (TS modules)
│   ├── templates/        # Export templates
│   ├── context/          # React Context providers
│   ├── hooks/            # Custom React hooks
│   ├── lib/              # Utility functions
│   └── types/            # TypeScript types
├── tests/
│   ├── unit/             # Unit tests
│   ├── integration/      # Integration tests
│   ├── snapshots/        # Snapshot tests
│   └── performance/      # Performance benchmarks
├── public/
│   └── catalog/v1/       # Static data (tools, rules, etc.)
└── package.json
```

---

## 🔑 Canonical Category IDs

**ALWAYS use these exact IDs**:

```typescript
'frontend'   // exactly-one
'runtime'    // exactly-one
'hosting'    // exactly-one
'database'   // at-most-one
'orm'        // at-most-one
'auth'       // zero-or-one
'payments'   // zero-or-one
'email'      // zero-or-one
'storage'    // zero-or-one
'styling'    // zero-or-one
```

---

## 🎨 Key Design Patterns

### Worker Communication
```typescript
// ALWAYS use request ID pattern
type WorkerReq = { id: number; type: string; payload: any };
type WorkerRes = { id: number; ok: boolean; result?: any; error?: string };

// Track inflight with Map
const inflight = new Map<number, (res: WorkerRes) => void>();
```

### Async React State
```typescript
// NEVER use useMemo for async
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
}
```

---

## 📊 Scoring Algorithm

```
Base: 50
Max Bonus: +40
Max Penalty: -70
CapabilityCompat Cap: +12 per stack
Final Range: [0, 100]

Score = clamp(50 + bonuses + penalties, 0, 100)
```

---

## 🚨 Common Pitfalls to Avoid

### ❌ DON'T
- Use `any` type
- Hardcode tool-specific logic
- Put functions in Diagnostic
- Use `useMemo` for async operations
- Overwrite `worker.onmessage` directly
- Create Workers during SSR
- Mix up category IDs (e.g., `db` vs `database`)

### ✅ DO
- Use Zod for validation
- Keep rules in JSON
- Use sequence tokens for async state
- Guard Worker creation
- Use canonical category IDs
- Check `Array.isArray(tool.supports?.dbs)` before accessing
- Sum `Diagnostic.weight` for scoring

---

## 📚 Quick Links

### Spec Files
- **Requirements**: `.kiro/specs/stackfast-full-stack-builder/requirements.md`
- **Design**: `.kiro/specs/stackfast-full-stack-builder/design.md`
- **Tasks**: `.kiro/specs/stackfast-full-stack-builder/tasks.md`
- **Standards**: `.kiro/steering/stackfast-standards.md`

### Planning Docs
- **Forward Plan**: `FORWARD_PLAN.md`
- **Implementation Gaps**: `IMPLEMENTATION_GAPS.md`
- **Quick Start Guide**: `QUICK_START_GUIDE.md`
- **Lessons Learned**: `LESSONS_LEARNED.md`

### Tracking
- **Progress**: `PROGRESS.md` (update daily!)
- **Navigation**: `NAVIGATION_GUIDE.md`

---

## 🎯 Success Metrics

### Functional
- [ ] User can select tools from all 10 categories
- [ ] Real-time compatibility validation works
- [ ] Smart suggestions appear contextually
- [ ] Export generates working project files
- [ ] All 14 requirements met

### Quality
- [ ] 80%+ code coverage
- [ ] <50ms rule evaluation (laptop)
- [ ] <100ms rule evaluation (mobile)
- [ ] WCAG 2.1 AA compliance
- [ ] Zero critical bugs

### UX
- [ ] Intuitive tool selection
- [ ] Clear error messages with "Fix it" actions
- [ ] Helpful suggestions with reasons
- [ ] Smooth export flow
- [ ] Responsive on all devices

---

## 🔄 Daily Workflow

### Every Morning
1. Open `PROGRESS.md`
2. Find current day
3. Read morning tasks
4. Update "Today's Goals" in this file
5. Start implementing

### Every Afternoon
1. Complete morning tasks
2. Read afternoon tasks
3. Continue implementing

### Every Evening
1. Run tests: `npm test`
2. Check types: `npm run type-check`
3. Check off completed tasks in `PROGRESS.md`
4. Commit code
5. Review next day's tasks

---

## 🆘 When Stuck

### Implementation Questions
→ `IMPLEMENTATION_GAPS.md` (code examples)

### Process Questions
→ `QUICK_START_GUIDE.md` (step-by-step)

### Architecture Questions
→ `design.md` (architecture)

### Requirement Questions
→ `requirements.md` (what to build)

---

## 💡 Today's Reminders

```
[Add daily reminders or important notes here]

Example:
- Remember to test Worker fallback
- Don't forget to add ARIA attributes
- Check localStorage SSR guard
```

---

## 📝 Quick Notes

```
[Space for quick notes during the day]
```

---

**Print this page and keep it at your desk! 📄**

**Update daily with current week/day and today's goals! ✏️**
