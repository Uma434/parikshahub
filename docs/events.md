# Event catalogue (starter)
All events are JSON envelopes: `{ "type": string, "payload": object, "at": ISO-8601 }`.
Queue: `pariksha.events` (durable).

| Event | Producer | Payload | Consumer |
|---|---|---|---|
| candidate.created | Candidate API | candidateId | Worker (demo logger) |

Production additions: payment.confirmed, allocation.completed, admit-card.requested, admit-card.generated, scan.batch.received, sheet.review.required, sheet.scored, answer-key.published, result.revision.published, notification.requested, department.delivery.pending.

Consumers must be idempotent, validate event schema/version, retry transient errors with backoff, and route poison messages to a dead-letter queue.
