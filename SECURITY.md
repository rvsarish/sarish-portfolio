# Security Policy

## Supported versions

Only the latest commit on `main` is supported.

## Reporting a vulnerability

This is a static personal site with no backend, no database, no user input
processing, and no secrets. If you nevertheless find a security issue — for
example a dependency CVE, an XSS vector in the generated metadata, or
something in the CI/deploy pipeline — please report it privately by opening
a [GitHub security advisory](https://github.com/rvsarish/sarishrv/security/advisories)
for this repository rather than filing a public issue.

## Scope notes

- There is no runtime surface beyond static HTML/CSS/JS on GitHub Pages.
- The build pipeline runs `npm ci` from a lockfile; dependency updates are
  handled through Dependabot.
- No mechanism in this repository requires or stores credentials.
