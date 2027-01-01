/** 임시: 시간표 엑셀 가져오기 — 정식 시간표 관리가 생기면 지운다 */
import "server-only";

import * as XLSX from "xlsx";
import { db } from "@/server/db";
import { conflict } from "@/server/errors";
import { summarizeFilter, writeAuditLog } from "@/server/services/audit";

export const TIMETABLE_IMPORT_MAX_BYTES = 1024 * 1024;
const TEAM_BY_CAMPUS: Record<string, string> = { 대치본원: "대치팀", 분당점: "분당팀", 동탄점: "동탄팀" };
const SHEET_CAMPUSES: Record<string, string> = { 대치점: "대치본원", 분당점: "분당점", 동탄점: "동탄점" };
const REQUIRED_HEADERS = [
  "요일",
  "시작시간",
  "학년",
  "반",
  "최소인원",
  "최대인원",
  "담당강사",
  "비고",
];
const headerKey = (value: unknown) => String(value ?? "").replace(/[\s·._()-]/g, "");
const cell = (value: unknown) => String(value ?? "").trim();

export type TimetableImportIssue = { sheet: string; row: number; reason: string };
export type TimetableImportRow = {
  sheet: string;
  row: number;
  campusName: string;
  day: string;
  startTime: string;
  endTime: string | null;
  gradeTitle: string;
  section: string;
  title: string;
  ownerLabel: string;
  minPeople: string;
  maxPeople: string;
  note: string;
};
export type TimetableImportPreview = {
  rows: TimetableImportRow[];
  issues: TimetableImportIssue[];
  additions: TimetableImportRow[];
  changes: Array<TimetableImportRow & { courseId: string; changedFields: string[] }>;
  unchanged: TimetableImportRow[];
  hides: Array<{
    courseId: string;
    campusName: string;
    title: string;
    scheduleText: string | null;
  }>;
  instructors: Array<{ name: string; connected: boolean }>;
  teamAdds: Array<{
    instructorId: string;
    instructorName: string;
    teamId: string;
    teamName: string;
  }>;
};

function time(value: unknown): string | null {
  const source = cell(value).replace(/시$/, "");
  const match = source.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!match || Number(match[1]) > 23 || Number(match[2]) > 59) return null;
  return `${match[1].padStart(2, "0")}:${match[2]}`;
}
function day(value: unknown): string | null {
  const result = cell(value).replace(/요일/g, "").replace(/\s/g, "");
  return /^[월화수목금토일](?:[,/·][월화수목금토일])*$/.test(result) ? result : null;
}
function scheduleDayAndStart(
  schedule: string | null,
): { day: string; start: string } | null {
  const match = schedule?.match(/^(.+?)\s+(\d{2}:\d{2})(?:–.*| 시작)$/);
  return match ? { day: match[1], start: match[2] } : null;
}
function identity(
  row: Pick<
    TimetableImportRow,
    "campusName" | "day" | "startTime" | "gradeTitle" | "section"
  >,
): string {
  return [row.campusName, row.day, row.startTime, row.gradeTitle, row.section].join(
    "\u0000",
  );
}
function toSchedule(
  row: Pick<TimetableImportRow, "day" | "startTime" | "endTime">,
): string {
  return row.endTime
    ? `${row.day} ${row.startTime}–${row.endTime}`
    : `${row.day} ${row.startTime} 시작`;
}

