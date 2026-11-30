import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { ROLE_LABELS } from "../../domain/roles";
import { validateWorkspaceName } from "../../domain/workspace";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { useAuth } from "../auth/AuthProvider";
import { getWorkspaceDetail, renameWorkspace } from "./workspaceService";
import type { WorkspaceSummary } from "../../types/workspace";

type Status = "loading" | "ready" | "forbidden" | "error";

export default function WorkspaceDetailPage() {
  const { workspaceId = "" } = useParams();
  const { user } = useAuth();

  const [status, setStatus] = useState<Status>("loading");
  const [workspace, setWorkspace] = useState<WorkspaceSummary | null>(null);

  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setStatus("loading");
    try {
      const detail = await getWorkspaceDetail(workspaceId, user.uid);
      if (!detail) {
        setStatus("forbidden");
        return;
      }
      setWorkspace(detail);
      setName(detail.name);
      setStatus("ready");
    } catch (error) {
      console.error(error);
      setStatus("error");
    }
  }, [user, workspaceId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleRename(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validation = validateWorkspaceName(name);
    if (validation) {
      setMessage({ type: "error", text: validation });
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      await renameWorkspace(workspaceId, name.trim());
      setMessage({ type: "ok", text: "이름을 변경했습니다." });
      await load();
    } catch (error) {
      console.error(error);
      setMessage({ type: "error", text: "이름을 변경하지 못했습니다. 권한을 확인해 주세요." });
    } finally {
      setSaving(false);
    }
  }

  if (status === "loading") {
    return <p className="text-sm text-slate-500">불러오는 중...</p>;
  }

  if (status === "forbidden") {
    return (
      <div className="rounded-xl bg-white p-8 text-center ring-1 ring-slate-200">
        <p className="text-sm text-slate-600">워크스페이스를 찾을 수 없거나 접근 권한이 없습니다.</p>
        <Link to="/workspaces" className="mt-4 inline-block text-sm font-medium underline">
          워크스페이스 목록으로
        </Link>
      </div>
    );
  }

  if (status === "error" || !workspace) {
    return (
      <div className="rounded-xl bg-white p-8 text-center ring-1 ring-red-200">
        <p className="text-sm text-red-600">정보를 불러오지 못했습니다. 새로고침 후 다시 시도해 주세요.</p>
        <Button variant="secondary" className="mt-4" onClick={() => void load()}>
          다시 시도
        </Button>
      </div>
    );
  }

  const isOwner = workspace.role === "owner";

  return (
    <div className="space-y-6">
      <div>
        <Link to="/workspaces" className="text-sm text-slate-500 hover:text-slate-900">
          ← 워크스페이스 목록
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight">{workspace.name}</h1>
        <p className="mt-1 text-sm text-slate-500">내 권한: {ROLE_LABELS[workspace.role]}</p>
      </div>

      <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <h2 className="font-semibold">워크스페이스 이름</h2>
        {isOwner ? (
          <form onSubmit={handleRename} className="mt-4 flex flex-col gap-3 sm:flex-row">
            <Input value={name} onChange={(event) => setName(event.target.value)} aria-label="워크스페이스 이름" />
            <Button type="submit" disabled={saving} className="sm:w-28">
              {saving ? "저장 중..." : "저장"}
            </Button>
          </form>
        ) : (
          <p className="mt-2 text-sm text-slate-500">이름 변경은 소유자만 할 수 있습니다.</p>
        )}
        {message ? (
          <p className={`mt-2 text-sm ${message.type === "ok" ? "text-emerald-600" : "text-red-600"}`}>
            {message.text}
          </p>
        ) : null}
      </section>

      <section className="rounded-xl border border-dashed border-slate-300 bg-white p-5">
        <h2 className="font-semibold">프로젝트 · 멤버 · 거래내역</h2>
        <p className="mt-2 text-sm text-slate-500">
          프로젝트 관리, 납부자 등록, 멤버 초대는 다음 단계(Phase 2)에서 구현됩니다. 지금은 워크스페이스 기본 정보만 사용할 수 있습니다.
        </p>
      </section>
    </div>
  );
}
