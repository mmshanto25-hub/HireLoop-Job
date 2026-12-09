import { beforeEach, describe, expect, it, vi } from "vitest";
import { OpenSourceWorkModel, UserModel } from "../models/index.js";
import { deleteFromCloudinary, uploadOpenSourceWorkMedia } from "../services/cloudinary.service.js";
import { createOpenSourceWork } from "../services/openSourceWork.service.js";

vi.mock("../models/index.js", () => ({
  OpenSourceWorkModel: { create: vi.fn(), deleteOne: vi.fn() },
  UserModel: { findById: vi.fn() },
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
