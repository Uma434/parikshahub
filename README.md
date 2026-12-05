# ParikshaHub (assessment starter)

A runnable MVP foundation for the Algohire take-home. It demonstrates:
- Express + TypeScript API
- PostgreSQL + Prisma schema
- RabbitMQ-backed background worker
- Idempotent payment callback
- Deterministic, capacity-safe centre allocation
- Resumable/idempotent scan-batch ingestion
- Versioned answer keys and scoring primitives
- React + Vite dashboard
- Docker Compose infrastructure

## Run
Requirements: Docker Desktop and Node.js 20+.

```bash
docker compose up --build
```

API: http://localhost:4000/health  
Frontend: http://localhost:5173

For local development without Docker:
```bash
cd backend
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run dev
```
In another terminal:
```bash
cd backend && npm run worker
```
Then:
```bash
cd frontend && npm install && npm run dev
```

## Demo API
- `POST /api/candidates` `{ "name":"Uma", "email":"uma@example.com", "dob":"2001-03-02", "districtPreferences":["D1","D2","D3"], "applicationTime":"2026-12-05T10:00:00Z" }`
- `POST /api/payments/callback` `{ "gatewayTransactionId":"gw-001", "candidateId":"<id>", "status":"SUCCESS", "amount":500 }`
- `POST /api/centres` `{ "code":"C-01", "district":"D1", "capacity":2, "groundFloorSeats":1, "shift":"S1" }`
- `POST /api/allocation/run` `{}` (deterministic allocation)
- `POST /api/scans/batches` `{ "hubId":"H1", "batchId":"B1", "items":[{"candidateId":"<id>","objectKey":"sheets/1.jpg"}] }`
- `POST /api/answer-keys` `{ "version":1, "shift":"S1", "answers":{"Q1":["A"],"Q2":["B","C"]}, "droppedQuestions":["Q3"] }`
- `POST /api/scores/calculate` `{ "candidateId":"<id>","shift":"S1","answers":{"Q1":"A","Q2":"C","Q3":""},"wrongCount":0 }`

## Important limitations
This is an executable foundation, not a complete examination platform. The assessment asks for 18 failure scenarios, a public deployment, signed department delivery, QR verification, PDF generation, full normalisation, objection/refund workflows, role-based access, observability and load testing. Those are not all implemented here. Do not claim they pass until you implement and test them. See `docs/solution.md`.
