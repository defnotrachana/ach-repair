import { useState, useRef, useEffect } from "react";
import { useAssistantChat, useTransactions, type ChatMessage } from "@/hooks/use-ach";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Sparkles, Send, Loader2, Bot, User, Copy, Check, Mail,
  RefreshCw, Lightbulb, X
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const SUGGESTED_PROMPTS = [
  { label: "Explain R03 return code", prompt: "Explain the R03 return code and what steps I should take to fix it." },
  { label: "Re-submission rules for R01", prompt: "What are the NACHA re-submission rules for an R01 Insufficient Funds return? How many days should I wait?" },
  { label: "Summarize open cases", prompt: "Give me a quick summary of the current open cases and which ones are most urgent to address." },
  { label: "OFAC / R16 compliance", prompt: "One of my cases has an R16 return (Account Frozen / OFAC). What compliance steps are required before I can take any action?" },
  { label: "Draft account update email", prompt: "Draft a professional outreach email to a receiver asking them to provide updated bank account information because their ACH payment was returned with an R02 (Account Closed) code." },
  { label: "High-value approval flow", prompt: "Explain the approval workflow for high-value ACH transactions in our system and why they require manager sign-off." },
];

function isEmailContent(text: string) {
  return (text.toLowerCase().includes('subject:') || text.toLowerCase().includes('dear ')) &&
    (text.toLowerCase().includes('sincerely') || text.toLowerCase().includes('regards') || text.toLowerCase().includes('thank you'));
}

