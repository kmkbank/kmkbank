import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { canManageProjects } from "../../domain/permissions";
import { formatWon } from "../../domain/project";
import type { Project, ProjectInput } from "../../types/project";
import { useWorkspace } from "../workspace/workspaceContext";
import { ParticipantSection } from "./ParticipantSection";
import { ProjectForm } from "./ProjectForm";
import { getProject, updateProject } from "./projectService";

type LoadState = "loading" | "ready" | "notfound" | "error";

export default function ProjectDetailPage() {
  const { projectId = "" } = useParams();
  const { workspace } = useWorkspace();
  const canManage = canManageProjects(workspace.role);

  const [state, setState] = useState<LoadState>("loading");
  const [project, setProject] = useState<Project | null>(null);
  const [editing, setEditing] = useState(false);

  const load = useCallback(async () => {
    setState("loading");
    try {
      const found = await getProject(workspace.id, projectId);
      if (!found) {
        setState("notfound");
        return;
      }
      setProject(found);
      setState("ready");
    } catch (err) {
      console.error(err);
      setState("error");
    }
  }, [workspace.id, projectId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleUpdate(input: ProjectInput) {
    await updateProject(workspace.id, projectId, input);
    setEditing(false);
    await load();
  }

  if (state === "loading") return <p className="text-sm text-slate-500">불러오는 중...</p>;

  if (state === "notfound" || !project) {
    return (
      <div className="rounded-xl bg-white p-8 text-center ring-1 ring-slate-200">
        <p className="text-sm text-slate-600">프로젝트를 찾을 수 없습니다.</p>
        <Link to={`/workspaces/${workspace.id}/projects`} className="mt-4 inline-block text-sm font-medium underline">
          프로젝트 목록으로
        </Link>
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="rounded-xl bg-white p-8 text-center ring-1 ring-red-200">
        <p className="text-sm text-red-600">정보를 불러오지 못했습니다.</p>
        <Button variant="secondary" className="mt-4" onClick={() => void load()}>
          다시 시도
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link to={`/workspaces/${workspace.id}/projects`} className="text-sm text-slate-500 hover:text-slate-900">
        ← 프로젝트 목록
      </Link>

      <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{project.name}</h1>
            <p className="mt-1 text-sm text-slate-500">{project.status === "active" ? "진행 중" : "종료"}</p>
          </div>
          {canManage && !editing ? (
            <Button variant="secondary" onClick={() => setEditing(true)}>
              정보 수정
            </Button>
          ) : null}
        </div>

        {editing ? (
          <div className="mt-6">
            <ProjectForm
              initial={{
                name: project.name,
                description: project.description,
                startDate: project.startDate ?? "",
                endDate: project.endDate ?? "",
                targetAmount: project.targetAmount,
              }}
              submitLabel="수정 저장"
              onSubmit={handleUpdate}
              onCancel={() => setEditing(false)}
            />
          </div>
        ) : (
          <dl className="mt-6 grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-slate-400">기간</dt>
              <dd className="text-sm">
                {project.startDate ?? "미정"} ~ {project.endDate ?? "미정"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">목표 금액</dt>
              <dd className="text-sm">{project.targetAmount > 0 ? formatWon(project.targetAmount) : "미설정"}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-slate-400">설명</dt>
              <dd className="whitespace-pre-line text-sm">{project.description || "설명이 없습니다."}</dd>
            </div>
          </dl>
        )}
      </section>

      <ParticipantSection workspaceId={workspace.id} projectId={projectId} canManage={canManage} />
    </div>
  );
}
