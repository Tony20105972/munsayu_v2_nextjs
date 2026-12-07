import Link from "next/link";
import { ApplicationRosterTable } from "@/components/admin/application-roster-table";
import { AdminPageHeading, AdminPanel, AuditNotice } from "@/components/admin/ui";
import {
  ELEMENTARY_GRADES,
  applicationFilterSchema,
  type ApplicationFilterInput,
} from "@/lib/contracts";
import { getAdminUserFromCookies } from "@/server/auth/server-component-session";
import { listDetailedApplications } from "@/server/services/applications-admin";
import { listCampuses } from "@/server/services/courses";
import { listPublicEvents } from "@/server/services/events";

/** 설명회 명단 (항목 1·4). 이름·연락처는 가리지 않고 바로 보여 준다. */
export const instant = false;

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function pick(value: string | string[] | undefined): string | undefined {
  const first = Array.isArray(value) ? value[0] : value;
  return first === "" ? undefined : first;
}

function queryParams(filter: ApplicationFilterInput): URLSearchParams {
  const params = new URLSearchParams({ kind: "event" });
  if (filter.campusId) params.set("campusId", filter.campusId);
  if (filter.eventId) params.set("eventId", filter.eventId);
  if (filter.status) params.set("status", filter.status);
  if (filter.grade) params.set("grade", filter.grade);
  return params;
}

export default async function EventApplicationsPage({ searchParams }: PageProps) {
  const raw = await searchParams;
  const candidate: Record<string, string> = { kind: "event" };
  for (const key of ["campusId", "eventId", "status", "grade"]) {
    const value = pick(raw[key]);
    if (value !== undefined) candidate[key] = value;
  }

  const parsed = applicationFilterSchema.safeParse(candidate);
  const filter: ApplicationFilterInput = parsed.success
    ? parsed.data
    : applicationFilterSchema.parse({ kind: "event" });

  const admin = await getAdminUserFromCookies();
  if (!admin) return null;

  const [list, campuses, events] = await Promise.all([
    listDetailedApplications(admin.id, filter),
    listCampuses(),
    listPublicEvents({}),
  ]);
  const selectedEvent = events.find((event) => event.id === filter.eventId);

  return (
    <>
      <AdminPageHeading
        featureId="AD-008"
        title="설명회 신청"
        description="신청자 명단을 확인합니다. 이 화면을 열면 개인정보 접근 기록이 남습니다."
      />

      <AdminPanel title="보기 조건" headingId="event-application-filter">
        <form
          method="get"
          action="/admin/applications/event"
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div>
            <label htmlFor="ea-campus" className="block text-xs font-bold text-ink">
              지점
            </label>
            <select
              id="ea-campus"
              name="campusId"
              defaultValue={filter.campusId ?? ""}
              className="mt-1 w-full rounded-md border border-line bg-surface px-2 py-1.5 text-sm text-ink"
            >
              <option value="">전체</option>
              {campuses.map((campus) => (
                <option key={campus.id} value={campus.id}>
                  {campus.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="ea-event" className="block text-xs font-bold text-ink">
              설명회
            </label>
            <select
              id="ea-event"
              name="eventId"
              defaultValue={filter.eventId ?? ""}
              className="mt-1 w-full rounded-md border border-line bg-surface px-2 py-1.5 text-sm text-ink"
            >
              <option value="">전체</option>
              {events.map((event) => (
                <option key={event.id} value={event.id}>
                  {event.managementCode} · {event.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="ea-status" className="block text-xs font-bold text-ink">
              상태
            </label>
            <select
              id="ea-status"
              name="status"
              defaultValue={filter.status ?? ""}
              className="mt-1 w-full rounded-md border border-line bg-surface px-2 py-1.5 text-sm text-ink"
            >
              <option value="">전체</option>
              <option value="PENDING">접수</option>
              <option value="CONFIRMED">확정</option>
              <option value="CANCELLED">취소</option>
            </select>
          </div>
          <div>
            <label htmlFor="ea-grade" className="block text-xs font-bold text-ink">
              학년
            </label>
            <select
              id="ea-grade"
              name="grade"
              defaultValue={filter.grade ?? ""}
              className="mt-1 w-full rounded-md border border-line bg-surface px-2 py-1.5 text-sm text-ink"
            >
              <option value="">전체</option>
              {ELEMENTARY_GRADES.map((grade) => (
                <option key={grade} value={grade}>
                  {grade}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-4">
            <button
              type="submit"
              className="rounded-md bg-brand px-4 py-2 text-sm font-bold text-white hover:bg-brand-dark"
            >
              적용
            </button>
            <Link
              href="/admin/applications/event"
              className="rounded-md border border-line bg-canvas px-4 py-2 text-sm font-bold text-ink hover:bg-line/40"
            >
              초기화
            </Link>
          </div>
        </form>
      </AdminPanel>

      <AdminPanel title="설명회 신청자 명단" headingId="event-application-list">
        {selectedEvent ? (
          <p className="text-sm font-bold text-muted">
            {selectedEvent.managementCode} · {selectedEvent.title}
          </p>
        ) : null}
        <AuditNotice>
          이 명단 조회·엑셀 받기·표 복사는 개인정보 접근 기록에 남습니다.
        </AuditNotice>
        <div className="mt-4">
          <ApplicationRosterTable
            kind="event"
            rows={list.items}
            exportHref={`/api/admin/applications/export?${queryParams(filter).toString()}`}
          />
        </div>
      </AdminPanel>
    </>
  );
}
