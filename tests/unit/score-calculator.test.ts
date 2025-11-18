import { describe, it, expect } from 'vitest';
import {
  calculateScore,
  applyCapabilityCompatCap,
  validateScoreBreakdown,
} from '@/engine/score-calculator';
import type { Diagnostic } from '@/types';

describe('Score Calculator', () => {
  describe('calculateScore', () => {
    it('should return base score of 50 with no diagnostics', () => {
      const result = calculateScore([]);

      expect(result.base).toBe(50);
      expect(result.total).toBe(50);
      expect(result.bonuses).toHaveLength(0);
      expect(result.penalties).toHaveLength(0);
    });

    it('should add bonuses to base score', () => {
      const diagnostics: Diagnostic[] = [
        {
          id: 'bonus-1',
          level: 'success',
          category: 'synergy',
          message: 'Bonus 1',
          weight: 10,
        },
        {
          id: 'bonus-2',
          level: 'success',
          category: 'synergy',
          message: 'Bonus 2',
          weight: 5,
        },
      ];

      const result = calculateScore(diagnostics);

      expect(result.total).toBe(65); // 50 + 10 + 5
      expect(result.bonuses).toHaveLength(2);
      expect(result.bonuses[0].weight).toBe(10);
      expect(result.bonuses[1].weight).toBe(5);
    });

    it('should subtract penalties from base score', () => {
      const diagnostics: Diagnostic[] = [
        {
          id: 'penalty-1',
          level: 'error',
          category: 'conflict',
          message: 'Penalty 1',
          weight: -15,
        },
        {
          id: 'penalty-2',
          level: 'error',
          category: 'conflict',
          message: 'Penalty 2',
          weight: -10,
        },
      ];

      const result = calculateScore(diagnostics);

      expect(result.total).toBe(25); // 50 - 15 - 10
      expect(result.penalties).toHaveLength(2);
      expect(result.penalties[0].weight).toBe(-15);
      expect(result.penalties[1].weight).toBe(-10);
    });

    it('should handle mixed bonuses and penalties', () => {
      const diagnostics: Diagnostic[] = [
        {
          id: 'bonus-1',
          level: 'success',
          category: 'synergy',
          message: 'Bonus',
          weight: 20,
        },
        {
          id: 'penalty-1',
          level: 'error',
          category: 'conflict',
          message: 'Penalty',
          weight: -10,
        },
      ];

      const result = calculateScore(diagnostics);

      expect(result.total).toBe(60); // 50 + 20 - 10
      expect(result.bonuses).toHaveLength(1);
      expect(result.penalties).toHaveLength(1);
    });

    it('should cap total bonuses at +40', () => {
      const diagnostics: Diagnostic[] = [
        {
          id: 'bonus-1',
          level: 'success',
          category: 'synergy',
          message: 'Bonus 1',
          weight: 30,
        },
        {
          id: 'bonus-2',
          level: 'success',
          category: 'synergy',
          message: 'Bonus 2',
          weight: 25,
        },
      ];

      const result = calculateScore(diagnostics);

      // Total bonuses = 55, but capped at 40
      expect(result.total).toBe(90); // 50 + 40
      expect(result.bonuses).toHaveLength(2);
    });

    it('should cap total penalties at -70', () => {
      const diagnostics: Diagnostic[] = [
        {
          id: 'penalty-1',
          level: 'error',
          category: 'conflict',
          message: 'Penalty 1',
          weight: -50,
        },
        {
          id: 'penalty-2',
          level: 'error',
          category: 'conflict',
          message: 'Penalty 2',
          weight: -40,
        },
      ];

      const result = calculateScore(diagnostics);

      // Total penalties = -90, but capped at -70
      // 50 - 70 = -20, clamped to 0
      expect(result.total).toBe(0);
      expect(result.penalties).toHaveLength(2);
    });

    it('should clamp final score to [0, 100]', () => {
      // Test lower bound
      const diagnostics1: Diagnostic[] = [
        {
          id: 'penalty-severe',
          level: 'error',
          category: 'conflict',
          message: 'Severe penalty',
          weight: -70,
        },
      ];

      const result1 = calculateScore(diagnostics1);
      expect(result1.total).toBe(0); // 50 - 70 = -20, clamped to 0

      // Test upper bound
      const diagnostics2: Diagnostic[] = [
        {
          id: 'bonus-large',
          level: 'success',
          category: 'synergy',
          message: 'Large bonus',
          weight: 60,
        },
      ];

      const result2 = calculateScore(diagnostics2);
      expect(result2.total).toBe(90); // 50 + 40 (capped) = 90
    });

    it('should ignore diagnostics with undefined weight', () => {
      const diagnostics: Diagnostic[] = [
        {
          id: 'no-weight',
          level: 'info',
          category: 'coverage',
          message: 'No weight',
        },
        {
          id: 'with-weight',
          level: 'success',
          category: 'synergy',
          message: 'With weight',
          weight: 10,
        },
      ];

      const result = calculateScore(diagnostics);

      expect(result.total).toBe(60); // 50 + 10
      expect(result.bonuses).toHaveLength(1);
    });

    it('should include reason and weight in breakdown', () => {
      const diagnostics: Diagnostic[] = [
        {
          id: 'bonus-1',
          level: 'success',
          category: 'synergy',
          message: 'Great synergy',
          weight: 12,
        },
        {
          id: 'penalty-1',
          level: 'error',
          category: 'conflict',
          message: 'Bad conflict',
          weight: -20,
        },
      ];

      const result = calculateScore(diagnostics);

      expect(result.bonuses[0].reason).toBe('Great synergy');
      expect(result.bonuses[0].weight).toBe(12);
      expect(result.penalties[0].reason).toBe('Bad conflict');
      expect(result.penalties[0].weight).toBe(-20);
    });
  });

  describe('applyCapabilityCompatCap', () => {
    it('should not modify diagnostics when total is <= 12', () => {
      const diagnostics: Diagnostic[] = [
        {
          id: 'compat-1',
          ruleId: 'capability-compat-1',
          level: 'info',
          category: 'synergy',
          message: 'Compat 1',
          weight: 6,
        },
        {
          id: 'compat-2',
          ruleId: 'capability-compat-2',
          level: 'info',
          category: 'synergy',
          message: 'Compat 2',
          weight: 5,
        },
      ];

      applyCapabilityCompatCap(diagnostics);

      expect(diagnostics[0].weight).toBe(6);
      expect(diagnostics[1].weight).toBe(5);
    });

    it('should scale down weights when total exceeds 12', () => {
      const diagnostics: Diagnostic[] = [
        {
          id: 'compat-1',
          ruleId: 'capability-compat-1',
          level: 'info',
          category: 'synergy',
          message: 'Compat 1',
          weight: 8,
        },
        {
          id: 'compat-2',
          ruleId: 'capability-compat-2',
          level: 'info',
          category: 'synergy',
          message: 'Compat 2',
          weight: 8,
        },
      ];

      applyCapabilityCompatCap(diagnostics);

      // Total was 16, should be scaled to 12
      // Scale factor = 12/16 = 0.75
      // 8 * 0.75 = 6
      expect(diagnostics[0].weight).toBe(6);
      expect(diagnostics[1].weight).toBe(6);

      // Verify total is 12
      const total = diagnostics.reduce((sum, d) => sum + (d.weight ?? 0), 0);
      expect(total).toBe(12);
    });

    it('should only affect capabilityCompat diagnostics', () => {
      const diagnostics: Diagnostic[] = [
        {
          id: 'compat-1',
          ruleId: 'capability-compat-1',
          level: 'info',
          category: 'synergy',
          message: 'Compat 1',
          weight: 10,
        },
        {
          id: 'synergy-1',
          ruleId: 'synergy-1',
          level: 'success',
          category: 'synergy',
          message: 'Synergy 1',
          weight: 10,
        },
        {
          id: 'compat-2',
          ruleId: 'capability-compat-2',
          level: 'info',
          category: 'synergy',
          message: 'Compat 2',
          weight: 10,
        },
      ];

      applyCapabilityCompatCap(diagnostics);

      // CapabilityCompat diagnostics should be scaled (total was 20, scaled to 12)
      expect(diagnostics[0].weight).toBe(6);
      expect(diagnostics[2].weight).toBe(6);

      // Synergy diagnostic should remain unchanged
      expect(diagnostics[1].weight).toBe(10);
    });

    it('should handle empty diagnostics array', () => {
      const diagnostics: Diagnostic[] = [];

      expect(() => applyCapabilityCompatCap(diagnostics)).not.toThrow();
    });

    it('should handle diagnostics with no capabilityCompat rules', () => {
      const diagnostics: Diagnostic[] = [
        {
          id: 'synergy-1',
          ruleId: 'synergy-1',
          level: 'success',
          category: 'synergy',
          message: 'Synergy 1',
          weight: 20,
        },
      ];

      applyCapabilityCompatCap(diagnostics);

      expect(diagnostics[0].weight).toBe(20);
    });

    it('should round weights to nearest integer', () => {
      const diagnostics: Diagnostic[] = [
        {
          id: 'compat-1',
          ruleId: 'capability-compat-1',
          level: 'info',
          category: 'synergy',
          message: 'Compat 1',
          weight: 7,
        },
        {
          id: 'compat-2',
          ruleId: 'capability-compat-2',
          level: 'info',
          category: 'synergy',
          message: 'Compat 2',
          weight: 7,
        },
        {
          id: 'compat-3',
          ruleId: 'capability-compat-3',
          level: 'info',
          category: 'synergy',
          message: 'Compat 3',
          weight: 7,
        },
      ];

      applyCapabilityCompatCap(diagnostics);

      // Total was 21, should be scaled to 12
      // Scale factor = 12/21 = 0.571...
      // 7 * 0.571 = 4 (rounded)
      expect(diagnostics[0].weight).toBe(4);
      expect(diagnostics[1].weight).toBe(4);
      expect(diagnostics[2].weight).toBe(4);
    });
  });

  describe('validateScoreBreakdown', () => {
    it('should validate correct score breakdown', () => {
      const breakdown = {
        base: 50,
        bonuses: [
          { reason: 'Bonus 1', weight: 10 },
          { reason: 'Bonus 2', weight: 5 },
        ],
        penalties: [
          { reason: 'Penalty 1', weight: -10 },
        ],
        total: 55, // 50 + 15 - 10
      };

      expect(validateScoreBreakdown(breakdown)).toBe(true);
    });

    it('should reject incorrect base', () => {
      const breakdown = {
        base: 60,
        bonuses: [],
        penalties: [],
        total: 60,
      };

      expect(validateScoreBreakdown(breakdown)).toBe(false);
    });

    it('should reject total bonuses > 40', () => {
      const breakdown = {
        base: 50,
        bonuses: [
          { reason: 'Bonus 1', weight: 30 },
          { reason: 'Bonus 2', weight: 20 },
        ],
        penalties: [],
        total: 90,
      };

      expect(validateScoreBreakdown(breakdown)).toBe(false);
    });

    it('should reject total penalties < -70', () => {
      const breakdown = {
        base: 50,
        bonuses: [],
        penalties: [
          { reason: 'Penalty 1', weight: -50 },
          { reason: 'Penalty 2', weight: -30 },
        ],
        total: 0,
      };

      expect(validateScoreBreakdown(breakdown)).toBe(false);
    });

    it('should reject total < 0', () => {
      const breakdown = {
        base: 50,
        bonuses: [],
        penalties: [
          { reason: 'Penalty 1', weight: -60 },
        ],
        total: -10,
      };

      expect(validateScoreBreakdown(breakdown)).toBe(false);
    });

    it('should reject total > 100', () => {
      const breakdown = {
        base: 50,
        bonuses: [
          { reason: 'Bonus 1', weight: 40 },
        ],
        penalties: [],
        total: 110,
      };

      expect(validateScoreBreakdown(breakdown)).toBe(false);
    });

    it('should reject incorrect total calculation', () => {
      const breakdown = {
        base: 50,
        bonuses: [
          { reason: 'Bonus 1', weight: 10 },
        ],
        penalties: [],
        total: 70, // Should be 60
      };

      expect(validateScoreBreakdown(breakdown)).toBe(false);
    });

    it('should validate breakdown with capped bonuses', () => {
      const breakdown = {
        base: 50,
        bonuses: [
          { reason: 'Bonus 1', weight: 25 },
          { reason: 'Bonus 2', weight: 15 },
        ],
        penalties: [],
        total: 90, // 50 + 40 (capped)
      };

      expect(validateScoreBreakdown(breakdown)).toBe(true);
    });

    it('should validate breakdown with capped penalties', () => {
      const breakdown = {
        base: 50,
        bonuses: [],
        penalties: [
          { reason: 'Penalty 1', weight: -50 },
          { reason: 'Penalty 2', weight: -20 },
        ],
        total: 0, // 50 - 70 (capped) = -20, clamped to 0
      };

      expect(validateScoreBreakdown(breakdown)).toBe(true);
    });
  });
});
