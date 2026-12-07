import { afterEach, describe, expect, it, vi } from "vitest";
import { ApplicationModel, JobModel, SeekerProfileModel } from "../models/index.js";
import { AppError } from "../utils/AppError.js";
import { getPrivateResumeStream } from "../services/storage.service.js";
import { ApplicationService } from "../services/application.service.js";

vi.mock("../models/index.js", () => ({
  ApplicationModel: { findById: vi.fn() },
  JobModel: { findById: vi.fn() },
  CompanyModel: {},
  UserModel: {},
  SeekerProfileModel: { findOne: vi.fn() },
}));
vi.mock("../services/storage.service.js", () => ({
  getPrivateResumeStream: vi.fn(),
}));

describe("applicant resume retrieval", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("uses the current profile resume when the application copy is missing", async () => {
    const application = {
      _id: "application-1",
      jobId: "job-1",
      seekerId: "seeker-1",
      resumeObjectKey: "deleted-application-resume.pdf",
    };
    const currentProfileResume = "https://res.cloudinary.com/test-cloud/raw/upload/current.pdf";
    const job = { recruiterId: "recruiter-1" };
    const logger = { warn: vi.fn() };

    vi.mocked(ApplicationModel.findById).mockReturnValue({
      lean: vi.fn().mockResolvedValue(application),
    } as never);
    vi.mocked(JobModel.findById).mockReturnValue({
      lean: vi.fn().mockResolvedValue(job),
    } as never);
    vi.mocked(SeekerProfileModel.findOne).mockReturnValue({
      lean: vi.fn().mockResolvedValue({ resumeObjectKey: currentProfileResume }),
    } as never);
    vi.mocked(getPrivateResumeStream)
      .mockRejectedValueOnce(AppError.notFound("Resume file not found"))
      .mockResolvedValueOnce(Buffer.from("%PDF-1.7 current profile resume"));

    const service = new ApplicationService({} as never, {} as never, logger as never);
    const result = await service.getApplicantResumeStream(
      "recruiter-1",
      ["recruiter"],
      "application-1",
    );

    expect(result).toEqual({
      buffer: Buffer.from("%PDF-1.7 current profile resume"),
      source: "profile",
    });
    expect(logger.warn).toHaveBeenCalledOnce();
  });
});
