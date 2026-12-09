import { Types } from "mongoose";
import type { CreateOpenSourceWorkInput, OpenSourceWorkItem } from "@hireloop/shared";
import type { Express } from "express";
import { OpenSourceWorkModel, UserModel } from "../models/index.js";
import { AppError } from "../utils/AppError.js";
import { deleteFromCloudinary, uploadOpenSourceWorkMedia } from "./cloudinary.service.js";

function toWorkItem(
  work: {
    _id: Types.ObjectId;
    title: string;
    description: string;
    skills: string[];
    budget?: number | null;
    currency: string;
    media: Array<{ url: string; type: "image" | "video" }>;
    createdAt: Date;
    creatorId: Types.ObjectId;
  },
  creator: { fullName: string; avatarUrl?: string | null } | undefined,
): OpenSourceWorkItem {
  return {
    id: String(work._id),
    title: work.title,
    description: work.description,
    skills: work.skills,
    budget: work.budget ?? null,
    currency: work.currency,
    media: work.media.map(({ url, type }) => ({ url, type })),
    creator: {
      id: String(work.creatorId),
      fullName: creator?.fullName ?? "HireLoop member",
      avatarUrl: creator?.avatarUrl ?? null,
    },
    createdAt: work.createdAt.toISOString(),
  };
}

export async function listOpenSourceWork(): Promise<OpenSourceWorkItem[]> {
  const works = await OpenSourceWorkModel.find().sort({ createdAt: -1 }).limit(100).lean();
  if (works.length === 0) return [];
  const creators = await UserModel.find({ _id: { $in: works.map((work) => work.creatorId) } })
    .select("fullName avatarUrl")
    .lean();
  const creatorMap = new Map(creators.map((creator) => [String(creator._id), creator]));
  return works.map((work) => toWorkItem(work, creatorMap.get(String(work.creatorId))));
}

export async function createOpenSourceWork(
  creatorId: string,
  input: CreateOpenSourceWorkInput,
  files: Express.Multer.File[],
): Promise<OpenSourceWorkItem> {
  const creator = await UserModel.findById(creatorId).select("fullName avatarUrl").lean();
  if (!creator) throw AppError.unauthenticated();

  const work = await OpenSourceWorkModel.create({
    creatorId,
    title: input.title,
    description: input.description,
    skills: input.skills,
    budget: input.budget ?? null,
    currency: input.currency,
  });
  const folder = `hireloop/open-source-work/${String(work._id)}`;
  const uploaded: Array<{ url: string; publicId: string; type: "image" | "video" }> = [];
  try {
    for (const file of files) uploaded.push(await uploadOpenSourceWorkMedia(file, folder));
    work.set("media", uploaded);
    await work.save();
  } catch (error) {
    await Promise.all(
      uploaded.map((media) =>
        deleteFromCloudinary(media.publicId, media.type === "video" ? "video" : "image"),
      ),
    );
    await OpenSourceWorkModel.deleteOne({ _id: work._id });
    throw error;
  }
  return toWorkItem(work, creator);
}
