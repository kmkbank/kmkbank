import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Button } from "../../components/ui/Button";
import { Field, textareaClass } from "../../components/ui/Field";
import { Input } from "../../components/ui/Input";
import {
  formatWon,
  normalizeStudentId,
  parseParticipantLines,
  validateParticipantInput,
  type ParseIssue,
} from "../../domain/project";
import type { Participant, ParticipantInput } from "../../types/project";
import {
  addParticipant,
  bulkAddParticipants,
  deleteParticipant,
  DuplicateStudentIdError,
  listParticipants,
  updateParticipant,
} from "./projectService";

type Panel = "none" | "single" | "bulk";
interface Notice {
  type: "ok" | "error";
  text: string;
}

interface Props {
  workspaceId: string;
  projectId: string;
  canManage: boolean;
}

export function ParticipantSection({ workspaceId, projectId, canManage }: Props) {
  const [items, setItems] = useState<Participant[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [panel, setPanel] = useState<Panel>("none");
  const [editing, setEditing] = useState<Participant | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      setItems(await listParticipants(workspaceId, projectId));
    } catch (error) {
      console.error(error);
      setLoadError("납부자 명단을 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  }, [workspaceId, projectId]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (p) => p.name.toLowerCase().includes(q) || p.studentId.toLowerCase().includes(q),
    );
  }, [items, search]);

  const totalExpected = useMemo(() => items.reduce((sum, p) => sum + p.expectedAmount, 0), [items]);

  function openSingle(target: Participant | null) {
    setEditing(target);
    setPanel("single");
    setNotice(null);
  }

  function closePanel() {
    setPanel("none");
    setEditing(null);
  }

  async function handleDone(message: string) {
    closePanel();
    setNotice({ type: "ok", text: message });
    await load();
  }

  async function handleDelete(target: Participant) {
    if (!window.confirm(`${target.name}(${target.studentId}) 납부자를 삭제할까요?`)) return;
    try {
      await deleteParticipant(workspaceId, projectId, target.id);
      setNotice({ type: "ok", text: `${target.name} 납부자를 삭제했습니다.` });
      await load();
    } catch (error) {
      console.error(error);
      setNotice({ type: "error", text: "삭제하지 못했습니다. 권한을 확인해 주세요." });
    }
  }

  return (
    <section className="space-y-4 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold">납부자 명단</h2>
          <p className="mt-1 text-sm text-slate-500">
            {items.length}명 · 납부 예정 합계 {formatWon(totalExpected)}
          </p>
          <p className="text-xs text-slate-400">납부 현황은 입금 내역을 연결하면(Phase 3) 자동으로 표시됩니다.</p>
        </div>
        {canManage ? (
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setPanel(panel === "bulk" ? "none" : "bulk")}>
              여러 명 붙여넣기
            </Button>
            <Button onClick={() => (panel === "single" && !editing ? closePanel() : openSingle(null))}>
              한 명 추가
            </Button>
          </div>
        ) : null}
      </div>

      {notice ? (
        <p className={`text-sm ${notice.type === "ok" ? "text-emerald-600" : "text-red-600"}`}>{notice.text}</p>
      ) : null}

      {canManage && panel === "single" ? (
        <ParticipantForm
          key={editing?.id ?? "new"}
          workspaceId={workspaceId}
          projectId={projectId}
          initial={editing}
          onDone={handleDone}
          onCancel={closePanel}
        />
      ) : null}

      {canManage && panel === "bulk" ? (
        <BulkAddForm
          workspaceId={workspaceId}
          projectId={projectId}
          existingStudentIds={new Set(items.map((p) => p.studentId))}
          onDone={handleDone}
          onCancel={closePanel}
        />
      ) : null}

      <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="이름 또는 학번으로 검색" />

      {loading ? (
        <p className="text-sm text-slate-500">불러오는 중...</p>
      ) : loadError ? (
        <div className="space-y-2">
          <p className="text-sm text-red-600">{loadError}</p>
          <Button variant="secondary" onClick={() => void load()}>
            다시 시도
          </Button>
        </div>
      ) : filtered.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">
          {items.length === 0 ? "등록된 납부자가 없습니다." : "검색 결과가 없습니다."}
        </p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {filtered.map((p) => (
            <li key={p.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="font-medium">{p.name}</p>
                <p className="text-sm text-slate-500">
                  학번 {p.studentId} · 납부 예정 {formatWon(p.expectedAmount)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">입금 연결 전</span>
                {canManage ? (
                  <>
                    <Button variant="secondary" className="px-3 py-1.5" onClick={() => openSingle(p)}>
                      수정
                    </Button>
                    <Button variant="danger" className="px-3 py-1.5" onClick={() => void handleDelete(p)}>
                      삭제
                    </Button>
                  </>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ---------- 한 명 추가 / 수정 ---------- */

interface ParticipantFormProps {
  workspaceId: string;
  projectId: string;
  initial: Participant | null;
  onDone: (message: string) => Promise<void>;
  onCancel: () => void;
}

function ParticipantForm({ workspaceId, projectId, initial, onDone, onCancel }: ParticipantFormProps) {
  const [name, setName] = useState(initial?.name ?? "");
  const [studentId, setStudentId] = useState(initial?.studentId ?? "");
  const [amount, setAmount] = useState(initial ? String(initial.expectedAmount) : "0");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input: ParticipantInput = {
      name: name.trim(),
      studentId: normalizeStudentId(studentId),
      expectedAmount: Number(amount),
    };
    const validation = validateParticipantInput(input);
    if (validation) {
      setError(validation);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      if (initial) {
        await updateParticipant(workspaceId, projectId, initial.id, input);
        await onDone(`${input.name} 정보를 수정했습니다.`);
      } else {
        await addParticipant(workspaceId, projectId, input);
        await onDone(`${input.name} 납부자를 등록했습니다.`);
      }
    } catch (err) {
      console.error(err);
      setError(
        err instanceof DuplicateStudentIdError ? err.message : "저장하지 못했습니다. 다시 시도해 주세요.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-3 rounded-lg bg-slate-50 p-4 sm:grid-cols-2">
      <Field label="이름">
        <Input value={name} maxLength={30} onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field label="학번">
        <Input value={studentId} maxLength={20} onChange={(e) => setStudentId(e.target.value)} placeholder="예: 202424692" />
      </Field>
      <Field label="납부 예정 금액 (원)">
        <Input type="number" min={0} step={1} inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} />
      </Field>
      <div className="flex items-end justify-end gap-2">
        <Button variant="secondary" onClick={onCancel} disabled={saving}>
          취소
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? "저장 중..." : initial ? "수정 저장" : "등록"}
        </Button>
      </div>
      {error ? <p className="text-sm text-red-600 sm:col-span-2">{error}</p> : null}
    </form>
  );
}

/* ---------- 여러 명 붙여넣기 ---------- */

interface BulkAddFormProps {
  workspaceId: string;
  projectId: string;
  existingStudentIds: Set<string>;
  onDone: (message: string) => Promise<void>;
  onCancel: () => void;
}

function BulkAddForm({ workspaceId, projectId, existingStudentIds, onDone, onCancel }: BulkAddFormProps) {
  const [text, setText] = useState("");
  const [defaultAmount, setDefaultAmount] = useState("0");
  const [issues, setIssues] = useState<ParseIssue[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amount = Number(defaultAmount);
    if (!Number.isInteger(amount) || amount < 0) {
      setError("기본 납부 금액은 0원 이상의 정수로 입력해 주세요.");
      return;
    }

    const parsed = parseParticipantLines(text, amount);
    setIssues(parsed.issues);

    if (parsed.rows.length === 0 && parsed.issues.length === 0) {
      setError("등록할 명단을 입력해 주세요.");
      return;
    }
    if (parsed.issues.length > 0) {
      setError(`${parsed.issues.length}개 줄에 문제가 있습니다. 아래 내용을 고친 뒤 다시 등록해 주세요.`);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const result = await bulkAddParticipants(
        workspaceId,
        projectId,
        parsed.rows.map((row) => row.input),
        existingStudentIds,
      );
      const skippedText =
        result.skipped.length > 0
          ? ` 중복 ${result.skipped.length}명(${result.skipped.map((s) => s.studentId).join(", ")})은 건너뛰었습니다.`
          : "";
      await onDone(`${result.added}명을 등록했습니다.${skippedText}`);
    } catch (err) {
      console.error(err);
      setError("등록하지 못했습니다. 권한과 네트워크를 확인해 주세요.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 rounded-lg bg-slate-50 p-4">
      <Field label="명단 붙여넣기" hint="한 줄에 한 명: 이름,학번,금액 (금액은 생략 가능, 쉼표 또는 탭으로 구분)">
        <textarea
          className={textareaClass}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setIssues([]);
          }}
          placeholder={"홍길동,202424692,50000\n김철수,202424693"}
        />
      </Field>
      <Field label="금액을 생략한 사람의 납부 예정 금액 (원)">
        <Input type="number" min={0} step={1} inputMode="numeric" value={defaultAmount} onChange={(e) => setDefaultAmount(e.target.value)} />
      </Field>

      {issues.length > 0 ? (
        <ul className="space-y-1 text-sm text-red-600">
          {issues.map((issue) => (
            <li key={`${issue.lineNumber}-${issue.message}`}>
              {issue.lineNumber}번째 줄: {issue.message}
            </li>
          ))}
        </ul>
      ) : null}

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel} disabled={saving}>
          취소
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? "등록 중..." : "명단 등록"}
        </Button>
      </div>
    </form>
  );
}
