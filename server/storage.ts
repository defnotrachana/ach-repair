import { db } from "./db";
import {
  achFiles,
  achTransactions,
  aiRecommendations,
  repairHistory,
  type AchFile,
  type AchTransaction,
  type AiRecommendation,
  type RepairHistory,
  type DashboardStats
} from "@shared/schema";
import { eq, count, and } from "drizzle-orm";

export interface IStorage {
  // Files
  getFiles(): Promise<AchFile[]>;
  createFile(filename: string): Promise<AchFile>;
  
  // Transactions
  getTransactions(statusFilter?: string, fileId?: number): Promise<(AchTransaction & { recommendation: AiRecommendation | null })[]>;
  getTransaction(id: number): Promise<(AchTransaction & { recommendation: AiRecommendation | null, file: AchFile | null, history: RepairHistory[] }) | undefined>;
  updateTransactionStatus(id: number, status: string, newAccountNumber?: string, newRoutingNumber?: string): Promise<AchTransaction>;
  
  // Recommendations
  createRecommendation(recommendation: Omit<AiRecommendation, 'id'>): Promise<AiRecommendation>;
  
  // History
  createHistoryEntry(history: Omit<RepairHistory, 'id' | 'createdAt'>): Promise<RepairHistory>;

  // Dashboard
  getDashboardStats(): Promise<DashboardStats>;
  
  // Setup Mock
  seedMockDataIfEmpty(): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getFiles(): Promise<AchFile[]> {
    return await db.select().from(achFiles).orderBy(achFiles.uploadedAt);
  }

  async createFile(filename: string): Promise<AchFile> {
    const [file] = await db.insert(achFiles).values({ filename }).returning();
    return file;
  }

  async getTransactions(statusFilter?: string, fileId?: number) {
    let conditions = [];
    if (statusFilter) conditions.push(eq(achTransactions.status, statusFilter));
    if (fileId) conditions.push(eq(achTransactions.fileId, fileId));

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const txs = await db.select()
      .from(achTransactions)
      .where(whereClause);
      
    // Fetch recommendations manually for now to keep it simple
    const recs = await db.select().from(aiRecommendations);
    
    return txs.map(tx => ({
      ...tx,
      recommendation: recs.find(r => r.transactionId === tx.id) || null
    }));
  }

  async getTransaction(id: number) {
    const [tx] = await db.select().from(achTransactions).where(eq(achTransactions.id, id));
    if (!tx) return undefined;

    const [file] = tx.fileId ? await db.select().from(achFiles).where(eq(achFiles.id, tx.fileId)) : [null];
    const [recommendation] = await db.select().from(aiRecommendations).where(eq(aiRecommendations.transactionId, id));
    const history = await db.select().from(repairHistory).where(eq(repairHistory.transactionId, id));

    return { ...tx, file, recommendation: recommendation || null, history };
  }

  async updateTransactionStatus(id: number, status: string, newAccountNumber?: string, newRoutingNumber?: string): Promise<AchTransaction> {
    const updates: Partial<AchTransaction> = { status };
    if (newAccountNumber) updates.accountNumber = newAccountNumber;
    if (newRoutingNumber) updates.routingNumber = newRoutingNumber;

    const [updated] = await db.update(achTransactions)
      .set(updates)
      .where(eq(achTransactions.id, id))
      .returning();
    return updated;
  }

  async createRecommendation(recommendation: Omit<AiRecommendation, 'id'>): Promise<AiRecommendation> {
    const [rec] = await db.insert(aiRecommendations).values(recommendation).returning();
    return rec;
  }

  async createHistoryEntry(history: Omit<RepairHistory, 'id' | 'createdAt'>): Promise<RepairHistory> {
    const [entry] = await db.insert(repairHistory).values(history).returning();
    return entry;
  }

  async getDashboardStats(): Promise<DashboardStats> {
    const allTxs = await db.select().from(achTransactions);
    
    const totalProcessed = allTxs.length;
    const totalRepaired = allTxs.filter(t => t.status === 'repaired' || t.status === 'approved').length;
    const totalSuspended = allTxs.filter(t => t.status === 'suspended').length;
    
    // mock efficiency
    const aiEfficiency = totalProcessed > 0 ? Math.round((totalRepaired / totalProcessed) * 100) : 0;

    return {
      totalProcessed,
      totalRepaired,
      totalSuspended,
      aiEfficiency
    };
  }

  async seedMockDataIfEmpty() {
    const files = await this.getFiles();
    if (files.length === 0) {
      const file1 = await this.createFile("ACH_Batch_20241025.txt");
      
      const tx1 = await db.insert(achTransactions).values({
        fileId: file1.id,
        transactionId: "TX-100234",
        accountNumber: "12345",
        routingNumber: "122000661",
        amount: "1500.00",
        receiverName: "John Doe",
        status: "returned",
        returnCode: "R03",
        returnReason: "No Account/Unable to Locate Account",
      }).returning();
      
      await db.insert(aiRecommendations).values({
        transactionId: tx1[0].id,
        suggestedAction: "pad_zeroes",
        suggestedValue: "000012345",
        confidenceScore: "95",
        reasoning: "Account number length is shorter than bank standard (9 digits). Leading zeroes likely missing."
      });

      const tx2 = await db.insert(achTransactions).values({
        fileId: file1.id,
        transactionId: "TX-100235",
        accountNumber: "987654321",
        routingNumber: "000000000",
        amount: "50000.00", // high value
        receiverName: "Acme Corp",
        status: "returned",
        returnCode: "R04",
        returnReason: "Invalid Account Number Structure",
        isHighValue: true
      }).returning();

      await db.insert(aiRecommendations).values({
        transactionId: tx2[0].id,
        suggestedAction: "manual_review",
        suggestedValue: "",
        confidenceScore: "45",
        reasoning: "Routing number is all zeroes. Need human verification of correct routing number for bank."
      });

      const tx3 = await db.insert(achTransactions).values({
        fileId: file1.id,
        transactionId: "TX-100236",
        accountNumber: "11223344",
        routingNumber: "121000358",
        amount: "250.50",
        receiverName: "Jane Smith",
        status: "pending_approval",
        returnCode: "R03",
        returnReason: "No Account",
      }).returning();
      
      await db.insert(repairHistory).values({
        transactionId: tx3[0].id,
        actionTaken: "submit",
        notes: "Appears to be a typo, fixed based on previous successful transfer.",
      });
    }
  }
}

export const storage = new DatabaseStorage();
