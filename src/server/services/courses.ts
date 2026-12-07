import "server-only";
import type { Course } from "@prisma/client";
import type {
  CourseDraftInput,
  CourseIntakeChangeInput,
  CourseUpsertInput,
  PaginationInput,
} from "@/lib/contracts";
import { db } from "@/server/db";
import { conflict, notFound, validationFailed } from "@/server/errors";
import { summarizeFilter, writeAuditLog } from "@/server/services/audit";

export type PublicCourse = {
  id: string;
  campusId: string;
  campusName: string;
  title: string;
  sectionTitle: string | null;
  gradeTitle: string | null;
  scheduleText: string | null;
  startDate: string | null;
  endDate: string | null;
  ownerLabel: string | null;
  detailBody: string | null;
  intakeOpen: boolean;
};

/** PG-008/009 공개 시간표. 지점으로 걸러 출력순서대로 돌려준다. */
export async function listPublicCourses(options: {
  campusId?: string;
}): Promise<PublicCourse[]> {
  const courses = await db.course.findMany({
    where: { publicationStatus: "PUBLISHED", ...(options.campusId ? { campusId: options.campusId } : {}) },
    orderBy: [{ campusId: "asc" }, { displayOrder: "asc" }, { createdAt: "asc" }],
    include: { campus: { select: { name: true } } },
  });

  return courses.map((course) => ({
    id: course.id,
    campusId: course.campusId,
    campusName: course.campus.name,
    title: course.title,
    sectionTitle: course.sectionTitle,
    gradeTitle: course.gradeTitle,
    scheduleText: course.scheduleText,
    startDate: course.startDate?.toISOString() ?? null,
    endDate: course.endDate?.toISOString() ?? null,
    ownerLabel: course.ownerLabel,
    detailBody: course.detailBody,
    intakeOpen: course.intakeStatus === "OPEN",
  }));
}

export type AdminCourseRow = PublicCourse & {
  displayOrder: number;
  applicationCount: number;
  publicationStatus: "DRAFT" | "PUBLISHED";
};

