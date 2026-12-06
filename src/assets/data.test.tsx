import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { siteContent } from '../assets/data';
import { transformMetadata } from '../metadata';
import { Education, Contact, Story } from '../widgets/Sections';

const originalInstitution = siteContent.education.institution;
const originalName = siteContent.profile.name;

afterEach(() => {
  siteContent.education.institution = originalInstitution;
  siteContent.profile.name = originalName;
});

describe('editable content', () => {
  it('renders a changed section value not present in original content.ts', () => {
    expect(siteContent.education.institution).toBe('St. Joseph’s College of Engineering');
    siteContent.education.institution = 'An edited institution name';
    render(<Education />);
    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent(siteContent.education.degree);
    expect(screen.getByText('An edited institution name')).toBeInTheDocument();
  });

  it('renders every linked contact destination from content methods', () => {
    render(<Contact />);
    for (const method of siteContent.contact.methods) {
      expect(screen.getByText(method.value)).toBeInTheDocument();
      if ('href' in method) {
        expect(screen.getByText(method.value).closest('a')).toHaveAttribute('href', method.href);
      }
    }
  });

  it('renders the original story location once', () => {
    render(<Story />);
    expect(document.querySelector('.location-line')).toHaveTextContent('BASED IN BENGALURU, INDIA');
    expect(screen.queryByText(/BENGALURU, INDIA\s+BENGALURU/i)).not.toBeInTheDocument();
  });

  it('provides a bundled asset URL or inline data URL for every logo', () => {
    const logos = [...siteContent.experience.roles, ...siteContent.experience.earlierRoles].map(({ logo }) => logo);
    expect(logos.every((logo) => logo && (/^(\/|https?:|file:|data:image\/)/.test(logo)))).toBe(true);
  });

  it('HTML-escapes metadata and fails on unknown placeholders', () => {
    siteContent.profile.name = '<script>alert("name")</script>';
    const html = transformMetadata('<meta content="%SITE_NAME%" />', siteContent);
    expect(html).toContain('&lt;script&gt;alert(&quot;name&quot;)&lt;/script&gt;');
    expect(html).not.toContain('<script>');
    expect(() => transformMetadata('%SITE_UNKNOWN%', siteContent)).toThrow('Unresolved site content metadata');
  });

  it('derives the social image from the configured site URL', () => {
    const html = transformMetadata('<meta content="%SITE_IMAGE%" />', siteContent);
    expect(html).toContain('https://rvsarish.github.io/sarish-portfolio/og-image.png');
  });

  it('generates Person structured data from the editable content', () => {
    const html = transformMetadata('<!-- %SITE_JSON_LD% -->', siteContent);
    const payload = html
      .replace(/^<script type="application\/ld\+json">/, '')
      .replace(/<\/script>$/, '');
    const schema = JSON.parse(payload);
    expect(schema['@type']).toBe('Person');
    expect(schema.name).toBe(siteContent.profile.name);
    expect(schema.jobTitle).toBe(siteContent.profile.role);
    expect(schema.url).toBe(siteContent.metadata.url);
    expect(schema.sameAs).toContain('https://github.com/rvsarish');
  });

  it('cannot break out of the JSON-LD script element', () => {
    siteContent.profile.name = '</script><img src=x onerror=alert(1)>';
    const html = transformMetadata('<!-- %SITE_JSON_LD% -->', siteContent);
    // Exactly one closing tag: the payload added none of its own.
    expect(html.match(/<\/script>/g)).toHaveLength(1);
    // Every angle bracket inside the payload is escaped, so no tag can form.
    const payload = html.replace(/^<script[^>]*>/, '').replace(/<\/script>$/, '');
    expect(payload).not.toMatch(/[<>]/);
    expect(payload).toContain('\\u003c/script\\u003e');
  });
});
