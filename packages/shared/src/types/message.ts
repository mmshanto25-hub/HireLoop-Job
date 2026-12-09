export interface MessageConversationItem {
  id: string;
  type?: "job" | "support" | "open_source_work";
  job: {
    id: string;
    title: string;
    slug: string;
  } | null;
  work?: {
    id: string;
    title: string;
  } | null;
  counterpart: {
    id: string;
    fullName: string;
    avatarUrl: string | null;
  };
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
}

export interface MessageItem {
  id: string;
  conversationId: string;
  senderId: string;
  message: string;
  createdAt: string;
  isMine: boolean;
}
