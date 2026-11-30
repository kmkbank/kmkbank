import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { Field, selectClass } from "../../components/ui/Field";
import { Input } from "../../components/ui/Input";
import { canManageMembers } from "../../domain/permissions";
import { ROLE_LABELS } from "../../domain/roles";
import type { Invite, InviteRole, Member } from "../../types/member";
import { useAuth } from "../auth/AuthProvider";
import { useWorkspace } from "../workspace/workspaceContext";
import {
  cancelInvite,
  changeMemberRole,
  createInvite,
  listMembers,
  listPendingInvites,
  removeMember,
} from "./memberService";

interface Notice {
  type: "ok" | "error";
  text: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function MembersPage() {
  const { workspace, reload } = useWorkspace();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isOwner = canManageMembers(workspace.role);

  const [members, setMembers] = useState<Member[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  const [email, setEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<InviteRole>("viewer");
  const [inviting, setInviting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [memberList, inviteList] = await Promise.all([
        listMembers(workspace.id),
        isOwner ? listPendingInvites(workspace.id) : Promise.resolve<Invite[]>([]),
      ]);
      setMembers(memberList);
      setInvites(inviteList);
    } catch (error) {
      console.error(error);
      setLoadError("멤버 정보를 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  }, [workspace.id, isOwner]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(normalized)) {
      setNotice({ type: "error", text: "올바른 이메일 주소를 입력해 주세요." });
      return;
    }
    if (user?.email?.toLowerCase() === normalized) {
      setNotice({ type: "error", text: "본인은 초대할 수 없습니다." });
      return;
    }
    if (members.some((m) => m.email?.toLowerCase() === normalized)) {
      setNotice({ type: "error", text: "이미 멤버로 등록된 이메일입니다." });
      return;
    }

    setInviting(true);
    setNotice(null);
    try {
      await createInvite({
        workspaceId: workspace.id,
        workspaceName: workspace.name,
        email: normalized,
        role: inviteRole,
        invitedBy: user?.uid ?? "",
      });
      setEmail("");
      setNotice({ type: "ok", text: `${normalized}님을 초대했습니다. 같은 Google 계정으로 로그인하면 수락할 수 있습니다.` });
      await load();
    } catch (error) {
      console.error(error);
      setNotice({ type: "error", text: "초대하지 못했습니다. 다시 시도해 주세요." });
    } finally {
      setInviting(false);
    }
  }

  async function handleRoleChange(member: Member, role: InviteRole) {
    try {
      await changeMemberRole(workspace.id, member.uid, role);
      setNotice({ type: "ok", text: `${member.email ?? "멤버"}의 권한을 ${ROLE_LABELS[role]}(으)로 변경했습니다.` });
      await load();
    } catch (error) {
      console.error(error);
      setNotice({ type: "error", text: "권한을 변경하지 못했습니다." });
    }
  }

  async function handleRemove(member: Member) {
    if (!window.confirm(`${member.email ?? "이 멤버"}를 워크스페이스에서 제거할까요?`)) return;
    try {
      await removeMember(workspace.id, member.uid);
      setNotice({ type: "ok", text: "멤버를 제거했습니다." });
      await load();
    } catch (error) {
      console.error(error);
      setNotice({ type: "error", text: "제거하지 못했습니다." });
    }
  }

  async function handleCancelInvite(invite: Invite) {
    try {
      await cancelInvite(workspace.id, invite.email);
      setNotice({ type: "ok", text: `${invite.email} 초대를 취소했습니다.` });
      await load();
    } catch (error) {
      console.error(error);
      setNotice({ type: "error", text: "초대를 취소하지 못했습니다." });
    }
  }

  async function handleLeave() {
    if (!user) return;
    if (!window.confirm("이 워크스페이스에서 나갈까요? 다시 들어가려면 초대가 필요합니다.")) return;
    try {
      await removeMember(workspace.id, user.uid);
      await reload();
      navigate("/workspaces", { replace: true });
    } catch (error) {
      console.error(error);
      setNotice({ type: "error", text: "나가지 못했습니다." });
    }
  }

  return (
    <div className="space-y-6">
      {notice ? (
        <p className={`text-sm ${notice.type === "ok" ? "text-emerald-600" : "text-red-600"}`}>{notice.text}</p>
      ) : null}

      {isOwner ? (
        <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <h2 className="font-semibold">멤버 초대</h2>
          <p className="mt-1 text-sm text-slate-500">
            초대할 사람의 Google 계정 이메일을 입력하세요. 관리자는 프로젝트와 납부자를 관리할 수 있고, 조회 전용은 볼 수만 있습니다.
          </p>
          <form onSubmit={handleInvite} className="mt-4 grid gap-3 sm:grid-cols-[1fr_160px_auto] sm:items-end">
            <Field label="이메일">
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@gmail.com" />
            </Field>
            <Field label="권한">
              <select className={selectClass} value={inviteRole} onChange={(e) => setInviteRole(e.target.value as InviteRole)}>
                <option value="viewer">{ROLE_LABELS.viewer}</option>
                <option value="admin">{ROLE_LABELS.admin}</option>
              </select>
            </Field>
            <Button type="submit" disabled={inviting}>
              {inviting ? "초대 중..." : "초대하기"}
            </Button>
          </form>
        </section>
      ) : null}

      <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <h2 className="font-semibold">멤버 ({members.length}명)</h2>

        {loading ? (
          <p className="mt-4 text-sm text-slate-500">불러오는 중...</p>
        ) : loadError ? (
          <div className="mt-4 space-y-2">
            <p className="text-sm text-red-600">{loadError}</p>
            <Button variant="secondary" onClick={() => void load()}>
              다시 시도
            </Button>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {members.map((member) => {
              const isSelf = member.uid === user?.uid;
              const isTargetOwner = member.role === "owner";
              return (
                <li key={member.uid} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      {member.displayName ?? member.email ?? "이름 없음"}
                      {isSelf ? <span className="ml-2 text-xs text-slate-400">(나)</span> : null}
                    </p>
                    <p className="truncate text-sm text-slate-500">{member.email}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    {isOwner && !isTargetOwner && !isSelf ? (
                      <>
                        <select
                          className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm"
                          value={member.role}
                          onChange={(e) => void handleRoleChange(member, e.target.value as InviteRole)}
                          aria-label="권한 변경"
                        >
                          <option value="admin">{ROLE_LABELS.admin}</option>
                          <option value="viewer">{ROLE_LABELS.viewer}</option>
                        </select>
                        <Button variant="danger" className="px-3 py-1.5" onClick={() => void handleRemove(member)}>
                          제거
                        </Button>
                      </>
                    ) : (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                        {ROLE_LABELS[member.role]}
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {!isOwner && !loading ? (
          <div className="mt-6 border-t border-slate-100 pt-4">
            <Button variant="secondary" onClick={() => void handleLeave()}>
              워크스페이스 나가기
            </Button>
          </div>
        ) : null}
      </section>

      {isOwner && !loading ? (
        <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <h2 className="font-semibold">대기 중인 초대 ({invites.length}명)</h2>
          {invites.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">대기 중인 초대가 없습니다.</p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {invites.map((invite) => (
                <li key={invite.email} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{invite.email}</p>
                    <p className="text-xs text-slate-500">{ROLE_LABELS[invite.role]} · 수락 대기</p>
                  </div>
                  <Button variant="secondary" className="px-3 py-1.5" onClick={() => void handleCancelInvite(invite)}>
                    취소
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
    </div>
  );
}
