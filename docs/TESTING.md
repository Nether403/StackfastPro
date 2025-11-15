# Testing Guide

This document describes the testing strategy and procedures for StackFast.

## Testing Philosophy

StackFast follows a pragmatic testing approach:
- **Unit tests** for business logic and utilities
- **Integration tests** for component interactions
- **Snapshot tests** for export outputs
- **Performance tests** for critical paths
- **Manual testing** for accessibility and UX

## Test Structure

```
tests/
├── unit/                    # Unit tests for isolated functions
│   ├── rules-engine.test.ts
│   ├── suggestion-engine.test.ts
│   └── export-generator.test.ts
├── integration/             # Integration tests for components
│   └── user-flows.test.tsx
├── snapshots/              # Snapshot tests for outputs
│   └── export-outputs.test.ts
└── performance/            # Performance benchmarks
    └── benchmarks.test.ts
```

## Running Tests

### All Tests

```bash
npm test
```

### Watch Mode

```bash
npm run test:watch
```

### Specific Test File

```bash
npm test -- rules-engine.test.ts
```

### With Coverage

```bash
npm test -- --coverage
```

### Performance Tests

```bash
npm test -- performance/benchmarks.test.ts
```

## Unit Tests

Unit tests focus on individual functions in isolation.

### Rules Engine Tests

Test file: `tests/unit/rules-engine.test.ts`

**What to test:**
- Each rule type evaluates correctly
- Score calculation is accurate
- Weight capping works (capability compat max +12)
- Score clamping to [0-100]
- Diagnostic generation
- Rule provenance (ruleId, ruleVersion)

**Example:**

```typescript
import { describe, it, expect } from 'vitest';
import { evaluateRules } from '@/engine/rules-engine';

describe('Rules Engine', () => {
  it('should calculate base score of 50 with no tools', () => {
    const result = evaluateRules([], []);
    expect(result.score).toBe(50);
  });

  it('should apply synergy bonuses', () => {
    const tools = [nextjs, vercel];
    const rules = [nextjsVercelSynergy]; // +8 weight
    const result = evaluateRules(tools, rules);
    expect(result.score).toBe(58); // 50 + 8
  });

  it('should cap capability compat bonuses at +12', () => {
    const tools = [nextjs, postgres, prisma, clerk];
    const rules = [/* many capability rules */];
    const result = evaluateRules(tools, rules);
    
    const capabilityBonuses = result.diagnostics
      .filter(d => d.category === 'capability')
      .reduce((sum, d) => sum + (d.weight ?? 0), 0);
    
    expect(capabilityBonuses).toBeLessThanOrEqual(12);
  });

  it('should clamp score to [0, 100]', () => {
    const tools = [/* many conflicting tools */];
    const rules = [/* many conflict rules */];
    const result = evaluateRules(tools, rules);
    
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
  });
});
```

### Suggestion Engine Tests

Test file: `tests/unit/suggestion-engine.test.ts`

**What to test:**
- Suggestions generate for correct conditions
- Priority levels are correct
- Suggestions include correct tool IDs
- No duplicate suggestions
- Suggestions respect dismissals

**Example:**

```typescript
describe('Suggestion Engine', () => {
  it('should suggest database when frontend selected', () => {
    const tools = [nextjs];
    const suggestions = generateSuggestions(tools, allTools);
    
    const dbSuggestion = suggestions.find(
      s => s.targetCategoryId === 'database'
    );
    
    expect(dbSuggestion).toBeDefined();
    expect(dbSuggestion?.priority).toBe('high');
  });

  it('should suggest ORM when database selected', () => {
    const tools = [nextjs, postgres];
    const suggestions = generateSuggestions(tools, allTools);
    
    const ormSuggestion = suggestions.find(
      s => s.targetCategoryId === 'orm'
    );
    
    expect(ormSuggestion).toBeDefined();
    expect(ormSuggestion?.suggestedToolId).toBe('prisma');
  });
});
```

### Export Generator Tests

Test file: `tests/unit/export-generator.test.ts`

**What to test:**
- Recipes apply in correct order
- Package.json merges correctly
- Environment variables merge correctly
- Files generate with correct content
- Post-install steps concatenate
- Warnings generate for conflicts
- Export metadata is complete

**Example:**

