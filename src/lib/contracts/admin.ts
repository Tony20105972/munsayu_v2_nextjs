import { z } from "zod";
import {
  cuidLikeIdSchema,
  paginationSchema,
  personNameSchema,
  phoneSchema,
} from "./common";
import { ACCOUNT_STATUSES, emailSchema, loginIdSchema, passwordSchema } from "./auth";
import { elementaryGradeSchema } from "./applications";

/**
 * 관리자 기능(AD-002~AD-008, AD-012, AD-013)의 입력 계약.
 * 역할은 단일 ADMIN이고 권한은 매 요청 서버에서 확인한다. (D5, BLUEPRINT 7장)
 */

/** 설명회 상태 목록은 데이터로 관리하고 관리자가 직접 바꾼다. 자동 전환은 없다. (ASM-001) */
export const DEFAULT_EVENT_STATUS_LABELS = ["접수중", "마감임박", "접수마감"] as const;

export const eventStatusOptionSchema = z.object({
  label: z.string().trim().min(1).max(20),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  /** true면 새 예약을 받지 않는다. */
  isClosed: z.coerce.boolean().default(false),
});
export type EventStatusOptionInput = z.infer<typeof eventStatusOptionSchema>;

/** 관리코드는 자동 생성하되 관리자가 고칠 수 있다. (ASM-005) */
export const managementCodeSchema = z.string().trim().min(1).max(30);

export const eventUpsertSchema = z.object({
  campusId: cuidLikeIdSchema.nullable().default(null),
  posterMediaId: cuidLikeIdSchema.nullable().default(null),
  managementCode: managementCodeSchema,
  title: z.string().trim().min(2).max(120),
  startsAt: z.coerce.date(),
  venue: z.string().trim().max(120).nullable().default(null),
  speaker: z.string().trim().max(60).nullable().default(null),
  detailBody: z.string().trim().max(5000).nullable().default(null),
  noticeBody: z.string().trim().max(3000).nullable().default(null),
  displayOrder: z.coerce.number().int().min(0).max(9999).default(0),
  statusOptionId: cuidLikeIdSchema,
});
export type EventUpsertInput = z.infer<typeof eventUpsertSchema>;

/** 임시저장은 공개 전 작성본이므로 공개 필수값을 요구하지 않는다. */
export const eventDraftSchema = z.object({
  campusId: cuidLikeIdSchema.nullable().default(null),
  posterMediaId: cuidLikeIdSchema.nullable().default(null),
  managementCode: z.string().trim().max(30).default(""),
  title: z.string().trim().max(120).default(""),
  startsAt: z.coerce.date().nullable().default(null),
  venue: z.string().trim().max(120).nullable().default(null),
  speaker: z.string().trim().max(60).nullable().default(null),
  detailBody: z.string().trim().max(5000).nullable().default(null),
  noticeBody: z.string().trim().max(3000).nullable().default(null),
  displayOrder: z.coerce.number().int().min(0).max(9999).default(0),
  statusOptionId: cuidLikeIdSchema.nullable().default(null),
});
export type EventDraftInput = z.infer<typeof eventDraftSchema>;

export const eventStatusChangeSchema = z.object({
  eventId: cuidLikeIdSchema,
  statusOptionId: cuidLikeIdSchema,
});
export type EventStatusChangeInput = z.infer<typeof eventStatusChangeSchema>;

const courseFieldsSchema = z.object({
  sectionTitle: z.string().trim().max(120).nullable().default(null),
  gradeTitle: z.string().trim().max(60).nullable().default(null),
  scheduleText: z.string().trim().max(120).nullable().default(null),
  startDate: z.coerce.date().nullable().default(null),
  endDate: z.coerce.date().nullable().default(null),
  ownerLabel: z.string().trim().max(40).nullable().default(null),
  detailBody: z.string().trim().max(5000).nullable().default(null),
  displayOrder: z.coerce.number().int().min(0).max(9999).default(0),
  /** 강좌는 접수중/접수마감만 있고 관리자가 직접 바꾼다. (Q-ADM-05 답변) */
  intakeOpen: z.coerce.boolean().default(true),
});
function validateCourseDates(value: { startDate: Date | null; endDate: Date | null }, context: z.RefinementCtx) {
  if (value.startDate && value.endDate && value.endDate < value.startDate) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["endDate"], message: "종료일은 개강일보다 빠를 수 없습니다." });
  }
}
export const courseUpsertSchema = courseFieldsSchema.extend({ campusId: cuidLikeIdSchema, title: z.string().trim().min(2).max(120) }).superRefine(validateCourseDates);
export type CourseUpsertInput = z.infer<typeof courseUpsertSchema>;

