import { describe, it, expect } from 'vitest';
import { generateExport } from '@/lib/export-generator';
import type { Tool, Diagnostic } from '@/types';

// Mock tools for consistent snapshot testing
const nextjs: Tool = {
  id: 'nextjs',
  name: 'Next.js',
  categoryId: 'frontend',
  description: 'The React Framework for the Web',
  tags: ['react', 'ssr', 'framework'],
  languages: ['typescript', 'javascript'],
  supports: {
    runtime: ['node', 'bun'],
  },
  integrations: ['vercel', 'tailwind', 'prisma'],
  docsUrl: 'https://nextjs.org/docs',
};

const postgres: Tool = {
  id: 'postgres',
  name: 'PostgreSQL',
  categoryId: 'database',
  description: 'The World\'s Most Advanced Open Source Relational Database',
  tags: ['sql', 'relational', 'database'],
  languages: ['sql'],
  supports: {},
  integrations: ['prisma'],
  docsUrl: 'https://www.postgresql.org/docs/',
};

const prisma: Tool = {
  id: 'prisma',
  name: 'Prisma',
  categoryId: 'orm',
  description: 'Next-generation ORM for Node.js & TypeScript',
  tags: ['orm', 'typescript', 'database'],
  languages: ['typescript'],
  supports: {
    dbs: ['postgres', 'mysql', 'mongodb'],
  },
  integrations: ['nextjs', 'postgres'],
  requires: {
    categoryId: 'database',
  },
  docsUrl: 'https://www.prisma.io/docs',
};

const vercel: Tool = {
  id: 'vercel',
  name: 'Vercel',
  categoryId: 'hosting',
  description: 'Deploy web projects with the best frontend developer experience',
  tags: ['hosting', 'serverless', 'deployment'],
  languages: ['typescript', 'javascript'],
  supports: {
    frameworks: ['nextjs', 'remix', 'astro'],
  },
  integrations: ['nextjs'],
  docsUrl: 'https://vercel.com/docs',
};

