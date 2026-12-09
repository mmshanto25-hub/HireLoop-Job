import type { Request, Response } from "express";
import { createOpenSourceWorkSchema } from "@hireloop/shared";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/response.js";
import { AppError } from "../utils/AppError.js";
import { createOpenSourceWork, listOpenSourceWork } from "../services/openSourceWork.service.js";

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

    create: asyncHandler(async (req: Request, res: Response) => {
      const userId = req.auth?.userId;
      if (!userId) throw AppError.unauthenticated();
      const files = Array.isArray(req.files) ? req.files : [];
      const work = await createOpenSourceWork(userId, parseWorkInput(req), files);
      sendSuccess(res, work, { status: 201 });
    }),
  };
}
