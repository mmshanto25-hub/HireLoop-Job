import { afterEach, describe, expect, it, vi } from "vitest";
import { jobsApi } from "@/features/jobs/api";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("jobsApi.searchAll", () => {
  it("fetches every page and combines the active job results", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = new URL(String(input), "http://localhost");
      const page = Number(url.searchParams.get("page"));
      const data = Array.from(
        { length: page === 1 ? 50 : 1 },
        (_, index) => ({ id: `${page}-${index}` }),
      );
      return new Response(JSON.stringify({ success: true, data }), {
        headers: { "Content-Type": "application/json" },
      });
    });

    const jobs = await jobsApi.searchAll({ sort: "newest" });

    expect(jobs).toHaveLength(51);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const requestUrls = fetchMock.mock.calls.map(([url]) => String(url));
    expect(requestUrls[0]).toContain("page=1");
    expect(requestUrls[0]).toContain("limit=50");
    expect(requestUrls[1]).toContain("page=2");
  });
});
