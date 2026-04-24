import type {
  AchFile,
  AchTransaction,
  AiRecommendation,
  DashboardStats,
  RepairHistory,
  TransactionWithDetails,
  TransactionStatus,
} from "./ach-types";

const STORAGE_KEY = "ach-repair-workbench.frontend-store";

type StoreState = {
  files: AchFile[];
  transactions: AchTransaction[];
  recommendations: AiRecommendation[];
  history: RepairHistory[];
  nextIds: {
    file: number;
    transaction: number;
    recommendation: number;
    history: number;
  };
};

const initialState: StoreState = {
  files: [
    {
      id: 1,
      filename: "ACH_Batch_20241011_CORP.txt",
      status: "processed",
      uploadedAt: "2026-04-04T10:30:00.000Z",
      totalTransactions: 12,
      errorTransactions: 2,
    },
    {
      id: 2,
      filename: "ACH_Batch_20241022_PAYROLL.txt",
      status: "processed",
      uploadedAt: "2026-04-15T09:15:00.000Z",
      totalTransactions: 18,
      errorTransactions: 14,
    },
    {
      id: 3,
      filename: "ACH_Upload_20241025_VENDOR.nacha",
      status: "processed",
      uploadedAt: "2026-04-18T08:45:00.000Z",
      totalTransactions: 6,
      errorTransactions: 6,
    },
  ],
  transactions: [
    { id: 1, fileId: 1, transactionId: "TX-099100", accountNumber: "000045231", routingNumber: "021000021", amount: "3200.00", receiverName: "Robert Chen", status: "repaired", returnCode: "R03", returnReason: "No Account / Unable to Locate Account", isHighValue: false },
    { id: 2, fileId: 1, transactionId: "TX-099101", accountNumber: "867453210", routingNumber: "122105155", amount: "780.00", receiverName: "Maria Santos", status: "repaired", returnCode: "R01", returnReason: "Insufficient Funds", isHighValue: false },
    { id: 3, fileId: 1, transactionId: "TX-099102", accountNumber: "334512900", routingNumber: "061000104", amount: "15000.00", receiverName: "Delta Supplies LLC", status: "repaired", returnCode: "R02", returnReason: "Account Closed", isHighValue: false },
    { id: 4, fileId: 1, transactionId: "TX-099103", accountNumber: "007812349", routingNumber: "111000038", amount: "560.75", receiverName: "Kevin Walsh", status: "repaired", returnCode: "R04", returnReason: "Invalid Account Number Structure", isHighValue: false },
    { id: 5, fileId: 1, transactionId: "TX-099104", accountNumber: "990012345", routingNumber: "071000013", amount: "125000.00", receiverName: "Apex Manufacturing Inc", status: "approved", returnCode: "R03", returnReason: "No Account", isHighValue: true },
    { id: 6, fileId: 2, transactionId: "TX-100301", accountNumber: "556123780", routingNumber: "021000089", amount: "4250.00", receiverName: "Brandon Mills", status: "returned", returnCode: "R01", returnReason: "Insufficient Funds", isHighValue: false },
    { id: 7, fileId: 2, transactionId: "TX-100302", accountNumber: "334890021", routingNumber: "122000661", amount: "2100.00", receiverName: "Sunrise Catering Co", status: "returned", returnCode: "R02", returnReason: "Account Closed", isHighValue: false },
    { id: 8, fileId: 2, transactionId: "TX-100303", accountNumber: "7821", routingNumber: "021000021", amount: "890.50", receiverName: "Lisa Tran", status: "returned", returnCode: "R03", returnReason: "No Account / Unable to Locate Account", isHighValue: false },
    { id: 9, fileId: 2, transactionId: "TX-100304", accountNumber: "00456", routingNumber: "121000358", amount: "350.00", receiverName: "Marcus Johnson", status: "returned", returnCode: "R03", returnReason: "No Account / Unable to Locate Account", isHighValue: false },
    { id: 10, fileId: 2, transactionId: "TX-100305", accountNumber: "ABCD12345", routingNumber: "036001808", amount: "5500.00", receiverName: "Pinnacle Staffing Group", status: "returned", returnCode: "R04", returnReason: "Invalid Account Number Structure", isHighValue: false },
    { id: 11, fileId: 2, transactionId: "TX-100306", accountNumber: "991234567", routingNumber: "111000025", amount: "1800.00", receiverName: "Megan Ortiz", status: "suspended", returnCode: "R07", returnReason: "Authorization Revoked by Customer", isHighValue: false },
    { id: 12, fileId: 2, transactionId: "TX-100307", accountNumber: "223344556", routingNumber: "061000104", amount: "640.00", receiverName: "Timothy Park", status: "returned", returnCode: "R08", returnReason: "Payment Stopped", isHighValue: false },
    { id: 13, fileId: 2, transactionId: "TX-100308", accountNumber: "445566778", routingNumber: "021000021", amount: "12000.00", receiverName: "Greenfield Partners LLC", status: "pending_approval", returnCode: "R10", returnReason: "Customer Advises Not Authorized", isHighValue: true },
    { id: 14, fileId: 2, transactionId: "TX-100309", accountNumber: "778899001", routingNumber: "124303120", amount: "3750.00", receiverName: "Harborview Rentals", status: "suspended", returnCode: "R16", returnReason: "Account Frozen / OFAC", isHighValue: false },
    { id: 15, fileId: 2, transactionId: "TX-100310", accountNumber: "662233441", routingNumber: "021000021", amount: "920.00", receiverName: "Claire Dubois", status: "returned", returnCode: "R20", returnReason: "Non-Transaction Account", isHighValue: false },
    { id: 16, fileId: 2, transactionId: "TX-100311", accountNumber: "881122334", routingNumber: "071000013", amount: "67500.00", receiverName: "North Star Distributors Inc", status: "pending_approval", returnCode: "R29", returnReason: "Corporate Customer Advises Not Authorized", isHighValue: true },
    { id: 17, fileId: 2, transactionId: "TX-100312", accountNumber: "554433221", routingNumber: "122000247", amount: "1100.00", receiverName: "Pacific Coast Imports", status: "returned", returnCode: "R06", returnReason: "Returned per ODFI's Request", isHighValue: false },
    { id: 18, fileId: 3, transactionId: "TX-100401", accountNumber: "335", routingNumber: "021000021", amount: "2300.00", receiverName: "Westbrook Consulting", status: "returned", returnCode: "R03", returnReason: "No Account / Unable to Locate Account", isHighValue: false },
    { id: 19, fileId: 3, transactionId: "TX-100402", accountNumber: "0", routingNumber: "061000104", amount: "18500.00", receiverName: "TechGlobal Payroll Inc", status: "returned", returnCode: "R04", returnReason: "Invalid Account Number Structure", isHighValue: true },
    { id: 20, fileId: 3, transactionId: "TX-100403", accountNumber: "47821000", routingNumber: "121000358", amount: "450.00", receiverName: "Stephanie Kim", status: "returned", returnCode: "R03", returnReason: "No Account / Unable to Locate Account", isHighValue: false },
    { id: 21, fileId: 3, transactionId: "TX-100404", accountNumber: "992211334", routingNumber: "000000000", amount: "8900.00", receiverName: "Ironbridge Capital", status: "returned", returnCode: "R04", returnReason: "Invalid Account Number Structure", isHighValue: false },
    { id: 22, fileId: 3, transactionId: "TX-100405", accountNumber: "675432198", routingNumber: "021000021", amount: "320.75", receiverName: "Howard Beck", status: "returned", returnCode: "R02", returnReason: "Account Closed", isHighValue: false },
    { id: 23, fileId: 3, transactionId: "TX-100406", accountNumber: "100200300", routingNumber: "111000025", amount: "55000.00", receiverName: "Alliance Healthcare Group", status: "returned", returnCode: "R10", returnReason: "Customer Advises Not Authorized", isHighValue: true },
  ],
  recommendations: [
    { id: 1, transactionId: 6, suggestedAction: "retry_later", suggestedValue: "Retry in 3 business days", confidenceScore: "82", reasoning: "R01 returns are often timing-related. Wait a few business days before attempting another debit." },
    { id: 2, transactionId: 7, suggestedAction: "contact_receiver", suggestedValue: "Obtain new account details from receiver", confidenceScore: "97", reasoning: "R02 means the account is closed. The receiver needs to provide replacement banking details." },
    { id: 3, transactionId: 8, suggestedAction: "pad_zeroes", suggestedValue: "000007821", confidenceScore: "96", reasoning: "The account number is unusually short and looks truncated. Leading zeroes are the most likely correction." },
    { id: 4, transactionId: 9, suggestedAction: "pad_zeroes", suggestedValue: "000000456", confidenceScore: "91", reasoning: "The value looks incomplete for the destination bank's normal account length. Padding is a strong candidate fix." },
    { id: 5, transactionId: 10, suggestedAction: "manual_review", suggestedValue: "", confidenceScore: "38", reasoning: "The account number contains letters, so this cannot be safely corrected without original source records." },
    { id: 6, transactionId: 11, suggestedAction: "contact_receiver", suggestedValue: "Obtain new authorization from customer", confidenceScore: "99", reasoning: "Authorization was revoked. A fresh authorization is required before any further debit attempt." },
    { id: 7, transactionId: 12, suggestedAction: "contact_receiver", suggestedValue: "Verify stop payment reason and obtain new authorization", confidenceScore: "88", reasoning: "A stop payment needs customer resolution first or the item will likely be returned again." },
    { id: 8, transactionId: 13, suggestedAction: "manual_review", suggestedValue: "", confidenceScore: "55", reasoning: "This is marked unauthorized and high value, so it should stay in a manager review path." },
    { id: 9, transactionId: 14, suggestedAction: "manual_review", suggestedValue: "", confidenceScore: "99", reasoning: "An account freeze or OFAC-related return needs compliance review before any action." },
    { id: 10, transactionId: 15, suggestedAction: "contact_receiver", suggestedValue: "Request checking or money market account details", confidenceScore: "93", reasoning: "The current account type is not eligible for the attempted ACH activity." },
    { id: 11, transactionId: 16, suggestedAction: "manual_review", suggestedValue: "", confidenceScore: "72", reasoning: "This corporate unauthorized return needs documentation review and manager approval." },
    { id: 12, transactionId: 17, suggestedAction: "retry_later", suggestedValue: "Re-originate with corrected company entry description", confidenceScore: "78", reasoning: "This looks like a file/header issue that should be corrected before re-originating." },
    { id: 13, transactionId: 18, suggestedAction: "pad_zeroes", suggestedValue: "000000335", confidenceScore: "94", reasoning: "The account number appears clearly truncated and likely needs left-padding." },
    { id: 14, transactionId: 19, suggestedAction: "manual_review", suggestedValue: "", confidenceScore: "29", reasoning: "An account number of 0 points to a source data problem rather than a simple formatting issue." },
    { id: 15, transactionId: 20, suggestedAction: "pad_zeroes", suggestedValue: "047821000", confidenceScore: "89", reasoning: "This looks like a missing leading digit situation based on the bank format." },
    { id: 16, transactionId: 21, suggestedAction: "manual_review", suggestedValue: "", confidenceScore: "41", reasoning: "The routing number is invalid, so the original records need to be checked directly." },
    { id: 17, transactionId: 22, suggestedAction: "contact_receiver", suggestedValue: "Request updated account", confidenceScore: "99", reasoning: "The receiver needs to provide current banking information before the payment can be retried." },
    { id: 18, transactionId: 23, suggestedAction: "manual_review", suggestedValue: "", confidenceScore: "63", reasoning: "Unauthorized high-value items should stay in review until documentation is confirmed." },
  ],
  history: [
    { id: 1, transactionId: 1, actionTaken: "submit", notes: "Reviewed and corrected during an earlier batch.", createdAt: "2026-04-04T11:00:00.000Z" },
    { id: 2, transactionId: 2, actionTaken: "submit", notes: "Resubmitted after funds timing review.", createdAt: "2026-04-04T11:10:00.000Z" },
    { id: 3, transactionId: 3, actionTaken: "submit", notes: "Receiver provided replacement account.", createdAt: "2026-04-04T11:20:00.000Z" },
    { id: 4, transactionId: 4, actionTaken: "submit", notes: "Account format corrected from source file.", createdAt: "2026-04-04T11:30:00.000Z" },
    { id: 5, transactionId: 5, actionTaken: "submit", notes: "High-value repair prepared for approval.", createdAt: "2026-04-04T12:00:00.000Z" },
    { id: 6, transactionId: 5, actionTaken: "approve", notes: "Manager approved after verification call.", createdAt: "2026-04-04T12:30:00.000Z" },
    { id: 7, transactionId: 11, actionTaken: "suspend", notes: "Escalated due to revoked authorization.", createdAt: "2026-04-15T10:15:00.000Z" },
    { id: 8, transactionId: 13, actionTaken: "submit", notes: "Queued for manager review because of value and return code.", createdAt: "2026-04-15T10:45:00.000Z" },
    { id: 9, transactionId: 14, actionTaken: "suspend", notes: "Compliance follow-up required before any retry.", createdAt: "2026-04-15T11:00:00.000Z" },
    { id: 10, transactionId: 16, actionTaken: "submit", notes: "Forwarded to corporate approvals queue.", createdAt: "2026-04-15T11:20:00.000Z" },
  ],
  nextIds: {
    file: 4,
    transaction: 24,
    recommendation: 19,
    history: 11,
  },
};

