import { Router } from "express";
import type { Env } from "../config/env.js";
import { createMessageController } from "../controllers/message.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

export function createMessageRouter(deps: { env: Env }): Router {
  const router = Router();
  const controller = createMessageController();

  router.use(requireAuth(deps.env), requireRole("seeker", "recruiter", "admin"));
  router.get("/", controller.listConversations);
  router.post("/", requireRole("seeker"), controller.startConversation);
  router.post("/open-source-work/:workId", controller.startOpenSourceWorkConversation);
  router.get("/:conversationId/messages", controller.getMessages);
  router.post("/:conversationId/messages", controller.sendMessage);
  router.post("/:conversationId/read", controller.markRead);

  return router;
}
