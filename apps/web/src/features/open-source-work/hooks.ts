import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { openSourceWorkApi } from "./api";

export const openSourceWorkKey = ["open-source-work"] as const;
export const openSourceWorkDashboardKey = [...openSourceWorkKey, "dashboard"] as const;

export function useOpenSourceWork() {
  return useQuery({
    queryKey: openSourceWorkKey,
    queryFn: openSourceWorkApi.list,
  });
}

export function useOpenSourceWorkDashboard() {
  return useQuery({
    queryKey: openSourceWorkDashboardKey,
    queryFn: openSourceWorkApi.dashboard,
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

export function useRequestOpenSourceWorkPermission() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ workId, message }: { workId: string; message: string }) =>
      openSourceWorkApi.requestPermission(workId, message),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: openSourceWorkKey });
    },
  });
}

export function useDecideOpenSourceWorkPermission() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      workId,
      requesterId,
      decision,
    }: {
      workId: string;
      requesterId: string;
      decision: "approve" | "decline";
    }) => openSourceWorkApi.decidePermission(workId, requesterId, decision),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: openSourceWorkKey });
      void queryClient.invalidateQueries({ queryKey: openSourceWorkDashboardKey });
    },
  });
}
