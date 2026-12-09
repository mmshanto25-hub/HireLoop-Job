import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { openSourceWorkApi } from "./api";

export const openSourceWorkKey = ["open-source-work"] as const;

export function useOpenSourceWork() {
  return useQuery({
    queryKey: openSourceWorkKey,
    queryFn: openSourceWorkApi.list,
  });
}

export function useCreateOpenSourceWork() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      input,
      files,
    }: {
      input: Parameters<typeof openSourceWorkApi.create>[0];
      files: File[];
    }) => openSourceWorkApi.create(input, files),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: openSourceWorkKey });
    },
  });
}
