import {
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
} from "firebase/firestore";
import { db } from "../../lib/firebase";
import type { Invite, InviteRole, Member } from "../../types/member";
import type { Role } from "../../types/workspace";

const ROLE_ORDER: Record<Role, number> = { owner: 0, admin: 1, viewer: 2 };

function toMember(data: DocumentData): Member {
  return {
    uid: data.uid as string,
    role: data.role as Role,
    email: (data.email as string | null) ?? null,
    displayName: (data.displayName as string | null) ?? null,
  };
}

function toInvite(data: DocumentData): Invite {
  return {
    email: data.email as string,
    role: data.role as InviteRole,
    status: data.status as Invite["status"],
    workspaceId: data.workspaceId as string,
    workspaceName: data.workspaceName as string,
    invitedBy: data.invitedBy as string,
  };
}

/* ---------- 워크스페이스 멤버 ---------- */

export async function listMembers(workspaceId: string): Promise<Member[]> {
  const snap = await getDocs(collection(db, "workspaces", workspaceId, "members"));
  return snap.docs
    .map((d) => toMember(d.data()))
    .sort((a, b) => ROLE_ORDER[a.role] - ROLE_ORDER[b.role] || (a.email ?? "").localeCompare(b.email ?? ""));
}

export async function changeMemberRole(workspaceId: string, uid: string, role: InviteRole): Promise<void> {
  await updateDoc(doc(db, "workspaces", workspaceId, "members", uid), { role });
}

/** 소유자가 다른 멤버를 제거하거나, 멤버가 본인 탈퇴할 때 사용 */
export async function removeMember(workspaceId: string, uid: string): Promise<void> {
  await deleteDoc(doc(db, "workspaces", workspaceId, "members", uid));
}

/* ---------- 초대 (소유자) ---------- */

export async function listPendingInvites(workspaceId: string): Promise<Invite[]> {
  const snap = await getDocs(collection(db, "workspaces", workspaceId, "invites"));
  return snap.docs.map((d) => toInvite(d.data())).filter((invite) => invite.status === "pending");
}

export async function createInvite(params: {
  workspaceId: string;
  workspaceName: string;
  email: string;
  role: InviteRole;
  invitedBy: string;
}): Promise<void> {
  const email = params.email.trim().toLowerCase();
  // 문서 ID를 이메일로 두면 같은 사람에게 중복 초대가 생기지 않습니다.
  await setDoc(doc(db, "workspaces", params.workspaceId, "invites", email), {
    email,
    role: params.role,
    status: "pending",
    workspaceId: params.workspaceId,
    workspaceName: params.workspaceName,
    invitedBy: params.invitedBy,
    createdAt: serverTimestamp(),
  });
}

export async function cancelInvite(workspaceId: string, email: string): Promise<void> {
  await deleteDoc(doc(db, "workspaces", workspaceId, "invites", email));
}

/* ---------- 초대받은 사용자 ---------- */

export async function listMyPendingInvites(email: string): Promise<Invite[]> {
  const snap = await getDocs(query(collectionGroup(db, "invites"), where("email", "==", email.toLowerCase())));
  return snap.docs.map((d) => toInvite(d.data())).filter((invite) => invite.status === "pending");
}

/** 초대 수락: 멤버 문서 생성과 초대 상태 변경을 한 번에 처리합니다. */
export async function acceptInvite(
  invite: Invite,
  user: { uid: string; email: string | null; displayName: string | null },
): Promise<void> {
  const batch = writeBatch(db);
  batch.set(doc(db, "workspaces", invite.workspaceId, "members", user.uid), {
    uid: user.uid,
    role: invite.role,
    email: user.email,
    displayName: user.displayName,
    joinedAt: serverTimestamp(),
  });
  batch.update(doc(db, "workspaces", invite.workspaceId, "invites", invite.email), {
    status: "accepted",
    respondedAt: serverTimestamp(),
  });
  await batch.commit();
}

export async function declineInvite(invite: Invite): Promise<void> {
  await updateDoc(doc(db, "workspaces", invite.workspaceId, "invites", invite.email), {
    status: "declined",
    respondedAt: serverTimestamp(),
  });
}
