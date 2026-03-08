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
import { Loader2, ShieldCheck, Search } from "lucide-react";
import { StatusBadge } from "@/components/transactions/status-badge";
import { CaseDetailsSheet } from "@/components/transactions/case-details-sheet";
import { Input } from "@/components/ui/input";

export default function ApprovalsPage() {
  const { data: transactions, isLoading } = useTransactions('pending_approval');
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
          <h1 className="text-3xl font-display font-bold text-foreground flex items-center gap-3">
            Manager Approvals
            <div className="bg-primary/10 text-primary text-sm px-3 py-1 rounded-full font-bold">
              {filteredData.length} Pending
            </div>
          </h1>
          <p className="text-muted-foreground mt-1">Review repaired high-value transactions before final submission.</p>
        </div>
        
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Search pending..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 w-full sm:w-[250px] bg-card border-border/60"
          />
        </div>
      </div>

      <div className="glass-card rounded-2xl overflow-hidden border-blue-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
        {isLoading ? (
          <div className="p-12 flex justify-center items-center">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-blue-50/50">
                <TableRow className="hover:bg-transparent border-b-blue-100">
                  <TableHead className="font-semibold text-muted-foreground h-12">Transaction ID</TableHead>
                  <TableHead className="font-semibold text-muted-foreground">Receiver</TableHead>
                  <TableHead className="font-semibold text-muted-foreground">Amount</TableHead>
                  <TableHead className="font-semibold text-muted-foreground">Original Error</TableHead>
                  <TableHead className="font-semibold text-muted-foreground">Status</TableHead>
                  <TableHead className="font-semibold text-muted-foreground text-right"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredData.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-16">
                      <div className="flex flex-col items-center justify-center text-muted-foreground">
                        <ShieldCheck className="w-12 h-12 text-muted-foreground/30 mb-3" />
                        <p className="text-lg font-medium text-foreground">Inbox Zero</p>
                        <p className="text-sm">No transactions currently require your approval.</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredData.map((tx: any) => (
                    <TableRow 
                      key={tx.id} 
                      className="cursor-pointer hover:bg-blue-50/30 transition-colors border-b-border/40"
                      onClick={() => setSelectedTxId(tx.id)}
                    >
                      <TableCell className="font-mono text-sm font-medium">{tx.transactionId}</TableCell>
                      <TableCell>
                        <div className="font-medium text-foreground">{tx.receiverName}</div>
                      </TableCell>
                      <TableCell className="font-bold text-foreground">
                        ${Number(tx.amount).toFixed(2)}
                      </TableCell>
                      <TableCell>
                        <span className="text-xs font-mono text-muted-foreground">{tx.returnCode}</span>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={tx.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <span className="text-primary text-sm font-medium hover:underline">Review &rarr;</span>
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
        isManagerView={true}
      />
    </div>
  );
}
