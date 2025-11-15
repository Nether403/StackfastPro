import { describe, it, expect, beforeEach } from 'vitest';
import { generateExport, generateExportAsText } from '@/lib/export-generator';
import {
  sortRecipesByCategory,
  mergePackageJsonTargets,
  mergeFileTargets,
  mergeEnvTargets,
  mergePostInstallSteps,
  mergeDocsLinks,
  mergeRecipeTargets,
} from '@/lib/recipe-matcher';
import type { Tool, ExportRecipe, Diagnostic } from '@/types';

// Mock tools for testing
const mockTools: Tool[] = [
  {
    id: 'nextjs',
    name: 'Next.js',
    categoryId: 'frontend',
    description: 'React framework',
    tags: ['react', 'ssr'],
    languages: ['typescript', 'javascript'],
    supports: { runtime: ['node', 'bun'] },
    integrations: [],
  },
  {
    id: 'vercel',
    name: 'Vercel',
    categoryId: 'hosting',
    description: 'Cloud platform',
    tags: ['hosting'],
    languages: ['typescript'],
    supports: {},
    integrations: [],
  },
  {
    id: 'postgres',
    name: 'PostgreSQL',
    categoryId: 'database',
    description: 'Database',
    tags: ['sql'],
    languages: ['sql'],
    supports: {},
    integrations: [],
  },
  {
    id: 'prisma',
    name: 'Prisma',
    categoryId: 'orm',
    description: 'ORM',
    tags: ['orm'],
    languages: ['typescript'],
    supports: { dbs: ['postgres'] },
    integrations: [],
  },
  {
    id: 'clerk',
    name: 'Clerk',
    categoryId: 'auth',
    description: 'Authentication',
    tags: ['auth'],
    languages: ['typescript'],
    supports: {},
    integrations: [],
  },
  {
    id: 'stripe',
    name: 'Stripe',
    categoryId: 'payments',
    description: 'Payments',
    tags: ['payments'],
    languages: ['typescript'],
    supports: {},
    integrations: [],
  },
];

// Mock recipes for testing
const mockRecipes: ExportRecipe[] = [
  {
    id: 'nextjs-base',
    version: '1.0.0',
    appliesWhen: (tools) => tools.some((t) => t.id === 'nextjs'),
    targets: {
      packageJson: {
        deps: {
          'next': '^14.2.0',
          'react': '^18.3.0',
          'react-dom': '^18.3.0',
        },
        devDeps: {
          '@types/react': '^18.3.0',
          'typescript': '^5.4.0',
        },
        scripts: {
          'dev': 'next dev',
          'build': 'next build',
          'start': 'next start',
        },
      },
      files: [
        {
          path: 'next.config.ts',
          templateId: 'next-config',
          mergeStrategy: 'create',
        },
      ],
      env: {
        example: {},
      },
      postInstallSteps: [
        'npm install',
        'npm run dev',
      ],
    },
  },
  {
    id: 'nextjs-prisma-postgres',
    version: '1.0.0',
    appliesWhen: (tools) =>
      tools.some((t) => t.id === 'nextjs') &&
      tools.some((t) => t.id === 'prisma') &&
      tools.some((t) => t.id === 'postgres'),
    targets: {
      packageJson: {
        deps: {
          '@prisma/client': '^5.10.0',
        },
        devDeps: {
          'prisma': '^5.10.0',
        },
        scripts: {
          'db:generate': 'prisma generate',
          'db:push': 'prisma db push',
        },
      },
      files: [
        {
          path: 'prisma/schema.prisma',
          templateId: 'prisma-schema-postgres',
          mergeStrategy: 'create',
        },
      ],
      env: {
        example: {
          'DATABASE_URL': 'postgresql://user:password@localhost:5432/mydb',
        },
      },
      postInstallSteps: [
        'npx prisma generate',
        'npx prisma db push',
      ],
    },
  },
  {
    id: 'stripe-integration',
    version: '1.0.0',
    appliesWhen: (tools) => tools.some((t) => t.id === 'stripe'),
    targets: {
      packageJson: {
        deps: {
          'stripe': '^14.0.0',
        },
        devDeps: {},
        scripts: {},
      },
      files: [],
      env: {
        example: {
          'STRIPE_SECRET_KEY': 'sk_test_...',
          'STRIPE_PUBLISHABLE_KEY': 'pk_test_...',
        },
      },
      postInstallSteps: [
        'Set up Stripe webhook endpoint',
      ],
    },
  },
];

