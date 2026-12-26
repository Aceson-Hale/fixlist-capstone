FIXLIST CAPSTONE: BUILD PLAN

1. PATH

A: FixList is a job tracker for me, the handyman, and anyone who works for me, so we can follow every job from quote to done.

2. DATA MODEL

User
- name: String, required
- email: String, required, unique
- password: String, required, saved as a bcrypt hash
- role: String, "worker" or "admin", default "worker"

Customer
- userId: ObjectId, required, points to User (the person who added the customer)
- name: String, required
- phone: String, required

Job
- userId: ObjectId, required, points to User (the person who created the job)
- customerId: ObjectId, required, points to Customer
- title: String, required
- address: String, required
- status: String, "quoted", "scheduled" or "done", default "quoted"
- price: Number, optional, 0 or more
- imageUrl: String, optional, the photo's web address (not the photo itself)

How they connect
- One user has many customers and many jobs.
- One customer has many jobs.

3. ROUTES & SCREENS

Routes (Express + MongoDB)
- POST /signup: create an account (always a worker, even if the request asks for admin)
- POST /login: log in and get a token
- GET /customers: list my customers (token)
- POST /customers: add a customer (token)
- GET /jobs: list my jobs, with optional filters like /jobs?customerId=...&status=quoted (token)
- GET /jobs/:id: view one of my jobs (token)
- POST /jobs: create a job (token)
- PUT /jobs/:id: edit one of my jobs (token)
- DELETE /jobs/:id: delete one of my jobs (token)
- POST /jobs/:id/image: add or replace the photo on one of my jobs (token)
- GET /admin/jobs: list everyone's jobs with each worker's name, view only (token + admin)

Rules for the routes
- The server checks all input and answers 400 with a clear message.
- Workers can only use their own jobs and customers, and a job can only use one of that worker's customers. The admin list is the one exception, and it can't change anything.
- No token: 401. Not my job, or not an admin: 403.
- Photos must be PNG, JPG or WEBP, up to 5 MB. The server checks the file before storing it.
- The database address, token secret, photo storage keys and allowed frontend address are environment variables, never in the code.

Screens (Next.js)
- /signup: create an account
- /login: log in
- /jobs: my jobs, with a customer filter and a status filter
- /jobs/new: add a job, picking a customer from a list or adding a new one
- /jobs/[id]: view one job and its photo, with Edit, Delete and Upload photo buttons
- /jobs/[id]/edit: edit a job
- /admin: everyone's jobs, for the admin only
- / sends me to /jobs if I'm logged in, or /login if I'm not

Rules for the screens
- Every screen that loads data has loading, error and empty states.
- Every screen works on a phone.
- The photo upload shows "Uploading..." and the server's message if it fails.
- Every request for jobs, customers and photos sends the token. Log out is in the menu.

Going live
- Frontend on Vercel, backend on Render, database on MongoDB Atlas, photos on Cloudinary.

4. UNTAUGHT FEATURE

- What it is: an admin role, so I can see every worker's jobs on one page while each worker sees only their own.
- What I'll need to learn: I know most of the pieces and need to rework them, but I still need to learn how the server checks a user's role, and how to make the first admin safely.
