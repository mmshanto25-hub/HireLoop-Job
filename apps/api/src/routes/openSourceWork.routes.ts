import { Router } from "express";
import type { Env } from "../config/env.js";
import { createOpenSourceWorkController } from "../controllers/openSourceWork.controller.js";
import { requireAuth } from "../middleware/auth.js";
import { openSourceWorkUpload } from "../middleware/openSourceWorkUpload.js";

export function createOpenSourceWorkRouter(deps: { env: Env }): Router {
  const router = Router();
  const controller = createOpenSourceWorkController();
  router.get("/", controller.list);
  router.get("/dashboard", requireAuth(deps.env), controller.dashboard);
  router.post("/:workId/permission-request", requireAuth(deps.env), controller.requestPermission);
  router.patch("/:workId/permission-request", requireAuth(deps.env), controller.decidePermission);
  router.post("/", requireAuth(deps.env), openSourceWorkUpload, controller.create);
  return router;
}
