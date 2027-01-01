import "server-only";
import { listCampuses, listPublicCourses } from "@/server/services/courses";
import {
  loadFacilityPhotoViews,
  loadHomeBannerViews,
} from "@/server/services/site-images";
import { listPublicEvents } from "@/server/services/events";
import { listInstructors } from "@/server/services/instructors";
import { listNotices, type NoticeSummary } from "@/server/services/notices";
import { getRetentionSetting } from "@/server/services/privacy";
import type { FacilityCampusKey } from "@/lib/contracts";
import type { FacilityPhotoView, HomeBannerView } from "@/lib/images";
import { CAMPUSES, CONSULT_CENTER_LINE, type Campus } from "@/lib/site-config";
import {
  groupCoursesByGrade,
  selectInstructorsByTeamKeyword,
  type CourseGroupView,
  toEventCardView,
  type EventCardView,
  type InstructorCardView,
} from "@/lib/view-models";

/**
 * 공개 화면이 쓰는 읽기 전용 조회.
 *
 * Server Component 에서 서비스 함수를 직접 부른다. HTTP 왕복이 없고 타입이 그대로 이어진다.
 * (Route Handler 는 외부 호출용 공개 API 로 남긴다 — MIGRATION_PLAN 5장)
 */

/**
 * 지점 식별자는 DB가 만든 값이므로 경로(`/sub/schedule.n`)에 박힌 값과 다르다.
 * 화면은 `src/lib/site-config.ts` 의 지점 이름으로 DB 지점을 찾는다. // ASM-075
 */
async function resolveCampusId(campusName: Campus["name"]): Promise<string | null> {
  const campuses = await listCampuses();
  return campuses.find((campus) => campus.name === campusName)?.id ?? null;
}

/** PG-008 / PG-009 지점별 시간표. 학년 묶음은 출력순서를 그대로 유지한다. */
export async function loadTimetable(
  campusName: Campus["name"],
): Promise<CourseGroupView[]> {
  const campusId = await resolveCampusId(campusName);
  if (!campusId) {
    return [];
  }

  const [courses, instructors] = await Promise.all([
    listPublicCourses({ campusId }),
    listInstructors(),
  ]);
  return groupCoursesByGrade(courses, instructors);
}

/** `?course=` 직접 링크가 다른 지점 강좌를 가리킬 때 쓸 주소표. */
export async function loadTimetableCoursePaths(): Promise<ReadonlyMap<string, string>> {
  const courses = await listPublicCourses({});
  return new Map(
    courses.map((course) => [
      course.id,
      CAMPUSES.find((campus) => campus.name === course.campusName)?.timetablePath ??
        "/sub/schedule.n",
    ]),
  );
}

/** PG-010 설명회 목록. 지점 구분 없이 관리자가 정한 노출 순서를 유지한다. */
export async function loadEventGroups(): Promise<EventCardView[]> {
  return (await listPublicEvents({})).map((event) => {
    const view = toEventCardView(event);
    const campus = CAMPUSES.find((item) => item.name === event.campusName);
    return {
      ...view,
      contactLine: campus?.phone ? `문의 : ${campus.phone}` : CONSULT_CENTER_LINE,
    };
  });
}

/** 설명회 연사 이름 → 소속 팀 소개 페이지. 대치·분당·동탄 강사진을 모두 합친다. */
export async function loadEventSpeakerLinks(): Promise<
  readonly { name: string; href: string }[]
> {
  const [daechi, bundang, dongtan] = await Promise.all([
    loadInstructors(),
    loadBundangInstructors(),
    loadDongtanInstructors(),
  ]);
  return [
    ...daechi.map((instructor) => ({ name: instructor.name, href: "/sub/abouttch1" })),
    ...bundang.map((instructor) => ({ name: instructor.name, href: "/sub/abouttch2" })),
    ...dongtan.map((instructor) => ({ name: instructor.name, href: "/sub/abouttch4" })),
  ];
}

/**
 * PG-001 메인 배너. 관리자가 등록한 슬라이드를 순서대로 돌려준다. (AD-015)
 * 등록된 배너가 없거나 DB 를 읽지 못하면 코드 기본값 3장을 쓴다.
 */
export async function loadHomeBanners(): Promise<readonly HomeBannerView[]> {
  return loadHomeBannerViews();
}

/** 홈 공지 배너에 보이는 건수. 레거시 목록 페이지 크기(15)와는 다른 값이다. */
export const HOME_NOTICE_BANNER_SIZE = 5;

/**
 * 홈 공지사항 배너. 고정 글이 먼저, 그 다음 게시일 최신순이다. (`listNotices` 기준과 동일)
 * DB 를 읽지 못하면 배너를 비워 두고(AD-015 복원력과 같은 방식) 운영 오류를 한 줄 남긴다.
 */
export async function loadHomeNotices(): Promise<NoticeSummary[]> {
  try {
    const list = await listNotices({ pageSize: HOME_NOTICE_BANNER_SIZE });
    return list.items;
  } catch (error) {
    console.error("home_notice_load_failed", {
      name: error instanceof Error ? error.name : "Unknown",
    });
    return [];
  }
}

/**
 * PG-004 시설안내 지점별 사진. 등록된 사진이 없거나 DB 를 읽지 못하면
 * 지금 커밋돼 있는 사진을 쓴다. (AD-015)
 */
export async function loadFacilityPhotos(
  campusKey: FacilityCampusKey,
): Promise<readonly FacilityPhotoView[]> {
  return loadFacilityPhotoViews(campusKey);
}

/** PG-005 대치팀 강사진. 팀별 관리자가 정한 노출 순서를 그대로 쓴다. */
export async function loadInstructors(): Promise<InstructorCardView[]> {
  const instructors = await listInstructors();
  return selectInstructorsByTeamKeyword(instructors, "대치");
}

/** PG-006 분당점 강사진. 팀 이름에 `분당` 이 들어간 강사만 추린다. // ASM-043 */
export async function loadBundangInstructors(): Promise<InstructorCardView[]> {
  const instructors = await listInstructors();
  return selectInstructorsByTeamKeyword(instructors, "분당");
}

/** 동탄점 강사진. 팀 이름에 `동탄` 이 들어간 강사만 추린다. */
export async function loadDongtanInstructors(): Promise<InstructorCardView[]> {
  const instructors = await listInstructors();
  return selectInstructorsByTeamKeyword(instructors, "동탄");
}

/**
 * BZ-002 동의 안내의 「보유기간」에 쓰는 현재 문구.
 * 관리자 보존 설정이 단일 원본이고, 신청·예약 모달이 이 값을 그대로 보여 준다.
 */
export async function loadRetentionPolicies(): Promise<{
  course: string;
  event: string;
  consultation: string;
  instructor: string;
  sms: string;
}> {
  const setting = await getRetentionSetting();
  return {
    course: setting.courseRetentionPolicy,
    event: setting.eventRetentionPolicy,
    consultation: setting.consultationRetentionPolicy,
    instructor: setting.instructorRetentionPolicy,
    sms: setting.smsRetentionPolicy,
  };
}