```typescript
describe('Export Generator', () => {
  it('should apply recipes in deterministic order', async () => {
    const tools = [nextjs, postgres, prisma, clerk];
    const result = await generateExport(tools, [], 'zip');
    
    expect(result.meta.recipeOrder).toEqual([
      'nextjs-base',
      'nextjs-prisma-postgres',
      'nextjs-clerk',
    ]);
  });

  it('should merge package.json dependencies', async () => {
    const tools = [nextjs, tailwind];
    const result = await generateExport(tools, [], 'zip');
    
    const packageJson = JSON.parse(
      result.files.find(f => f.path === 'package.json')!.content
    );
    
    expect(packageJson.dependencies).toHaveProperty('next');
    expect(packageJson.devDependencies).toHaveProperty('tailwindcss');
  });

  it('should generate .env.example with all variables', async () => {
    const tools = [nextjs, postgres, clerk];
    const result = await generateExport(tools, [], 'zip');
    
    const envExample = result.files.find(
      f => f.path === '.env.example'
    )!.content;
    
    expect(envExample).toContain('DATABASE_URL');
    expect(envExample).toContain('NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY');
  });
});
```

## Integration Tests

Integration tests verify component interactions and user flows.

Test file: `tests/integration/user-flows.test.tsx`

**What to test:**
- Complete user journeys
- Component interactions
- State management
- Context providers
- Error handling
- Accessibility

**Example:**

```typescript
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { App } from '@/App';

describe('User Flows', () => {
  it('should complete full stack selection flow', async () => {
    render(<App />);
    
    // Wait for catalog to load
    await waitFor(() => {
      expect(screen.queryByText('Loading StackFast')).not.toBeInTheDocument();
    });
    
    // Select frontend
    const nextjsRadio = screen.getByLabelText('Next.js');
    fireEvent.click(nextjsRadio);
    
    // Verify score updates
    await waitFor(() => {
      expect(screen.getByText(/Score:/)).toBeInTheDocument();
    });
    
    // Verify suggestion appears
    expect(screen.getByText(/Add a database/)).toBeInTheDocument();
    
    // Accept suggestion
    const acceptButton = screen.getByRole('button', { name: /Accept/ });
    fireEvent.click(acceptButton);
    
    // Verify database category expands
    expect(screen.getByText('PostgreSQL')).toBeInTheDocument();
    
    // Select database
    const postgresRadio = screen.getByLabelText('PostgreSQL');
    fireEvent.click(postgresRadio);
    
    // Verify export button appears
    expect(screen.getByText(/Export Stack/)).toBeInTheDocument();
  });

  it('should handle errors gracefully', async () => {
    // Mock catalog load failure
    vi.mock('@/lib/catalog-loader', () => ({
      loadCatalog: vi.fn().mockRejectedValue(new Error('Network error')),
    }));
    
    render(<App />);
    
    await waitFor(() => {
      expect(screen.getByText(/Failed to Load Catalog/)).toBeInTheDocument();
    });
    
    // Verify retry button exists
    expect(screen.getByRole('button', { name: /Retry/ })).toBeInTheDocument();
  });
});
```

## Snapshot Tests

Snapshot tests ensure export outputs remain consistent.

Test file: `tests/snapshots/export-outputs.test.ts`

**What to test:**
- Package.json structure
- README.md format
- Config file templates
- Export log format

**Example:**

```typescript
describe('Export Snapshots', () => {
  it('should generate consistent package.json for Next.js + Prisma', async () => {
    const tools = [nextjs, postgres, prisma];
    const result = await generateExport(tools, [], 'zip');
    
    const packageJson = result.files.find(f => f.path === 'package.json');
    expect(JSON.parse(packageJson!.content)).toMatchSnapshot();
  });

  it('should generate consistent README for full stack', async () => {
    const tools = [nextjs, vercel, postgres, prisma, clerk, stripe];
    const result = await generateExport(tools, [], 'zip');
    
    const readme = result.files.find(f => f.path === 'README.md');
    expect(readme!.content).toMatchSnapshot();
  });
});
```

## Performance Tests

Performance tests ensure critical operations meet targets.

Test file: `tests/performance/benchmarks.test.ts`

**Targets:**
- Rule evaluation: <50ms (laptop), <100ms (mobile)
- Export generation: <200ms
- UI updates: <16ms (60fps)

**Example:**