function MessageBubble({ msg, onCopy }: { msg: ChatMessage & { id: number }; onCopy: (text: string) => void }) {
  const isUser = msg.role === 'user';
  const hasEmail = !isUser && isEmailContent(msg.content);
  const [copied, setCopied] = useState(false);

  const handleCopy = (text: string) => {
    onCopy(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatContent = (content: string) => {
    const lines = content.split('\n');
    return lines.map((line, i) => {
      if (line.startsWith('**') && line.endsWith('**')) {
        return <p key={i} className="font-bold mt-2 mb-1">{line.slice(2, -2)}</p>;
      }
      if (line.startsWith('- ') || line.startsWith('• ')) {
        return <li key={i} className="ml-4 list-disc">{line.slice(2)}</li>;
      }
      if (line.match(/^#+\s/)) {
        const level = line.match(/^#+/)?.[0].length || 1;
        const text = line.replace(/^#+\s/, '');
        return <p key={i} className={cn("font-bold mt-3 mb-1", level === 1 ? "text-base" : "text-sm")}>{text}</p>;
      }
      if (line.trim() === '') return <br key={i} />;
      return <p key={i} className="leading-relaxed">{line}</p>;
    });
  };

  return (
    <div className={cn("flex gap-3 group", isUser ? "flex-row-reverse" : "flex-row")}>
      <div className={cn(
        "w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5",
        isUser ? "bg-primary text-primary-foreground" : "bg-purple-100 text-purple-700 border border-purple-200"
      )}>
        {isUser ? <User className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
      </div>

      <div className={cn("flex flex-col gap-1 max-w-[80%]", isUser ? "items-end" : "items-start")}>
        {hasEmail && (
          <div className="flex items-center gap-1.5 text-xs text-purple-600 mb-1">
            <Mail className="w-3.5 h-3.5" />
            <span className="font-medium">Email Draft Detected</span>
          </div>
        )}
        <div className={cn(
          "rounded-2xl px-4 py-3 text-sm shadow-sm",
          isUser
            ? "bg-primary text-primary-foreground rounded-tr-sm"
            : hasEmail
            ? "bg-gradient-to-br from-purple-50 to-indigo-50 border border-purple-200 text-foreground rounded-tl-sm"
            : "bg-card border border-border/60 text-foreground rounded-tl-sm"
        )}>
          {isUser ? (
            <p className="leading-relaxed">{msg.content}</p>
          ) : (
            <div className="space-y-0.5 text-sm">{formatContent(msg.content)}</div>
          )}
        </div>

        {!isUser && (
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button
              variant="ghost"
              size="sm"
              className="h-6 px-2 text-xs text-muted-foreground hover:text-foreground"
              onClick={() => handleCopy(msg.content)}
            >
              {copied ? <Check className="w-3 h-3 mr-1 text-emerald-500" /> : <Copy className="w-3 h-3 mr-1" />}
              {copied ? "Copied" : "Copy"}
            </Button>
            {hasEmail && (
              <Badge variant="outline" className="h-6 text-[10px] text-purple-600 border-purple-200 bg-purple-50">
                <Mail className="w-3 h-3 mr-1" /> Ready to send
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
  const { data: transactions } = useTransactions('returned,suspended');
  const { toast } = useToast();

  const [messages, setMessages] = useState<(ChatMessage & { id: number })[]>([
    {
      id: 0,
      role: 'assistant',
      content: `Hello! I'm your ACH Repair Co-pilot. I can help you with:

- **Return code analysis** — explain any NACHA code and suggest remediation steps
- **Case-specific advice** — load a transaction from the dropdown and ask me anything about it
- **Email drafting** — generate professional outreach emails for account updates, stop payments, and more
- **Compliance guidance** — R16 OFAC holds, R07 authorization revocations, and high-value approval flows

Select a case from the dropdown above or type your question to get started.`
    }
  ]);
  const [input, setInput] = useState("");
  const [selectedTxId, setSelectedTxId] = useState<string>("none");
  const [idCounter, setIdCounter] = useState(1);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, chatMutation.isPending]);

  const activeTransaction = (transactions as any[] || []).find(
    (tx: any) => String(tx.id) === selectedTxId
  );

  const send = async (text?: string) => {
    const content = (text || input).trim();
    if (!content || chatMutation.isPending) return;

    const userMsg: ChatMessage & { id: number } = { id: idCounter, role: 'user', content };
    setIdCounter(c => c + 1);
    setMessages(prev => [...prev, userMsg]);
    setInput("");

    const historyForApi: ChatMessage[] = [...messages, userMsg]
      .filter(m => m.id !== 0)
      .map(m => ({ role: m.role, content: m.content }));

    try {
      const { reply } = await chatMutation.mutateAsync({
        messages: historyForApi,
        transactionId: activeTransaction?.id,
      });
      setMessages(prev => [...prev, { id: idCounter + 1, role: 'assistant', content: reply }]);
      setIdCounter(c => c + 2);
    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Co-pilot Error', description: err.message });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const clearChat = () => {
    setMessages([{
      id: 0,
      role: 'assistant',
      content: "Chat cleared. How can I help you with your ACH cases?"
    }]);
    setSelectedTxId("none");
    setInput("");
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Copied to clipboard" });
  };

  return (
    <div className="h-full flex flex-col gap-0 animate-in fade-in slide-in-from-bottom-4 duration-500 -m-6 md:-m-8">

      {/* Header bar */}
      <div className="px-6 py-4 border-b border-border/40 bg-card/60 backdrop-blur-sm flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center border border-purple-200">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display font-bold text-lg leading-none">ACH Repair Co-pilot</h1>
            <p className="text-xs text-muted-foreground mt-0.5">AI-powered assistant for ACH operations</p>
          </div>
          <Badge variant="outline" className="ml-2 text-[10px] text-emerald-600 border-emerald-200 bg-emerald-50">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full mr-1.5 inline-block animate-pulse" />
            Online
          </Badge>
        </div>

        <div className="flex items-center gap-3">
          {/* Case context selector */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground font-medium hidden sm:block">Case context:</span>
            <Select value={selectedTxId} onValueChange={setSelectedTxId}>
              <SelectTrigger className="w-[220px] h-9 text-xs bg-background border-border/60" data-testid="select-case-context">
                <SelectValue placeholder="No case loaded" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No case loaded</SelectItem>
                {(transactions as any[] || []).map((tx: any) => (
                  <SelectItem key={tx.id} value={String(tx.id)}>
                    {tx.transactionId} — {tx.receiverName} ({tx.returnCode})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button variant="ghost" size="sm" onClick={clearChat} className="text-muted-foreground h-9">
            <RefreshCw className="w-4 h-4 mr-1.5" /> Clear
          </Button>
        </div>
      </div>

      {/* Active case context pill */}
      {activeTransaction && (
        <div className="px-6 py-2 bg-purple-50/60 border-b border-purple-100 flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-2 text-xs text-purple-700 font-medium">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Case loaded:</span>
            <span className="font-mono bg-purple-100 px-2 py-0.5 rounded">{activeTransaction.transactionId}</span>
            <span>·</span>
            <span>{activeTransaction.receiverName}</span>
            <span>·</span>
            <span className="font-bold">${Number(activeTransaction.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
            <span>·</span>
            <span className="bg-red-100 text-red-700 px-1.5 py-0.5 rounded text-[10px] font-bold">{activeTransaction.returnCode}</span>
          </div>
          <button onClick={() => setSelectedTxId("none")} className="ml-auto text-purple-400 hover:text-purple-700">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="flex flex-1 min-h-0">
        {/* Suggested prompts sidebar */}
        <div className="hidden lg:flex flex-col w-64 shrink-0 border-r border-border/40 bg-muted/20 p-4 gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
            <Lightbulb className="w-3.5 h-3.5" />
            Quick Prompts
          </div>
          <div className="space-y-1.5">
            {SUGGESTED_PROMPTS.map((p) => (
              <button
                key={p.label}
                data-testid={`prompt-${p.label.toLowerCase().replace(/\s+/g, '-')}`}
                onClick={() => send(p.prompt)}
                disabled={chatMutation.isPending}
                className="w-full text-left px-3 py-2.5 text-xs text-foreground/80 hover:text-foreground hover:bg-card rounded-lg border border-transparent hover:border-border/60 transition-all leading-snug disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="mt-auto pt-4 border-t border-border/40 text-[10px] text-muted-foreground leading-relaxed">
            Co-pilot has access to all open cases and full NACHA return code knowledge.
          </div>
        </div>

        {/* Chat area */}
        <div className="flex flex-col flex-1 min-w-0 min-h-0">
          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5">
            {messages.map(msg => (
              <MessageBubble key={msg.id} msg={msg} onCopy={copyToClipboard} />
            ))}

            {chatMutation.isPending && (
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-700 border border-purple-200 flex items-center justify-center shrink-0 mt-0.5">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="bg-card border border-border/60 rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-purple-500" />
                  <span className="text-sm text-muted-foreground">Analyzing{activeTransaction ? ` case ${activeTransaction.transactionId}` : ''}…</span>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Mobile quick prompts */}
          <div className="lg:hidden px-4 py-2 border-t border-border/30 bg-muted/20 flex gap-2 overflow-x-auto shrink-0">
            {SUGGESTED_PROMPTS.slice(0, 3).map(p => (
              <button
                key={p.label}
                onClick={() => send(p.prompt)}
                disabled={chatMutation.isPending}
                className="shrink-0 text-xs bg-card border border-border/60 rounded-full px-3 py-1.5 text-muted-foreground hover:text-foreground hover:border-primary/40 transition-all"
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Input bar */}
          <div className="px-6 py-4 border-t border-border/40 bg-card/50 shrink-0">
            <div className="flex gap-3 items-end">
              <div className="flex-1 relative">
                <Textarea
                  ref={textareaRef}
                  data-testid="input-chat-message"
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={activeTransaction
                    ? `Ask about ${activeTransaction.transactionId} (${activeTransaction.returnCode})…`
                    : "Ask about return codes, cases, or request an email draft… (Enter to send)"}
                  className="resize-none min-h-[52px] max-h-[140px] bg-background border-border/60 focus-visible:ring-primary/20 pr-4 text-sm"
                  rows={1}
                />
              </div>
              <Button
                data-testid="button-send-message"
                onClick={() => send()}
                disabled={!input.trim() || chatMutation.isPending}
                className="h-[52px] w-[52px] p-0 shrink-0 bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20"
              >
                {chatMutation.isPending
                  ? <Loader2 className="w-5 h-5 animate-spin" />
                  : <Send className="w-5 h-5" />
                }
              </Button>
            </div>
            <p className="text-[10px] text-muted-foreground mt-2 text-center">
              Shift+Enter for new line · Co-pilot uses live case data from your workbench
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