export async function readTimetableWorkbook(
  file: File,
): Promise<{ rows: TimetableImportRow[]; issues: TimetableImportIssue[] }> {
  if (file.size === 0) throw new Error("빈 파일은 가져올 수 없습니다.");
  if (file.size > TIMETABLE_IMPORT_MAX_BYTES)
    throw new Error("파일은 1MB 이하만 가져올 수 있습니다.");
  if (!file.name.toLowerCase().endsWith(".xlsx"))
    throw new Error(".xlsx 파일만 가져올 수 있습니다.");
  const book = XLSX.read(Buffer.from(await file.arrayBuffer()), {
    type: "buffer",
    raw: false,
  });
  const rows: TimetableImportRow[] = [];
  const issues: TimetableImportIssue[] = [];
  for (const sheetName of book.SheetNames) {
    const campusName = SHEET_CAMPUSES[sheetName];
    if (!campusName) continue;
    const sheetRows = XLSX.utils.sheet_to_json<unknown[]>(book.Sheets[sheetName], {
      header: 1,
      defval: "",
      raw: false,
    });
    const headerIndex = sheetRows.findIndex((source) => {
      const values = source.map(headerKey);
      return REQUIRED_HEADERS.every((name) => values.includes(name));
    });
    if (headerIndex < 0) {
      issues.push({
        sheet: sheetName,
        row: 0,
        reason: "요일·시작 시간·학년·반 등이 있는 머리글을 찾지 못했습니다.",
      });
      continue;
    }
    const headers = sheetRows[headerIndex].map(headerKey);
    const value = (source: unknown[], name: string) => source[headers.indexOf(name)];
    const endHeader = headers.findIndex((name) => name === "끝시간");
    for (let index = headerIndex + 1; index < sheetRows.length; index += 1) {
      const source = sheetRows[index];
      const row = index + 1;
      if (
        source.every((item) => !cell(item)) ||
        source.some((item) => cell(item) === "합계")
      )
        break;
      const rawDay = day(value(source, "요일"));
      const startTime = time(value(source, "시작시간"));
      const rawEnd = endHeader >= 0 ? cell(source[endHeader]) : "";
      const endTime = rawEnd ? time(rawEnd) : null;
      const gradeTitle = cell(value(source, "학년"));
      const section = cell(value(source, "반"));
      const problems = [
        !rawDay && "요일 형식이 올바르지 않습니다.",
        !startTime && "시작 시간 형식이 올바르지 않습니다.",
        rawEnd && !endTime && "끝 시간 형식이 올바르지 않습니다.",
        !gradeTitle && "학년이 비어 있습니다.",
        !section && "반이 비어 있습니다.",
      ].filter(Boolean);
      if (problems.length) {
        issues.push({ sheet: sheetName, row, reason: problems.join(" ") });
        continue;
      }
      rows.push({
        sheet: sheetName,
        row,
        campusName,
        day: rawDay!,
        startTime: startTime!,
        endTime,
        gradeTitle,
        section,
        title: `${gradeTitle} ${section}`,
        ownerLabel: ["", "미정"].includes(cell(value(source, "담당강사")))
          ? "담당 선생님 추후 안내"
          : cell(value(source, "담당강사")),
        minPeople: cell(value(source, "최소인원")),
        maxPeople: cell(value(source, "최대인원")),
        note: cell(value(source, "비고")),
      });
    }
  }
  if (rows.length === 0 && issues.length === 0)
    issues.push({
      sheet: "",
      row: 0,
      reason: "대치점·분당점·동탄점 시트를 찾지 못했습니다.",
    });
  const seen = new Set<string>();
  for (const row of rows) {
    const key = identity(row);
    if (seen.has(key))
      issues.push({
        sheet: row.sheet,
        row: row.row,
        reason: "같은 지점·요일·시작 시간·학년·반이 두 번 있습니다.",
      });
    seen.add(key);
  }
  return { rows, issues };
}

export async function previewTimetableImport(
  file: File,
): Promise<TimetableImportPreview> {
  const parsed = await readTimetableWorkbook(file);
  const [courses, instructors, teams] = await Promise.all([
    db.course.findMany({ include: { campus: { select: { name: true } } } }),
    db.instructor.findMany({
      select: {
        id: true,
        name: true,
        photoMediaId: true,
        memberships: { select: { teamId: true } },
      },
    }),
    db.instructorTeam.findMany({
      where: { name: { in: ["대치팀", "분당팀", "동탄팀"] } },
      select: { id: true, name: true },
    }),
  ]);
  const courseByKey = new Map<string, (typeof courses)[number]>();
  for (const course of courses) {
    const schedule = scheduleDayAndStart(course.scheduleText);
    const section = course.title.startsWith(`${course.gradeTitle ?? ""} `)
      ? course.title.slice((course.gradeTitle?.length ?? 0) + 1)
      : course.title;
    if (schedule && course.gradeTitle)
      courseByKey.set(
        identity({
          campusName: course.campus.name,
          day: schedule.day,
          startTime: schedule.start,
          gradeTitle: course.gradeTitle,
          section,
        }),
        course,
      );
  }
  const additions: TimetableImportRow[] = [];
  const changes: TimetableImportPreview["changes"] = [];
  const unchanged: TimetableImportRow[] = [];
  const matched = new Set<string>();
  for (const row of parsed.rows) {
    const course = courseByKey.get(identity(row));
    if (!course) {
      additions.push(row);
      continue;
    }
    matched.add(course.id);
    const target = {
      title: row.title,
      gradeTitle: row.gradeTitle,
      sectionTitle: "정규강좌",
      scheduleText: toSchedule(row),
      ownerLabel: row.ownerLabel,
      publicationStatus: "PUBLISHED",
    };
    const changedFields = (
      [
        ["강좌 이름", course.title, target.title],
        ["구분", course.sectionTitle, target.sectionTitle],
        ["학년", course.gradeTitle, target.gradeTitle],
        ["강의시간", course.scheduleText, target.scheduleText],
        ["담당", course.ownerLabel, target.ownerLabel],
        ["공개 상태", course.publicationStatus, target.publicationStatus],
      ] as const
    )
      .filter(([, before, after]) => before !== after)
      .map(([name]) => name);
    if (changedFields.length)
      changes.push({ ...row, courseId: course.id, changedFields });
    else unchanged.push(row);
  }
  const hides = courses
    .filter(
      (course) => course.publicationStatus === "PUBLISHED" && !matched.has(course.id),
    )
    .map((course) => ({
      courseId: course.id,
      campusName: course.campus.name,
      title: course.title,
      scheduleText: course.scheduleText,
    }));
  const instructorByName = new Map(
    instructors.map((instructor) => [instructor.name, instructor]),
  );
  const instructorsPreview = [
    ...new Set(
      parsed.rows
        .map((row) => row.ownerLabel)
        .filter((name) => name !== "담당 선생님 추후 안내"),
    ),
  ].map((name) => ({ name, connected: Boolean(instructorByName.get(name)) }));
  const teamAdds: TimetableImportPreview["teamAdds"] = [];
  for (const row of parsed.rows) {
    const instructor = instructorByName.get(row.ownerLabel);
    const team = teams.find(
      (item) => item.name === TEAM_BY_CAMPUS[row.campusName],
    );
    if (
      instructor &&
      team &&
      !instructor.memberships.some((membership) => membership.teamId === team.id) &&
      !teamAdds.some(
        (item) => item.instructorId === instructor.id && item.teamId === team.id,
      )
    )
      teamAdds.push({
        instructorId: instructor.id,
        instructorName: instructor.name,
        teamId: team.id,
        teamName: team.name,
      });
  }
  return {
    rows: parsed.rows,
    issues: parsed.issues,
    additions,
    changes,
    unchanged,
    hides,
    instructors: instructorsPreview,
    teamAdds,
  };
}

