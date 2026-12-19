import { z } from "zod";

export const OPEN_SOURCE_CURRENCIES = ["USD", "EUR", "GBP", "BDT", "INR"] as const;

export const createOpenSourceWorkSchema = z
  .object({
    title: z.string().trim().min(3).max(120),
    description: z.string().trim().min(20).max(10000),
    skills: z.array(z.string().trim().min(1).max(50)).max(15).default([]),
    budget: z.number().min(0).optional().nullable(),
    currency: z.enum(OPEN_SOURCE_CURRENCIES).default("USD"),
  })
  .strict();

export type CreateOpenSourceWorkInput = z.infer<typeof createOpenSourceWorkSchema>;

export const requestOpenSourceWorkPermissionSchema = z
  .object({
    message: z.string().trim().min(1).max(2000),
  })
  .strict();

export const decideOpenSourceWorkPermissionSchema = z
  .object({
    requesterId: z.string().regex(/^[a-f\d]{24}$/i),
    decision: z.enum(["approve", "decline"]),
  })
  .strict();
