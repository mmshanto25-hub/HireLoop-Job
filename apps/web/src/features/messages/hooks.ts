import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { messagesApi } from "./api";

export const messageKeys = {
  conversations: ["messages", "conversations"] as const,
  conversation: (conversationId: string) => ["messages", "conversation", conversationId] as const,
};

export function useMessageConversations(enabled = true) {
  return useQuery({
    queryKey: messageKeys.conversations,
    queryFn: messagesApi.getConversations,
    enabled,
    refetchInterval: 30_000,
  });
}

export function useUnreadMessagesCount(enabled = true) {
  const query = useMessageConversations(enabled);
  return {
    ...query,
    data: query.data?.reduce((total, conversation) => total + conversation.unreadCount, 0) ?? 0,
  };
}

export function useConversationMessages(conversationId: string | null) {
  return useQuery({
    queryKey: messageKeys.conversation(conversationId ?? ""),
    queryFn: () => messagesApi.getMessages(conversationId!),
    enabled: Boolean(conversationId),
    refetchInterval: 5_000,
  });
}

export function useStartConversation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ jobId, message }: { jobId: string; message: string }) =>
      messagesApi.startConversation(jobId, message),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: messageKeys.conversations });
    },
  });
}

export function useStartOpenSourceWorkConversation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ workId, message }: { workId: string; message: string }) =>
      messagesApi.startOpenSourceWorkConversation(workId, message),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: messageKeys.conversations });
    },
  });
}

export function useSendMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ conversationId, message }: { conversationId: string; message: string }) =>
      messagesApi.sendMessage(conversationId, message),
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({
        queryKey: messageKeys.conversation(variables.conversationId),
      });
      void queryClient.invalidateQueries({ queryKey: messageKeys.conversations });
    },
  });
}

export function useMarkConversationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: messagesApi.markRead,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: messageKeys.conversations });
    },
  });
}
