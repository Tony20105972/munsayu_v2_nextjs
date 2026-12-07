import Link from "next/link";
import { AdminPageHeading, AdminPanel } from "@/components/admin/ui";
import { formatCourseClassName } from "@/lib/view-models";
import { listAdminCourses, listCampuses } from "@/server/services/courses";

/**
 * 「들어온 신청 확인 → 강좌 신청」 반 목록 (항목 1·3).
 * 반을 고르면 그 반의 신청자 명단으로 들어간다. 지점 고르기·검색을 지원한다.
 */
export const instant = false;

const OPTION_PAGE_SIZE = 200;

type PageProps = {
  searchParams: Promise<{ campusId?: string; q?: string }>;
};

export default async function CourseApplicationsPage({ searchParams }: PageProps) {
  const query = await searchParams;
  const [{ items: courses }, campuses] = await Promise.all([
    listAdminCourses({ page: 1, pageSize: OPTION_PAGE_SIZE, campusId: query.campusId }),
    listCampuses(),
  ]);

  const keyword = query.q?.trim().toLocaleLowerCase();
  const visible = courses
    .filter((course) =>
      !keyword
        ? true
        : formatCourseClassName(course).toLocaleLowerCase().includes(keyword),
    )
    .sort((a, b) =>
      formatCourseClassName(a).localeCompare(formatCourseClassName(b), "ko"),
    );

  return (
    <>
      <AdminPageHeading
        featureId="AD-008"
        title="강좌 신청"
        description="반을 고르면 그 반의 신청자 명단을 확인할 수 있습니다."
      />

      <AdminPanel title="반 찾기" headingId="course-application-filter">
        <form method="get" className="flex flex-wrap items-end gap-3">
          <label className="text-sm font-bold text-ink">
            지점
            <select
              name="campusId"
              defaultValue={query.campusId ?? ""}
              className="mt-1 block min-h-11 rounded-md border border-line bg-surface px-2 text-base text-ink"
            >
              <option value="">전체</option>
              {campuses.map((campus) => (
                <option key={campus.id} value={campus.id}>
                  {campus.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-bold text-ink">
            검색
            <input
              name="q"
              defaultValue={query.q ?? ""}
              placeholder="강좌명 또는 강의 시간"
              className="mt-1 block min-h-11 rounded-md border border-line bg-surface px-3 text-base text-ink"
            />
          </label>
          <button
            type="submit"
            className="min-h-11 rounded-md bg-brand px-4 py-2 text-base font-bold text-white hover:bg-brand-dark"
          >
            찾기
          </button>
          <Link
            href="/admin/applications/course"
            className="flex min-h-11 items-center rounded-md border border-line px-4 py-2 text-base font-bold text-ink hover:bg-canvas"
          >
            초기화
          </Link>
        </form>
      </AdminPanel>

      <AdminPanel title={`반별 목록 (${visible.length}개)`} headingId="course-application-list">
        <ul className="divide-y divide-line">
          {visible.length === 0 ? (
            <li className="px-2 py-8 text-center text-muted">조건에 맞는 반이 없습니다.</li>
          ) : (
            visible.map((course) => (
              <li key={course.id}>
                <Link
                  href={`/admin/applications/course/${course.id}`}
                  className="flex min-h-11 flex-wrap items-center justify-between gap-2 px-2 py-3 text-base text-ink hover:bg-canvas"
                >
                  <span className="font-bold">{formatCourseClassName(course)}</span>
                  <span>{course.applicationCount}명 신청</span>
                </Link>
              </li>
            ))
          )}
        </ul>
      </AdminPanel>
    </>
  );
}
