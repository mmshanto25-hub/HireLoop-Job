import { afterEach, describe, expect, it, vi } from "vitest";
import { getPrivateResumeStream } from "../services/storage.service.js";

vi.mock("../config/cloudinary.js", () => ({
  cloudinary: {
    config: () => ({ cloud_name: "test-cloud" }),
  },
}));

describe("private resume storage", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("streams a Cloudinary resume from the configured cloud account", async () => {
    const pdf = Buffer.from("%PDF-1.7\nresume");
    const fetchMock = vi.fn().mockResolvedValue(new Response(pdf));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      getPrivateResumeStream(
        "https://res.cloudinary.com/test-cloud/raw/upload/v123/hireloop/resumes/resume.pdf",
      ),
    ).resolves.toEqual(pdf);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.any(URL),
      expect.objectContaining({ redirect: "error" }),
    );
  });

  it("rejects Cloudinary URLs from other accounts without fetching them", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      getPrivateResumeStream("https://res.cloudinary.com/another-cloud/raw/upload/resume.pdf"),
    ).rejects.toMatchObject({ statusCode: 404 });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("explains when Cloudinary blocks PDF resume delivery", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("Forbidden", { status: 403 }));
    vi.stubGlobal("fetch", fetchMock);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    await expect(
      getPrivateResumeStream(
        "https://res.cloudinary.com/test-cloud/raw/upload/hireloop/resumes/resume.pdf",
      ),
    ).rejects.toMatchObject({
      statusCode: 503,
      message: expect.stringContaining("Allow delivery of PDF and ZIP files"),
    });
    expect(warn).toHaveBeenCalledWith(
      "Cloudinary resume delivery was rejected",
      expect.objectContaining({ upstreamStatus: 403 }),
    );
  });
});
