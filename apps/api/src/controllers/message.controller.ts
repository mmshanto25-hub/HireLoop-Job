import type { Request, Response } from "express";
import {
  sendMessageSchema,
  startConversationSchema,
  startOpenSourceWorkConversationSchema,
} from "@hireloop/shared";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/response.js";
import { AppError } from "../utils/AppError.js";
import { createMessageService } from "../services/message.service.js";

export function createMessageController() {
  const service = createMessageService();

  return {
    listConversations: asyncHandler(async (req: Request, res: Response) => {
      const userId = req.auth?.userId;
      if (!userId) throw AppError.unauthenticated();
      sendSuccess(res, await service.listConversations(userId));
    }),

    startConversation: asyncHandler(async (req: Request, res: Response) => {
      const userId = req.auth?.userId;
      if (!userId) throw AppError.unauthenticated();
      const input = startConversationSchema.parse(req.body);
      sendSuccess(res, await service.startConversation(userId, input.jobId, input.message), {
        status: 201,
      });
    }),

    startOpenSourceWorkConversation: asyncHandler(async (req: Request, res: Response) => {
      const userId = req.auth?.userId;
      if (!userId) throw AppError.unauthenticated();
      const { workId } = req.params;
      if (!workId) throw AppError.notFound("Open Source Work post not found");
      const input = startOpenSourceWorkConversationSchema.parse(req.body);
      sendSuccess(
        res,
        await service.startOpenSourceWorkConversation(userId, workId, input.message),
        { status: 201 },
      );
    }),

    getMessages: asyncHandler(async (req: Request, res: Response) => {
      const userId = req.auth?.userId;
      if (!userId) throw AppError.unauthenticated();
      const { conversationId } = req.params;
      if (!conversationId) throw AppError.notFound("Conversation not found");
      sendSuccess(res, await service.getMessages(userId, conversationId));
    }),

    sendMessage: asyncHandler(async (req: Request, res: Response) => {
      const userId = req.auth?.userId;
      if (!userId) throw AppError.unauthenticated();
      const { conversationId } = req.params;
      if (!conversationId) throw AppError.notFound("Conversation not found");
      const input = sendMessageSchema.parse(req.body);
      sendSuccess(res, await service.sendMessage(userId, conversationId, input.message), {
        status: 201,
      });
    }),

    markRead: asyncHandler(async (req: Request, res: Response) => {
      const userId = req.auth?.userId;
      if (!userId) throw AppError.unauthenticated();
      const { conversationId } = req.params;
      if (!conversationId) throw AppError.notFound("Conversation not found");
      const count = await service.markConversationRead(userId, conversationId);
      sendSuccess(res, { count });
    }),
  };
}
