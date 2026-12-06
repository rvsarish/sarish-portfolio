import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { Icon, ExternalLink } from './ui';
import { siteContent } from '../assets/data';

const skillGroups = siteContent.skills.groups;

// Skill-group icon names live in content data, not JSX literals, so a
// dead-code sweep that only scans .tsx strings can silently remove them.
// This test resolves every data-driven icon name against the component
// and fails if any is missing.

describe('Icon', () => {
  it('renders the skill-group icons referenced by content data', () => {
    for (const group of skillGroups) {
      const { container } = render(<Icon name={group.icon} />);
      // A missing icon renders an empty SVG (no paths).
      expect(
        container.querySelector('svg')?.innerHTML,
        `icon "${group.icon}" for group "${group.title}" is missing`,
      ).not.toBe('');
    }
  });

  it('renders every contact icon referenced by content data', () => {
    for (const method of siteContent.contact.methods) {
      const { container } = render(<Icon name={method.icon} />);
      expect(container.querySelector('svg')?.innerHTML).not.toBe('');
    }
  });

  it('renders the default ExternalLink icon', () => {
    const { container } = render(<ExternalLink href="https://github.com/rvsarish">GitHub</ExternalLink>);
    expect(container.querySelector('svg')?.innerHTML).not.toBe('');
  });
});
