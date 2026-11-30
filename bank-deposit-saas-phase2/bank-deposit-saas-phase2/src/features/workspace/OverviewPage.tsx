import { useEffect, useState, type FormEvent } from "react";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { canManageMembers } from "../../domain/permissions";
import { validateWorkspaceName } from "../../domain/workspace";
import { useWorkspace } from "./workspaceContext";
import { renameWorkspace } from "./workspaceService";

export default function OverviewPage() {
  const { workspace, reload } = useWorkspace();
  const isOwner = canManageMembers(workspace.role);

  const [name, setName] = useState(workspace.name);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    setName(workspace.name);
  }, [workspace.name]);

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
      await renameWorkspace(workspace.id, name.trim());
      setMessage({ type: "ok", text: "이름을 변경했습니다." });
      await reload();
    } catch (error) {
      console.error(error);
      setMessage({ type: "error", text: "이름을 변경하지 못했습니다. 권한을 확인해 주세요." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <h2 className="font-semibold">워크스페이스 이름</h2>
      {isOwner ? (
        <form onSubmit={handleRename} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <Input value={name} onChange={(e) => setName(e.target.value)} aria-label="워크스페이스 이름" />
          <Button type="submit" disabled={saving} className="sm:w-28">
            {saving ? "저장 중..." : "저장"}
          </Button>
        </form>
      ) : (
        <p className="mt-2 text-sm text-slate-500">이름 변경은 소유자만 할 수 있습니다.</p>
      )}
      {message ? (
        <p className={`mt-2 text-sm ${message.type === "ok" ? "text-emerald-600" : "text-red-600"}`}>{message.text}</p>
      ) : null}
    </section>
  );
}
