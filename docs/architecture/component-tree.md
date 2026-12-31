# Component tree

```text
RootLayout (app/layout.tsx)
├── Nav: links change with login and role
└── the current page
    ├── /                      sends me to /dashboard, or /login if logged out
    ├── /signup                AuthForm
    ├── /login                 AuthForm
    ├── /dashboard  (new)      RequireLogin → HealthStatus, DashboardSummary, UpcomingJobs
    ├── /jobs                  RequireLogin → JobList (filters), DeleteButton
    ├── /jobs/new              RequireLogin → JobForm
    ├── /jobs/[id]             RequireLogin → JobDetails, DeleteButton, JobPhoto
    ├── /jobs/[id]/edit        RequireLogin → JobForm
    ├── /customers  (new)      RequireLogin → CustomerList
    ├── /customers/[id]/edit (new)  RequireLogin → CustomerForm
    └── /admin                 RequireLogin → AllJobs
```

`LoadState` is shared: pages that load data show it while loading or if loading fails. `HealthStatus` shows its own messages.

## Where state lives

| State | Lives in |
|---|---|
| Login token and role | `localStorage`, through `lib/auth.ts` |
| Data loaded from the server | the component that shows it, through `lib/useLoad.ts` |
| Form text, errors, "Saving…" | the form component itself |
| Job filters | `JobList` |

There is no global store. Each page loads its own fresh data.

## Where API calls happen

The summary, upcoming list and edit customer form are placeholders for now, so they don't make their calls yet.

Every call goes through `apiFetch` in `lib/api.ts`, the only file that uses `fetch`. It adds the token and turns failures into plain messages.

| Screen | Endpoints |
|---|---|
| / | none |
| /signup | POST /signup |
| /login | POST /login |
| /dashboard | GET /api/health, GET /dashboard, GET /jobs/upcoming |
| /jobs | GET /jobs, GET /customers, DELETE /customers/:id |
| /jobs/new | GET /customers, POST /customers, POST /jobs |
| /jobs/[id] | GET /jobs/:id, DELETE /jobs/:id, POST /jobs/:id/image |
| /jobs/[id]/edit | GET /jobs/:id, GET /customers, POST /customers, PUT /jobs/:id |
| /customers | GET /customers |
| /customers/[id]/edit | GET /customers/:id, PUT /customers/:id |
| /admin | GET /admin/jobs |
