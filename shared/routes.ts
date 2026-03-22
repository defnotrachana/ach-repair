import { z } from 'zod';
import { insertAchFileSchema, achFiles, achTransactions, aiRecommendations, repairHistory } from './schema';

export const errorSchemas = {
  validation: z.object({ message: z.string(), field: z.string().optional() }),
  notFound: z.object({ message: z.string() }),
  internal: z.object({ message: z.string() }),
};

export const api = {
  files: {
    list: {
      method: 'GET' as const,
      path: '/api/files' as const,
      responses: {
        200: z.array(z.custom<typeof achFiles.$inferSelect>()),
      },
    },
    upload: {
      method: 'POST' as const,
      path: '/api/files' as const,
      responses: {
        201: z.custom<typeof achFiles.$inferSelect>(),
        400: errorSchemas.validation,
      },
    }
  },
  transactions: {
    list: {
      method: 'GET' as const,
      path: '/api/transactions' as const,
      input: z.object({ status: z.string().optional(), fileId: z.coerce.number().optional() }).optional(),
      responses: {
        200: z.array(z.any()), // TransactionWithDetails
      }
    },
    get: {
      method: 'GET' as const,
      path: '/api/transactions/:id' as const,
      responses: {
        200: z.any(),
        404: errorSchemas.notFound,
      }
    },
    action: {
      method: 'POST' as const,
      path: '/api/transactions/:id/action' as const,
      input: z.object({
        action: z.enum(['submit', 'suspend', 'approve', 'reject']),
        updatedAccountNumber: z.string().optional(),
        updatedRoutingNumber: z.string().optional(),
        notes: z.string().optional(),
      }),
      responses: {
        200: z.any(),
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
      }
    }
  },
  dashboard: {
    stats: {
      method: 'GET' as const,
      path: '/api/dashboard/stats' as const,
      responses: {
        200: z.any(),
      }
    }
  },
  assistant: {
    chat: {
      method: 'POST' as const,
      path: '/api/assistant/chat' as const,
      input: z.object({
        messages: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string() })),
        transactionId: z.number().optional(),
      }),
      responses: {
        200: z.object({ reply: z.string() }),
      }
    }
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
