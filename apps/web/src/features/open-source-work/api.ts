import type { CreateOpenSourceWorkInput, OpenSourceWorkItem } from "@hireloop/shared";
import { apiRequest, apiUpload } from "@/lib/api";

export const openSourceWorkApi = {
  list: () => apiRequest<OpenSourceWorkItem[]>("/open-source-work"),
  create: (input: CreateOpenSourceWorkInput, files: File[]) => {
    const formData = new FormData();
    formData.set("work", JSON.stringify(input));
    files.forEach((file) => formData.append("media", file));
    return apiUpload<OpenSourceWorkItem>("/open-source-work", formData);
  },
};
