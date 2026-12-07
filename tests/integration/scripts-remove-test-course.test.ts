import { beforeEach, describe, expect, test, vi } from "vitest";
import { db } from "@/server/db";
import {
  apply,
  loadTarget,
  preview,
  reasonToStop,
  TARGET_COURSE_ID,
} from "../../scripts/remove-test-course";
import { resetDatabase, seedContent, type SeededContent } from "./helpers";

let content: SeededContent;

beforeEach(async () => {
  await resetDatabase();
  content = await seedContent();
});

async function createTestCourse(overrides: {
  title?: string;
  campusId?: string;
}) {
  return db.course.create({
    data: {
      id: TARGET_COURSE_ID,
      campusId: overrides.campusId ?? content.campusId,
      title: overrides.title ?? "6학년 문해력 진단평가 1회",
      sectionTitle: "진단평가",
      gradeTitle: "초등학교 6학년",
      scheduleText: "토 11시",
      startDate: new Date("2027-02-28T00:00:00.000Z"),
      displayOrder: 6,
      intakeStatus: "OPEN",
    },
  });
}

async function createApplication(suffix: string) {
  return db.courseApplication.create({
    data: {
      courseId: TARGET_COURSE_ID,
      studentName: "테스트학생",
      guardianPhone: "010-0000-0000",
      schoolName: "테스트초등학교",
      department: "초등 문해력",
      grade: "초6",
      privacyConsentAt: new Date(),
      retentionPolicyVersion: "test-policy-v1",
      idempotencyKey: `remove-test-course-${suffix}`,
    },
  });
}

describe("scripts/remove-test-course", () => {
  test("대상이 없으면 미리보기·적용 둘 다 조용히 멈춘다 (재실행 안전)", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    await preview();
    await apply();
    const course = await db.course.findUnique({ where: { id: TARGET_COURSE_ID } });
    expect(course).toBeNull();
    expect(log.mock.calls.flat().join("\n")).toContain("대상 없음");
    log.mockRestore();
  });

  test("시드 → 신청 1건 → 미리보기(변화 없음) → 적용(삭제) → 재실행(대상 없음)", async () => {
    await createTestCourse({});
    await createApplication("apply-flow");

    const before = await loadTarget();
    expect(before).not.toBeNull();
    expect(reasonToStop(before!)).toBeNull();

    // 미리보기는 아무것도 지우지 않는다.
    await preview();
    expect(await db.course.findUnique({ where: { id: TARGET_COURSE_ID } })).not.toBeNull();
    expect(await db.courseApplication.count({ where: { courseId: TARGET_COURSE_ID } })).toBe(1);

    // --apply 는 신청을 먼저 지우고 강좌를 지운다.
    await apply();
    expect(await db.course.findUnique({ where: { id: TARGET_COURSE_ID } })).toBeNull();
    expect(await db.courseApplication.count({ where: { courseId: TARGET_COURSE_ID } })).toBe(0);

    // 재실행: 이미 없으므로 아무 것도 건드리지 않고 조용히 끝난다.
    await expect(apply()).resolves.not.toThrow();
  });

  test("제목이 기대값과 다르면 --apply 에서도 지우지 않는다", async () => {
    await createTestCourse({ title: "다른 강좌 제목" });

    await apply();

    expect(await db.course.findUnique({ where: { id: TARGET_COURSE_ID } })).not.toBeNull();
  });

  test("지점이 기대값과 다르면 --apply 에서도 지우지 않는다", async () => {
    await createTestCourse({ campusId: content.secondCampusId });

    await apply();

    expect(await db.course.findUnique({ where: { id: TARGET_COURSE_ID } })).not.toBeNull();
  });

  test("연결된 신청이 2건 이상이면 --apply 에서도 지우지 않는다", async () => {
    await createTestCourse({});
    await createApplication("a");
    await createApplication("b");

    await apply();

    expect(await db.course.findUnique({ where: { id: TARGET_COURSE_ID } })).not.toBeNull();
    expect(await db.courseApplication.count({ where: { courseId: TARGET_COURSE_ID } })).toBe(2);
  });

  test("다른 강좌·신청은 손대지 않는다", async () => {
    await createTestCourse({});
    await createApplication("scope-check");

    await apply();

    const untouched = await db.course.findUnique({ where: { id: content.openCourseId } });
    expect(untouched).not.toBeNull();
  });
});
