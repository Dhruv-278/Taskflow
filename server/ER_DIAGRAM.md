
# TaskFlow — Entity Relationship Diagram

```mermaid
erDiagram
    User {
        String id PK
        String email UK
        String name
        String passwordHash
        DateTime createdAt
        DateTime updatedAt
    }

    Organization {
        String id PK
        String name
        String slug UK
        DateTime createdAt
        DateTime updatedAt
    }

    Membership {
        String id PK
        String userId FK
        String organizationId FK
        Role role
        DateTime createdAt
        DateTime updatedAt
    }

    Invite {
        String id PK
        String email
        String organizationId FK
        Role role
        String token UK
        DateTime expiresAt
    }

    Project {
        String id PK
        String name
        String description
        String organizationId FK
    }

    Task {
        String id PK
        String title
        String description
        TaskStatus status
        TaskPriority priority
        Int position
        DateTime dueDate
        String projectId FK
        String creatorId FK
        String assigneeId FK
    }

    Comment {
        String id PK
        String body
        String taskId FK
        String authorId FK
    }

    Attachment {
        String id PK
        String url
        String fileName
        String mimeType
        Int size
        String taskId FK
        String uploaderId FK
    }

    Notification {
        String id PK
        String userId FK
        String type
        String message
        DateTime readAt
        String taskId FK
    }

    ActivityLog {
        String id PK
        String action
        String entityType
        String entityId
        Json metadata
        String organizationId FK
        String actorId FK
    }

    RefreshToken {
        String id PK
        String tokenHash UK
        String userId FK
        DateTime expiresAt
        DateTime revokedAt
    }

    User ||--o{ Membership : belongs_to
    Organization ||--o{ Membership : has_members

    Organization ||--o{ Invite : sends
    Organization ||--o{ Project : owns

    Project ||--o{ Task : contains

    User ||--o{ Task : creates
    User o|--o{ Task : assigned_to

    Task ||--o{ Comment : has
    User ||--o{ Comment : writes

    Task ||--o{ Attachment : contains
    User ||--o{ Attachment : uploads

    User ||--o{ Notification : receives
    Task o|--o{ Notification : relates_to

    Organization ||--o{ ActivityLog : records
    User ||--o{ ActivityLog : performs

    User ||--o{ RefreshToken : owns
```
