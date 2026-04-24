import { useState } from "react";
import { FileText, Loader2, Search, Sparkles } from "lucide-react";
import { useFiles, useTransactions } from "@/hooks/use-ach";
import { CaseDetailsSheet } from "@/components/transactions/case-details-sheet";
import { StatusBadge } from "@/components/transactions/status-badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const RETURN_CODE_LABELS: Record<string, string> = {
  R01: "Insufficient Funds",
  R02: "Account Closed",
  R03: "No Account / Unable to Locate",
  R04: "Invalid Account Number",
  R06: "Returned per ODFI's Request",
  R07: "Authorization Revoked",
  R08: "Payment Stopped",
  R10: "Customer Advises Not Authorized",
  R16: "Account Frozen / OFAC",
  R20: "Non-Transaction Account",
  R29: "Corporate Not Authorized",
};

const RETURN_CODE_COLORS: Record<string, string> = {
  R01: "bg-orange-100 text-orange-700 border-orange-200",
  R02: "bg-red-100 text-red-700 border-red-200",
  R03: "bg-amber-100 text-amber-700 border-amber-200",
  R04: "bg-rose-100 text-rose-700 border-rose-200",
  R06: "bg-slate-100 text-slate-700 border-slate-200",
  R07: "bg-purple-100 text-purple-700 border-purple-200",
  R08: "bg-pink-100 text-pink-700 border-pink-200",
  R10: "bg-red-100 text-red-700 border-red-200",
  R16: "bg-rose-100 text-rose-700 border-rose-200",
  R20: "bg-cyan-100 text-cyan-700 border-cyan-200",
  R29: "bg-violet-100 text-violet-700 border-violet-200",
};

