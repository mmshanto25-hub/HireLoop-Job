export interface MessageConversationItem {
  id: string;
  job: {
    id: string;
    title: string;
    slug: string;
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
