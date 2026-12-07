"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ActionResult } from "@/lib/action-result";

type Item = { id: string; label: string; detail?: string };

/** 외부 패키지 없이 키보드 ▲▼와 HTML drag-and-drop을 함께 제공한다. */
export function SortableOrderList({ items, action }: { items: readonly Item[]; action: (formData: FormData) => Promise<ActionResult> }) {
  const router = useRouter();
  const [rows, setRows] = useState([...items]);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  function move(from: number, to: number) { if (to < 0 || to >= rows.length) return; setRows((old) => { const next = [...old]; const [row] = next.splice(from, 1); next.splice(to, 0, row); return next; }); }
  async function save() { const data = new FormData(); data.set("orderIds", JSON.stringify(rows.map((row) => row.id))); setPending(true); const result = await action(data); setPending(false); setMessage(result.ok ? "순서를 저장했습니다." : result.message); if (result.ok) router.refresh(); }
  return <div className="space-y-2"><ol className="space-y-1">{rows.map((row, index) => <li key={row.id} draggable onDragStart={(event) => event.dataTransfer.setData("text/plain", String(index))} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); const from = Number(event.dataTransfer.getData("text/plain")); if (Number.isInteger(from)) move(from, index); }} className="flex items-center gap-2 rounded-md border border-line bg-canvas px-3 py-2"><span aria-hidden className="cursor-grab text-muted">⠿</span><span className="min-w-0 flex-1 text-sm font-bold text-ink">{row.label}{row.detail ? <span className="ml-2 font-normal text-muted">{row.detail}</span> : null}</span><button type="button" aria-label={`${row.label} 위로`} onClick={() => move(index, index - 1)} disabled={index === 0} className="rounded border px-2 py-1 text-xs disabled:opacity-40">▲</button><button type="button" aria-label={`${row.label} 아래로`} onClick={() => move(index, index + 1)} disabled={index === rows.length - 1} className="rounded border px-2 py-1 text-xs disabled:opacity-40">▼</button></li>)}</ol><button type="button" onClick={save} disabled={pending} className="rounded-md bg-brand px-3 py-2 text-sm font-bold text-white disabled:opacity-60">{pending ? "저장 중…" : "순서 저장"}</button>{message ? <p role="status" className="text-sm font-bold text-brand">{message}</p> : null}</div>;
}
