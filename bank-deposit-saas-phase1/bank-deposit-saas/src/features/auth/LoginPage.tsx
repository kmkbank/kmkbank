import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { useAuth } from "./AuthProvider";

function getLoginErrorMessage(error: unknown): string {
  const code = (error as { code?: string })?.code;
  switch (code) {
    case "auth/popup-closed-by-user":
      return "로그인 창이 닫혔습니다. 다시 시도해 주세요.";
    case "auth/popup-blocked":
      return "팝업이 차단되었습니다. 브라우저에서 팝업을 허용한 뒤 다시 시도해 주세요.";
    case "auth/network-request-failed":
      return "네트워크 연결을 확인해 주세요.";
    default:
      return "로그인에 실패했습니다. 다시 시도해 주세요.";
  }
}

export default function LoginPage() {
  const { user, loading, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!loading && user) {
    return <Navigate to="/workspaces" replace />;
  }

  async function handleLogin() {
    setSubmitting(true);
    setError(null);
    try {
      await loginWithGoogle();
      navigate("/workspaces", { replace: true });
    } catch (err) {
      console.error(err);
      setError(getLoginErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
        <h1 className="text-2xl font-bold tracking-tight">입금 관리</h1>
        <p className="mt-2 text-sm text-slate-500">
          입금 내역을 블록으로 관리하고, 필요할 때 엑셀로 내려받으세요.
        </p>
        <Button className="mt-8 w-full" onClick={handleLogin} disabled={loading || submitting}>
          {loading ? "확인 중..." : submitting ? "로그인 중..." : "Google로 계속하기"}
        </Button>
        {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
      </div>
    </div>
  );
}
