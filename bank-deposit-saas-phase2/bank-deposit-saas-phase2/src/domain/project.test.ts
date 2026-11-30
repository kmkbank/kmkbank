import { describe, expect, it } from "vitest";
import {
  BULK_MAX_LINES,
  formatWon,
  normalizeStudentId,
  parseParticipantLines,
  validateParticipantInput,
  validateProjectInput,
} from "./project";

const baseProject = { name: "2027 학생회비", description: "", startDate: "", endDate: "", targetAmount: 0 };

describe("validateProjectInput", () => {
  it("정상 입력은 통과한다", () => {
    expect(validateProjectInput(baseProject)).toBeNull();
  });

  it("이름이 비어 있으면 거부한다", () => {
    expect(validateProjectInput({ ...baseProject, name: "  " })).not.toBeNull();
  });

  it("종료일이 시작일보다 빠르면 거부한다", () => {
    expect(
      validateProjectInput({ ...baseProject, startDate: "2027-03-01", endDate: "2027-02-01" }),
    ).not.toBeNull();
  });

  it("목표 금액이 음수이거나 소수이면 거부한다", () => {
    expect(validateProjectInput({ ...baseProject, targetAmount: -1 })).not.toBeNull();
    expect(validateProjectInput({ ...baseProject, targetAmount: 10.5 })).not.toBeNull();
  });
});

describe("validateParticipantInput", () => {
  it("학번 형식(숫자 9자리)은 통과한다", () => {
    expect(validateParticipantInput({ name: "홍길동", studentId: "202424692", expectedAmount: 50000 })).toBeNull();
  });

  it("학번에 특수문자가 있으면 거부한다", () => {
    expect(validateParticipantInput({ name: "홍길동", studentId: "2024-246", expectedAmount: 0 })).not.toBeNull();
  });

  it("학번이 없으면 거부한다", () => {
    expect(validateParticipantInput({ name: "홍길동", studentId: "", expectedAmount: 0 })).not.toBeNull();
  });
});

describe("normalizeStudentId", () => {
  it("공백을 제거하고 대문자로 바꾼다", () => {
    expect(normalizeStudentId(" ab12 ")).toBe("AB12");
  });
});

describe("parseParticipantLines", () => {
  it("쉼표와 탭 구분을 모두 읽고 금액이 없으면 기본 금액을 적용한다", () => {
    const text = "홍길동,202424692,50000\n김철수\t202424693\n";
    const { rows, issues } = parseParticipantLines(text, 30000);
    expect(issues).toHaveLength(0);
    expect(rows).toHaveLength(2);
    expect(rows[0].input).toEqual({ name: "홍길동", studentId: "202424692", expectedAmount: 50000 });
    expect(rows[1].input.expectedAmount).toBe(30000);
  });

  it("문제가 있는 줄은 등록 목록에서 빼고 줄 번호와 함께 알려준다", () => {
    const text = "홍길동,202424692\n,202424693\n이영희,";
    const { rows, issues } = parseParticipantLines(text, 0);
    expect(rows).toHaveLength(1);
    expect(issues.map((i) => i.lineNumber)).toEqual([2, 3]);
  });

  it("빈 줄은 무시한다", () => {
    const { rows, issues } = parseParticipantLines("\n\n홍길동,202424692\n\n", 0);
    expect(rows).toHaveLength(1);
    expect(issues).toHaveLength(0);
  });

  it("최대 인원을 넘으면 초과 부분을 등록하지 않는다", () => {
    const lines = Array.from({ length: BULK_MAX_LINES + 5 }, (_, i) => `사람${i},S${i}`).join("\n");
    const { rows, issues } = parseParticipantLines(lines, 0);
    expect(rows).toHaveLength(BULK_MAX_LINES);
    expect(issues.length).toBeGreaterThan(0);
  });
});

describe("formatWon", () => {
  it("천 단위 구분 기호와 원을 붙인다", () => {
    expect(formatWon(50000)).toBe("50,000원");
  });
});
