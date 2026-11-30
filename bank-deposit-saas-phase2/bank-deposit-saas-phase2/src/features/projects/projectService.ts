import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type Timestamp,
} from "firebase/firestore";
import { db } from "../../lib/firebase";
import { normalizeStudentId } from "../../domain/project";
import type { Participant, ParticipantInput, Project, ProjectInput } from "../../types/project";

export class DuplicateStudentIdError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DuplicateStudentIdError";
  }
}

const projectsRef = (wsId: string) => collection(db, "workspaces", wsId, "projects");
const participantsRef = (wsId: string, projectId: string) =>
  collection(db, "workspaces", wsId, "projects", projectId, "participants");

function toDate(value: unknown): Date | null {
  return (value as Timestamp | null | undefined)?.toDate?.() ?? null;
}

function toProject(id: string, data: DocumentData): Project {
  return {
    id,
    name: data.name as string,
    description: (data.description as string) ?? "",
    startDate: (data.startDate as string | null) ?? null,
    endDate: (data.endDate as string | null) ?? null,
    targetAmount: (data.targetAmount as number) ?? 0,
    status: (data.status as Project["status"]) ?? "active",
    createdBy: data.createdBy as string,
    createdAt: toDate(data.createdAt),
  };
}

function toParticipant(id: string, data: DocumentData): Participant {
  return {
    id,
    name: data.name as string,
    studentId: data.studentId as string,
    expectedAmount: (data.expectedAmount as number) ?? 0,
    createdAt: toDate(data.createdAt),
  };
}

/* ---------- 프로젝트 ---------- */

export async function listProjects(workspaceId: string): Promise<Project[]> {
  const snap = await getDocs(query(projectsRef(workspaceId), orderBy("createdAt", "desc")));
  return snap.docs.map((d) => toProject(d.id, d.data()));
}

export async function getProject(workspaceId: string, projectId: string): Promise<Project | null> {
  const snap = await getDoc(doc(db, "workspaces", workspaceId, "projects", projectId));
  return snap.exists() ? toProject(snap.id, snap.data()) : null;
}

export async function createProject(workspaceId: string, uid: string, input: ProjectInput): Promise<string> {
  const ref = await addDoc(projectsRef(workspaceId), {
    name: input.name,
    description: input.description,
    startDate: input.startDate || null,
    endDate: input.endDate || null,
    targetAmount: input.targetAmount,
    status: "active",
    createdBy: uid,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateProject(workspaceId: string, projectId: string, input: ProjectInput): Promise<void> {
  await updateDoc(doc(db, "workspaces", workspaceId, "projects", projectId), {
    name: input.name,
    description: input.description,
    startDate: input.startDate || null,
    endDate: input.endDate || null,
    targetAmount: input.targetAmount,
    updatedAt: serverTimestamp(),
  });
}

/* ---------- 납부자 ---------- */

export async function listParticipants(workspaceId: string, projectId: string): Promise<Participant[]> {
  const snap = await getDocs(participantsRef(workspaceId, projectId));
  return snap.docs
    .map((d) => toParticipant(d.id, d.data()))
    .sort((a, b) => a.name.localeCompare(b.name, "ko"));
}

/** 같은 프로젝트 안에서 학번이 이미 있는지 확인합니다 (exceptId는 수정 중인 본인 문서) */
async function assertUniqueStudentId(
  workspaceId: string,
  projectId: string,
  studentId: string,
  exceptId?: string,
): Promise<void> {
  const snap = await getDocs(
    query(participantsRef(workspaceId, projectId), where("studentId", "==", studentId)),
  );
  if (snap.docs.some((d) => d.id !== exceptId)) {
    throw new DuplicateStudentIdError(`이미 등록된 학번입니다: ${studentId}`);
  }
}

export async function addParticipant(workspaceId: string, projectId: string, input: ParticipantInput): Promise<void> {
  const studentId = normalizeStudentId(input.studentId);
  await assertUniqueStudentId(workspaceId, projectId, studentId);
  await addDoc(participantsRef(workspaceId, projectId), {
    name: input.name.trim(),
    studentId,
    expectedAmount: input.expectedAmount,
    createdAt: serverTimestamp(),
  });
}

export async function updateParticipant(
  workspaceId: string,
  projectId: string,
  participantId: string,
  input: ParticipantInput,
): Promise<void> {
  const studentId = normalizeStudentId(input.studentId);
  await assertUniqueStudentId(workspaceId, projectId, studentId, participantId);
  await updateDoc(doc(db, "workspaces", workspaceId, "projects", projectId, "participants", participantId), {
    name: input.name.trim(),
    studentId,
    expectedAmount: input.expectedAmount,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteParticipant(workspaceId: string, projectId: string, participantId: string): Promise<void> {
  await deleteDoc(doc(db, "workspaces", workspaceId, "projects", projectId, "participants", participantId));
}

/**
 * 여러 명을 한 번에 등록합니다.
 * existingStudentIds 와 같은 명단 안의 중복 학번은 건너뜁니다.
 */
export async function bulkAddParticipants(
  workspaceId: string,
  projectId: string,
  rows: ParticipantInput[],
  existingStudentIds: Set<string>,
): Promise<{ added: number; skipped: { studentId: string; reason: string }[] }> {
  const seen = new Set(existingStudentIds);
  const toWrite: ParticipantInput[] = [];
  const skipped: { studentId: string; reason: string }[] = [];

  for (const row of rows) {
    const studentId = normalizeStudentId(row.studentId);
    if (seen.has(studentId)) {
      skipped.push({ studentId, reason: "이미 등록된 학번" });
      continue;
    }
    seen.add(studentId);
    toWrite.push({ ...row, name: row.name.trim(), studentId });
  }

  const BATCH_SIZE = 400;
  for (let start = 0; start < toWrite.length; start += BATCH_SIZE) {
    const batch = writeBatch(db);
    for (const row of toWrite.slice(start, start + BATCH_SIZE)) {
      batch.set(doc(participantsRef(workspaceId, projectId)), {
        name: row.name,
        studentId: row.studentId,
        expectedAmount: row.expectedAmount,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
  }

  return { added: toWrite.length, skipped };
}