export const courseDraftSchema = courseFieldsSchema.extend({ campusId: cuidLikeIdSchema.nullable().default(null), title: z.string().trim().max(120).default("") }).superRefine(validateCourseDates);
export type CourseDraftInput = z.infer<typeof courseDraftSchema>;

export const courseIntakeChangeSchema = z.object({
  courseId: cuidLikeIdSchema,
  intakeOpen: z.coerce.boolean(),
});
export type CourseIntakeChangeInput = z.infer<typeof courseIntakeChangeSchema>;

export const instructorUpsertSchema = z.object({
  name: personNameSchema,
  profileCode: z.string().trim().min(1).max(40),
  bio: z.string().trim().max(2000).nullable().default(null),
  position: z.string().trim().max(40).nullable().default(null),
  /** AD-015 보관함의 사진 id. 비우면 공개 화면이 기본 이미지를 쓴다. */
  photoMediaId: cuidLikeIdSchema.nullable().default(null),
});
export type InstructorUpsertInput = z.infer<typeof instructorUpsertSchema>;

/** 팀 자체의 생성 입력. 팀은 이름만 갖는다. */
export const instructorTeamCreateSchema = z.object({
  name: z.string().trim().min(2).max(40),
});
export type InstructorTeamCreateInput = z.infer<typeof instructorTeamCreateSchema>;

/** 한 강사가 여러 팀에 소속될 수 있고 팀별 노출 순서를 둔다. (ASM-003) */
export const instructorTeamMembershipSchema = z.object({
  instructorId: cuidLikeIdSchema,
  teamId: cuidLikeIdSchema,
  displayOrder: z.coerce.number().int().min(0).max(999).default(0),
});
export type InstructorTeamMembershipInput = z.infer<
  typeof instructorTeamMembershipSchema
>;

/** 팀 소속 해제는 복합 키로 지정한다. */
export const instructorTeamMembershipDeleteSchema = z.object({
  instructorId: cuidLikeIdSchema,
  teamId: cuidLikeIdSchema,
});
export type InstructorTeamMembershipDeleteInput = z.infer<
  typeof instructorTeamMembershipDeleteSchema
>;

/** 관리자 강좌 목록 필터. `intakeOpen`은 쿼리 문자열이라 문자열에서 변환한다. */
export const adminCourseListSchema = paginationSchema.extend({
  campusId: cuidLikeIdSchema.optional(),
  intakeOpen: z
    .enum(["true", "false"])
    .transform((value) => value === "true")
    .optional(),
});
export type AdminCourseListInput = z.infer<typeof adminCourseListSchema>;

export const memberSearchSchema = paginationSchema.extend({
  /** 아이디 또는 이름 일부. 로그에는 남기지 않는다. */
  keyword: z.string().trim().max(40).optional(),
  status: z.enum(ACCOUNT_STATUSES).optional(),
});
export type MemberSearchInput = z.infer<typeof memberSearchSchema>;

export const memberStatusChangeSchema = z.object({
  userId: cuidLikeIdSchema,
  status: z.enum(ACCOUNT_STATUSES),
});
export type MemberStatusChangeInput = z.infer<typeof memberStatusChangeSchema>;

/** 관리자가 관리자 계정을 추가·삭제한다. 역할 구분은 없다. (Q-ADM-10 답변, D5) */
export const adminAccountCreateSchema = z.object({
  loginId: loginIdSchema,
  password: passwordSchema,
  name: personNameSchema,
  email: emailSchema,
  phone: phoneSchema,
});
export type AdminAccountCreateInput = z.infer<typeof adminAccountCreateSchema>;

export const adminAccountDeleteSchema = z.object({ userId: cuidLikeIdSchema });
export type AdminAccountDeleteInput = z.infer<typeof adminAccountDeleteSchema>;

