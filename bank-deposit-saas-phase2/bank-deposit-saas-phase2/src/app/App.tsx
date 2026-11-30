import { Link, Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "../components/layout/AppLayout";
import LoginPage from "../features/auth/LoginPage";
import MembersPage from "../features/members/MembersPage";
import ProjectDetailPage from "../features/projects/ProjectDetailPage";
import ProjectsPage from "../features/projects/ProjectsPage";
import OverviewPage from "../features/workspace/OverviewPage";
import WorkspaceLayout from "../features/workspace/WorkspaceLayout";
import WorkspaceListPage from "../features/workspace/WorkspaceListPage";
import ProtectedRoute from "./ProtectedRoute";

function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50">
      <p className="text-slate-600">페이지를 찾을 수 없습니다.</p>
      <Link to="/workspaces" className="text-sm font-medium underline">
        워크스페이스로 이동
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/workspaces" replace />} />
        <Route path="/workspaces" element={<WorkspaceListPage />} />
        <Route path="/workspaces/:workspaceId" element={<WorkspaceLayout />}>
          <Route index element={<OverviewPage />} />
          <Route path="projects" element={<ProjectsPage />} />
          <Route path="projects/:projectId" element={<ProjectDetailPage />} />
          <Route path="members" element={<MembersPage />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
