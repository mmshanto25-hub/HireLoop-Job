import { z } from "zod";

export const startConversationSchema = z
  .object({
    jobId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid job ID"),
    message: z.string().trim().min(1, "Message cannot be empty").max(2000),
  })
  .strict();

export const startOpenSourceWorkConversationSchema = z
  .object({
    message: z.string().trim().min(1, "Message cannot be empty").max(2000),
  })
  .strict();

export const sendMessageSchema = z
  .object({
    message: z.string().trim().min(1, "Message cannot be empty").max(2000),
  })
  .strict();
