import {
  collection,
  collectionGroup,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type FirestoreError,
  type Timestamp,
} from "firebase/firestore";
import { db } from "../../lib/firebase";
import type { Role, WorkspaceSummary } from "../../types/workspace";

function toSummary(id: string, data: DocumentData, role: Role): WorkspaceSummary {
  return {
    id,
    name: data.name as string,
    ownerId: data.ownerId as string,
    createdAt: (data.createdAt as Timestamp | null | undefined)?.toDate() ?? null,
    role,
  };
}

/** 내가 멤버로 속한 워크스페이스 목록 */
export async function listMyWorkspaces(uid: string): Promise<WorkspaceSummary[]> {
  const memberships = await getDocs(
    query(collectionGroup(db, "members"), where("uid", "==", uid)),
  );

  const summaries = await Promise.all(
    memberships.docs.map(async (memberDoc) => {
      const workspaceRef = memberDoc.ref.parent.parent;
      if (!workspaceRef) return null;
      const workspaceSnap = await getDoc(workspaceRef);
      if (!workspaceSnap.exists()) return null;
      return toSummary(workspaceSnap.id, workspaceSnap.data(), memberDoc.data().role as Role);
    }),
  );

  return summaries
    .filter((item): item is WorkspaceSummary => item !== null)
    .sort((a, b) => a.name.localeCompare(b.name, "ko"));
}

/** 워크스페이스 상세. 멤버가 아니면 null을 반환합니다. */
export async function getWorkspaceDetail(workspaceId: string, uid: string): Promise<WorkspaceSummary | null> {
  try {
    const [workspaceSnap, memberSnap] = await Promise.all([
      getDoc(doc(db, "workspaces", workspaceId)),
      getDoc(doc(db, "workspaces", workspaceId, "members", uid)),
    ]);
    if (!workspaceSnap.exists() || !memberSnap.exists()) return null;
    return toSummary(workspaceSnap.id, workspaceSnap.data(), memberSnap.data().role as Role);
  } catch (error) {
    // 보안 규칙에 의해 접근이 거부되면 "권한 없음"으로 처리합니다.
    if ((error as FirestoreError).code === "permission-denied") return null;
    throw error;
  }
}

/** 워크스페이스 생성: 워크스페이스 문서와 소유자 멤버 문서를 한 번에 기록합니다. */
export async function createWorkspace(params: {
  uid: string;
  email: string | null;
  displayName: string | null;
  name: string;
}): Promise<string> {
  const workspaceRef = doc(collection(db, "workspaces"));
  const batch = writeBatch(db);

  batch.set(workspaceRef, {
    name: params.name,
    ownerId: params.uid,
    createdAt: serverTimestamp(),
  });

  batch.set(doc(db, "workspaces", workspaceRef.id, "members", params.uid), {
    uid: params.uid,
    role: "owner",
    email: params.email,
    displayName: params.displayName,
    joinedAt: serverTimestamp(),
  });

  await batch.commit();
  return workspaceRef.id;
}

/** 워크스페이스 이름 변경 (소유자만 가능, 보안 규칙으로도 검사됩니다) */
export async function renameWorkspace(workspaceId: string, name: string): Promise<void> {
  await updateDoc(doc(db, "workspaces", workspaceId), { name });
}
