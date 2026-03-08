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

  return httpServer;
}
