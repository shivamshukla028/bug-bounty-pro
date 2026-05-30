import { Router } from "express";
import { db, reportsTable, findingsTable, sessionsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { openai } from "@workspace/integrations-openai-ai-server";

const router = Router();

const reportInputSchema = z.object({
  platform: z.enum(["hackerone", "bugcrowd"]),
  findingIds: z.array(z.number()).optional(),
  title: z.string().optional(),
});

function getHighestSeverity(severities: string[]): string {
  const order = ["critical", "high", "medium", "low", "informational"];
  for (const s of order) {
    if (severities.map((x) => x.toLowerCase()).includes(s)) return s;
  }
  return "informational";
}

router.post("/sessions/:sessionId/reports", async (req, res) => {
  const sessionId = parseInt(req.params.sessionId);
  if (isNaN(sessionId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const parsed = reportInputSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }

  const [session] = await db.select().from(sessionsTable).where(eq(sessionsTable.id, sessionId));
  if (!session) { res.status(404).json({ error: "Session not found" }); return; }

  let findings = await db.select().from(findingsTable).where(eq(findingsTable.sessionId, sessionId));
  if (parsed.data.findingIds?.length) {
    findings = findings.filter((f) => parsed.data.findingIds!.includes(f.id));
  }

  if (findings.length === 0) {
    res.status(400).json({ error: "No findings to report" });
    return;
  }

  const overallSeverity = getHighestSeverity(findings.map((f) => f.severity));
  const platform = parsed.data.platform;

  const platformGuidance =
    platform === "hackerone"
      ? `Format this as a HackerOne vulnerability report. Use these sections:
## Summary
## Severity
## Steps to Reproduce
## Supporting Material / References
## Impact

Follow HackerOne's best practices: be clear, concise, and include all information needed for triage. Use Markdown.`
      : `Format this as a BugCrowd vulnerability report. Use these sections:
## Description
## Severity (CVSS if applicable)
## Steps to Reproduce
## Proof of Concept
## Impact
## Suggested Remediation

Follow BugCrowd's submission guidelines. Use Markdown.`;

  const findingsSummary = findings
    .map(
      (f, i) => `Finding ${i + 1}: ${f.title}
Type: ${f.vulnerabilityType}
Severity: ${f.severity}
Description: ${f.description}
${f.stepsToReproduce ? `Steps: ${f.stepsToReproduce}` : ""}
${f.impact ? `Impact: ${f.impact}` : ""}
${f.recommendation ? `Recommendation: ${f.recommendation}` : ""}`
    )
    .join("\n\n---\n\n");

  let content = "";
  const reportTitle =
    parsed.data.title ??
    (findings.length === 1
      ? findings[0].title
      : `${findings.length} Vulnerabilities in ${session.target}`);

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: `You are an expert bug bounty hunter writing a professional vulnerability report for ${platform === "hackerone" ? "HackerOne" : "BugCrowd"}. Write clear, professional, and thorough reports that get triaged quickly and paid out.

${platformGuidance}`,
        },
        {
          role: "user",
          content: `Target: ${session.target}
${session.scope ? `Scope: ${session.scope}` : ""}
Overall Severity: ${overallSeverity}
Report Title: ${reportTitle}

Findings:
${findingsSummary}

Write a complete, professional bug bounty report.`,
        },
      ],
    });

    content = completion.choices[0]?.message?.content ?? "";
  } catch (err) {
    req.log.error({ err }, "AI report generation failed");
    content = `# ${reportTitle}\n\n**Target:** ${session.target}\n**Severity:** ${overallSeverity}\n\n${findingsSummary}`;
  }

  const [report] = await db
    .insert(reportsTable)
    .values({
      sessionId,
      platform,
      title: reportTitle,
      content,
      severity: overallSeverity,
      target: session.target,
    })
    .returning();

  res.status(201).json(report);
});

router.get("/reports", async (req, res) => {
  const reports = await db
    .select()
    .from(reportsTable)
    .orderBy(sql`${reportsTable.createdAt} desc`);
  res.json(reports);
});

router.get("/reports/:reportId", async (req, res) => {
  const reportId = parseInt(req.params.reportId);
  if (isNaN(reportId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [report] = await db.select().from(reportsTable).where(eq(reportsTable.id, reportId));
  if (!report) { res.status(404).json({ error: "Not found" }); return; }

  res.json(report);
});

router.delete("/reports/:reportId", async (req, res) => {
  const reportId = parseInt(req.params.reportId);
  if (isNaN(reportId)) { res.status(400).json({ error: "Invalid id" }); return; }

  await db.delete(reportsTable).where(eq(reportsTable.id, reportId));
  res.status(204).send();
});

export default router;
