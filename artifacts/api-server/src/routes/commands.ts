import { Router } from "express";
import { db, commandsTable, findingsTable, sessionsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { openai } from "@workspace/integrations-openai-ai-server";

const router = Router();

const commandInputSchema = z.object({
  command: z.string().min(1),
  output: z.string().min(1),
});

router.get("/sessions/:sessionId/commands", async (req, res) => {
  const sessionId = parseInt(req.params.sessionId);
  if (isNaN(sessionId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const commands = await db
    .select()
    .from(commandsTable)
    .where(eq(commandsTable.sessionId, sessionId))
    .orderBy(sql`${commandsTable.createdAt} asc`);

  res.json(commands);
});

router.post("/sessions/:sessionId/commands", async (req, res) => {
  const sessionId = parseInt(req.params.sessionId);
  if (isNaN(sessionId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const parsed = commandInputSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }

  const [session] = await db.select().from(sessionsTable).where(eq(sessionsTable.id, sessionId));
  if (!session) { res.status(404).json({ error: "Session not found" }); return; }

  const { command, output } = parsed.data;

  const systemPrompt = `You are an elite bug bounty hunter with the methodology of top researchers like Jason Haddix, nahamsec, and tomnomnom. Your task is to analyze command outputs from security reconnaissance and testing tools.

Target: ${session.target}
${session.scope ? `Scope: ${session.scope}` : ""}

Analyze the command and its output for security vulnerabilities. Be precise and methodical.

Respond ONLY with a JSON object in this exact format:
{
  "bugFound": boolean,
  "severity": "critical" | "high" | "medium" | "low" | "informational" | null,
  "vulnerabilityType": string | null,
  "analysis": string,
  "recommendation": string | null,
  "autoCreateFinding": boolean,
  "findingTitle": string | null,
  "findingDescription": string | null,
  "stepsToReproduce": string | null,
  "impact": string | null
}

Rules:
- bugFound: true if any vulnerability, misconfiguration, or interesting security issue is detected
- severity: only set when bugFound is true
- vulnerabilityType: e.g. "XSS", "SSRF", "Open Redirect", "Information Disclosure", "SQL Injection", etc.
- analysis: detailed expert analysis of what the output shows (2-4 sentences)
- recommendation: concrete remediation steps when a bug is found
- autoCreateFinding: true if this is a confirmed vulnerability worth creating a finding for
- findingTitle/Description/stepsToReproduce/impact: populate when autoCreateFinding is true`;

  let aiResult = {
    bugFound: false,
    severity: null as string | null,
    vulnerabilityType: null as string | null,
    analysis: "Analysis unavailable.",
    recommendation: null as string | null,
    autoCreateFinding: false,
    findingTitle: null as string | null,
    findingDescription: null as string | null,
    stepsToReproduce: null as string | null,
    impact: null as string | null,
  };

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: `Command: ${command}\n\nOutput:\n${output.slice(0, 8000)}`,
        },
      ],
      response_format: { type: "json_object" },
    });

    const raw = completion.choices[0]?.message?.content ?? "{}";
    const parsed = JSON.parse(raw);
    aiResult = {
      bugFound: !!parsed.bugFound,
      severity: parsed.severity ?? null,
      vulnerabilityType: parsed.vulnerabilityType ?? null,
      analysis: parsed.analysis ?? "No analysis provided.",
      recommendation: parsed.recommendation ?? null,
      autoCreateFinding: !!parsed.autoCreateFinding,
      findingTitle: parsed.findingTitle ?? null,
      findingDescription: parsed.findingDescription ?? null,
      stepsToReproduce: parsed.stepsToReproduce ?? null,
      impact: parsed.impact ?? null,
    };
  } catch (err) {
    req.log.error({ err }, "AI analysis failed");
  }

  const [savedCommand] = await db
    .insert(commandsTable)
    .values({
      sessionId,
      command,
      output,
      analysis: aiResult.analysis,
      bugFound: aiResult.bugFound,
      severity: aiResult.severity,
      vulnerabilityType: aiResult.vulnerabilityType,
      recommendation: aiResult.recommendation,
    })
    .returning();

  if (aiResult.autoCreateFinding && aiResult.findingTitle && aiResult.findingDescription) {
    await db.insert(findingsTable).values({
      sessionId,
      commandId: savedCommand.id,
      title: aiResult.findingTitle,
      description: aiResult.findingDescription,
      severity: aiResult.severity ?? "informational",
      vulnerabilityType: aiResult.vulnerabilityType ?? "Unknown",
      stepsToReproduce: aiResult.stepsToReproduce,
      impact: aiResult.impact,
      recommendation: aiResult.recommendation,
    });
  }

  res.status(201).json(savedCommand);
});

export default router;
