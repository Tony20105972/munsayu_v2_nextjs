import "server-only";

import * as XLSX from "xlsx";
import { COURSE_PRIVACY_CONSENT, EVENT_PRIVACY_CONSENT, courseApplicationSchema, eventReservationSchema, type CourseApplicationInput, type EventReservationInput } from "@/lib/contracts/applications";
import { db } from "@/server/db";

export const APPLICATION_IMPORT_MAX_BYTES = 1024 * 1024;
type Kind = "course" | "event";
export type ImportIssue = { row: number; kind: "형식" | "필수값" | "중복"; reason: string };
export type ImportPreview = { total: number; valid: number; duplicates: number; invalid: number; issues: ImportIssue[] };
type Parsed = { row: number; value: CourseApplicationInput | EventReservationInput };

const aliases: Record<string, string[]> = {
  name: ["이름", "학부모이름", "보호자이름", "신청자", "성명"], studentName: ["학생이름", "학생명"], phone: ["연락처", "휴대폰", "전화번호", "보호자연락처"], schoolName: ["학교", "학교명"], department: ["과정", "희망수강과정", "수강과정"], grade: ["학년"], attendeeCount: ["참석인원", "인원", "참석자수"],
};
const normalize = (value: unknown) => String(value ?? "").replace(/[\s_\-()]/g, "").toLowerCase();
function column(row: Record<string, unknown>, key: string): string {
  const targets = aliases[key].map(normalize);
  const found = Object.entries(row).find(([header]) => targets.includes(normalize(header)));
  return found ? String(found[1] ?? "").trim() : "";
}

async function readRows(file: File): Promise<Record<string, unknown>[]> {
  if (file.size === 0) throw new Error("빈 파일은 가져올 수 없습니다.");
  if (file.size > APPLICATION_IMPORT_MAX_BYTES) throw new Error("파일은 1MB 이하만 가져올 수 있습니다.");
  const name = file.name.toLowerCase();
  if (!/\.(xlsx|csv|xls)$/.test(name)) throw new Error(".xlsx, .csv, .xls 파일만 가져올 수 있습니다.");
  const book = XLSX.read(Buffer.from(await file.arrayBuffer()), { type: "buffer", raw: false });
  const sheet = book.Sheets[book.SheetNames[0]];
  if (!sheet) throw new Error("읽을 수 있는 표가 없습니다.");
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "", raw: false });
}

async function parse(file: File, kind: Kind, targetId: string): Promise<{ rows: Parsed[]; preview: ImportPreview }> {
  const source = await readRows(file); const issues: ImportIssue[] = []; const rows: Parsed[] = [];
  const duplicateKeys = new Set<string>();
  if (kind === "course") {
    const existing = await db.courseApplication.findMany({ where: { courseId: targetId }, select: { studentName: true, guardianPhone: true, schoolName: true } });
    for (const entry of existing) duplicateKeys.add(`${normalize(entry.studentName)}|${normalize(entry.guardianPhone)}|${normalize(entry.schoolName)}`);
  } else {
    const existing = await db.eventReservation.findMany({ where: { eventId: targetId }, select: { name: true, phone: true } });
    for (const entry of existing) duplicateKeys.add(`${normalize(entry.name)}|${normalize(entry.phone)}`);
  }
  for (const [index, sourceRow] of source.entries()) {
    const row = index + 2;
    const common = { idempotencyKey: crypto.randomUUID(), privacyConsent: true };
    const value: Record<string, unknown> = kind === "course" ? { ...common, courseId: targetId, studentName: column(sourceRow, "name") || column(sourceRow, "studentName"), guardianPhone: column(sourceRow, "phone"), schoolName: column(sourceRow, "schoolName"), department: column(sourceRow, "department"), grade: column(sourceRow, "grade") } : { ...common, eventId: targetId, name: column(sourceRow, "name"), studentName: column(sourceRow, "studentName") || column(sourceRow, "name"), phone: column(sourceRow, "phone"), grade: column(sourceRow, "grade"), attendeeCount: column(sourceRow, "attendeeCount") || "1" };
    const checked = kind === "course" ? courseApplicationSchema.safeParse(value) : eventReservationSchema.safeParse(value);
    if (!checked.success) { issues.push({ row, kind: "필수값", reason: checked.error.issues[0]?.message ?? "입력값이 올바르지 않습니다." }); continue; }
    const key = kind === "course" ? `${normalize(column(sourceRow, "name") || column(sourceRow, "studentName"))}|${normalize(column(sourceRow, "phone"))}|${normalize(column(sourceRow, "schoolName"))}` : `${normalize(column(sourceRow, "name"))}|${normalize(column(sourceRow, "phone"))}`;
    if (duplicateKeys.has(key)) { issues.push({ row, kind: "중복", reason: "같은 대상의 이름·연락처가 이미 있습니다." }); continue; }
    duplicateKeys.add(key); rows.push({ row, value: checked.data });
  }
  const duplicates = issues.filter((issue) => issue.kind === "중복").length;
  return { rows, preview: { total: source.length, valid: rows.length, duplicates, invalid: issues.length - duplicates, issues } };
}

export async function previewApplicationImport(file: File, kind: Kind, targetId: string): Promise<ImportPreview> { return (await parse(file, kind, targetId)).preview; }
export async function commitApplicationImport(file: File, kind: Kind, targetId: string): Promise<ImportPreview> {
  const { rows, preview } = await parse(file, kind, targetId);
  if (rows.length === 0) return preview;
  await db.$transaction(rows.map(({ value }) => {
    if (kind === "course") { const value0 = value as CourseApplicationInput; return db.courseApplication.create({ data: { courseId: value0.courseId, studentName: value0.studentName, guardianPhone: value0.guardianPhone, schoolName: value0.schoolName, department: value0.department, grade: value0.grade, idempotencyKey: value0.idempotencyKey, privacyConsentAt: new Date(), retentionPolicyVersion: COURSE_PRIVACY_CONSENT.policyVersion } }); }
    const value0 = value as EventReservationInput; return db.eventReservation.create({ data: { eventId: value0.eventId, name: value0.name, studentName: value0.studentName, phone: value0.phone, grade: value0.grade, attendeeCount: value0.attendeeCount, idempotencyKey: value0.idempotencyKey, privacyConsentAt: new Date(), retentionPolicyVersion: EVENT_PRIVACY_CONSENT.policyVersion } });
  }));
  return preview;
}

export function applicationImportTemplate(kind: Kind): ArrayBuffer {
  const headers = kind === "course" ? ["이름", "연락처", "학교", "과정", "학년"] : ["이름", "학생 이름", "연락처", "학년", "참석 인원"];
  const sheet = XLSX.utils.aoa_to_sheet([headers]); const book = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(book, sheet, kind === "course" ? "강좌 신청" : "설명회 예약");
  return XLSX.write(book, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
}
