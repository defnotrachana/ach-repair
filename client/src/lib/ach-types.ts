export type TransactionStatus =
  | "returned"
  | "repaired"
  | "suspended"
  | "approved"
  | "pending_approval";

export type AchFile = {
  id: number;
  filename: string;
  status: "processing" | "processed" | "failed";
  uploadedAt: string;
  totalTransactions: number;
  errorTransactions: number;
};

export type AchTransaction = {
  id: number;
  fileId: number | null;
  transactionId: string;
  accountNumber: string;
  routingNumber: string;
  amount: string;
  receiverName: string;
  status: TransactionStatus;
  returnCode: string | null;
  returnReason: string | null;
  isHighValue: boolean;
};

export type AiRecommendation = {
  id: number;
  transactionId: number;
  suggestedAction: string;
  suggestedValue: string;
  confidenceScore: string;
  reasoning: string;
};

export type RepairHistory = {
  id: number;
  transactionId: number;
  actionTaken: "submit" | "suspend" | "approve" | "reject";
  notes: string | null;
  createdAt: string;
};

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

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
