import "server-only";
import type { Event, EventStatusOption } from "@prisma/client";
import type {
  EventDraftInput,
  EventStatusChangeInput,
  EventStatusOptionInput,
  EventUpsertInput,
} from "@/lib/contracts";
import { db } from "@/server/db";
import { conflict, notFound, validationFailed } from "@/server/errors";
import { summarizeFilter, writeAuditLog } from "@/server/services/audit";
import { assertMediaExists } from "@/server/services/media";

export type PublicEvent = {
  id: string;
  campusId: string | null;
  campusName: string | null;
  managementCode: string;
  title: string;
  startsAt: string;
  venue: string | null;
  speaker: string | null;
  detailBody: string | null;
  noticeBody: string | null;
  displayOrder: number;
  statusLabel: string;
  isClosed: boolean;
  posterMedia: { src: string; alt: string } | null;
  posterMediaId: string | null;
};

export type AdminEvent = PublicEvent & { publicationStatus: "DRAFT" | "PUBLISHED" };

/** PG-010 공개 설명회 목록. 상태 문구는 관리자가 고른 값을 그대로 보여 준다. (ASM-001) */
export async function listPublicEvents(options: {
  campusId?: string;
}): Promise<PublicEvent[]> {
  const events = await db.event.findMany({
    where: { publicationStatus: "PUBLISHED", ...(options.campusId ? { campusId: options.campusId } : {}) },
    orderBy: [{ displayOrder: "asc" }, { startsAt: "asc" }],
    include: {
      campus: { select: { name: true } },
      statusOption: { select: { label: true, isClosed: true } },
      posterMedia: { select: { url: true, alt: true } },
    },
  });

  return events.map((event) => ({
    id: event.id,
    campusId: event.campusId,
    campusName: event.campus?.name ?? null,
    managementCode: event.managementCode,
    title: event.title,
    startsAt: event.startsAt.toISOString(),
    venue: event.venue,
    speaker: event.speaker,
    detailBody: event.detailBody,
    noticeBody: event.noticeBody,
    displayOrder: event.displayOrder,
    statusLabel: event.statusOption.label,
    isClosed: event.statusOption.isClosed,
    posterMediaId: event.posterMediaId,
    posterMedia: event.posterMedia ? { src: event.posterMedia.url, alt: event.posterMedia.alt } : null,
  }));
}

/** 관리자만 임시저장까지 함께 본다. 공개 목록에는 절대 사용하지 않는다. */
export async function listAdminEvents(options: { campusId?: string }): Promise<AdminEvent[]> {
  const events = await db.event.findMany({
    where: options.campusId ? { campusId: options.campusId } : {},
    orderBy: [{ displayOrder: "asc" }, { startsAt: "asc" }, { createdAt: "asc" }],
    include: { campus: { select: { name: true } }, statusOption: { select: { label: true, isClosed: true } }, posterMedia: { select: { url: true, alt: true } } },
  });
  return events.map((event) => ({
    id: event.id, campusId: event.campusId, campusName: event.campus?.name ?? null,
    managementCode: event.managementCode, title: event.title, startsAt: event.startsAt.toISOString(),
    venue: event.venue, speaker: event.speaker, detailBody: event.detailBody, noticeBody: event.noticeBody, displayOrder: event.displayOrder, statusLabel: event.statusOption.label, isClosed: event.statusOption.isClosed,
    publicationStatus: event.publicationStatus,
    posterMediaId: event.posterMediaId, posterMedia: event.posterMedia ? { src: event.posterMedia.url, alt: event.posterMedia.alt } : null,
  }));
}

export async function listEventStatusOptions(): Promise<EventStatusOption[]> {
  return db.eventStatusOption.findMany({
    orderBy: [{ sortOrder: "asc" }, { label: "asc" }],
  });
}

export async function createEventStatusOption(
  input: EventStatusOptionInput,
): Promise<EventStatusOption> {
  const existing = await db.eventStatusOption.findUnique({
    where: { label: input.label },
    select: { id: true },
  });
  if (existing) throw conflict("같은 이름의 상태가 이미 있습니다.");

  return db.eventStatusOption.create({
    data: { label: input.label, sortOrder: input.sortOrder, isClosed: input.isClosed },
  });
}

async function assertStatusOptionExists(statusOptionId: string): Promise<void> {
  const option = await db.eventStatusOption.findUnique({
    where: { id: statusOptionId },
    select: { id: true },
  });
  if (!option) {
    throw validationFailed({ statusOptionId: ["상태를 찾을 수 없습니다."] });
  }
}

async function assertCampusExistsIfGiven(campusId: string | null): Promise<void> {
  if (!campusId) return;
  const campus = await db.campus.findUnique({
    where: { id: campusId },
    select: { id: true },
  });
  if (!campus) {
    throw validationFailed({ campusId: ["지점을 찾을 수 없습니다."] });
  }
}

export async function createEvent(input: EventUpsertInput): Promise<Event> {
  if (input.posterMediaId) await assertMediaExists(input.posterMediaId);
  await assertStatusOptionExists(input.statusOptionId);
  await assertCampusExistsIfGiven(input.campusId);

  const duplicate = await db.event.findUnique({
    where: { managementCode: input.managementCode },
    select: { id: true },
  });
  if (duplicate) throw conflict("같은 관리코드의 설명회가 이미 있습니다.");

  return db.event.create({
    data: {
      campusId: input.campusId,
      posterMediaId: input.posterMediaId,
      managementCode: input.managementCode,
      title: input.title,
      startsAt: input.startsAt,
      venue: input.venue,
      speaker: input.speaker,
      detailBody: input.detailBody,
      noticeBody: input.noticeBody,
      displayOrder: input.displayOrder,
      statusOptionId: input.statusOptionId,
    },
  });
}

