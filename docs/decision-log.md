# Decision log

## Path and framework (2026-12-26)

- **Path:** build on FixList instead of starting fresh. My reason: "its already something I want to use and I think that the models and schemas I designed already provide a good skeleton and I want to improve on it."
- **Features chosen:** dashboard summary, job dates with an upcoming list, and a customers page with editing.
- **Frameworks, kept from the existing project:** Next.js (App Router, TypeScript) for the frontend, Express for the backend, MongoDB with Mongoose for the data.

## Blueprint decisions

| Blueprint | My pick | Instead of | Trade-off I accept | Why, in my words |
|---|---|---|---|---|
| System diagram | A separate Express backend | Everything inside Next.js | Two apps to run, and CORS to set up | _to add_ |
| Data model | Save a job's date as just the day, like `2026-12-27` | A full date and time | It can't store a time of day | _to add_ |
| API design | The server adds up the dashboard totals | The browser adds them up | One extra endpoint | _to add_ |
| Component tree | Go to the dashboard after login | Go to My jobs | The page is mostly placeholders until the totals are built | _to add_ |

## Changes I asked for

- Track what I spend on a job, like materials: a new optional `cost` field on Job.

## Code compared with the blueprints (2026-12-31)

I compared every field, route and page after scaffolding: 16 fields, 18 routes and 11 pages. There were no mismatches left.

Differences found and settled along the way:

- **No place for costs.** The first data model only had `price`, but I also want to track what I spend. Added `cost` to the blueprint and the Job schema.
- **The health check was at `/health`, but the design says `/api/health`.** Both addresses now work, because the live-site check scripts use the old one.
- **Login opened My jobs, but I picked the dashboard.** Login and the home page now go to `/dashboard`. `BUILD_PLAN.md` still describes the older behavior.

Not built yet, on purpose: the four routes marked *New* answer 501, and `scheduledDate` and `cost` are in the schema but not in the job form or routes.

## Second, deeper check (2026-12-31)

This time I also checked required fields and defaults, called every endpoint except a real photo upload and the admin list as an admin, and compared component and middleware names. Two mismatches, both in the blueprints rather than the code, recorded here before fixing:

1. **`LoadState` was missing from the component tree.** It shows the loading and error messages on pages that load data.
2. **`receivePhoto` was missing from the system diagram.** It checks each photo's size and real file type before it's stored.

Both are working code from before today, so the fix was to add them to the blueprints, not remove them.
