import { useCallback, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useParams } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { ROLE_LABELS } from "../../domain/roles";
import type { WorkspaceSummary } from "../../types/workspace";
import { useAuth } from "../auth/AuthProvider";
import { getWorkspaceDetail } from "./workspaceService";
import { WorkspaceContext } from "./workspaceContext";

type State =
  | { status: "loading" }
  | { status: "ready"; workspace: WorkspaceSummary }
  | { status: "forbidden" }
  | { status: "error" };

const TABS = [
  { to: "", label: "개요", end: true },
  { to: "projects", label: "프로젝트", end: false },
  { to: "members", label: "멤버", end: false },
];

export default function WorkspaceLayout() {
  const { workspaceId = "" } = useParams();
  const { user } = useAuth();
  const [state, setState] = useState<State>({ status: "loading" });

  const load = useCallback(async () => {
    if (!user) return;
    setState((prev) =>
      prev.status === "ready" && prev.workspace.id === workspaceId ? prev : { status: "loading" },
    );
    try {
      const detail = await getWorkspaceDetail(workspaceId, user.uid);
      setState(detail ? { status: "ready", workspace: detail } : { status: "forbidden" });
    } catch (error) {
      console.error(error);
      setState({ status: "error" });
    }
  }, [user, workspaceId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (state.status === "loading") {
    return <p className="text-sm text-slate-500">불러오는 중...</p>;
  }

  if (state.status === "forbidden") {
    return (
      <div className="rounded-xl bg-white p-8 text-center ring-1 ring-slate-200">
        <p className="text-sm text-slate-600">워크스페이스를 찾을 수 없거나 접근 권한이 없습니다.</p>
        <Link to="/workspaces" className="mt-4 inline-block text-sm font-medium underline">
          워크스페이스 목록으로
        </Link>
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="rounded-xl bg-white p-8 text-center ring-1 ring-red-200">
        <p className="text-sm text-red-600">정보를 불러오지 못했습니다.</p>
        <Button variant="secondary" className="mt-4" onClick={() => void load()}>
          다시 시도
        </Button>
      </div>
    );
  }

  const { workspace } = state;

  return (
    <WorkspaceContext.Provider value={{ workspace, reload: load }}>
      <div className="space-y-6">
        <div>
          <Link to="/workspaces" className="text-sm text-slate-500 hover:text-slate-900">
            ← 워크스페이스 목록
          </Link>
          <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
            <h1 className="text-2xl font-bold tracking-tight">{workspace.name}</h1>
            <span className="text-sm text-slate-500">내 권한: {ROLE_LABELS[workspace.role]}</span>
          </div>
        </div>

        <nav className="flex gap-1 border-b border-slate-200">
          {TABS.map((tab) => (
            <NavLink
              key={tab.label}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                `-mb-px border-b-2 px-3 py-2 text-sm font-medium ${
                  isActive ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-900"
                }`
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </nav>

        <Outlet />
      </div>
    </WorkspaceContext.Provider>
  );
}