export async function commitTimetableImport(
  file: File,
  options: { hideCourseIds: string[]; addTeams: boolean; actorUserId: string },
): Promise<{ added: number; changed: number; hidden: number; teamAdded: number }> {
  const preview = await previewTimetableImport(file);
  if (preview.issues.length) throw conflict("오류가 있는 파일은 적용할 수 없습니다.");
  const allowedHides = new Set(preview.hides.map((item) => item.courseId));
  if (options.hideCourseIds.some((id) => !allowedHides.has(id)))
    throw conflict("숨길 강좌 목록이 바뀌었습니다. 미리보기를 다시 확인해 주세요.");
  await db.$transaction(async (tx) => {
    for (const row of preview.additions)
      await tx.course.create({
        data: {
          campusId: (
            await tx.campus.findUniqueOrThrow({
              where: { name: row.campusName },
              select: { id: true },
            })
          ).id,
          title: row.title,
          sectionTitle: "정규강좌",
          gradeTitle: row.gradeTitle,
          scheduleText: toSchedule(row),
          ownerLabel: row.ownerLabel,
          publicationStatus: "PUBLISHED",
        },
      });
    for (const row of preview.changes)
      await tx.course.update({
        where: { id: row.courseId },
        data: {
          title: row.title,
          sectionTitle: "정규강좌",
          gradeTitle: row.gradeTitle,
          scheduleText: toSchedule(row),
          ownerLabel: row.ownerLabel,
          publicationStatus: "PUBLISHED",
        },
      });
    if (options.hideCourseIds.length)
      await tx.course.updateMany({
        where: { id: { in: options.hideCourseIds }, publicationStatus: "PUBLISHED" },
        data: { publicationStatus: "DRAFT" },
      });
    const adds = options.addTeams ? preview.teamAdds : [];
    for (const add of adds)
      await tx.instructorTeamMembership.upsert({
        where: {
          instructorId_teamId: { instructorId: add.instructorId, teamId: add.teamId },
        },
        create: {
          instructorId: add.instructorId,
          teamId: add.teamId,
          displayOrder:
            (await tx.instructorTeamMembership.count({
              where: { teamId: add.teamId },
            })) + 1,
        },
        update: {},
      });
    await writeAuditLog(
      {
        actorUserId: options.actorUserId,
        action: "NOTICE_IMPORT",
        resourceType: "TimetableImport",
        filterSummary: summarizeFilter(
          {
            added: preview.additions.length,
            changed: preview.changes.length,
            hidden: options.hideCourseIds.length,
            teamAdded: adds.length,
          },
          preview.rows.length,
        ),
      },
      tx,
    );
  });
  return {
    added: preview.additions.length,
    changed: preview.changes.length,
    hidden: options.hideCourseIds.length,
    teamAdded: options.addTeams ? preview.teamAdds.length : 0,
  };
}

export async function timetableBackup(): Promise<ArrayBuffer> {
  const courses = await db.course.findMany({
    include: { campus: { select: { name: true } } },
    orderBy: [{ campusId: "asc" }, { displayOrder: "asc" }],
  });
  const sheet = XLSX.utils.aoa_to_sheet([
    ["지점", "강좌 이름", "강의시간", "담당", "공개 상태"],
    ...courses.map((course) => [
      course.campus.name,
      course.title,
      course.scheduleText ?? "",
      course.ownerLabel ?? "",
      course.publicationStatus === "PUBLISHED" ? "공개" : "임시저장",
    ]),
  ]);
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "시간표 백업");
  return XLSX.write(book, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
}
