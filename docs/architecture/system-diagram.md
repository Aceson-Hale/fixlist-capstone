# System diagram

```mermaid
flowchart LR
    subgraph Browser["Frontend: Next.js (port 3001)"]
        Pages["Pages and components"]
        Api["lib/api.ts: apiFetch"]
        Store["localStorage: login token and role"]
    end

    subgraph Server["Backend: Express (port 4001)"]
        Common["Every request: CORS check, then JSON reader"]
        Limit["rateLimit: 10 tries per 5 minutes"]
        Auth["requireAuth: checks the JWT"]
        Admin["requireAdmin: checks the role"]
        Public["GET /api/health and GET /health"]
        AuthRoutes["POST /signup, POST /login"]
        Photo["receivePhoto: checks size and file type"]
        MyRoutes["/jobs, /customers, /dashboard"]
        AdminRoutes["GET /admin/jobs"]
        Err["errorHandler"]
    end

    DB[("MongoDB: users, customers, jobs")]
    Cloud["Cloudinary: job photos"]

    Pages -->|"path, method, form data"| Api
    Store -->|"token"| Api
    Api -->|"HTTP request: JSON or photo, plus Bearer token"| Common
    Common -->|"no token needed"| Public
    Common -->|"name, email, password"| Limit
    Limit -->|"allowed tries only"| AuthRoutes
    Common -->|"Bearer token"| Auth
    Auth -->|"req.user.sub: my user id"| MyRoutes
    Auth -->|"req.user.sub: my user id"| Admin
    Admin -->|"admins only"| AdminRoutes
    Public -->|"asks: are we connected?"| DB
    AuthRoutes -->|"new user with hashed password, or email lookup"| DB
    MyRoutes -->|"queries limited to my userId"| DB
    AdminRoutes -->|"reads all jobs, changes nothing"| DB
    MyRoutes -->|"photo upload for my own job"| Photo
    Photo -->|"checked photo file"| Cloud
    Cloud -->|"photo web address"| MyRoutes
    MyRoutes -.->|"unexpected errors"| Err
    Server -->|"JSON and a status code"| Api
    Api -->|"data or a plain error message"| Pages
    AuthRoutes -.->|"login only: token and role, saved by lib/auth.ts"| Store
```

- The frontend and backend run on different origins (3001 and 4001 here, Vercel and Render live), so CORS is needed. Only the address in `CLIENT_URL` is allowed.
- The database address comes from `MONGODB_URI` in `server/.env`, which is never committed.
