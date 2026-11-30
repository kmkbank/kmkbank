import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { ROLE_LABELS } from "../../domain/roles";
import { validateWorkspaceName, WORKSPACE_NAME_MAX } from "../../domain/workspace";
import type { Invite } from "../../types/member";
import type { WorkspaceSummary } from "../../types/workspace";
import { useAuth } from "../auth/AuthProvider";
import { acceptInvite, declineInvite, listMyPendingInvites } from "../members/memberService";
import { createWorkspace, listMyWorkspaces } from "./workspaceService";

export default function WorkspaceListPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<WorkspaceSummary[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [inviteMessage, setInviteMessage] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setLoadError(null);
    try {
      const [workspaces, pending] = await Promise.all([
        listMyWorkspaces(user.uid),
        user.email ? listMyPendingInvites(user.email) : Promise.resolve<Invite[]>([]),
      ]);
      setItems(workspaces);
      setInvites(pending);
    } catch (error) {
      console.error(error);
      setLoadError("워크스페이스 목록을 불러오지 못했습니다. 새로고침 후 다시 시도해 주세요.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleAccept(invite: Invite) {
    if (!user) return;
    try {
      await acceptInvite(invite, { uid: user.uid, email: user.email, displayName: user.displayName });
      setInviteMessage(`${invite.workspaceName} 워크스페이스에 참여했습니다.`);
      await load();
    } catch (error) {
      console.error(error);
      setInviteMessage("초대를 수락하지 못했습니다. 다시 시도해 주세요.");
    }
  }

  async function handleDecline(invite: Invite) {
    try {
      await declineInvite(invite);
      setInviteMessage(`${invite.workspaceName} 초대를 거절했습니다.`);
      await load();
    } catch (error) {
      console.error(error);
      setInviteMessage("초대를 거절하지 못했습니다. 다시 시도해 주세요.");
    }
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validation = validateWorkspaceName(name);
    if (validation) {
      setFormError(validation);
      return;
    }
    if (!user) return;

    setCreating(true);
    setFormError(null);
    try {
      await createWorkspace({
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        name: name.trim(),
      });
      setName("");
      await load();
    } catch (error) {
      console.error(error);
      setFormError("워크스페이스를 만들지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      {invites.length > 0 ? (
        <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-emerald-200">
          <h2 className="font-semibold">받은 초대 ({invites.length})</h2>
          <ul className="mt-3 divide-y divide-slate-100">
            {invites.map((invite) => (
              <li key={`${invite.workspaceId}-${invite.email}`} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-medium">{invite.workspaceName}</p>
                  <p className="text-sm text-slate-500">권한: {ROLE_LABELS[invite.role]}</p>
                </div>
                <div className="flex gap-2">
                  <Button variant="secondary" className="px-3 py-1.5" onClick={() => void handleDecline(invite)}>
                    거절
                  </Button>
                  <Button className="px-3 py-1.5" onClick={() => void handleAccept(invite)}>
                    수락
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          {inviteMessage ? <p className="mt-3 text-sm text-slate-600">{inviteMessage}</p> : null}
        </section>
      ) : inviteMessage ? (
        <p className="text-sm text-slate-600">{inviteMessage}</p>
      ) : null}

      <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <h2 className="text-lg font-semibold">새 워크스페이스</h2>
        <p className="mt-1 text-sm text-slate-500">
          개인이나 단체의 자금을 관리하는 공간입니다. 워크스페이스마다 데이터가 완전히 분리됩니다.
        </p>
        <form onSubmit={handleCreate} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="예: 학생회 재정 관리"
            maxLength={WORKSPACE_NAME_MAX + 10}
            aria-label="워크스페이스 이름"
          />
          <Button type="submit" disabled={creating} className="sm:w-28">
            {creating ? "만드는 중..." : "만들기"}
          </Button>
        </form>
        {formError ? <p className="mt-2 text-sm text-red-600">{formError}</p> : null}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">내 워크스페이스</h2>

        {loading ? (
          <p className="text-sm text-slate-500">불러오는 중...</p>
        ) : loadError ? (
          <div className="rounded-xl bg-white p-5 ring-1 ring-red-200">
            <p className="text-sm text-red-600">{loadError}</p>
            <Button variant="secondary" className="mt-3" onClick={() => void load()}>
              다시 시도
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-xl bg-white p-8 text-center ring-1 ring-slate-200">
            <p className="text-sm text-slate-500">아직 워크스페이스가 없습니다. 위에서 첫 워크스페이스를 만들어 보세요.</p>
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {items.map((workspace) => (
              <li key={workspace.id}>
                <Link
                  to={`/workspaces/${workspace.id}`}
                  className="block rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200 transition hover:ring-slate-900"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-semibold">{workspace.name}</h3>
                    <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                      {ROLE_LABELS[workspace.role]}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-400">
                    생성일 {workspace.createdAt ? workspace.createdAt.toLocaleDateString("ko-KR") : "-"}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
