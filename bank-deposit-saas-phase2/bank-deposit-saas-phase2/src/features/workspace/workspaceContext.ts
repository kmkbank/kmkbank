import { createContext, useContext } from "react";
import type { WorkspaceSummary } from "../../types/workspace";

export interface WorkspaceContextValue {
  workspace: WorkspaceSummary;
  reload: () => Promise<void>;
}

export const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function useWorkspace(): WorkspaceContextValue {
  const context = useContext(WorkspaceContext);
  if (!context) {
    throw new Error("useWorkspace는 WorkspaceLayout 안에서만 사용할 수 있습니다.");
  }
  return context;
}
