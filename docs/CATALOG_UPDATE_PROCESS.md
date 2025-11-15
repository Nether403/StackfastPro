# Catalog Update Process

This document describes how to update the StackFast tool catalog with new tools, rules, and recipes.

## Overview

The catalog consists of:
- **Tools**: Tool metadata and capabilities (`public/catalog/v1/tools.json`)
- **Categories**: Category definitions (`public/catalog/v1/categories.json`)
- **Rules**: Compatibility rules (`public/catalog/v1/rules.json`)
- **Manifest**: Version and metadata (`public/catalog/v1/manifest.json`)
- **Recipes**: Export recipes (`src/data/recipes/*.ts`)

## Update Workflow

### 1. Plan Your Changes

Before making changes:
- Identify which tools to add/update
- Research tool compatibility and integrations
- Check pricing and documentation URLs
- Plan compatibility rules
- Design export recipe

### 2. Update Tools

Edit `public/catalog/v1/tools.json`:

```json
{
  "id": "supabase",
  "name": "Supabase",
  "categoryId": "database",
  "description": "Open source Firebase alternative with PostgreSQL",
  "languages": ["javascript", "typescript"],
  "supports": {
    "runtime": ["node", "bun", "deno"],
    "dbs": ["postgresql"],
    "frameworks": ["nextjs", "remix", "astro", "sveltekit"]
  },
  "integrations": ["prisma", "drizzle"],
  "hosted": true,
  "selfHostable": true,
  "pricing": {
    "model": "free-tier",
    "note": "Free up to 500MB database, 2GB bandwidth",
    "url": "https://supabase.com/pricing",
    "lastVerified": "2024-01-15"
  },
  "docsUrl": "https://supabase.com/docs"
}
```

**Validation Checklist:**
- [ ] `id` is unique and kebab-case
- [ ] `categoryId` matches canonical category ID
- [ ] `description` is 1-2 sentences
- [ ] `languages` includes at least one language
- [ ] `supports` has relevant compatibility info
- [ ] `integrations` lists tool IDs (not names)
- [ ] `pricing.lastVerified` is ISO date string
- [ ] `docsUrl` is valid and accessible

### 3. Add Compatibility Rules

Edit `public/catalog/v1/rules.json`:

```json
{
  "id": "supabase-nextjs-synergy",
  "version": "1.0.0",
  "kind": "synergy",
  "toolA": "supabase",
  "toolB": "nextjs",
  "reason": "Supabase provides official Next.js integration with SSR support",
  "weight": 8
}
```

**Rule Types and Weights:**

| Type | Weight Range | Purpose |
|------|--------------|---------|
| `conflict` | -15 to -5 | Tools that don't work together |
| `synergy` | +3 to +10 | Tools with great integration |
| `requirement` | 0 | Tool A requires Tool B |
| `capabilityCompat` | +2 to +5 | Capability-based compatibility |
| `categoryCoverage` | +5 to +10 | Bonus for filling categories |

**Weight Guidelines:**
- **Strong conflict** (-15): Completely incompatible
- **Moderate conflict** (-10): Requires workarounds
- **Weak conflict** (-5): Minor issues
- **Weak synergy** (+3): Basic compatibility
- **Moderate synergy** (+5): Good integration
- **Strong synergy** (+8-10): First-class integration

**Rule Validation:**
- [ ] `id` is unique and descriptive
- [ ] `version` follows semver
- [ ] `kind` is valid rule type
- [ ] `toolA` and `toolB` exist in tools.json
- [ ] `reason` explains why (user-facing)
- [ ] `weight` is appropriate for rule type

### 4. Create Export Recipe

Create `src/data/recipes/supabase.ts`:

