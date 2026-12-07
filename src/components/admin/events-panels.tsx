"use client";

import { InstructorPhotoField } from "@/components/admin/instructors-panels";
import type { MediaChoice } from "@/components/admin/media-panels";

import {
  AdminCheckboxField,
  AdminFieldGrid,
  AdminInlineSelect,
  AdminSelectField,
  AdminTextArea,
  AdminTextField,
  type AdminOption,
} from "@/components/admin/fields";
import {
  AdminActionForm,
  AdminConfirmButton,
  AdminInlineForm,
} from "@/components/admin/forms";
import {
  changeEventStatusAction,
  createEventAction,
  createEventStatusOptionAction,
  deleteEventAction,
  updateEventAction,
} from "@/lib/actions/admin";

/** AD-003 ~ AD-005 설명회 관리 화면의 입력 부분. */

export type EventFormDefaults = {
  eventId?: string;
  posterMediaId?: string | null;
  campusId: string | null;
  managementCode: string;
  title: string;
  /** `datetime-local` 값 (한국 시간) */
  startsAt: string;
  venue: string | null;
  speaker: string | null;
  detailBody: string | null;
  noticeBody: string | null;
  displayOrder: number;
  statusOptionId: string;
};

function EventFields({
  defaults,
  campusOptions,
  statusOptions,
  fieldErrors,
  photoChoices,
}: {
  defaults: EventFormDefaults;
  campusOptions: readonly AdminOption[];
  statusOptions: readonly AdminOption[];
  fieldErrors: Record<string, string[]>;
  photoChoices: readonly MediaChoice[];
}) {
  return (
    <AdminFieldGrid>
      <AdminTextField
        name="title"
        label="설명회 제목"
        defaultValue={defaults.title}
        autoComplete="off"
        required
        errors={fieldErrors.title}
      />
      <AdminTextField
        name="managementCode"
        label="관리 코드"
        hint="자동으로 채워 넣지만 직접 고칠 수 있습니다. 같은 코드는 쓸 수 없습니다."
        defaultValue={defaults.managementCode}
        autoComplete="off"
        required
        errors={fieldErrors.managementCode}
      />
      <AdminTextField
        name="startsAt"
        label="개최 일시"
        type="datetime-local"
        hint="한국 시간으로 입력합니다."
        defaultValue={defaults.startsAt}
        required
        errors={fieldErrors.startsAt}
      />
      <AdminSelectField
        name="campusId"
        label="지점"
        options={campusOptions}
        defaultValue={defaults.campusId ?? ""}
        placeholder="지점 없음(온라인·공통)"
        errors={fieldErrors.campusId}
      />
      <AdminTextField
        name="venue"
        label="장소"
        defaultValue={defaults.venue ?? ""}
        autoComplete="off"
        errors={fieldErrors.venue}
      />
      <AdminTextField
        name="speaker"
        label="초청 연사"
        defaultValue={defaults.speaker ?? ""}
        autoComplete="off"
        errors={fieldErrors.speaker}
      />
      <AdminTextField name="displayOrder" label="노출 순서" type="number" min={0} max={9999} defaultValue={String(defaults.displayOrder)} hint="숫자가 작을수록 위에 보입니다." errors={fieldErrors.displayOrder} />
      <AdminSelectField
        name="statusOptionId"
        label="상태"
        hint="상태는 관리자가 직접 바꿉니다. 인원이 차도 자동으로 바뀌지 않습니다."
        options={statusOptions}
        defaultValue={defaults.statusOptionId}
        required
        errors={fieldErrors.statusOptionId}
      />
      <div className="sm:col-span-2">
        <AdminTextArea name="detailBody" label="상세 내용" hint="첫 줄에 『대상: 초5, 초6, 중1』처럼 적으면 공개 화면 학년 칩으로 거를 수 있습니다(예비초6처럼 적어도 됩니다)." defaultValue={defaults.detailBody ?? ""} errors={fieldErrors.detailBody} />
      </div>
      <InstructorPhotoField name="posterMediaId" label="안내 이미지(포스터)" hint="목록 썸네일과 상세 화면 포스터로 쓰입니다. 세로 포스터를 권장합니다." choices={photoChoices} initialId={defaults.posterMediaId} />
      <div className="sm:col-span-2">
        <AdminTextArea name="noticeBody" label="안내 사항" hint="여러 줄로 입력할 수 있습니다." defaultValue={defaults.noticeBody ?? ""} errors={fieldErrors.noticeBody} />
      </div>
    </AdminFieldGrid>
  );
}

