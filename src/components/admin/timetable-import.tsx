/** 임시: 시간표 엑셀 가져오기 — 정식 시간표 관리가 생기면 지운다 */
"use client";

import { useRef, useState } from "react";
import { importTimetableAction } from "@/lib/actions/admin";
import type { TimetableImportPreview } from "@/server/services/timetable-import";

export function TimetableImport() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<TimetableImportPreview | null>(null);
  const [hideIds, setHideIds] = useState<string[]>([]);
  const [addTeams, setAddTeams] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  async function previewFile() {
    const file = fileRef.current?.files?.[0];
    if (!file) {
      setMessage("파일을 선택해 주세요.");
      return;
    }
    const form = new FormData();
    form.set("file", file);
    form.set("mode", "preview");
    setPending(true);
    const result = await importTimetableAction(form);
    setPending(false);
    if (!result.ok) {
      setMessage(result.message);
      return;
    }
    if ("rows" in result.data) {
      setPreview(result.data);
      setHideIds(result.data.hides.map((item) => item.courseId));
      setMessage(
        result.data.issues.length
          ? "오류를 고친 뒤 다시 미리보기를 눌러 주세요."
          : "미리보기를 확인한 뒤 적용하세요.",
      );
    }
  }
  async function commit() {
    const file = fileRef.current?.files?.[0];
    if (!file || !preview) return;
    if (
      !confirm(
        `강좌 ${preview.additions.length}개 추가, ${preview.changes.length}개 변경, ${hideIds.length}개 숨김. 적용할까요?`,
      )
    )
      return;
    const form = new FormData();
    form.set("file", file);
    form.set("mode", "commit");
    form.set("addTeams", String(addTeams));
    hideIds.forEach((id) => form.append("hideCourseId", id));
    setPending(true);
    const result = await importTimetableAction(form);
    setPending(false);
    if (!result.ok) {
      setMessage(result.message);
      return;
    }
    if ("added" in result.data) {
      setMessage(
        `강좌 ${result.data.added}개 추가, ${result.data.changed}개 변경, ${result.data.hidden}개 숨김${result.data.teamAdded ? `, 팀 소속 ${result.data.teamAdded}건 추가` : ""}을 마쳤습니다.`,
      );
      setPreview(null);
    }
  }
  return (
    <section className="space-y-5 rounded-md border border-line bg-surface p-4">
      <div>
        <h2 className="font-bold text-ink">엑셀로 한 번에 바꾸기 (임시)</h2>
        <p className="mt-1 text-sm text-muted">
          대치점·분당점·동탄점 시트만 읽습니다. 파일은 서버에 남기지 않습니다.
        </p>
        <a
          href="/api/admin/timetable-import/backup"
          className="mt-3 inline-block font-bold text-brand hover:underline"
        >
          지금 시간표 엑셀로 받기
        </a>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input ref={fileRef} type="file" accept=".xlsx" />
        <button
          type="button"
          onClick={previewFile}
          disabled={pending}
          className="rounded bg-brand px-3 py-2 text-sm font-bold text-white disabled:opacity-60"
        >
          {pending ? "읽는 중…" : "미리보기"}
        </button>
      </div>
      {preview ? (
        <div className="space-y-4 text-sm">
          <p>
            읽은 수업 {preview.rows.length}줄 · 새로 추가 {preview.additions.length}개 ·
            바뀜 {preview.changes.length}개 · 그대로 {preview.unchanged.length}개 · 숨김
            후보 {preview.hides.length}개
          </p>
          {preview.issues.length ? (
            <div className="rounded border border-red-300 bg-red-50 p-3 text-red-900">
              <p className="font-bold">고쳐야 할 내용</p>
              <ul className="mt-1 list-disc pl-5">
                {preview.issues.map((issue, index) => (
                  <li key={`${issue.sheet}-${issue.row}-${index}`}>
                    {issue.sheet || "파일"}
                    {issue.row ? ` ${issue.row}줄` : ""}: {issue.reason}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <PreviewList
            title="새로 추가"
            rows={preview.additions.map(
              (row) => `${row.campusName} · ${row.title} · ${row.day} ${row.startTime}`,
            )}
          />
          <PreviewList
            title="바뀜"
            rows={preview.changes.map(
              (row) =>
                `${row.campusName} · ${row.title} (${row.changedFields.join(", ")})`,
            )}
          />
          <PreviewList
            title="그대로"
            rows={preview.unchanged.map(
              (row) => `${row.campusName} · ${row.title} · ${row.day} ${row.startTime}`,
            )}
          />
          <div>
            <p className="font-bold text-ink">엑셀에 없는 공개 강좌</p>
            <p className="text-muted">
              선택한 강좌는 지우지 않고 임시저장으로 숨깁니다.
            </p>
            {preview.hides.map((item) => (
              <label key={item.courseId} className="mt-1 flex gap-2">
                <input
                  type="checkbox"
                  checked={hideIds.includes(item.courseId)}
                  onChange={(event) =>
                    setHideIds((ids) =>
                      event.target.checked
                        ? [...ids, item.courseId]
                        : ids.filter((id) => id !== item.courseId),
                    )
                  }
                />
                {item.campusName} · {item.title} · {item.scheduleText ?? "시간 미입력"}
              </label>
            ))}
          </div>
          <div>
            <p className="font-bold text-ink">강사진 연결</p>
            {preview.instructors.length ? (
              <ul className="list-disc pl-5">
                {preview.instructors.map((item) => (
                  <li key={item.name}>
                    {item.name}: {item.connected ? "사진 연결됨" : "강사진에 없는 이름"}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted">담당 강사가 입력된 수업이 없습니다.</p>
            )}
          </div>
          <label className="flex gap-2">
            <input
              type="checkbox"
              checked={addTeams}
              onChange={(event) => setAddTeams(event.target.checked)}
            />
            강사진 팀 소속도 맞추기
          </label>
          {addTeams && (
            <PreviewList
              title="추가될 팀 소속"
              rows={preview.teamAdds.map(
                (item) => `${item.instructorName} → ${item.teamName}`,
              )}
            />
          )}
          <button
            type="button"
            onClick={commit}
            disabled={pending || preview.issues.length > 0}
            className="rounded bg-brand px-4 py-2 font-bold text-white disabled:opacity-60"
          >
            {pending ? "적용 중…" : "적용"}
          </button>
        </div>
      ) : null}
      {message ? (
        <p role="status" className="text-sm font-bold text-brand">
          {message}
        </p>
      ) : null}
    </section>
  );
}

function PreviewList({ title, rows }: { title: string; rows: string[] }) {
  return (
    <div>
      <p className="font-bold text-ink">
        {title} ({rows.length})
      </p>
      {rows.length ? (
        <ul className="list-disc pl-5">
          {rows.map((row, index) => (
            <li key={`${row}-${index}`}>{row}</li>
          ))}
        </ul>
      ) : (
        <p className="text-muted">없음</p>
      )}
    </div>
  );
}
