import { describe, expect, it } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useReducedMotion } from './hooks';

describe('useReducedMotion', () => {
  it('returns false when the user has no reduced-motion preference', () => {
    const { result } = renderHook(() => useReducedMotion());
    expect(result.current).toBe(false);
  });
});
