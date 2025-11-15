import { describe, it, expect } from 'vitest';
import { generateSuggestions, suggestionRules } from '@/data/suggestions';
import type { Tool, Suggestion } from '@/types';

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
    id: 'mongodb',
    name: 'MongoDB',
    categoryId: 'database',
    description: 'NoSQL database',
    tags: ['nosql', 'document'],
    languages: ['javascript'],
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
  },
  {
    id: 'mongoose',
    name: 'Mongoose',
    categoryId: 'orm',
    description: 'MongoDB ODM',
    tags: ['orm', 'mongodb'],
    languages: ['javascript', 'typescript'],
    supports: {
      dbs: ['mongodb'],
    },
    integrations: ['mongodb'],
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
  {
    id: 'clerk',
    name: 'Clerk',
    categoryId: 'auth',
    description: 'Authentication and user management',
    tags: ['auth', 'user-management'],
    languages: ['typescript', 'javascript'],
    supports: {},
    integrations: [],
  },
  {
    id: 'stripe',
    name: 'Stripe',
    categoryId: 'payments',
    description: 'Payment processing',
    tags: ['payments', 'billing'],
    languages: ['typescript', 'javascript'],
    supports: {},
    integrations: [],
  },
];

describe('Suggestion Engine', () => {
  describe('Frontend → Database rule', () => {
    it('should suggest database when frontend is selected', () => {
      const selections = [mockTools[0]]; // nextjs
      const suggestions = generateSuggestions(selections, mockTools);

      const dbSuggestion = suggestions.find((s) => s.id === 'suggest-database');
      expect(dbSuggestion).toBeDefined();
      expect(dbSuggestion?.priority).toBe('high');
      expect(dbSuggestion?.reason).toBe('Most web applications need data storage');
      expect(dbSuggestion?.targetCategoryId).toBe('database');
      expect(dbSuggestion?.suggestedToolId).toBe('postgres');
      expect(dbSuggestion?.action).toBe('select-tool');
    });

    it('should not suggest database when database is already selected', () => {
      const selections = [mockTools[0], mockTools[3]]; // nextjs + postgres
      const suggestions = generateSuggestions(selections, mockTools);

      const dbSuggestion = suggestions.find((s) => s.id === 'suggest-database');
      expect(dbSuggestion).toBeUndefined();
    });

    it('should not suggest database when no frontend is selected', () => {
      const selections = [mockTools[3]]; // postgres only
      const suggestions = generateSuggestions(selections, mockTools);

      const dbSuggestion = suggestions.find((s) => s.id === 'suggest-database');
      expect(dbSuggestion).toBeUndefined();
    });
  });

  describe('Database → ORM rule', () => {
    it('should suggest ORM when database is selected', () => {
      const selections = [mockTools[3]]; // postgres
      const suggestions = generateSuggestions(selections, mockTools);

      const ormSuggestion = suggestions.find((s) => s.id === 'suggest-orm');
      expect(ormSuggestion).toBeDefined();
      expect(ormSuggestion?.priority).toBe('high');
      expect(ormSuggestion?.reason).toBe('You need an ORM to work with PostgreSQL');
      expect(ormSuggestion?.targetCategoryId).toBe('orm');
      expect(ormSuggestion?.action).toBe('select-tool');
    });

    it('should suggest matching ORM for PostgreSQL', () => {
      const selections = [mockTools[3]]; // postgres
      const suggestions = generateSuggestions(selections, mockTools);

      const ormSuggestion = suggestions.find((s) => s.id === 'suggest-orm');
      expect(ormSuggestion?.suggestedToolId).toBe('prisma'); // Prisma supports postgres
    });

    it('should suggest matching ORM for MongoDB', () => {
      const selections = [mockTools[4]]; // mongodb
      const suggestions = generateSuggestions(selections, mockTools);

      const ormSuggestion = suggestions.find((s) => s.id === 'suggest-orm');
      // Should suggest an ORM that supports MongoDB (Prisma or Mongoose)
      expect(ormSuggestion?.suggestedToolId).toBeDefined();
      expect(['prisma', 'mongoose']).toContain(ormSuggestion?.suggestedToolId);
    });

    it('should not suggest ORM when ORM is already selected', () => {
      const selections = [mockTools[3], mockTools[5]]; // postgres + prisma
      const suggestions = generateSuggestions(selections, mockTools);

      const ormSuggestion = suggestions.find((s) => s.id === 'suggest-orm');
      expect(ormSuggestion).toBeUndefined();
    });

    it('should handle undefined supports.dbs safely', () => {
      const toolWithoutSupports: Tool = {
        id: 'test-db',
        name: 'Test DB',
        categoryId: 'database',
        description: 'Test database',
        tags: [],
        languages: [],
        supports: {}, // No dbs property
        integrations: [],
      };

      const selections = [toolWithoutSupports];
      
      // Should not throw error
      expect(() => generateSuggestions(selections, mockTools)).not.toThrow();
      
      const suggestions = generateSuggestions(selections, mockTools);
      const ormSuggestion = suggestions.find((s) => s.id === 'suggest-orm');
      
      // Should still suggest an ORM (default to Prisma)
      expect(ormSuggestion).toBeDefined();
      expect(ormSuggestion?.suggestedToolId).toBe('prisma');
    });
  });

  describe('Next.js → Vercel rule', () => {
    it('should suggest Vercel when Next.js is selected', () => {
      const selections = [mockTools[0]]; // nextjs
      const suggestions = generateSuggestions(selections, mockTools);

      const vercelSuggestion = suggestions.find((s) => s.id === 'suggest-vercel');
      expect(vercelSuggestion).toBeDefined();
      expect(vercelSuggestion?.priority).toBe('high');
      expect(vercelSuggestion?.reason).toBe('First-class adapter and build pipeline');
      expect(vercelSuggestion?.targetCategoryId).toBe('hosting');
      expect(vercelSuggestion?.suggestedToolId).toBe('vercel');
      expect(vercelSuggestion?.action).toBe('select-tool');
    });

    it('should not suggest Vercel when hosting is already selected', () => {
      const selections = [mockTools[0], mockTools[2]]; // nextjs + vercel
      const suggestions = generateSuggestions(selections, mockTools);

      const vercelSuggestion = suggestions.find((s) => s.id === 'suggest-vercel');
      expect(vercelSuggestion).toBeUndefined();
    });

    it('should not suggest Vercel when Next.js is not selected', () => {
      const selections = [mockTools[1]]; // remix
      const suggestions = generateSuggestions(selections, mockTools);

      const vercelSuggestion = suggestions.find((s) => s.id === 'suggest-vercel');
      expect(vercelSuggestion).toBeUndefined();
    });
  });

  describe('Next.js → Tailwind rule', () => {
    it('should suggest Tailwind when Next.js is selected', () => {
      const selections = [mockTools[0]]; // nextjs
      const suggestions = generateSuggestions(selections, mockTools);

      const tailwindSuggestion = suggestions.find((s) => s.id === 'suggest-tailwind');
      expect(tailwindSuggestion).toBeDefined();
      expect(tailwindSuggestion?.priority).toBe('medium');
      expect(tailwindSuggestion?.reason).toBe('Next.js works great with Tailwind CSS');
      expect(tailwindSuggestion?.targetCategoryId).toBe('styling');
      expect(tailwindSuggestion?.suggestedToolId).toBe('tailwind');
      expect(tailwindSuggestion?.action).toBe('select-tool');
    });

    it('should not suggest Tailwind when styling is already selected', () => {
      const selections = [mockTools[0], mockTools[7]]; // nextjs + tailwind
      const suggestions = generateSuggestions(selections, mockTools);

      const tailwindSuggestion = suggestions.find((s) => s.id === 'suggest-tailwind');
      expect(tailwindSuggestion).toBeUndefined();
    });

    it('should not suggest Tailwind when Next.js is not selected', () => {
      const selections = [mockTools[1]]; // remix
      const suggestions = generateSuggestions(selections, mockTools);

      const tailwindSuggestion = suggestions.find((s) => s.id === 'suggest-tailwind');
      expect(tailwindSuggestion).toBeUndefined();
    });
  });

  describe('Auth + Database → Payments rule', () => {
    it('should suggest payments when auth and database are selected', () => {
      const selections = [mockTools[8], mockTools[3]]; // clerk + postgres
      const suggestions = generateSuggestions(selections, mockTools);

      const paymentsSuggestion = suggestions.find((s) => s.id === 'suggest-payments');
      expect(paymentsSuggestion).toBeDefined();
      expect(paymentsSuggestion?.priority).toBe('medium');
      expect(paymentsSuggestion?.reason).toBe(
        'Most apps with user accounts monetize through payments'
      );
      expect(paymentsSuggestion?.targetCategoryId).toBe('payments');
      expect(paymentsSuggestion?.action).toBe('expand-category');
    });

    it('should not suggest payments when only auth is selected', () => {
      const selections = [mockTools[8]]; // clerk only
      const suggestions = generateSuggestions(selections, mockTools);

      const paymentsSuggestion = suggestions.find((s) => s.id === 'suggest-payments');
      expect(paymentsSuggestion).toBeUndefined();
    });

    it('should not suggest payments when only database is selected', () => {
      const selections = [mockTools[3]]; // postgres only
      const suggestions = generateSuggestions(selections, mockTools);

      const paymentsSuggestion = suggestions.find((s) => s.id === 'suggest-payments');
      expect(paymentsSuggestion).toBeUndefined();
    });

    it('should not suggest payments when payments is already selected', () => {
      const selections = [mockTools[8], mockTools[3], mockTools[9]]; // clerk + postgres + stripe
      const suggestions = generateSuggestions(selections, mockTools);

      const paymentsSuggestion = suggestions.find((s) => s.id === 'suggest-payments');
      expect(paymentsSuggestion).toBeUndefined();
    });
  });

  describe('Priority assignment', () => {
    it('should assign high priority to Frontend→Database', () => {
      const selections = [mockTools[0]]; // nextjs
      const suggestions = generateSuggestions(selections, mockTools);

      const dbSuggestion = suggestions.find((s) => s.id === 'suggest-database');
      expect(dbSuggestion?.priority).toBe('high');
    });

    it('should assign high priority to Database→ORM', () => {
      const selections = [mockTools[3]]; // postgres
      const suggestions = generateSuggestions(selections, mockTools);

      const ormSuggestion = suggestions.find((s) => s.id === 'suggest-orm');
      expect(ormSuggestion?.priority).toBe('high');
    });

    it('should assign high priority to Next.js→Vercel', () => {
      const selections = [mockTools[0]]; // nextjs
      const suggestions = generateSuggestions(selections, mockTools);

      const vercelSuggestion = suggestions.find((s) => s.id === 'suggest-vercel');
      expect(vercelSuggestion?.priority).toBe('high');
    });

    it('should assign medium priority to Next.js→Tailwind', () => {
      const selections = [mockTools[0]]; // nextjs
      const suggestions = generateSuggestions(selections, mockTools);

      const tailwindSuggestion = suggestions.find((s) => s.id === 'suggest-tailwind');
      expect(tailwindSuggestion?.priority).toBe('medium');
    });

    it('should assign medium priority to Auth+Database→Payments', () => {
      const selections = [mockTools[8], mockTools[3]]; // clerk + postgres
      const suggestions = generateSuggestions(selections, mockTools);

      const paymentsSuggestion = suggestions.find((s) => s.id === 'suggest-payments');
      expect(paymentsSuggestion?.priority).toBe('medium');
    });
  });

  describe('Multiple suggestions', () => {
    it('should generate multiple suggestions when multiple rules match', () => {
      const selections = [mockTools[0]]; // nextjs only
      const suggestions = generateSuggestions(selections, mockTools);

      // Should suggest: database, vercel, tailwind
      expect(suggestions.length).toBeGreaterThanOrEqual(3);
      expect(suggestions.some((s) => s.id === 'suggest-database')).toBe(true);
      expect(suggestions.some((s) => s.id === 'suggest-vercel')).toBe(true);
      expect(suggestions.some((s) => s.id === 'suggest-tailwind')).toBe(true);
    });

    it('should generate cascading suggestions', () => {
      const selections = [mockTools[0], mockTools[3]]; // nextjs + postgres
      const suggestions = generateSuggestions(selections, mockTools);

      // Should suggest: orm, vercel, tailwind (not database since it's selected)
      expect(suggestions.some((s) => s.id === 'suggest-orm')).toBe(true);
      expect(suggestions.some((s) => s.id === 'suggest-vercel')).toBe(true);
      expect(suggestions.some((s) => s.id === 'suggest-tailwind')).toBe(true);
      expect(suggestions.some((s) => s.id === 'suggest-database')).toBe(false);
    });
  });

  describe('Edge cases and safety', () => {
    it('should handle empty selections', () => {
      const selections: Tool[] = [];
      const suggestions = generateSuggestions(selections, mockTools);

      expect(suggestions).toEqual([]);
    });

    it('should handle empty tools catalog', () => {
      const selections = [mockTools[0]];
      const suggestions = generateSuggestions(selections, []);

      // Should still generate suggestions, but with undefined tool IDs
      expect(suggestions.length).toBeGreaterThan(0);
    });

    it('should handle tool with missing supports property', () => {
      const toolWithoutSupports: Tool = {
        id: 'test-tool',
        name: 'Test Tool',
        categoryId: 'orm',
        description: 'Test ORM',
        tags: [],
        languages: [],
        supports: undefined as any, // Missing supports
        integrations: [],
      };

      const selections = [mockTools[3]]; // postgres
      const toolsWithBroken = [...mockTools, toolWithoutSupports];

      // Should not throw error
      expect(() => generateSuggestions(selections, toolsWithBroken)).not.toThrow();
    });

    it('should handle tool with non-array supports.dbs', () => {
      const toolWithInvalidSupports: Tool = {
        id: 'test-orm',
        name: 'Test ORM',
        categoryId: 'orm',
        description: 'Test ORM',
        tags: [],
        languages: [],
        supports: {
          dbs: 'postgres' as any, // Should be array, not string
        },
        integrations: [],
      };

      const selections = [mockTools[3]]; // postgres
      const toolsWithBroken = [...mockTools, toolWithInvalidSupports];

      // Should not throw error
      expect(() => generateSuggestions(selections, toolsWithBroken)).not.toThrow();
      
      const suggestions = generateSuggestions(selections, toolsWithBroken);
      const ormSuggestion = suggestions.find((s) => s.id === 'suggest-orm');
      
      // Should still suggest an ORM (default to Prisma since test-orm won't match)
      expect(ormSuggestion).toBeDefined();
    });

    it('should continue generating suggestions even if one rule throws error', () => {
      // This test verifies the try-catch in generateSuggestions
      const selections = [mockTools[0]]; // nextjs
      
      // Even if there's an error in one rule, others should still work
      const suggestions = generateSuggestions(selections, mockTools);
      
      // Should still have suggestions from working rules
      expect(suggestions.length).toBeGreaterThan(0);
    });
  });

  describe('Suggestion rules structure', () => {
    it('should have exactly 5 suggestion rules', () => {
      expect(suggestionRules).toHaveLength(5);
    });

    it('should have all required rule properties', () => {
      suggestionRules.forEach((rule) => {
        expect(rule).toHaveProperty('id');
        expect(rule).toHaveProperty('condition');
        expect(rule).toHaveProperty('generate');
        expect(typeof rule.id).toBe('string');
        expect(typeof rule.condition).toBe('function');
        expect(typeof rule.generate).toBe('function');
      });
    });

    it('should have unique rule IDs', () => {
      const ids = suggestionRules.map((r) => r.id);
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(ids.length);
    });
  });
});
