# Performance

## Phase 1: Login images and asset caching (closed 2026-12-22)

Scope: images on `/login` and HTTP caching of build assets. No business logic, authentication logic, database, RLS, or migration changed.

### Image delivery

| Image | Before (PNG) | After (WebP) | Pixel size |
| --- | --- | --- | --- |
| Desktop background | 950,717 B | 115,836 B | 1211×807, unchanged |
| Mobile background | 345,869 B | 45,226 B | 393×852, unchanged |
| Faculty logo | 597,481 B | 52,776 B | 1995×788 → 560×221 |
| University logo | 96,634 B | 16,618 B | 2460×1515 → 492×303 |
| IT logo | 118,631 B | 96,264 B | 432×343, unchanged |
| **Total** | **2,109,332 B** | **326,720 B** | |

- The WebP files live in `src/assets/login/`, so Vite gives them content-hashed names. Logos are lossless; backgrounds are lossy (about 40 dB PSNR against the originals).
- The CSS breakpoint at 700 px selects the background, so `/login` downloads one background per device.
- `vite.config.ts` injects a script that preloads the images on `/login` only. It must stay after the viewport meta tag, otherwise phones evaluate the media queries at the 980 px default width.
- On phones, the `/login` session-check screen uses the mobile artwork with a fade below the building. The project owner approved this visual change.

### Lighthouse results on Production

`/login`, Lighthouse 13.9.1, headless Chrome, one workstation, same day, median of 5 runs. Before is commit `a4a339c`; after is commit `a9240ef`.

| Metric | Mobile before | Mobile after | Desktop before | Desktop after |
| --- | --- | --- | --- | --- |
| Performance score | 75 | 96 | 95 | 100 |
| LCP | 9.16 s | 2.61 s | 1.48 s | 0.72 s |
| FCP | 1.22 s | 1.22 s | 0.47 s | 0.45 s |
| CLS | 0 | 0 | 0 | 0 |
| Total Blocking Time | 34 ms | 71 ms | 0 ms | 0 ms |
| Transferred data | 2,429 KB | 530 KB | 2,083 KB | 601 KB |

These are lab measurements, not field data from real users.

## Caching and asset routing

`vercel.json` is the source of these rules.

| Request | Response | `Cache-Control` |
| --- | --- | --- |
| Existing file under `/assets/` | The file | `public, max-age=31536000, immutable` |
| Missing file under `/assets/` | 404 from `api/asset-not-found.ts` | `no-store` |
| Application route such as `/login` or `/keys` | `index.html` | Vercel default, `public, max-age=0, must-revalidate` |
| Files from `public/`, such as `/images/*` | The file | Vercel default, `public, max-age=0, must-revalidate` |

How it works:

1. The `headers` rule marks every `/assets/*` path as immutable, **including 404 responses**.
2. Vercel serves an existing file before it applies rewrites.
3. A rewrite sends the remaining `/assets/*` requests to `api/asset-not-found.ts`. The function's `Cache-Control: no-store` overrides the header from `vercel.json`.
4. The SPA rewrite excludes `/assets/`, so a missing asset never returns `index.html`.

Rules for future changes:

- Put only content-hashed build output under `/assets/`. A file with a fixed name there would be cached for a year and could not be updated.
- Do not remove the function or its rewrite while the immutable header exists. A browser could then keep a 404 for a year.
- Do not create application routes under `/assets/`.
- `vite preview` does not apply `vercel.json`. Verify header and routing changes on a Vercel Preview deployment with `curl -I`. `src/vercel-config.test.ts` checks the rule patterns and the function, not Vercel's behavior.

## Verification record

### Automated checks (commit `a9240ef`, before merge)

| Check | Result |
| --- | --- |
| `npm run typecheck` | Passed |
| `npm run test` | Passed: 58 files, 378 tests |
| `npm run lint` | Passed |
| `npm run build` | Passed, with the existing warning for a chunk over 500 kB |
| `npm audit` | 0 vulnerabilities |

### Production smoke test (unauthenticated)

Passed: direct URL and refresh on desktop and emulated mobile; redirect of signed-out visitors from staff routes to `/login`; wrong-password message; Google sign-in reaching Google's page with a Production `redirect_to`; one background per device at five viewport sizes; cache headers on 9 hashed assets; 404 with `no-store` for missing assets; no console errors, network errors, or Vercel runtime errors on the pages and time window checked.

### User acceptance testing

The project owner reported that all requested items passed. The agent did not observe these tests, and the accounts, devices, and browsers used are not recorded.

- Preview: authentication UAT with real accounts and a real mobile device.
- Production: email and password sign-in, Google sign-in from `/login` and `/keys`, Remember Me and sign-out, staff refresh on `/staff`, and Google sign-in on a real phone.

Preview deployments use the same Supabase environment variables as Production, so testing on Preview reads and writes Production data.

## Release record

| Commit | Content |
| --- | --- |
| `b57bf13` | Dependency lockfile refresh and `minimatch` override |
| `c582850` | Login image optimization and asset caching |
| `a9240ef` | Uncacheable 404 for missing assets |

`main` was fast-forwarded to `a9240ef` from the branch `perf/login-images-cache`.

| Production deployment | ID |
| --- | --- |
| Phase 1 release (`a9240ef`) | `dpl_QqChjU2snAyFQwPdEwcCW4umocn1` |
| Previous release (`a4a339c`) | `dpl_9ft7qpPe4MzuWuPjoJt8twfThP2o` |

A later commit, such as a documentation update, creates a newer Production deployment with a different ID.

### Rollback

1. Fast recovery: in Vercel, open Deployments, select `dpl_9ft7qpPe4MzuWuPjoJt8twfThP2o`, and choose **Instant Rollback**. Vercel then stops assigning the Production domain to new deployments until you promote one or undo the rollback. This also removes any later release.
2. Code revert, which keeps the dependency update:

   ```bash
   git switch main
   git pull --ff-only
   git revert --no-edit a9240ef c582850
   git push origin main
   ```

   Revert both commits together. Reverting only `a9240ef` brings back the year-long caching of 404 responses.

## Remaining risks

- Mobile LCP (2.61 s) is still above the 2.5 s "good" threshold.
- `asset-not-found` counts as a function invocation, so many requests for random `/assets/` paths add to usage.
- A signed-in visitor to `/login`, including one returning from Google, preloads images that may not be shown.
- Session-check screens outside `/login`, and `.role-page`, still use `public/images/login-background-desktop.png` (950,717 B).

## Deferred to Phase 2

Not started and not approved. Each item needs its own approval.

- Route-level lazy loading and code splitting. The main script is about 847 kB minified (235 kB gzip).
- Vendor chunk splitting.
- Move the remaining session-check and role screens to the WebP background.
- Remove unused originals. No reference was found in `src/`, `index.html`, `scripts/`, or `supabase/functions/` for `login-background-mobile.png`, `nbu-logo-white.png`, and `faculty-logo-placeholder.png` in `public/images/`. Check for external links before deleting them. `login-background-desktop.png`, `logo-it-key.png`, and `it-keyspace-brand.png` are still in use.
- Consider whether the unrouted embedded login form in `RoomCellActions` is still needed.
