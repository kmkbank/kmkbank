import { describe, expect, it } from "vitest";
import { canManageMembers, canManageProjects } from "./permissions";

describe("permissions", () => {
  it("소유자와 관리자는 프로젝트를 관리할 수 있다", () => {
    expect(canManageProjects("owner")).toBe(true);
    expect(canManageProjects("admin")).toBe(true);
    expect(canManageProjects("viewer")).toBe(false);
  });

  it("멤버 관리는 소유자만 할 수 있다", () => {
    expect(canManageMembers("owner")).toBe(true);
    expect(canManageMembers("admin")).toBe(false);
    expect(canManageMembers("viewer")).toBe(false);
  });
});