```typescript
import type { ExportRecipe } from '@/types';

export const supabaseRecipe: ExportRecipe = {
  id: 'supabase',
  version: '1.0.0',
  appliesWhen: (tools) => tools.some(t => t.id === 'supabase'),
  targets: {
    packageJson: {
      deps: {
        '@supabase/supabase-js': '^2.39.0',
      },
      devDeps: {},
      scripts: {},
    },
    files: [
      {
        path: 'lib/supabase.ts',
        templateId: 'supabase-client',
        mergeStrategy: 'create',
      },
    ],
    env: {
      example: {
        NEXT_PUBLIC_SUPABASE_URL: 'https://your-project.supabase.co',
        NEXT_PUBLIC_SUPABASE_ANON_KEY: 'your-anon-key',
      },
    },
    postInstallSteps: [
      'Create a Supabase project at https://supabase.com',
      'Copy your project URL and anon key to .env',
      'Run database migrations if needed',
    ],
  },
  conflicts: [], // Optional: conflicting recipe IDs
};
```

**Recipe Validation:**
- [ ] `id` matches tool ID
- [ ] `version` follows semver
- [ ] `appliesWhen` correctly identifies tool
- [ ] `deps` use caret ranges (^)
- [ ] `env.example` has placeholder values
- [ ] `postInstallSteps` are clear and actionable
- [ ] `conflicts` lists incompatible recipes

### 5. Create Config Template (if needed)

Create `src/templates/config-files/supabase-client.ts`:

```typescript
import type { Tool } from '@/types';

export function generateSupabaseClient(tools: Tool[]): string {
  return `import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
`;
}
```

Register in `src/templates/config-files/index.ts`:

```typescript
import { generateSupabaseClient } from './supabase-client';

export const configTemplates: Record<string, (tools: Tool[]) => string> = {
  // ... existing templates
  'supabase-client': generateSupabaseClient,
};
```

### 6. Register Recipe

Add to `src/data/recipes/index.ts`:

```typescript
import { supabaseRecipe } from './supabase';

export const recipes: ExportRecipe[] = [
  // ... existing recipes in order
  supabaseRecipe,
];
```

**Recipe Order (Deterministic):**
1. Frontend (Next.js, Remix, etc.)
2. Hosting (Vercel, Netlify, etc.)
3. Database (PostgreSQL, MongoDB, etc.)
4. ORM (Prisma, Drizzle, etc.)
5. Auth (Clerk, Auth.js, etc.)
6. Payments (Stripe, etc.)
7. Email (Resend, etc.)
8. Storage (Cloudinary, etc.)
9. Styling (Tailwind, etc.)

### 7. Update Manifest

Edit `public/catalog/v1/manifest.json`:

```json
{
  "version": "1.2.0",
  "updatedAt": "2024-01-15T12:00:00Z",
  "files": {
    "categories": "/catalog/v1/categories.json",
    "tools": "/catalog/v1/tools.json",
    "rules": "/catalog/v1/rules.json"
  },
  "etag": "abc123def456"
}
```

**Version Bumping:**
- **Major** (2.0.0): Breaking changes to catalog structure
- **Minor** (1.2.0): New tools or categories
- **Patch** (1.1.1): Bug fixes or rule updates

**Generate New ETag:**
```bash
# Generate hash of catalog files
cat public/catalog/v1/*.json | sha256sum | cut -d' ' -f1
```

### 8. Validate Changes

Run validation checks:

```bash
# Type check
npm run type-check

# Run tests
npm test

# Test in browser
npm run dev
```

**Manual Testing:**
1. Clear browser cache and localStorage
2. Reload the app
3. Select your new tool
4. Verify compatibility rules work
5. Check smart suggestions
6. Export and verify files
7. Check console for errors

### 9. Test Export Output

```bash
# Generate export with your tool
# Download and extract ZIP
# Verify files:
# - package.json has correct dependencies
# - .env.example has correct variables
# - Config files are generated correctly
# - README.md includes setup instructions
# - No syntax errors in generated code
```

### 10. Document Changes

Update `CHANGELOG.md`:

```markdown
## [1.2.0] - 2024-01-15

### Added
- Supabase database support
- Supabase + Next.js synergy rule
- Supabase export recipe with client setup

### Changed
- Updated PostgreSQL compatibility rules

### Fixed
- Fixed pricing staleness calculation
```

