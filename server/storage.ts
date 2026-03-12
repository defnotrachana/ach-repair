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
import { eq, and, inArray } from "drizzle-orm";

export interface IStorage {
  getFiles(): Promise<AchFile[]>;
  createFile(filename: string): Promise<AchFile>;
  getTransactions(statusFilter?: string, fileId?: number): Promise<(AchTransaction & { recommendation: AiRecommendation | null })[]>;
  getTransaction(id: number): Promise<(AchTransaction & { recommendation: AiRecommendation | null, file: AchFile | null, history: RepairHistory[] }) | undefined>;
  updateTransactionStatus(id: number, status: string, newAccountNumber?: string, newRoutingNumber?: string): Promise<AchTransaction>;
  createRecommendation(recommendation: Omit<AiRecommendation, 'id'>): Promise<AiRecommendation>;
  createHistoryEntry(history: Omit<RepairHistory, 'id' | 'createdAt'>): Promise<RepairHistory>;
  getDashboardStats(): Promise<DashboardStats>;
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
    const conditions = [];
    if (statusFilter) {
      const statuses = statusFilter.split(',').map(s => s.trim()).filter(Boolean);
      if (statuses.length === 1) {
        conditions.push(eq(achTransactions.status, statuses[0]));
      } else if (statuses.length > 1) {
        conditions.push(inArray(achTransactions.status, statuses));
      }
    }
    if (fileId) conditions.push(eq(achTransactions.fileId, fileId));
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const txs = await db.select().from(achTransactions).where(whereClause);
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
    const [updated] = await db.update(achTransactions).set(updates).where(eq(achTransactions.id, id)).returning();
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
    const aiEfficiency = totalProcessed > 0 ? Math.round((totalRepaired / totalProcessed) * 100) : 0;
    return { totalProcessed, totalRepaired, totalSuspended, aiEfficiency };
  }

  async seedMockDataIfEmpty() {
    const files = await this.getFiles();
    if (files.length > 0) return;

    // ─── FILE 1: Older batch from 2 weeks ago — mostly resolved ──────────────
    const [file1] = await db.insert(achFiles).values({
      filename: "ACH_Batch_20241011_CORP.txt",
      status: "processed",
      totalTransactions: 12,
      errorTransactions: 2,
    }).returning();

    // Already repaired transactions (historical)
    const repairedTxs = [
      { transactionId: "TX-099100", accountNumber: "000045231", routingNumber: "021000021", amount: "3200.00", receiverName: "Robert Chen", returnCode: "R03", returnReason: "No Account / Unable to Locate Account" },
      { transactionId: "TX-099101", accountNumber: "867453210", routingNumber: "122105155", amount: "780.00",  receiverName: "Maria Santos", returnCode: "R01", returnReason: "Insufficient Funds" },
      { transactionId: "TX-099102", accountNumber: "334512900", routingNumber: "061000104", amount: "15000.00", receiverName: "Delta Supplies LLC", returnCode: "R02", returnReason: "Account Closed" },
      { transactionId: "TX-099103", accountNumber: "007812349", routingNumber: "111000038", amount: "560.75", receiverName: "Kevin Walsh", returnCode: "R04", returnReason: "Invalid Account Number Structure" },
    ];
    for (const t of repairedTxs) {
      const [tx] = await db.insert(achTransactions).values({ fileId: file1.id, ...t, status: "repaired" }).returning();
      await db.insert(repairHistory).values({ transactionId: tx.id, actionTaken: "submit", notes: "Auto-repaired by AI. Verified against prior successful transfers." });
    }

    // Approved high-value transactions
    const [txHV1] = await db.insert(achTransactions).values({
      fileId: file1.id, transactionId: "TX-099104", accountNumber: "990012345", routingNumber: "071000013",
      amount: "125000.00", receiverName: "Apex Manufacturing Inc", status: "approved",
      returnCode: "R03", returnReason: "No Account", isHighValue: true,
    }).returning();
    await db.insert(repairHistory).values([
      { transactionId: txHV1.id, actionTaken: "submit", notes: "Padded account number with leading zeroes." },
      { transactionId: txHV1.id, actionTaken: "approve", notes: "Manager reviewed and approved. Account verified via phone." },
    ]);

    // ─── FILE 2: Recent batch from 3 days ago — active workbench cases ───────
    const [file2] = await db.insert(achFiles).values({
      filename: "ACH_Batch_20241022_PAYROLL.txt",
      status: "processed",
      totalTransactions: 18,
      errorTransactions: 14,
    }).returning();

    // R01 – Insufficient Funds
    const [txR01] = await db.insert(achTransactions).values({
      fileId: file2.id, transactionId: "TX-100301", accountNumber: "556123780", routingNumber: "021000089",
      amount: "4250.00", receiverName: "Brandon Mills", status: "returned",
      returnCode: "R01", returnReason: "Insufficient Funds",
    }).returning();
    await db.insert(aiRecommendations).values({
      transactionId: txR01.id, suggestedAction: "retry_later",
      suggestedValue: "Retry in 3 business days",
      confidenceScore: "82",
      reasoning: "R01 returns are typically timing-related. Account shows prior successful debits. Recommend retry after 72 hours.",
    });

    // R02 – Account Closed
    const [txR02] = await db.insert(achTransactions).values({
      fileId: file2.id, transactionId: "TX-100302", accountNumber: "334890021", routingNumber: "122000661",
      amount: "2100.00", receiverName: "Sunrise Catering Co", status: "returned",
      returnCode: "R02", returnReason: "Account Closed",
    }).returning();
    await db.insert(aiRecommendations).values({
      transactionId: txR02.id, suggestedAction: "contact_receiver",
      suggestedValue: "Obtain new account details from receiver",
      confidenceScore: "97",
      reasoning: "R02 indicates the account is definitively closed. A new account number must be obtained directly from the receiver before re-submission.",
    });

    // R03 – No Account (leading zeroes missing)
    const [txR03a] = await db.insert(achTransactions).values({
      fileId: file2.id, transactionId: "TX-100303", accountNumber: "7821", routingNumber: "021000021",
      amount: "890.50", receiverName: "Lisa Tran", status: "returned",
      returnCode: "R03", returnReason: "No Account / Unable to Locate Account",
    }).returning();
    await db.insert(aiRecommendations).values({
      transactionId: txR03a.id, suggestedAction: "pad_zeroes",
      suggestedValue: "000007821",
      confidenceScore: "96",
      reasoning: "Account number is only 4 digits. Chase requires 9-digit accounts. High confidence leading zeroes were stripped during file generation.",
    });

    // R03 – No Account (second instance)
    const [txR03b] = await db.insert(achTransactions).values({
      fileId: file2.id, transactionId: "TX-100304", accountNumber: "00456", routingNumber: "121000358",
      amount: "350.00", receiverName: "Marcus Johnson", status: "returned",
      returnCode: "R03", returnReason: "No Account / Unable to Locate Account",
    }).returning();
    await db.insert(aiRecommendations).values({
      transactionId: txR03b.id, suggestedAction: "pad_zeroes",
      suggestedValue: "000000456",
      confidenceScore: "91",
      reasoning: "Account number is 5 digits. Wells Fargo requires 10-digit accounts. Prepending zeroes is the most probable fix based on 14 similar past repairs.",
    });

    // R04 – Invalid Account Number Structure
    const [txR04] = await db.insert(achTransactions).values({
      fileId: file2.id, transactionId: "TX-100305", accountNumber: "ABCD12345", routingNumber: "036001808",
      amount: "5500.00", receiverName: "Pinnacle Staffing Group", status: "returned",
      returnCode: "R04", returnReason: "Invalid Account Number Structure",
      isHighValue: false,
    }).returning();
    await db.insert(aiRecommendations).values({
      transactionId: txR04.id, suggestedAction: "manual_review",
      suggestedValue: "",
      confidenceScore: "38",
      reasoning: "Account number contains non-numeric characters (ABCD). Cannot auto-correct. Likely data-entry error at origination. Human review required.",
    });

    // R07 – Authorization Revoked
    const [txR07] = await db.insert(achTransactions).values({
      fileId: file2.id, transactionId: "TX-100306", accountNumber: "991234567", routingNumber: "111000025",
      amount: "1800.00", receiverName: "Megan Ortiz", status: "suspended",
      returnCode: "R07", returnReason: "Authorization Revoked by Customer",
    }).returning();
    await db.insert(aiRecommendations).values({
      transactionId: txR07.id, suggestedAction: "contact_receiver",
      suggestedValue: "Obtain new authorization from customer",
      confidenceScore: "99",
      reasoning: "R07 means the customer explicitly revoked authorization. Cannot re-submit without new signed authorization. Legal compliance risk.",
    });
    await db.insert(repairHistory).values({ transactionId: txR07.id, actionTaken: "suspend", notes: "Escalated to compliance team per R07 protocol." });

    // R08 – Payment Stopped
    const [txR08] = await db.insert(achTransactions).values({
      fileId: file2.id, transactionId: "TX-100307", accountNumber: "223344556", routingNumber: "061000104",
      amount: "640.00", receiverName: "Timothy Park", status: "returned",
      returnCode: "R08", returnReason: "Payment Stopped",
    }).returning();
    await db.insert(aiRecommendations).values({
      transactionId: txR08.id, suggestedAction: "contact_receiver",
      suggestedValue: "Verify stop payment reason and obtain new authorization",
      confidenceScore: "88",
      reasoning: "Customer placed a stop payment. Re-submission without resolution will likely result in another R08. Contact customer to resolve dispute.",
    });

    // R10 – Not Authorized
    const [txR10] = await db.insert(achTransactions).values({
      fileId: file2.id, transactionId: "TX-100308", accountNumber: "445566778", routingNumber: "021000021",
      amount: "12000.00", receiverName: "Greenfield Partners LLC", status: "pending_approval",
      returnCode: "R10", returnReason: "Customer Advises Not Authorized",
      isHighValue: true,
    }).returning();
    await db.insert(aiRecommendations).values({
      transactionId: txR10.id, suggestedAction: "manual_review",
      suggestedValue: "",
      confidenceScore: "55",
      reasoning: "R10 indicates possible unauthorized transaction. High value amount ($12,000) requires manager approval. Verify original authorization documents.",
    });
    await db.insert(repairHistory).values({ transactionId: txR10.id, actionTaken: "submit", notes: "Submitted pending manager approval due to high value and R10 code." });

    // R16 – Account Frozen
    const [txR16] = await db.insert(achTransactions).values({
      fileId: file2.id, transactionId: "TX-100309", accountNumber: "778899001", routingNumber: "124303120",
      amount: "3750.00", receiverName: "Harborview Rentals", status: "suspended",
      returnCode: "R16", returnReason: "Account Frozen / Ofac",
    }).returning();
    await db.insert(aiRecommendations).values({
      transactionId: txR16.id, suggestedAction: "manual_review",
      suggestedValue: "",
      confidenceScore: "99",
      reasoning: "R16 may indicate OFAC sanction hit or legal freeze. Requires compliance review before any action. Do not re-submit without clearance.",
    });
    await db.insert(repairHistory).values({ transactionId: txR16.id, actionTaken: "suspend", notes: "OFAC compliance check initiated. Pending legal team review." });

    // R20 – Non-Transaction Account
    const [txR20] = await db.insert(achTransactions).values({
      fileId: file2.id, transactionId: "TX-100310", accountNumber: "662233441", routingNumber: "021000021",
      amount: "920.00", receiverName: "Claire Dubois", status: "returned",
      returnCode: "R20", returnReason: "Non-Transaction Account",
    }).returning();
    await db.insert(aiRecommendations).values({
      transactionId: txR20.id, suggestedAction: "contact_receiver",
      suggestedValue: "Request checking or money market account details",
      confidenceScore: "93",
      reasoning: "R20 means the account type (likely savings) does not allow ACH debits. Request a checking account number from the receiver.",
    });

    // R29 – Corporate Not Authorized
    const [txR29] = await db.insert(achTransactions).values({
      fileId: file2.id, transactionId: "TX-100311", accountNumber: "881122334", routingNumber: "071000013",
      amount: "67500.00", receiverName: "North Star Distributors Inc", status: "pending_approval",
      returnCode: "R29", returnReason: "Corporate Customer Advises Not Authorized",
      isHighValue: true,
    }).returning();
    await db.insert(aiRecommendations).values({
      transactionId: txR29.id, suggestedAction: "manual_review",
      suggestedValue: "",
      confidenceScore: "72",
      reasoning: "R29 for corporate account. High-value transaction. Verify corporate authorization agreement (signed ACH debit authorization). May require re-authorization.",
    });
    await db.insert(repairHistory).values({ transactionId: txR29.id, actionTaken: "submit", notes: "Forwarded to corporate accounts team for authorization document review." });

    // R06 – Returned per ODFI's Request
    const [txR06] = await db.insert(achTransactions).values({
      fileId: file2.id, transactionId: "TX-100312", accountNumber: "554433221", routingNumber: "122000247",
      amount: "1100.00", receiverName: "Pacific Coast Imports", status: "returned",
      returnCode: "R06", returnReason: "Returned per ODFI's Request",
    }).returning();
    await db.insert(aiRecommendations).values({
      transactionId: txR06.id, suggestedAction: "retry_later",
      suggestedValue: "Re-originate with corrected company entry description",
      confidenceScore: "78",
      reasoning: "R06 returned by originating bank. Review the batch header company entry description and SEC code. May need to re-originate with corrections.",
    });

    // ─── FILE 3: Just uploaded today — fresh analysis ─────────────────────
    const [file3] = await db.insert(achFiles).values({
      filename: "ACH_Upload_20241025_VENDOR.nacha",
      status: "processed",
      totalTransactions: 6,
      errorTransactions: 6,
    }).returning();

    const freshTxs = [
      {
        transactionId: "TX-100401", accountNumber: "335", routingNumber: "021000021",
        amount: "2300.00", receiverName: "Westbrook Consulting",
        returnCode: "R03", returnReason: "No Account / Unable to Locate Account",
        recommendation: { suggestedAction: "pad_zeroes", suggestedValue: "000000335", confidenceScore: "94", reasoning: "Account number is only 3 digits — clearly truncated. Padding to 9 digits matches Chase routing table standards." },
      },
      {
        transactionId: "TX-100402", accountNumber: "0", routingNumber: "061000104",
        amount: "18500.00", receiverName: "TechGlobal Payroll Inc",
        returnCode: "R04", returnReason: "Invalid Account Number Structure",
        isHighValue: true,
        recommendation: { suggestedAction: "manual_review", suggestedValue: "", confidenceScore: "29", reasoning: "Account number is '0' — likely a system export error. Cannot determine correct value without original records." },
      },
      {
        transactionId: "TX-100403", accountNumber: "47821000", routingNumber: "121000358",
        amount: "450.00", receiverName: "Stephanie Kim",
        returnCode: "R03", returnReason: "No Account / Unable to Locate Account",
        recommendation: { suggestedAction: "pad_zeroes", suggestedValue: "047821000", confidenceScore: "89", reasoning: "8-digit account number for Wells Fargo which uses 10-digit format. One leading zero likely missing." },
      },
      {
        transactionId: "TX-100404", accountNumber: "992211334", routingNumber: "000000000",
        amount: "8900.00", receiverName: "Ironbridge Capital",
        returnCode: "R04", returnReason: "Invalid Account Number Structure",
        isHighValue: false,
        recommendation: { suggestedAction: "manual_review", suggestedValue: "", confidenceScore: "41", reasoning: "Routing number is all zeroes — indicates a data extraction error. Correct routing number must be sourced from original vendor agreement." },
      },
      {
        transactionId: "TX-100405", accountNumber: "675432198", routingNumber: "021000021",
        amount: "320.75", receiverName: "Howard Beck",
        returnCode: "R02", returnReason: "Account Closed",
        recommendation: { suggestedAction: "contact_receiver", suggestedValue: "Request updated account", confidenceScore: "99", reasoning: "Account definitively closed. Prior payment to this account succeeded 6 months ago — receiver may have changed banks." },
      },
      {
        transactionId: "TX-100406", accountNumber: "100200300", routingNumber: "111000025",
        amount: "55000.00", receiverName: "Alliance Healthcare Group",
        returnCode: "R10", returnReason: "Customer Advises Not Authorized",
        isHighValue: true,
        recommendation: { suggestedAction: "manual_review", suggestedValue: "", confidenceScore: "63", reasoning: "R10 on high-value transaction. Requires manager sign-off and verification of original authorization agreement before any re-submission." },
      },
    ];

    for (const t of freshTxs) {
      const { recommendation, ...txData } = t;
      const [tx] = await db.insert(achTransactions).values({ fileId: file3.id, status: "returned", ...txData }).returning();
      await db.insert(aiRecommendations).values({ transactionId: tx.id, ...recommendation });
    }
  }
}

export const storage = new DatabaseStorage();
