import * as XLSX from "xlsx";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocked = vi.hoisted(() => ({
  db: {
    course: {
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
      delete: vi.fn(),
    },
    instructor: { findMany: vi.fn() },
    instructorTeam: { findMany: vi.fn() },
    campus: { findUniqueOrThrow: vi.fn() },
    instructorTeamMembership: { count: vi.fn(), upsert: vi.fn() },
    auditLog: { create: vi.fn() },
    $transaction: vi.fn(),
  },
}));
vi.mock("@/server/db", () => ({ db: mocked.db }));

import {
  commitTimetableImport,
  previewTimetableImport,
  readTimetableWorkbook,
} from "@/server/services/timetable-import";

function workbook(sheets: Record<string, unknown[][]>): File {
  const book = XLSX.utils.book_new();
  for (const [name, rows] of Object.entries(sheets))
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(rows), name);
  return new File(
    [XLSX.write(book, { type: "array", bookType: "xlsx" })],
    "fixture.xlsx",
  );
}

describe("temporary timetable workbook reader", () => {
  beforeEach(() => vi.clearAllMocks());
  it("finds the header anywhere, stops at total, and normalizes undecided instructors", async () => {
    const file = workbook({
      대치점: [
        ["2027 배정"],
        [],
        [
          "요일",
          "시작 시간",
          "끝 시간",
          "학년",
          "반",
          "최소 인원",
          "최대 인원",
          "담당 강사",
          "비고",
        ],
        ["토", "19:00", "21:00", "예비초6", "논리반", "4", "8", "미정", "창가"],
        ["합계"],
      ],
      "전체 현황": [["무시"]],
    });
    const result = await readTimetableWorkbook(file);
    expect(result.issues).toEqual([]);
    expect(result.rows).toMatchObject([
      {
        campusName: "대치본원",
        title: "예비초6 논리반",
        ownerLabel: "담당 선생님 추후 안내",
        endTime: "21:00",
        minPeople: "4",
        maxPeople: "8",
      },
    ]);
  });

  it("reports the original row when a required value or time format is wrong", async () => {
    const file = workbook({
      분당점: [
        [
          "요일",
          "시작 시간",
          "학년",
          "반",
          "최소 인원",
          "최대 인원",
          "담당 강사",
          "비고",
        ],
        ["금", "25:00", "", "문해반", "1", "8", "가짜강사", ""],
      ],
    });
    const result = await readTimetableWorkbook(file);
    expect(result.rows).toEqual([]);
    expect(result.issues[0]).toMatchObject({ sheet: "분당점", row: 2 });
    expect(result.issues[0].reason).toContain("시작 시간");
    expect(result.issues[0].reason).toContain("학년");
  });

  it("requires xlsx and rejects files over 1MB", async () => {
    await expect(readTimetableWorkbook(new File(["x"], "fixture.csv"))).rejects.toThrow(
      ".xlsx",
    );
    await expect(
      readTimetableWorkbook(
        new File([new Uint8Array(1024 * 1024 + 1)], "fixture.xlsx"),
      ),
    ).rejects.toThrow("1MB");
  });

  it("classifies add/change/unchanged/hide, never deletes courses, and only adds instructor teams", async () => {
    mocked.db.course.findMany.mockResolvedValue([
      {
        id: "same",
        campus: { name: "대치본원" },
        title: "예비초6 논리반",
        gradeTitle: "예비초6",
        sectionTitle: "정규강좌",
        scheduleText: "토 19:00–21:00",
        ownerLabel: "가짜강사A",
        publicationStatus: "PUBLISHED",
      },
      {
        id: "change",
        campus: { name: "분당점" },
        title: "초5 독서반",
        gradeTitle: "초5",
        sectionTitle: "정규강좌",
        scheduleText: "금 17:00 시작",
        ownerLabel: "가짜강사B",
        publicationStatus: "PUBLISHED",
      },
      {
        id: "hide",
        campus: { name: "분당점" },
        title: "기존반",
        gradeTitle: "초4",
        sectionTitle: "정규강좌",
        scheduleText: "수 16:00 시작",
        ownerLabel: "가짜강사B",
        publicationStatus: "PUBLISHED",
      },
    ]);
    mocked.db.instructor.findMany.mockResolvedValue([
      { id: "teacher-a", name: "가짜강사A", photoMediaId: null, memberships: [] },
    ]);
    mocked.db.instructorTeam.findMany.mockResolvedValue([
      { id: "team-daechi", name: "대치팀" },
      { id: "team-bundang", name: "분당팀" },
    ]);
    const file = workbook({
      대치점: [
        [
          "요일",
          "시작 시간",
          "끝 시간",
          "학년",
          "반",
          "최소 인원",
          "최대 인원",
          "담당 강사",
          "비고",
        ],
        ["토", "19:00", "21:00", "예비초6", "논리반", "1", "8", "가짜강사A", ""],
        ["월", "18:00", "", "초4", "새반", "1", "8", "없는강사", ""],
      ],
      분당점: [
        [
          "요일",
          "시작 시간",
          "학년",
          "반",
          "최소 인원",
          "최대 인원",
          "담당 강사",
          "비고",
        ],
        ["금", "17:00", "초5", "독서반", "1", "8", "미정", ""],
      ],
    });
    const preview = await previewTimetableImport(file);
    expect([
      preview.additions.length,
      preview.changes.length,
      preview.unchanged.length,
      preview.hides.map((item) => item.courseId),
    ]).toEqual([1, 1, 1, ["hide"]]);
    expect(preview.instructors).toEqual(
      expect.arrayContaining([
        { name: "가짜강사A", connected: true },
        { name: "없는강사", connected: false },
      ]),
    );
    expect(preview.teamAdds).toEqual([
      {
        instructorId: "teacher-a",
        instructorName: "가짜강사A",
        teamId: "team-daechi",
        teamName: "대치팀",
      },
    ]);
    mocked.db.$transaction.mockImplementation(
      async (callback: (tx: typeof mocked.db) => unknown) => callback(mocked.db),
    );
    mocked.db.campus.findUniqueOrThrow.mockResolvedValue({ id: "campus-a" });
    mocked.db.instructorTeamMembership.count.mockResolvedValue(0);
    await commitTimetableImport(file, {
      hideCourseIds: ["hide"],
      addTeams: true,
      actorUserId: "admin",
    });
    expect(mocked.db.course.delete).not.toHaveBeenCalled();
    expect(mocked.db.course.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ data: { publicationStatus: "DRAFT" } }),
    );
    expect(mocked.db.instructorTeamMembership.upsert).toHaveBeenCalledTimes(1);
  });
});