export default function WorkbenchPage() {
  const { data: transactions, isLoading } = useTransactions("returned,suspended");
  const { data: files } = useFiles();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedReturnCode, setSelectedReturnCode] = useState<string>("all");
  const [selectedFileId, setSelectedFileId] = useState<string>("all");
  const [selectedTxId, setSelectedTxId] = useState<number | null>(null);

  const fileMap: Record<number, string> = {};
  if (files) {
    for (const file of files as any[]) {
      fileMap[file.id] = file.filename;
    }
  }

  const filteredData =
    (transactions as any[] | undefined)?.filter((tx) => {
      const matchSearch =
        tx.receiverName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tx.transactionId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (tx.returnCode || "").toLowerCase().includes(searchTerm.toLowerCase());
      const matchCode = selectedReturnCode === "all" || tx.returnCode === selectedReturnCode;
      const matchFile = selectedFileId === "all" || String(tx.fileId) === selectedFileId;
      return matchSearch && matchCode && matchFile;
    }) || [];

  const returnCodes = Array.from(new Set(((transactions as any[]) || []).map((tx) => tx.returnCode).filter(Boolean))).sort();

  return (
    <div className="space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground sm:text-3xl">Repair Workbench</h1>
          <p className="mt-1 text-muted-foreground">
            Review and repair returned ACH transactions using local demo data.
            {transactions && <span className="ml-2 font-medium text-foreground">{(transactions as any[]).length} open cases</span>}
          </p>
        </div>
        <div className="grid w-full grid-cols-1 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
          <div className="relative w-full sm:w-auto">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              data-testid="input-search"
              placeholder="Search name, ID, code..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full border-border/60 bg-card pl-9 focus-visible:ring-primary/20 sm:w-[220px]"
            />
          </div>
          <Select value={selectedReturnCode} onValueChange={setSelectedReturnCode}>
            <SelectTrigger className="w-full border-border/60 bg-card sm:w-[140px]" data-testid="select-return-code">
              <SelectValue placeholder="Return Code" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Codes</SelectItem>
              {returnCodes.map((code) => (
                <SelectItem key={code} value={code}>
                  {code} - {RETURN_CODE_LABELS[code] || code}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={selectedFileId} onValueChange={setSelectedFileId}>
            <SelectTrigger className="w-full border-border/60 bg-card sm:w-[160px]" data-testid="select-file">
              <SelectValue placeholder="Source File" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Files</SelectItem>
              {(files as any[] || []).map((file) => (
                <SelectItem key={file.id} value={String(file.id)}>
                  {file.filename.replace(/ACH_|_\d{8}|\.txt|\.nacha/g, "").replace(/_/g, " ")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="glass-card overflow-hidden rounded-2xl">
        {isLoading ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow className="border-b-border/60 hover:bg-transparent">
                  <TableHead className="h-12 w-[130px] font-semibold text-muted-foreground">Transaction ID</TableHead>
                  <TableHead className="font-semibold text-muted-foreground">Receiver / Account</TableHead>
                  <TableHead className="w-[110px] font-semibold text-muted-foreground">Amount</TableHead>
                  <TableHead className="w-[220px] font-semibold text-muted-foreground">Return Code & Reason</TableHead>
                  <TableHead className="w-[140px] font-semibold text-muted-foreground">Source File</TableHead>
                  <TableHead className="w-[100px] font-semibold text-muted-foreground">Status</TableHead>
                  <TableHead className="w-[110px] text-right font-semibold text-muted-foreground">Suggested Confidence</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredData.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-12 text-center text-muted-foreground">
                      {((transactions as any[]) || []).length === 0
                        ? "No open cases. All transactions have been resolved."
                        : "No transactions match the current filters."}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredData.map((tx) => (
                    <TableRow
                      key={tx.id}
                      data-testid={`row-transaction-${tx.id}`}
                      className="group cursor-pointer border-b-border/40 transition-colors hover:bg-muted/30"
                      onClick={() => setSelectedTxId(tx.id)}
                    >
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs font-medium">{tx.transactionId}</span>
                          {tx.isHighValue && (
                            <Tooltip>
                              <TooltipTrigger>
                                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">HV</span>
                              </TooltipTrigger>
                              <TooltipContent>High Value - requires manager approval</TooltipContent>
                            </Tooltip>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm font-medium text-foreground">{tx.receiverName}</div>
                        <div className="mt-0.5 font-mono text-xs text-muted-foreground">Acct: ••••{tx.accountNumber?.slice(-4)} · {tx.routingNumber}</div>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm font-semibold text-foreground">
                          ${Number(tx.amount).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <span className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-bold ${RETURN_CODE_COLORS[tx.returnCode] || "bg-gray-100 text-gray-700"}`}>
                            {tx.returnCode}
                          </span>
                          <div className="text-xs leading-tight text-muted-foreground">
                            {tx.returnReason?.length > 40 ? `${tx.returnReason.slice(0, 40)}...` : tx.returnReason}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {tx.fileId && fileMap[tx.fileId] ? (
                          <Tooltip>
                            <TooltipTrigger className="flex items-center gap-1.5 text-xs text-muted-foreground">
                              <FileText className="h-3.5 w-3.5 shrink-0" />
                              <span className="max-w-[110px] truncate">{fileMap[tx.fileId].replace(/ACH_|\.txt|\.nacha/g, "").replace(/_/g, " ")}</span>
                            </TooltipTrigger>
                            <TooltipContent>{fileMap[tx.fileId]}</TooltipContent>
                          </Tooltip>
                        ) : (
                          <span className="text-xs text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={tx.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        {tx.recommendation ? (
                          <div
                            className={`inline-flex items-center justify-end gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold transition-colors ${
                              Number(tx.recommendation.confidenceScore) >= 80
                                ? "border-emerald-100 bg-emerald-50 text-emerald-700 group-hover:bg-emerald-100"
                                : Number(tx.recommendation.confidenceScore) >= 55
                                  ? "border-amber-100 bg-amber-50 text-amber-700 group-hover:bg-amber-100"
                                  : "border-red-100 bg-red-50 text-red-700 group-hover:bg-red-100"
                            }`}
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            {Number(tx.recommendation.confidenceScore).toFixed(0)}%
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">N/A</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {filteredData.length > 0 && (
        <p className="text-right text-xs text-muted-foreground">
          Showing {filteredData.length} of {((transactions as any[]) || []).length} transactions · Click any row to open case details
        </p>
      )}

      <CaseDetailsSheet transactionId={selectedTxId} onClose={() => setSelectedTxId(null)} />
    </div>
  );
}
