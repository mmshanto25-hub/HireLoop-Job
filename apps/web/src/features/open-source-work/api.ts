import type {
  CreateOpenSourceWorkInput,
  OpenSourceWorkDashboard,
  OpenSourceWorkItem,
} from "@hireloop/shared";
import { apiRequest, apiUpload } from "@/lib/api";

export const openSourceWorkApi = {
  list: () => apiRequest<OpenSourceWorkItem[]>("/open-source-work"),
  dashboard: () => apiRequest<OpenSourceWorkDashboard>("/open-source-work/dashboard"),
  create: (input: CreateOpenSourceWorkInput, files: File[]) => {
    const formData = new FormData();
    formData.set("work", JSON.stringify(input));
    files.forEach((file) => formData.append("media", file));
    return apiUpload<OpenSourceWorkItem>("/open-source-work", formData);
  },
  requestPermission: (workId: string, message: string) =>
    apiRequest<{ workId: string }>(`/open-source-work/${workId}/permission-request`, {
      method: "POST",
      body: { message },
    }),
  decidePermission: (workId: string, requesterId: string, decision: "approve" | "decline") =>
    apiRequest<{ workId: string; requesterId: string; decision: "approve" | "decline" }>(
      `/open-source-work/${workId}/permission-request`,
      { method: "PATCH", body: { requesterId, decision } },
    ),
};
