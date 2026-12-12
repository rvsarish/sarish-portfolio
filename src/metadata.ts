import type { SiteContent } from './content';

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (character) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}[character]!));

/** Absolute URL of the social card, derived from the configured site URL. */
function socialImageUrl(siteUrl: string) {
  return new URL('og-image.png', siteUrl).href;
}

/** Escape a JSON payload so it stays inert inside a <script> element. */
function escapeJson(value: unknown) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

/**
 * Person schema for the portfolio owner. Limited to facts the site already
 * states; the page itself is the canonical description of the person.
 */
function personSchema(content: Pick<SiteContent, 'metadata' | 'profile' | 'links' | 'contact'>) {
  const { metadata, profile, links, contact } = content;
  const sameAs = contact.methods
    .map((method) => ('href' in method ? method.href : undefined))
    .filter((href): href is string => Boolean(href));

  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: profile.name,
    jobTitle: profile.role,
    url: metadata.url,
    image: socialImageUrl(metadata.url),
    description: metadata.description,
    sameAs: sameAs.length > 0 ? sameAs : [links.github.url],
    address: {
      '@type': 'PostalAddress',
      addressLocality: profile.location,
      addressCountry: profile.country ?? 'IN',
    },
  };
}

/** Convert a named metadata placeholder to an HTML-safe value. */
export function transformMetadata(
  html: string,
  content: Pick<SiteContent, 'metadata' | 'profile' | 'links' | 'contact'>,
) {
  const replacements: Record<string, string> = {
    '%SITE_TITLE%': content.metadata.title,
    '%SITE_DESCRIPTION%': content.metadata.description,
    '%SITE_SOCIAL_DESCRIPTION%': content.metadata.socialDescription,
    '%SITE_URL%': content.metadata.url,
    '%SITE_NAME%': content.profile.name,
    '%SITE_ROLE%': content.profile.role,
    '%SITE_IMAGE%': socialImageUrl(content.metadata.url),
    '%SITE_GITHUB%': content.links.github.url,
    '%SITE_LINKEDIN%':
      content.contact.methods.find((method) => method.icon === 'linkedin')?.href
      ?? content.links.github.url,
  };
  // Structured data is generated, not authored, so it cannot drift from the
  // copy in data.ts. Injected before the placeholder guard so the slot itself
  // is not mistaken for an unresolved token.
  const withJsonLd = html.replace(
    '<!-- %SITE_JSON_LD% -->',
    () => `<script type="application/ld+json">${escapeJson(personSchema(content))}</script>`,
  );
  const transformed = Object.entries(replacements).reduce(
    (result, [token, value]) => result.replaceAll(token, escapeHtml(value)),
    withJsonLd,
  );
  if (/%SITE_[A-Z_]+%/.test(transformed)) {
    throw new Error('Unresolved site content metadata in index.html');
  }
  return transformed;
}
