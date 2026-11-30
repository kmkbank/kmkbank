import { useState, type FormEvent } from "react";
import { Button } from "../../components/ui/Button";
import { Field, textareaClass } from "../../components/ui/Field";
import { Input } from "../../components/ui/Input";
import { PROJECT_DESCRIPTION_MAX, PROJECT_NAME_MAX, validateProjectInput } from "../../domain/project";
import type { ProjectInput } from "../../types/project";

interface Props {
  initial?: ProjectInput;
  submitLabel: string;
  onSubmit: (input: ProjectInput) => Promise<void>;
  onCancel?: () => void;
}

const EMPTY: ProjectInput = { name: "", description: "", startDate: "", endDate: "", targetAmount: 0 };

export function ProjectForm({ initial, submitLabel, onSubmit, onCancel }: Props) {
  const [form, setForm] = useState<ProjectInput>(initial ?? EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function update<K extends keyof ProjectInput>(key: K, value: ProjectInput[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized: ProjectInput = {
      ...form,
      name: form.name.trim(),
      description: form.description.trim(),
    };
    const validation = validateProjectInput(normalized);
    if (validation) {
      setError(validation);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSubmit(normalized);
    } catch (err) {
      console.error(err);
      setError("저장하지 못했습니다. 권한과 입력값을 확인해 주세요.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Field label="프로젝트 이름">
        <Input
          value={form.name}
          maxLength={PROJECT_NAME_MAX}
          onChange={(e) => update("name", e.target.value)}
          placeholder="예: 2027년 학생회비"
        />
      </Field>

      <Field label="설명" hint={`${form.description.length}/${PROJECT_DESCRIPTION_MAX}자`}>
        <textarea
          className={textareaClass}
          value={form.description}
          maxLength={PROJECT_DESCRIPTION_MAX}
          onChange={(e) => update("description", e.target.value)}
          placeholder="납부 목적이나 안내 사항을 적어 주세요"
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="시작일">
          <Input type="date" value={form.startDate} onChange={(e) => update("startDate", e.target.value)} />
        </Field>
        <Field label="종료일">
          <Input type="date" value={form.endDate} onChange={(e) => update("endDate", e.target.value)} />
        </Field>
      </div>

      <Field label="목표 금액 (원)">
        <Input
          type="number"
          min={0}
          step={1}
          inputMode="numeric"
          value={form.targetAmount}
          onChange={(e) => update("targetAmount", Number(e.target.value))}
        />
      </Field>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="flex justify-end gap-2">
        {onCancel ? (
          <Button variant="secondary" onClick={onCancel} disabled={saving}>
            취소
          </Button>
        ) : null}
        <Button type="submit" disabled={saving}>
          {saving ? "저장 중..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}
