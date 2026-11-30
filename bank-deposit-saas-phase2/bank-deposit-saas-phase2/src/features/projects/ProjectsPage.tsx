import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { canManageProjects } from "../../domain/permissions";
import { formatWon } from "../../domain/project";
import type { Project, ProjectInput } from "../../types/project";
import { useAuth } from "../auth/AuthProvider";
import { useWorkspace } from "../workspace/workspaceContext";
import { ProjectForm } from "./ProjectForm";
import { createProject, listProjects } from "./projectService";

export default function ProjectsPage() {
  const { workspace } = useWorkspace();
  const { user } = useAuth();
  const canManage = canManageProjects(workspace.role);

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setProjects(await listProjects(workspace.id));
    } catch (err) {
      console.error(err);
      setError("프로젝트 목록을 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  }, [workspace.id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleCreate(input: ProjectInput) {
    if (!user) return;
    await createProject(workspace.id, user.uid, input);
    setShowForm(false);
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">프로젝트</h2>
        {canManage ? (
          <Button onClick={() => setShowForm((v) => !v)}>{showForm ? "닫기" : "새 프로젝트"}</Button>
        ) : null}
      </div>

      {canManage && showForm ? (
        <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <h3 className="mb-4 font-semibold">새 프로젝트 만들기</h3>
          <ProjectForm submitLabel="만들기" onSubmit={handleCreate} onCancel={() => setShowForm(false)} />
        </section>
      ) : null}

      {loading ? (
        <p className="text-sm text-slate-500">불러오는 중...</p>
      ) : error ? (
        <div className="space-y-2">
          <p className="text-sm text-red-600">{error}</p>
          <Button variant="secondary" onClick={() => void load()}>
            다시 시도
          </Button>
        </div>
      ) : projects.length === 0 ? (
        <div className="rounded-xl bg-white p-8 text-center ring-1 ring-slate-200">
          <p className="text-sm text-slate-500">
            {canManage ? "아직 프로젝트가 없습니다. 새 프로젝트를 만들어 보세요." : "아직 프로젝트가 없습니다."}
          </p>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {projects.map((project) => (
            <li key={project.id}>
              <Link
                to={`/workspaces/${workspace.id}/projects/${project.id}`}
                className="block rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200 transition hover:ring-slate-900"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-semibold">{project.name}</h3>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${
                      project.status === "active" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {project.status === "active" ? "진행 중" : "종료"}
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-500">
                  {project.startDate || project.endDate
                    ? `${project.startDate ?? "시작일 미정"} ~ ${project.endDate ?? "종료일 미정"}`
                    : "기간 미정"}
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  목표 {project.targetAmount > 0 ? formatWon(project.targetAmount) : "미설정"}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
