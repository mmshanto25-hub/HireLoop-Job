import { beforeEach, describe, expect, it, vi } from "vitest";
import { OpenSourceWorkModel, UserModel } from "../models/index.js";
import { deleteFromCloudinary, uploadOpenSourceWorkMedia } from "../services/cloudinary.service.js";
import {
  createOpenSourceWork,
  decideOpenSourceWorkPermission,
  getOpenSourceWorkDashboard,
  requestOpenSourceWorkPermission,
} from "../services/openSourceWork.service.js";

vi.mock("../models/index.js", () => ({
  OpenSourceWorkModel: {
    create: vi.fn(),
    deleteOne: vi.fn(),
    find: vi.fn(),
    countDocuments: vi.fn(),
    findById: vi.fn(),
    findOneAndUpdate: vi.fn(),
  },
  UserModel: { findById: vi.fn(), find: vi.fn(), findOne: vi.fn() },
}));

vi.mock("../services/cloudinary.service.js", () => ({
  deleteFromCloudinary: vi.fn(),
  uploadOpenSourceWorkMedia: vi.fn(),
}));

describe("Open Source Work creation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("uploads attachments to a post-specific Cloudinary folder and stores their URLs", async () => {
    const workId = "65f000000000000000000001";
    const file = {
      buffer: Buffer.from("sample"),
      mimetype: "image/png",
      originalname: "preview.png",
    } as Express.Multer.File;
    const work = {
      _id: workId,
      creatorId: "65f000000000000000000002",
      title: "Open source project",
      description: "A project description with enough detail.",
      skills: ["TypeScript"],
      budget: 100,
      currency: "USD",
      media: [] as Array<{ url: string; publicId: string; type: "image" | "video" }>,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      set: vi.fn(),
      save: vi.fn().mockResolvedValue(undefined),
    };
    work.set.mockImplementation((_key, value) => {
      work.media = value as typeof work.media;
      return work;
    });
    vi.mocked(UserModel.findById).mockReturnValue({
      select: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue({ fullName: "Project owner", avatarUrl: null }),
      }),
    } as never);
    vi.mocked(OpenSourceWorkModel.create).mockResolvedValue(work as never);
    vi.mocked(uploadOpenSourceWorkMedia).mockResolvedValue({
      url: "https://res.cloudinary.com/demo/image/upload/preview.png",
      publicId: `hireloop/open-source-work/${workId}/preview`,
      type: "image",
    });

    const result = await createOpenSourceWork(
      "65f000000000000000000002",
      {
        title: work.title,
        description: work.description,
        skills: work.skills,
        budget: work.budget,
        currency: "USD",
      },
      [file],
    );

    expect(OpenSourceWorkModel.create).toHaveBeenCalledWith(
      expect.objectContaining({ status: "published" }),
    );
    expect(uploadOpenSourceWorkMedia).toHaveBeenCalledWith(
      file,
      `hireloop/open-source-work/${workId}`,
    );
    expect(work.set).toHaveBeenCalledWith("media", [
      expect.objectContaining({ url: "https://res.cloudinary.com/demo/image/upload/preview.png" }),
    ]);
    expect(work.save).toHaveBeenCalledOnce();
    expect(result.media).toEqual([
      { url: "https://res.cloudinary.com/demo/image/upload/preview.png", type: "image" },
    ]);
    expect(deleteFromCloudinary).not.toHaveBeenCalled();
  });
});

