import { useState } from "react";
import { useTransactions, useFiles } from "@/hooks/use-ach";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Loader2, Sparkles, FileText, AlertCircle } from "lucide-react";
import { StatusBadge } from "@/components/transactions/status-badge";
import { CaseDetailsSheet } from "@/components/transactions/case-details-sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
  const { data: transactions, isLoading } = useTransactions('returned,suspended');
  const { data: files } = useFiles();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedReturnCode, setSelectedReturnCode] = useState<string>("all");
  const [selectedFileId, setSelectedFileId] = useState<string>("all");
  const [selectedTxId, setSelectedTxId] = useState<number | null>(null);

  const fileMap: Record<number, string> = {};
  if (files) {
    for (const f of files as any[]) fileMap[f.id] = f.filename;
  }

  const filteredData = (transactions as any[] || []).filter((tx: any) => {
    const matchSearch =
      tx.receiverName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tx.transactionId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (tx.returnCode || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchCode = selectedReturnCode === "all" || tx.returnCode === selectedReturnCode;
    const matchFile = selectedFileId === "all" || String(tx.fileId) === selectedFileId;
    return matchSearch && matchCode && matchFile;
  });

  const returnCodes = [...new Set((transactions as any[] || []).map((tx: any) => tx.returnCode).filter(Boolean))].sort();

  return (
    <div className="space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Repair Workbench</h1>
          <p className="text-muted-foreground mt-1">
            Review and repair returned ACH transactions with AI assistance.
            {transactions && <span className="ml-2 font-medium text-foreground">{(transactions as any[]).length} open cases</span>}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              data-testid="input-search"
              placeholder="Search name, ID, code..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 w-[220px] bg-card border-border/60 focus-visible:ring-primary/20"
            />
          </div>
          <Select value={selectedReturnCode} onValueChange={setSelectedReturnCode}>
            <SelectTrigger className="w-[140px] bg-card border-border/60" data-testid="select-return-code">
              <SelectValue placeholder="Return Code" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Codes</SelectItem>
              {returnCodes.map(code => (
                <SelectItem key={code} value={code}>{code} – {RETURN_CODE_LABELS[code] || code}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={selectedFileId} onValueChange={setSelectedFileId}>
            <SelectTrigger className="w-[160px] bg-card border-border/60" data-testid="select-file">
              <SelectValue placeholder="Source File" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Files</SelectItem>
              {(files as any[] || []).map((f: any) => (
                <SelectItem key={f.id} value={String(f.id)}>
                  {f.filename.replace(/ACH_|_\d{8}|\.txt|\.nacha/g, '').replace(/_/g, ' ')}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="glass-card rounded-2xl overflow-hidden">
        {isLoading ? (
          <div className="p-12 flex justify-center items-center">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow className="hover:bg-transparent border-b-border/60">
                  <TableHead className="font-semibold text-muted-foreground h-12 w-[130px]">Transaction ID</TableHead>
                  <TableHead className="font-semibold text-muted-foreground">Receiver / Account</TableHead>
                  <TableHead className="font-semibold text-muted-foreground w-[110px]">Amount</TableHead>
                  <TableHead className="font-semibold text-muted-foreground w-[220px]">Return Code & Reason</TableHead>
                  <TableHead className="font-semibold text-muted-foreground w-[140px]">Source File</TableHead>
                  <TableHead className="font-semibold text-muted-foreground w-[100px]">Status</TableHead>
                  <TableHead className="font-semibold text-muted-foreground text-right w-[110px]">AI Confidence</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredData.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
                      {(transactions as any[] || []).length === 0
                        ? "No open cases. All transactions have been resolved."
                        : "No transactions match the current filters."}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredData.map((tx: any) => (
                    <TableRow
                      key={tx.id}
                      data-testid={`row-transaction-${tx.id}`}
                      className="cursor-pointer hover:bg-muted/30 transition-colors group border-b-border/40"
                      onClick={() => setSelectedTxId(tx.id)}
                    >
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs font-medium">{tx.transactionId}</span>
                          {tx.isHighValue && (
                            <Tooltip>
                              <TooltipTrigger>
                                <span className="bg-amber-100 text-amber-700 text-[10px] px-1.5 py-0.5 rounded font-bold">HV</span>
                              </TooltipTrigger>
                              <TooltipContent>High Value — requires manager approval</TooltipContent>
                            </Tooltip>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium text-foreground text-sm">{tx.receiverName}</div>
                        <div className="text-xs text-muted-foreground font-mono mt-0.5">
                          Acct: ••••{tx.accountNumber?.slice(-4)} · {tx.routingNumber}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="font-semibold text-foreground text-sm">${Number(tx.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-bold border ${RETURN_CODE_COLORS[tx.returnCode] || 'bg-gray-100 text-gray-700'}`}>
                            {tx.returnCode}
                          </span>
                          <div className="text-xs text-muted-foreground leading-tight">
                            {tx.returnReason?.length > 40 ? tx.returnReason.slice(0, 40) + '…' : tx.returnReason}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {tx.fileId && fileMap[tx.fileId] ? (
                          <Tooltip>
                            <TooltipTrigger className="flex items-center gap-1.5 text-xs text-muted-foreground">
                              <FileText className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate max-w-[110px]">
                                {fileMap[tx.fileId].replace(/ACH_|\.txt|\.nacha/g, '').replace(/_/g, ' ')}
                              </span>
                            </TooltipTrigger>
                            <TooltipContent>{fileMap[tx.fileId]}</TooltipContent>
                          </Tooltip>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={tx.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        {tx.recommendation ? (
                          <div className={`inline-flex items-center justify-end gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border transition-colors
                            ${Number(tx.recommendation.confidenceScore) >= 80
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-100 group-hover:bg-emerald-100'
                              : Number(tx.recommendation.confidenceScore) >= 55
                              ? 'bg-amber-50 text-amber-700 border-amber-100 group-hover:bg-amber-100'
                              : 'bg-red-50 text-red-700 border-red-100 group-hover:bg-red-100'
                            }`}>
                            <Sparkles className="w-3.5 h-3.5" />
                            {Number(tx.recommendation.confidenceScore).toFixed(0)}%
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-xs">N/A</span>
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
        <p className="text-xs text-muted-foreground text-right">
          Showing {filteredData.length} of {(transactions as any[] || []).length} transactions · Click any row to open case details
        </p>
      )}

      <CaseDetailsSheet
        transactionId={selectedTxId}
        onClose={() => setSelectedTxId(null)}
      />
    </div>
  );
}