describe('Export Generator', () => {
  describe('sortRecipesByCategory', () => {
    it('should sort recipes in deterministic order', () => {
      const recipes = [
        { id: 'stripe-integration', ...mockRecipes[2] },
        { id: 'nextjs-base', ...mockRecipes[0] },
        { id: 'nextjs-prisma-postgres', ...mockRecipes[1] },
      ];

      const sorted = sortRecipesByCategory(recipes, mockTools);

      // Frontend → Hosting → Database → ORM → Auth → Payments → Email → Storage → Styling
      expect(sorted[0].id).toBe('nextjs-base'); // frontend
      expect(sorted[1].id).toBe('nextjs-prisma-postgres'); // orm/database
      expect(sorted[2].id).toBe('stripe-integration'); // payments
    });

    it('should handle recipes with same category', () => {
      const recipes = [
        { id: 'nextjs-clerk', version: '1.0.0', appliesWhen: () => true, targets: mockRecipes[0].targets },
        { id: 'nextjs-base', ...mockRecipes[0] },
      ];

      const sorted = sortRecipesByCategory(recipes, mockTools);

      // Both are frontend, should maintain order
      expect(sorted).toHaveLength(2);
    });
  });

  describe('mergePackageJsonTargets', () => {
    it('should merge dependencies from multiple recipes', () => {
      const merged = mergePackageJsonTargets(mockRecipes, mockTools);

      expect(merged.dependencies).toHaveProperty('next');
      expect(merged.dependencies).toHaveProperty('react');
      expect(merged.dependencies).toHaveProperty('@prisma/client');
      expect(merged.dependencies).toHaveProperty('stripe');
    });

    it('should merge devDependencies from multiple recipes', () => {
      const merged = mergePackageJsonTargets(mockRecipes, mockTools);

      expect(merged.devDependencies).toHaveProperty('@types/react');
      expect(merged.devDependencies).toHaveProperty('typescript');
      expect(merged.devDependencies).toHaveProperty('prisma');
    });

    it('should merge scripts from multiple recipes', () => {
      const merged = mergePackageJsonTargets(mockRecipes, mockTools);

      expect(merged.scripts).toHaveProperty('dev');
      expect(merged.scripts).toHaveProperty('build');
      expect(merged.scripts).toHaveProperty('db:generate');
      expect(merged.scripts).toHaveProperty('db:push');
    });

    it('should use last-wins strategy for duplicate dependencies', () => {
      const recipes: ExportRecipe[] = [
        {
          id: 'recipe-1',
          version: '1.0.0',
          appliesWhen: () => true,
          targets: {
            packageJson: {
              deps: { 'next': '^14.0.0' },
              devDeps: {},
              scripts: {},
            },
            files: [],
            env: { example: {} },
            postInstallSteps: [],
          },
        },
        {
          id: 'recipe-2',
          version: '1.0.0',
          appliesWhen: () => true,
          targets: {
            packageJson: {
              deps: { 'next': '^14.2.0' }, // Different version
              devDeps: {},
              scripts: {},
            },
            files: [],
            env: { example: {} },
            postInstallSteps: [],
          },
        },
      ];

      const merged = mergePackageJsonTargets(recipes, mockTools);

      // Last one wins
      expect(merged.dependencies['next']).toBe('^14.2.0');
    });

    it('should apply caret version policy by default', () => {
      const merged = mergePackageJsonTargets(mockRecipes, mockTools);

      // Check that versions use caret ranges
      expect(merged.dependencies['next']).toMatch(/^\^/);
      expect(merged.dependencies['react']).toMatch(/^\^/);
      expect(merged.dependencies['@prisma/client']).toMatch(/^\^/);
    });
  });

  describe('mergeFileTargets', () => {
    it('should collect all unique files', () => {
      const merged = mergeFileTargets(mockRecipes);

      expect(merged).toHaveLength(2);
      expect(merged.some((f) => f.path === 'next.config.ts')).toBe(true);
      expect(merged.some((f) => f.path === 'prisma/schema.prisma')).toBe(true);
    });

    it('should respect create strategy (first wins)', () => {
      const recipes: ExportRecipe[] = [
        {
          id: 'recipe-1',
          version: '1.0.0',
          appliesWhen: () => true,
          targets: {
            packageJson: { deps: {}, devDeps: {}, scripts: {} },
            files: [
              {
                path: 'config.ts',
                templateId: 'template-1',
                mergeStrategy: 'create',
              },
            ],
            env: { example: {} },
            postInstallSteps: [],
          },
        },
        {
          id: 'recipe-2',
          version: '1.0.0',
          appliesWhen: () => true,
          targets: {
            packageJson: { deps: {}, devDeps: {}, scripts: {} },
            files: [
              {
                path: 'config.ts',
                templateId: 'template-2',
                mergeStrategy: 'create',
              },
            ],
            env: { example: {} },
            postInstallSteps: [],
          },
        },
      ];

      const merged = mergeFileTargets(recipes);

      // First one wins
      expect(merged).toHaveLength(1);
      expect(merged[0].templateId).toBe('template-1');
    });

    it('should handle append strategy', () => {
      const recipes: ExportRecipe[] = [
        {
          id: 'recipe-1',
          version: '1.0.0',
          appliesWhen: () => true,
          targets: {
            packageJson: { deps: {}, devDeps: {}, scripts: {} },
            files: [
              {
                path: 'config.ts',
                templateId: 'template-1',
                mergeStrategy: 'create',
              },
            ],
            env: { example: {} },
            postInstallSteps: [],
          },
        },
        {
          id: 'recipe-2',
          version: '1.0.0',
          appliesWhen: () => true,
          targets: {
            packageJson: { deps: {}, devDeps: {}, scripts: {} },
            files: [
              {
                path: 'config.ts',
                templateId: 'template-2',
                mergeStrategy: 'append',
              },
            ],
            env: { example: {} },
            postInstallSteps: [],
          },
        },
      ];

      const merged = mergeFileTargets(recipes);

      // Should mark for append
      expect(merged).toHaveLength(1);
      expect(merged[0].mergeStrategy).toBe('append');
    });

    it('should throw error for patch strategy in MVP', () => {
      const recipes: ExportRecipe[] = [
        {
          id: 'recipe-1',
          version: '1.0.0',
          appliesWhen: () => true,
          targets: {
            packageJson: { deps: {}, devDeps: {}, scripts: {} },
            files: [
              {
                path: 'config.ts',
                templateId: 'template-1',
                mergeStrategy: 'create',
              },
            ],
            env: { example: {} },
            postInstallSteps: [],
          },
        },
        {
          id: 'recipe-2',
          version: '1.0.0',
          appliesWhen: () => true,
          targets: {
            packageJson: { deps: {}, devDeps: {}, scripts: {} },
            files: [
              {
                path: 'config.ts',
                templateId: 'template-2',
                mergeStrategy: 'patch',
              },
            ],
            env: { example: {} },
            postInstallSteps: [],
          },
        },
      ];

      expect(() => mergeFileTargets(recipes)).toThrow('Patch merge strategy not supported');
    });
  });

  describe('mergeEnvTargets', () => {
    it('should merge all environment variables', () => {
      const merged = mergeEnvTargets(mockRecipes);

      expect(merged.example).toHaveProperty('DATABASE_URL');
      expect(merged.example).toHaveProperty('STRIPE_SECRET_KEY');
      expect(merged.example).toHaveProperty('STRIPE_PUBLISHABLE_KEY');
    });

    it('should keep first comment for duplicate variables', () => {
      const recipes: ExportRecipe[] = [
        {
          id: 'recipe-1',
          version: '1.0.0',
          appliesWhen: () => true,
          targets: {
            packageJson: { deps: {}, devDeps: {}, scripts: {} },
            files: [],
            env: {
              example: {
                'API_KEY': 'first-value',
              },
            },
            postInstallSteps: [],
          },
        },
        {
          id: 'recipe-2',
          version: '1.0.0',
          appliesWhen: () => true,
          targets: {
            packageJson: { deps: {}, devDeps: {}, scripts: {} },
            files: [],
            env: {
              example: {
                'API_KEY': 'second-value',
              },
            },
            postInstallSteps: [],
          },
        },
      ];

      const merged = mergeEnvTargets(recipes);

      // First one wins
      expect(merged.example['API_KEY']).toBe('first-value');
    });
  });

  describe('mergePostInstallSteps', () => {
    it('should concatenate steps in recipe order', () => {
      const merged = mergePostInstallSteps(mockRecipes);

      expect(merged).toContain('npm install');
      expect(merged).toContain('npm run dev');
      expect(merged).toContain('npx prisma generate');
      expect(merged).toContain('npx prisma db push');
      expect(merged).toContain('Set up Stripe webhook endpoint');
    });

    it('should remove duplicate steps', () => {
      const recipes: ExportRecipe[] = [
        {
          id: 'recipe-1',
          version: '1.0.0',
          appliesWhen: () => true,
          targets: {
            packageJson: { deps: {}, devDeps: {}, scripts: {} },
            files: [],
            env: { example: {} },
            postInstallSteps: ['npm install', 'npm run dev'],
          },
        },
        {
          id: 'recipe-2',
          version: '1.0.0',
          appliesWhen: () => true,
          targets: {
            packageJson: { deps: {}, devDeps: {}, scripts: {} },
            files: [],
            env: { example: {} },
            postInstallSteps: ['npm install', 'npm run build'], // Duplicate npm install
          },
        },
      ];

      const merged = mergePostInstallSteps(recipes);

      // Should only have one 'npm install'
      const installCount = merged.filter((s) => s === 'npm install').length;
      expect(installCount).toBe(1);
    });

    it('should maintain order of steps', () => {
      const merged = mergePostInstallSteps(mockRecipes);

      const installIndex = merged.indexOf('npm install');
      const devIndex = merged.indexOf('npm run dev');
      const generateIndex = merged.indexOf('npx prisma generate');

      // npm install should come before npm run dev
      expect(installIndex).toBeLessThan(devIndex);
      // npm run dev should come before prisma generate
      expect(devIndex).toBeLessThan(generateIndex);
    });
  });

  describe('mergeDocsLinks', () => {
    it('should collect all unique documentation links', () => {
      const recipes: ExportRecipe[] = [
        {
          id: 'recipe-1',
          version: '1.0.0',
          appliesWhen: () => true,
          targets: {
            packageJson: { deps: {}, devDeps: {}, scripts: {} },
            files: [],
            env: { example: {} },
            postInstallSteps: [],
            docsLinks: ['https://nextjs.org/docs', 'https://react.dev'],
          },
        },
        {
          id: 'recipe-2',
          version: '1.0.0',
          appliesWhen: () => true,
          targets: {
            packageJson: { deps: {}, devDeps: {}, scripts: {} },
            files: [],
            env: { example: {} },
            postInstallSteps: [],
            docsLinks: ['https://prisma.io/docs', 'https://nextjs.org/docs'], // Duplicate
          },
        },
      ];

      const merged = mergeDocsLinks(recipes);

      expect(merged).toHaveLength(3);
      expect(merged).toContain('https://nextjs.org/docs');
      expect(merged).toContain('https://react.dev');
      expect(merged).toContain('https://prisma.io/docs');
    });
  });

  describe('generateExport', () => {
    it('should generate all required files', async () => {
      const tools = [mockTools[0], mockTools[2], mockTools[3]]; // nextjs + postgres + prisma
      const diagnostics: Diagnostic[] = [];

      const exportData = await generateExport(tools, diagnostics, 'zip', '1.0.0');

      // Should have: package.json, .env.example, README.md, export-log.json, config files
      expect(exportData.files.length).toBeGreaterThanOrEqual(4);
      expect(exportData.files.some((f) => f.path === 'package.json')).toBe(true);
      expect(exportData.files.some((f) => f.path === '.env.example')).toBe(true);
      expect(exportData.files.some((f) => f.path === 'README.md')).toBe(true);
      expect(exportData.files.some((f) => f.path === 'export-log.json')).toBe(true);
    });

    it('should include export metadata', async () => {
      const tools = [mockTools[0]]; // nextjs
      const diagnostics: Diagnostic[] = [];

      const exportData = await generateExport(tools, diagnostics, 'zip', '1.0.0');

      expect(exportData.meta).toBeDefined();
      expect(exportData.meta.version).toBe('1.0.0');
      expect(exportData.meta.recipeOrder).toBeDefined();
      expect(exportData.meta.generatedAt).toBeDefined();
      expect(Array.isArray(exportData.meta.recipeOrder)).toBe(true);
    });

    it('should include export log', async () => {
      const tools = [mockTools[0]]; // nextjs
      const diagnostics: Diagnostic[] = [];

      const exportData = await generateExport(tools, diagnostics, 'zip', '1.0.0');

      expect(exportData.log).toBeDefined();
      expect(exportData.log.appliedRecipes).toBeDefined();
      expect(exportData.log.skippedRecipes).toBeDefined();
      expect(exportData.log.warnings).toBeDefined();
    });

    it('should generate README with required sections', async () => {
      const tools = [mockTools[0]]; // nextjs
      const diagnostics: Diagnostic[] = [];

      const exportData = await generateExport(tools, diagnostics, 'zip', '1.0.0');

      const readme = exportData.files.find((f) => f.path === 'README.md');
      expect(readme).toBeDefined();
      expect(readme?.content).toContain('Overview');
      expect(readme?.content).toContain('Prerequisites');
      expect(readme?.content).toContain('Install');
    });

    it('should include warnings in README Caveats section', async () => {
      const tools = [mockTools[0]]; // nextjs
      const diagnostics: Diagnostic[] = [
        {
          id: 'warning-1',
          level: 'warning',
          category: 'conflict',
          message: 'This is a test warning',
          weight: -5,
        },
      ];

      const exportData = await generateExport(tools, diagnostics, 'zip', '1.0.0');

      const readme = exportData.files.find((f) => f.path === 'README.md');
      expect(readme?.content).toContain('Caveats');
      expect(readme?.content).toContain('This is a test warning');
    });

    it('should verify deterministic output for same selections', async () => {
      const tools = [mockTools[0], mockTools[2], mockTools[3]]; // nextjs + postgres + prisma
      const diagnostics: Diagnostic[] = [];

      const export1 = await generateExport(tools, diagnostics, 'zip', '1.0.0');
      const export2 = await generateExport(tools, diagnostics, 'zip', '1.0.0');

      // Recipe order should be the same
      expect(export1.meta.recipeOrder).toEqual(export2.meta.recipeOrder);

      // File count should be the same
      expect(export1.files.length).toBe(export2.files.length);

      // File paths should be the same
      const paths1 = export1.files.map((f) => f.path).sort();
      const paths2 = export2.files.map((f) => f.path).sort();
      expect(paths1).toEqual(paths2);
    });
  });

  describe('generateExportAsText', () => {
    it('should generate copyable text format', async () => {
      const tools = [mockTools[0]]; // nextjs
      const diagnostics: Diagnostic[] = [];

      const exportData = await generateExport(tools, diagnostics, 'zip', '1.0.0');
      const text = generateExportAsText(exportData);

      expect(text).toContain('# StackFast Export');
      expect(text).toContain('Generated:');
      expect(text).toContain('Version:');
      expect(text).toContain('Recipes:');
      expect(text).toContain('## File: package.json');
      expect(text).toContain('## File: README.md');
    });
  });
});
