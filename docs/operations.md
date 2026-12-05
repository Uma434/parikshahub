# Operations notes (starter)

## Local services
`docker compose up --build` starts PostgreSQL, Redis, RabbitMQ, MinIO, API, worker and frontend.

## Scaling workers
`docker compose up --scale worker=3 worker` starts additional worker replicas. The queue is durable; consumers use manual acknowledgements.

## Result-day approach to implement
Serve candidate result lookups from a denormalized read model (PostgreSQL table or Redis cache) populated before publication. Pre-warm it, gate visibility on a publication timestamp, and do not make lookups call scoring services. Use a load test (for example k6) to record throughput, p95/p99 latency and error rate.

## Current limitations
No measured load numbers are claimed. Run a repeatable load test against the deployed environment and record the point at which latency or errors exceed the agreed threshold. Add dashboards and alerts for queue depth, oldest message age, worker failures, DB pool saturation, API latency and vendor delivery rates.
