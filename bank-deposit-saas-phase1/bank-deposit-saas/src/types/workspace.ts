export type Role = "owner" | "admin" | "viewer";

export interface WorkspaceSummary {
  id: string;
  name: string;
  ownerId: string;
  createdAt: Date | null;
  role: Role;
}
