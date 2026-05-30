import { pgTable, serial, text, boolean, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const commandsTable = pgTable("commands", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").notNull(),
  command: text("command").notNull(),
  output: text("output").notNull(),
  analysis: text("analysis"),
  bugFound: boolean("bug_found").notNull().default(false),
  severity: text("severity"),
  vulnerabilityType: text("vulnerability_type"),
  recommendation: text("recommendation"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertCommandSchema = createInsertSchema(commandsTable).omit({ id: true, createdAt: true });
export type InsertCommand = z.infer<typeof insertCommandSchema>;
export type Command = typeof commandsTable.$inferSelect;
