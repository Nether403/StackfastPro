import { describe, it, expect } from 'vitest';
import { evaluateRulesSync } from '@/engine/rules-engine';
import type {
  Tool,
  Rule,
  MutualExclusiveCategoryRule,
  HardConflictRule,
  RequiresToolRule,
  SynergyRule,
  CapabilityCompatRule,
  CategoryCoverageRule,
} from '@/types';

// Mock tools for testing
const mockTools: Tool[] = [
  {
    id: 'nextjs',
    name: 'Next.js',
    categoryId: 'frontend',
    description: 'React framework',
    tags: ['react', 'ssr'],
    languages: ['typescript', 'javascript'],
    supports: {
      runtime: ['node', 'bun'],
    },
    integrations: ['vercel', 'tailwind'],
  },
  {
    id: 'remix',
    name: 'Remix',
    categoryId: 'frontend',
    description: 'Full stack web framework',
    tags: ['react', 'ssr'],
    languages: ['typescript', 'javascript'],
    supports: {
      runtime: ['node'],
    },
    integrations: [],
  },
  {
    id: 'vercel',
    name: 'Vercel',
    categoryId: 'hosting',
    description: 'Cloud platform',
    tags: ['hosting', 'serverless'],
    languages: ['typescript', 'javascript'],
    supports: {
      frameworks: ['nextjs', 'remix'],
    },
    integrations: ['nextjs'],
  },
  {
    id: 'postgres',
    name: 'PostgreSQL',
    categoryId: 'database',
    description: 'Relational database',
    tags: ['sql', 'relational'],
    languages: ['sql'],
    supports: {},
    integrations: [],
  },
  {
    id: 'prisma',
    name: 'Prisma',
    categoryId: 'orm',
    description: 'Next-generation ORM',
    tags: ['orm', 'typescript'],
    languages: ['typescript'],
    supports: {
      dbs: ['postgres', 'mysql', 'mongodb'],
    },
    integrations: ['postgres'],
    requires: {
      categoryId: 'database',
    },
  },
  {
    id: 'tailwind',
    name: 'Tailwind CSS',
    categoryId: 'styling',
    description: 'Utility-first CSS framework',
    tags: ['css', 'styling'],
    languages: ['css'],
    supports: {},
    integrations: ['nextjs'],
  },
];

