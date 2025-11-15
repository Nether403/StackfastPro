import { describe, it, expect } from 'vitest';
import { cn } from '@/lib/utils';

describe('cn utility', () => {
  it('should merge class names correctly', () => {
    const result = cn('px-4', 'py-2', 'bg-blue-500');
    expect(result).toBe('px-4 py-2 bg-blue-500');
  });

  it('should handle conditional classes', () => {
    const result = cn('base-class', false && 'hidden', 'visible');
    expect(result).toBe('base-class visible');
  });

  it('should merge conflicting Tailwind classes correctly', () => {
    const result = cn('px-4', 'px-8');
    expect(result).toBe('px-8');
  });
});