function cloneState(state: StoreState): StoreState {
  return JSON.parse(JSON.stringify(state)) as StoreState;
}

function canUseStorage() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function readState(): StoreState {
  if (!canUseStorage()) {
    return cloneState(initialState);
  }

  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    const seeded = cloneState(initialState);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
    return seeded;
  }

  try {
    return JSON.parse(raw) as StoreState;
  } catch {
    const seeded = cloneState(initialState);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
    return seeded;
  }
}

function writeState(state: StoreState) {
  if (canUseStorage()) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }
}

function attachDetails(state: StoreState, transaction: AchTransaction): TransactionWithDetails {
  return {
    ...transaction,
    file: state.files.find((file) => file.id === transaction.fileId) ?? null,
    recommendation:
      state.recommendations.find((recommendation) => recommendation.transactionId === transaction.id) ?? null,
    history: state.history
      .filter((entry) => entry.transactionId === transaction.id)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
  };
}

function filterByStatus(
  transactions: AchTransaction[],
  statusFilter?: string,
  fileId?: number,
) {
  let next = [...transactions];

  if (statusFilter) {
    const allowed = statusFilter
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);
    next = next.filter((transaction) => allowed.includes(transaction.status));
  }

  if (fileId) {
    next = next.filter((transaction) => transaction.fileId === fileId);
  }

  return next;
}

