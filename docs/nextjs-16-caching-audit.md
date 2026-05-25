# Next.js 16 Caching Audit

## Executive Summary

- Overall verdict: the app is not currently statically rendering any App Router route in production. `npm --workspace web run build` completed and reported every route as `ƒ (Dynamic) server-rendered on demand`.
- Caching model: previous route-segment/fetch/revalidation model, not the Next.js 16 Cache Components model. `apps/web/next.config.mjs` does not enable `cacheComponents`, and there are no `"use cache"`, `cacheTag()`, `cacheLife()`, `revalidateTag()`, or `updateTag()` usages.
- Biggest risks:
  - Shared `Header` and `Footer` read request/session state via `headers()`, which makes otherwise static marketing/legal/service pages dynamic.
  - Many routes explicitly set `dynamic = "force-dynamic"`, including public pages that could be static, ISR, or cached.
  - Database data is request-time only. That is correct for private/member/admin data, but inefficient for public/catalog/editorial data.
  - Revalidation exists for some server actions, but the app mostly uses broad `revalidatePath()` and has no tag strategy for shared public data.
  - Several profile mutations that affect public profile surfaces do not call `revalidatePath()` themselves, which is harmless while everything is dynamic but becomes a stale-data bug once caching is introduced.
- Recommended priority fixes:
  1. Split public static shell from signed-in shell so `Header`/`Footer` no longer force all routes dynamic.
  2. Remove `force-dynamic` from routes that do not require per-request data.
  3. Add cached data functions for public/catalog/content data with stable tags.
  4. Add `revalidateTag()` or precise `revalidatePath()` calls to all profile/content mutations before enabling static/ISR behavior.
  5. Add a route classification test/script so accidental dynamic rendering is caught in CI.

## Route Matrix

| Route | Expected mode | Actual observed mode | Data sources | Cache mechanism | Revalidation mechanism | Issues | Recommended fix |
|---|---:|---:|---|---|---|---|---|
| `/`, `/become-a-tutor`, `/blogs`, `/tutor-courses`, `/video-courses`, `/knowledge-center`, `/company/faq`, `/company/contact-us` page shell | Static or ISR | Dynamic | Mostly static React/copy; root `Header`/`Footer` session lookup | None | None | Static pages become dynamic because shell reads session headers; `/` also has `force-dynamic` and redirect for signed-in users | Move auth-aware header/footer into a dynamic/authenticated group or client island; remove `force-dynamic` from public marketing pages |
| `/company/legal/[doc]` | Fully static | Dynamic | `LEGAL_DOC_TYPES`, local legal component | `generateStaticParams()` exists | None needed for local copy | Good page-level static setup is defeated by root layout session reads | Same shell split; optionally set `dynamicParams = false` |
| `/services/[slug]` | Fully static | Dynamic | Local `serviceSlugs` | `generateStaticParams()` exists | None needed | Good page-level static setup is defeated by root layout session reads | Same shell split; optionally set `dynamicParams = false` |
| `/company/subjects/[category]` | ISR or cached | Dynamic | DB: subject categories/subjects | None; explicit `force-dynamic` | None found | Catalog data likely changes rarely but is always request-time | Cache category/subject data and revalidate when subject admin data changes |
| `/tutor-search`, `/subjects/[subjectSlug]`, `/search`, `/search/tutors` | Dynamic/search-specific | Dynamic | Search params, DB search, redirects | None | Availability/favourite actions revalidate `/tutor-search` | Intentional dynamic due query-specific search; subject slug redirect can be dynamic | Keep dynamic unless moving to cached search metadata only |
| `/members/[memberId]` and public tutor booking/message/media routes | Mostly dynamic, with cached public profile portions possible | Dynamic | DB public profile, availability, reviews, favourite state, profile visit writes, session | None; explicit `force-dynamic` | Some related actions revalidate public profile paths | Mixed public data and per-user side effects prevent static rendering | Split public profile data from signed-in action state; cache public tutor profile by tutor/week and keep favourite/visit logic dynamic |
| `/knowledge-centre`, `/knowledge-centre/blogs/[blogId]`, `/knowledge-centre/courses/[courseId]` | Public content should be ISR/cached; private/editor should be dynamic | Dynamic | DB knowledge centre content, session access rules, search params | None; many routes `force-dynamic` | `revalidatePath("/knowledge-centre")` and detail paths for blogs only | No tag/life strategy; course detail revalidation appears incomplete | Separate public published content from signed-in/private access checks; add content tags |
| `/auth/*` | Dynamic where token/search/cookies are used; static for simple shells | Dynamic | Search params, cookies on sign-up, token/reset flows | None | Client `router.refresh()` in places | Dynamic mostly intentional; simple forgot/reset-sent pages only dynamic because shell | Keep request-specific auth routes dynamic; static shell split helps simple auth pages |
| `/member/**` | Dynamic/private | Dynamic | Session, DB, search params, mutations | None | Many server actions use `revalidatePath()` plus client `router.refresh()` | Dynamic is intentional for private dashboards | Keep dynamic; revalidation mainly supports post-mutation RSC refresh |
| `/admin/**` | Dynamic/private | Dynamic | Admin session, DB verification queues | None | Admin mutations update DB; revalidation not consistently broad | Dynamic intentional | Keep dynamic; add revalidation if admin actions affect cached public pages |
| `/api/**` | Dynamic/route-handler | Dynamic | Auth, DB, external APIs, request params | Mostly no-store where appropriate | Not applicable except mutation handlers | OK to be dynamic; notification endpoint explicitly no-store | Keep no-store on user-specific APIs |

