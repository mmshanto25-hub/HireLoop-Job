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
