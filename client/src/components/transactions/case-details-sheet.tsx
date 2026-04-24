import { useEffect, useState } from "react";
import { format } from "date-fns";
import { AlertCircle, CheckCircle2, Loader2, Sparkles, XCircle } from "lucide-react";
import { useTransaction, useTransactionAction } from "@/hooks/use-ach";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { StatusBadge } from "./status-badge";

type CaseDetailsSheetProps = {
  transactionId: number | null;
  onClose: () => void;
  isManagerView?: boolean;
};

export function CaseDetailsSheet({
  transactionId,
  onClose,
  isManagerView = false,
}: CaseDetailsSheetProps) {
  const { data: transaction, isLoading } = useTransaction(transactionId);
  const actionMutation = useTransactionAction();
  const { toast } = useToast();

  const [accountNumber, setAccountNumber] = useState("");
  const [routingNumber, setRoutingNumber] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (transaction) {
      setAccountNumber(transaction.accountNumber || "");
      setRoutingNumber(transaction.routingNumber || "");
      setNotes("");
    }
  }, [transaction]);

  const applySuggestedFix = () => {
    if (transaction?.recommendation?.suggestedValue) {
      setAccountNumber(transaction.recommendation.suggestedValue);
      toast({
        title: "Suggestion Applied",
        description: "Form fields updated from the local recommendation.",
      });
    }
  };

  const handleAction = async (action: "submit" | "suspend" | "approve" | "reject") => {
    if (!transactionId) {
      return;
    }

    try {
      await actionMutation.mutateAsync({
        id: transactionId,
        action,
        updatedAccountNumber: accountNumber,
        updatedRoutingNumber: routingNumber,
        notes,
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
      <SheetContent className="flex w-full flex-col overflow-y-auto border-l-0 p-0 shadow-2xl sm:max-w-xl md:max-w-2xl">
        {isLoading ? (
          <div className="flex flex-1 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : transaction ? (
          <>
            <div className="border-b bg-muted/30 p-6">
              <SheetHeader className="space-y-4">
                <div className="flex items-center justify-between">
                  <StatusBadge status={transaction.status} />
                  <span className="font-mono text-sm font-medium text-muted-foreground">
                    ID: {transaction.transactionId}
                  </span>
                </div>
                <div>
                  <SheetTitle className="flex items-center gap-2 text-2xl">
                    Review Transaction
                    {transaction.isHighValue && (
                      <span className="rounded bg-amber-100 px-2 py-1 text-xs font-bold uppercase tracking-wider text-amber-800">
                        High Value
                      </span>
                    )}
                  </SheetTitle>
                  <SheetDescription className="mt-1 text-base">
                    Amount:{" "}
                    <span className="font-bold text-foreground">${Number(transaction.amount).toFixed(2)}</span> ·
                    Receiver: {transaction.receiverName}
                  </SheetDescription>
                </div>
              </SheetHeader>
            </div>

            <div className="flex-1 space-y-8 p-6">
              <div className="flex gap-3 rounded-xl border border-destructive/10 bg-destructive/5 p-4">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
                <div>
                  <h4 className="font-semibold text-destructive">Return Error: {transaction.returnCode}</h4>
                  <p className="mt-1 text-sm text-destructive/80">{transaction.returnReason}</p>
                </div>
              </div>

              {transaction.recommendation && (
                <div className="ai-glow relative overflow-hidden rounded-xl border border-purple-200 bg-gradient-to-b from-purple-50 to-white p-5">
                  <div className="absolute right-0 top-0 p-4">
                    <div className="flex items-center gap-1.5 rounded-full bg-purple-100 px-2.5 py-1 text-xs font-bold text-purple-700">
                      <Sparkles className="h-3.5 w-3.5" />
                      {Number(transaction.recommendation.confidenceScore).toFixed(1)}% Confidence
                    </div>
                  </div>

                  <h4 className="ai-gradient-text mb-3 flex items-center gap-2 text-lg font-semibold">
                    Suggested Repair Recommendation
                  </h4>

                  <div className="space-y-3">
                    <div>
                      <span className="mb-1 block text-sm font-medium text-muted-foreground">Reasoning</span>
                      <p className="text-sm leading-relaxed text-foreground/90">
                        {transaction.recommendation.reasoning}
                      </p>
                    </div>

                    <div className="flex items-center justify-between rounded-lg border border-purple-100 bg-white p-3 shadow-sm">
                      <div>
                        <span className="mb-1 block text-xs font-medium text-muted-foreground">Suggested Fix</span>
                        <code className="rounded bg-purple-50 px-2 py-0.5 font-mono text-sm font-semibold text-purple-700">
                          {transaction.recommendation.suggestedAction}
                        </code>
                      </div>

                      {!isManagerView && transaction.status !== "pending_approval" && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="border-purple-200 text-purple-700 hover:bg-purple-50"
                          onClick={applySuggestedFix}
                        >
                          Apply Fix
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-4">
                <h4 className="border-b pb-2 text-lg font-semibold">Repair Details</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="account">Account Number</Label>
                    <Input
                      id="account"
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value)}
                      disabled={isManagerView || transaction.status === "pending_approval"}
                      className="bg-background font-mono"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="routing">Routing Number</Label>
                    <Input
                      id="routing"
                      value={routingNumber}
                      onChange={(e) => setRoutingNumber(e.target.value)}
                      disabled={isManagerView || transaction.status === "pending_approval"}
                      className="bg-background font-mono"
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

              {transaction.history && transaction.history.length > 0 && (
                <div className="space-y-4 pt-4">
                  <h4 className="border-b pb-2 text-lg font-semibold">History</h4>
                  <div className="space-y-3">
                    {transaction.history.map((entry: any, index: number) => (
                      <div key={index} className="flex gap-3 text-sm">
                        <div className="mt-0.5">
                          <div className="mt-1.5 h-2 w-2 rounded-full bg-primary" />
                        </div>
                        <div>
                          <p className="capitalize font-medium">{entry.actionTaken}</p>
                          <p className="text-xs text-muted-foreground">
                            {format(new Date(entry.createdAt), "MMM d, yyyy HH:mm")}
                          </p>
                          {entry.notes && <p className="mt-1 italic text-muted-foreground">"{entry.notes}"</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="sticky bottom-0 mt-auto flex items-center justify-end gap-3 border-t bg-card p-6 shadow-[0_-10px_40px_rgba(0,0,0,0.05)]">
              <Button variant="ghost" onClick={onClose}>
                Cancel
              </Button>

              {!isManagerView ? (
                <>
                  <Button
                    variant="outline"
                    className="border-amber-200 text-amber-700 hover:bg-amber-50"
                    onClick={() => handleAction("suspend")}
                    disabled={actionMutation.isPending}
                  >
                    Suspend Review
                  </Button>
                  <Button
                    className="bg-primary text-primary-foreground shadow-lg shadow-primary/25 hover:bg-primary/90"
                    onClick={() => handleAction("submit")}
                    disabled={actionMutation.isPending}
                  >
                    {actionMutation.isPending ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="mr-2 h-4 w-4" />
                    )}
                    Submit Repair
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    variant="destructive"
                    className="shadow-lg shadow-destructive/25"
                    onClick={() => handleAction("reject")}
                    disabled={actionMutation.isPending}
                  >
                    <XCircle className="mr-2 h-4 w-4" />
                    Reject
                  </Button>
                  <Button
                    className="bg-emerald-600 text-white shadow-lg shadow-emerald-600/25 hover:bg-emerald-700"
                    onClick={() => handleAction("approve")}
                    disabled={actionMutation.isPending}
                  >
                    <CheckCircle2 className="mr-2 h-4 w-4" />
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