export function EventCreateForm({
  defaults,
  campusOptions,
  statusOptions,
  photoChoices,
}: {
  defaults: EventFormDefaults;
  campusOptions: readonly AdminOption[];
  statusOptions: readonly AdminOption[];
  photoChoices: readonly MediaChoice[];
}) {
  return (
    <AdminActionForm
      action={createEventAction}
      submitLabel="공개"
      secondarySubmitLabel="임시저장"
      successMessage="설명회를 저장했습니다."
      resetOnSuccess
    >
      {({ fieldErrors }) => (
        <EventFields
          defaults={defaults}
          campusOptions={campusOptions}
          statusOptions={statusOptions}
          fieldErrors={fieldErrors}
          photoChoices={photoChoices}
        />
      )}
    </AdminActionForm>
  );
}

export function EventEditForm({
  defaults,
  campusOptions,
  statusOptions,
  photoChoices,
}: {
  defaults: EventFormDefaults & { eventId: string };
  campusOptions: readonly AdminOption[];
  statusOptions: readonly AdminOption[];
  photoChoices: readonly MediaChoice[];
}) {
  return (
    <AdminActionForm
      action={updateEventAction}
      submitLabel="공개"
      secondarySubmitLabel="임시저장"
      successMessage="설명회를 저장했습니다."
    >
      {({ fieldErrors }) => (
        <>
          <input type="hidden" name="eventId" value={defaults.eventId} />
          <EventFields
            defaults={defaults}
            campusOptions={campusOptions}
            statusOptions={statusOptions}
            fieldErrors={fieldErrors}
            photoChoices={photoChoices}
          />
        </>
      )}
    </AdminActionForm>
  );
}

/** AD-004 목록에서 바로 상태를 바꾼다. (EV-ADM-03) */
export function EventStatusForm({
  eventId,
  statusOptionId,
  statusOptions,
}: {
  eventId: string;
  statusOptionId: string;
  statusOptions: readonly AdminOption[];
}) {
  return (
    <AdminInlineForm action={changeEventStatusAction} submitLabel="변경">
      <input type="hidden" name="eventId" value={eventId} />
      <AdminInlineSelect
        name="statusOptionId"
        label="설명회 상태"
        options={statusOptions}
        defaultValue={statusOptionId}
      />
    </AdminInlineForm>
  );
}

export function EventDeleteButton({
  eventId,
  title,
  reservationCount = 0,
}: {
  eventId: string;
  title: string;
  reservationCount?: number;
}) {
  return (
    <AdminConfirmButton
      action={deleteEventAction}
      hiddenFields={{ eventId }}
      buttonLabel="삭제"
      dialogTitle="설명회를 삭제하시겠습니까?"
      confirmLabel="삭제하기"
      requiresConfirmation={reservationCount > 0}
      confirmationLabel="예약도 함께 삭제되는 것을 확인했습니다."
      dialogBody={
        <>
          <p>
            <strong className="font-bold text-ink">{title}</strong> 을 지웁니다.
          </p>
          {reservationCount > 0 ? <><p>신청 {reservationCount}건도 함께 삭제됩니다. 되돌릴 수 없습니다.</p><a href={`/api/admin/applications/export?kind=event&eventId=${eventId}`} className="inline-flex rounded border border-line bg-canvas px-2 py-1 font-bold text-brand hover:bg-line/40">먼저 엑셀로 받기</a></> : <p>예약 기록이 없으므로 지울 수 있습니다. 되돌릴 수 없습니다.</p>}
        </>
      }
    />
  );
}

/** AD-004 상태 목록 자체를 늘린다. 상태는 데이터로 관리한다. (ASM-001) */
export function EventStatusOptionCreateForm() {
  return (
    <AdminActionForm
      action={createEventStatusOptionAction}
      submitLabel="상태 추가"
      successMessage="상태를 추가했습니다."
      resetOnSuccess
    >
      {({ fieldErrors }) => (
        <AdminFieldGrid>
          <AdminTextField
            name="label"
            label="상태 이름"
            hint="예) 접수중, 마감임박, 접수마감"
            autoComplete="off"
            required
            errors={fieldErrors.label}
          />
          <AdminTextField
            name="sortOrder"
            label="정렬 순서"
            type="number"
            min={0}
            max={999}
            defaultValue="0"
            errors={fieldErrors.sortOrder}
          />
          <AdminCheckboxField
            name="isClosed"
            label="이 상태에서는 새 예약을 받지 않음"
            hint="공개 화면에서 신청 버튼이 「접수마감」으로 바뀌고 서버도 신청을 막습니다."
            errors={fieldErrors.isClosed}
          />
        </AdminFieldGrid>
      )}
    </AdminActionForm>
  );
}
