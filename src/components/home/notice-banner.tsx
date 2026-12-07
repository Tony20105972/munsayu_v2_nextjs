import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { loadHomeNotices } from "@/lib/data/public-content";

/**
 * 홈 공지사항 배너. 관리자가 올린 공지 중 고정 글을 먼저, 그 다음 최신 글을 보여 준다.
 * 공지가 없으면 아무것도 그리지 않는다. DB 를 기다리는 동안 홈의 다른 영역을 막지
 * 않도록 자체 Suspense 경계를 둔다.
 */
async function NoticeBannerContent() {
  await connection();
  const notices = await loadHomeNotices();
  if (notices.length === 0) return null;

  return (
    <section className="bg-banner-start text-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:gap-5">
        <span className="shrink-0 text-xs font-bold text-accent-soft sm:text-sm">
          공지사항
        </span>
        <ul className="flex min-w-0 flex-col sm:flex-1 sm:flex-row sm:items-center sm:gap-6 sm:overflow-hidden">
          {notices.map((notice) => (
            <li key={notice.id} className="min-w-0 sm:shrink-0">
              <Link
                href={`/notice/${notice.id}`}
                className="u-link u-tap-target flex min-h-11 items-center gap-2 text-sm text-white/90 hover:text-white focus-visible:text-white"
              >
                {notice.isPinned ? (
                  <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-white">
                    공지
                  </span>
                ) : null}
                <span className="truncate">{notice.title}</span>
              </Link>
            </li>
          ))}
        </ul>
        <Link
          href="/notice"
          className="u-link u-tap-target flex min-h-11 shrink-0 items-center self-start text-sm font-bold text-white/90 hover:text-white focus-visible:text-white sm:self-center"
        >
          더보기
        </Link>
      </div>
    </section>
  );
}

export function HomeNoticeBanner() {
  return (
    <Suspense fallback={null}>
      <NoticeBannerContent />
    </Suspense>
  );
}
