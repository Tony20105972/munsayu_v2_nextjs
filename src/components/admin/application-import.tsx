"use client";

import { useRef, useState } from "react";
import { importApplicationsAction } from "@/lib/actions/admin";
import type { ImportPreview } from "@/server/services/application-import";

/** 상세 명단에서만 쓰는 2단계 가져오기: 미리보기 후 같은 브라우저 파일을 다시 전송한다. */
export function ApplicationImport({ kind, targetId }: { kind: "course" | "event"; targetId: string }) {
  const fileRef = useRef<HTMLInputElement>(null); const [preview, setPreview] = useState<ImportPreview | null>(null); const [message, setMessage] = useState<string | null>(null); const [pending, setPending] = useState(false);
  async function run(mode: "preview" | "commit") { const file = fileRef.current?.files?.[0]; if (!file) { setMessage("파일을 선택해 주세요."); return; } const form = new FormData(); form.set("kind", kind); form.set("targetId", targetId); form.set("file", file); form.set("mode", mode); setPending(true); const result = await importApplicationsAction(form); setPending(false); if (!result.ok) { setMessage(result.message); return; } setPreview(result.data ?? null); setMessage(mode === "commit" ? `${result.data?.valid ?? 0}건을 가져왔습니다. 문자·알림은 발송하지 않았습니다.` : "미리보기를 확인한 뒤 가져오기를 실행하세요."); }
  const templateHref = `/api/admin/applications/import-template?kind=${kind}`;
  return <section className="mt-4 rounded-md border border-line bg-surface p-4"><h3 className="font-bold text-ink">엑셀로 가져오기</h3><p className="mt-1 text-sm text-muted">.xlsx, .csv, HTML 표 .xls (1MB 이하). 파일은 서버에 남기지 않으며 문자·알림을 보내지 않습니다.</p><p className="mt-2"><a href={templateHref} className="font-bold text-brand hover:underline">빈 양식 받기</a></p><div className="mt-3 flex flex-wrap items-center gap-2"><input ref={fileRef} type="file" accept=".xlsx,.csv,.xls" /><button type="button" onClick={() => run("preview")} disabled={pending} className="rounded bg-brand px-3 py-2 text-sm font-bold text-white disabled:opacity-60">{pending ? "읽는 중…" : "미리보기"}</button>{preview ? <button type="button" onClick={() => run("commit")} disabled={pending || preview.valid === 0} className="rounded border border-brand px-3 py-2 text-sm font-bold text-brand disabled:opacity-60">가져오기 실행</button> : null}</div>{preview ? <div className="mt-3 text-sm"><p>전체 {preview.total}줄 · 가져올 수 있음 {preview.valid}건 · 중복 건너뜀 {preview.duplicates}건 · 오류 {preview.invalid}건</p>{preview.issues.length ? <ul className="mt-2 list-disc pl-5">{preview.issues.map((issue) => <li key={`${issue.row}-${issue.kind}`}>{issue.row}줄 · {issue.kind}: {issue.reason}</li>)}</ul> : null}</div> : null}{message ? <p role="status" className="mt-3 text-sm font-bold text-brand">{message}</p> : null}</section>;
}
