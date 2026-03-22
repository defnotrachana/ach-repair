import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import multer from "multer";
import { openai } from "./replit_integrations/image/client"; // we can use this for the AI analysis if we wanted, or just mock it

const upload = multer({ storage: multer.memoryStorage() });

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Seed initial data
  await storage.seedMockDataIfEmpty();

  app.get(api.files.list.path, async (req, res) => {
    const files = await storage.getFiles();
    res.json(files);
  });

  // Mock file upload that generates fake transactions
  app.post(api.files.upload.path, upload.single('file'), async (req, res) => {
    try {
      const filename = req.file?.originalname || "Uploaded_ACH_File.txt";
      const file = await storage.createFile(filename);
      
      // We would normally parse the file here and call OpenAI to analyze it
      // For MVP we mock some transactions being extracted
      res.status(201).json(file);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      res.status(500).json({ message: "Upload failed" });
    }
  });

  app.get(api.transactions.list.path, async (req, res) => {
    const status = req.query.status as string;
    const fileId = req.query.fileId ? Number(req.query.fileId) : undefined;
    const txs = await storage.getTransactions(status, fileId);
    res.json(txs);
  });

  app.get(api.transactions.get.path, async (req, res) => {
    const tx = await storage.getTransaction(Number(req.params.id));
    if (!tx) return res.status(404).json({ message: 'Transaction not found' });
    res.json(tx);
  });

  app.post(api.transactions.action.path, async (req, res) => {
    try {
      const input = api.transactions.action.input.parse(req.body);
      const id = Number(req.params.id);
      
      const tx = await storage.getTransaction(id);
      if (!tx) return res.status(404).json({ message: 'Transaction not found' });

      let newStatus = tx.status;
      if (input.action === 'submit') {
        newStatus = tx.isHighValue ? 'pending_approval' : 'repaired';
      } else if (input.action === 'suspend') {
        newStatus = 'suspended';
      } else if (input.action === 'approve') {
        newStatus = 'repaired';
      } else if (input.action === 'reject') {
        newStatus = 'returned';
      }

      const updated = await storage.updateTransactionStatus(
        id, 
        newStatus, 
        input.updatedAccountNumber, 
        input.updatedRoutingNumber
      );
      
      await storage.createHistoryEntry({
        transactionId: id,
        actionTaken: input.action,
        notes: input.notes || null,
      });

      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      res.status(500).json({ message: "Action failed" });
    }
  });

  app.get(api.dashboard.stats.path, async (req, res) => {
    const stats = await storage.getDashboardStats();
    res.json(stats);
  });

  // ── AI Co-pilot ──────────────────────────────────────────────
  app.post(api.assistant.chat.path, async (req, res) => {
    try {
      const { messages, transactionId } = api.assistant.chat.input.parse(req.body);

      // Build contextual system prompt
      let txContext = '';
      if (transactionId) {
        const tx = await storage.getTransaction(transactionId);
        if (tx) {
          txContext = `
ACTIVE CASE CONTEXT:
- Transaction ID: ${tx.transactionId}
- Receiver: ${tx.receiverName}
- Amount: $${Number(tx.amount).toFixed(2)}
- Account: ****${tx.accountNumber?.slice(-4)} | Routing: ${tx.routingNumber}
- Return Code: ${tx.returnCode} — ${tx.returnReason}
- Status: ${tx.status}
- High Value: ${tx.isHighValue ? 'YES (requires manager approval)' : 'No'}
${tx.recommendation ? `- AI Recommendation: ${tx.recommendation.suggestedAction} (${tx.recommendation.confidenceScore}% confidence)
  Reasoning: ${tx.recommendation.reasoning}
  Suggested Value: ${tx.recommendation.suggestedValue || 'N/A'}` : ''}
${tx.history?.length ? `- History: ${tx.history.map((h: any) => `${h.actionTaken} on ${new Date(h.createdAt).toLocaleDateString()}${h.notes ? ' — ' + h.notes : ''}`).join('; ')}` : ''}`;
        }
      }

      // Inject a summary of all open cases for broader questions
      const openCases = await storage.getTransactions('returned,suspended');
      const openSummary = openCases.slice(0, 12).map((tx: any) =>
        `TX ${tx.transactionId}: ${tx.receiverName} | $${Number(tx.amount).toFixed(2)} | ${tx.returnCode} | ${tx.status}`
      ).join('\n');

      const systemPrompt = `You are ACH Repair Co-pilot, an expert AI assistant for a bank's ACH operations team. You help servicing agents resolve returned ACH transactions, interpret NACHA return codes, and communicate with receivers.

EXPERTISE:
- Deep knowledge of all NACHA return codes (R01–R29) and remediation strategies
- ACH network rules, RDFI/ODFI obligations, re-submission windows
- Account validation patterns (routing number formats, account number length by bank)
- OFAC/compliance awareness for codes like R16, R07, R10
- Professional outreach email drafting for payment recovery

RETURN CODE QUICK REFERENCE:
R01 Insufficient Funds — retry after 3-5 business days; check NSF history
R02 Account Closed — obtain new account from receiver; do not re-submit
R03 No Account/Unable to Locate — likely leading zeros stripped; pad to correct length; verify routing
R04 Invalid Account Number — cannot auto-fix; verify with originator records
R06 ODFI Return Request — review batch header; may need re-origination
R07 Authorization Revoked — requires NEW signed authorization; legal risk if re-submitted
R08 Stop Payment — contact receiver; resolve dispute before re-submission
R10 Not Authorized — requires manager sign-off and authorization verification
R16 Account Frozen/OFAC — COMPLIANCE HOLD; escalate to compliance team immediately
R20 Non-Transaction Account — request a checking or money-market account
R29 Corporate Not Authorized — requires updated corporate authorization agreement

GUIDELINES:
- Be concise, actionable, and professional
- Flag compliance risks clearly
- When drafting emails, use formal but friendly tone; reference transaction details from context
- Format emails with: Subject, Body, and suggested follow-up actions
- Never advise re-submitting without resolving the root cause
- For HIGH VALUE transactions (≥$25k) always recommend manager approval

${txContext ? `${txContext}\n` : ''}CURRENT OPEN CASES SNAPSHOT (${openCases.length} total):
${openSummary}
${openCases.length > 12 ? `...and ${openCases.length - 12} more cases` : ''}`;

      const completion = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          ...messages.map(m => ({ role: m.role as 'user' | 'assistant', content: m.content })),
        ],
        max_tokens: 1200,
        temperature: 0.4,
      });

      const reply = completion.choices[0]?.message?.content || 'I was unable to generate a response. Please try again.';
      res.json({ reply });
    } catch (err: any) {
      console.error('Assistant error:', err?.message);
      res.status(500).json({ message: 'Assistant unavailable. Please try again.' });
    }
  });

  return httpServer;
}
