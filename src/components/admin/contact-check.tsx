"use client";

import { useId } from "react";
import { AdminInlineForm } from "@/components/admin/forms";
import type { ActionResult } from "@/lib/action-result";

/**
 * 신청·예약·상담·강사지원·알림신청 목록에서 공통으로 쓰는 「연락 체크·메모」
 * (관리자 업무 감사 [승인] A항). 체크와 메모는 같은 저장 버튼으로 함께 저장한다 —
 * 체크만 했는데 메모를 안 눌러 저장이 안 되는 실수를 막는다.
 */
export function ContactCheckForm({
  action,
  hiddenFields,
  contacted,
  note,
}: {
  action: (formData: FormData) => Promise<ActionResult<unknown>>;
  hiddenFields: Record<string, string>;
  contacted: boolean;
  note: string | null;
}) {
  const checkboxId = useId();
  const noteId = useId();

  return (
    <AdminInlineForm action={action} submitLabel="저장">
      {Object.entries(hiddenFields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <label htmlFor={checkboxId} className="flex items-center gap-1 whitespace-nowrap">
        <input
          id={checkboxId}
          type="checkbox"
          name="contacted"
          value="true"
          defaultChecked={contacted}
          className="size-4 accent-brand"
        />
        <span className="text-xs font-bold text-ink">연락함</span>
      </label>
      <label htmlFor={noteId} className="sr-only">
        연락 메모
      </label>
      <input
        id={noteId}
        type="text"
        name="note"
        defaultValue={note ?? ""}
        maxLength={200}
        placeholder="메모 한 줄"
        className="w-32 rounded-md border border-line bg-surface px-1.5 py-1 text-xs text-ink"
      />
    </AdminInlineForm>
  );
}
