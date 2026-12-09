import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, MessageSquare, Send } from "lucide-react";
import type { MessageConversationItem, MessageItem } from "@hireloop/shared";
import { Avatar, Button, Textarea } from "@/components/ui";
import {
  useConversationMessages,
  useMarkConversationRead,
  useMessageConversations,
  useSendMessage,
} from "@/features/messages/hooks";

const EMPTY_CONVERSATIONS: MessageConversationItem[] = [];
const EMPTY_MESSAGES: MessageItem[] = [];

function formatConversationTime(date: string): string {
  return new Date(date).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function MessagesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [draft, setDraft] = useState("");
  const messageListRef = useRef<HTMLDivElement>(null);
  const activeConversationId = searchParams.get("conversationId");

  const conversationsQuery = useMessageConversations();
  const conversations = conversationsQuery.data ?? EMPTY_CONVERSATIONS;
  const activeConversation = conversations.find((item) => item.id === activeConversationId);
  const messagesQuery = useConversationMessages(activeConversationId);
  const messages = messagesQuery.data ?? EMPTY_MESSAGES;
  const { mutate: markConversationRead } = useMarkConversationRead();
  const sendMessage = useSendMessage();

  useEffect(() => {
    if (conversationsQuery.isSuccess && !activeConversationId && conversations.length > 0) {
      setSearchParams({ conversationId: conversations[0]!.id }, { replace: true });
    }
    if (conversationsQuery.isSuccess && activeConversationId && !activeConversation) {
      if (conversations.length > 0) {
        setSearchParams({ conversationId: conversations[0]!.id }, { replace: true });
      } else {
        setSearchParams({}, { replace: true });
      }
    }
  }, [
    activeConversation,
    activeConversationId,
    conversations,
    conversationsQuery.isSuccess,
    setSearchParams,
  ]);

  useEffect(() => {
    if (activeConversationId) markConversationRead(activeConversationId);
  }, [activeConversationId, markConversationRead]);

  useEffect(() => {
    const list = messageListRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages]);

  function selectConversation(conversationId: string) {
    setDraft("");
    setSearchParams({ conversationId });
  }

  function handleSend(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = draft.trim();
    if (!activeConversationId || !message) return;
    sendMessage.mutate(
      { conversationId: activeConversationId, message },
      { onSuccess: () => setDraft("") },
    );
  }

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-4rem)] max-w-7xl flex-col px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="font-heading text-2xl font-bold text-foreground sm:text-3xl">Messages</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Discuss opportunities, negotiate Open Source Work, or contact HireLoop support.
        </p>
      </div>

      <div className="grid min-h-[32rem] flex-1 overflow-hidden rounded-2xl border border-border bg-surface shadow-card md:grid-cols-[20rem_1fr]">
        <aside
          className={`min-h-0 flex-col border-b border-border md:flex md:border-b-0 md:border-r ${
            activeConversationId ? "hidden" : "flex"
          }`}
          aria-label="Conversations"
        >
          <div className="border-b border-border px-4 py-3">
            <h2 className="text-sm font-semibold text-foreground">Your conversations</h2>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {conversationsQuery.isPending ? (
              <p className="p-5 text-sm text-muted-foreground">Loading conversations...</p>
            ) : conversationsQuery.isError ? (
              <p className="p-5 text-sm text-danger">
                {conversationsQuery.error.message || "Could not load your conversations."}
              </p>
            ) : conversations.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <MessageSquare className="mx-auto h-8 w-8 text-muted-foreground/50" />
                <p className="mt-3 text-sm font-medium text-foreground">No messages yet</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Open a job listing and choose “Message Recruiter” to start a conversation.
                </p>
                <Link
                  to="/jobs"
                  className="mt-4 inline-flex text-sm font-semibold text-brand hover:underline"
                >
                  Browse jobs
                </Link>
              </div>
            ) : (
              conversations.map((conversation) => (
                <button
                  key={conversation.id}
                  type="button"
                  onClick={() => selectConversation(conversation.id)}
                  className={`flex w-full items-start gap-3 border-b border-border px-4 py-4 text-left transition-colors hover:bg-surface-muted ${
                    conversation.id === activeConversationId ? "bg-brand-soft/40" : ""
                  }`}
                >
                  <Avatar
                    name={conversation.counterpart.fullName}
                    src={conversation.counterpart.avatarUrl}
                    size="md"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-foreground">
                        {conversation.counterpart.fullName}
                      </span>
                      <span className="shrink-0 text-[10px] text-muted-foreground">
                        {formatConversationTime(conversation.lastMessageAt)}
                      </span>
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                      {conversation.job?.title ??
                        conversation.work?.title ??
                        (conversation.type === "support"
                          ? "HireLoop Support"
                          : "Direct discussion")}
                    </span>
                    <span className="mt-1 flex items-center justify-between gap-2">
                      <span className="truncate text-xs text-muted-foreground">
                        {conversation.lastMessage || "Start a conversation"}
                      </span>
                      {conversation.unreadCount > 0 && (
                        <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-brand-foreground">
                          {conversation.unreadCount > 9 ? "9+" : conversation.unreadCount}
                        </span>
                      )}
                    </span>
                  </span>
                </button>
              ))
            )}
          </div>
        </aside>

        <section
          className={`min-h-0 flex-col ${activeConversationId ? "flex" : "hidden md:flex"}`}
          aria-label="Message thread"
        >
          {activeConversation ? (
            <>
              <div className="flex items-center gap-3 border-b border-border px-4 py-3">
                <button
                  type="button"
                  onClick={() => setSearchParams({})}
                  className="rounded-md p-1.5 text-muted-foreground hover:bg-surface-muted md:hidden"
                  aria-label="Back to conversations"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <Avatar
                  name={activeConversation.counterpart.fullName}
                  src={activeConversation.counterpart.avatarUrl}
                  size="sm"
                />
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-semibold text-foreground">
                    {activeConversation.counterpart.fullName}
                  </h2>
                  {activeConversation.job && (
                    <Link
                      to={`/jobs/${activeConversation.job.slug}`}
                      className="block truncate text-xs text-brand hover:underline"
                    >
                      {activeConversation.job.title}
                    </Link>
                  )}
                  {activeConversation.work && (
                    <Link
                      to="/open-source-work"
                      className="block truncate text-xs text-brand hover:underline"
                    >
                      Open Source Work · {activeConversation.work.title}
                    </Link>
                  )}
                  {activeConversation.type === "support" && (
                    <p className="text-xs text-muted-foreground">HireLoop Support</p>
                  )}
                </div>
              </div>

              <div
                ref={messageListRef}
                className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto bg-background/40 p-4 sm:p-6"
                aria-live="polite"
              >
                {messagesQuery.isPending ? (
                  <p className="m-auto text-sm text-muted-foreground">Loading messages...</p>
                ) : messagesQuery.isError ? (
                  <p className="m-auto text-sm text-danger">
                    {messagesQuery.error.message || "Could not load messages."}
                  </p>
                ) : messages.length === 0 ? (
                  <p className="m-auto text-sm text-muted-foreground">Start the conversation.</p>
                ) : (
                  messages.map((message) => (
                    <div
                      key={message.id}
                      className={`flex ${message.isMine ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-2.5 sm:max-w-[70%] ${
                          message.isMine
                            ? "rounded-br-md bg-brand text-brand-foreground"
                            : "rounded-bl-md border border-border bg-surface text-foreground"
                        }`}
                      >
                        <p className="whitespace-pre-wrap break-words text-sm">{message.message}</p>
                        <p
                          className={`mt-1 text-right text-[10px] ${
                            message.isMine ? "text-brand-foreground/75" : "text-muted-foreground"
                          }`}
                        >
                          {formatConversationTime(message.createdAt)}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleSend} className="border-t border-border p-3 sm:p-4">
                <div className="flex items-end gap-2">
                  <Textarea
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && !event.shiftKey) {
                        event.preventDefault();
                        event.currentTarget.form?.requestSubmit();
                      }
                    }}
                    rows={2}
                    maxLength={2000}
                    placeholder="Write a message... (Enter to send)"
                    aria-label="Write a message"
                    disabled={sendMessage.isPending}
                    className="min-h-10 resize-y"
                  />
                  <Button
                    type="submit"
                    size="icon"
                    aria-label="Send message"
                    disabled={!draft.trim() || sendMessage.isPending}
                    loading={sendMessage.isPending}
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
                {sendMessage.isError && (
                  <p className="mt-2 text-xs text-danger" role="alert">
                    {sendMessage.error.message || "Message could not be sent."}
                  </p>
                )}
              </form>
            </>
          ) : (
            <div className="m-auto px-6 text-center">
              <MessageSquare className="mx-auto h-10 w-10 text-muted-foreground/40" />
              <p className="mt-3 text-sm font-medium text-foreground">Choose a conversation</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Your messages with recruiters and job seekers will appear here.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
