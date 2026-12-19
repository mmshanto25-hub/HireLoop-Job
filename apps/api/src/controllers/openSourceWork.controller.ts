import type { Request, Response } from "express";
import {
  createOpenSourceWorkSchema,
  decideOpenSourceWorkPermissionSchema,
  requestOpenSourceWorkPermissionSchema,
} from "@hireloop/shared";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/response.js";
import { AppError } from "../utils/AppError.js";
import {
  createOpenSourceWork,
  decideOpenSourceWorkPermission,
  getOpenSourceWorkDashboard,
  listOpenSourceWork,
  requestOpenSourceWorkPermission,
} from "../services/openSourceWork.service.js";

function parseWorkInput(req: Request) {
  const raw = req.body?.work;
  if (typeof raw !== "string") return createOpenSourceWorkSchema.parse(req.body);
  try {
    return createOpenSourceWorkSchema.parse(JSON.parse(raw) as unknown);
  } catch (error) {
    if (error instanceof SyntaxError) throw AppError.badRequest("Invalid work post data");
    throw error;
  }
}

export function createOpenSourceWorkController() {
  return {
    list: asyncHandler(async (_req: Request, res: Response) => {
      sendSuccess(res, await listOpenSourceWork());
    }),

    dashboard: asyncHandler(async (req: Request, res: Response) => {
      const user = req.auth?.user;
      if (!user) throw AppError.unauthenticated();
      sendSuccess(res, await getOpenSourceWorkDashboard(user.id));
    }),

    create: asyncHandler(async (req: Request, res: Response) => {
      const userId = req.auth?.userId;
      if (!userId) throw AppError.unauthenticated();
      const files = Array.isArray(req.files) ? req.files : [];
      const work = await createOpenSourceWork(userId, parseWorkInput(req), files);
      sendSuccess(res, work, { status: 201 });
    }),

    requestPermission: asyncHandler(async (req: Request, res: Response) => {
      const userId = req.auth?.userId;
      if (!userId) throw AppError.unauthenticated();
      const workId = req.params.workId;
      if (!workId) throw AppError.badRequest("Work post ID is required");
      const input = requestOpenSourceWorkPermissionSchema.parse(req.body);
      await requestOpenSourceWorkPermission(userId, workId, input.message);
      sendSuccess(res, { workId });
    }),

    decidePermission: asyncHandler(async (req: Request, res: Response) => {
      const userId = req.auth?.userId;
      if (!userId) throw AppError.unauthenticated();
      const workId = req.params.workId;
      if (!workId) throw AppError.badRequest("Work post ID is required");
      const input = decideOpenSourceWorkPermissionSchema.parse(req.body);
      await decideOpenSourceWorkPermission(userId, workId, input.requesterId, input.decision);
      sendSuccess(res, { workId, requesterId: input.requesterId, decision: input.decision });
    }),
  };
}