function nextStatusForAction(
  currentStatus: TransactionStatus,
  action: "submit" | "suspend" | "approve" | "reject",
  isHighValue: boolean,
): TransactionStatus {
  if (action === "submit") {
    return isHighValue ? "pending_approval" : "repaired";
  }
  if (action === "suspend") {
    return "suspended";
  }
  if (action === "approve") {
    return "approved";
  }
  if (action === "reject") {
    return "returned";
  }
  return currentStatus;
}

function buildUploadedTransactions(fileId: number, startId: number, filename: string) {
  const slug = filename.replace(/\.[^.]+$/, "").replace(/[^a-z0-9]+/gi, " ").trim();
  const prefix = slug.split(/\s+/).slice(0, 2).join(" ") || "Uploaded Batch";

  const items: Array<{
    transaction: AchTransaction;
    recommendation: AiRecommendation;
  }> = [
    {
      transaction: {
        id: startId,
        fileId,
        transactionId: `TX-${200000 + startId}`,
        accountNumber: "1245",
        routingNumber: "021000021",
        amount: "1450.00",
        receiverName: `${prefix} Vendor A`,
        status: "returned",
        returnCode: "R03",
        returnReason: "No Account / Unable to Locate Account",
        isHighValue: false,
      },
      recommendation: {
        id: startId,
        transactionId: startId,
        suggestedAction: "pad_zeroes",
        suggestedValue: "000001245",
        confidenceScore: "92",
        reasoning: "The uploaded sample contains a short account number that looks truncated.",
      },
    },
    {
      transaction: {
        id: startId + 1,
        fileId,
        transactionId: `TX-${200000 + startId + 1}`,
        accountNumber: "998877665",
        routingNumber: "021000021",
        amount: "6200.00",
        receiverName: `${prefix} Services`,
        status: "returned",
        returnCode: "R02",
        returnReason: "Account Closed",
        isHighValue: false,
      },
      recommendation: {
        id: startId + 1,
        transactionId: startId + 1,
        suggestedAction: "contact_receiver",
        suggestedValue: "Request updated bank details",
        confidenceScore: "98",
        reasoning: "A closed account requires replacement payment details from the receiver.",
      },
    },
    {
      transaction: {
        id: startId + 2,
        fileId,
        transactionId: `TX-${200000 + startId + 2}`,
        accountNumber: "445566778",
        routingNumber: "021000021",
        amount: "27500.00",
        receiverName: `${prefix} Payroll`,
        status: "pending_approval",
        returnCode: "R10",
        returnReason: "Customer Advises Not Authorized",
        isHighValue: true,
      },
      recommendation: {
        id: startId + 2,
        transactionId: startId + 2,
        suggestedAction: "manual_review",
        suggestedValue: "",
        confidenceScore: "61",
        reasoning: "Unauthorized high-value items should route to approval review rather than auto-submit.",
      },
    },
  ];

  return items;
}

