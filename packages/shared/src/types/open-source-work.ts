export interface OpenSourceWorkMedia {
  url: string;
  type: "image" | "video";
}

export interface OpenSourceWorkItem {
  id: string;
  title: string;
  description: string;
  skills: string[];
  budget: number | null;
  currency: string;
  media: OpenSourceWorkMedia[];
  creator: {
    id: string;
    fullName: string;
    avatarUrl: string | null;
  };
  createdAt: string;
}
