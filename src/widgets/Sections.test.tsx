import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { siteContent } from '../data/data';
import { Contact, Experience, FeaturedProject, Stack, Education, Story } from './Sections';

// Section numbering is derived from array position in two places
// (timeline items and note projects), so reordering or inserting content
// must never duplicate or skip a number. These tests pin the contract:
// numbers are sequential, unique, zero-padded, and consistent with the
// content arrays that drive them.

describe('section numbering', () => {
  it('numbers experience timeline items sequentially from 01', () => {
    render(<Experience />);
    const markers = [...document.querySelectorAll('.timeline-item .timeline-marker span')]
      .map((node) => node.textContent);
    const expected = siteContent.experience.roles.map((_, index) => String(index + 1).padStart(2, '0'));
    expect(markers).toEqual(expected);
    expect(new Set(markers).size).toBe(markers.length);
  });

  it('numbers note projects sequentially, continuing after the featured entry', () => {
    render(<FeaturedProject />);
    const featuredNumber = document.querySelector('.work-copy .section-index span')?.textContent;
    expect(featuredNumber).toBe('01');
    const noteNumbers = [...document.querySelectorAll('.work-note-head span:last-child')]
      .map((node) => node.textContent);
    const expected = siteContent.projects.entries
      .filter((project) => project.variant !== 'note')
      .slice(1)
      .map((_, index) => `0${index + 2}`);
    expect(noteNumbers).toEqual(expected);
    expect(new Set(noteNumbers).size).toBe(noteNumbers.length);
  });

  it('numbers skill groups sequentially from 01', () => {
    render(<Stack />);
    const numbers = [...document.querySelectorAll('.stack-card-heading small')]
      .map((node) => node.textContent);
    const expected = siteContent.skills.groups.map((_, index) => `0${index + 1}`);
    expect(numbers).toEqual(expected);
  });
});

// Each section mounts with a stable id that the navigation links to. A
// rename here breaks every nav anchor, so the id is pinned to the section
// component rather than to prose that is free to change.
describe('section anchors', () => {
  it.each([
    ['story', Story],
    ['experience', Experience],
    ['work', FeaturedProject],
    ['stack', Stack],
    ['education', Education],
    ['contact', Contact],
  ] as const)('renders section#%s', (id, Component) => {
    render(<Component />);
    expect(document.querySelector(`section#${id}`)).not.toBeNull();
  });
});

// CopyCard must copy through the async Clipboard API and, when that API is
// unavailable or fails, fall back to the hidden-textarea execCommand path.
describe('CopyCard clipboard behavior', () => {
  const findCopyButton = () => {
    // Click-to-copy methods are buttons; linked methods render anchors.
    const buttons = screen.queryAllByRole('button') as HTMLButtonElement[];
    const copyButton = buttons.find((button) => button.className.includes('contact-copy'));
    expect(copyButton).toBeDefined();
    return copyButton!;
  };

  it('copies the value and announces the copied state through the Clipboard API', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    render(<Contact />);
    const copyCard = findCopyButton();
    fireEvent.click(copyCard);
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(expect.stringMatching(/./));
    });
    await waitFor(() => {
      // The copied state appears in both the visible label and the
      // screen-reader status region — one announcement, two elements.
      expect(screen.getAllByText(siteContent.accessibility.copied).length).toBeGreaterThan(0);
    });
  });

  it('falls back to execCommand when the Clipboard API rejects', async () => {
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) } });
    const execCommand = vi.fn().mockReturnValue(true);
    document.execCommand = execCommand;
    render(<Contact />);
    const copyCard = findCopyButton();
    fireEvent.click(copyCard);
    await waitFor(() => {
      expect(execCommand).toHaveBeenCalledWith('copy');
    });
    await waitFor(() => {
      // The copied state appears in both the visible label and the
      // screen-reader status region — one announcement, two elements.
      expect(screen.getAllByText(siteContent.accessibility.copied).length).toBeGreaterThan(0);
    });
  });
});
