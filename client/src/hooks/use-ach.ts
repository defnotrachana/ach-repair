import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";

// ==========================================
// TRANSACTIONS
// ==========================================

export function useTransactions(status?: string, fileId?: number) {
  return useQuery({
    queryKey: [api.transactions.list.path, status, fileId],
    queryFn: async () => {
      const searchParams = new URLSearchParams();
      if (status) searchParams.append("status", status);
      if (fileId) searchParams.append("fileId", fileId.toString());
      
      const url = `${api.transactions.list.path}${searchParams.toString() ? `?${searchParams.toString()}` : ''}`;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch transactions");
      return await res.json(); // Type parsing could be added here if needed
    },
  });
}

export function useTransaction(id: number | null) {
  return useQuery({
    queryKey: [api.transactions.get.path, id],
    queryFn: async () => {
      if (!id) return null;
      const url = buildUrl(api.transactions.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch transaction details");
      return await res.json();
    },
    enabled: !!id,
  });
}

type ActionPayload = {
  id: number;
  action: 'submit' | 'suspend' | 'approve' | 'reject';
  updatedAccountNumber?: string;
  updatedRoutingNumber?: string;
  notes?: string;
};

export function useTransactionAction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: ActionPayload) => {
      const { id, ...data } = payload;
      const validated = api.transactions.action.input.parse(data);
      const url = buildUrl(api.transactions.action.path, { id });
      
      const res = await fetch(url, {
        method: api.transactions.action.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: "Failed to process action" }));
        throw new Error(err.message || "Failed to process action");
      }
      return await res.json();
    },
    onSuccess: (_, variables) => {
      // Invalidate both list and specific item
      queryClient.invalidateQueries({ queryKey: [api.transactions.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.transactions.get.path, variables.id] });
      queryClient.invalidateQueries({ queryKey: [api.dashboard.stats.path] });
    },
  });
}

// ==========================================
// FILES
// ==========================================

export function useFiles() {
  return useQuery({
    queryKey: [api.files.list.path],
    queryFn: async () => {
      const res = await fetch(api.files.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch files");
      return await res.json();
    },
  });
}

export function useUploadFile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      
      const res = await fetch(api.files.upload.path, {
        method: api.files.upload.method,
        body: formData,
        credentials: "include",
      });
      
      if (!res.ok) throw new Error("Failed to upload file");
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.files.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.transactions.list.path] });
    },
  });
}

// ==========================================
// ASSISTANT
// ==========================================

export type ChatMessage = { role: 'user' | 'assistant'; content: string };

export function useAssistantChat() {
  return useMutation({
    mutationFn: async ({ messages, transactionId }: { messages: ChatMessage[]; transactionId?: number }) => {
      const res = await fetch(api.assistant.chat.path, {
        method: api.assistant.chat.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages, transactionId }),
        credentials: "include",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: "Assistant unavailable" }));
        throw new Error(err.message);
      }
      return await res.json() as { reply: string };
    },
  });
}

// ==========================================
// DASHBOARD
// ==========================================

export function useDashboardStats() {
  return useQuery({
    queryKey: [api.dashboard.stats.path],
    queryFn: async () => {
      const res = await fetch(api.dashboard.stats.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch stats");
      return await res.json();
    },
  });
}
