import { render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Hero } from './Hero';
import { siteContent } from '../data/data';

// jsdom throws "Not implemented" from getContext instead of returning null.
// Stub only this smoke test's canvas context so the compass can use its normal
// no-context fallback; no animation or canvas-rendering behavior is faked.

describe('Hero', () => {
  beforeAll(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });

  it('renders copy, compass shell, and controls without crashing', async () => {
    const { unmount } = render(<Hero />);

    expect(
      screen.getByRole('heading', { level: 1, name: /clarity into systems/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('group', { name: /working principles compass/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /advance the principles compass/i }),
    ).toBeInTheDocument();
    // The compass is a lazy chunk; its accessible image arrives async.
    expect(
      await screen.findByRole('img', { name: /working principles compass/i }),
    ).toBeInTheDocument();

    unmount();
  });

  it('does not instruct reduced-motion users to use disabled rotation controls', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }) as unknown as MediaQueryList);
    render(<Hero />);
    const compass = screen.getByRole('group');
    expect(compass).toHaveAccessibleName(siteContent.hero.compass.reducedMotionShellLabel);
    expect(compass).not.toHaveAccessibleName(/arrow keys/i);
  });
});
