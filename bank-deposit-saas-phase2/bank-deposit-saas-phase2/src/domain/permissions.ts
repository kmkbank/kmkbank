import type { Role } from "../types/workspace";

/** 프로젝트·납부자 관리는 소유자와 관리자가 할 수 있습니다. */
export function canManageProjects(role: Role): boolean {
  return role === "owner" || role === "admin";
}

/** 멤버 초대, 권한 변경, 제거는 소유자만 할 수 있습니다. */
export function canManageMembers(role: Role): boolean {
  return role === "owner";
}