describe("Open Source Work dashboard and access", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns exact published account counts and only the viewer's accessible in-progress work", async () => {
    const ownerId = "65f000000000000000000002";
    const collaboratorId = "65f000000000000000000003";
    const publishedWork = {
      _id: "65f000000000000000000004",
      creatorId: collaboratorId,
      title: "Published project",
      description: "Published project description.",
      skills: [],
      currency: "USD",
      media: [],
      status: "published",
      createdAt: new Date("2026-02-01T00:00:00.000Z"),
    };
    const inProgressWork = {
      ...publishedWork,
      _id: "65f000000000000000000005",
      creatorId: ownerId,
      title: "Private project",
      status: "in_progress",
      collaboratorIds: [collaboratorId],
    };
    vi.mocked(OpenSourceWorkModel.countDocuments).mockResolvedValue(4 as never);
    vi.mocked(OpenSourceWorkModel.find).mockImplementation(((filter: { status?: string }) => {
      if (filter.status === "in_progress") {
        return {
          sort: () => ({ lean: () => Promise.resolve([inProgressWork]) }),
        } as never;
      }
      return {
        sort: () => ({ lean: () => Promise.resolve([publishedWork]) }),
      } as never;
    }) as never);
    vi.mocked(UserModel.find).mockReturnValue({
      select: () => ({
        lean: () =>
          Promise.resolve([
            { _id: ownerId, fullName: "Owner", avatarUrl: null },
            { _id: collaboratorId, fullName: "Collaborator", avatarUrl: null },
          ]),
      }),
    } as never);

    const result = await getOpenSourceWorkDashboard(collaboratorId);

    expect(result.publishedCount).toBe(4);
    expect(result.publishedWorks[0]?.title).toBe("Published project");
    expect(result.inProgressWorks[0]?.creator.fullName).toBe("Owner");
    expect(result.inProgressWorks[0]?.canManage).toBe(false);
    expect(OpenSourceWorkModel.find).toHaveBeenNthCalledWith(1, {
      creatorId: collaboratorId,
      $or: [{ status: "published" }, { status: { $exists: false } }],
    });
    expect(OpenSourceWorkModel.find).toHaveBeenNthCalledWith(2, {
      status: "in_progress",
      $or: [
        { creatorId: collaboratorId },
        { workerId: collaboratorId },
        { collaboratorIds: collaboratorId },
      ],
    });
  });

  it("records a permission request while the work is published", async () => {
    const requesterId = "65f000000000000000000003";
    const workId = "65f000000000000000000004";
    vi.mocked(OpenSourceWorkModel.findOneAndUpdate).mockResolvedValue({ _id: workId } as never);

    await requestOpenSourceWorkPermission(requesterId, workId, "I would like to contribute.");

    expect(OpenSourceWorkModel.findOneAndUpdate).toHaveBeenCalledWith(
      {
        _id: workId,
        creatorId: { $ne: requesterId },
        $or: [{ status: "published" }, { status: { $exists: false } }],
        permissionRequests: { $not: { $elemMatch: { requesterId } } },
      },
      {
        $push: {
          permissionRequests: expect.objectContaining({
            requesterId,
            message: "I would like to contribute.",
          }),
        },
      },
      { new: true },
    );
  });

  it("approving a request atomically assigns one worker and makes the work private", async () => {
    const ownerId = "65f000000000000000000002";
    const requesterId = "65f000000000000000000003";
    const workId = "65f000000000000000000004";
    vi.mocked(OpenSourceWorkModel.findOneAndUpdate).mockResolvedValue({ _id: workId } as never);

    await decideOpenSourceWorkPermission(ownerId, workId, requesterId, "approve");

    expect(OpenSourceWorkModel.findOneAndUpdate).toHaveBeenCalledWith(
      {
        _id: workId,
        creatorId: ownerId,
        $or: [{ status: "published" }, { status: { $exists: false } }],
        "permissionRequests.requesterId": requesterId,
      },
      {
        $set: {
          status: "in_progress",
          workerId: requesterId,
          collaboratorIds: [requesterId],
          permissionRequests: [],
        },
      },
      { new: true },
    );
  });

  it("rejects new permission requests after a work is assigned", async () => {
    const requesterId = "65f000000000000000000003";
    const workId = "65f000000000000000000004";
    vi.mocked(OpenSourceWorkModel.findOneAndUpdate).mockResolvedValue(null as never);
    vi.mocked(OpenSourceWorkModel.findById).mockReturnValue({
      select: () => ({
        lean: () =>
          Promise.resolve({
            creatorId: "65f000000000000000000002",
            status: "in_progress",
            permissionRequests: [],
          }),
      }),
    } as never);

    await expect(
      requestOpenSourceWorkPermission(requesterId, workId, "I would like to contribute."),
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it("declining a request clears it while leaving the work published", async () => {
    const ownerId = "65f000000000000000000002";
    const requesterId = "65f000000000000000000003";
    const workId = "65f000000000000000000004";
    vi.mocked(OpenSourceWorkModel.findOneAndUpdate).mockResolvedValue({ _id: workId } as never);

    await decideOpenSourceWorkPermission(ownerId, workId, requesterId, "decline");

    expect(OpenSourceWorkModel.findOneAndUpdate).toHaveBeenCalledWith(
      {
        _id: workId,
        creatorId: ownerId,
        $or: [{ status: "published" }, { status: { $exists: false } }],
        "permissionRequests.requesterId": requesterId,
      },
      { $pull: { permissionRequests: { requesterId } } },
      { new: true },
    );
  });
});
