---
name: Feature or enhancement
about: Propose a change to the site
labels: enhancement
---

**Motivation — what problem does this solve?**

<!-- Why is this needed? The diff already says what; tell us why. -->

**Have you checked ARCHITECTURE.md?**

- [ ] This is not on the non-goals list (no backend, no analytics, no 3D/animation libraries, no router until a second page exists).
- [ ] If this adds a runtime dependency, I have justified it against the remaining JS budget (~13 KB gzip).
- [ ] If this touches visitor-visible copy, the copy lives in `src/assets/data.ts` only.

**Verification**

- [ ] `npm run check` passes locally.

*(Maintainer note: if the monogram, palette, or headline changes, the rendered art — favicons, og-image — must be regenerated.)*
