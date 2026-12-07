"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const groups = [
  { icon: "🏠", label: "오늘 할 일", items: [{ href: "/admin", label: "오늘 할 일" }] },
  {
    icon: "📥",
    label: "들어온 신청 확인",
    items: [
      { href: "/admin/applications/course", label: "강좌 신청" },
      { href: "/admin/applications/event", label: "설명회 신청" },
      { href: "/admin/consultations", label: "상담 신청" },
      { href: "/admin/sms-subscriptions", label: "알림 신청" },
      { href: "/admin/instructor-applications", label: "강사 지원" },
    ],
  },
  {
    icon: "📅",
    label: "수업과 설명회 바꾸기",
    items: [
      { href: "/admin/courses", label: "수업과 시간표" },
      { href: "/admin/timetable-import", label: "엑셀로 한 번에 바꾸기 (임시)" },
      { href: "/admin/events", label: "설명회" },
    ],
  },
  {
    icon: "🖼️",
    label: "홈페이지 내용 바꾸기",
    items: [
      { href: "/admin/notices", label: "공지사항" },
      { href: "/admin/instructors", label: "강사와 팀" },
      { href: "/admin/media", label: "사진·배너·시설" },
    ],
  },
  {
    icon: "👥",
    label: "회원과 계정 살펴보기",
    items: [
      { href: "/admin/members", label: "회원과 관리자 계정" },
      { href: "/admin/account", label: "내 비밀번호" },
    ],
  },
  {
    icon: "⚙️",
    label: "설정과 개인정보 살펴보기",
    items: [
      { href: "/admin/settings", label: "홈페이지 설정" },
      { href: "/admin/analytics", label: "방문 통계" },
      { href: "/admin/privacy", label: "개인정보 보관과 삭제" },
    ],
  },
] as const;

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="관리자 메뉴" className="border-b border-line bg-surface">
      <details className="mx-auto max-w-7xl px-4 py-2">
        <summary className="cursor-pointer py-3 font-bold text-ink">
          ☰ 업무 메뉴 펼치기
        </summary>
        <div className="grid gap-3 pb-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {groups.map((group) => (
            <section key={group.label} className="rounded-lg bg-canvas p-3">
              <h2 className="font-bold text-ink">
                <span aria-hidden="true">{group.icon}</span> {group.label}
              </h2>
              <ul className="mt-2 space-y-1">
                {group.items.map((item) => {
                  const active =
                    item.href === "/admin"
                      ? pathname === item.href
                      : pathname === item.href || pathname.startsWith(`${item.href}/`);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={
                          active
                            ? "flex min-h-11 items-center rounded-md bg-brand px-2 font-bold text-white"
                            : "flex min-h-11 items-center rounded-md px-2 text-ink hover:bg-white"
                        }
                      >
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </details>
    </nav>
  );
}
