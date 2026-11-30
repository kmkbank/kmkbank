import { describe, expect, it } from "vitest";
import { validateWorkspaceName, WORKSPACE_NAME_MAX } from "./workspace";

describe("validateWorkspaceName", () => {
  it("빈 이름은 거부한다", () => {
    expect(validateWorkspaceName("")).not.toBeNull();
  });

  it("공백만 있는 이름은 거부한다", () => {
    expect(validateWorkspaceName("   ")).not.toBeNull();
  });

  it("최대 길이를 넘는 이름은 거부한다", () => {
    expect(validateWorkspaceName("가".repeat(WORKSPACE_NAME_MAX + 1))).not.toBeNull();
  });

  it("최대 길이 이내의 정상 이름은 통과한다", () => {
    expect(validateWorkspaceName("학생회 재정 관리")).toBeNull();
    expect(validateWorkspaceName("가".repeat(WORKSPACE_NAME_MAX))).toBeNull();
  });
});
