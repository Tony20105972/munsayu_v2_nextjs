"use client";

import Image from "next/image";
import { useCallback, useId, useState } from "react";
import { ModalDialog } from "@/components/ui/modal-dialog";

export function MediaPreview({ src, alt, filename, width, height, thumbnailWidth, thumbnailHeight, className }: {
  src: string;
  alt: string;
  filename: string;
  width: number;
  height: number;
  thumbnailWidth: number;
  thumbnailHeight: number;
  className: string;
}) {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const close = useCallback(() => setOpen(false), []);

  return <>
    <button type="button" onClick={() => setOpen(true)} aria-label={`${filename} 원본 보기`} className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
      <Image src={src} alt={alt} width={thumbnailWidth} height={thumbnailHeight} className={className} />
    </button>
    <ModalDialog open={open} onClose={close} titleId={titleId} panelClassName="max-w-5xl">
      <div className="flex max-h-[calc(100dvh-4rem)] flex-col p-4 sm:p-6">
        <h2 id={titleId} className="break-all pr-12 text-base font-bold text-ink">{filename}</h2>
        <p className="mt-1 text-sm text-muted">원본 크기: {width} × {height}px</p>
        <div className="relative mt-4 h-[65dvh] w-full">
          <Image src={src} alt={alt} fill unoptimized sizes="100vw" className="object-contain" />
        </div>
      </div>
    </ModalDialog>
  </>;
}
