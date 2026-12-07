import { Suspense } from "react";
import { Timetable } from "@/components/public/timetable";
import { LoadingBlock } from "@/components/ui/loading-block";
import {
  loadRetentionPolicies,
  loadTimetable,
  loadTimetableCoursePaths,
} from "@/lib/data/public-content";
import { buildPageMetadata, pageTitle } from "@/lib/metadata";
import { CAMPUSES } from "@/lib/site-config";

/**
 * PG-009 분당점 시간표 + FM-001 수강 예약.
 * 근거: docs/evidence/dom/phase1-schedule-g.yml (EV-0009)
 */
export const metadata = buildPageMetadata({
  title: pageTitle("분당점 시간표"),
  description: "스스로 질문하고 독해하는 힘! 문사유 분당점 초등 커리큘럼을 확인하세요.",
  path: "/sub/schedule.g",
});

async function BundangTimetable() {
  const [groups, retention, coursePaths] = await Promise.all([
    loadTimetable("분당점"),
    loadRetentionPolicies(),
    loadTimetableCoursePaths(),
  ]);
  return (
    <Timetable
      groups={groups}
      retentionPolicy={retention.course}
      smsRetentionPolicy={retention.sms}
      campus={CAMPUSES[1]}
      coursePaths={[...coursePaths]}
    />
  );
}

export default function BundangTimetablePage() {
  return (
    <>
      <Suspense fallback={<LoadingBlock label="시간표를 불러오고 있습니다." />}>
        <BundangTimetable />
      </Suspense>
    </>
  );
}
