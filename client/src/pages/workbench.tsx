import { useState } from "react";
import { useTransactions } from "@/hooks/use-ach";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Search, Loader2, Sparkles, Filter } from "lucide-react";
import { StatusBadge } from "@/components/transactions/status-badge";
import { CaseDetailsSheet } from "@/components/transactions/case-details-sheet";
import { Button } from "@/components/ui/button";

export default function WorkbenchPage() {
  const { data: transactions, isLoading } = useTransactions('returned,suspended');
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTxId, setSelectedTxId] = useState<number | null>(null);

  const filteredData = transactions?.filter((tx: any) => 
    tx.receiverName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    tx.transactionId.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Repair Workbench</h1>
          <p className="text-muted-foreground mt-1">Review and repair returned ACH transactions with AI assistance.</p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Search receiver or ID..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 w-full sm:w-[250px] bg-card border-border/60 focus-visible:ring-primary/20"
            />
          </div>
          <Button variant="outline" size="icon">
            <Filter className="w-4 h-4 text-muted-foreground" />
          </Button>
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
                  <TableHead className="font-semibold text-muted-foreground h-12">Transaction ID</TableHead>
                  <TableHead className="font-semibold text-muted-foreground">Receiver</TableHead>
                  <TableHead className="font-semibold text-muted-foreground">Amount</TableHead>
                  <TableHead className="font-semibold text-muted-foreground">Error Code</TableHead>
                  <TableHead className="font-semibold text-muted-foreground">Status</TableHead>
                  <TableHead className="font-semibold text-muted-foreground text-right">AI Confidence</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredData.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                      No returned transactions found. You're all caught up!
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredData.map((tx: any) => (
                    <TableRow 
                      key={tx.id} 
                      className="cursor-pointer hover:bg-muted/30 transition-colors group border-b-border/40"
                      onClick={() => setSelectedTxId(tx.id)}
                    >
                      <TableCell className="font-mono text-sm font-medium">{tx.transactionId}</TableCell>
                      <TableCell>
                        <div className="font-medium text-foreground">{tx.receiverName}</div>
                        <div className="text-xs text-muted-foreground">Acct: ••••{tx.accountNumber.slice(-4)}</div>
                      </TableCell>
                      <TableCell className="font-semibold text-foreground">
                        ${Number(tx.amount).toFixed(2)}
                      </TableCell>
                      <TableCell>
                        <div className="inline-flex items-center gap-1.5 bg-destructive/10 text-destructive px-2 py-1 rounded text-xs font-bold">
                          {tx.returnCode}
                        </div>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={tx.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        {tx.recommendation ? (
                          <div className="inline-flex items-center justify-end gap-1.5 text-purple-600 bg-purple-50 px-2.5 py-1 rounded-full text-xs font-bold border border-purple-100 group-hover:bg-purple-100 transition-colors">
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

      <CaseDetailsSheet 
        transactionId={selectedTxId} 
        onClose={() => setSelectedTxId(null)} 
      />
    </div>
  );
}