```typescript
describe('Performance Benchmarks', () => {
  it('should evaluate rules in <50ms', () => {
    const tools = [/* 10 tools */];
    const rules = [/* 30 rules */];
    
    const start = performance.now();
    evaluateRules(tools, rules);
    const duration = performance.now() - start;
    
    expect(duration).toBeLessThan(50);
  });

  it('should generate export in <200ms', async () => {
    const tools = [/* 8 tools */];
    
    const start = performance.now();
    await generateExport(tools, [], 'zip');
    const duration = performance.now() - start;
    
    expect(duration).toBeLessThan(200);
  });
});
```

## Manual Testing

### Accessibility Testing

**Keyboard Navigation:**
1. Tab through all interactive elements
2. Verify focus indicators are visible
3. Test Enter/Space on buttons
4. Test Escape to close dialogs
5. Verify no keyboard traps

**Screen Reader Testing:**
1. Test with NVDA (Windows)
2. Test with JAWS (Windows)
3. Test with VoiceOver (macOS)
4. Verify ARIA labels are correct
5. Verify live regions announce updates

**Visual Testing:**
1. Test at 200% zoom
2. Test in high contrast mode
3. Test with reduced motion
4. Verify color contrast ratios
5. Test on mobile devices

### Browser Testing

Test in:
- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)
- Mobile Safari (iOS)
- Chrome Mobile (Android)

### Device Testing

Test on:
- Desktop (1920x1080)
- Laptop (1366x768)
- Tablet (768x1024)
- Mobile (375x667)

## Test Data

### Mock Tools

```typescript
const nextjs: Tool = {
  id: 'nextjs',
  name: 'Next.js',
  categoryId: 'frontend',
  description: 'React framework',
  languages: ['javascript', 'typescript'],
  supports: {
    runtime: ['node', 'bun'],
    dbs: [],
    frameworks: [],
  },
  integrations: ['vercel', 'prisma'],
  hosted: false,
  selfHostable: true,
  pricing: {
    model: 'free',
    lastVerified: '2024-01-01',
  },
  docsUrl: 'https://nextjs.org/docs',
};
```

### Mock Rules

```typescript
const nextjsVercelSynergy: Rule = {
  id: 'nextjs-vercel-synergy',
  version: '1.0.0',
  kind: 'synergy',
  toolA: 'nextjs',
  toolB: 'vercel',
  reason: 'Vercel is built by the Next.js team',
  weight: 8,
};
```

## Continuous Integration

### GitHub Actions

```yaml
name: Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run type-check
      - run: npm test
      - run: npm run lint
```

## Coverage Goals

- **Overall**: >80%
- **Business Logic**: >90%
- **UI Components**: >70%
- **Utilities**: >95%

## Debugging Tests

### View Test Output

```bash
npm test -- --reporter=verbose
```

### Debug Specific Test

```bash
npm test -- --reporter=verbose rules-engine.test.ts
```

### Debug in VS Code

Add to `.vscode/launch.json`:

```json
{
  "type": "node",
  "request": "launch",
  "name": "Debug Tests",
  "runtimeExecutable": "npm",
  "runtimeArgs": ["test", "--", "--run"],
  "console": "integratedTerminal"
}
```

## Common Issues

### Tests Timeout

Increase timeout:
```typescript
it('slow test', async () => {
  // ...
}, 10000); // 10 second timeout
```

### Flaky Tests

Use `waitFor` for async operations:
```typescript
await waitFor(() => {
  expect(screen.getByText('Loaded')).toBeInTheDocument();
});
```

### Mock Not Working

Ensure mock is before import:
```typescript
vi.mock('@/lib/catalog-loader');
import { loadCatalog } from '@/lib/catalog-loader';
```

## Best Practices

1. **Test behavior, not implementation**
2. **Use descriptive test names**
3. **Keep tests focused and small**
4. **Avoid test interdependencies**
5. **Mock external dependencies**
6. **Test edge cases and errors**
7. **Use factories for test data**
8. **Clean up after tests**

## Resources

- [Vitest Documentation](https://vitest.dev/)
- [React Testing Library](https://testing-library.com/react)
- [Testing Best Practices](https://kentcdodds.com/blog/common-mistakes-with-react-testing-library)
- [Accessibility Testing](https://www.w3.org/WAI/test-evaluate/)
