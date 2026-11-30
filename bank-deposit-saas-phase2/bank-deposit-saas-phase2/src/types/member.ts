import type { Role } from "./workspace";

export type InviteRole = Exclude<Role, "owner">;
export type InviteStatus = "pending" | "accepted" | "declined";

export interface Member {
  uid: string;
  role: Role;
  email: string | null;
  displayName: string | null;
}

export interface Invite {
  email: string;
  role: InviteRole;
  status: InviteStatus;
  workspaceId: string;
  workspaceName: string;
  invitedBy: string;
}
