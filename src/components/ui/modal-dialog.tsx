"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

type ModalDialogProps = {
  open: boolean;
  onClose: () => void;
  /** 제목 요소의 id. `aria-labelledby`로 연결한다. */
  titleId: string;
  /** 공개 화면: 모바일은 화면을 꽉 채운 시트로 표시한다. */
  mobileSheet?: boolean;
  panelClassName?: string;
  children: ReactNode;
};

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

/**
 * 수강 예약·설명회 예약 모달의 공통 틀.
 * 열리면 안쪽으로 포커스를 가두고, Escape로 닫고, 닫으면 열기 전 요소로 포커스를 돌려준다.
 * (Phase 3 Gate 접근성 — 대화상자 키보드 이동)
 */
export function ModalDialog({
  open,
  onClose,
  titleId,
  mobileSheet = false,
  panelClassName,
  children,
}: ModalDialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const [mounted, setMounted] = useState(false);

  // `document.body`가 없는 서버 렌더에서는 포털을 못 그린다. 서버·첫 클라이언트 렌더를
  // null로 맞춰 하이드레이션 불일치를 피하고, 마운트 뒤에만 포털로 전환한다.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  const focusFirstElement = useCallback(() => {
    const panel = panelRef.current;
    if (!panel) {
      return;
    }

    const focusable = panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
    const first = focusable.item(0);
    if (first) {
      first.focus();
    } else {
      panel.focus();
    }
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }

    previouslyFocusedRef.current = document.activeElement as HTMLElement | null;
    focusFirstElement();

    const { body } = document;
    const previousOverflow = body.style.overflow;
    body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== "Tab") {
        return;
      }

      const panel = panelRef.current;
      if (!panel) {
        return;
      }

      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter((element) => element.offsetParent !== null);

      if (focusable.length === 0) {
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      body.style.overflow = previousOverflow;
      previouslyFocusedRef.current?.focus();
    };
  }, [focusFirstElement, onClose, open]);

  if (!open || !mounted) {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center bg-black/60 sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`${mobileSheet
          ? "relative flex h-[100dvh] w-full flex-col overflow-hidden bg-surface shadow-xl sm:h-auto sm:max-h-[calc(100dvh-2rem)] sm:max-w-xl sm:rounded-xl"
          : "relative my-8 w-full max-w-xl rounded-xl bg-surface shadow-xl"} ${panelClassName ?? ""}`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="닫기"
          className="absolute top-3 right-3 z-10 flex size-11 items-center justify-center rounded-md text-2xl leading-none text-muted transition-colors hover:bg-canvas focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <span aria-hidden="true">×</span>
        </button>
        {children}
      </div>
    </div>,
    document.body,
  );
}