Build output proof: `npm --workspace web run build` on Next.js `16.1.6` reported every app route as `ƒ`.

## Data Source Matrix

| Data source/function | Used by routes/components | Cache policy | Tags/life | Mutation source | Revalidation trigger | Issues |
|---|---|---:|---|---|---|---|
| `getSessionMemberContext()` | `Header`, `Footer`, `/`, most member/admin pages | Request-time via `headers()` | None | Auth/session changes | `router.refresh()` after sign-in/out | Forces global dynamic rendering when used in root layout |
| `getHeaderNotificationsData()` | `Header` for signed-in users | Request-time DB; client API no-store | None | Messages/bookings | `revalidatePath("/", "layout")` in several actions | Correctly private; should live in dynamic signed-in island |
| `getPublicTutorProfileData()` | `/members/[memberId]` | Request-time DB | None | profile/about/subjects/languages/qualifications/media/admin verification/reviews | Partial; availability/favourite revalidate public route, many profile mutations do not | Good candidate for tagged cache once per-user side effects are split |
| `getPublicMemberProfileData()` | `/members/[memberId]` parent/student view | Request-time DB | None | user detail/profile changes | Not consistently present | Same as public tutor profile |
| `getTutorSearchPageData()` | `/tutor-search` | Request-time DB/search params | None | availability/profile/favourites | Some `revalidatePath("/tutor-search")` | Search itself is dynamic; subject/options metadata can be cached |
| Subject/category options | company subjects, subject editor/search APIs | Request-time DB | None | subject/admin seed changes | None | Catalog data should be cached with subject/category tags |
| Knowledge centre search/detail services | `/knowledge-centre/**` | Request-time DB | None | blog/course/image/share/review actions | `revalidatePath("/knowledge-centre")`; blog detail only | Course detail/list tags missing; private/public content mixed |
| Availability services | profile, public booking, schedule | Request-time DB | None | availability actions, booking actions | Good path revalidation in `availability-actions.ts` | Suitable for short-lived cache by tutor/week if desired |
| Reviews data | profile/public profile and `/api/member/[userId]/reviews` | Initial server request plus client fetch for more | None | review inserts/seed/admin? | None found | If profile becomes cached, review mutations need public profile tag/path invalidation |
| Stripe/Google external APIs | auth/business flows | `cache: "no-store"` | None | External APIs | None | Correct: token/payment provider calls should not be cached |
| Header notifications API | client header | `cache: "no-store"` and response no-store | None | Messages/bookings | Client refresh/no-store | Correct for private notification counts |

