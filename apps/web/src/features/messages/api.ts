import type { MessageConversationItem, MessageItem } from "@hireloop/shared";
import { apiRequest } from "@/lib/api";

export const messagesApi = {
  getConversations: () => apiRequest<MessageConversationItem[]>("/messages"),
  startConversation: (jobId: string, message: string) =>
    apiRequest<{ conversationId: string }>("/messages", {
      method: "POST",
      body: { jobId, message },
    }),
  startOpenSourceWorkConversation: (workId: string, message: string) =>
    apiRequest<{ conversationId: string }>(`/messages/open-source-work/${workId}`, {
      method: "POST",
      body: { message },
    }),
  getMessages: (conversationId: string) =>
    apiRequest<MessageItem[]>(`/messages/${conversationId}/messages`),
  sendMessage: (conversationId: string, message: string) =>
    apiRequest<MessageItem>(`/messages/${conversationId}/messages`, {
      method: "POST",
      body: { message },
    }),
  markRead: (conversationId: string) =>
    apiRequest<{ count: number }>(`/messages/${conversationId}/read`, {
      method: "POST",
    }),
};
