"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type MouseEvent, type TouchEvent } from "react";
import { DEFAULT_HOME_BANNERS, type HomeBannerView } from "@/lib/images";

/**
 * 홈 히어로 배너. (PG-001, AD-015)
 *
 * 문구·버튼 주소의 출발점은 docs/evidence/dom/phase1-home.yml 관찰값이고, 지금은
 * 관리자가 「이미지 관리 → 메인 배너」에서 슬라이드마다 사진·제목·설명·버튼을 고친다.
 * 배너를 하나도 만들지 않았거나 DB 를 읽지 못하면 `DEFAULT_HOME_BANNERS`(Phase 3 문구
 * 그대로)로 그린다. 화면이 멈추는 일은 없다.
 *
 * 슬라이드는 한 칸(grid 1/1)에 겹쳐 두고 보이는 한 장만 바꾼다. 6초마다 자동으로 넘어가고,
 * 배너 클릭(버튼 제외)·좌우 화살표·점·밀어넘기기로도 넘길 수 있다.
 * 움직임을 줄이도록 설정한 환경에서는 자동으로 넘어가지 않는다.
 *
 * 보조기기에는 **첫 슬라이드만** 읽힌다. 자동으로 돌아가는 같은 성격의 홍보 문구를
 * 여러 번 읽어 주면 오히려 방해가 되기 때문이다. 꼭 전달할 안내는 첫 슬라이드에
 * 넣어야 한다. // ASM-092
 */

/** 슬라이드 한 장이 자동으로 보이는 시간(ms). */
const SLIDE_MS = 6000;

function SlideButtons({ banner }: { banner: HomeBannerView }) {
  const primary = banner.primaryLabel && banner.primaryHref;
  const secondary = banner.secondaryLabel && banner.secondaryHref;

  if (!primary && !secondary) return null;

  return (
    <div className="mt-9 flex flex-wrap gap-3">
      {primary ? (
        <Link
          href={banner.primaryHref}
          className="u-btn u-tap-target rounded-md bg-accent px-6 py-3 text-sm font-bold text-ink hover:bg-accent-soft focus-visible:bg-accent-soft"
        >
          {banner.primaryLabel}
        </Link>
      ) : null}
      {secondary ? (
        <Link
          href={banner.secondaryHref}
          className="u-btn u-tap-target rounded-md border border-white/60 px-6 py-3 text-sm font-bold text-white hover:bg-white/10 focus-visible:bg-white/10"
        >
          {banner.secondaryLabel}
        </Link>
      ) : null}
    </div>
  );
}

/** 제목은 관리자가 넣은 줄바꿈을 지키고, 각 줄 안에서만 길이를 고르게 나눈다. */
function HeadlineText({ value }: { value: string }) {
  return (
    <>
      {value.split("\n").map((line, index) => (
        <span key={`${index}-${line}`} className="block text-balance">
          {line}
        </span>
      ))}
    </>
  );
}