/** AD-007 시간표 관리 목록. 신청현황 건수를 함께 보여 준다. (EV-ADM-05) */
export async function listAdminCourses(
  options: { campusId?: string; intakeOpen?: boolean } & Partial<PaginationInput>,
): Promise<{ items: AdminCourseRow[]; total: number }> {
  const where = {
    ...(options.campusId ? { campusId: options.campusId } : {}),
    ...(options.intakeOpen === undefined
      ? {}
      : { intakeStatus: options.intakeOpen ? ("OPEN" as const) : ("CLOSED" as const) }),
  };
  const page = options.page ?? 1;
  const pageSize = options.pageSize ?? 20;

  const [total, courses] = await Promise.all([
    db.course.count({ where }),
    db.course.findMany({
      where,
      orderBy: [{ campusId: "asc" }, { displayOrder: "asc" }, { createdAt: "asc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        campus: { select: { name: true } },
        _count: { select: { applications: true } },
      },
    }),
  ]);

  return {
    total,
    items: courses.map((course) => ({
      id: course.id,
      campusId: course.campusId,
      campusName: course.campus.name,
      title: course.title,
      sectionTitle: course.sectionTitle,
      gradeTitle: course.gradeTitle,
      scheduleText: course.scheduleText,
      startDate: course.startDate?.toISOString() ?? null,
      endDate: course.endDate?.toISOString() ?? null,
      ownerLabel: course.ownerLabel,
      detailBody: course.detailBody,
      intakeOpen: course.intakeStatus === "OPEN",
      displayOrder: course.displayOrder,
      applicationCount: course._count.applications,
      publicationStatus: course.publicationStatus,
    })),
  };
}

export async function createCourseDraft(input: CourseDraftInput): Promise<Course> {
  const campusId = input.campusId ?? (await db.campus.findFirst({ orderBy: { name: "asc" }, select: { id: true } }))?.id;
  if (!campusId) throw validationFailed({ campusId: ["임시저장하려면 지점을 하나 만들어야 합니다."] });
  await assertCampusExists(campusId);
  const { intakeOpen, ...draft } = input;
  return db.course.create({ data: { ...draft, campusId, publicationStatus: "DRAFT", intakeStatus: intakeOpen ? "OPEN" : "CLOSED" } });
}

async function assertCampusExists(campusId: string): Promise<void> {
  const campus = await db.campus.findUnique({
    where: { id: campusId },
    select: { id: true },
  });
  if (!campus) {
    throw validationFailed({ campusId: ["지점을 찾을 수 없습니다."] });
  }
}

export async function createCourse(input: CourseUpsertInput): Promise<Course> {
  await assertCampusExists(input.campusId);
  return db.course.create({
    data: {
      campusId: input.campusId,
      title: input.title,
      sectionTitle: input.sectionTitle,
      gradeTitle: input.gradeTitle,
      scheduleText: input.scheduleText,
      startDate: input.startDate,
      endDate: input.endDate,
      ownerLabel: input.ownerLabel,
      detailBody: input.detailBody,
      displayOrder: input.displayOrder,
      intakeStatus: input.intakeOpen ? "OPEN" : "CLOSED",
      publicationStatus: "PUBLISHED",
    },
  });
}

export async function updateCourse(
  courseId: string,
  input: CourseUpsertInput,
): Promise<Course> {
  const existing = await db.course.findUnique({
    where: { id: courseId },
    select: { id: true },
  });
  if (!existing) throw notFound();
  await assertCampusExists(input.campusId);

  return db.course.update({
    where: { id: courseId },
    data: {
      campusId: input.campusId,
      title: input.title,
      sectionTitle: input.sectionTitle,
      gradeTitle: input.gradeTitle,
      scheduleText: input.scheduleText,
      startDate: input.startDate,
      endDate: input.endDate,
      ownerLabel: input.ownerLabel,
      detailBody: input.detailBody,
      displayOrder: input.displayOrder,
      intakeStatus: input.intakeOpen ? "OPEN" : "CLOSED",
      publicationStatus: "PUBLISHED",
    },
  });
}

export async function updateCourseDraft(courseId: string, input: CourseDraftInput): Promise<Course> {
  const existing = await db.course.findUnique({ where: { id: courseId }, select: { id: true } });
  if (!existing) throw notFound();
  const campusId = input.campusId ?? (await db.course.findUnique({ where: { id: courseId }, select: { campusId: true } }))?.campusId;
  if (!campusId) throw notFound();
  await assertCampusExists(campusId);
  const { intakeOpen, ...draft } = input;
  return db.course.update({ where: { id: courseId }, data: { ...draft, campusId, publicationStatus: "DRAFT", intakeStatus: intakeOpen ? "OPEN" : "CLOSED" } });
}

/** 신청 기록도 명시 재확인 뒤 같은 트랜잭션에서 지운다. 감사기록에는 건수만 남긴다. */
export async function deleteCourse(courseId: string, actorUserId: string, deleteConfirmed: boolean): Promise<void> {
  const course = await db.course.findUnique({
    where: { id: courseId },
    select: { _count: { select: { applications: true } } },
  });
  if (!course) throw notFound();
  if (!deleteConfirmed) throw conflict("신청 삭제를 확인한 뒤 삭제할 수 있습니다.");
  await db.$transaction(async (tx) => {
    const deleted = await tx.courseApplication.deleteMany({ where: { courseId } });
    await tx.course.delete({ where: { id: courseId } });
    await writeAuditLog({ actorUserId, action: "PII_PURGE", resourceType: "CourseCascadeDelete", resourceId: courseId, filterSummary: summarizeFilter({ applicationDelete: true }, deleted.count) }, tx);
  });
}

/** BZ-001 강좌 접수 상태는 관리자가 직접 바꾼다. 자동 전환은 없다. (Q-ADM-05) */
export async function setCourseIntake(input: CourseIntakeChangeInput): Promise<Course> {
  const existing = await db.course.findUnique({
    where: { id: input.courseId },
    select: { id: true },
  });
  if (!existing) throw notFound();

  return db.course.update({
    where: { id: input.courseId },
    data: { intakeStatus: input.intakeOpen ? "OPEN" : "CLOSED" },
  });
}

/** 같은 지점·학년 묶음 안에서만 공개 시간표 순서를 바꾼다. */
export async function saveCourseOrder(courseIds: string[]): Promise<void> {
  const rows = await db.course.findMany({ where: { id: { in: courseIds } }, select: { id: true, campusId: true, gradeTitle: true } });
  if (rows.length !== courseIds.length || new Set(courseIds).size !== courseIds.length) throw validationFailed({ orderIds: ["강좌 순서 목록이 올바르지 않습니다."] });
  const groups = new Set(rows.map((row) => `${row.campusId}\u0000${row.gradeTitle ?? ""}`));
  if (groups.size !== 1) throw validationFailed({ orderIds: ["같은 지점·학년 묶음 안에서만 순서를 바꿀 수 있습니다."] });
  await db.$transaction(courseIds.map((id, index) => db.course.update({ where: { id }, data: { displayOrder: index + 1 } })));
}

export async function listCampuses(): Promise<{ id: string; name: string }[]> {
  return db.campus.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
}
