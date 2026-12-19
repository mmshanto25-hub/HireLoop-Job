import { Types } from "mongoose";
import type {
  CreateOpenSourceWorkInput,
  OpenSourceWorkDashboard,
  OpenSourceWorkItem,
} from "@hireloop/shared";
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
    status?: "published" | "in_progress";
    workerId?: Types.ObjectId | null;
    collaboratorIds?: Types.ObjectId[];
    permissionRequests?: Array<{
      requesterId: Types.ObjectId;
      message: string;
      requestedAt: Date;
    }>;
    createdAt: Date;
    creatorId: Types.ObjectId;
  },
  creator: { fullName: string; avatarUrl?: string | null } | undefined,
  options?: {
    canManage?: boolean;
    collaborators?: Array<{ id: string; fullName: string }>;
    worker?: { id: string; fullName: string; avatarUrl: string | null } | null;
    pendingPermissionRequestsCount?: number;
    permissionRequests?: OpenSourceWorkItem["permissionRequests"];
  },
): OpenSourceWorkItem {
  return {
    id: String(work._id),
    title: work.title,
    description: work.description,
    skills: work.skills,
    budget: work.budget ?? null,
    currency: work.currency,
    media: work.media.map(({ url, type }) => ({ url, type })),
    status: work.status ?? "published",
    creator: {
      id: String(work.creatorId),
      fullName: creator?.fullName ?? "HireLoop member",
      avatarUrl: creator?.avatarUrl ?? null,
    },
    ...(options?.worker === undefined ? {} : { worker: options.worker }),
    ...(options?.pendingPermissionRequestsCount === undefined
      ? {}
      : { pendingPermissionRequestsCount: options.pendingPermissionRequestsCount }),
    ...(options?.permissionRequests === undefined
      ? {}
      : { permissionRequests: options.permissionRequests }),
    ...(options?.canManage === undefined ? {} : { canManage: options.canManage }),
    ...(options?.collaborators === undefined ? {} : { collaborators: options.collaborators }),
    createdAt: work.createdAt.toISOString(),
  };
}

export async function listOpenSourceWork(): Promise<OpenSourceWorkItem[]> {
  const works = await OpenSourceWorkModel.find({
    $or: [{ status: "published" }, { status: { $exists: false } }],
  })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  if (works.length === 0) return [];
  const creators = await UserModel.find({ _id: { $in: works.map((work) => work.creatorId) } })
    .select("fullName avatarUrl")
    .lean();
  const creatorMap = new Map(creators.map((creator) => [String(creator._id), creator]));
  return works.map((work) =>
    toWorkItem(work, creatorMap.get(String(work.creatorId)), {
      pendingPermissionRequestsCount: work.permissionRequests?.length ?? 0,
    }),
  );
}