export async function createEventDraft(input: EventDraftInput): Promise<Event> {
  if (input.posterMediaId) await assertMediaExists(input.posterMediaId);
  if (input.campusId) await assertCampusExistsIfGiven(input.campusId);
  if (input.statusOptionId) await assertStatusOptionExists(input.statusOptionId);
  const status = input.statusOptionId ?? (await db.eventStatusOption.findFirst({ orderBy: { sortOrder: "asc" }, select: { id: true } }))?.id;
  if (!status) throw validationFailed({ statusOptionId: ["임시저장하려면 설명회 상태를 하나 만들어야 합니다."] });
  return db.event.create({ data: { posterMediaId: input.posterMediaId, campusId: input.campusId, managementCode: input.managementCode || `DRAFT-${crypto.randomUUID()}`, title: input.title, startsAt: input.startsAt ?? new Date(0), venue: input.venue, speaker: input.speaker, detailBody: input.detailBody, noticeBody: input.noticeBody, displayOrder: input.displayOrder, statusOptionId: status, publicationStatus: "DRAFT" } });
}

export async function updateEvent(
  eventId: string,
  input: EventUpsertInput,
): Promise<Event> {
  if (input.posterMediaId) await assertMediaExists(input.posterMediaId);
  const existing = await db.event.findUnique({
    where: { id: eventId },
    select: { id: true },
  });
  if (!existing) throw notFound();
  await assertStatusOptionExists(input.statusOptionId);
  await assertCampusExistsIfGiven(input.campusId);

  const duplicate = await db.event.findFirst({
    where: { managementCode: input.managementCode, id: { not: eventId } },
    select: { id: true },
  });
  if (duplicate) throw conflict("같은 관리코드의 설명회가 이미 있습니다.");

  return db.event.update({
    where: { id: eventId },
    data: {
      campusId: input.campusId,
      posterMediaId: input.posterMediaId,
      managementCode: input.managementCode,
      title: input.title,
      startsAt: input.startsAt,
      venue: input.venue,
      speaker: input.speaker,
      detailBody: input.detailBody,
      noticeBody: input.noticeBody,
      displayOrder: input.displayOrder,
      statusOptionId: input.statusOptionId,
      publicationStatus: "PUBLISHED",
    },
  });
}

export async function updateEventDraft(eventId: string, input: EventDraftInput): Promise<Event> {
  if (input.posterMediaId) await assertMediaExists(input.posterMediaId);
  const existing = await db.event.findUnique({ where: { id: eventId }, select: { id: true } });
  if (!existing) throw notFound();
  if (input.campusId) await assertCampusExistsIfGiven(input.campusId);
  if (input.statusOptionId) await assertStatusOptionExists(input.statusOptionId);
  const status = input.statusOptionId ?? (await db.event.findUnique({ where: { id: eventId }, select: { statusOptionId: true } }))?.statusOptionId;
  return db.event.update({ where: { id: eventId }, data: { posterMediaId: input.posterMediaId, campusId: input.campusId, managementCode: input.managementCode || `DRAFT-${eventId}`, title: input.title, startsAt: input.startsAt ?? new Date(0), venue: input.venue, speaker: input.speaker, detailBody: input.detailBody, noticeBody: input.noticeBody, displayOrder: input.displayOrder, statusOptionId: status!, publicationStatus: "DRAFT" } });
}

/** 예약 기록도 명시 재확인 뒤 같은 트랜잭션에서 지운다. 감사기록에는 건수만 남긴다. */
export async function deleteEvent(eventId: string, actorUserId: string, deleteConfirmed: boolean): Promise<void> {
  const event = await db.event.findUnique({
    where: { id: eventId },
    select: { _count: { select: { reservations: true } } },
  });
  if (!event) throw notFound();
  if (!deleteConfirmed) throw conflict("예약 삭제를 확인한 뒤 삭제할 수 있습니다.");
  await db.$transaction(async (tx) => {
    const deleted = await tx.eventReservation.deleteMany({ where: { eventId } });
    await tx.event.delete({ where: { id: eventId } });
    await writeAuditLog({ actorUserId, action: "PII_PURGE", resourceType: "EventCascadeDelete", resourceId: eventId, filterSummary: summarizeFilter({ reservationDelete: true }, deleted.count) }, tx);
  });
}

/** AD-004 상태 변경은 관리자 수동 전환만 있다. 정원·인원에 따른 자동 전환은 없다. (ASM-001) */
export async function changeEventStatus(input: EventStatusChangeInput): Promise<Event> {
  const existing = await db.event.findUnique({
    where: { id: input.eventId },
    select: { id: true },
  });
  if (!existing) throw notFound();
  await assertStatusOptionExists(input.statusOptionId);

  return db.event.update({
    where: { id: input.eventId },
    data: { statusOptionId: input.statusOptionId },
  });
}

/** 설명회 공개 노출 순서만 일괄 갱신한다. */
export async function saveEventOrder(eventIds: string[]): Promise<void> {
  const count = await db.event.count({ where: { id: { in: eventIds } } });
  if (count !== eventIds.length || new Set(eventIds).size !== eventIds.length) throw validationFailed({ orderIds: ["설명회 순서 목록이 올바르지 않습니다."] });
  await db.$transaction(eventIds.map((id, index) => db.event.update({ where: { id }, data: { displayOrder: index + 1 } })));
}
