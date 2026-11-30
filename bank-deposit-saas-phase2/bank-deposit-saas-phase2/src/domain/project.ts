import type { ParticipantInput, ProjectInput } from "../types/project";

export const PROJECT_NAME_MAX = 40;
export const PROJECT_DESCRIPTION_MAX = 500;
export const PARTICIPANT_NAME_MAX = 30;
export const STUDENT_ID_MAX = 20;
export const AMOUNT_MAX = 1_000_000_000;
export const BULK_MAX_LINES = 200;

const STUDENT_ID_PATTERN = /^[0-9A-Za-z]+$/;

export function normalizeStudentId(value: string): string {
  return value.trim().toUpperCase();
}

export function formatWon(amount: number): string {
  return `${amount.toLocaleString("ko-KR")}원`;
}

function isValidAmount(value: number): boolean {
  return Number.isInteger(value) && value >= 0 && value <= AMOUNT_MAX;
}

/** 프로젝트 입력 검증. 문제가 없으면 null, 있으면 사용자에게 보여줄 메시지를 반환합니다. */
export function validateProjectInput(input: ProjectInput): string | null {
  const name = input.name.trim();
  if (!name) return "프로젝트 이름을 입력해 주세요.";
  if (name.length > PROJECT_NAME_MAX) return `프로젝트 이름은 ${PROJECT_NAME_MAX}자 이하로 입력해 주세요.`;
  if (input.description.length > PROJECT_DESCRIPTION_MAX) {
    return `설명은 ${PROJECT_DESCRIPTION_MAX}자 이하로 입력해 주세요.`;
  }
  if (input.startDate && input.endDate && input.endDate < input.startDate) {
    return "종료일은 시작일보다 빠를 수 없습니다.";
  }
  if (!isValidAmount(input.targetAmount)) {
    return "목표 금액은 0원 이상의 정수로 입력해 주세요.";
  }
  return null;
}

/** 납부자 입력 검증 */
export function validateParticipantInput(input: ParticipantInput): string | null {
  const name = input.name.trim();
  const studentId = normalizeStudentId(input.studentId);
  if (!name) return "이름을 입력해 주세요.";
  if (name.length > PARTICIPANT_NAME_MAX) return `이름은 ${PARTICIPANT_NAME_MAX}자 이하로 입력해 주세요.`;
  if (!studentId) return "학번을 입력해 주세요.";
  if (studentId.length > STUDENT_ID_MAX || !STUDENT_ID_PATTERN.test(studentId)) {
    return "학번은 영문과 숫자로 20자 이하로 입력해 주세요.";
  }
  if (!isValidAmount(input.expectedAmount)) {
    return "납부 예정 금액은 0원 이상의 정수로 입력해 주세요.";
  }
  return null;
}

export interface ParsedRow {
  lineNumber: number;
  input: ParticipantInput;
}

export interface ParseIssue {
  lineNumber: number;
  message: string;
}

/**
 * 붙여넣기 명단 파싱. 한 줄에 `이름,학번,금액` (쉼표 또는 탭 구분, 금액 생략 가능).
 * 문제가 있는 줄은 rows에 넣지 않고 issues에 기록합니다.
 */
export function parseParticipantLines(text: string, defaultAmount: number) {
  const rows: ParsedRow[] = [];
  const issues: ParseIssue[] = [];
  let count = 0;

  text.split(/\r?\n/).forEach((raw, index) => {
    const lineNumber = index + 1;
    if (!raw.trim()) return;

    count += 1;
    if (count > BULK_MAX_LINES) {
      if (count === BULK_MAX_LINES + 1) {
        issues.push({ lineNumber, message: `한 번에 최대 ${BULK_MAX_LINES}명까지 등록할 수 있습니다.` });
      }
      return;
    }

    const [namePart = "", studentPart = "", amountPart = ""] = raw.split(/[,\t]/).map((part) => part.trim());
    const expectedAmount = amountPart
      ? Number(amountPart.replace(/[,원\s]/g, ""))
      : defaultAmount;

    const input: ParticipantInput = {
      name: namePart,
      studentId: normalizeStudentId(studentPart),
      expectedAmount,
    };

    const error = validateParticipantInput(input);
    if (error) {
      issues.push({ lineNumber, message: error });
    } else {
      rows.push({ lineNumber, input });
    }
  });

  return { rows, issues };
}