/**
 * AD-016 다른 관리자의 비밀번호 초기화.
 *
 * 새 비밀번호를 **받지 않는다.** 서버가 임시 비밀번호를 만들어 한 번만 보여 주고,
 * 대상 계정은 다음 로그인 때 변경을 강제받는다. 누르는 사람이 값을 고르면 그 값이
 * 폼·기록·화면에 남고, 사람이 고른 값은 대개 약하다.
 */
export const adminPasswordResetSchema = z.object({ userId: cuidLikeIdSchema });
export type AdminPasswordResetInput = z.infer<typeof adminPasswordResetSchema>;

export const APPLICATION_STATUSES = ["PENDING", "CONFIRMED", "CANCELLED"] as const;

/** 신청 목록 필터. CSV는 이 필터 결과 전체를 내보낸다. (ASM-006) */
export const applicationFilterSchema = paginationSchema.extend({
  kind: z.enum(["course", "event"]).default("course"),
  campusId: cuidLikeIdSchema.optional(),
  courseId: cuidLikeIdSchema.optional(),
  eventId: cuidLikeIdSchema.optional(),
  status: z.enum(APPLICATION_STATUSES).optional(),
  grade: elementaryGradeSchema.optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});
export type ApplicationFilterInput = z.infer<typeof applicationFilterSchema>;

/** CSV 내보내기는 목록 필터와 같은 조건을 받고 감사기록을 남긴다. (AD-013, ASM-006) */
export const applicationExportSchema = applicationFilterSchema
  .omit({
    page: true,
    pageSize: true,
  })
  .extend({
    /** 명단 화면의 「중복 포함해서 보기」와 같은 값. 기본은 첫 신청 1건만 낸다. */
    includeDuplicates: z
      .enum(["0", "1"])
      .default("0")
      .transform((value) => value === "1"),
  });
export type ApplicationExportInput = z.infer<typeof applicationExportSchema>;

/** 마스킹 상태의 단건 상세 조회. 원문 조회(reveal)와 달리 감사기록을 남기지 않는다. */
export const applicationDetailSchema = z.object({
  kind: z.enum(["course", "event"]),
  applicationId: cuidLikeIdSchema,
});
export type ApplicationDetailInput = z.infer<typeof applicationDetailSchema>;

/** 원문(마스킹 해제) 조회도 감사기록 대상이다. (AD-013) */
export const applicationRevealSchema = z.object({
  kind: z.enum(["course", "event"]),
  applicationId: cuidLikeIdSchema,
});
export type ApplicationRevealInput = z.infer<typeof applicationRevealSchema>;

/** 보존 설정의 표시 문구는 동의 문구와 같은 값을 쓴다. (ASM-009, BZ-002) */
export const privacyRetentionSettingSchema = z.object({
  courseRetentionPolicy: z.string().trim().min(2).max(200),
  eventRetentionPolicy: z.string().trim().min(2).max(200),
  /** Phase 5에서 추가된 신청 종류. 표시 문구와 파기 기준이 같은 값을 쓴다. (BZ-002) */
  consultationRetentionPolicy: z.string().trim().min(2).max(200),
  instructorRetentionPolicy: z.string().trim().min(2).max(200),
  smsRetentionPolicy: z.string().trim().min(2).max(200),
  /** 자동 파기 기본값은 꺼짐이다. */
  automaticPurgeEnabled: z.coerce.boolean().default(false),
});
export type PrivacyRetentionSettingInput = z.infer<
  typeof privacyRetentionSettingSchema
>;

/** 강좌 종강·설명회 종료 안내가 끝나면 관리자가 파기 대상 시각을 설정한다. (ASM-009) */
export const PURGE_KINDS = [
  "course",
  "event",
  "consultation",
  "instructor",
  "sms",
] as const;

export const purgeEligibilitySchema = z.object({
  kind: z.enum(PURGE_KINDS),
  applicationIds: z.array(cuidLikeIdSchema).min(1).max(500),
  purgeEligibleAt: z.coerce.date(),
});
export type PurgeEligibilityInput = z.infer<typeof purgeEligibilitySchema>;