## Findings

### High: Root header/footer make static routes dynamic

- Files: `apps/web/app/layout.tsx`, `apps/web/components/header.tsx`, `apps/web/components/footer.tsx`, `apps/web/lib/member/session-member.ts`
- Problem: the root layout always renders `Header` and `Footer`; both call `getSessionMemberContext()`, which calls `headers()`.
- Why it matters: every route inherits request-specific behavior, so the build output shows no static routes, even for legal/service/marketing pages with local-only content.
- Recommended change: introduce a public static shell for static routes and move auth-aware nav/notifications to a dynamic island or authenticated route group.

Example patch shape:

```diff
// apps/web/app/layout.tsx
- <Header />
+ <PublicHeader />
  {children}
- <Footer />
+ <PublicFooter />
```

Then use an authenticated/member layout or small client component to hydrate signed-in actions where needed.

### High: `force-dynamic` is applied broadly

- Files: `apps/web/app/page.tsx`, `apps/web/app/tutor-search/page.tsx`, `apps/web/app/subjects/[subjectSlug]/page.tsx`, `apps/web/app/company/subjects/[category]/page.tsx`, many member/admin pages.
- Problem: many pages force request-time rendering. Some are correct, but some public/catalog/content pages could be static or cached.
- Why it matters: route-level caching cannot work while `force-dynamic` remains.
- Recommended change: keep `force-dynamic` only on auth/private/search/mutation-dependent pages. Remove it from static pages after the shell split.

### Medium: Static dynamic routes are configured but still dynamic

- Files: `apps/web/app/company/legal/[doc]/page.tsx`, `apps/web/app/services/[slug]/page.tsx`
- Problem: both define `generateStaticParams()`, but build still marks them dynamic because inherited layout is dynamic.
- Why it matters: this hides good static work and makes future regressions easy to miss.
- Recommended change:

```diff
 export function generateStaticParams() {
   return Object.keys(serviceSlugs).map((slug) => ({ slug }));
 }
+export const dynamicParams = false;
```

Add the same pattern to legal docs if unknown docs should 404.

### Medium: No Cache Components or tag strategy

- Files: `apps/web/next.config.mjs`, data services under `apps/web/lib/**`
- Problem: Next 16 Cache Components are not enabled, and no tag-based cache invalidation exists.
- Why it matters: shared public data is either dynamic forever or would need broad path invalidation.
- Recommended change: choose one model deliberately:
  - conservative: stay with previous model, use route static/ISR plus `revalidatePath()`;
  - modern: enable `cacheComponents: true`, add `"use cache"`, `cacheLife()`, and `cacheTag()` around public data only.

### Medium: Public profile mutations do not consistently revalidate public profile surfaces

- Files: `apps/web/lib/member/qualification-actions.ts`, `apps/web/lib/member/subject-actions.ts`, `apps/web/lib/member/language-actions.ts`, `apps/web/lib/member/media-actions.ts`, `apps/web/lib/member/dbs-certificate-actions.ts`
- Problem: these actions mutate data that appears on `/member/[userId]/profile` and `/members/[memberId]`, but they do not call `revalidatePath()`.
- Why it matters: currently all dynamic, so the visible page refresh may still work via client navigation. If public profile caching is added, stale data will appear.
- Recommended change: add a shared helper such as `refreshTutorProfileSurfaces(userId)` and call it after successful mutations.

Example patch shape:

