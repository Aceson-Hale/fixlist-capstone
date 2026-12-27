# FixList data model

```mermaid
erDiagram
    USER ||--o{ CUSTOMER : adds
    USER ||--o{ JOB : creates
    CUSTOMER ||--o{ JOB : "is used by"

    USER {
        ObjectId _id PK
        string name "required"
        string email UK "required"
        string password "required, bcrypt hash"
        string role "worker or admin, default worker"
        date createdAt
        date updatedAt
    }

    CUSTOMER {
        ObjectId _id PK
        ObjectId userId FK "required, who added them"
        string name "required"
        string phone "required, 10 to 15 digits"
        date createdAt
        date updatedAt
    }

    JOB {
        ObjectId _id PK
        ObjectId userId FK "required, who created it"
        ObjectId customerId FK "required"
        string title "required"
        string address "required"
        string status "quoted, scheduled or done"
        number price "optional, 0 or more"
        string imageUrl "optional, photo web address"
        date createdAt
        date updatedAt
    }
```

Every customer and job stores its owner's id (`userId`), so the server can check
whose it is before showing or changing it. Customers are kept separately from
jobs, so one customer can have many jobs without retyping their details.
