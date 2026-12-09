import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { MessagesPage } from "@/pages/MessagesPage";

vi.mock("@/features/messages/hooks", () => ({
  useMessageConversations: () => ({
    data: [
      {
        id: "conversation-1",
        type: "support",
        job: null,
        work: null,
        counterpart: { id: "admin-1", fullName: "Support Admin", avatarUrl: null },
        lastMessage: "Hello",
        lastMessageAt: "2026-12-09T12:00:00.000Z",
        unreadCount: 0,
      },
    ],
    isSuccess: true,
    isFetching: false,
    isPending: false,
    isError: false,
  }),
  useConversationMessages: () => ({ data: [], isPending: false, isError: false }),
  useMarkConversationRead: () => ({ mutate: vi.fn() }),
  useSendMessage: () => ({ mutate: vi.fn(), isPending: false, isError: false }),
}));

function SearchParams() {
  const location = useLocation();
  return <output data-testid="search-params">{location.search}</output>;
}

describe("MessagesPage mobile conversation navigation", () => {
  it("returns to the conversation list without reopening the active thread", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/messages?conversationId=conversation-1"]}>
        <Routes>
          <Route
            path="/messages"
            element={
              <>
                <MessagesPage />
                <SearchParams />
              </>
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    await user.click(screen.getByRole("button", { name: "Back to conversations" }));

    await waitFor(() => {
      expect(screen.getByTestId("search-params")).toHaveTextContent("");
      expect(screen.getByRole("heading", { name: "Your conversations" })).toBeInTheDocument();
    });
  });
});
