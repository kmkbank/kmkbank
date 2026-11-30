export const WORKSPACE_NAME_MAX = 40;

/** 워크스페이스 이름 검증. 문제가 없으면 null, 있으면 사용자에게 보여줄 메시지를 반환합니다. */
export function validateWorkspaceName(name: string): string | null {
  const trimmed = name.trim();
  if (trimmed.length === 0) {
    return "워크스페이스 이름을 입력해 주세요.";
  }
  if (trimmed.length > WORKSPACE_NAME_MAX) {
    return `이름은 ${WORKSPACE_NAME_MAX}자 이하로 입력해 주세요.`;
  }
  return null;
}
