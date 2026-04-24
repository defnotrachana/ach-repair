import { useEffect, useRef, useState } from "react";
import { Check, Copy, Lightbulb, Loader2, Mail, RefreshCw, Send, Sparkles, User, X } from "lucide-react";
import { useAssistantChat, useTransactions, type ChatMessage } from "@/hooks/use-ach";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const SUGGESTED_PROMPTS = [
  { label: "Explain R03", prompt: "Explain the R03 return code and what steps I should take to fix it." },
  { label: "R01 Rules", prompt: "What are the NACHA re-submission rules for an R01 Insufficient Funds return? How many days should I wait?" },
  { label: "Open Cases", prompt: "Give me a quick summary of the current open cases and which ones are most urgent to address." },
  { label: "R16 Compliance", prompt: "One of my cases has an R16 return (Account Frozen / OFAC). What compliance steps are required before I can take any action?" },
  { label: "Draft Email", prompt: "Draft a professional outreach email to a receiver asking them to provide updated bank account information because their ACH payment was returned with an R02 (Account Closed) code." },
  { label: "Approval Flow", prompt: "Explain the approval workflow for high-value ACH transactions in our system and why they require manager sign-off." },
];

type TimedMessage = ChatMessage & {
  id: number;
  createdAt: string;
};

function formatMessageTime(value: string) {
  return new Date(value).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function isEmailContent(text: string) {
  return (
    (text.toLowerCase().includes("subject:") || text.toLowerCase().includes("dear ")) &&
    (text.toLowerCase().includes("sincerely") ||
      text.toLowerCase().includes("regards") ||
      text.toLowerCase().includes("thank you"))
  );
}

function MessageBubble({
  msg,
  onCopy,
}: {
  msg: TimedMessage;
  onCopy: (text: string) => void;
}) {
  const isUser = msg.role === "user";
  const hasEmail = !isUser && isEmailContent(msg.content);
  const [copied, setCopied] = useState(false);

  const handleCopy = (text: string) => {
    onCopy(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatContent = (content: string) => {
    const lines = content.split("\n");
    return lines.map((line, i) => {
      if (line.startsWith("**") && line.endsWith("**")) {
        return (
          <p key={i} className="mb-1 mt-2 font-semibold">
            {line.slice(2, -2)}
          </p>
        );
      }
      if (line.startsWith("- ") || line.startsWith("• ")) {
        return (
          <li key={i} className="ml-4 list-disc">
            {line.slice(2)}
          </li>
        );
      }
      if (line.trim() === "") {
        return <br key={i} />;
      }
      return (
        <p key={i} className="leading-7">
          {line}
        </p>
      );
    });
  };

  return (
    <div className={cn("group flex gap-3", isUser ? "flex-row-reverse" : "flex-row")}>
      <div
        className={cn(
          "mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl shadow-sm",
          isUser
            ? "bg-primary text-primary-foreground"
            : "border border-orange-200 bg-orange-50 text-orange-600",
        )}
      >
        {isUser ? <User className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
      </div>

      <div className={cn("flex max-w-[min(100%,46rem)] flex-col gap-2", isUser ? "items-end" : "items-start")}>
        <div className="px-1 text-[11px] text-muted-foreground">{formatMessageTime(msg.createdAt)}</div>
        {hasEmail && (
          <div className="flex items-center gap-1.5 text-xs font-medium text-orange-600">
            <Mail className="h-3.5 w-3.5" />
            Email Draft
          </div>
        )}

        <div
          className={cn(
            "rounded-3xl px-4 py-3.5 text-sm shadow-sm sm:px-5",
            isUser
              ? "rounded-tr-md bg-primary text-primary-foreground"
              : hasEmail
                ? "rounded-tl-md border border-orange-200 bg-[linear-gradient(180deg,#fff7ed,#ffffff)] text-foreground"
                : "rounded-tl-md border border-border/70 bg-background/90 text-foreground",
          )}
        >
          {isUser ? <p className="leading-7">{msg.content}</p> : <div className="space-y-0.5">{formatContent(msg.content)}</div>}
        </div>

        {!isUser && (
          <div className="flex items-center gap-2 opacity-0 transition-opacity group-hover:opacity-100">
            <Button
              variant="ghost"
              size="sm"
              className="h-7 rounded-full px-2.5 text-xs text-muted-foreground hover:text-foreground"
              onClick={() => handleCopy(msg.content)}
            >
              {copied ? <Check className="mr-1 h-3 w-3 text-emerald-500" /> : <Copy className="mr-1 h-3 w-3" />}
              {copied ? "Copied" : "Copy"}
            </Button>
            {hasEmail && (
              <Badge variant="outline" className="h-7 rounded-full border-orange-200 bg-orange-50 px-2.5 text-[10px] text-orange-700">
                <Mail className="mr-1 h-3 w-3" /> Ready
              </Badge>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function AssistantPage() {
  const chatMutation = useAssistantChat();
  const { data: transactions } = useTransactions("returned,suspended");
  const { toast } = useToast();

  const [messages, setMessages] = useState<TimedMessage[]>([
    {
      id: 0,
      role: "assistant",
      createdAt: new Date().toISOString(),
      content: `Hello! This frontend ACH helper can help you with:

- **Return code analysis** for common NACHA issues
- **Case-specific guidance** using your local demo data
- **Draft outreach emails** for updated account requests
- **Compliance reminders** for R07, R10, and R16 workflows

Load a case context or use one of the prompts to get started.`,
    },
  ]);
  const [input, setInput] = useState("");
  const [selectedTxId, setSelectedTxId] = useState<string>("none");
  const [idCounter, setIdCounter] = useState(1);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, chatMutation.isPending]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) {
      return;
    }

    textarea.style.height = "0px";
    const nextHeight = Math.min(textarea.scrollHeight, 180);
    textarea.style.height = `${nextHeight}px`;
  }, [input]);

  const activeTransaction = ((transactions as any[]) || []).find((tx) => String(tx.id) === selectedTxId);

  const send = async (text?: string) => {
    const content = (text || input).trim();
    if (!content || chatMutation.isPending) {
      return;
    }

    const now = new Date().toISOString();
    const userMsg: TimedMessage = { id: idCounter, role: "user", content, createdAt: now };
    setIdCounter((count) => count + 1);
    setMessages((previous) => [...previous, userMsg]);
    setInput("");

    const historyForApi: ChatMessage[] = [...messages, userMsg]
      .filter((message) => message.id !== 0)
      .map((message) => ({ role: message.role, content: message.content }));

    try {
      const { reply } = await chatMutation.mutateAsync({
        messages: historyForApi,
        transactionId: activeTransaction?.id,
      });
      setMessages((previous) => [
        ...previous,
        { id: idCounter + 1, role: "assistant", content: reply, createdAt: new Date().toISOString() },
      ]);
      setIdCounter((count) => count + 2);
    } catch (err: any) {
      toast({ variant: "destructive", title: "Assistant Error", description: err.message });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const clearChat = () => {
    setMessages([
      {
        id: 0,
        role: "assistant",
        createdAt: new Date().toISOString(),
        content: "Chat cleared. What case or return code should we look at next?",
      },
    ]);
    setSelectedTxId("none");
    setInput("");
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Copied to clipboard" });
  };

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-1 overflow-hidden flex-col lg:flex-row">
      <aside className="hidden h-full w-[20rem] shrink-0 overflow-hidden border-r border-border/60 bg-[linear-gradient(180deg,hsl(var(--muted)/0.55),transparent)] lg:flex lg:flex-col">
        <div className="space-y-4 border-b border-border/60 px-5 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-100 text-orange-600">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-foreground">Case Helper</h1>
              <p className="text-xs text-muted-foreground">Responsive ACH chat workspace</p>
            </div>
          </div>

          <div className="rounded-2xl border border-border/70 bg-background/85 p-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Case Context</p>
            <div className="mt-2">
              <Select value={selectedTxId} onValueChange={setSelectedTxId}>
                <SelectTrigger className="h-10 w-full border-border/60 bg-background text-xs">
                  <SelectValue placeholder="No case loaded" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No case loaded</SelectItem>
                  {((transactions as any[]) || []).map((tx) => (
                    <SelectItem key={tx.id} value={String(tx.id)}>
                      {tx.transactionId} - {tx.receiverName} ({tx.returnCode})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <div className="flex-1 space-y-2 overflow-y-auto px-4 py-4">
          <div className="mb-2 flex items-center gap-2 px-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            <Lightbulb className="h-3.5 w-3.5" />
            Quick Prompts
          </div>
          {SUGGESTED_PROMPTS.map((prompt) => (
            <button
              key={prompt.label}
              onClick={() => send(prompt.prompt)}
              disabled={chatMutation.isPending}
              className="w-full rounded-2xl border border-border/60 bg-background/85 px-3 py-3 text-left text-sm text-foreground/80 transition hover:-translate-y-0.5 hover:border-orange-200 hover:bg-orange-50/60 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
            >
              {prompt.label}
            </button>
          ))}
        </div>

        <div className="border-t border-border/60 px-5 py-4 text-xs leading-6 text-muted-foreground">
          Replies use local demo data, so the page stays frontend-only while still feeling like a working ACH helper.
        </div>
      </aside>

      <section className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[linear-gradient(180deg,hsl(var(--background)),hsl(var(--muted)/0.25))]">
        <div className="shrink-0 border-b border-border/60 px-4 py-4 sm:px-5 lg:px-6">
          <div className="flex flex-col gap-3 lg:hidden">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-100 text-orange-600">
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h1 className="font-display text-lg font-bold text-foreground">Case Helper</h1>
                <p className="text-xs text-muted-foreground">Ask about returns, approvals, or outreach text</p>
              </div>
            </div>
            <Select value={selectedTxId} onValueChange={setSelectedTxId}>
              <SelectTrigger className="h-10 w-full border-border/60 bg-background text-xs">
                <SelectValue placeholder="No case loaded" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No case loaded</SelectItem>
                {((transactions as any[]) || []).map((tx) => (
                  <SelectItem key={tx.id} value={String(tx.id)}>
                    {tx.transactionId} - {tx.receiverName} ({tx.returnCode})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="hidden items-center justify-between gap-4 lg:flex">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-xl font-bold text-foreground">ACH Repair Co-pilot</h2>
                <Badge variant="outline" className="rounded-full border-emerald-200 bg-emerald-50 text-[10px] text-emerald-700">
                  Local data
                </Badge>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                Better suited for quick remediation guidance, summaries, and outreach drafts.
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={clearChat} className="rounded-full text-muted-foreground">
              <RefreshCw className="mr-1.5 h-4 w-4" /> Clear chat
            </Button>
          </div>

          {activeTransaction && (
            <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-orange-200/70 bg-orange-50/80 px-3 py-2.5 text-xs text-orange-800 sm:px-4">
              <span className="font-semibold">Loaded case</span>
              <span className="rounded-full bg-white px-2.5 py-1 font-mono ring-1 ring-orange-200">{activeTransaction.transactionId}</span>
              <span>{activeTransaction.receiverName}</span>
              <span>·</span>
              <span className="font-semibold">
                ${Number(activeTransaction.amount).toLocaleString("en-US", { minimumFractionDigits: 2 })}
              </span>
              <span>·</span>
              <span className="rounded-full bg-red-100 px-2.5 py-1 font-semibold text-red-700">{activeTransaction.returnCode}</span>
              <button onClick={() => setSelectedTxId("none")} className="ml-auto text-orange-500 transition hover:text-orange-700">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="relative min-h-0 flex-1">
            <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-8 bg-gradient-to-b from-background/95 to-transparent" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-10 bg-gradient-to-t from-background/95 to-transparent" />
            <div className="min-h-0 h-full overflow-y-auto px-4 py-5 sm:px-5 lg:px-6">
            <div className="mx-auto flex max-w-4xl flex-col gap-5">
              {messages.map((message) => (
                <MessageBubble key={message.id} msg={message} onCopy={copyToClipboard} />
              ))}

              {chatMutation.isPending && (
                <div className="flex gap-3">
                  <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border border-orange-200 bg-orange-50 text-orange-600">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <div className="flex items-center gap-3 rounded-3xl rounded-tl-md border border-border/70 bg-background/90 px-4 py-3 text-sm text-muted-foreground shadow-sm">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 animate-[bounce_1s_infinite] rounded-full bg-orange-400 [animation-delay:-0.2s]" />
                      <span className="h-2 w-2 animate-[bounce_1s_infinite] rounded-full bg-orange-400 [animation-delay:-0.1s]" />
                      <span className="h-2 w-2 animate-[bounce_1s_infinite] rounded-full bg-orange-400" />
                    </div>
                    <span>Reviewing{activeTransaction ? ` case ${activeTransaction.transactionId}` : ""}...</span>
                    <Loader2 className="h-4 w-4 animate-spin text-orange-500" />
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>
          </div>
          </div>

          <div className="shrink-0 border-t border-border/60 bg-background/88 px-4 py-3 backdrop-blur lg:hidden">
            <div className="flex gap-2 overflow-x-auto pb-1">
              {SUGGESTED_PROMPTS.slice(0, 4).map((prompt) => (
                <button
                  key={prompt.label}
                  onClick={() => send(prompt.prompt)}
                  disabled={chatMutation.isPending}
                  className="shrink-0 rounded-full border border-border/60 bg-card px-3 py-1.5 text-xs text-muted-foreground transition hover:border-orange-200 hover:text-foreground"
                >
                  {prompt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="shrink-0 border-t border-border/60 bg-background/94 px-4 py-4 backdrop-blur sm:px-5 lg:px-6">
            <div className="mx-auto max-w-4xl">
              <div className="flex items-end gap-3">
                <div className="relative flex-1">
                  <Textarea
                    ref={textareaRef}
                    data-testid="input-chat-message"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={
                      activeTransaction
                        ? `Ask about ${activeTransaction.transactionId} (${activeTransaction.returnCode})...`
                        : "Ask about return codes, cases, or request an email draft..."
                    }
                    className="min-h-[58px] max-h-[180px] resize-none overflow-y-auto rounded-3xl border-border/70 bg-background px-4 py-4 pr-14 text-sm shadow-sm focus-visible:ring-orange-200"
                    rows={1}
                  />
                  <Button
                    data-testid="button-send-message"
                    onClick={() => send()}
                    disabled={!input.trim() || chatMutation.isPending}
                    className="absolute bottom-3 right-3 h-10 w-10 rounded-2xl bg-primary p-0 shadow-lg shadow-primary/20 hover:bg-primary/90"
                  >
                    {chatMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
              <div className="mt-2 flex flex-col gap-2 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                <span>Shift+Enter for a new line</span>
                <Button variant="ghost" size="sm" onClick={clearChat} className="h-7 self-start rounded-full px-2.5 text-[11px] text-muted-foreground lg:hidden">
                  <RefreshCw className="mr-1 h-3 w-3" /> Clear
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
