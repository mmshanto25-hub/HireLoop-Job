import { afterEach, describe, expect, it, vi } from "vitest";
import { cloudinary } from "../config/cloudinary.js";
import { Application as ApplicationModel } from "../models/Application.js";
import { UserModel } from "../models/User.js";
import { SeekerProfileModel } from "../models/SeekerProfile.js";
import { saveUserResume } from "../services/cloudinary.service.js";

vi.mock("../config/cloudinary.js", () => ({
  cloudinary: {
    uploader: { destroy: vi.fn().mockResolvedValue({ result: "ok" }) },
  },
}));
vi.mock("../models/Application.js", () => ({
  Application: { exists: vi.fn() },
}));
vi.mock("../models/User.js", () => ({
  UserModel: { findById: vi.fn() },
}));
vi.mock("../models/SeekerProfile.js", () => ({
  SeekerProfileModel: { findOne: vi.fn() },
}));

const oldResumeUrl =
  "https://res.cloudinary.com/test-cloud/raw/upload/v123/hireloop/resumes/old.pdf";

describe("Cloudinary resume replacement", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("keeps an older resume while an application still references it", async () => {
    const user = {
      resumeUrl: oldResumeUrl,
      save: vi.fn().mockResolvedValue(undefined),
    };
    vi.mocked(UserModel.findById).mockResolvedValue(user as never);
    vi.mocked(ApplicationModel.exists).mockResolvedValue({ _id: "application-1" } as never);
    vi.mocked(SeekerProfileModel.findOne).mockResolvedValue(null as never);

    await saveUserResume("user-1", "https://res.cloudinary.com/test-cloud/raw/upload/new.pdf");

    expect(ApplicationModel.exists).toHaveBeenCalledWith({ resumeObjectKey: oldResumeUrl });
    expect(cloudinary.uploader.destroy).not.toHaveBeenCalled();
  });

  it("deletes an older resume when no application references it", async () => {
    const user = {
      resumeUrl: oldResumeUrl,
      save: vi.fn().mockResolvedValue(undefined),
    };
    vi.mocked(UserModel.findById).mockResolvedValue(user as never);
    vi.mocked(ApplicationModel.exists).mockResolvedValue(null);
    vi.mocked(SeekerProfileModel.findOne).mockResolvedValue(null as never);

    await saveUserResume("user-1", "https://res.cloudinary.com/test-cloud/raw/upload/new.pdf");

    expect(cloudinary.uploader.destroy).toHaveBeenCalledWith("hireloop/resumes/old", {
      resource_type: "raw",
    });
  });
});
