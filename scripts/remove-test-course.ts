/**
 * 레거시 사이트에 없던 테스트 강좌 「6학년 문해력 진단평가 1회」(seed-course-06)와
 * 거기 연결된 테스트 신청 1건을 지운다. (운영자 승인 2026-12-07, P8-동일화 PR-C)
 *
 * 대상은 코드에 고정이다. 다른 강좌 ID를 인자로 받지 않는다.
 *
 * 기본은 미리보기(아무것도 지우지 않는다). `--apply` 를 줘야 실제로 지운다.
 * 신청이 2건 이상이거나 제목·지점이 기대값과 다르면 --apply 에서도 아무것도 지우지
 * 않고 멈춘다. 신청자 이름·연락처는 어떤 모드에서도 출력하지 않는다.
 *
 * 쓰는 법:
 *   npx tsx --conditions=react-server scripts/remove-test-course.ts            # 미리보기
 *   npx tsx --conditions=react-server scripts/remove-test-course.ts --apply    # 실제 삭제
 *   npm run data:remove-test-course [-- --apply]
 */
import "dotenv/config";
import { db } from "../src/server/db";

const TARGET_COURSE_ID = "seed-course-06";
const EXPECTED_TITLE = "6학년 문해력 진단평가 1회";
const EXPECTED_CAMPUS_NAME = "대치본원";
const MAX_APPLICATIONS = 1;

type Target = {
  id: string;
  title: string;
  publicationStatus: string;
  intakeStatus: string;
  campusName: string;
  applicationCount: number;
};

async function loadTarget(): Promise<Target | null> {
  const course = await db.course.findUnique({
    where: { id: TARGET_COURSE_ID },
    select: {
      id: true,
      title: true,
      publicationStatus: true,
      intakeStatus: true,
      campus: { select: { name: true } },
      _count: { select: { applications: true } },
    },
  });
  if (!course) return null;
  return {
    id: course.id,
    title: course.title,
    publicationStatus: course.publicationStatus,
    intakeStatus: course.intakeStatus,
    campusName: course.campus.name,
    applicationCount: course._count.applications,
  };
}

/** 대상이 기대한 강좌인지 확인한다. 하나라도 어긋나면 지우지 않는다. */
function reasonToStop(target: Target): string | null {
  if (target.title !== EXPECTED_TITLE) {
    return `제목이 기대값과 다릅니다: "${target.title}" (기대: "${EXPECTED_TITLE}")`;
  }
  if (target.campusName !== EXPECTED_CAMPUS_NAME) {
    return `지점이 기대값과 다릅니다: "${target.campusName}" (기대: "${EXPECTED_CAMPUS_NAME}")`;
  }
  if (target.applicationCount > MAX_APPLICATIONS) {
    return `연결된 신청이 ${target.applicationCount}건입니다 (최대 ${MAX_APPLICATIONS}건까지만 허용).`;
  }
  return null;
}

function printTarget(target: Target): void {
  console.log(`강좌 ID        ${target.id}`);
  console.log(`제목           ${target.title}`);
  console.log(`지점           ${target.campusName}`);
  console.log(`공개 상태      ${target.publicationStatus}`);
  console.log(`접수 상태      ${target.intakeStatus}`);
  console.log(`연결된 신청 수  ${target.applicationCount}건`);
}

async function preview(): Promise<void> {
  const target = await loadTarget();
  if (!target) {
    console.log("대상 없음");
    return;
  }
  console.log("[미리보기] 아무것도 지우지 않았습니다.\n");
  printTarget(target);
  const stop = reasonToStop(target);
  console.log("");
  console.log(
    stop ? `--apply 를 줘도 멈춥니다: ${stop}` : "--apply 를 주면 위 강좌와 연결된 신청을 지웁니다.",
  );
}

async function apply(): Promise<void> {
  const target = await loadTarget();
  if (!target) {
    console.log("대상 없음");
    return;
  }
  const stop = reasonToStop(target);
  if (stop) {
    console.error(`지우지 않았습니다: ${stop}`);
    process.exitCode = 1;
    return;
  }

  const deletedApplications = await db.$transaction(async (tx) => {
    const { count } = await tx.courseApplication.deleteMany({
      where: { courseId: target.id },
    });
    await tx.course.delete({ where: { id: target.id } });
    return count;
  });

  console.log(`삭제 완료: 신청 ${deletedApplications}건, 강좌 1건 ("${target.title}").`);
}

function isMainModule(): boolean {
  try {
    return import.meta.url === `file://${process.argv[1]}`;
  } catch {
    return false;
  }
}

async function main(): Promise<void> {
  const shouldApply = process.argv.includes("--apply");
  await (shouldApply ? apply() : preview());
}

if (isMainModule()) {
  main()
    .catch((error: unknown) => {
      console.error(error instanceof Error ? error.message : "실행 중 오류가 발생했습니다.");
      process.exitCode = 1;
    })
    .finally(() => db.$disconnect());
}

export { apply, loadTarget, preview, reasonToStop, TARGET_COURSE_ID };
