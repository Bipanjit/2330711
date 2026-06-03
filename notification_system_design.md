# Student Notification System Design

## Stage 1 — REST API Design

### Overview
A student notification API enables retrieving, creating, updating, deleting, and broadcasting notifications for a university/college platform. All endpoints require bearer authentication and return consistent notification objects with `ID`, `Type`, `Message`, `Timestamp`, and `isRead`.

### API Endpoints

#### 1. List all notifications for a student
- Method: `GET`
- URL: `/api/notifications/:studentId`
- Headers:
  - `Authorization: Bearer <token>`
  - `Content-Type: application/json`
- Query parameters:
  - `limit` (optional, integer, default: 20)
  - `page` (optional, integer, default: 1)
  - `notification_type` (optional, `Event|Result|Placement`)
- Response body:
  ```json
  {
    "notifications": [
      {
        "ID": "uuid",
        "Type": "Event",
        "Message": "string",
        "Timestamp": "YYYY-MM-DD HH:mm:ss",
        "isRead": false
      }
    ],
    "page": 1,
    "limit": 20,
    "total": 100
  }
  ```
- Status codes:
  - `200 OK` when notifications are returned
  - `401 Unauthorized` when auth is missing or invalid
  - `404 Not Found` when the student does not exist

#### 2. List unread notifications for a student
- Method: `GET`
- URL: `/api/notifications/:studentId/unread`
- Headers:
  - `Authorization: Bearer <token>`
  - `Content-Type: application/json`
- Response body:
  ```json
  {
    "notifications": [
      {
        "ID": "uuid",
        "Type": "Placement",
        "Message": "string",
        "Timestamp": "YYYY-MM-DD HH:mm:ss",
        "isRead": false
      }
    ]
  }
  ```
- Status codes:
  - `200 OK`
  - `401 Unauthorized`
  - `404 Not Found`

#### 3. Create a new notification
- Method: `POST`
- URL: `/api/notifications`
- Headers:
  - `Authorization: Bearer <token>`
  - `Content-Type: application/json`
- Request body:
  ```json
  {
    "studentId": "string",
    "type": "Event | Result | Placement",
    "message": "string"
  }
  ```
- Response body:
  ```json
  {
    "success": true,
    "notification": {
      "ID": "uuid",
      "Type": "Event",
      "Message": "string",
      "Timestamp": "YYYY-MM-DD HH:mm:ss",
      "isRead": false
    }
  }
  ```
- Status codes:
  - `201 Created` when notification is created
  - `400 Bad Request` for validation errors
  - `401 Unauthorized`
  - `404 Not Found` if studentId is invalid

#### 4. Mark a notification as read
- Method: `PATCH`
- URL: `/api/notifications/:notificationId/read`
- Headers:
  - `Authorization: Bearer <token>`
  - `Content-Type: application/json`
- Response body:
  ```json
  {
    "success": true,
    "updated": {
      "ID": "uuid",
      "Type": "Result",
      "Message": "string",
      "Timestamp": "YYYY-MM-DD HH:mm:ss",
      "isRead": true
    }
  }
  ```
- Status codes:
  - `200 OK`
  - `400 Bad Request`
  - `401 Unauthorized`
  - `404 Not Found`

#### 5. Mark all notifications for a student as read
- Method: `PATCH`
- URL: `/api/notifications/:studentId/read-all`
- Headers:
  - `Authorization: Bearer <token>`
  - `Content-Type: application/json`
- Response body:
  ```json
  {
    "success": true,
    "updatedCount": 12
  }
  ```
- Status codes:
  - `200 OK`
  - `401 Unauthorized`
  - `404 Not Found`

#### 6. Delete a single notification
- Method: `DELETE`
- URL: `/api/notifications/:notificationId`
- Headers:
  - `Authorization: Bearer <token>`
  - `Content-Type: application/json`
- Response body:
  ```json
  {
    "success": true
  }
  ```
- Status codes:
  - `200 OK`
  - `401 Unauthorized`
  - `404 Not Found`

#### 7. Notify all students
- Method: `POST`
- URL: `/api/notifications/notify-all`
- Headers:
  - `Authorization: Bearer <token>`
  - `Content-Type: application/json`
