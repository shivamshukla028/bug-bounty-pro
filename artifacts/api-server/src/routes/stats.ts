import { Router } from "express";
import { db, sessionsTable, commandsTable, findingsTable, reportsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";

const router = Router();

router.get("/stats", async (_req, res) => {
  const [sessionsCount] = await db.select({ count: sql<number>`count(*)::int` }).from(sessionsTable);
  const [findingsCount] = await db.select({ count: sql<number>`count(*)::int` }).from(findingsTable);
  const [reportsCount] = await db.select({ count: sql<number>`count(*)::int` }).from(reportsTable);

  const severityCounts = await db
    .select({
      severity: findingsTable.severity,
      count: sql<number>`count(*)::int`,
    })
    .from(findingsTable)
    .groupBy(findingsTable.severity);

  const bySeverity = { critical: 0, high: 0, medium: 0, low: 0, informational: 0 };
  for (const row of severityCounts) {
    const s = row.severity.toLowerCase() as keyof typeof bySeverity;
    if (s in bySeverity) bySeverity[s] = row.count;
  }

  const recentFindings = await db
    .select()
    .from(findingsTable)
    .orderBy(sql`${findingsTable.createdAt} desc`)
    .limit(5);

  res.json({
    totalSessions: sessionsCount?.count ?? 0,
    totalFindings: findingsCount?.count ?? 0,
    totalReports: reportsCount?.count ?? 0,
    findingsBySeverity: bySeverity,
    recentFindings,
  });
});

export default router;
