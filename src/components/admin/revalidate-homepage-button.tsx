"use client";

import { useState } from "react";
import type { ActionResult } from "@/lib/action-result";

/** 눌러서 공개 화면 전체 재검증을 바로 돌리고, 결과를 알려 준다. */
export function RevalidateHomepageButton({
  action,
}: {
  action: () => Promise<ActionResult>;
}) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(
    null,
  );

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={pending}
        onClick={async () => {
          setPending(true);
          setMessage(null);
          const result = await action();
          setPending(false);
          setMessage(
            result.ok
              ? { tone: "ok", text: "홈페이지에 바로 반영했습니다." }
              : { tone: "error", text: result.message },
          );
        }}
        className="min-h-11 rounded-md bg-brand px-4 py-2 text-base font-bold text-white hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "반영 중…" : "홈페이지 즉시 반영"}
      </button>
      {message ? (
        <p
          role={message.tone === "error" ? "alert" : "status"}
          className={
            message.tone === "error"
              ? "text-sm font-bold text-red-700"
              : "text-sm font-bold text-brand"
          }
        >
          {message.text}
        </p>
      ) : null}
    </div>
  );
}