## Pricing Updates

Pricing information should be verified every 90 days. Tools with stale pricing show a warning badge.

### Update Pricing

1. Visit tool's pricing page
2. Update `pricing` object in tools.json:
```json
{
  "pricing": {
    "model": "free-tier",
    "note": "Updated pricing info",
    "url": "https://example.com/pricing",
    "lastVerified": "2024-01-15"
  }
}
```
3. Update manifest version (patch bump)
4. Commit with message: `chore: update [tool] pricing`

### Bulk Pricing Update

```bash
# Find tools with stale pricing (>90 days)
node scripts/find-stale-pricing.js

# Update all stale pricing
node scripts/update-pricing.js
```

## Rule Updates

### Adding New Rules

1. Identify tool combinations that need rules
2. Determine rule type and weight
3. Add to rules.json
4. Update manifest (patch bump)
5. Test in browser

### Updating Existing Rules

1. Find rule by ID in rules.json
2. Update weight or reason
3. Increment rule version
4. Update manifest (patch bump)
5. Test affected tool combinations

### Deprecating Rules

1. Remove rule from rules.json
2. Update manifest (minor bump)
3. Document in CHANGELOG
4. Test to ensure no broken references

## Category Updates

### Adding New Category

1. Update `public/catalog/v1/categories.json`:
```json
{
  "id": "monitoring",
  "name": "Monitoring",
  "description": "Application monitoring and error tracking",
  "order": 11,
  "required": false,
  "cardinality": "zero-or-one"
}
```

2. Update TypeScript types in `src/types/category.ts`
3. Add category to canonical list in steering doc
4. Update manifest (major bump)
5. Add tools for new category

### Updating Category

1. Update category in categories.json
2. Update manifest (patch bump)
3. Test affected tools

## Testing Checklist

Before committing catalog updates:

- [ ] All JSON files are valid (no syntax errors)
- [ ] Tool IDs are unique
- [ ] Category IDs match canonical list
- [ ] Rule tool IDs reference existing tools
- [ ] Recipe IDs match tool IDs
- [ ] Template IDs are registered
- [ ] Manifest version is bumped
- [ ] Manifest etag is updated
- [ ] Type check passes
- [ ] Tests pass
- [ ] Manual browser testing complete
- [ ] Export generates valid files
- [ ] No console errors
- [ ] CHANGELOG updated

## Automation Scripts

### Validate Catalog

```bash
npm run validate-catalog
```

Checks:
- JSON syntax
- Schema validation with Zod
- ID uniqueness
- Reference integrity
- Pricing staleness

### Generate Catalog Stats

```bash
npm run catalog-stats
```

Outputs:
- Total tools per category
- Total rules per type
- Average compatibility score
- Pricing model distribution

### Find Missing Rules

```bash
npm run find-missing-rules
```

Identifies tool combinations that might need rules.

## Rollback Process

If a catalog update causes issues:

1. Revert manifest.json to previous version
2. Revert affected JSON files
3. Clear browser cache
4. Test rollback works
5. Investigate issue
6. Fix and redeploy

## Best Practices

### Tool Selection
- Focus on popular, well-maintained tools
- Verify tool is production-ready
- Check for active community
- Ensure good documentation

### Rule Creation
- Be conservative with weights
- Test with multiple tool combinations
- Write clear, user-facing reasons
- Consider edge cases

### Recipe Design
- Keep recipes simple and focused
- Use caret ranges for dependencies
- Provide clear setup instructions
- Test generated code works

### Documentation
- Update CHANGELOG for all changes
- Document breaking changes clearly
- Provide migration guides if needed
- Keep README up to date

## Support

Questions about catalog updates?
- Check existing tools for examples
- Review `.kiro/steering/stackfast-standards.md`
- Ask in GitHub Discussions
- Email: catalog@stackfast.dev
