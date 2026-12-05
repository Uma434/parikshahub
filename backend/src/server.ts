import "dotenv/config";
import express from "express";
import cors from "cors";
import { z } from "zod";
import { prisma } from "./db";
import { publish } from "./queue";
import { runAllocation } from "./services/allocation";
import { calculateScore } from "./services/scoring";

const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.get("/health", (_req,res) => res.json({ ok:true, service:"parikshahub-api" }));

app.post("/api/candidates", async (req,res) => {
  const schema = z.object({ name:z.string().min(1), email:z.string().email(), dob:z.string(), districtPreferences:z.array(z.string()).length(3), applicationTime:z.string(), accessibilityNeeds:z.record(z.unknown()).optional() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error:parsed.error.flatten() });
  try {
    const c = await prisma.candidate.create({ data:{ ...parsed.data, dob:new Date(parsed.data.dob), applicationTime:new Date(parsed.data.applicationTime) } });
    await publish("candidate.created", { candidateId:c.id });
    res.status(201).json(c);
  } catch (e:any) { res.status(409).json({ error:e.message }); }
});

app.post("/api/payments/callback", async (req,res) => {
  const schema = z.object({ gatewayTransactionId:z.string(), candidateId:z.string(), status:z.enum(["SUCCESS","FAILED"]), amount:z.number().int() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error:parsed.error.flatten() });
  const p = parsed.data;
  try {
    const result = await prisma.$transaction(async tx => {
      const existing = await tx.payment.findUnique({ where:{ candidateId:p.candidateId } });
      if (existing?.status === "PAID") return existing;
      return tx.payment.upsert({
        where:{ candidateId:p.candidateId },
        create:{ candidateId:p.candidateId, gatewayTransactionId:p.gatewayTransactionId, amount:p.amount, status:p.status === "SUCCESS" ? "PAID" : "FAILED" },
        update:{ gatewayTransactionId:p.gatewayTransactionId, amount:p.amount, status:p.status === "SUCCESS" ? "PAID" : "FAILED" }
      });
    });
    res.json({ accepted:true, payment:result });
  } catch(e:any) { res.status(409).json({ error:e.message }); }
});

app.post("/api/centres", async (req,res) => {
  const s = z.object({ code:z.string(), district:z.string(), capacity:z.number().int().positive(), groundFloorSeats:z.number().int().nonnegative().default(0), shift:z.string() }).safeParse(req.body);
  if (!s.success) return res.status(400).json({ error:s.error.flatten() });
  const c = await prisma.centre.create({ data:s.data });
  res.status(201).json(c);
});
app.post("/api/allocation/run", async (_req,res) => {
  try { res.json(await runAllocation()); } catch(e:any) { res.status(409).json({ error:e.message }); }
});
app.get("/api/candidates/:id/admit-card-status", async (req,res) => {
  const c = await prisma.candidate.findUnique({ where:{ id:req.params.id }, include:{ seat:{ include:{ centre:true } } } });
  if (!c) return res.status(404).json({ error:"Candidate not found" });
  res.json({ candidateId:c.id, status:c.seat ? "ALLOCATED" : "PENDING", allocation:c.seat });
});
app.post("/api/scans/batches", async (req,res) => {
  const s = z.object({ hubId:z.string(), batchId:z.string(), items:z.array(z.object({ candidateId:z.string(), objectKey:z.string() })) }).safeParse(req.body);
  if (!s.success) return res.status(400).json({ error:s.error.flatten() });
  try {
    const batch = await prisma.scanBatch.upsert({
      where:{ hubId_batchId:{ hubId:s.data.hubId, batchId:s.data.batchId } },
      create:{ hubId:s.data.hubId, batchId:s.data.batchId },
      update:{}
    });
    let inserted = 0;
    for (const item of s.data.items) {
      const exists = await prisma.scanItem.findFirst({ where:{ candidateId:item.candidateId, objectKey:item.objectKey } });
      if (!exists) { await prisma.scanItem.create({ data:{ ...item, batchId:batch.id } }); inserted++; }
    }
    res.json({ batchId:batch.id, received:s.data.items.length, inserted });
  } catch(e:any) { res.status(409).json({ error:e.message }); }
});
app.post("/api/answer-keys", async (req,res) => {
  const s = z.object({ version:z.number().int().positive(), shift:z.string(), answers:z.record(z.array(z.string())), droppedQuestions:z.array(z.string()).default([]) }).safeParse(req.body);
  if (!s.success) return res.status(400).json({ error:s.error.flatten() });
  const key = await prisma.answerKey.create({ data:s.data });
  res.status(201).json(key);
});
app.post("/api/scores/calculate", async (req,res) => {
  const s = z.object({ candidateId:z.string(), shift:z.string(), answers:z.record(z.string()), wrongCount:z.number().int().nonnegative().default(0) }).safeParse(req.body);
  if (!s.success) return res.status(400).json({ error:s.error.flatten() });
  try { res.json(await calculateScore(s.data.candidateId,s.data.shift,s.data.answers,s.data.wrongCount)); }
  catch(e:any) { res.status(400).json({ error:e.message }); }
});
app.get("/api/results/:candidateId", async (req,res) => {
  const scores = await prisma.score.findMany({ where:{ candidateId:req.params.candidateId }, orderBy:{ keyVersion:"desc" } });
  res.json({ candidateId:req.params.candidateId, scores });
});

const port = Number(process.env.PORT || 4000);
app.listen(port, () => console.log(`ParikshaHub API listening on ${port}`));