describe('Rules Engine - evaluateRulesSync', () => {
  describe('mutualExclusiveCategory rules', () => {
    it('should generate error diagnostic when multiple tools selected from same category', () => {
      const rule: MutualExclusiveCategoryRule = {
        id: 'mutex-frontend',
        version: '1.0.0',
        kind: 'mutualExclusiveCategory',
        categoryId: 'frontend',
        severity: 'error',
      };

      const selections = [mockTools[0], mockTools[1]]; // nextjs + remix
      const result = evaluateRulesSync(selections, [rule]);

      expect(result.diagnostics).toHaveLength(1);
      expect(result.diagnostics[0].level).toBe('error');
      expect(result.diagnostics[0].category).toBe('conflict');
      expect(result.diagnostics[0].weight).toBe(-50);
      expect(result.diagnostics[0].ruleId).toBe('mutex-frontend');
      expect(result.diagnostics[0].ruleVersion).toBe('1.0.0');
    });

    it('should not generate diagnostic when only one tool selected from category', () => {
      const rule: MutualExclusiveCategoryRule = {
        id: 'mutex-frontend',
        version: '1.0.0',
        kind: 'mutualExclusiveCategory',
        categoryId: 'frontend',
        severity: 'error',
      };

      const selections = [mockTools[0]]; // nextjs only
      const result = evaluateRulesSync(selections, [rule]);

      expect(result.diagnostics).toHaveLength(0);
    });
  });

  describe('hardConflict rules', () => {
    it('should generate error diagnostic when conflicting tools are selected', () => {
      const rule: HardConflictRule = {
        id: 'conflict-nextjs-remix',
        version: '1.0.0',
        kind: 'hardConflict',
        toolA: 'nextjs',
        toolB: 'remix',
        reason: 'Cannot use both Next.js and Remix',
        weight: -30,
      };

      const selections = [mockTools[0], mockTools[1]]; // nextjs + remix
      const result = evaluateRulesSync(selections, [rule]);

      expect(result.diagnostics).toHaveLength(1);
      expect(result.diagnostics[0].level).toBe('error');
      expect(result.diagnostics[0].category).toBe('conflict');
      expect(result.diagnostics[0].message).toBe('Cannot use both Next.js and Remix');
      expect(result.diagnostics[0].weight).toBe(-30);
      expect(result.diagnostics[0].toolIds).toEqual(['nextjs', 'remix']);
    });

    it('should not generate diagnostic when only one conflicting tool is selected', () => {
      const rule: HardConflictRule = {
        id: 'conflict-nextjs-remix',
        version: '1.0.0',
        kind: 'hardConflict',
        toolA: 'nextjs',
        toolB: 'remix',
        reason: 'Cannot use both Next.js and Remix',
        weight: -30,
      };

      const selections = [mockTools[0]]; // nextjs only
      const result = evaluateRulesSync(selections, [rule]);

      expect(result.diagnostics).toHaveLength(0);
    });
  });

  describe('requiresTool rules', () => {
    it('should generate error diagnostic when required tool is missing', () => {
      const rule: RequiresToolRule = {
        id: 'requires-prisma-db',
        version: '1.0.0',
        kind: 'requiresTool',
        tool: 'prisma',
        requiresAnyOf: ['postgres', 'mysql', 'mongodb'],
        reason: 'Prisma requires a database',
        severity: 'error',
      };

      const selections = [mockTools[4]]; // prisma only, no database
      const result = evaluateRulesSync(selections, [rule]);

      expect(result.diagnostics).toHaveLength(1);
      expect(result.diagnostics[0].level).toBe('error');
      expect(result.diagnostics[0].category).toBe('requirement');
      expect(result.diagnostics[0].message).toBe('Prisma requires a database');
      expect(result.diagnostics[0].weight).toBe(-40);
    });

    it('should not generate diagnostic when required tool is present', () => {
      const rule: RequiresToolRule = {
        id: 'requires-prisma-db',
        version: '1.0.0',
        kind: 'requiresTool',
        tool: 'prisma',
        requiresAnyOf: ['postgres', 'mysql', 'mongodb'],
        reason: 'Prisma requires a database',
        severity: 'error',
      };

      const selections = [mockTools[3], mockTools[4]]; // postgres + prisma
      const result = evaluateRulesSync(selections, [rule]);

      expect(result.diagnostics).toHaveLength(0);
    });

    it('should generate warning diagnostic for warn severity', () => {
      const rule: RequiresToolRule = {
        id: 'requires-prisma-db',
        version: '1.0.0',
        kind: 'requiresTool',
        tool: 'prisma',
        requiresAnyOf: ['postgres'],
        reason: 'Prisma works best with PostgreSQL',
        severity: 'warn',
      };

      const selections = [mockTools[4]]; // prisma only
      const result = evaluateRulesSync(selections, [rule]);

      expect(result.diagnostics).toHaveLength(1);
      expect(result.diagnostics[0].level).toBe('warning');
      expect(result.diagnostics[0].weight).toBe(-10);
    });

    it('should not generate diagnostic when tool is not selected', () => {
      const rule: RequiresToolRule = {
        id: 'requires-prisma-db',
        version: '1.0.0',
        kind: 'requiresTool',
        tool: 'prisma',
        requiresAnyOf: ['postgres'],
        reason: 'Prisma requires a database',
        severity: 'error',
      };

      const selections = [mockTools[0]]; // nextjs only
      const result = evaluateRulesSync(selections, [rule]);

      expect(result.diagnostics).toHaveLength(0);
    });
  });

  describe('synergy rules', () => {
    it('should generate success diagnostic when synergistic tools are selected', () => {
      const rule: SynergyRule = {
        id: 'synergy-nextjs-vercel',
        version: '1.0.0',
        kind: 'synergy',
        toolA: 'nextjs',
        toolB: 'vercel',
        reason: 'Next.js has first-class Vercel support',
        weight: 12,
      };

      const selections = [mockTools[0], mockTools[2]]; // nextjs + vercel
      const result = evaluateRulesSync(selections, [rule]);

      expect(result.diagnostics).toHaveLength(1);
      expect(result.diagnostics[0].level).toBe('success');
      expect(result.diagnostics[0].category).toBe('synergy');
      expect(result.diagnostics[0].message).toBe('Next.js has first-class Vercel support');
      expect(result.diagnostics[0].weight).toBe(12);
      expect(result.diagnostics[0].toolIds).toEqual(['nextjs', 'vercel']);
    });

    it('should not generate diagnostic when only one synergistic tool is selected', () => {
      const rule: SynergyRule = {
        id: 'synergy-nextjs-vercel',
        version: '1.0.0',
        kind: 'synergy',
        toolA: 'nextjs',
        toolB: 'vercel',
        reason: 'Next.js has first-class Vercel support',
        weight: 12,
      };

      const selections = [mockTools[0]]; // nextjs only
      const result = evaluateRulesSync(selections, [rule]);

      expect(result.diagnostics).toHaveLength(0);
    });
  });

  describe('capabilityCompat rules', () => {
    it('should generate info diagnostic for capability compatibility', () => {
      const rule: CapabilityCompatRule = {
        id: 'capability-compat-prisma-postgres',
        version: '1.0.0',
        kind: 'capabilityCompat',
        toolA: 'prisma',
        toolB: 'postgres',
        reason: 'Prisma has native PostgreSQL support',
        weight: 6,
      };

      const selections = [mockTools[3], mockTools[4]]; // postgres + prisma
      const result = evaluateRulesSync(selections, [rule]);

      expect(result.diagnostics).toHaveLength(1);
      expect(result.diagnostics[0].level).toBe('info');
      expect(result.diagnostics[0].category).toBe('synergy');
      expect(result.diagnostics[0].weight).toBe(6);
    });

    it('should cap capabilityCompat bonuses at +12 total', () => {
      const rules: CapabilityCompatRule[] = [
        {
          id: 'capability-compat-1',
          version: '1.0.0',
          kind: 'capabilityCompat',
          toolA: 'nextjs',
          toolB: 'vercel',
          reason: 'Capability 1',
          weight: 8,
        },
        {
          id: 'capability-compat-2',
          version: '1.0.0',
          kind: 'capabilityCompat',
          toolA: 'nextjs',
          toolB: 'tailwind',
          reason: 'Capability 2',
          weight: 8,
        },
      ];

      const selections = [mockTools[0], mockTools[2], mockTools[5]]; // nextjs + vercel + tailwind
      const result = evaluateRulesSync(selections, rules);

      // Should have 2 diagnostics
      expect(result.diagnostics).toHaveLength(2);

      // Total weight should be capped at 12
      const totalWeight = result.diagnostics.reduce((sum, d) => sum + (d.weight ?? 0), 0);
      expect(totalWeight).toBe(12);
    });

    it('should not cap capabilityCompat bonuses when total is <= 12', () => {
      const rules: CapabilityCompatRule[] = [
        {
          id: 'capability-compat-1',
          version: '1.0.0',
          kind: 'capabilityCompat',
          toolA: 'nextjs',
          toolB: 'vercel',
          reason: 'Capability 1',
          weight: 5,
        },
        {
          id: 'capability-compat-2',
          version: '1.0.0',
          kind: 'capabilityCompat',
          toolA: 'nextjs',
          toolB: 'tailwind',
          reason: 'Capability 2',
          weight: 5,
        },
      ];

      const selections = [mockTools[0], mockTools[2], mockTools[5]]; // nextjs + vercel + tailwind
      const result = evaluateRulesSync(selections, rules);

      // Should have 2 diagnostics
      expect(result.diagnostics).toHaveLength(2);

      // Total weight should remain 10 (not capped)
      const totalWeight = result.diagnostics.reduce((sum, d) => sum + (d.weight ?? 0), 0);
      expect(totalWeight).toBe(10);
    });
  });

  describe('categoryCoverage rules', () => {
    it('should generate info diagnostic when category has selection', () => {
      const rule: CategoryCoverageRule = {
        id: 'coverage-frontend',
        version: '1.0.0',
        kind: 'categoryCoverage',
        categoryId: 'frontend',
        weight: 5,
      };

      const selections = [mockTools[0]]; // nextjs
      const result = evaluateRulesSync(selections, [rule]);

      expect(result.diagnostics).toHaveLength(1);
      expect(result.diagnostics[0].level).toBe('info');
      expect(result.diagnostics[0].category).toBe('coverage');
      expect(result.diagnostics[0].weight).toBe(5);
    });

    it('should not generate diagnostic when category has no selection', () => {
      const rule: CategoryCoverageRule = {
        id: 'coverage-database',
        version: '1.0.0',
        kind: 'categoryCoverage',
        categoryId: 'database',
        weight: 5,
      };

      const selections = [mockTools[0]]; // nextjs only
      const result = evaluateRulesSync(selections, [rule]);

      expect(result.diagnostics).toHaveLength(0);
    });
  });

  describe('score calculation', () => {
    it('should start with base score of 50', () => {
      const result = evaluateRulesSync([], []);

      expect(result.score).toBe(50);
      expect(result.breakdown.base).toBe(50);
      expect(result.breakdown.total).toBe(50);
    });

    it('should add bonuses to base score', () => {
      const rule: SynergyRule = {
        id: 'synergy-test',
        version: '1.0.0',
        kind: 'synergy',
        toolA: 'nextjs',
        toolB: 'vercel',
        reason: 'Test synergy',
        weight: 15,
      };

      const selections = [mockTools[0], mockTools[2]];
      const result = evaluateRulesSync(selections, [rule]);

      expect(result.score).toBe(65); // 50 + 15
      expect(result.breakdown.bonuses).toHaveLength(1);
      expect(result.breakdown.bonuses[0].weight).toBe(15);
    });

    it('should subtract penalties from base score', () => {
      const rule: HardConflictRule = {
        id: 'conflict-test',
        version: '1.0.0',
        kind: 'hardConflict',
        toolA: 'nextjs',
        toolB: 'remix',
        reason: 'Test conflict',
        weight: -20,
      };

      const selections = [mockTools[0], mockTools[1]];
      const result = evaluateRulesSync(selections, [rule]);

      expect(result.score).toBe(30); // 50 - 20
      expect(result.breakdown.penalties).toHaveLength(1);
      expect(result.breakdown.penalties[0].weight).toBe(-20);
    });

    it('should cap total bonuses at +40', () => {
      const rules: SynergyRule[] = [
        {
          id: 'synergy-1',
          version: '1.0.0',
          kind: 'synergy',
          toolA: 'nextjs',
          toolB: 'vercel',
          reason: 'Synergy 1',
          weight: 25,
        },
        {
          id: 'synergy-2',
          version: '1.0.0',
          kind: 'synergy',
          toolA: 'nextjs',
          toolB: 'tailwind',
          reason: 'Synergy 2',
          weight: 25,
        },
      ];

      const selections = [mockTools[0], mockTools[2], mockTools[5]];
      const result = evaluateRulesSync(selections, rules);

      // Total bonuses = 50, but capped at 40
      expect(result.score).toBe(90); // 50 + 40
    });

    it('should cap total penalties at -70', () => {
      const rules: HardConflictRule[] = [
        {
          id: 'conflict-1',
          version: '1.0.0',
          kind: 'hardConflict',
          toolA: 'nextjs',
          toolB: 'remix',
          reason: 'Conflict 1',
          weight: -50,
        },
        {
          id: 'conflict-2',
          version: '1.0.0',
          kind: 'hardConflict',
          toolA: 'nextjs',
          toolB: 'vercel',
          reason: 'Conflict 2',
          weight: -50,
        },
      ];

      const selections = [mockTools[0], mockTools[1], mockTools[2]];
      const result = evaluateRulesSync(selections, rules);

      // Total penalties = -100, but capped at -70
      expect(result.score).toBe(0); // 50 - 70 = -20, clamped to 0
    });

    it('should clamp final score to [0, 100]', () => {
      // Test lower bound
      const conflictRule: HardConflictRule = {
        id: 'conflict-severe',
        version: '1.0.0',
        kind: 'hardConflict',
        toolA: 'nextjs',
        toolB: 'remix',
        reason: 'Severe conflict',
        weight: -70,
      };

      const selections1 = [mockTools[0], mockTools[1]];
      const result1 = evaluateRulesSync(selections1, [conflictRule]);
      expect(result1.score).toBe(0); // 50 - 70 = -20, clamped to 0

      // Test upper bound (already at 100 with base + max bonus)
      const synergyRule: SynergyRule = {
        id: 'synergy-strong',
        version: '1.0.0',
        kind: 'synergy',
        toolA: 'nextjs',
        toolB: 'vercel',
        reason: 'Strong synergy',
        weight: 50,
      };

      const selections2 = [mockTools[0], mockTools[2]];
      const result2 = evaluateRulesSync(selections2, [synergyRule]);
      expect(result2.score).toBe(90); // 50 + 40 (capped) = 90
    });

    it('should include ruleId and ruleVersion in diagnostics', () => {
      const rule: SynergyRule = {
        id: 'synergy-nextjs-vercel',
        version: '2.1.0',
        kind: 'synergy',
        toolA: 'nextjs',
        toolB: 'vercel',
        reason: 'Test synergy',
        weight: 12,
      };

      const selections = [mockTools[0], mockTools[2]];
      const result = evaluateRulesSync(selections, [rule]);

      expect(result.diagnostics).toHaveLength(1);
      expect(result.diagnostics[0].ruleId).toBe('synergy-nextjs-vercel');
      expect(result.diagnostics[0].ruleVersion).toBe('2.1.0');
    });
  });

  describe('performance', () => {
    it('should complete evaluation in reasonable time', () => {
      const rules: Rule[] = [];
      
      // Create 40 rules
      for (let i = 0; i < 40; i++) {
        rules.push({
          id: `synergy-${i}`,
          version: '1.0.0',
          kind: 'synergy',
          toolA: 'nextjs',
          toolB: 'vercel',
          reason: `Synergy ${i}`,
          weight: 1,
        });
      }

      const selections = [mockTools[0], mockTools[2]];
      const result = evaluateRulesSync(selections, rules);

      // Should complete in less than 50ms (laptop target)
      expect(result.evaluationTimeMs).toBeLessThan(50);
    });
  });
});