- Request body:
  ```json
  {
    "message": "string",
    "type": "Event | Result | Placement"
  }
  ```
- Response body:
  ```json
  {
    "success": true,
    "sentCount": 50000
  }
  ```
- Status codes:
  - `200 OK`
  - `400 Bad Request`
  - `401 Unauthorized`

#### 8. Register a new student account
- Method: `POST`
- URL: `/auth/register`
- Headers:
  - `Content-Type: application/json`
- Request body:
  ```json
  {
    "name": "string",
    "studentId": "string",
    "email": "string",
    "password": "string",
    "preferences": ["Placement", "Result", "Event"]
  }
  ```
- Response body:
  ```json
  {
    "success": true,
    "message": "Registration successful. Please login."
  }
  ```
- Status codes:
  - `201 Created`
  - `400 Bad Request`
  - `409 Conflict` when email already exists

#### 9. Login a student
- Method: `POST`
- URL: `/auth/login`
- Headers:
  - `Content-Type: application/json`
- Request body:
  ```json
  {
    "email": "string",
    "password": "string"
  }
  ```
- Response body:
  ```json
  {
    "success": true,
    "token": "string",
    "student": {
      "studentId": "string",
      "name": "string",
      "email": "string",
      "preferences": ["Placement", "Result", "Event"]
    }
  }
  ```
- Status codes:
  - `200 OK`
  - `400 Bad Request`
  - `401 Unauthorized`

### Real-time Notification Mechanism
- Mechanism: **WebSockets (Socket.io)**
- Justification: WebSockets provide bidirectional, low-latency delivery and are ideal for delivering live notifications to students without polling. Socket.io also handles reconnection logic, room management, and message delivery across modern browsers.
- Behavior:
  1. Client authenticates and connects with a token.
  2. On login, the client emits `join_room` with `studentId`.
  3. Server joins the socket to a room named after `studentId`.
  4. When a new notification arrives, server emits `new_notification` to that room.
- Payload:
  ```json
  {
    "ID": "uuid",
    "Type": "Placement",
    "Message": "New internship opportunity posted.",
    "Timestamp": "2026-06-03 15:40:00",
    "isRead": false
  }
  ```

## Stage 2 — Database Design

### Recommended Database
- Recommended database: **PostgreSQL**
- Justification: Structured notification data with relationships to students, strong ACID guarantees, rich indexing, and efficient filtering make PostgreSQL the best fit. It also supports enums, composite indexes, partitioning, and read replicas for scaling.

### Schema
```sql
CREATE TYPE notification_type AS ENUM ('Event', 'Result', 'Placement');

CREATE TABLE students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  student_id VARCHAR(50) UNIQUE NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  preferences TEXT[] DEFAULT ARRAY['Placement','Result','Event']::TEXT[],
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  type notification_type NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_notifications_student_read_time
  ON notifications(student_id, is_read, created_at DESC);

CREATE INDEX idx_notifications_student_created
  ON notifications(student_id, created_at DESC);

CREATE INDEX idx_notifications_type_created
  ON notifications(type, created_at DESC);
```

### Scaling problems and solutions
1. Full table scans on unread and student-specific queries
   - Solution: composite index on `(student_id, is_read, created_at)`.
2. ORDER BY created_at without index
   - Solution: index `created_at` or include it in the composite index.
3. DELETE/UPDATE locking on large tables
   - Solution: partition notifications by time (monthly partitions) and run cleanup on old partitions.
4. Connection pool exhaustion under concurrent load
   - Solution: use PgBouncer / connection pooling and limit max connections.
5. Large payloads on frequent reloads
   - Solution: cache unread counts or paginated results in Redis.

### Query SQL for endpoints

#### GET /api/notifications/:studentId
```sql
SELECT id, type AS "Type", message AS "Message", is_read AS "isRead", created_at AS "Timestamp"
FROM notifications
WHERE student_id = $1
ORDER BY created_at DESC
LIMIT $2 OFFSET $3;
```

