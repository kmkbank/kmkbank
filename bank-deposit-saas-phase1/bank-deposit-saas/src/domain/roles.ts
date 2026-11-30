import type { Role } from "../types/workspace";

export const ROLE_LABELS: Record<Role, string> = {
  owner: "소유자",
  admin: "관리자",
  viewer: "조회 전용",
};