describe('Export Output Snapshots', () => {
  describe('Next.js + Prisma + Postgres stack', () => {
    it('should generate consistent package.json', async () => {
      const tools = [nextjs, postgres, prisma];
      const diagnostics: Diagnostic[] = [];

      const exportData = await generateExport(tools, diagnostics, 'zip', '1.0.0');

      const packageJson = exportData.files.find((f) => f.path === 'package.json');
      expect(packageJson).toBeDefined();

      // Parse and snapshot the package.json structure
      const parsed = JSON.parse(packageJson!.content);
      
      // Snapshot the structure (excluding dynamic values like name)
      expect({
        hasDependencies: Object.keys(parsed.dependencies || {}).sort(),
        hasDevDependencies: Object.keys(parsed.devDependencies || {}).sort(),
        hasScripts: Object.keys(parsed.scripts || {}).sort(),
        hasEngines: !!parsed.engines,
      }).toMatchSnapshot('nextjs-prisma-postgres-package-structure');

      // Verify key dependencies are present
      expect(parsed.dependencies).toHaveProperty('next');
      expect(parsed.dependencies).toHaveProperty('react');
      expect(parsed.dependencies).toHaveProperty('@prisma/client');
      expect(parsed.devDependencies).toHaveProperty('prisma');
      expect(parsed.devDependencies).toHaveProperty('typescript');
    });

    it('should generate consistent .env.example', async () => {
      const tools = [nextjs, postgres, prisma];
      const diagnostics: Diagnostic[] = [];

      const exportData = await generateExport(tools, diagnostics, 'zip', '1.0.0');

      const envExample = exportData.files.find((f) => f.path === '.env.example');
      expect(envExample).toBeDefined();

      // Snapshot the env file content
      expect(envExample!.content).toMatchSnapshot('nextjs-prisma-postgres-env-example');

      // Verify key variables are present
      expect(envExample!.content).toContain('DATABASE_URL');
    });

    it('should generate consistent README.md structure', async () => {
      const tools = [nextjs, postgres, prisma];
      const diagnostics: Diagnostic[] = [];

      const exportData = await generateExport(tools, diagnostics, 'zip', '1.0.0');

      const readme = exportData.files.find((f) => f.path === 'README.md');
      expect(readme).toBeDefined();

      // Extract section headers for snapshot
      const headers = readme!.content
        .split('\n')
        .filter((line) => line.startsWith('#'))
        .map((line) => line.trim());

      expect(headers).toMatchSnapshot('nextjs-prisma-postgres-readme-headers');

      // Verify required sections are present
      expect(readme!.content).toContain('## Overview');
      expect(readme!.content).toContain('## Prerequisites');
      expect(readme!.content).toContain('## Installation');
      expect(readme!.content).toContain('## Environment Variables');
      expect(readme!.content).toContain('## Documentation');
    });

    it('should generate consistent export-log.json', async () => {
      const tools = [nextjs, postgres, prisma];
      const diagnostics: Diagnostic[] = [];

      const exportData = await generateExport(tools, diagnostics, 'zip', '1.0.0');

      const exportLog = exportData.files.find((f) => f.path === 'export-log.json');
      expect(exportLog).toBeDefined();

      // Parse and snapshot the log structure
      const parsed = JSON.parse(exportLog!.content);

      expect({
        appliedRecipesCount: parsed.appliedRecipes?.length || 0,
        appliedRecipeIds: parsed.appliedRecipes?.map((r: any) => r.id).sort() || [],
        skippedRecipesCount: parsed.skippedRecipes?.length || 0,
        warningsCount: parsed.warnings?.length || 0,
      }).toMatchSnapshot('nextjs-prisma-postgres-export-log-structure');

      // Verify log structure
      expect(parsed).toHaveProperty('appliedRecipes');
      expect(parsed).toHaveProperty('skippedRecipes');
      expect(parsed).toHaveProperty('warnings');
      expect(Array.isArray(parsed.appliedRecipes)).toBe(true);
    });
  });

  describe('README with warnings', () => {
    it('should include Caveats section when warnings present', async () => {
      const tools = [nextjs];
      const diagnostics: Diagnostic[] = [
        {
          id: 'warning-1',
          level: 'warning',
          category: 'conflict',
          message: 'This configuration may have compatibility issues',
          weight: -5,
        },
        {
          id: 'warning-2',
          level: 'warning',
          category: 'requirement',
          message: 'Consider adding a database for production use',
          weight: -3,
        },
      ];

      const exportData = await generateExport(tools, diagnostics, 'zip', '1.0.0');

      const readme = exportData.files.find((f) => f.path === 'README.md');
      expect(readme).toBeDefined();

      // Snapshot the Caveats section
      const caveatsMatch = readme!.content.match(/## Caveats[\s\S]*?(?=\n## |$)/);
      expect(caveatsMatch).toBeDefined();
      expect(caveatsMatch![0]).toMatchSnapshot('readme-with-warnings-caveats-section');

      // Verify warnings are included
      expect(readme!.content).toContain('## Caveats');
      expect(readme!.content).toContain('compatibility issues');
      expect(readme!.content).toContain('Consider adding a database');
    });

    it('should not include Caveats section when no warnings', async () => {
      const tools = [nextjs];
      const diagnostics: Diagnostic[] = [];

      const exportData = await generateExport(tools, diagnostics, 'zip', '1.0.0');

      const readme = exportData.files.find((f) => f.path === 'README.md');
      expect(readme).toBeDefined();

      // Should not have Caveats section
      expect(readme!.content).not.toContain('## Caveats');
    });
  });

  describe('Deterministic output verification', () => {
    it('should produce identical output for same selections', async () => {
      const tools = [nextjs, postgres, prisma];
      const diagnostics: Diagnostic[] = [];

      // Generate export twice
      const export1 = await generateExport(tools, diagnostics, 'zip', '1.0.0');
      const export2 = await generateExport(tools, diagnostics, 'zip', '1.0.0');

      // Recipe order should be identical
      expect(export1.meta.recipeOrder).toEqual(export2.meta.recipeOrder);

      // File count should be identical
      expect(export1.files.length).toBe(export2.files.length);

      // File paths should be identical
      const paths1 = export1.files.map((f) => f.path).sort();
      const paths2 = export2.files.map((f) => f.path).sort();
      expect(paths1).toEqual(paths2);

      // File contents should be identical (excluding timestamps)
      for (let i = 0; i < export1.files.length; i++) {
        const file1 = export1.files.find((f) => f.path === paths1[i]);
        const file2 = export2.files.find((f) => f.path === paths2[i]);

        if (file1 && file2) {
          // For export-log.json, compare structure not exact content (has timestamps)
          if (file1.path === 'export-log.json') {
            const log1 = JSON.parse(file1.content);
            const log2 = JSON.parse(file2.content);
            expect(log1.appliedRecipes).toEqual(log2.appliedRecipes);
            expect(log1.skippedRecipes).toEqual(log2.skippedRecipes);
            expect(log1.warnings).toEqual(log2.warnings);
          } else {
            // Other files should be identical
            expect(file1.content).toBe(file2.content);
          }
        }
      }
    });

    it('should produce different output for different selections', async () => {
      const tools1 = [nextjs];
      const tools2 = [nextjs, postgres, prisma];
      const diagnostics: Diagnostic[] = [];

      const export1 = await generateExport(tools1, diagnostics, 'zip', '1.0.0');
      const export2 = await generateExport(tools2, diagnostics, 'zip', '1.0.0');

      // Recipe order should be different
      expect(export1.meta.recipeOrder).not.toEqual(export2.meta.recipeOrder);

      // File count may be different
      expect(export1.files.length).not.toBe(export2.files.length);

      // package.json should be different
      const pkg1 = export1.files.find((f) => f.path === 'package.json');
      const pkg2 = export2.files.find((f) => f.path === 'package.json');

      expect(pkg1?.content).not.toBe(pkg2?.content);
    });
  });

  describe('Export metadata', () => {
    it('should include consistent metadata structure', async () => {
      const tools = [nextjs, postgres, prisma];
      const diagnostics: Diagnostic[] = [];

      const exportData = await generateExport(tools, diagnostics, 'zip', '1.0.0');

      // Snapshot metadata structure (excluding dynamic timestamp)
      expect({
        hasRecipeOrder: Array.isArray(exportData.meta.recipeOrder),
        recipeOrderLength: exportData.meta.recipeOrder.length,
        version: exportData.meta.version,
        hasGeneratedAt: !!exportData.meta.generatedAt,
      }).toMatchSnapshot('export-metadata-structure');

      // Verify metadata fields
      expect(exportData.meta.recipeOrder).toBeDefined();
      expect(exportData.meta.version).toBe('1.0.0');
      expect(exportData.meta.generatedAt).toBeDefined();
      expect(new Date(exportData.meta.generatedAt).toString()).not.toBe('Invalid Date');
    });
  });

  describe('Complex stack combinations', () => {
    it('should handle Next.js + Vercel stack', async () => {
      const tools = [nextjs, vercel];
      const diagnostics: Diagnostic[] = [];

      const exportData = await generateExport(tools, diagnostics, 'zip', '1.0.0');

      const packageJson = exportData.files.find((f) => f.path === 'package.json');
      expect(packageJson).toBeDefined();

      const parsed = JSON.parse(packageJson!.content);
      expect(parsed.dependencies).toHaveProperty('next');
      expect(parsed.dependencies).toHaveProperty('react');
    });

    it('should handle minimal Next.js only stack', async () => {
      const tools = [nextjs];
      const diagnostics: Diagnostic[] = [];

      const exportData = await generateExport(tools, diagnostics, 'zip', '1.0.0');

      // Should still generate all required files
      expect(exportData.files.some((f) => f.path === 'package.json')).toBe(true);
      expect(exportData.files.some((f) => f.path === 'README.md')).toBe(true);
      expect(exportData.files.some((f) => f.path === 'export-log.json')).toBe(true);

      // Should have at least one applied recipe
      expect(exportData.log.appliedRecipes.length).toBeGreaterThan(0);
    });
  });
});
