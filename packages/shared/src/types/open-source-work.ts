export interface OpenSourceWorkMedia {
  url: string;
  type: "image" | "video";
}

export type OpenSourceWorkStatus = "published" | "in_progress";

export interface OpenSourceWorkPermissionRequest {
  requester: {
    id: string;
    fullName: string;
    avatarUrl: string | null;
  };
  message: string;
  requestedAt: string;
}

export interface OpenSourceWorkItem {
  id: string;
  title: string;
  description: string;
  skills: string[];
  budget: number | null;
  currency: string;
  media: OpenSourceWorkMedia[];
  status: OpenSourceWorkStatus;
  creator: {
    id: string;
    fullName: string;
    avatarUrl: string | null;
  };
  worker?: {
    id: string;
    fullName: string;
    avatarUrl: string | null;
  } | null;
  pendingPermissionRequestsCount?: number;
  permissionRequests?: OpenSourceWorkPermissionRequest[];
  canManage?: boolean;
  collaborators?: Array<{ id: string; fullName: string }>;
  createdAt: string;
}

export interface OpenSourceWorkDashboard {
  publishedCount: number;
  publishedWorks: OpenSourceWorkItem[];
  inProgressWorks: OpenSourceWorkItem[];
}