function summarizeOpenCases(state: StoreState) {
  const openTransactions = state.transactions.filter((transaction) =>
    ["returned", "suspended", "pending_approval"].includes(transaction.status),
  );

  if (openTransactions.length === 0) {
    return "There are no open ACH repair cases right now.";
  }

  const urgent = openTransactions.filter(
    (transaction) => transaction.isHighValue || transaction.returnCode === "R16" || transaction.status === "pending_approval",
  );

  const summary = openTransactions
    .slice(0, 5)
    .map((transaction) => `${transaction.transactionId} (${transaction.returnCode}) for ${transaction.receiverName}`)
    .join(", ");

  return `There are ${openTransactions.length} open cases. Priority items: ${urgent.length}. Current queue includes ${summary}.`;
}

function buildAssistantReply(
  state: StoreState,
  messages: Array<{ role: "user" | "assistant"; content: string }>,
  transactionId?: number,
) {
  const prompt = messages[messages.length - 1]?.content.toLowerCase() ?? "";
  const rawTransaction = transactionId
    ? state.transactions.find((item) => item.id === transactionId) ?? null
    : null;
  const transaction = rawTransaction ? attachDetails(state, rawTransaction) : null;

  if (transaction && prompt.includes("email")) {
    return `Subject: Request to Update ACH Banking Details

Dear ${transaction.receiverName},

We attempted to process your ACH payment, but it was returned with code ${transaction.returnCode}. To continue processing, please reply with your updated bank account and routing details, or let us know if you would prefer another payment method.

Once we receive the corrected information, we will review and continue the repair workflow promptly.

Thank you,
ACH Operations Team`;
  }

  if (prompt.includes("r03")) {
    return "R03 means the account could not be located. The first check is whether the account number was truncated or missing leading zeroes. If the account still cannot be validated, the safest next step is to confirm the receiver's banking details from the original source.";
  }

  if (prompt.includes("r01")) {
    return "R01 indicates insufficient funds. The usual repair path is to wait a few business days, confirm there is no repeat NSF pattern, and then retry only if your business rules allow it.";
  }

  if (prompt.includes("r16") || prompt.includes("ofac") || prompt.includes("compliance")) {
    return "R16 and OFAC-related holds should stay suspended until compliance clears them. The frontend demo keeps these items in review status to reflect that no retry should happen without a formal clearance step.";
  }

  if (prompt.includes("summary") || prompt.includes("open cases")) {
    return summarizeOpenCases(state);
  }

  if (prompt.includes("approval") || prompt.includes("high-value")) {
    return "High-value repairs route to pending approval after submit. In this frontend-only version, approving the case moves it to Approved, while rejecting returns it to the workbench for further handling.";
  }

  if (transaction) {
    const recommendation = transaction.recommendation
      ? `${transaction.recommendation.suggestedAction} with ${transaction.recommendation.confidenceScore}% confidence`
      : "manual review";
    return `Loaded case ${transaction.transactionId} for ${transaction.receiverName}. Current status is ${transaction.status}, return code is ${transaction.returnCode}, and the suggested next step is ${recommendation}.`;
  }

  return "This frontend-only helper can summarize open cases, explain common return codes, and draft simple outreach text from the local demo data.";
}