#### GET /api/notifications/:studentId/unread
```sql
SELECT id, type AS "Type", message AS "Message", is_read AS "isRead", created_at AS "Timestamp"
FROM notifications
WHERE student_id = $1 AND is_read = false
ORDER BY created_at DESC;
```

#### POST /api/notifications
```sql
INSERT INTO notifications (student_id, type, message)
VALUES ($1, $2, $3)
RETURNING id AS "ID", type AS "Type", message AS "Message", created_at AS "Timestamp", is_read AS "isRead";
```

#### PATCH /api/notifications/:notificationId/read
```sql
UPDATE notifications
SET is_read = true
WHERE id = $1
RETURNING id AS "ID", type AS "Type", message AS "Message", created_at AS "Timestamp", is_read AS "isRead";
```

#### PATCH /api/notifications/:studentId/read-all
```sql
UPDATE notifications
SET is_read = true
WHERE student_id = $1 AND is_read = false;
```

#### DELETE /api/notifications/:notificationId
```sql
DELETE FROM notifications
WHERE id = $1;
```

#### POST /api/notifications/notify-all
```sql
INSERT INTO notifications (student_id, type, message)
SELECT id, $1, $2 FROM students;
```

## Stage 3 — Query Analysis & Optimization

### Query under review
```sql
SELECT * FROM notifications
WHERE studentID = 1042 AND isRead = false
ORDER BY createdAt ASC;
```

1. Is this query logically correct?
   - Not exactly. The column names use camelCase (`studentID`, `isRead`, `createdAt`) which do not match the normalized PostgreSQL naming convention. The query also selects all columns, including unnecessary large payloads.

2. Why is it slow at this scale?
   - Without an index on `student_id`, the database performs a full scan of 5,000,000 rows. Sorting by `created_at` also requires extra work if there is no supporting index. Combined, the engine scans too much data and performs an expensive sort.

3. Specific changes and estimated cost improvement
   - Add a composite index: `(student_id, is_read, created_at ASC)`.
   - Select only needed columns instead of `*`.
   - With the index, the cost improves from a full table scan `O(n)` plus sort `O(n log n)` to an index seek roughly `O(log n)` plus row retrieval. This is a massive improvement at 5M rows.

4. Indexing every column: good advice?
   - No. Indexes speed reads but slow writes and consume storage. On a high-volume notification system, every insert/update/delete would pay extra overhead. Only index columns used by WHERE, ORDER BY, JOIN, or GROUP BY.

5. Optimized query
```sql
SELECT id, type, message, created_at AS "Timestamp"
FROM notifications
WHERE student_id = 1042 AND is_read = false
ORDER BY created_at ASC;
```

6. Students who received a Placement notification in the last 7 days
```sql
SELECT DISTINCT s.id, s.name, s.email
FROM students s
JOIN notifications n ON n.student_id = s.id
WHERE n.type = 'Placement'
  AND n.created_at >= NOW() - INTERVAL '7 days';
```

## Stage 4 — Caching Strategy

### Recommended caching solutions
1. **Redis cache** for notification payloads and unread counts
2. **HTTP cache headers** for light browser caching
3. **Pagination / lazy loading** to reduce repeated payload size

### Implementation
- Cache `GET /api/notifications/:studentId` results in Redis with key `notifications:{studentId}:{limit}:{page}:{type}` and TTL 30–60 seconds.
- Cache unread count separately using key `notifications:unread_count:{studentId}`.
- Use `Cache-Control: max-age=30, stale-while-revalidate=60` on API responses for browser-level speed.
- Use pagination to load only top 20 items per request.

### Tradeoffs
- Redis cache:
  - Pros: fast reads, reduced DB load
  - Cons: cache invalidation complexity, extra infra cost, small staleness window
- HTTP cache headers:
  - Pros: client-side speed, easy to deploy
  - Cons: stale data risk, not ideal for real-time updates
- Pagination / lazy loading:
  - Pros: smaller responses, better UX on mobile
  - Cons: more requests and UI complexity

### Cache invalidation
- On new notification:
  - Delete or update `notifications:{studentId}:*` cache keys
  - Increment unread count cache or invalidate `notifications:unread_count:{studentId}`
  - Publish a WebSocket event to update the client immediately
