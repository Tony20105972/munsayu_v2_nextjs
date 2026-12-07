import Link from "next/link";
import { notFound } from "next/navigation";
import { ApplicationRosterTable } from "@/components/admin/application-roster-table";
import { ApplicationImport } from "@/components/admin/application-import";
import { AdminPageHeading, AdminPanel, AuditNotice } from "@/components/admin/ui";
import { applicationFilterSchema } from "@/lib/contracts";
import { formatCourseClassName } from "@/lib/view-models";
import { getAdminUserFromCookies } from "@/server/auth/server-component-session";
import { listDetailedApplications } from "@/server/services/applications-admin";
import { db } from "@/server/db";

/** 강좌 반별 명단 (항목 3). 이름·연락처는 가리지 않고 바로 보여 준다. */
export const instant = false;

export default async function CourseApplicationDetailPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  const admin = await getAdminUserFromCookies();
  if (!admin) return null;

  const course = await db.course.findUnique({
    where: { id: courseId },
    include: { campus: { select: { name: true } } },
  });
  if (!course) notFound();

  const filter = applicationFilterSchema.parse({ kind: "course", courseId });
  const list = await listDetailedApplications(admin.id, filter);
  const className = formatCourseClassName({
    campusName: course.campus.name,
    title: course.title,
    scheduleText: course.scheduleText,
  });

  return (
    <>
      <AdminPageHeading
        featureId="AD-008"
        title={className}
        description={`신청 ${list.total}건. 명단을 열어 개인정보 접근 기록을 남겼습니다.`}
      >
        <Link
          href="/admin/applications/course"
          className="min-h-11 rounded-md border border-line px-3 py-2 text-base font-bold text-ink hover:bg-canvas"
        >
          반별 목록
        </Link>
      </AdminPageHeading>

      <AdminPanel title="신청자 명단" headingId="course-roster">
        <AuditNotice>
          이 명단 조회·엑셀 받기·표 복사는 개인정보 접근 기록에 남습니다.
        </AuditNotice>
        <div className="mt-4">
          <ApplicationRosterTable
            kind="course"
            rows={list.items}
            exportHref={`/api/admin/applications/export?kind=course&courseId=${courseId}`}
          />
          <ApplicationImport kind="course" targetId={courseId} />
        </div>
      </AdminPanel>
    </>
  );
}
