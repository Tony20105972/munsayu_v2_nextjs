import Link from "next/link";
import { connection } from "next/server";
import { AdminPageHeading, AdminPanel } from "@/components/admin/ui";
import { RevalidateHomepageButton } from "@/components/admin/revalidate-homepage-button";
import { revalidateHomepageAction } from "@/lib/actions/site-revalidate";
import { db } from "@/server/db";

export const instant = false;

export default async function AdminHomePage() {
  await connection();
  const now = new Date();
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const start = new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate()) - 9 * 60 * 60 * 1000);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  const createdAt = { gte: start, lt: end };
  const [courses, events, consultations, instructors, alerts] = await Promise.all([
    db.courseApplication.count({ where: { createdAt } }),
    db.eventReservation.count({ where: { createdAt } }),
    db.consultationApplication.count({ where: { createdAt } }),
    db.instructorApplication.count({ where: { createdAt } }),
    db.smsSubscription.count({ where: { createdAt } }),
  ]);
  const items = [
    { label: "강좌 신청", count: courses, href: "/admin/applications?kind=course" },
    { label: "설명회 신청", count: events, href: "/admin/applications?kind=event" },
    { label: "상담 신청", count: consultations, href: "/admin/consultations" },
    { label: "강사 지원", count: instructors, href: "/admin/instructor-applications" },
    { label: "알림 신청", count: alerts, href: "/admin/sms-subscriptions" },
  ];
  const shortcuts = [
    { label: "공지 쓰기", href: "/admin/notices#notice-create" },
    { label: "설명회 열기·마감", href: "/admin/events" },
    { label: "배너 바꾸기", href: "/admin/media/banners" },
    { label: "수업과 시간표 바꾸기", href: "/admin/courses" },
  ];
  return <>
    <AdminPageHeading featureId="AD-001" title="오늘 할 일" description="오늘 들어온 신청을 확인하고 자주 하는 일을 바로 시작할 수 있습니다." />
    <AdminPanel title="오늘 들어온 신청" description="한국 시간 기준 오늘 접수된 건수입니다. 누르면 해당 목록을 볼 수 있습니다.">
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">{items.map((item) => <li key={item.label}><Link href={item.href} className="block rounded-xl border border-line bg-canvas p-5 hover:border-brand"><span className="font-bold">{item.label}</span><span className="mt-2 block text-3xl font-bold text-brand">{item.count}건</span><span className="mt-2 block text-muted">목록 보기 →</span></Link></li>)}</ul>
    </AdminPanel>
    <AdminPanel title="자주 하는 일">
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{shortcuts.map((item) => <li key={item.href}><Link href={item.href} className="flex min-h-11 items-center rounded-lg border border-line px-4 py-3 font-bold hover:bg-canvas">{item.label} →</Link></li>)}</ul>
      <div className="mt-4 border-t border-line pt-4">
        <RevalidateHomepageButton action={revalidateHomepageAction} />
      </div>
    </AdminPanel>
  </>;
}
