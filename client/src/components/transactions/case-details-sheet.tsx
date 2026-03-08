import { useState, useEffect } from "react";
import { useTransaction, useTransactionAction } from "@/hooks/use-ach";
import { format } from "date-fns";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "./status-badge";
import { Sparkles, AlertCircle, CheckCircle2, XCircle, ArrowRight, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Separator } from "@/components/ui/separator";

type CaseDetailsSheetProps = {
  transactionId: number | null;
  onClose: () => void;
  isManagerView?: boolean;
};

export function CaseDetailsSheet({ transactionId, onClose, isManagerView = false }: CaseDetailsSheetProps) {
  const { data: transaction, isLoading } = useTransaction(transactionId);
  const actionMutation = useTransactionAction();
  const { toast } = useToast();

  const [accountNumber, setAccountNumber] = useState("");
  const [routingNumber, setRoutingNumber] = useState("");
  const [notes, setNotes] = useState("");

  // Sync form with loaded data
  useEffect(() => {
    if (transaction) {
      setAccountNumber(transaction.accountNumber || "");
      setRoutingNumber(transaction.routingNumber || "");
      setNotes("");
    }
  }, [transaction]);

  // If AI suggests a value, apply it to the form
  const applyAiSuggestion = () => {
    if (transaction?.recommendation?.suggestedValue) {
      // Assuming suggestion might be JSON or simple string based on action
      // Simplified: just update account number for this demo
      setAccountNumber(transaction.recommendation.suggestedValue);
      toast({
        title: "AI Suggestion Applied",
        description: "Form fields updated based on AI recommendation.",
      });
    }
  };

  const handleAction = async (action: 'submit' | 'suspend' | 'approve' | 'reject') => {
    if (!transactionId) return;

    try {
      await actionMutation.mutateAsync({
        id: transactionId,
        action,
        updatedAccountNumber: accountNumber,
        updatedRoutingNumber: routingNumber,
        notes
      });

      toast({
        title: "Success",
        description: `Transaction ${action}ed successfully.`,
      });
      onClose();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Action Failed",
        description: error.message,
      });
    }
  };

  return (
    <Sheet open={!!transactionId} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full sm:max-w-xl md:max-w-2xl overflow-y-auto border-l-0 shadow-2xl p-0 flex flex-col">
        {isLoading ? (
          <div className="flex-1 flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : transaction ? (
          <>
            <div className="bg-muted/30 p-6 border-b">
              <SheetHeader className="space-y-4">
                <div className="flex items-center justify-between">
                  <StatusBadge status={transaction.status} />
                  <span className="text-sm font-medium text-muted-foreground font-mono">
                    ID: {transaction.transactionId}
                  </span>
                </div>
                <div>
                  <SheetTitle className="text-2xl flex items-center gap-2">
                    Review Transaction
                    {transaction.isHighValue && (
                      <span className="bg-amber-100 text-amber-800 text-xs px-2 py-1 rounded font-bold uppercase tracking-wider">
                        High Value
                      </span>
                    )}
                  </SheetTitle>
                  <SheetDescription className="text-base mt-1">
                    Amount: <span className="font-bold text-foreground">${Number(transaction.amount).toFixed(2)}</span> • Receiver: {transaction.receiverName}
                  </SheetDescription>
                </div>
              </SheetHeader>
            </div>

            <div className="p-6 space-y-8 flex-1">
              {/* Original Error Info */}
              <div className="bg-destructive/5 border border-destructive/10 rounded-xl p-4 flex gap-3">
                <AlertCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-destructive">Return Error: {transaction.returnCode}</h4>
                  <p className="text-sm text-destructive/80 mt-1">{transaction.returnReason}</p>
                </div>
              </div>

              {/* AI Recommendation Box */}
              {transaction.recommendation && (
                <div className="relative overflow-hidden rounded-xl border border-purple-200 bg-gradient-to-b from-purple-50 to-white p-5 ai-glow">
                  <div className="absolute top-0 right-0 p-4">
                    <div className="flex items-center gap-1.5 text-purple-700 bg-purple-100 px-2.5 py-1 rounded-full text-xs font-bold">
                      <Sparkles className="w-3.5 h-3.5" />
                      {Number(transaction.recommendation.confidenceScore).toFixed(1)}% Confidence
                    </div>
                  </div>
                  
                  <h4 className="font-semibold ai-gradient-text flex items-center gap-2 mb-3 text-lg">
                    AI Analysis & Recommendation
                  </h4>
                  
                  <div className="space-y-3">
                    <div>
                      <span className="text-sm font-medium text-muted-foreground block mb-1">Reasoning</span>
                      <p className="text-sm text-foreground/90 leading-relaxed">
                        {transaction.recommendation.reasoning}
                      </p>
                    </div>
                    
                    <div className="bg-white rounded-lg p-3 border border-purple-100 shadow-sm flex items-center justify-between">
                      <div>
                        <span className="text-xs font-medium text-muted-foreground block mb-1">Suggested Fix</span>
                        <code className="text-sm font-mono text-purple-700 font-semibold bg-purple-50 px-2 py-0.5 rounded">
                          {transaction.recommendation.suggestedAction}
                        </code>
                      </div>
                      
                      {!isManagerView && transaction.status !== 'pending_approval' && (
                        <Button variant="outline" size="sm" className="border-purple-200 text-purple-700 hover:bg-purple-50" onClick={applyAiSuggestion}>
                          Apply Fix
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Editable Form */}
              <div className="space-y-4">
                <h4 className="font-semibold text-lg border-b pb-2">Repair Details</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="account">Account Number</Label>
                    <Input 
                      id="account" 
                      value={accountNumber} 
                      onChange={(e) => setAccountNumber(e.target.value)}
                      disabled={isManagerView || transaction.status === 'pending_approval'}
                      className="font-mono bg-background"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="routing">Routing Number</Label>
                    <Input 
                      id="routing" 
                      value={routingNumber} 
                      onChange={(e) => setRoutingNumber(e.target.value)}
                      disabled={isManagerView || transaction.status === 'pending_approval'}
                      className="font-mono bg-background"
                    />
                  </div>
                </div>
                
                <div className="space-y-2 pt-2">
                  <Label htmlFor="notes">Action Notes (Optional)</Label>
                  <Input 
                    id="notes" 
                    placeholder="E.g., Verified with customer via phone..." 
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="bg-background"
                  />
                </div>
              </div>

              {/* History Timeline */}
              {transaction.history && transaction.history.length > 0 && (
                <div className="space-y-4 pt-4">
                  <h4 className="font-semibold text-lg border-b pb-2">History</h4>
                  <div className="space-y-3">
                    {transaction.history.map((h: any, i: number) => (
                      <div key={i} className="flex gap-3 text-sm">
                        <div className="mt-0.5">
                          <div className="w-2 h-2 rounded-full bg-primary mt-1.5" />
                        </div>
                        <div>
                          <p className="font-medium capitalize">{h.actionTaken}</p>
                          <p className="text-muted-foreground text-xs">{format(new Date(h.createdAt), 'MMM d, yyyy HH:mm')}</p>
                          {h.notes && <p className="text-muted-foreground mt-1 italic">"{h.notes}"</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Actions Footer */}
            <div className="p-6 bg-card border-t shadow-[0_-10px_40px_rgba(0,0,0,0.05)] mt-auto flex items-center justify-end gap-3 sticky bottom-0">
              <Button variant="ghost" onClick={onClose}>Cancel</Button>
              
              {!isManagerView ? (
                <>
                  <Button 
                    variant="outline" 
                    className="border-amber-200 text-amber-700 hover:bg-amber-50"
                    onClick={() => handleAction('suspend')}
                    disabled={actionMutation.isPending}
                  >
                    Suspend Review
                  </Button>
                  <Button 
                    className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/25"
                    onClick={() => handleAction('submit')}
                    disabled={actionMutation.isPending}
                  >
                    {actionMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                    Submit Repair
                  </Button>
                </>
              ) : (
                <>
                  <Button 
                    variant="destructive" 
                    className="shadow-lg shadow-destructive/25"
                    onClick={() => handleAction('reject')}
                    disabled={actionMutation.isPending}
                  >
                    <XCircle className="w-4 h-4 mr-2" />
                    Reject
                  </Button>
                  <Button 
                    className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/25"
                    onClick={() => handleAction('approve')}
                    disabled={actionMutation.isPending}
                  >
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                    Approve
                  </Button>
                </>
              )}
            </div>
          </>
        ) : (
          <div className="p-6 text-center text-muted-foreground">Transaction not found</div>
        )}
      </SheetContent>
    </Sheet>
  );
}
