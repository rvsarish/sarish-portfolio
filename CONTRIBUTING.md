# Contributing

Thanks for considering a contribution. This is a small, deliberately
minimal personal site — before opening a PR, check the non-goals in
[`ARCHITECTURE.md`](./ARCHITECTURE.md) §2 (no backend, no analytics, no
3D/animation libraries, no new runtime dependencies without justification).

## Ground rules

1. `npm run check` (typecheck + lint + tests + build) must pass before you
   open a PR. A red CI is not a merge conflict; it is an unfinished PR.
2. Content edits go only in `src/assets/data.ts`; component edits never touch
   content (rules R-1, R-4 in ARCHITECTURE.md).
3. Every bug fix ships with a test that fails without the fix.
4. Commit messages state *why*, not what — the diff already says what.
5. Never commit PDFs, videos, font binaries, or any file over 1 MB.
6. No secrets, ever — none are needed by any mechanism in this repo.

## Workflow

1. Fork, then create a branch from `main`.
2. Make the smallest coherent change.
3. `npm ci && npm run check` locally.
4. Open a PR describing the motivation, not just the mechanics.

For architectural or scope questions, open an issue first — the migration
plan and normative rules in ARCHITECTURE.md §7 take precedence over ad-hoc
suggestions.