export async function getFiles() {
  return readState().files
    .slice()
    .sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());
}

export async function uploadFile(file: File) {
  const state = readState();
  const fileId = state.nextIds.file++;
  const uploadedAt = new Date().toISOString();

  const generated = buildUploadedTransactions(fileId, state.nextIds.transaction, file.name);
  state.nextIds.transaction += generated.length;
  state.nextIds.recommendation += generated.length;

  const newFile: AchFile = {
    id: fileId,
    filename: file.name,
    status: "processed",
    uploadedAt,
    totalTransactions: generated.length,
    errorTransactions: generated.length,
  };

  state.files.unshift(newFile);
  state.transactions.push(...generated.map((item) => item.transaction));
  state.recommendations.push(...generated.map((item) => item.recommendation));

  writeState(state);
  return newFile;
}

export async function getTransactions(status?: string, fileId?: number) {
  const state = readState();
  return filterByStatus(state.transactions, status, fileId)
    .map((transaction) => attachDetails(state, transaction))
    .sort((a, b) => a.transactionId.localeCompare(b.transactionId));
}

export async function getTransaction(id: number) {
  const state = readState();
  const transaction = state.transactions.find((item) => item.id === id);
  return transaction ? attachDetails(state, transaction) : null;
}

export async function updateTransactionAction(input: {
  id: number;
  action: "submit" | "suspend" | "approve" | "reject";
  updatedAccountNumber?: string;
  updatedRoutingNumber?: string;
  notes?: string;
}) {
  const state = readState();
  const index = state.transactions.findIndex((item) => item.id === input.id);

  if (index === -1) {
    throw new Error("Transaction not found");
  }

  const current = state.transactions[index];
  const updated: AchTransaction = {
    ...current,
    status: nextStatusForAction(current.status, input.action, current.isHighValue),
    accountNumber: input.updatedAccountNumber || current.accountNumber,
    routingNumber: input.updatedRoutingNumber || current.routingNumber,
  };

  state.transactions[index] = updated;
  state.history.push({
    id: state.nextIds.history++,
    transactionId: input.id,
    actionTaken: input.action,
    notes: input.notes || null,
    createdAt: new Date().toISOString(),
  });

  writeState(state);
  return attachDetails(state, updated);
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const state = readState();
  const totalProcessed = state.transactions.length;
  const totalRepaired = state.transactions.filter((item) =>
    ["repaired", "approved"].includes(item.status),
  ).length;
  const totalSuspended = state.transactions.filter((item) => item.status === "suspended").length;
  const aiEfficiency = totalProcessed > 0 ? Math.round((totalRepaired / totalProcessed) * 100) : 0;

  return {
    totalProcessed,
    totalRepaired,
    totalSuspended,
    aiEfficiency,
  };
}

export async function assistantChat(input: {
  messages: Array<{ role: "user" | "assistant"; content: string }>;
  transactionId?: number;
}) {
  const state = readState();
  return {
    reply: buildAssistantReply(state, input.messages, input.transactionId),
  };
}
