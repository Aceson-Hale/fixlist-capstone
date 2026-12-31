# Data model

Database: MongoDB, through Mongoose. The schemas are in `server/models/`.

```mermaid
erDiagram
    USER ||--o{ CUSTOMER : "owns (userId)"
    USER ||--o{ JOB : "owns (userId)"
    CUSTOMER ||--o{ JOB : "is used by (customerId)"
```

Every entity also has `_id` (ObjectId), `createdAt` and `updatedAt` (Date), added automatically.

## User

| Field | Type | Rules |
|---|---|---|
| name | String | required |
| email | String | required, unique, saved in lowercase |
| password | String | required, saved as a bcrypt hash, left out of searches by default |
| role | String | `worker` or `admin`, default `worker` |

## Customer

| Field | Type | Rules |
|---|---|---|
| userId | ObjectId → User | required, **the owner** |
| name | String | required |
| phone | String | required, the route checks for 10 to 15 digits |

## Job

| Field | Type | Rules |
|---|---|---|
| userId | ObjectId → User | required, **the owner** |
| customerId | ObjectId → Customer | required, must be one of the owner's customers |
| title | String | required |
| address | String | required |
| status | String | `quoted`, `scheduled` or `done`, default `quoted` |
| scheduledDate | String | **new**, optional, a day written `YYYY-MM-DD` |
| price | Number | optional, 0 or more: what I charge |
| cost | Number | **new**, optional, 0 or more: what I spend, like materials |
| imageUrl | String | optional, the photo's web address |

## Relationships and ownership

- One user has many customers and many jobs. One customer can have many jobs.
- Every customer and job saves its owner's id in `userId`. The server takes that id from the login token, never from the request body, so nobody can choose a different owner.
- The dashboard summary is calculated from jobs, so it needs no entity of its own.
