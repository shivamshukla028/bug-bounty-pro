import { Router } from "express";
import { db, sessionsTable, commandsTable, findingsTable, reportsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";

const router = Router();

const sessionInputSchema = z.object({
  target: z.string().min(1),
  scope: z.string().optional(),
  notes: z.string().optional(),
});

router.get("/sessions", async (req, res) => {
  const sessions = await db.select().from(sessionsTable).orderBy(sql`${sessionsTable.createdAt} desc`);

  const results = await Promise.all(
    sessions.map(async (s) => {
      const [findingsCount] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(findingsTable)
        .where(eq(findingsTable.sessionId, s.id));
      const [commandsCount] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(commandsTable)
        .where(eq(commandsTable.sessionId, s.id));
      const [reportsCount] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(reportsTable)
        .where(eq(reportsTable.sessionId, s.id));
      return {
        ...s,
        findingsCount: findingsCount?.count ?? 0,
        commandsCount: commandsCount?.count ?? 0,
        reportsCount: reportsCount?.count ?? 0,
      };
    })
  );

  res.json(results);
});

router.post("/sessions", async (req, res) => {
  const parsed = sessionInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }
  const [session] = await db
    .insert(sessionsTable)
    .values(parsed.data)
    .returning();
  res.status(201).json({ ...session, findingsCount: 0, commandsCount: 0, reportsCount: 0 });
});

router.get("/sessions/:sessionId", async (req, res) => {
  const sessionId = parseInt(req.params.sessionId);
  if (isNaN(sessionId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [session] = await db.select().from(sessionsTable).where(eq(sessionsTable.id, sessionId));
  if (!session) { res.status(404).json({ error: "Not found" }); return; }

  const commands = await db.select().from(commandsTable).where(eq(commandsTable.sessionId, sessionId)).orderBy(sql`${commandsTable.createdAt} asc`);
  const findings = await db.select().from(findingsTable).where(eq(findingsTable.sessionId, sessionId)).orderBy(sql`${findingsTable.createdAt} asc`);

  res.json({ ...session, commands, findings });
});

router.delete("/sessions/:sessionId", async (req, res) => {
  const sessionId = parseInt(req.params.sessionId);
  if (isNaN(sessionId)) { res.status(400).json({ error: "Invalid id" }); return; }

  await db.delete(commandsTable).where(eq(commandsTable.sessionId, sessionId));
  await db.delete(findingsTable).where(eq(findingsTable.sessionId, sessionId));
  await db.delete(reportsTable).where(eq(reportsTable.sessionId, sessionId));
  await db.delete(sessionsTable).where(eq(sessionsTable.id, sessionId));

  res.status(204).send();
});

export default router;