export async function getOpenSourceWorkDashboard(userId: string): Promise<OpenSourceWorkDashboard> {
  const publishedFilter = {
    creatorId: userId,
    $or: [{ status: "published" }, { status: { $exists: false } }],
  };
  const inProgressFilter = {
    status: "in_progress",
    $or: [{ creatorId: userId }, { workerId: userId }, { collaboratorIds: userId }],
  };

  const [publishedCount, publishedWorks, inProgressWorks] = await Promise.all([
    OpenSourceWorkModel.countDocuments(publishedFilter),
    OpenSourceWorkModel.find(publishedFilter).sort({ createdAt: -1 }).lean(),
    OpenSourceWorkModel.find(inProgressFilter).sort({ createdAt: -1 }).lean(),
  ]);
  const workCreatorIds = inProgressWorks.map((work) => work.creatorId);
  const userIds = [
    ...new Set([
      userId,
      ...workCreatorIds.map(String),
      ...publishedWorks.flatMap((work) =>
        (work.permissionRequests ?? []).map((request) => String(request.requesterId)),
      ),
      ...inProgressWorks.flatMap((work) => [
        ...(work.collaboratorIds ?? []).map(String),
        ...(work.workerId ? [String(work.workerId)] : []),
      ]),
    ]),
  ];
  const users = userIds.length
    ? await UserModel.find({ _id: { $in: userIds } })
        .select("fullName avatarUrl")
        .lean()
    : [];
  const userMap = new Map(users.map((user) => [String(user._id), user]));

  const visibleInProgress = inProgressWorks.map((work) => {
    const creatorId = String(work.creatorId);
    const isOwner = creatorId === userId;
    const collaboratorIds = work.collaboratorIds ?? [];
    const collaborators =
      isOwner && collaboratorIds.length > 0
        ? collaboratorIds.map((id) => ({
            id: String(id),
            fullName: userMap.get(String(id))?.fullName ?? "HireLoop member",
          }))
        : undefined;
    const workerId = work.workerId ?? collaboratorIds[0] ?? null;
    const worker = workerId
      ? {
          id: String(workerId),
          fullName: userMap.get(String(workerId))?.fullName ?? "HireLoop member",
          avatarUrl: userMap.get(String(workerId))?.avatarUrl ?? null,
        }
      : null;
    return toWorkItem(work, userMap.get(creatorId), {
      canManage: isOwner,
      collaborators,
      worker,
    });
  });

  return {
    publishedCount,
    publishedWorks: publishedWorks.map((work) => {
      const permissionRequests = work.permissionRequests ?? [];
      return toWorkItem(work, userMap.get(String(work.creatorId)), {
        canManage: true,
        permissionRequests: permissionRequests.map((request) => {
          const requester = userMap.get(String(request.requesterId));
          return {
            requester: {
              id: String(request.requesterId),
              fullName: requester?.fullName ?? "HireLoop member",
              avatarUrl: requester?.avatarUrl ?? null,
            },
            message: request.message,
            requestedAt: request.requestedAt.toISOString(),
          };
        }),
      });
    }),
    inProgressWorks: visibleInProgress,
  };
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
    status: "published",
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

export async function requestOpenSourceWorkPermission(
  requesterId: string,
  workId: string,
  message: string,
): Promise<void> {
  if (!Types.ObjectId.isValid(workId)) throw AppError.notFound("Work post not found");
  const updatedWork = await OpenSourceWorkModel.findOneAndUpdate(
    {
      _id: workId,
      creatorId: { $ne: requesterId },
      $or: [{ status: "published" }, { status: { $exists: false } }],
      permissionRequests: { $not: { $elemMatch: { requesterId } } },
    },
    {
      $push: {
        permissionRequests: {
          requesterId,
          message: message.trim(),
          requestedAt: new Date(),
        },
      },
    },
    { new: true },
  );
  if (updatedWork) return;

  const work = await OpenSourceWorkModel.findById(workId)
    .select("creatorId status permissionRequests")
    .lean();
  if (!work) throw AppError.notFound("Work post not found");
  if (String(work.creatorId) === requesterId) {
    throw AppError.badRequest("You cannot request to work on your own post");
  }
  if (work.status === "in_progress") {
    throw AppError.conflict("This work has already been taken and cannot accept new requests");
  }
  if (
    (work.permissionRequests ?? []).some((request) => String(request.requesterId) === requesterId)
  ) {
    throw AppError.conflict("You already have a pending request for this work");
  }
  throw AppError.conflict("Another permission request is already being reviewed");
}

export async function decideOpenSourceWorkPermission(
  ownerId: string,
  workId: string,
  requesterId: string,
  decision: "approve" | "decline",
): Promise<void> {
  if (!Types.ObjectId.isValid(workId) || !Types.ObjectId.isValid(requesterId)) {
    throw AppError.notFound("Work post or requester not found");
  }
  const update =
    decision === "approve"
      ? {
          $set: {
            status: "in_progress",
            workerId: requesterId,
            collaboratorIds: [requesterId],
            permissionRequests: [],
          },
        }
      : { $pull: { permissionRequests: { requesterId } } };
  const work = await OpenSourceWorkModel.findOneAndUpdate(
    {
      _id: workId,
      creatorId: ownerId,
      $or: [{ status: "published" }, { status: { $exists: false } }],
      "permissionRequests.requesterId": requesterId,
    },
    update,
    { new: true },
  );
  if (work) return;

  const existing = await OpenSourceWorkModel.findById(workId)
    .select("creatorId status permissionRequests")
    .lean();
  if (!existing) throw AppError.notFound("Work post not found");
  if (String(existing.creatorId) !== ownerId) throw AppError.forbidden();
  if (existing.status === "in_progress") {
    throw AppError.conflict("This work has already been assigned");
  }
  if (
    (existing.permissionRequests ?? []).some(
      (request) => String(request.requesterId) === requesterId,
    )
  ) {
    throw AppError.conflict("This work request was updated by someone else");
  }
  throw AppError.badRequest("No pending permission request was found for this account");
}