/** 수동 파기와 예약 실행 경로가 같은 입력을 쓴다. 예약 실행은 비밀값으로 보호한다. (AD-013) */
export const purgeRunSchema = z.object({
  /** true면 대상 건수만 세고 실제로 지우지 않는다. */
  dryRun: z.coerce.boolean().default(true),
});
export type PurgeRunInput = z.infer<typeof purgeRunSchema>;

export const AUDIT_ACTIONS = [
  "PII_VIEW",
  "CSV_EXPORT",
  "PII_PURGE",
  "PURGE_SCHEDULE_SET",
  "ADMIN_ACCOUNT_CREATE",
  "ADMIN_ACCOUNT_DELETE",
  "MEMBER_STATUS_CHANGE",
  "RETENTION_SETTING_CHANGE",
  /** AD-011 제출 서류 내려받기. 내려받을 때마다 남긴다. */
  "RESUME_DOWNLOAD",
  /** AD-014 레거시 공지 가져오기 실행. */
  "NOTICE_IMPORT",
  /** AD-015 사진 올리기·바꾸기·지우기·숨기기. 누가 언제 했는지 남긴다. */
  "MEDIA_UPLOAD",
  "MEDIA_UPDATE",
  "MEDIA_DELETE",
  /** 기존 사이트 사진은 지울 수 없어 숨기기로 목록·사진 고르기에서 뺀다. */
  "MEDIA_HIDE",
  "MEDIA_UNHIDE",
  /** AD-016 본인이 자기 비밀번호를 바꿨다. */
  "PASSWORD_CHANGE",
  /** AD-016 관리자가 다른 관리자의 비밀번호를 초기화했다. */
  "ADMIN_PASSWORD_RESET",
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

/** 관리자 목록 1건. 이름·연락처는 기본으로 가린 값이다. (BLUEPRINT 10장) */
export type AdminApplicationRow = {
  kind: "course" | "event";
  id: string;
  maskedName: string;
  maskedPhone: string;
  status: (typeof APPLICATION_STATUSES)[number];
  title: string;
  campusName: string | null;
  grade: string;
  department: string | null;
  attendeeCount: number | null;
  appliedAt: string;
  purgeEligibleAt: string | null;
};

export type AdminApplicationList = {
  items: AdminApplicationRow[];
  total: number;
  page: number;
  pageSize: number;
};

/**
 * 강좌 반별 명단·설명회 명단의 원문(마스킹 안 함) 1건.
 * 이 명단은 이름·연락처를 가리지 않고 바로 보여 준다(관리자 업무 감사 [승인] B항).
 * 명단을 열 때마다 서버가 PII 조회 기록을 남긴다.
 */
export type AdminApplicationDetailRow = {
  kind: "course" | "event";
  id: string;
  /** 같은 반·같은 설명회 안에서만 중복을 묶기 위한 화면 전용 식별자(courseId/eventId). */
  applicationGroupId: string;
  name: string;
  phone: string;
  schoolName: string | null;
  status: (typeof APPLICATION_STATUSES)[number];
  title: string;
  campusName: string | null;
  grade: string;
  department: string | null;
  attendeeCount: number | null;
  appliedAt: string;
  purgeEligibleAt: string | null;
  contactedAt: string | null;
  contactNote: string | null;
};

export type AdminApplicationDetailList = {
  items: AdminApplicationDetailRow[];
  total: number;
};

/** 관리자 업무 감사 [승인] A항 — 신청·예약·상담·강사지원·알림신청 공통 연락 체크·메모. */
export const APPLICATION_CONTACT_KINDS = [
  "course",
  "event",
  "consultation",
  "instructor",
  "sms",
] as const;
export type ApplicationContactKind = (typeof APPLICATION_CONTACT_KINDS)[number];

export const applicationContactSchema = z.object({
  kind: z.enum(APPLICATION_CONTACT_KINDS),
  id: cuidLikeIdSchema,
  contacted: z.coerce.boolean(),
  note: z.string().trim().max(200).nullable().default(null),
});
export type ApplicationContactInput = z.infer<typeof applicationContactSchema>;

/** AD-005 설명회 집계: 예약 건수와 참석 인원 합계를 따로 센다. (EV-ADM-03) */
export type EventReservationTotals = {
  eventId: string;
  reservationCount: number;
  attendeeTotal: number;
};

/* ------------------------------------------------------------------ *
 * Phase 5 추가 관리자 계약 — AD-009 입학진단·상담, AD-010 설명회 알림,
 * AD-011 강사 지원, AD-014 공지사항. (EV-ADM-08~11, EV-0013, EV-0014)
 * ------------------------------------------------------------------ */

/** EV-ADM-08의 처리 상태 선택 상자. 화면 문구와 저장 값을 한 곳에서 짝짓는다. */
export const CONSULTATION_STATUSES = ["PENDING", "COMPLETED", "CANCELLED"] as const;
export type ConsultationStatusValue = (typeof CONSULTATION_STATUSES)[number];

export const CONSULTATION_STATUS_LABELS: Record<ConsultationStatusValue, string> = {
  PENDING: "대기",
  COMPLETED: "상담완료",
  CANCELLED: "신청취소",
};

/** 상담 유형 기본 목록. 관리자가 추가·수정할 수 있다. (EV-ADM-08) // ASM-083 */
export const DEFAULT_CONSULTATION_TYPES = [
  "COSMO 스펙트럼 진단평가 예약",
  "일반 상담",
] as const;

/** EV-ADM-08의 검색은 `학부모 성함`이고, 연락처 검색은 사용자 지시로 추가했다. */
export const consultationFilterSchema = paginationSchema.extend({
  status: z.enum(CONSULTATION_STATUSES).optional(),
  /** 학부모 성함 또는 연락처 일부. 감사기록에는 값을 남기지 않는다. (AD-013) */
  keyword: z.string().trim().max(40).optional(),
  consultationTypeId: cuidLikeIdSchema.optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  /** 관리자 업무 감사 [승인] A항 — 「연락 안 한 것만」 필터. */
  uncontactedOnly: z.coerce.boolean().optional(),
});
export type ConsultationFilterInput = z.infer<typeof consultationFilterSchema>;

export const consultationExportSchema = consultationFilterSchema.omit({
  page: true,
  pageSize: true,
});
export type ConsultationExportInput = z.infer<typeof consultationExportSchema>;

/** EV-ADM-08 `선택수정`: 고른 건의 처리 상태를 한 번에 바꾼다. */
export const consultationStatusChangeSchema = z.object({
  applicationIds: z.array(cuidLikeIdSchema).min(1).max(500),
  status: z.enum(CONSULTATION_STATUSES),
});
export type ConsultationStatusChangeInput = z.infer<
  typeof consultationStatusChangeSchema
>;

/** EV-ADM-08 `선택삭제`: 행 자체를 지운다. 파기(비식별화)와 다르다. */
export const consultationDeleteSchema = z.object({
  applicationIds: z.array(cuidLikeIdSchema).min(1).max(500),
});
export type ConsultationDeleteInput = z.infer<typeof consultationDeleteSchema>;

export const consultationTypeUpsertSchema = z.object({
  id: cuidLikeIdSchema.optional(),
  label: z.string().trim().min(1).max(60),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  isActive: z.coerce.boolean().default(true),
});
export type ConsultationTypeUpsertInput = z.infer<typeof consultationTypeUpsertSchema>;

/** 강사 지원 상태 기본 목록. 관리자가 추가·수정할 수 있다. (EV-ADM-09) // ASM-087 */
export const DEFAULT_INSTRUCTOR_APPLICATION_STATUSES = [
  "접수",
  "검토중",
  "완료",
] as const;

export const instructorApplicationFilterSchema = paginationSchema.extend({
  /** EV-ADM-09의 검색 항목은 `강사 실명` 하나다. */
  keyword: z.string().trim().max(40).optional(),
  status: z.string().trim().max(20).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  /** 관리자 업무 감사 [승인] A항 — 「연락 안 한 것만」 필터. */
  uncontactedOnly: z.coerce.boolean().optional(),
});
export type InstructorApplicationFilterInput = z.infer<
  typeof instructorApplicationFilterSchema
>;

export const instructorApplicationExportSchema = instructorApplicationFilterSchema.omit(
  {
    page: true,
    pageSize: true,
  },
);
export type InstructorApplicationExportInput = z.infer<
  typeof instructorApplicationExportSchema
>;

export const instructorApplicationStatusChangeSchema = z.object({
  applicationIds: z.array(cuidLikeIdSchema).min(1).max(500),
  status: z.string().trim().min(1).max(20),
});
export type InstructorApplicationStatusChangeInput = z.infer<
  typeof instructorApplicationStatusChangeSchema
>;

export const instructorApplicationDeleteSchema = z.object({
  applicationIds: z.array(cuidLikeIdSchema).min(1).max(500),
});
export type InstructorApplicationDeleteInput = z.infer<
  typeof instructorApplicationDeleteSchema
>;

/** 제출 서류 내려받기. 공개 주소를 만들지 않고 이 경로로만 내보내며 기록을 남긴다. (AD-013) */
export const RESUME_DOCUMENT_KINDS = ["resume", "portfolio"] as const;
export const instructorApplicationDownloadSchema = z.object({
  applicationId: cuidLikeIdSchema,
  document: z.enum(RESUME_DOCUMENT_KINDS).default("resume"),
});
export type InstructorApplicationDownloadInput = z.infer<
  typeof instructorApplicationDownloadSchema
>;

export const instructorStatusOptionUpsertSchema = z.object({
  id: cuidLikeIdSchema.optional(),
  label: z.string().trim().min(1).max(20),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  isActive: z.coerce.boolean().default(true),
});
export type InstructorStatusOptionUpsertInput = z.infer<
  typeof instructorStatusOptionUpsertSchema
>;

/** AD-014 공지사항. 본문 HTML은 서버에서 허용 목록으로 정리한 뒤 저장한다. */
export const NOTICE_STATUSES = ["DRAFT", "PUBLISHED"] as const;
export type NoticeStatusValue = (typeof NOTICE_STATUSES)[number];

export const noticeUpsertSchema = z.object({
  id: cuidLikeIdSchema.optional(),
  title: z.string().trim().min(2).max(200),
  /** 정리 전 원문. 저장 전에 반드시 서버 정리를 거친다. */
  body: z.string().max(200_000),
  isPinned: z.coerce.boolean().default(false),
  status: z.enum(NOTICE_STATUSES).default("DRAFT"),
  /** 비우면 게시 시점의 현재 시각을 쓴다. */
  publishedAt: z.coerce.date().nullable().default(null),
});
export type NoticeUpsertInput = z.infer<typeof noticeUpsertSchema>;

export const noticeAdminListSchema = paginationSchema.extend({
  status: z.enum(NOTICE_STATUSES).optional(),
  keyword: z.string().trim().max(60).optional(),
});
export type NoticeAdminListInput = z.infer<typeof noticeAdminListSchema>;

export const noticeDeleteSchema = z.object({
  noticeIds: z.array(cuidLikeIdSchema).min(1).max(100),
});
export type NoticeDeleteInput = z.infer<typeof noticeDeleteSchema>;

/** 목록에서 바로 게시 상태를 바꾼다(관리자 업무 감사 과제 2). */
export const noticeStatusChangeSchema = z.object({
  noticeId: cuidLikeIdSchema,
  status: z.enum(NOTICE_STATUSES),
});
export type NoticeStatusChangeInput = z.infer<typeof noticeStatusChangeSchema>;

/** AD-010 설명회 알림 신청 내역(레거시 `문자신청내역`). 발송 기능은 없다. */
export const smsSubscriptionFilterSchema = paginationSchema.extend({
  keyword: z.string().trim().max(40).optional(),
  grade: elementaryGradeSchema.optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  /** 관리자 업무 감사 [승인] A항 — 「연락 안 한 것만」 필터. */
  uncontactedOnly: z.coerce.boolean().optional(),
});
export type SmsSubscriptionFilterInput = z.infer<typeof smsSubscriptionFilterSchema>;

export const smsSubscriptionExportSchema = smsSubscriptionFilterSchema.omit({
  page: true,
  pageSize: true,
});
export type SmsSubscriptionExportInput = z.infer<typeof smsSubscriptionExportSchema>;

export const smsSubscriptionDeleteSchema = z.object({
  subscriptionIds: z.array(cuidLikeIdSchema).min(1).max(500),
});
export type SmsSubscriptionDeleteInput = z.infer<typeof smsSubscriptionDeleteSchema>;

/**
 * 관리자가 바꾸는 사이트 설정. `AppSetting` 한 테이블에 키·값으로 둔다.
 * - 진단 신청 버튼이 열 구글 폼 주소 // ASM-082
 * - `/sub/Recruit` 메뉴 노출 // ASM-088
 * - 제출 서류 용량 상한 // ASM-085
 */
export const SITE_SETTING_KEYS = {
  diagnosisCtaExternalUrl: "diagnosis.cta.externalUrl",
  recruitMenuVisible: "recruit.menu.visible",
  resumeMaxBytes: "recruit.resume.maxBytes",
  /** AD-015 사진 한 장의 용량 상한. */
  mediaMaxUploadBytes: "media.upload.maxBytes",
} as const;

export const siteSettingsSchema = z.object({
  /** 「문해력 진단 신청」 버튼이 열 구글 폼 주소. 사이트 안에는 신청 폼을 두지 않는다. */
  diagnosisCtaExternalUrl: z.string().trim().url().max(500),
  recruitMenuVisible: z.coerce.boolean(),
  resumeMaxBytes: z.coerce
    .number()
    .int()
    .min(1024 * 1024)
    .max(50 * 1024 * 1024),
  /** AD-015 사진 용량 상한. 기본 20MB. */
  mediaMaxUploadBytes: z.coerce
    .number()
    .int()
    .min(1024 * 1024)
    .max(50 * 1024 * 1024),
});
export type SiteSettingsInput = z.infer<typeof siteSettingsSchema>;

/** 관리자 목록 1건들. 이름·연락처는 기본으로 가린 값이다. (BLUEPRINT 10장) */
export type AdminConsultationRow = {
  id: string;
  maskedGuardianName: string;
  maskedGuardianPhone: string;
  studentGrade: string;
  consultationType: string;
  /** 문의 내용은 본문 자체가 개인정보일 수 있어 목록에서는 있음/없음만 알린다. */
  hasInquiry: boolean;
  status: ConsultationStatusValue;
  appliedAt: string;
  purgeEligibleAt: string | null;
  contactedAt: string | null;
  contactNote: string | null;
};

export type AdminConsultationList = {
  items: AdminConsultationRow[];
  total: number;
  page: number;
  pageSize: number;
  /** EV-ADM-08 상단의 상태별 건수. */
  counts: { total: number; pending: number; completed: number; cancelled: number };
};

export type AdminInstructorApplicationRow = {
  id: string;
  maskedName: string;
  maskedPhone: string;
  maskedEducation: string;
  experienceYears: string;
  specialties: string[];
  hasResume: boolean;
  hasPortfolio: boolean;
  status: string;
  appliedAt: string;
  purgeEligibleAt: string | null;
  contactedAt: string | null;
  contactNote: string | null;
};

export type AdminInstructorApplicationList = {
  items: AdminInstructorApplicationRow[];
  total: number;
  page: number;
  pageSize: number;
};

export type AdminNoticeRow = {
  id: string;
  title: string;
  isPinned: boolean;
  status: NoticeStatusValue;
  publishedAt: string | null;
  legacyWrId: number | null;
  attachmentCount: number;
  updatedAt: string;
};

export type AdminNoticeList = {
  items: AdminNoticeRow[];
  total: number;
  page: number;
  pageSize: number;
};

export type AdminSmsSubscriptionRow = {
  id: string;
  grade: string;
  maskedStudentName: string;
  maskedSchoolName: string;
  maskedGuardianPhone: string;
  appliedAt: string;
  purgeEligibleAt: string | null;
  contactedAt: string | null;
  contactNote: string | null;
};

export type AdminSmsSubscriptionList = {
  items: AdminSmsSubscriptionRow[];
  total: number;
  page: number;
  pageSize: number;
};

/**
 * 관리자 업무 감사 [승인] B항 — 학년으로 거른 알림 신청의 연락처를 한 번에 복사한다.
 * 복사는 CSV 내보내기와 같은 등급으로 기록에 남긴다.
 */
export type SmsPhoneCopyResult = {
  phones: string[];
  count: number;
};
