import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  assistantChat,
  getDashboardStats,
  getFiles,
  getTransaction,
  getTransactions,
  updateTransactionAction,
  uploadFile,
} from "@/lib/ach-store";
import type { ChatMessage } from "@/lib/ach-types";

export type { ChatMessage } from "@/lib/ach-types";

// ==========================================
// TRANSACTIONS
// ==========================================

export function useTransactions(status?: string, fileId?: number) {
  return useQuery({
    queryKey: ["transactions", status, fileId],
    queryFn: () => getTransactions(status, fileId),
  });
}

export function useTransaction(id: number | null) {
  return useQuery({
    queryKey: ["transaction", id],
    queryFn: () => (id ? getTransaction(id) : null),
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
    mutationFn: (payload: ActionPayload) => updateTransactionAction(payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["transaction", variables.id] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
    },
  });
}

// ==========================================
// FILES
// ==========================================

export function useFiles() {
  return useQuery({
    queryKey: ["files"],
    queryFn: () => getFiles(),
  });
}

export function useUploadFile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => uploadFile(file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["files"] });
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
    },
  });
}

// ==========================================
// ASSISTANT
// ==========================================

export function useAssistantChat() {
  return useMutation({
    mutationFn: ({ messages, transactionId }: { messages: ChatMessage[]; transactionId?: number }) =>
      assistantChat({ messages, transactionId }),
  });
}

// ==========================================
// DASHBOARD
// ==========================================

export function useDashboardStats() {
  return useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: () => getDashboardStats(),
  });
}