```diff
import { revalidatePath } from "next/cache";
import { memberProfileRoute, membersTutorProfileRoute } from "@/lib/member/profile-routes";

function refreshTutorProfileSurfaces(userId: number) {
  revalidatePath(memberProfileRoute(userId));
  revalidatePath(membersTutorProfileRoute(userId));
  revalidatePath("/tutor-search");
}
```

### Low: External fetches are appropriately no-store

- Files: `apps/web/lib/auth/google-auth-flow.ts`, `apps/web/lib/business/stripe.ts`, `apps/web/components/header-notifications-client.tsx`
- Problem: none.
- Why it matters: OAuth, Stripe, and private notification data should be request-time/no-store.
- Recommended change: keep this behavior.

### Low: Build has Windows standalone copy warnings

- Command: `npm --workspace web run build`
- Problem: build exits `0`, but Turbopack standalone tracing tries to copy files with `:` in generated filenames on Windows and logs `EINVAL`.
- Why it matters: local Windows production standalone output may be incomplete even though route classification was produced.
- Recommended change: verify Docker/Linux build for deploy, or check whether Webpack build avoids the Windows filename issue if local standalone output is required.

## Proposed Code Changes

1. Split auth-aware shell:
   - Add `PublicHeader`/`PublicFooter` with no `headers()`/DB calls.
   - Move signed-in notification/header state to member/admin layouts or a client island.
   - Remove global session lookup from root layout.

2. Make static routes explicitly static:
   - `/services/[slug]`: keep `generateStaticParams()`, add `dynamicParams = false`.
   - `/company/legal/[doc]`: keep `generateStaticParams()`, add `dynamicParams = false`.
   - Remove inherited dynamic shell first, then verify build output shows these as static.

3. Cache public catalog/content data:
   - `company-subjects`, subject options, level options: cache with `subjects`/`subject:{id}` tags or route-level ISR.
   - Knowledge Centre public published content: cache list and detail separately with `knowledge-centre`, `blog:{id}`, `course:{id}` tags.
   - Public tutor profile: cache only the public profile read model, not favourite state or profile visit recording.

4. Revalidation:
   - Add a shared profile revalidation helper for tutor profile mutations.
   - Add course detail invalidation to `refreshKnowledgeCentreSurfaces()`, not just blog detail.
   - Prefer tag invalidation when the same data is reused by search, public profile, and member profile.

5. Tests/scripts:
   - Add a script to parse `next build` route output and fail if expected static routes become dynamic.
   - Add integration tests for profile mutation -> public profile refresh once caching is enabled.

## Verification Plan

Commands run during audit:

```bash
npm --workspace web run build
```

Observed result:

```text
Route (app)
...
ƒ /become-a-tutor
ƒ /company/legal/[doc]
ƒ /services/[slug]
ƒ /members/[memberId]
...
ƒ  (Dynamic)  server-rendered on demand
```

Recommended verification after fixes:

```bash
npm --workspace web run build
```

Check that static candidates show as static/prerendered rather than `ƒ`.

```bash
NEXT_PRIVATE_DEBUG_CACHE=1 npm --workspace web run start
```

Manual checks:

1. Request `/services/courses` twice and confirm it is static/cached.
2. Request `/company/legal/terms` twice and confirm it is static/cached.
3. Update tutor subjects/languages/qualifications, then visit `/members/2` and confirm the public page updates after revalidation.
4. Update availability, then confirm `/members/2`, `/members/2/booking`, `/member/2/profile`, and `/tutor-search` refresh.
5. Create/update a Knowledge Centre blog/course and confirm list/detail pages update.
6. Confirm `/member/**`, `/admin/**`, auth token routes, Stripe/OAuth flows, notifications, and upload APIs remain dynamic/no-store.

Suggested route expectation script:

```js
// scripts/assert-next-route-modes.mjs
// Run `npm --workspace web run build`, capture stdout, and fail if routes such as
// /services/[slug] or /company/legal/[doc] are still marked `ƒ` after the shell split.
```

