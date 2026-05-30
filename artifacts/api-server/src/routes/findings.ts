import { Router } from "express";
import { db, findingsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { z } from "zod";

const router = Router();

const findingInputSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  severity: z.string(),
  vulnerabilityType: z.string(),
  stepsToReproduce: z.string().optional(),
  impact: z.string().optional(),
  recommendation: z.string().optional(),
  commandId: z.number().optional(),
});

const findingUpdateSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().optional(),
  severity: z.string().optional(),
  vulnerabilityType: z.string().optional(),
  stepsToReproduce: z.string().optional(),
  impact: z.string().optional(),
  recommendation: z.string().optional(),
});

router.get("/sessions/:sessionId/findings", async (req, res) => {
  const sessionId = parseInt(req.params.sessionId);
  if (isNaN(sessionId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const findings = await db
    .select()
    .from(findingsTable)
    .where(eq(findingsTable.sessionId, sessionId));

  res.json(findings);
});

router.post("/sessions/:sessionId/findings", async (req, res) => {
  const sessionId = parseInt(req.params.sessionId);
  if (isNaN(sessionId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const parsed = findingInputSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }

  const [finding] = await db
    .insert(findingsTable)
    .values({ ...parsed.data, sessionId })
    .returning();

  res.status(201).json(finding);
});

router.patch("/sessions/:sessionId/findings/:findingId", async (req, res) => {
  const sessionId = parseInt(req.params.sessionId);
  const findingId = parseInt(req.params.findingId);
  if (isNaN(sessionId) || isNaN(findingId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const parsed = findingUpdateSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }

  const [finding] = await db
    .update(findingsTable)
    .set(parsed.data)
    .where(and(eq(findingsTable.id, findingId), eq(findingsTable.sessionId, sessionId)))
    .returning();

  if (!finding) { res.status(404).json({ error: "Not found" }); return; }

  res.json(finding);
});

router.delete("/sessions/:sessionId/findings/:findingId", async (req, res) => {
  const sessionId = parseInt(req.params.sessionId);
  const findingId = parseInt(req.params.findingId);
  if (isNaN(sessionId) || isNaN(findingId)) { res.status(400).json({ error: "Invalid id" }); return; }

  await db
    .delete(findingsTable)
    .where(and(eq(findingsTable.id, findingId), eq(findingsTable.sessionId, sessionId)));

  res.status(204).send();
});

export default router;