- When a notification is marked as read:
  - Invalidate that student’s notification cache keys
  - Decrement or invalidate unread count cache

## Stage 5 — Reliable Bulk Notification

### Shortcomings of naive implementation
- Synchronous loop blocks the server for all 50,000 students.
- No batching, so 50,000 sequential email API calls are extremely slow.
- One failure stops the whole process.
- Real-time push and DB insert in the same loop create a tight, brittle pipeline.

### Failure behavior when send_email fails for 200 students
- The current implementation likely stops or throws an exception. Progress for remaining students is lost. Some students may have received email while others may not, and there is no retry or compensation.

### Atomicity of save_to_db and send_email
- They should not be fully atomic across systems. Email delivery and DB persistence are separate concerns. Instead, persist the intent first and then asynchronously send the email. This avoids locking the user request behind external SMTP latency.

### Redesigned reliable and fast approach
- Use a background job queue for bulk work.
- Batch notifications in groups (for example, 500 students at a time).
- Write notification records to the DB in bulk.
- Emit real-time events separately from email processing.
- Retry failed email sends using a retry policy.
- Track delivery status and prevent duplicate processing with idempotency keys.

### Revised pseudocode
```js
async function notifyAll(studentIds, message, type) {
  const chunks = chunkArray(studentIds, 500);
  for (const chunk of chunks) {
    await notificationQueue.add('bulk_notify', {
      studentIds: chunk,
      message,
      type,
      jobId: generateJobId()
    });
  }
  return { queued: studentIds.length };
}

notificationQueue.process('bulk_notify', async (job) => {
  const { studentIds, message, type, jobId } = job.data;

  // Bulk insert notifications once.
  await db.query(
    `INSERT INTO notifications (student_id, type, message)
     SELECT unnest($1::uuid[]), $2, $3`,
    [studentIds, type, message]
  );

  // Emit real-time notifications to affected rooms.
  for (const studentId of studentIds) {
    io.to(studentId).emit('new_notification', {
      ID: uuidv4(),
      Type: type,
      Message: message,
      Timestamp: nowString(),
      isRead: false
    });
  }

  // Parallel email send for the batch with retry support.
  await emailService.sendBulkWithRetry(studentIds, message, {
    retries: 3,
    delayMs: 2000,
    onFailure: async (failedIds) => {
      await failureLogger.log(jobId, failedIds);
    }
  });
});

function chunkArray(arr, size) {
  const chunks = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}
```

### Reliability details
- The request returns quickly once jobs are queued.
- A job queue ensures work continues even if the HTTP worker restarts.
- Batch DB inserts reduce write overhead.
- Email sends are retried; failed recipients are logged and retried independently.
- Progress is preserved by processing each chunk separately.
- At-least-once delivery is supported by retry behavior and idempotent inserts or dedupe checks.

## Stage 6 — Priority Inbox Implementation

### Scoring approach
- Weight values:
  - `Placement` = 3
  - `Result` = 2
  - `Event` = 1
- Recency factor: `1 / (1 + hours_since_notification)`
- Score formula: `score = weight * recency_factor`
- This formula favors unread notifications that are both recent and high priority.

### Heap strategy
- Use a min-heap with capacity 10 to keep the top-scoring notifications efficiently.
- When a new unread notification arrives:
  - If the heap has fewer than 10 items, insert it.
  - Otherwise, compare the new score with the smallest score in the heap.
  - If the new score is larger, remove the smallest and insert the new one.
- This avoids re-sorting the full list for every new notification and keeps the top 10 in `O(log k)` time per insert.

### Priority Inbox code
The implementation is available in `stage6_priority.ts`.

- The heap is designed to keep only the top N notifications for each student in memory instead of sorting every event stream.
- This means insertion is `O(log N)` for each incoming notification and memory stays bounded by `O(N)`.
- In practice, the server can maintain one heap per active student or compute the top-N batch in a worker when a student opens the priority inbox.
- For very large notification volumes, combine the heap with a short-term Redis sorted set or PostgreSQL materialized view keyed by `studentId` and score.
- The result is a responsive priority inbox that highlights the most urgent, recent alerts without scanning the full message history on every request.