export function HomeHero({
  banners = DEFAULT_HOME_BANNERS,
}: {
  banners?: readonly HomeBannerView[];
}) {
  const slides = banners.length > 0 ? banners : DEFAULT_HOME_BANNERS;
  const count = slides.length;
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);
  const active = current % count;

  function move(step: number) {
    setCurrent((index) => (index + step + count) % count);
  }

  useEffect(() => {
    if (count < 2 || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setTimeout(() => setCurrent((active + 1) % count), SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [active, count, paused]);

  function handleClick(event: MouseEvent) {
    if (count < 2 || (event.target as HTMLElement).closest("a, button")) return;
    move(1);
  }

  function handleTouchEnd(event: TouchEvent) {
    const start = touchX.current;
    touchX.current = null;
    if (start === null || count < 2) return;
    const distance = event.changedTouches[0].clientX - start;
    if (Math.abs(distance) > 50) move(distance < 0 ? 1 : -1);
  }

  return (
    <section
      aria-roledescription="carousel"
      aria-label="메인 배너"
      className={`relative isolate overflow-hidden bg-banner-start text-white ${count > 1 ? "cursor-pointer" : ""}`}
      onClick={handleClick}
      onPointerEnter={(event) => event.pointerType === "mouse" && setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={(event) => {
        touchX.current = event.touches[0].clientX;
      }}
      onTouchEnd={handleTouchEnd}
    >
      <div className="grid">
        {slides.map((banner, index) => {
          return (
            <div
              key={banner.id}
              aria-hidden={index !== active}
              className={`relative col-start-1 row-start-1 transition-[opacity,visibility] duration-500 ${index === active ? "visible opacity-100" : "invisible opacity-0"}`}
            >
              {/*
                CSS 배경 대신 `next/image` 를 쓴다. 배경은 화면 크기에 맞춰 줄여 주지
                않아 휴대폰도 원본을 그대로 받는다. 첫 장에만 `priority` 를 주어
                LCP 를 앞당기고, 나머지 두 장은 느긋하게 받는다. (Phase 6 성능)
                사진 위에 75~90% 덮개가 깔리므로 품질을 낮춰도 티가 나지 않는다.
              */}
              {banner.backgroundUrl ? (
                <Image
                  src={banner.backgroundUrl}
                  alt=""
                  aria-hidden="true"
                  fill
                  priority={index === 0}
                  loading={index === 0 ? undefined : "lazy"}
                  sizes="100vw"
                  quality={55}
                  className="object-cover object-center"
                />
              ) : null}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-linear-to-br from-banner-start/90 to-banner-end/75"
              />

              <div className="relative mx-auto max-w-6xl px-4 py-20 sm:py-28">
                {banner.eyebrow ? (
                  <p className="text-xs font-bold tracking-[0.35em] text-accent-soft">
                    {banner.eyebrow}
                  </p>
                ) : null}

                {/*
                  레거시는 제목을 h2로 썼지만 홈에 h1이 없어 접근성 기준에 맞춰 h1으로
                  올렸다. 둘째 장부터는 같은 제목이 겹치지 않도록 제목 태그를 쓰지 않는다. // ASM-046
                */}
                {index === 0 ? (
                  <h1 className="mt-6 max-w-3xl text-3xl font-bold leading-snug tracking-tight sm:text-5xl">
                    <HeadlineText value={banner.headline} />
                  </h1>
                ) : (
                  <p className="mt-6 max-w-3xl text-3xl font-bold leading-snug tracking-tight sm:text-5xl">
                    <HeadlineText value={banner.headline} />
                  </p>
                )}

                {banner.body ? (
                  <p className="mt-6 max-w-[65ch] text-pretty text-sm leading-relaxed text-white/85 sm:text-base">
                    {banner.body.replace(/\s*\n\s*/g, " ")}
                  </p>
                ) : null}

                <SlideButtons banner={banner} />
              </div>
            </div>
          );
        })}
      </div>

      {count > 1 ? (
        <div className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-1">
          <button
            type="button"
            aria-label="이전 배너"
            className="u-icon-btn u-icon-btn--prev u-tap-target rounded-full text-xl"
            onClick={() => move(-1)}
          >
            <span aria-hidden="true">‹</span>
          </button>
          {slides.map((banner, index) => (
            <button
              key={banner.id}
              type="button"
              aria-label={`${index + 1}번째 배너 보기`}
              aria-current={index === active}
              className="u-tap-target flex items-center justify-center"
              onClick={() => setCurrent(index)}
            >
              <span
                className={`h-2.5 w-2.5 rounded-full ${index === active ? "bg-accent" : "bg-white/50"}`}
              />
            </button>
          ))}
          <button
            type="button"
            aria-label="다음 배너"
            className="u-icon-btn u-icon-btn--next u-tap-target rounded-full text-xl"
            onClick={() => move(1)}
          >
            <span aria-hidden="true">›</span>
          </button>
        </div>
      ) : null}
    </section>
  );
}

const QUICK_LINKS = [
  { label: "설명회 알림 신청", href: "/sub/Presentation" },
  { label: "수강 상담", href: "/sub/schedule.n" },
  { label: "강사진·교육 철학", href: "/sub/abouttch1" },
  { label: "오시는 길", href: "/sub/Location" },
] as const;

/** 히어로 아래 바로가기 카드 4개 (phase1-home.yml 관찰 순서 그대로). */
export function HomeQuickLinks() {
  return (
    <section aria-label="바로가기" className="bg-surface">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-px overflow-hidden rounded-xl bg-line sm:grid-cols-4">
        {QUICK_LINKS.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className="u-btn u-tap-target bg-surface px-4 py-8 text-center text-sm font-bold text-ink hover:bg-canvas focus-visible:bg-canvas"
          >
            {item.label}
          </Link>
        ))}
      </div>
    </section>
  );
}
