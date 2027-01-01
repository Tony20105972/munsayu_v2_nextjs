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

/** 동탄점 시간표 + 수강 예약. */
export const metadata = buildPageMetadata({
  title: pageTitle("동탄점 시간표"),
  description: "스스로 질문하고 독해하는 힘! 문사유 동탄점 초등 커리큘럼을 확인하세요.",
  path: "/sub/schedule.d",
});

async function DongtanTimetable() {
  const [groups, retention, coursePaths] = await Promise.all([
    loadTimetable("동탄점"),
    loadRetentionPolicies(),
    loadTimetableCoursePaths(),
  ]);
  return (
    <Timetable
      groups={groups}
      retentionPolicy={retention.course}
      smsRetentionPolicy={retention.sms}
      campus={CAMPUSES[2]}
      coursePaths={[...coursePaths]}
    />
  );
}

export default function DongtanTimetablePage() {
  return (
    <>
      <Suspense fallback={<LoadingBlock label="시간표를 불러오고 있습니다." />}>
        <DongtanTimetable />
      </Suspense>
    </>
  );
}
