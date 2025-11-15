import { describe, it, expect, beforeEach, vi, beforeAll } from 'vitest';
import { loadCatalog, clearCatalogCache, hasCachedCatalog } from '@/lib/catalog-loader';
import fs from 'fs';
import path from 'path';

// Mock fetch to load actual files from the file system
beforeAll(() => {
  global.fetch = vi.fn((url: string) => {
    const urlPath = url.toString().replace(/^\//, '');
    const filePath = path.join(process.cwd(), 'public', urlPath);
    
    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve(JSON.parse(content)),
        statusText: 'OK',
      } as Response);
    } catch (error) {
      return Promise.resolve({
        ok: false,
        statusText: 'Not Found',
      } as Response);
    }
  }) as any;
});

describe('catalog-loader', () => {
  beforeEach(() => {
    // Clear cache before each test
    clearCatalogCache();
  });

  it('should load catalog data successfully', async () => {
    const catalog = await loadCatalog();
    
    expect(catalog).toBeDefined();
    expect(catalog.categories).toBeInstanceOf(Array);
    expect(catalog.tools).toBeInstanceOf(Array);
    expect(catalog.rules).toBeInstanceOf(Array);
    expect(catalog.manifest).toBeDefined();
    
    // Verify we have the expected number of categories
    expect(catalog.categories).toHaveLength(10);
    
    // Verify categories have correct structure
    catalog.categories.forEach(category => {
      expect(category).toHaveProperty('id');
      expect(category).toHaveProperty('name');
      expect(category).toHaveProperty('description');
      expect(category).toHaveProperty('required');
      expect(category).toHaveProperty('cardinality');
      expect(category).toHaveProperty('order');
    });
    
    // Verify tools have correct structure
    expect(catalog.tools.length).toBeGreaterThan(0);
    catalog.tools.forEach(tool => {
      expect(tool).toHaveProperty('id');
      expect(tool).toHaveProperty('name');
      expect(tool).toHaveProperty('categoryId');
      expect(tool).toHaveProperty('description');
      expect(tool).toHaveProperty('tags');
      expect(tool).toHaveProperty('languages');
      expect(tool).toHaveProperty('supports');
      expect(tool).toHaveProperty('integrations');
    });
    
    // Verify rules have correct structure
    expect(catalog.rules.length).toBeGreaterThan(0);
    catalog.rules.forEach(rule => {
      expect(rule).toHaveProperty('id');
      expect(rule).toHaveProperty('version');
      expect(rule).toHaveProperty('kind');
    });
  });

  it('should cache catalog data in localStorage', async () => {
    expect(hasCachedCatalog()).toBe(false);
    
    await loadCatalog();
    
    expect(hasCachedCatalog()).toBe(true);
  });

  it('should use cached data on second load', async () => {
    // First load
    const catalog1 = await loadCatalog();
    
    // Mock fetch to verify it's not called again
    const fetchSpy = vi.spyOn(global, 'fetch');
    
    // Second load should use cache
    const catalog2 = await loadCatalog();
    
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(catalog2).toEqual(catalog1);
  });

  it('should clear cache when requested', async () => {
    await loadCatalog();
    expect(hasCachedCatalog()).toBe(true);
    
    clearCatalogCache();
    expect(hasCachedCatalog()).toBe(false);
  });

  it('should validate category IDs match canonical types', async () => {
    const catalog = await loadCatalog();
    
    const validCategoryIds = [
      'frontend',
      'runtime',
      'hosting',
      'database',
      'orm',
      'auth',
      'payments',
      'email',
      'storage',
      'styling',
    ];
    
    catalog.categories.forEach(category => {
      expect(validCategoryIds).toContain(category.id);
    });
    
    catalog.tools.forEach(tool => {
      expect(validCategoryIds).toContain(tool.categoryId);
    });
  });

  it('should have required categories with correct cardinality', async () => {
    const catalog = await loadCatalog();
    
    const requiredCategories = catalog.categories.filter(c => c.required);
    
    // Should have exactly 3 required categories
    expect(requiredCategories).toHaveLength(3);
    
    // Verify required categories
    const requiredIds = requiredCategories.map(c => c.id);
    expect(requiredIds).toContain('frontend');
    expect(requiredIds).toContain('runtime');
    expect(requiredIds).toContain('hosting');
    
    // Verify cardinality
    requiredCategories.forEach(category => {
      expect(category.cardinality).toBe('exactly-one');
    });
  });

  it('should have synergy rules with correct weights', async () => {
    const catalog = await loadCatalog();
    
    const synergyRules = catalog.rules.filter(r => r.kind === 'synergy');
    
    expect(synergyRules.length).toBeGreaterThan(0);
    
    synergyRules.forEach(rule => {
      if (rule.kind === 'synergy') {
        expect(rule.weight).toBeGreaterThan(0);
        expect(rule).toHaveProperty('toolA');
        expect(rule).toHaveProperty('toolB');
        expect(rule).toHaveProperty('reason');
      }
    });
  });

  it('should have Next.js + Vercel synergy with weight 12', async () => {
    const catalog = await loadCatalog();
    
    const nextjsVercelSynergy = catalog.rules.find(
      r => r.kind === 'synergy' && 
           r.id === 'synergy-nextjs-vercel'
    );
    
    expect(nextjsVercelSynergy).toBeDefined();
    if (nextjsVercelSynergy && nextjsVercelSynergy.kind === 'synergy') {
      expect(nextjsVercelSynergy.weight).toBe(12);
    }
  });

  it('should have Next.js + Tailwind synergy with weight 4', async () => {
    const catalog = await loadCatalog();
    
    const nextjsTailwindSynergy = catalog.rules.find(
      r => r.kind === 'synergy' && 
           r.id === 'synergy-nextjs-tailwind'
    );
    
    expect(nextjsTailwindSynergy).toBeDefined();
    if (nextjsTailwindSynergy && nextjsTailwindSynergy.kind === 'synergy') {
      expect(nextjsTailwindSynergy.weight).toBe(4);
    }
  });

  it('should have capabilityCompat rules with weight <= 8', async () => {
    const catalog = await loadCatalog();
    
    const capabilityRules = catalog.rules.filter(r => r.kind === 'capabilityCompat');
    
    expect(capabilityRules.length).toBeGreaterThan(0);
    
    capabilityRules.forEach(rule => {
      if (rule.kind === 'capabilityCompat') {
        expect(rule.weight).toBeLessThanOrEqual(8);
        expect(rule.weight).toBeGreaterThan(0);
      }
    });
  });
});
