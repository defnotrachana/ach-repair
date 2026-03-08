import { pgTable, text, serial, integer, boolean, timestamp, numeric, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const achFiles = pgTable("ach_files", {
  id: serial("id").primaryKey(),
  filename: text("filename").notNull(),
  status: text("status").notNull().default('processing'), // processing, processed, failed
  uploadedAt: timestamp("uploaded_at").defaultNow().notNull(),
  totalTransactions: integer("total_transactions").default(0),
  errorTransactions: integer("error_transactions").default(0),
});

export const achTransactions = pgTable("ach_transactions", {
  id: serial("id").primaryKey(),
  fileId: integer("file_id").references(() => achFiles.id),
  transactionId: text("transaction_id").notNull(),
  accountNumber: text("account_number").notNull(),
  routingNumber: text("routing_number").notNull(),
  amount: numeric("amount").notNull(),
  receiverName: text("receiver_name").notNull(),
  status: text("status").notNull().default('returned'), // returned, repaired, suspended, approved, pending_approval, rejected
  returnCode: text("return_code"),
  returnReason: text("return_reason"),
  isHighValue: boolean("is_high_value").default(false),
});

export const aiRecommendations = pgTable("ai_recommendations", {
  id: serial("id").primaryKey(),
  transactionId: integer("transaction_id").references(() => achTransactions.id),
  suggestedAction: text("suggested_action").notNull(),
  suggestedValue: text("suggested_value").notNull(),
  confidenceScore: numeric("confidence_score").notNull(),
  reasoning: text("reasoning").notNull(),
});

export const repairHistory = pgTable("repair_history", {
  id: serial("id").primaryKey(),
  transactionId: integer("transaction_id").references(() => achTransactions.id),
  actionTaken: text("action_taken").notNull(), // 'submit', 'suspend', 'approve', 'reject'
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAchFileSchema = createInsertSchema(achFiles).omit({ id: true, uploadedAt: true });
export const insertAchTransactionSchema = createInsertSchema(achTransactions).omit({ id: true });
export const insertAiRecommendationSchema = createInsertSchema(aiRecommendations).omit({ id: true });
export const insertRepairHistorySchema = createInsertSchema(repairHistory).omit({ id: true, createdAt: true });

export type AchFile = typeof achFiles.$inferSelect;
export type AchTransaction = typeof achTransactions.$inferSelect;
export type AiRecommendation = typeof aiRecommendations.$inferSelect;
export type RepairHistory = typeof repairHistory.$inferSelect;

export type TransactionWithDetails = AchTransaction & {
  file: AchFile | null;
  recommendation: AiRecommendation | null;
  history: RepairHistory[];
};

export type DashboardStats = {
  totalProcessed: number;
  totalRepaired: number;
  totalSuspended: number;
  aiEfficiency: number;
};
