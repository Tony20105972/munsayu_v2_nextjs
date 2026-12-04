"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { FACILITY_SLIDE_CAPTIONS, type FacilityPhotoView } from "@/lib/images";

/**
 * 시설안내 캐러셀. 레거시 Bootstrap 캐러셀(`data-bs-interval="4000"`, 다음/이전 버튼,
 * 점 표시기)을 새 라이브러리 없이 재현한다. 2026-12-04 운영 사이트 관찰값(OBSERVED):
 * 4000ms 마다 자동으로 넘어가고, 슬라이드마다 제목·설명이 다르다.
 *
 * 슬라이드는 항상 DOM 에 있다(검색엔진·스크린리더). 보이지 않는 장만 `opacity:0` +
 * `pointer-events:none` 으로 숨기고 `aria-hidden` 을 준다 — 포커스가 숨은 슬라이드로
 * 들어가지 않게 링크 자체가 없어 추가 처리가 필요 없다.
 */
const AUTO_ADVANCE_MS = 4000;
const SWIPE_THRESHOLD_PX = 40;

function ChevronIcon({ direction }: { direction: "prev" | "next" }) {
  const d = direction === "prev" ? "M12.5 4L7 10L12.5 16" : "M7.5 4L13 10L7.5 16";
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={d} />
    </svg>
  );
}

export function FacilityCarousel({
  photos,
  campusLabel,
}: {
  photos: readonly FacilityPhotoView[];
  campusLabel: string;
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const count = photos.length;

  function goTo(next: number) {
    setIndex(((next % count) + count) % count);
  }

  useEffect(() => {
    if (count <= 1 || paused) {
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % count);
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, [count, paused]);

  if (count === 0) {
    return null;
  }

  const active = photos[index];
  const activeHeading = FACILITY_SLIDE_CAPTIONS[active.url]?.heading;

  return (
    <div
      className="mt-6"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div
        role="group"
        aria-roledescription="캐러셀"
        aria-label={`${campusLabel} 시설 사진, ${count}장 중 ${index + 1}번째`}
        tabIndex={0}
        className="relative aspect-4/3 w-full overflow-hidden rounded-lg bg-canvas outline-none focus-visible:ring-3 focus-visible:ring-accent sm:aspect-16/9"
        onTouchStart={(event) => {
          touchStartX.current = event.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(event) => {
          if (touchStartX.current === null) return;
          const endX = event.changedTouches[0]?.clientX ?? touchStartX.current;
          const delta = endX - touchStartX.current;
          touchStartX.current = null;
          if (Math.abs(delta) < SWIPE_THRESHOLD_PX) return;
          if (delta < 0) {
            goTo(index + 1);
          } else {
            goTo(index - 1);
          }
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") {
            event.preventDefault();
            goTo(index + 1);
          } else if (event.key === "ArrowLeft") {
            event.preventDefault();
            goTo(index - 1);
          }
        }}
      >
        {photos.map((photo, photoIndex) => (
          <div
            key={photo.id}
            aria-hidden={photoIndex !== index}
            className="facility-carousel-slide absolute inset-0"
            style={{
              opacity: photoIndex === index ? 1 : 0,
              pointerEvents: photoIndex === index ? "auto" : "none",
            }}
          >
            <Image
              src={photo.url}
              alt=""
              fill
              sizes="(min-width: 768px) 48rem, 100vw"
              priority={photoIndex === 0}
              className="object-cover"
            />
          </div>
        ))}

        {count > 1 ? (
          <>
            <button
              type="button"
              aria-label="이전 사진"
              onClick={() => goTo(index - 1)}
              className="u-icon-btn u-icon-btn--prev u-tap-target absolute left-3 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-white"
            >
              <ChevronIcon direction="prev" />
            </button>
            <button
              type="button"
              aria-label="다음 사진"
              onClick={() => goTo(index + 1)}
              className="u-icon-btn u-icon-btn--next u-tap-target absolute right-3 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-white"
            >
              <ChevronIcon direction="next" />
            </button>

            <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1">
              {photos.map((photo, dotIndex) => (
                <button
                  key={`dot-${photo.id}`}
                  type="button"
                  aria-label={`${dotIndex + 1}번째 사진 보기`}
                  aria-current={dotIndex === index}
                  onClick={() => goTo(dotIndex)}
                  className="u-tap-target group inline-flex items-center justify-center"
                >
                  <span
                    aria-hidden="true"
                    className={
                      dotIndex === index
                        ? "facility-carousel-dot size-2.5 scale-110 rounded-full bg-accent"
                        : "facility-carousel-dot size-2.5 rounded-full bg-white/70 group-hover:bg-white group-focus-visible:bg-white"
                    }
                  />
                </button>
              ))}
            </div>
          </>
        ) : null}
      </div>

      <div className="mt-4">
        {activeHeading ? (
          <h3 className="text-lg font-bold text-ink">{activeHeading}</h3>
        ) : null}
        <p className="mt-2 text-sm text-muted">{active.caption}</p>
      </div>
    </div>
  );
}
