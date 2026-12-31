# API design

Base address: `http://localhost:4001` on this computer. All bodies and responses are JSON, except the photo upload.

**Status:** *Built* works today. *New* is designed but not built: its placeholder answers 501 "Not built yet".

**Shapes used below**
- `Customer` = `{ id, name, phone }`
- `Job` = `{ id, title, address, status, scheduledDate, price, cost, imageUrl, customer: Customer }` (`scheduledDate` and `cost` are new. The database has a place for them, but requests and responses don't use them yet)
- Every error = `{ error: "plain message" }`

## Public

| Method and URL | Body | Success | Errors | Status |
|---|---|---|---|---|
| GET /api/health | none | 200 `{ status, database }` | none | Built |
| GET /health | none | 200, same as above. Kept for the live-site check scripts | none | Built |
| POST /signup | `{ name, email, password }` | 201 `{ id, name, email }` | 400, 409 email used, 429 | Built |
| POST /login | `{ email, password }` | 200 `{ token, user: { id, name, email, role } }` | 400, 401, 429 | Built |

## Protected: needs a login token

All of these answer 401 without a valid token.

| Method and URL | Body | Success | Other errors | Limited to me by | Status |
|---|---|---|---|---|---|
| GET /customers | none | 200 `[Customer]` | none | search by my `userId` | Built |
| POST /customers | `{ name, phone }` | 201 `Customer` | 400, 409 duplicate | `userId` set from my token | Built |
| GET /customers/:id | none | 200 `Customer` | 400, 403, 404 | owner check | New |
| PUT /customers/:id | `{ name, phone }` | 200 `Customer` | 400, 403, 404, 409 duplicate | owner check | New |
| DELETE /customers/:id | none | 204 | 400, 403, 404, 409 still has jobs | owner check | Built |
| GET /jobs?customerId=&status= | none | 200 `[Job]` | 400 | search by my `userId` | Built |
| GET /jobs/upcoming?from=YYYY-MM-DD | none | 200 `[Job]`: scheduled, dated `from` or later, soonest first | 400 | search by my `userId` | New |
| GET /jobs/:id | none | 200 `Job` | 400, 403, 404 | owner check | Built |
| POST /jobs | `{ title, address, customerId, status?, scheduledDate?, price?, cost? }` | 201 `Job` | 400, 403 not my customer | `userId` set from my token | Built, except `scheduledDate` and `cost` |
| PUT /jobs/:id | same as POST | 200 `Job` | 400, 403, 404 | owner check | Built, except `scheduledDate` and `cost` |
| DELETE /jobs/:id | none | 204 | 400, 403, 404 | owner check | Built |
| POST /jobs/:id/image | photo file named `image` | 200 `Job` | 400, 403, 404, 502 storage problem | owner check | Built |
| GET /dashboard | none | 200 `{ quoted, scheduled, done }`, each `{ count, totalPrice, totalCost }` in dollars | none | adds up only my `userId` jobs | New |

`from` is the visitor's own date, because the server may be in another time zone. Jobs with no price or cost count as 0 in the totals.

## Admin only

| Method and URL | Body | Success | Errors | Limited by | Status |
|---|---|---|---|---|---|
| GET /admin/jobs | none | 200 `[Job + worker name]` | 401, 403 not an admin | role checked in the database, view only | Built |

## Every entity is covered

| Entity | Create | Read | Update | Delete |
|---|---|---|---|---|
| User | POST /signup | POST /login | not planned | not planned |
| Customer | POST /customers | GET /customers, GET /customers/:id | PUT /customers/:id | DELETE /customers/:id |
| Job | POST /jobs | GET /jobs, /jobs/upcoming, /jobs/:id, /dashboard | PUT /jobs/:id, POST /jobs/:id/image | DELETE /jobs/:id |
