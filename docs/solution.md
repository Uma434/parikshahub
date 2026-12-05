# Solution notes

## Derived requirements
- A payment callback can be repeated or delayed: treat the candidate payment as a unique business operation and make callback handling idempotent.
- Allocation must be stable: sort candidates by application timestamp then ID, order centres deterministically, enforce capacity in a serializable transaction, and preserve existing allocations.
- Scan ingestion can resume: unique batch identity and unique sheet identity prevent duplicate inserts.
- Scoring is tied to a key version. A changed key creates a new version and therefore a new score record rather than overwriting history.

## Conflicts and decisions
- Accessibility vs preference: accessibility constraints are hard constraints; district preference is optimized only among eligible centres.
- Re-running allocation: existing allocations are retained. This avoids moving candidates unnecessarily.
- A dropped question awards +1 to every candidate, matching the brief.
- A candidate with no eligible seat remains unallocated; operations must resolve capacity/accessibility shortages rather than silently overfill.

## Boundaries
- Candidate/payment/allocation/scanning/scoring data are separated logically in this starter. For a production submission, split them into separately deployable services with owned databases and event contracts.
- RabbitMQ is used as the durable queue. The worker currently logs events; implement dedicated consumers and dead-letter queues before claiming production readiness.
- PostgreSQL is the source of truth. Redis and MinIO are included in infrastructure for subsequent cache and object storage work.

## Known limitations
- Payment callback trusts the simulator payload and does not yet reconcile gateway status queries.
- Allocation currently models one shift per centre record and ground-floor capacity, but not scribe capacity, centre cancellation reallocation or all 9 lakh load characteristics.
- Scan API accepts object keys but does not upload bytes to MinIO or validate image checksums.
- Scoring computes raw marks. Statistical normalisation, final publication barriers, objections/refunds, merit ranking and revision audit UI remain to be implemented.
- No authentication/authorization, QR admit cards, signed department webhooks, SMS/WhatsApp retry/fallback, read models, DLQ, tracing or production monitoring yet.

## AI use
If AI assistance is used, document the specific generated portions and manually verify types, transaction behavior, tests and failure cases. Do not submit code you cannot explain.
